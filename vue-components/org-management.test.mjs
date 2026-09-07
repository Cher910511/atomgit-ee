import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
const server = await createServer({ root: fileURLToPath(new URL('.', import.meta.url)), server: { host: '127.0.0.1', port: 0, open: false } })
await server.listen()
const baseURL = `http://127.0.0.1:${server.httpServer.address().port}`
const artifacts = mkdtempSync(join(tmpdir(), 'atomgit-org-review-'))
console.log(`Screenshots: ${artifacts}`)
let browser
try {
browser = await chromium.launch({channel:'chrome',headless:true})
const page = await browser.newPage({viewport:{width:1440,height:900}})
await page.route('**/*', route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort())
await page.goto(baseURL, {waitUntil:'domcontentloaded'})
const errors = []
page.on('pageerror', error => errors.push(error.message))
page.setDefaultTimeout(6000)
const check = async (name, run) => { await run(); console.log(`PASS ${name}`) }
const dialog = () => page.locator('dialog[open]')
const row = name => page.locator('tbody tr').filter({hasText:name})
const openSettings = async name => { await row(name).getByTitle('组织设置', {exact:true}).click() }
const openMembers = async name => { await row(name).getByTitle('成员管理', {exact:true}).click() }
try {
  await page.reload({waitUntil:'domcontentloaded'})
  await page.getByRole('link', {name:/企业管理/}).click()
  await page.getByRole('link', {name:/组织管理/}).click()
  await check('settings initial focus, cancel isolation and focus restoration', async () => {
    await openSettings('Frontend Team')
    assert.equal(await dialog().getByLabel('组织名称', {exact:true}).evaluate(el => el === document.activeElement), true)
    await dialog().getByLabel('组织名称', {exact:true}).fill('Unsaved name')
    await dialog().getByRole('button', {name:'取消',exact:true}).click()
    assert.equal(await row('Frontend Team').count(), 1)
    assert.equal(await row('Frontend Team').getByTitle('组织设置', {exact:true}).evaluate(el => el === document.activeElement), true)
  })
  await check('settings whitespace validation, save and reopen', async () => {
    await openSettings('Frontend Team')
    await dialog().getByLabel('组织名称', {exact:true}).fill('   ')
    await dialog().getByRole('button', {name:'保存设置'}).click()
    assert.match(await dialog().innerText(), /组织名称须为/)
    await dialog().getByLabel('组织名称', {exact:true}).fill(' Frontend Updated ')
    await dialog().getByLabel('组织描述').fill(' Updated description ')
    await dialog().getByLabel('可见性').selectOption('public')
    await dialog().getByRole('button', {name:'保存设置'}).click()
    assert.match(await row('Frontend Updated').innerText(), /公开/)
    await openSettings('Frontend Updated')
    assert.equal(await dialog().getByLabel('组织描述').inputValue(), 'Updated description')
    await page.keyboard.press('Escape')
    assert.equal(await dialog().count(), 0)
  })
  await check('member last-admin removal and demotion protection', async () => {
    await openMembers('Frontend Updated')
    await dialog().getByRole('button', {name:'移除Li Zhang',exact:true}).click()
    assert.match(await dialog().innerText(), /请先指定其他组织管理员/)
    await dialog().getByLabel('Li Zhang的组织角色', {exact:true}).selectOption('member')
    await dialog().getByRole('button', {name:'保存成员'}).click()
    assert.match(await dialog().innerText(), /至少保留一位组织管理员/)
    await dialog().getByRole('button', {name:'取消',exact:true}).click()
    await openMembers('Frontend Updated')
    assert.equal(await dialog().getByLabel('Li Zhang的组织角色', {exact:true}).inputValue(), 'admin')
  })
  await check('member duplicate, search empty state and draft cancellation', async () => {
    await dialog().getByLabel('成员姓名', {exact:true}).fill('Duplicate')
    await dialog().getByLabel('成员邮箱', {exact:true}).fill('LIZHANG@ATOMGit.com')
    await dialog().getByRole('button', {name:'添加到待保存列表'}).click()
    assert.match(await dialog().innerText(), /该邮箱已在/)
    await dialog().getByLabel('成员姓名', {exact:true}).fill('New Reviewer')
    await dialog().getByLabel('成员邮箱', {exact:true}).fill(' REVIEWER@EXAMPLE.COM ')
    await dialog().getByRole('button', {name:'添加到待保存列表'}).click()
    assert.match(await dialog().innerText(), /reviewer@example.com/)
    await dialog().getByLabel('搜索成员').fill('missing-reviewer')
    assert.match(await dialog().innerText(), /未找到匹配的成员/)
    await dialog().getByLabel('搜索成员').fill(' REVIEWER ')
    assert.equal(await dialog().locator('li').count(), 1)
    await dialog().getByRole('button', {name:'取消',exact:true}).click()
    await openMembers('Frontend Updated')
    assert.equal(await dialog().locator('li').count(), 2)
  })
  await check('member save updates count, persists reopening and isolates organizations', async () => {
    await dialog().getByLabel('成员姓名', {exact:true}).fill('New Reviewer')
    await dialog().getByLabel('成员邮箱', {exact:true}).fill('reviewer@example.com')
    await dialog().getByLabel('新成员角色').selectOption('admin')
    await dialog().getByRole('button', {name:'添加到待保存列表'}).click()
    await dialog().getByLabel('Li Zhang的组织角色', {exact:true}).selectOption('member')
    await dialog().getByRole('button', {name:'保存成员'}).click()
    assert.match(await row('Frontend Updated').locator('td').nth(2).innerText(), /3/)
    await openMembers('Backend Group')
    assert.equal(await dialog().locator('li').count(), 2)
    assert.equal(await dialog().getByLabel('Li Zhang的组织角色', {exact:true}).inputValue(), 'admin')
    await page.keyboard.press('Escape')
    await openMembers('Frontend Updated')
    assert.equal(await dialog().getByLabel('New Reviewer的组织角色', {exact:true}).inputValue(), 'admin')
    await dialog().getByRole('button', {name:'移除Sarah Chen',exact:true}).click()
    await dialog().getByRole('button', {name:'保存成员'}).click()
    assert.match(await row('Frontend Updated').locator('td').nth(2).innerText(), /2/)
  })
  await check('creation rejects invalid slug and duplicate without closing', async () => {
    await page.getByRole('button', {name:/添加组织/}).click()
    await page.getByLabel('组织名称', {exact:true}).filter({visible:true}).fill('Review Org')
    await page.getByLabel('组织标识', {exact:true}).fill('Bad Path')
    assert.equal(await page.getByRole('button', {name:'确定创建'}).isDisabled(), true)
    await page.getByLabel('组织标识', {exact:true}).fill('frontend-team')
    await page.getByRole('button', {name:'确定创建'}).click()
    assert.match(await page.getByRole('alert').innerText(), /该组织标识已存在/)
    await page.getByLabel('组织标识', {exact:true}).fill('review-org')
    await page.getByLabel('组织描述', {exact:true}).filter({visible:true}).fill('Created description')
    await page.getByRole('button', {name:'确定创建'}).click()
    await openSettings('Review Org')
    assert.equal(await dialog().getByLabel('组织描述').inputValue(), 'Created description')
    await page.keyboard.press('Escape')
  })
  await check('link search, stale selection, conflict policy and duplicate', async () => {
    await page.getByRole('button', {name:/关联已有组织/}).click()
    await page.getByLabel('搜索待关联组织').fill('101')
    await page.getByRole('button', {name:/AI Research Lab/}).click()
    await page.getByLabel('搜索待关联组织').fill('no match')
    assert.equal(await page.getByRole('button', {name:'确定关联'}).isDisabled(), true)
    assert.match(await page.locator('body').innerText(), /未找到匹配的组织/)
    await page.getByLabel('搜索待关联组织').fill('ai-lab')
    await page.getByRole('button', {name:/AI Research Lab/}).click()
    await page.getByLabel('冲突角色处理策略', {exact:true}).selectOption('guest')
    await page.getByRole('button', {name:'确定关联'}).click()
    await openSettings('AI Research Lab')
    assert.equal(await dialog().getByLabel('关联时的冲突角色策略').inputValue(), 'guest')
    await page.keyboard.press('Escape')
    await page.getByRole('button', {name:/关联已有组织/}).click()
    await page.getByLabel('搜索待关联组织').fill('ai-lab')
    await page.getByRole('button', {name:/AI Research Lab/}).click()
    await page.getByRole('button', {name:'确定关联'}).click()
    assert.match(await page.getByRole('alert').innerText(), /该组织已关联/)
    await page.getByRole('button', {name:'取消',exact:true}).filter({visible:true}).click()
  })
  await check('native dialog keyboard focus trap and Esc', async () => {
    await openSettings('Review Org')
    for (let i=0; i<9; i++) {
      await page.keyboard.press('Tab')
      assert.equal(await dialog().evaluate(el => el.matches(':modal') && (el.contains(document.activeElement) || document.activeElement === document.body)), true)
    }
    await page.keyboard.press('Escape')
    assert.equal(await dialog().count(), 0)
  })
  await check('creation and linking keyboard dismissal restores focus', async () => {
    for (const name of [/添加组织/, /关联已有组织/]) {
      const trigger = page.getByRole('button', {name})
      await trigger.click()
      assert.equal(await dialog().evaluate(el => el.contains(document.activeElement)), true)
      await page.keyboard.press('Escape')
      await dialog().waitFor({state:'hidden'})
      assert.equal(await trigger.evaluate(el => el === document.activeElement), true)
    }
  })
  await check('sidebar count and organization state survive category navigation', async () => {
    assert.match(await page.getByRole('link', {name:/组织管理/}).innerText(), /5/)
    await page.getByRole('link', {name:/企业信息/}).click()
    await page.getByRole('link', {name:/组织管理/}).click()
    assert.equal(await page.locator('tbody tr').count(), 5)
    assert.equal(await row('Frontend Updated').count(), 1)
    await openMembers('Frontend Updated')
    assert.equal(await dialog().getByLabel('New Reviewer的组织角色', {exact:true}).inputValue(), 'admin')
    await page.keyboard.press('Escape')
  })
  for (const width of [1440,768,390]) {
    await page.setViewportSize({width,height:900})
    if (width < 1024) {
      await page.getByLabel('企业管理栏目').selectOption('basic_info')
      await page.getByLabel('企业管理栏目').selectOption('orgs')
      assert.equal(await row('Review Org').count(), 1)
      console.log(`PASS category navigation at ${width}`)
    }
    for (const dark of [false,true]) {
      await page.evaluate(dark => document.documentElement.classList.toggle('dark', dark), dark)
      await openMembers('Review Org')
      const bounds = await dialog().boundingBox()
      assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= width + 1)
      await page.screenshot({path:`${artifacts}/org-${width}-${dark ? 'dark' : 'light'}.png`})
      console.log(`PASS member dialog viewport ${width} ${dark ? 'dark' : 'light'}`)
      await page.keyboard.press('Escape')
      for (const [kind,name] of [['create',/添加组织/],['link',/关联已有组织/]]) {
        await page.getByRole('button', {name}).click()
        const bounds = await dialog().boundingBox()
        assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= width + 1)
        const action = dialog().getByRole('button', {name:kind === 'create' ? /确定创建/ : /确定关联/})
        await action.scrollIntoViewIfNeeded()
        const actionBounds = await action.boundingBox()
        assert.ok(actionBounds.y >= 0 && actionBounds.y + actionBounds.height <= 900)
        await page.screenshot({path:`${artifacts}/org-${kind}-${width}-${dark ? 'dark' : 'light'}.png`})
        await page.keyboard.press('Escape')
        await dialog().waitFor({state:'hidden'})
      }
    }
  }
  await check('organization deletion cancellation, zero count and empty state', async () => {
    await page.setViewportSize({width:1440,height:900})
    // 删除确认已从原生 confirm() 改为页内 <dialog>（autofocus 在取消侧）
    await row('AI Research Lab').getByTitle('删除组织', {exact:true}).click()
    await dialog().getByRole('button', { name: '取消', exact: true }).click()
    assert.equal(await page.locator('tbody tr').count(), 5)
    for (const name of ['AI Research Lab','Review Org','Frontend Updated','Backend Group','Open Source Community']) {
      await row(name).getByTitle('删除组织', {exact:true}).click()
      await dialog().getByRole('button', { name: '确认删除', exact: true }).click()
    }
    assert.match(await page.locator('tbody').innerText(), /暂无组织/)
    assert.match(await page.getByRole('link', {name:/组织管理/}).innerText(), /0/)
  })
  assert.deepEqual(errors, [])
  console.log('PASS no browser runtime errors')
} catch (error) {
  console.error('Browser errors:', errors)
  await page.screenshot({path:join(artifacts, 'failure.png')})
  throw error
} finally {
  await page.close()
}
} finally {
  await browser?.close()
  await server.close()
}
