// 安全合规原型运行时冒烟检查
// 用法：node security-smoke.test.mjs
// 作用：加载构建产物，逐个点击安全合规侧栏栏目，收集控制台错误与页面异常
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'

// 安全合规侧栏的全部栏目（企业级 / 治理结果）
// 注意：组织级视图在「企业管理 → 组织管理 → 组织详情 → 安全页签」
//       项目级视图在「项目协作 → 企业项目 → 仓库详情 → 安全页签」
const NAV_ITEMS = [
  // 企业级
  '安全总览',
  '安全策略包',
  '覆盖率',
  // 治理结果
  '成分分析 (SBOM)',
  '漏洞管理 (CVE)',
  '恶意代码',
  '许可证合规'
]

// 使用 vite preview 的默认端口（不指定 --port，避免占用项目约定之外的端口）。
// 端口被占用时 vite 会自动递增，因此从它的输出里读取实际地址，而不是写死端口。
function startPreview() {
  const proc = spawn('npx', ['vite', 'preview'], {
    cwd: process.cwd(),
    env: { ...process.env, PATH: `${process.env.HOME}/.nvm/versions/node/v20.18.1/bin:${process.env.PATH}` },
    stdio: ['ignore', 'pipe', 'pipe']
  })

  const baseUrl = new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('未从 vite preview 输出中解析到访问地址')), 20000)
    let buffer = ''
    const onData = chunk => {
      buffer += chunk.toString()
      const match = buffer.match(/Local:\s+(http:\/\/\S+)/)
      if (match) {
        clearTimeout(timer)
        resolve(match[1].replace(/\/$/, '') + '/')
      }
    }
    proc.stdout.on('data', onData)
    proc.stderr.on('data', onData)
    proc.on('exit', code => {
      clearTimeout(timer)
      reject(new Error(`vite preview 提前退出（code ${code}）`))
    })
  })

  return { proc, baseUrl }
}

const { proc: preview, baseUrl } = startPreview()
const problems = []
let browser

