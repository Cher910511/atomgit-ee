import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'

const server = await createServer({ root: fileURLToPath(new URL('.', import.meta.url)), server: { host: '127.0.0.1', port: 0, open: false } })
await server.listen()
const baseURL = `http://127.0.0.1:${server.httpServer.address().port}`
const artifacts = mkdtempSync(join(tmpdir(), 'atomgit-runner-review-'))
console.log(`Screenshots: ${artifacts}`)
let browser
try {
  browser = await chromium.launch({ channel: 'chrome', headless: true })
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.setDefaultTimeout(6000)
  await page.route('**/*', route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort())
  await page.goto(baseURL, { waitUntil: 'domcontentloaded' })
  const check = async (name, run) => { await run(); console.log(`PASS ${name}`) }
  const row = name => page.locator('tbody tr').filter({ hasText: name })
  const nameInput = () => page.getByLabel('Runner 名称')
  const preview = () => page.getByRole('button', { name: '生成接入预览' })
  const save = () => page.getByRole('button', { name: '保存接入草稿' })
  try {
    await page.getByRole('link', { name: /企业管理/ }).click()
    await page.getByRole('link', { name: /构建资源/ }).click()
    await page.getByRole('button', { name: '已分配', exact: true }).click()
    await page.getByRole('button', { name: /接入新 Runner/ }).click()
    await check('required name, absolute path and tag validation', async () => {
      await nameInput().fill('  ')
      await preview().click()
      assert.match(await page.getByRole('alert').innerText(), /Runner 名称/)
      await nameInput().fill('review-runner')
      for (const path of ['relative', '/', '/opt/../runner']) {
        await page.getByLabel('Runner 工作目录').fill(path)
        await preview().click()
        assert.match(await page.getByRole('alert').innerText(), /工作路径/)
      }
      await page.getByLabel('Runner 工作目录').fill('/opt/review-runner')
      for (const labels of ['gpu,gpu', 'os=ubuntu', 'env=bad value', 'gpu;echo']) {
        await page.getByLabel('自定义标签').fill(labels)
        await preview().click()
        assert.equal(await page.getByRole('alert').count(), 1)
        assert.equal(await page.getByLabel('安装脚本示例', { exact: true }).count(), 0)
      }
      await page.getByLabel('自定义标签').fill('gpu, env=staging')
    })
    await check('image, architecture, tags and installation options affect preview', async () => {
      await page.getByLabel('环境镜像').selectOption('euler')
      await page.getByLabel('系统架构').selectOption('arm64')
      await page.getByLabel('自动安装 Docker').uncheck()
      await page.getByLabel('重启免注册').uncheck()
      await preview().click()
      const script = await page.getByLabel('安装脚本示例', { exact: true }).inputValue()
      assert.match(script, /euler \/ arm64/)
      assert.match(script, /自动安装：JDK, Git\n/)
      assert.match(script, /重启免注册：关闭/)
      assert.ok(!script.includes('github.com') && !script.includes('--token'))
      assert.equal(spawnSync('bash', ['-n'], { input: script, encoding: 'utf8' }).status, 0)
      const run = spawnSync('bash', [], { input: script, encoding: 'utf8' })
      assert.equal(run.status, 1)
      assert.match(run.stderr, /配置示例/)
      const yaml = await page.getByLabel('工作流标签配置', { exact: true }).inputValue()
      assert.deepEqual(JSON.parse(yaml.replace('runs-on: ', '')), ['self-hosted', 'os=euler', 'arch=arm64', 'gpu', 'env=staging'])
    })
    await check('real clipboard content matches visible script and workflow', async () => {
      for (const [button, label] of [['复制安装示例', '安装脚本示例'], ['复制工作流配置', '工作流标签配置']]) {
        await page.getByRole('button', { name: button }).click()
        assert.equal(await page.evaluate(() => navigator.clipboard.readText()), await page.getByLabel(label, { exact: true }).inputValue())
      }
      await page.evaluate(() => {
        window.originalClipboardWrite = navigator.clipboard.writeText
        navigator.clipboard.writeText = () => Promise.reject(new Error('test permission denial'))
      })
      await page.getByRole('button', { name: '复制安装示例' }).click()
      assert.match(await page.getByRole('status').innerText(), /复制失败/)
      await page.evaluate(() => { navigator.clipboard.writeText = window.originalClipboardWrite })
    })
    await check('editing invalidates preview and duplicate names stay in form', async () => {
      await nameInput().fill('ubuntu-worker-01')
      assert.equal(await page.getByLabel('安装脚本示例', { exact: true }).count(), 0)
      await save().click()
      assert.match(await page.getByRole('alert').innerText(), /已有资源重复/)
      await nameInput().fill('review-runner')
      await save().click()
      assert.equal(await page.locator('tbody tr').count(), 4)
      assert.match(await row('review-runner').innerText(), /待接入/)
      assert.match(await page.getByRole('status').innerText(), /尚未连接主机/)
    })
    await check('pending draft cannot be assigned and edits cancel without mutation', async () => {
      await row('review-runner').getByRole('button', { name: '分配组织' }).click()
      assert.match(await page.getByRole('status').innerText(), /尚未接入/)
      assert.equal(await page.locator('dialog[open]').count(), 0)
      await row('review-runner').getByRole('button', { name: 'review-runner', exact: true }).click()
      assert.equal(await page.getByLabel('环境镜像').inputValue(), 'euler')
      assert.equal(await page.getByLabel('系统架构').inputValue(), 'arm64')
      assert.equal(await page.getByLabel('自动安装 Docker').isChecked(), false)
      await nameInput().fill('cancelled-name')
      await page.getByRole('button', { name: '取消', exact: true }).click()
      assert.equal(await row('review-runner').count(), 1)
      assert.equal(await row('cancelled-name').count(), 0)
      await row('review-runner').getByRole('button', { name: 'review-runner', exact: true }).click()
      await nameInput().fill('review-renamed')
      await save().click()
      assert.equal(await page.locator('tbody tr').count(), 4)
      assert.equal(await row('review-renamed').count(), 1)
    })
    await check('existing assignment, reclaim and active-runner protection', async () => {
      await row('gpu-trainer-04').getByTitle('删除 Runner', { exact: true }).click()
      assert.match(await page.getByRole('status').innerText(), /正在执行任务/)
      await row('gpu-trainer-04').getByRole('button', { name: '回收资源' }).click()
      assert.match(await page.getByRole('status').innerText(), /不能回收/)
      await row('ubuntu-worker-01').getByRole('button', { name: '分配组织' }).click()
      await page.locator('dialog[open]').getByLabel('目标组织').selectOption('Frontend Team')
      await page.locator('dialog[open]').getByRole('button', { name: '确认分配' }).click()
      assert.match(await row('ubuntu-worker-01').innerText(), /Frontend Team/)
      // 回收/删除确认已从原生 confirm() 改为组件内 <dialog>（取消侧 autofocus）
      await row('ubuntu-worker-01').getByRole('button', { name: '回收资源' }).click()
      await page.locator('dialog[open]').getByRole('button', { name: '取消', exact: true }).click()
      assert.match(await row('ubuntu-worker-01').innerText(), /Frontend Team/)
      await row('ubuntu-worker-01').getByRole('button', { name: '回收资源' }).click()
      await page.locator('dialog[open]').getByRole('button', { name: '确认', exact: true }).click()
      assert.match(await row('ubuntu-worker-01').innerText(), /企业公共池/)
    })
    for (const width of [1440, 768, 390]) {
      await page.setViewportSize({ width, height: 900 })
      for (const dark of [false, true]) {
        await page.evaluate(dark => document.documentElement.classList.toggle('dark', dark), dark)
        await row('review-renamed').getByRole('button', { name: 'review-renamed', exact: true }).click()
        await preview().click()
        await nameInput().scrollIntoViewIfNeeded()
        await page.screenshot({ path: join(artifacts, `runner-form-${width}-${dark ? 'dark' : 'light'}.png`) })
        const field = await nameInput().boundingBox()
        assert.ok(field.x >= 0 && field.x + field.width <= width + 1)
        await page.getByRole('button', { name: '复制工作流配置' }).scrollIntoViewIfNeeded()
        await page.screenshot({ path: join(artifacts, `runner-preview-${width}-${dark ? 'dark' : 'light'}.png`) })
        await page.getByRole('button', { name: '返回构建资源列表' }).click()
        console.log(`PASS Runner viewport ${width} ${dark ? 'dark' : 'light'}`)
      }
    }
    await check('search empty state and deleting pending draft', async () => {
      await page.getByPlaceholder('搜索 Runner...').fill('no-such-runner')
      assert.match(await page.locator('tbody').innerText(), /没有找到匹配/)
      await page.getByPlaceholder('搜索 Runner...').fill(' REVIEW-RENAMED ')
      assert.equal(await page.locator('tbody tr').count(), 1)
      // 删除确认已从原生 confirm() 改为组件内 <dialog>
      await row('review-renamed').getByTitle('删除 Runner', { exact: true }).click()
      await page.locator('dialog[open]').getByRole('button', { name: '确认', exact: true }).click()
      assert.match(await page.locator('tbody').innerText(), /没有找到匹配/)
    })
    assert.deepEqual(errors, [])
    console.log('PASS no browser runtime errors')
  } catch (error) {
    console.error('Browser errors:', errors)
    await page.screenshot({ path: join(artifacts, 'failure.png') })
    throw error
  }
} finally {
  await browser?.close()
  await server.close()
}
