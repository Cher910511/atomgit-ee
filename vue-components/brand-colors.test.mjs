import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('.', import.meta.url))
assert.equal(readFileSync(join(root, 'src/styles/tokens.css'), 'utf8'), readFileSync(join(root, '../design-system/tokens.css'), 'utf8'), 'token copies stay identical')
assert.equal(readFileSync(join(root, 'src/styles/ds-base.css'), 'utf8'), readFileSync(join(root, '../design-system/base.css'), 'utf8'), 'shared style copies stay identical')
const server = await createServer({ root, server: { host: '127.0.0.1', port: 0, open: false } })
await server.listen()
const artifacts = mkdtempSync(join(tmpdir(), 'atomgit-brand-review-'))
console.log(`Screenshots: ${artifacts}`)
let browser
try {
  browser = await chromium.launch({ channel: 'chrome', headless: true })
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
  page.setDefaultTimeout(6000)
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.route('**/*', route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort())
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`, { waitUntil: 'domcontentloaded' })
  await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; animation: none !important; }' })
  const color = (locator, property) => locator.evaluate((el, property) => getComputedStyle(el)[property], property)
  const primary = 'rgb(67, 83, 232)'
  const assertPageColors = async (label, theme) => {
    const expectedText = theme === 'dark' ? 'rgb(161, 186, 251)' : primary
    const expectedSoft = theme === 'dark' ? 'rgba(90, 116, 241, 0.12)' : 'rgb(238, 244, 255)'
    const mismatches = await page.locator('.ds-btn-primary, .ds-nav-selected, .ds-segment-item.active, .ds-nav-tab.active').evaluateAll((elements, expected) => elements.filter(el => el.checkVisibility()).flatMap(el => {
      const style = getComputedStyle(el)
      const filled = el.classList.contains('ds-btn-primary')
      const tab = el.classList.contains('ds-nav-tab')
      const incorrect = style.color !== (filled ? 'rgb(255, 255, 255)' : expected.text) || (!tab && style.backgroundColor !== (filled ? expected.primary : expected.soft))
      return incorrect ? [{ text: el.textContent.trim().slice(0, 50), color: style.color, background: style.backgroundColor, classes: el.className }] : []
    }), { primary, text: expectedText, soft: expectedSoft })
    assert.deepEqual(mismatches, [], `${label}: primary and selected colors`)
    // 窄视口下侧栏被 hidden lg:block 隐藏，只对可见的选中项做 hover 断言
    const selected = page.locator('aside a.ds-nav-selected:visible')
    if (await selected.count()) {
      assert.equal(await selected.count(), 1, `${label}: one selected sidebar item`)
      await selected.hover()
      assert.equal(await color(selected, 'color'), expectedText, `${label}: selected hover text`)
      assert.equal(await color(selected, 'backgroundColor'), expectedSoft, `${label}: selected hover background`)
      await page.mouse.move(0, 0)
    }
  }
  for (const theme of ['light', 'dark']) {
    await page.evaluate(theme => document.documentElement.classList.toggle('dark', theme === 'dark'), theme)
    const headerAction = page.getByRole('button', { name: '新建项目', exact: true })
    await page.mouse.move(0, 0)
    assert.equal(await color(headerAction, 'backgroundColor'), primary, `${theme}: header primary color`)
    assert.equal(await color(headerAction, 'color'), 'rgb(255, 255, 255)', `${theme}: primary text`)
    await headerAction.hover()
    assert.equal(await color(headerAction, 'backgroundColor'), 'rgb(54, 64, 201)', `${theme}: primary hover`)
    await page.mouse.move(0, 0)
    await page.screenshot({ path: join(artifacts, `overview-${theme}.png`), animations: 'disabled' })
  }
  let pageChecks = 0
  for (const theme of ['light', 'dark']) {
    await page.evaluate(theme => document.documentElement.classList.toggle('dark', theme === 'dark'), theme)
    const topLinks = page.locator('.navigation-content a')
    for (let nav = 0; nav < await topLinks.count(); nav++) {
      await topLinks.nth(nav).click()
      await page.mouse.move(0, 0)
      const title = (await topLinks.nth(nav).innerText()).replace(/\s+/g, ' ').trim()
      const sideLinks = page.locator('aside a')
      const sideCount = await sideLinks.count()
      if (!sideCount) { await assertPageColors(`${title}/${theme}`, theme); pageChecks++ }
      for (let item = 0; item < sideCount; item++) {
        await sideLinks.nth(item).click()
        await page.mouse.move(0, 0)
        const label = `${title}/${(await sideLinks.nth(item).innerText()).replace(/\s+/g, ' ').trim()}/${theme}`
        await assertPageColors(label, theme)
        pageChecks++
        await page.screenshot({ path: join(artifacts, `page-${nav}-${item}-${theme}.png`), animations: 'disabled' })
      }
      console.log(`PASS ${title} ${theme}: ${Math.max(1, sideCount)} pages`)
    }
  }
  console.log(`PASS ${pageChecks} page/theme combinations`)
  for (const width of [768, 390]) {
    await page.setViewportSize({ width, height: 900 })
    for (const theme of ['light', 'dark']) {
      await page.evaluate(theme => document.documentElement.classList.toggle('dark', theme === 'dark'), theme)
      for (let nav = 0; nav < 9; nav++) {
        await page.locator('.navigation-content a').nth(nav).click()
        await page.mouse.move(0, 0)
        await assertPageColors(`narrow-${width}-${nav}-${theme}`, theme)
        await page.screenshot({ path: join(artifacts, `narrow-${width}-${nav}-${theme}.png`), animations: 'disabled' })
      }
    }
  }
  assert.deepEqual(errors, [])
  console.log('PASS brand primary, hover and theme colors')
} finally {
  await browser?.close()
  await server.close()
}