try {
  const BASE = await baseUrl
  console.log(`预览地址：${BASE}`)

  browser = await chromium.launch({ channel: 'chrome', headless: true })
  const page = await browser.newPage()

  page.on('console', msg => {
    if (msg.type() === 'error') problems.push(`[console] ${msg.text()}`)
  })
  page.on('pageerror', err => problems.push(`[pageerror] ${err.message}`))

  // 注意：不要用 networkidle——index.html 引了 Google Fonts 等外部资源，
  // 外网慢或不可达时「网络静置」永远等不到，会 30s 超时导致整个冒烟失败。
  // 改为 DOM 就绪 + 等应用挂载（#app 有内容），既稳又不依赖外网。
  await page.goto(BASE, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(
    () => {
      const app = document.querySelector('#app')
      return app && app.children.length > 0
    },
    { timeout: 20000 }
  )

  // 进入安全合规一级导航（主导航为 a.ds-nav-tab）
  await page.locator('a.ds-nav-tab').filter({ hasText: '安全合规' }).first().click()
  await page.waitForTimeout(600)

  const results = []
  for (const label of NAV_ITEMS) {
    const before = problems.length
    // 只取桌面侧栏链接，避开移动端下拉中的同名 option
    const item = page.locator('aside a').filter({ hasText: label }).first()
    const visible = await item.count()
    if (!visible) {
      results.push({ label, ok: false, note: '侧栏未找到该栏目' })
      continue
    }
    await item.click()
    await page.waitForTimeout(450)
    const newProblems = problems.slice(before)
    results.push({
      label,
      ok: newProblems.length === 0,
      note: newProblems.length ? newProblems.join(' | ') : '正常渲染'
    })
  }

  console.log('=== 安全合规栏目运行时检查 ===')
  for (const r of results) {
    console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.label}  —  ${r.note}`)
  }
  const failed = results.filter(r => !r.ok)
  console.log(`\n合计 ${results.length} 个栏目，失败 ${failed.length} 个`)

  // 安全总览：已去掉「发现 / 处置 / 预防」三个 Tab，改为按现有数据的图表
  console.log('\n=== 安全总览改版检查 ===')
  {
    const ovNav = page.locator('aside a').filter({ hasText: '安全总览' }).first()
    if (await ovNav.count()) {
      await ovNav.click()
      await page.waitForTimeout(700)
      const ov = await page.locator('main').innerText().catch(() => '')

      // 发现/处置/预防三个 Tab 应已移除（改为扁平图表页）
      // 注意：原有的图表本身是按现有数据保留的，只有「分段控件」和
      // 只属于处置/预防 Tab 的指标卡才该消失。
      const segCount = await page.locator('main .ds-segment-item').count()
      console.log('  已移除发现/处置/预防分段控件 →', segCount === 0 ? 'OK' : `FAIL（仍有 ${segCount} 个分段）`)
      for (const gone of ['发现', '预防']) {
        const tabBtn = await page.locator('main button').filter({ hasText: new RegExp(`^${gone}$`) }).count()
        console.log(`  已移除「${gone}」Tab 按钮 →`, tabBtn === 0 ? 'OK' : `FAIL（仍有 ${tabBtn} 个）`)
      }
      // 只属于「预防」Tab 的指标卡应已移除
      console.log('  已移除预防指标卡「MR 中拦截」→', ov.includes('MR 中拦截') ? 'FAIL（仍存在）' : 'OK')

      // 新增图表与列表
      for (const t of ['检测动态（最新）', '漏洞级别分布', '恶意代码检出', '告警流入流出', '跨组织处置对比', '门禁拦截']) {
        console.log(`  总览含「${t}」→`, ov.includes(t) ? 'FOUND' : 'not found')
      }
      // 恶意代码按手法分组
      for (const t of ['木马下载执行', '凭据外泄', '命令调用执行']) {
        console.log(`  总览恶意手法「${t}」→`, ov.includes(t) ? 'FOUND' : 'not found')
      }
      // 顶部指标含「新增 N」
      const deltaBadges = await page.locator('main').locator('span').filter({ hasText: /^新增 \d+$/ }).count()
      console.log('  顶部指标「新增 N」徽章 →', deltaBadges > 0 ? `FOUND（${deltaBadges} 个）` : 'not found')

      // 漏洞级别分布应为环形图（SVG 弧段 + 圆心总数），不再是堆叠条
      const donutSegs = await page.locator('main svg circle[stroke-dasharray]').count()
      console.log('  漏洞级别分布为环形图（弧段数）→', donutSegs > 0 ? `FOUND（${donutSegs} 段）` : 'not found')
      console.log('  环形图圆心显示「漏洞总数」→', ov.includes('漏洞总数') ? 'FOUND' : 'not found')
      const stackedBars = await page.locator('main div.flex.h-3.rounded-full.overflow-hidden').count()
      console.log('  已移除堆叠条 →', stackedBars === 0 ? 'OK' : `FAIL（仍有 ${stackedBars} 条）`)

      // 榜单：漏洞公告 / 恶意代码 两个 Tab
      for (const t of ['漏洞公告', '恶意代码']) {
        const tb = page.locator('main button.ds-nav-tab').filter({ hasText: t }).first()
        if (await tb.count()) {
          await tb.click()
          await page.waitForTimeout(500)
          const tt = await page.locator('main').innerText().catch(() => '')
          if (t === '漏洞公告') {
            // 列头应为新的排序口径字段
            for (const col of ['漏洞编号', '漏洞级别', '风险评分', '发布时间', '受影响项目']) {
              console.log(`  漏洞公告榜列「${col}」→`, tt.includes(col) ? 'FOUND' : 'not found')
            }
            console.log('  漏洞公告榜最高危在前（CVE-2026-33579）→', tt.includes('CVE-2026-33579') ? 'FOUND' : 'not found')
            console.log('  漏洞公告榜提示含「危险级别从高到低」→', tt.includes('危险级别从高到低') ? 'FOUND' : 'not found')
            // 旧字段应已移除。注意只查「榜单表格」内的文本——
            // 总览页另有合法的「未处置告警趋势」卡片，拿整页判定会误命中。
            const advTable = page.locator('main table').first()
            const advText = (await advTable.count())
              ? await advTable.innerText().catch(() => '')
              : tt
            for (const gone of ['CVE-2018-1275', '未处置']) {
              console.log(`  漏洞公告榜已移除旧内容「${gone}」→`, advText.includes(gone) ? 'FAIL（仍存在）' : 'OK')
            }
          } else {
            for (const col of ['项目', '威胁等级', '恶意手法', '置信度', '检出时间']) {
              console.log(`  恶意代码榜列「${col}」→`, tt.includes(col) ? 'FOUND' : 'not found')
            }
            console.log('  恶意代码榜提示含「威胁等级从高到低」→', tt.includes('威胁等级从高到低') ? 'FOUND' : 'not found')
            console.log('  恶意代码榜最高危在前（atomgit-ui 凭据外泄）→', tt.includes('atomgit-ui') && tt.includes('凭据外泄') ? 'FOUND' : 'not found')
          }
        } else {
          console.log(`  榜单 Tab「${t}」→ not found`)
        }
      }

      // 点击 KPI 卡应跳到对应栏目
      const cveCard = page.locator('main').locator('.ds-card').filter({ hasText: '已知漏洞' }).first()
      if (await cveCard.count()) {
        await cveCard.click()
        await page.waitForTimeout(700)
        const afterNav = await page.locator('main').innerText().catch(() => '')
        console.log('  点「已知漏洞」跳转漏洞管理 →', afterNav.includes('漏洞级别分布') ? 'YES' : 'NO')
        await ovNav.click()
        await page.waitForTimeout(600)
      }
    } else {
      console.log('  安全总览侧栏入口 → not found')
    }
  }

  // 额外验证成分分析（SBOM）字段与新增交互
  console.log('\n=== 成分分析 (SBOM) 字段检查 ===')
  {
    const beforeSbom = problems.length
    const sbomNav = page.locator('aside a').filter({ hasText: '成分分析 (SBOM)' }).first()
    if (await sbomNav.count()) {
      await sbomNav.click()
      await page.waitForTimeout(500)
      const main = page.locator('main')

      // 表头字段（对齐 tosslib 组件清单输出）
      const headerText = await main.innerText().catch(() => '')
      for (const col of ['组件', '供应商', '生态', '语言', '当前版本', '推荐版本', '漏洞分布', '关联项目', '许可证']) {
        console.log(`  表头「${col}」→`, headerText.includes(col) ? 'FOUND' : 'not found')
      }

      // tosslib 同源示例数据
      for (const comp of ['cxf-rt-transports-http', 'okhttp', 'spring-messaging', 'spring-webmvc']) {
        console.log(`  组件「${comp}」→`, headerText.includes(comp) ? 'FOUND' : 'not found')
      }

      // 全量语义：无漏洞组件也应列出
      console.log('  无漏洞组件「jackson-databind」→', headerText.includes('jackson-databind') ? 'FOUND' : 'not found')
      console.log('  含「个存在已知漏洞」统计 →', headerText.includes('个存在已知漏洞') ? 'FOUND' : 'not found')

      // 「仅看有漏洞」筛选
      const vulnFilterBtn = main.locator('button').filter({ hasText: '仅看有漏洞' }).first()
      console.log('  「仅看有漏洞」筛选按钮 →', (await vulnFilterBtn.count()) ? 'FOUND' : 'not found')
      if (await vulnFilterBtn.count()) {
        await vulnFilterBtn.click()
        await page.waitForTimeout(400)
        const filteredText = await main.innerText().catch(() => '')
        console.log('  筛选后无漏洞组件被隐藏 →', filteredText.includes('jackson-databind') ? 'FAIL（仍在）' : 'OK')
        // 切回全部
        const allBtn = main.locator('button').filter({ hasText: '全部组件' }).first()
        if (await allBtn.count()) { await allBtn.click(); await page.waitForTimeout(400) }
        const backText = await main.innerText().catch(() => '')
        console.log('  切回「全部组件」后恢复 →', backText.includes('jackson-databind') ? 'OK' : 'FAIL')
      }

      // 关联项目弹窗
      const projBtn = main.locator('button').filter({ hasText: '个项目' }).first()
      console.log('  「关联项目」列按钮 →', (await projBtn.count()) ? 'FOUND' : 'not found')
      if (await projBtn.count()) {
        await projBtn.click()
        await page.waitForTimeout(500)
        const modalText = await page.locator('body').innerText().catch(() => '')
        console.log('  弹窗「引用该组件的项目」→', modalText.includes('引用该组件的项目') ? 'FOUND' : 'not found')
        console.log('  弹窗列出项目名 →', /legacy-parser|atomgit-core|cloud-compute-engine|k8s-operator-utils|atomgit-ui/.test(modalText) ? 'FOUND' : 'not found')
        const closeBtn = page.locator('button').filter({ hasText: '关闭窗口' }).first()
        if (await closeBtn.count()) { await closeBtn.click(); await page.waitForTimeout(400) }
      }

      // 详情抽屉
      const detailBtn = main.locator('button').filter({ hasText: '详情' }).first()
      if (await detailBtn.count()) {
        await detailBtn.click()
        await page.waitForTimeout(500)
        const drawerText = await page.locator('body').innerText().catch(() => '')
        // 抽屉字段标签带 uppercase 样式，Latin 文本渲染为大写，故做大小写不敏感比对
        const drawerTextLower = drawerText.toLowerCase()
        for (const f of ['组件清单', '供应商', '生态', '包管理器', 'GroupID', '推荐版本', '引用该组件的项目']) {
          console.log(`  抽屉「${f}」→`, drawerTextLower.includes(f.toLowerCase()) ? 'FOUND' : 'not found')
        }
        console.log('  抽屉「CWE 编号」→', drawerText.includes('CWE 编号') ? 'FOUND' : 'not found')
        console.log('  抽屉「修复建议」→', drawerText.includes('修复建议') ? 'FOUND' : 'not found')
        const drawerClose = page.locator('button').filter({ hasText: '关闭' }).first()
        if (await drawerClose.count()) { await drawerClose.click(); await page.waitForTimeout(400) }
      }

      const sbomProblems = problems.slice(beforeSbom)
      console.log('  SBOM 交互过程运行时错误 →', sbomProblems.length ? sbomProblems.join(' | ') : '无')
      // 弹窗/抽屉打开期间页面不应崩溃
      console.log('  页面仍可交互（侧栏可见）→', (await page.locator('aside').count()) ? 'YES' : 'NO')
    } else {
      console.log('  未找到成分分析栏目')
    }
  }

  // 额外验证漏洞管理（CVE）字段
  console.log('\n=== 漏洞管理 (CVE) 字段检查 ===')
  {
    const beforeCve = problems.length
    const cveNav = page.locator('aside a').filter({ hasText: '漏洞管理 (CVE)' }).first()
    if (await cveNav.count()) {
      await cveNav.click()
      await page.waitForTimeout(500)
      const main = page.locator('main')

      // 表头 6 列
      const headerText = await main.innerText().catch(() => '')
      for (const col of ['漏洞编号', '风险评分', '漏洞级别', '发布日期', '受影响项目', '操作']) {
        console.log(`  表头「${col}」→`, headerText.includes(col) ? 'FOUND' : 'not found')
      }
      // 已移除的旧列
      for (const gone of ['CWE · 漏洞类型', '受影响组件', '严重程度', '检测状态']) {
        console.log(`  已移除旧列「${gone}」→`, headerText.includes(gone) ? 'FAIL（仍存在）' : 'OK')
      }

      // 列表数据（你提供的真实数据）
      for (const t of ['CVE-2026-33579', 'CVE-2026-35629', '9.9', 'CVSS 3.1', '超危', '2026-03-31', '2026-04-10']) {
        console.log(`  数据「${t}」→`, headerText.includes(t) ? 'FOUND' : 'not found')
      }
      // 旧假数据应已清除
      for (const gone of ['CVE-2023-44487', 'CVE-2024-22872', 'Total: 124']) {
        console.log(`  已移除旧数据「${gone}」→`, headerText.includes(gone) ? 'FAIL（仍存在）' : 'OK')
      }

      // 详情抽屉：漏洞信息 / 安全问题 / 影响的组件
      const row = main.locator('table tbody tr').first()
      if (await row.count()) {
        await row.click()
        await page.waitForTimeout(500)
        const drawerText = await page.locator('body').innerText().catch(() => '')
        for (const f of ['漏洞信息', '漏洞名称', '关联漏洞编号', '简介', '额外信息', '补丁链接', '安全问题', '影响的组件', '受影响项目', '深度']) {
          console.log(`  抽屉「${f}」→`, drawerText.includes(f) ? 'FOUND' : 'not found')
        }
        console.log('  抽屉「漏洞名称」内容 →', drawerText.includes('OpenClaw') ? 'FOUND' : 'not found')
        console.log('  抽屉「CWE-863」→', drawerText.includes('CWE-863') ? 'FOUND' : 'not found')
        console.log('  抽屉「攻击向量/网络远程」→', drawerText.includes('网络远程') ? 'FOUND' : 'not found')
        console.log('  抽屉「影响的组件/OpenClaw/OpenClaw」→', drawerText.includes('OpenClaw/OpenClaw') ? 'FOUND' : 'not found')
        console.log('  抽屉已移除「AI 修复建议」→', drawerText.includes('AI 修复建议') ? 'FAIL（仍存在）' : 'OK')
        // 关闭抽屉：点遮罩层
        await page.mouse.click(20, 300)
        await page.waitForTimeout(600)
      }

      const cveProblems = problems.slice(beforeCve)
      console.log('  漏洞模块交互过程运行时错误 →', cveProblems.length ? cveProblems.join(' | ') : '无')
    } else {
      console.log('  未找到漏洞管理栏目')
    }
  }

  // 额外验证恶意代码栏目字段（对照 tosslib /v1/malware/scan 输出）
  console.log('\n=== 恶意代码字段检查 ===')
  {
    const beforeMal = problems.length
    const malNav = page.locator('aside a').filter({ hasText: '恶意代码' }).first()
    if (await malNav.count()) {
      await malNav.click()
      await page.waitForTimeout(500)
      const main = page.locator('main')

      // 表头 9 列（首列为「项目」，不再用文件名称）
      const headerText = await main.innerText().catch(() => '')
      for (const col of ['项目', '恶意类别', '恶意类型', '恶意类型小类', '威胁等级', '置信度', '检测结果', '状态', '操作']) {
        console.log(`  表头「${col}」→`, headerText.includes(col) ? 'FOUND' : 'not found')
      }
      console.log('  已移除「文件名称」列 →', headerText.includes('文件名称') ? 'FAIL（仍存在）' : 'OK')

      // 字段取值：恶意类别=语言、置信度=高中低
      console.log('  取值「Java」（恶意类别）→', headerText.includes('Java') ? 'FOUND' : 'not found')
      console.log('  取值「木马下载执行」→', headerText.includes('木马下载执行') ? 'FOUND' : 'not found')
      console.log('  取值「中危」（威胁等级）→', headerText.includes('中危') ? 'FOUND' : 'not found')
      console.log('  取值「高」（置信度）→', headerText.includes('高') ? 'FOUND' : 'not found')
      // 首列应为项目名称 + 版本/Tag/分支
      for (const t of ['activemq-artemis', '2.43.0', '版本']) {
        console.log(`  首列「${t}」→`, headerText.includes(t) ? 'FOUND' : 'not found')
      }
      console.log('  已移除旧字段「供应链投毒」→', headerText.includes('供应链投毒') ? 'FAIL（仍存在）' : 'OK')
      console.log('  已移除旧字段「0.94」数值置信度→', headerText.includes('0.94') ? 'FAIL（仍存在）' : 'OK')
      console.log('  已移除扫描产物名「.tar.gz」→', headerText.includes('.tar.gz') ? 'FAIL（仍存在）' : 'OK')

      // 详情抽屉：文件基本信息 + 威胁内容 + 关键日志（按规则分组）
      // 注意：必须点「本行」的操作按钮——列表里各行的按钮文案不同
      // （待处理行是「立即处置」、已闭环行是「查看详情」），拿全局 hasText:'详情'
      // 会命中第二行的按钮，导致拿 M-002 的数据去比对 M-001 的期望。
      const row = main.locator('table tbody tr').first()
      if (await row.count()) {
        const rowBtn = row.locator('button').first()
        if (await rowBtn.count()) {
          await rowBtn.click()
        } else {
          await row.click()
        }
        await page.waitForTimeout(600)
        const drawerText = await page.locator('body').innerText().catch(() => '')
        for (const f of ['文件基本信息', '文件名称', '文件位置', '威胁内容', '检查结果', '关键日志']) {
          console.log(`  抽屉「${f}」→`, drawerText.includes(f) ? 'FOUND' : 'not found')
        }
        console.log('  抽屉含文件名「.tar.gz」→', drawerText.includes('.tar.gz') ? 'FOUND' : 'not found')
        // 已按需求移除的旧区块
        for (const gone of ['扫描对象', '检出文件位置', '检测结论', '处置时间线']) {
          console.log(`  抽屉已移除「${gone}」→`, drawerText.includes(gone) ? 'FAIL（仍存在）' : 'OK')
        }
        // 引擎不提供恶意代码修复建议，该区块应隐藏
        console.log('  抽屉已隐藏「修复建议」→', drawerText.includes('修复建议') ? 'FAIL（仍存在）' : 'OK')
        // 关键日志按 `->规则名` 分组展示
        const logBtn = page.locator('button').filter({ hasText: '关键日志' }).first()
        if (await logBtn.count()) {
          await logBtn.click()
          await page.waitForTimeout(400)
          const expanded = await page.locator('body').innerText().catch(() => '')
          console.log('  日志分组「Rule_D_HTTP_HttpURLConnection」→', expanded.includes('Rule_D_HTTP_HttpURLConnection') ? 'FOUND' : 'not found')
          console.log('  日志分组「Rule_E_ProcessBuilder」→', expanded.includes('Rule_E_ProcessBuilder') ? 'FOUND' : 'not found')
          console.log('  命中代码行「line[420]」→', expanded.includes('line[420]') ? 'FOUND' : 'not found')
        }
        // 关闭抽屉：点遮罩层（抽屉的既定交互）。
        // 不用 hasText('关闭')，会误命中背景的「已关闭」筛选按钮；也不点图标按钮，会被内层遮挡拦截。
        await page.mouse.click(20, 300)
        await page.waitForTimeout(600)
      }

      const malProblems = problems.slice(beforeMal)
      console.log('  恶意代码交互过程运行时错误 →', malProblems.length ? malProblems.join(' | ') : '无')
    } else {
      console.log('  未找到恶意代码栏目')
    }
  }

  // 额外验证 MR 安全检查项（需先进入 项目协作 → Pull Requests）
  console.log('\n=== MR 安全检查项检查 ===')
  const beforeMr = problems.length
  await page.locator('a.ds-nav-tab').filter({ hasText: '项目协作' }).first().click()
  await page.waitForTimeout(600)
  await page.locator('aside a').filter({ hasText: 'Pull Requests' }).first().click()
  await page.waitForTimeout(600)

  for (const badge of ['安全检查 · 命中阻断策略', '安全检查 · 全部通过', '安全检查 · 1 项关注']) {
    console.log(`  ${badge} →`, (await page.getByText(badge).first().count()) ? 'FOUND' : 'not found')
  }

  const blockedToggle = page.getByText('安全检查 · 命中阻断策略').first()
  if (await blockedToggle.count()) {
    await blockedToggle.click()
    await page.waitForTimeout(400)
    for (const t of ['创建修复 MR', 'CVE-2023-30533', '修复版本']) {
      console.log(`  阻断项展开「${t}」→`, (await page.getByText(t).first().count()) ? 'FOUND' : 'not found')
    }
    // 例外与豁免模块已移除，阻断处置只保留「创建修复 MR」一个出口
    console.log('  已移除「申请豁免」出口 →', (await page.getByText('申请豁免').first().count()) ? 'FAIL（仍存在）' : 'OK')
    await blockedToggle.click()
    await page.waitForTimeout(300)
  }

  const passedToggle = page.getByText('安全检查 · 全部通过').first()
  if (await passedToggle.count()) {
    await passedToggle.click()
    await page.waitForTimeout(400)
    console.log('  未阻断 PR「本 MR 未引入新风险」→', (await page.getByText('本 MR 未引入新风险').first().count()) ? 'FOUND' : 'not found')
  }
  const mrProblems = problems.slice(beforeMr)
  if (mrProblems.length) console.log(`MR 页问题：${mrProblems.join(' | ')}`)

  // 验证项目级安全的新路径：项目协作 → 企业项目 → 仓库详情 → 安全页签
  console.log('\n=== 项目级安全路径检查（企业项目 → 详情 → 安全页签）===')
  const beforeRepo = problems.length
  await page.locator('a.ds-nav-tab').filter({ hasText: '项目协作' }).first().click()
  await page.waitForTimeout(500)
  await page.locator('aside a').filter({ hasText: '企业项目' }).first().click()
  await page.waitForTimeout(700)

  // 项目卡片上应有安全风险徽章
  const listText = (await page.locator('main').innerText().catch(() => ''))
  for (const t of ['超危', '恶意代码', '安全']) {
    console.log(`  项目列表「${t}」徽章 →`, listText.includes(t) ? 'FOUND' : 'not found')
  }

  // 点第一个项目卡片进入详情
  const firstProject = page.locator('main').locator('h3').first()
  if (await firstProject.count()) {
    await firstProject.click()
    await page.waitForTimeout(900)

    const detailText = (await page.locator('main').innerText().catch(() => ''))
    console.log('  进入详情页 →', detailText.includes('查看安全详情') ? 'YES' : 'NO')

    // 详情页应整页接管：隐藏栏目边栏、移动端分类选择器、资源预警横幅
    const asideCount = await page.locator('aside').count()
    console.log('  详情页无左侧栏目边栏（aside 数=0）→', asideCount === 0 ? 'OK' : `FAIL（仍有 ${asideCount} 个）`)
    console.log('  详情页无移动端分类选择器 →', (await page.locator('select[aria-label="资源中心分类"]').count()) ? 'FAIL（仍存在）' : 'OK')
    console.log('  详情页无资源预警横幅 →', detailText.includes('资源预警') ? 'FAIL（仍存在）' : 'OK')
    // 顶部全局导航仍应在（详情页只是接管内容区，不是整站跳走）
    console.log('  顶部导航仍可见 →', (await page.locator('nav').first().count()) ? 'YES' : 'NO')

    // 详情页应有页签导航（6 个页签均已实现内容，无占位页）
    for (const tab of ['代码', 'Issues', 'Pull Requests', '流水线', '安全', '设置']) {
      console.log(`  详情页签「${tab}」→`, (await page.locator('button.ds-nav-tab').filter({ hasText: tab }).count()) ? 'FOUND' : 'not found')
    }
    console.log('  已移除占位说明「不在安全合规原型范围内」→', detailText.includes('不在安全合规原型范围内') ? 'FAIL（仍存在）' : 'OK')

    // 安全页签内容应默认渲染（扫描状态条 + 风险概览 + 明细 Tab）
    for (const t of ['扫描完成', '组件总数', '风险组件', '许可证']) {
      console.log(`  安全页签「${t}」→`, detailText.includes(t) ? 'FOUND' : 'not found')
    }
    // 「版本演进」Tab 已按要求移除
    console.log('  已移除「版本演进」Tab →', detailText.includes('版本演进') ? 'FAIL（仍存在）' : 'OK')

    // 明细 Tab 应为 4 个：成分分析 / 漏洞 / 恶意代码 / 许可证
    const secTabCount = await page.locator('main button.ds-nav-tab, main [role="tab"]').count()
    console.log('  仓库安全明细 Tab 可见 →', secTabCount > 0 ? `YES（${secTabCount} 个按钮）` : 'NO')
    // 「完整性」「内容安全」能力暂缺，对应 Tab 与检测项应彻底移除
    for (const gone of ['完整性', '内容安全']) {
      console.log(`  已移除 Tab / 检测项「${gone}」→`, detailText.includes(gone) ? 'FAIL（仍存在）' : 'OK')
    }
    console.log('  已移除检测项「签名验证」→', detailText.includes('签名验证') ? 'FAIL（仍存在）' : 'OK')
    console.log('  已移除检测项「敏感信息泄露」→', detailText.includes('敏感信息泄露') ? 'FAIL（仍存在）' : 'OK')

    // 成分分析 Tab 的漏洞分布应与企业版一致：四宫格（不再用「N 超危」徽章 + 「无漏洞」）
    console.log('  成分分析含「漏洞分布」列 →', detailText.includes('漏洞分布') ? 'FOUND' : 'not found')
    console.log('  漏洞分布已改为四宫格（移除「无漏洞」徽章）→', detailText.includes('无漏洞') ? 'FAIL（仍存在）' : 'OK')

    // 许可证 Tab：字段应对齐 tosslib 输出，且「查看 xxx」可打开详情抽屉
    {
      const licTab = page.locator('main button.ds-nav-tab').filter({ hasText: '许可证' }).first()
      if (await licTab.count()) {
        await licTab.click()
        await page.waitForTimeout(500)
        // 只看许可证表格（KPI 卡描述里也有「许可证种类」字样，不能拿整个 main 判定）
        const licTable = page.locator('main table').first()
        const licText = (await licTable.count())
          ? await licTable.innerText().catch(() => '')
          : await page.locator('main').innerText().catch(() => '')
        const licLower = licText.toLowerCase()
        for (const col of ['许可证名称', '许可证类型', '是否批准', '详情']) {
          console.log(`  许可证 Tab 列「${col}」→`, licText.includes(col) ? 'FOUND' : 'not found')
        }
        // 旧的表字段应已移除
        for (const gone of ['许可证种类', '许可证分数', '策略归类', '影响组件']) {
          console.log(`  许可证表格已移除旧字段「${gone}」→`, licText.includes(gone) ? 'FAIL（仍存在）' : 'OK')
        }
        console.log('  许可证 Tab 含「已批准」→', licText.includes('已批准') ? 'FOUND' : 'not found')
        console.log('  许可证 Tab 含「未批准」→', licText.includes('未批准') ? 'FOUND' : 'not found')
        console.log('  许可证 Tab 含类型标识「apache」→', licLower.includes('apache') ? 'FOUND' : 'not found')

        // 表格上方应有：5 项指标卡 + 权限分布堆叠图（这些在表格外，故用整个 main 判定）
        const licPageText = await page.locator('main').innerText().catch(() => '')
        for (const t of ['许可证总数', '已批准', '未批准', '许可证类型', '集成风险', '许可证权限分布']) {
          console.log(`  许可证 Tab 指标/分布「${t}」→`, licPageText.includes(t) ? 'FOUND' : 'not found')
        }
        for (const t of ['允许', '受限', '必要']) {
          console.log(`  许可证权限分布组「${t}」→`, licPageText.includes(t) ? 'FOUND' : 'not found')
        }
        for (const t of ['商业使用', '商标使用', '保留版权声明']) {
          console.log(`  权限分布条款「${t}」→`, licPageText.includes(t) ? 'FOUND' : 'not found')
        }

        // 点「查看 Apache License 2.0」打开详情抽屉
        const viewLicBtn = page.locator('main').locator('button').filter({ hasText: '查看 Apache License 2.0' }).first()
        console.log('  「查看 xxx」按钮 →', (await viewLicBtn.count()) ? 'FOUND' : 'not found')
        if (await viewLicBtn.count()) {
          await viewLicBtn.click()
          await page.waitForTimeout(600)
          const drawerText = await page.locator('body').innerText().catch(() => '')
          for (const t of ['许可证属性', '允许的', '受限的', '必要的', '描述']) {
            console.log(`  许可证抽屉「${t}」→`, drawerText.includes(t) ? 'FOUND' : 'not found')
          }
          for (const t of ['商业使用', '商标使用', '保留版权声明', '3.28.0', 'apache']) {
            console.log(`  许可证抽屉内容「${t}」→`, drawerText.includes(t) ? 'FOUND' : 'not found')
          }
          // 关闭抽屉（点遮罩）
          await page.mouse.click(20, 300)
          await page.waitForTimeout(600)
        }
      } else {
        console.log('  许可证 Tab → not found')
      }
    }

    // 安全页签只展示默认分支最新扫描 + 提供「扫描记录」入口
    console.log('  含「扫描记录」入口 →', detailText.includes('扫描记录') ? 'FOUND' : 'not found')
    console.log('  含口径说明「默认分支」→', detailText.includes('默认分支') ? 'FOUND' : 'not found')

    // 进入「扫描记录」页，验证可查看其他分支/Tag 的结果
    {
      const recBtn = page.locator('main').locator('button').filter({ hasText: '扫描记录' }).first()
      if (await recBtn.count()) {
        await recBtn.click()
        await page.waitForTimeout(700)
        const recText = await page.locator('main').innerText().catch(() => '')
        // 表头行的 class 带 uppercase，拉丁文渲染成大写（Ref → REF），故大小写不敏感比对
        const recTextLower = recText.toLowerCase()
        for (const t of ['扫描记录', '扫描 Ref', 'Commit', '触发方式']) {
          console.log(`  扫描记录页「${t}」→`, recTextLower.includes(t.toLowerCase()) ? 'FOUND' : 'not found')
        }
        // 记录里应含非默认分支与 Tag
        for (const t of ['release/2.4', 'v1.8.0', 'Tag']) {
          console.log(`  扫描记录含「${t}」→`, recText.includes(t) ? 'FOUND' : 'not found')
        }
        // 点第一条「查看结果」
        const viewBtn = page.locator('main').locator('button').filter({ hasText: '查看结果' }).first()
        if (await viewBtn.count()) {
          await viewBtn.click()
          await page.waitForTimeout(700)
          const resText = await page.locator('main').innerText().catch(() => '')
          console.log('  打开某次扫描结果（含「正在查看扫描结果」）→', resText.includes('正在查看扫描结果') ? 'FOUND' : 'not found')
        } else {
          console.log('  「查看结果」按钮 → not found')
        }
        // 返回：先回到扫描记录列表，再回安全总览（详情视图里第一个「返回」是「返回扫描记录」）
        const backToList = page.locator('main').locator('button').filter({ hasText: '返回扫描记录' }).first()
        if (await backToList.count()) {
          await backToList.click()
          await page.waitForTimeout(600)
        }
        const backToOverview = page.locator('main').locator('button').filter({ hasText: '返回安全总览' }).first()
        if (await backToOverview.count()) {
          await backToOverview.click()
          await page.waitForTimeout(600)
          const backText = await page.locator('main').innerText().catch(() => '')
          console.log('  返回安全总览 →', backText.includes('最近扫描') ? 'YES' : 'NO')
        } else {
          console.log('  「返回安全总览」按钮 → not found')
        }
      } else {
        console.log('  「扫描记录」入口 → not found')
      }
    }

    // 逐个检查新增页签的内容
    // 注意：搜索框文字是 placeholder 属性，innerText 读不到，故断言用可见文本（分段按钮/表头）
    const tabChecks = [
      { tab: '代码', expect: ['最近提交', '仓库概览', '语言构成', '默认分支', '扫描覆盖'] },
      { tab: 'Issues', expect: ['开启中', '已关闭', '全部'] },
      { tab: 'Pull Requests', expect: ['开启中', '已合并', '已关闭'] },
      { tab: '流水线', expect: ['最近运行', '安全门禁结论', '发布门禁与流水线联动', '策略包'] },
      { tab: '设置', expect: ['企业策略应用状态', '强制下发项', '扫描项开关', '策略包版本'] }
    ]
    for (const c of tabChecks) {
      const btn = page.locator('button.ds-nav-tab').filter({ hasText: c.tab }).first()
      if (await btn.count()) {
        await btn.click()
        await page.waitForTimeout(500)
        const t = await page.locator('main').innerText().catch(() => '')
        const hit = c.expect.filter(e => t.includes(e))
        console.log(`  页签「${c.tab}」内容 ${hit.length}/${c.expect.length} →`, hit.length === c.expect.length ? 'OK' : `缺 ${c.expect.filter(e => !t.includes(e)).join('/')}`)
      }
    }

    // 回到安全页签，验证 CVE / 恶意代码「详情」按钮能打开抽屉
    const secBtn = page.locator('button.ds-nav-tab').filter({ hasText: '安全' }).first()
    if (await secBtn.count()) {
      await secBtn.click()
      await page.waitForTimeout(600)
      const cveTab = page.locator('main').locator('button').filter({ hasText: '漏洞' }).first()
      if (await cveTab.count()) {
        await cveTab.click()
        await page.waitForTimeout(500)
        const detailBtns = page.locator('main').locator('button').filter({ hasText: '详情' })
        console.log('  漏洞 Tab「详情」按钮 →', (await detailBtns.count()) ? 'FOUND' : 'not found')
        if (await detailBtns.count()) {
          await detailBtns.first().click()
          await page.waitForTimeout(600)
          const drawer = await page.locator('body').innerText().catch(() => '')
          console.log('  CVE 详情抽屉已打开（含「漏洞信息」）→', drawer.includes('漏洞信息') ? 'FOUND' : 'not found')

          // 自动修复 MR：有修复版本的漏洞应出现入口
          const fixBtn = page.locator('button').filter({ hasText: '创建修复 MR' }).first()
          console.log('  抽屉含「创建修复 MR」入口 →', (await fixBtn.count()) ? 'FOUND' : 'not found')
          if (await fixBtn.count()) {
            await fixBtn.click()
            await page.waitForTimeout(700)
            const fixDlg = await page.locator('body').innerText().catch(() => '')
            for (const t of ['自动修复', '修复方案', '目标分支', '修复分支', 'MR 标题', '变更预览']) {
              console.log(`  修复 MR 弹窗「${t}」→`, fixDlg.includes(t) ? 'FOUND' : 'not found')
            }
            console.log('  弹窗版本变更箭头（旧→新）→', fixDlg.includes('3.1.2') && fixDlg.includes('3.6.9') ? 'FOUND' : 'not found')
            console.log('  弹窗分支名含 security-fix/ →', fixDlg.includes('security-fix/') ? 'FOUND' : 'not found')
            // 确认创建后应出现「已创建」。
            // 注意：按钮内含图标 <span>，textContent 实为「merge创建修复 MR」，
            // 用 ^创建修复 MR$ 这类锚定正则会匹配不到；改用子串匹配，
            // 并把范围收窄到弹窗容器（z-[220]）内，避免命中抽屉里的同名按钮。
            const fixDlgBox = page.locator('div[class*="z-[220]"]')
            const inDlg = t => fixDlgBox.locator('button').filter({ hasText: t })
            const createBtn = inDlg('创建修复 MR').first()
            if (await createBtn.count()) {
              await createBtn.click()
              await page.waitForTimeout(700)
              const created = await page.locator('body').innerText().catch(() => '')
              console.log('  创建后显示「修复 MR 已创建」→', created.includes('修复 MR 已创建') ? 'FOUND' : 'not found')
              console.log('  创建后显示 MR 编号 →', /MR #\d+/.test(created) ? 'FOUND' : 'not found')
              const doneBtn = inDlg('完成').first()
              if (await doneBtn.count()) { await doneBtn.click(); await page.waitForTimeout(500) }
            } else {
              console.log('  修复弹窗「创建修复 MR」按钮 → not found')
            }
          }

          // 关掉所有叠加的抽屉/弹窗。
          // 两个坑：① 修复弹窗叠在 CVE 抽屉之上，一次点击只能关掉最上层；
          // ② 抽屉面板占右侧 672px，屏幕中心正落在面板上，点击「遮罩中心」
          // 实际点在面板上、关不掉抽屉。故固定在左侧空白处（x=20）反复点，
          // 直到叠加层清空，避免残留遮罩拦截后续点击（曾导致点「设置」超时）。
          for (let i = 0; i < 5; i++) {
            const n = await page.locator('div[class*="backdrop-blur-sm"]').count()
            if (!n) break
            await page.mouse.click(20, 400)
            await page.waitForTimeout(500)
          }
          const leftover = await page.locator('div[class*="backdrop-blur-sm"]').count()
          console.log('  抽屉/弹窗已全部关闭 →', leftover === 0 ? 'OK' : `FAIL（残留 ${leftover} 层）`)
        }
      }
    }

    // 扫描状态条应展示「本次扫描的 commit + ref」（引擎不返回 git 引用，由平台侧记录）
    const detailLower = detailText.toLowerCase()
    console.log('  状态条含「最近扫描」→', detailText.includes('最近扫描') ? 'FOUND' : 'not found')
    console.log('  状态条含 commit 缩写「e403dec」→', detailLower.includes('e403dec') ? 'FOUND' : 'not found')
    console.log('  状态条含扫描 ref「main」→', detailText.includes('main') ? 'FOUND' : 'not found')
    // 引擎版本已按要求移除
    console.log('  已移除「引擎版本」→', detailLower.includes('2.14.0') ? 'FAIL（仍存在）' : 'OK')

    // 返回按钮
    const backBtn = page.locator('button[aria-label="返回项目列表"]')
    if (await backBtn.count()) {
      // 返回前先看设置页签的扫描分支区块
      const setBtn = page.locator('button.ds-nav-tab').filter({ hasText: '设置' }).first()
      if (await setBtn.count()) {
        await setBtn.click()
        await page.waitForTimeout(500)
        const setText = await page.locator('main').innerText().catch(() => '')
        // ds-stat-label 带 text-transform: uppercase，拉丁文会渲染成大写（如 ref → REF），故大小写不敏感比对
        const setTextLower = setText.toLowerCase()
        for (const t of ['扫描分支', '本仓库默认分支', '本次扫描的 ref', '额外扫描分支', '跟随仓库默认分支']) {
          console.log(`  设置页签「${t}」→`, setTextLower.includes(t.toLowerCase()) ? 'FOUND' : 'not found')
        }
      }
      await backBtn.click()
      await page.waitForTimeout(600)
      const backText = (await page.locator('main').innerText().catch(() => ''))
      console.log('  点返回 → 回到项目列表 →', backText.includes('企业项目列表') || backText.includes('全部') ? 'YES' : 'NO')
    } else {
      console.log('  返回按钮 → not found')
    }
  } else {
    console.log('  项目卡片 → not found')
  }
  const repoProblems = problems.slice(beforeRepo)
  if (repoProblems.length) console.log(`项目级路径问题：${repoProblems.join(' | ')}`)

  // 验证安全合规侧栏已不含组织级/项目级分组，且已移除两张指路卡片
  console.log('\n=== 安全合规侧栏结构检查 ===')
  await page.locator('a.ds-nav-tab').filter({ hasText: '安全合规' }).first().click()
  await page.waitForTimeout(700)
  const sidebarText = (await page.locator('aside').innerText().catch(() => ''))
  console.log('  含「企业级 · Enterprise」→', sidebarText.includes('企业级') ? 'FOUND' : 'not found')
  console.log('  含「治理结果 · Analytics」→', sidebarText.includes('治理结果') ? 'FOUND' : 'not found')
  console.log('  已移除「组织级」分组 →', sidebarText.includes('组织级 · Organization') ? 'FAIL（仍存在）' : 'OK')
  console.log('  已移除「项目级」分组 →', sidebarText.includes('项目级 · Project') ? 'FAIL（仍存在）' : 'OK')
  console.log('  已移除组织级指路卡片 →', sidebarText.includes('组织级安全在哪里') ? 'FAIL（仍存在）' : 'OK')
  console.log('  已移除项目级指路卡片 →', sidebarText.includes('项目级安全在哪里') ? 'FAIL（仍存在）' : 'OK')
  console.log('  已移除「处置效能」栏目 →', sidebarText.includes('处置效能') ? 'FAIL（仍存在）' : 'OK')

  // 验证组织级安全的新路径：企业管理 → 组织管理 → 组织详情 → 安全页签
  console.log('\n=== 组织级安全路径检查（企业管理 → 组织管理 → 详情 → 安全页签）===')
  const beforeOrg = problems.length
  await page.locator('a.ds-nav-tab').filter({ hasText: '企业管理' }).first().click()
  await page.waitForTimeout(700)
  await page.locator('aside a').filter({ hasText: '组织管理' }).first().click()
  await page.waitForTimeout(800)

  const orgListText = (await page.locator('main').innerText().catch(() => ''))
  console.log('  组织列表已渲染 →', orgListText.includes('组织管理') ? 'YES' : 'NO')

  // 点组织名称进入详情
  const firstOrg = page.locator('main').locator('table tbody tr h3').first()
  if (await firstOrg.count()) {
    await firstOrg.click()
    await page.waitForTimeout(900)

    const orgDetailText = (await page.locator('main').innerText().catch(() => ''))
    console.log('  进入组织详情 →', orgDetailText.includes('查看组织安全详情') ? 'YES' : 'NO')

    for (const tab of ['概览', '仓库', '成员', '安全', '设置']) {
      console.log(`  组织详情页签「${tab}」→`, (await page.locator('button.ds-nav-tab').filter({ hasText: tab }).count()) ? 'FOUND' : 'not found')
    }

    // 安全页签内的组织级分区（风险处置工作台已移除）
    for (const t of ['组织安全视图', '扫描任务', '可信治理策略']) {
      console.log(`  组织安全「${t}」→`, orgDetailText.includes(t) ? 'FOUND' : 'not found')
    }
    console.log('  已移除「风险处置工作台」分区 →', orgDetailText.includes('风险处置工作台') ? 'FAIL（仍存在）' : 'OK')

    const backBtn = page.locator('button[aria-label="返回组织列表"]')
    if (await backBtn.count()) {
      await backBtn.click()
      await page.waitForTimeout(600)
      console.log('  点返回 → 回到组织列表 →', (await page.locator('main').innerText().catch(() => '')).includes('组织管理') ? 'YES' : 'NO')
    } else {
      console.log('  返回按钮 → not found')
    }
  } else {
    console.log('  组织行 → not found')
  }
  const orgProblems = problems.slice(beforeOrg)
  if (orgProblems.length) console.log(`组织级路径问题：${orgProblems.join(' | ')}`)

  if (problems.length) {
    console.log('\n=== 全部控制台/运行时错误 ===')
    ;[...new Set(problems)].forEach(p => console.log(p))
  } else {
    console.log('\n未发现控制台错误或运行时异常')
  }

  process.exitCode = failed.length || problems.length ? 1 : 0
} catch (err) {
  console.error('冒烟检查执行失败：', err.message)
  process.exitCode = 1
} finally {
  if (browser) await browser.close()
  preview.kill()
}
