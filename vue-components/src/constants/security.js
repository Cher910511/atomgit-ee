/**
 * 安全合规模块共享常量
 *
 * 唯一事实来源：告警状态机、关闭原因、门禁档位、SLA、扫描项等枚举，
 * 各页面统一从此处引入，避免同一枚举在多处硬编码导致口径漂移。
 * 对应需求文档：第四章「配置规则」、第六章「数据模型」。
 */

/* ==========================================================================
   1. 告警状态机（需求文档 4.5.1 / 6.2.1）
   ========================================================================== */

export const ALERT_STATES = {
  OPEN: 'open',
  FIXING: 'fixing',
  FIXED: 'fixed',
  DISMISSED: 'dismissed',
  REOPENED: 'reopened'
}

/** 状态展示元数据：文案、配色、是否计入「未处置」 */
export const ALERT_STATE_META = {
  open: {
    label: '待处理',
    dot: 'bg-danger',
    badge: 'ds-badge-danger',
    counted: true,
    desc: '新检出或重新打开，未处置'
  },
  fixing: {
    label: '修复中',
    dot: 'bg-warning',
    badge: 'ds-badge-warning',
    counted: true,
    desc: '已创建修复 MR，尚未验证'
  },
  fixed: {
    label: '已修复',
    dot: 'bg-success',
    badge: 'ds-badge-success',
    counted: false,
    desc: '复扫未再检出，自动确认'
  },
  dismissed: {
    label: '已关闭',
    dot: 'bg-fg-3',
    badge: '',
    counted: false,
    desc: '人工判定不需修复'
  },
  reopened: {
    label: '已重开',
    dot: 'bg-danger',
    badge: 'ds-badge-danger',
    counted: true,
    desc: '关闭后再次检出'
  }
}

/**
 * 合法状态转换表（需求文档 4.5.2）
 * 用于处置动作可用性判断，非法转换必须被拒绝。
 */
export const STATE_TRANSITIONS = {
  open: ['fixing', 'dismissed'],
  fixing: ['fixed', 'dismissed'],
  fixed: ['reopened'],
  dismissed: ['reopened'],
  reopened: ['fixing', 'dismissed']
}

/* ==========================================================================
   2. 关闭原因枚举（需求文档 4.5.3）
   ========================================================================== */

/**
 * 八种关闭原因。
 * countsMttr=false 表示不计入 MTTR（误报不是真实修复工作）。
 * onReDetect 定义复扫再次检出时的状态走向。
 */
export const DISMISS_REASONS = [
  {
    code: 'false-positive',
    label: '误报',
    requireComment: true,
    countsMttr: false,
    onReDetect: 'dismissed',
    desc: '检测结果不准确'
  },
  {
    code: 'not-used',
    label: '代码未被使用',
    requireComment: false,
    countsMttr: true,
    onReDetect: 'reopened',
    desc: '脆弱代码实际未被调用'
  },
  {
    code: 'used-in-tests',
    label: '仅在测试中使用',
    requireComment: false,
    countsMttr: true,
    onReDetect: 'reopened',
    desc: '仅测试环境使用'
  },
  {
    code: 'tolerable-risk',
    label: '风险可接受',
    requireComment: true,
    countsMttr: true,
    onReDetect: 'reopened',
    desc: '经评估风险可承受'
  },
  {
    code: 'no-bandwidth',
    label: '暂无资源修复',
    requireComment: true,
    countsMttr: true,
    onReDetect: 'reopened',
    desc: '排期受限'
  },
  {
    code: 'fix-started',
    label: '已开始修复',
    requireComment: false,
    countsMttr: true,
    onReDetect: 'fixing',
    desc: '已排期修复'
  },
  {
    code: 'fixed',
    label: '已修复',
    requireComment: false,
    countsMttr: true,
    onReDetect: 'reopened',
    desc: '实际已修复'
  },
  {
    code: 'auto-dismissed',
    label: '自动关闭',
    requireComment: false,
    countsMttr: true,
    onReDetect: 'reopened',
    desc: '按规则自动关闭'
  }
]

/* ==========================================================================
   3. 风险类别（需求文档 2.3 / 5.5.3）
   ========================================================================== */

export const RISK_TYPES = {
  VULN: 'vuln',
  MALICIOUS: 'malicious',
  LICENSE: 'license'
}

export const RISK_TYPE_META = {
  vuln: { label: '漏洞', badge: 'ds-badge-danger', icon: 'bug_report' },
  malicious: { label: '恶意代码', badge: 'ds-badge-danger', icon: 'gpp_bad' },
  license: { label: '许可证', badge: 'ds-badge-warning', icon: 'gavel' }
}

export const SEVERITIES = [
  { code: 'critical', label: '超危', badge: 'ds-badge-danger', text: 'text-danger', order: 0 },
  { code: 'high', label: '高危', badge: 'ds-badge-warning', text: 'text-warning', order: 1 },
  { code: 'medium', label: '中危', badge: 'ds-badge-primary', text: 'text-primary-fg', order: 2 },
  { code: 'low', label: '低危', badge: '', text: 'text-fg-2', order: 3 }
]

/* ==========================================================================
   3.1 恶意代码字段（对照 tosslib `/v1/malware/scan` 输出口径）
   ========================================================================== */

/**
 * 置信度取值。
 * 注意：tosslib 的 `confidence` 是「高 / 中 / 低」三档字符串，不是 0~1 数值。
 */
export const MALICIOUS_CONFIDENCE = [
  { code: 'high', label: '高', badge: 'ds-badge-danger', text: 'text-danger' },
  { code: 'medium', label: '中', badge: 'ds-badge-warning', text: 'text-warning' },
  { code: 'low', label: '低', badge: '', text: 'text-fg-2' }
]

/**
 * 威胁等级 → 内部 severity 映射。
 * tosslib 的 `threat_level` 在不同接口/样例中出现「中危」与「中」两种写法，这里一并兼容。
 */
export const THREAT_LEVEL_TO_SEVERITY = {
  超危: 'critical',
  高危: 'high',
  中危: 'medium',
  低危: 'low',
  高: 'high',
  中: 'medium',
  低: 'low'
}

/** 取置信度展示元数据（入参为「高 / 中 / 低」） */
export function confidenceMeta(label) {
  const found = MALICIOUS_CONFIDENCE.find(c => c.label === label)
  if (found) return found
  return { code: 'unknown', label: label || '—', badge: '', text: 'text-fg-2' }
}

/** 取恶意代码的严重度（由威胁等级换算，供状态机/告警共用） */
export function severityFromThreatLevel(level) {
  return THREAT_LEVEL_TO_SEVERITY[level] || 'medium'
}

/**
 * 解析 tosslib 的 `critical_log`（关键日志）。
 * 原始形态是一段文本，用 `->规则名` 作为分组分隔符，其后每行是命中代码行：
 *   ->Rule_D_HTTP_HttpURLConnection
 *   line[27]: import java.net.URLConnection;
 *   ->Rule_E_ProcessBuilder
 *   line[285]: component.start();
 * 返回 [{ rule, lines[] }]，便于按规则分组折叠展示。
 */
export function parseCriticalLog(raw) {
  if (!raw || typeof raw !== 'string') return []
  const groups = []
  let current = null
  raw.split('\n').forEach(line => {
    const trimmed = line.trim()
    if (!trimmed) return
    if (trimmed.startsWith('->')) {
      current = { rule: trimmed.slice(2).trim(), lines: [] }
      groups.push(current)
    } else if (current) {
      current.lines.push(trimmed)
    } else {
      // 未分组的前导内容，归入「未分类」
      current = { rule: '未分类', lines: [trimmed] }
      groups.push(current)
    }
  })
  return groups
}

/* ==========================================================================
   4. 门禁档位矩阵（需求文档 4.2）
   ========================================================================== */

export const GATE_LEVELS = {
  NOTIFY: 'notify',
  WARN: 'warn',
  BLOCK: 'block'
}

export const GATE_LEVEL_META = {
  notify: { label: '提示', badge: '', desc: '仅评论列出，可合并' },
  warn: { label: '建议', badge: 'ds-badge-warning', desc: '检查项黄色，可合并' },
  block: { label: '阻断', badge: 'ds-badge-danger', desc: '检查项红色，合并按钮禁用' }
}

/**
 * 默认门禁档位矩阵（需求文档 4.2.2）。
 * lockable=false 表示该行不可下调（安全底线）。
 * 恶意代码固定不可下调；其超危/高危固定为阻断。
 */
export const DEFAULT_GATE_MATRIX = [
  {
    type: 'malicious',
    label: '恶意代码',
    lockable: false,
    cells: { critical: 'block', high: 'block', medium: 'warn', low: 'warn' }
  },
  {
    type: 'vuln',
    label: '漏洞',
    lockable: true,
    cells: { critical: 'block', high: 'warn', medium: 'notify', low: 'notify' }
  },
  {
    type: 'license-strong',
    label: '许可证（强保护）',
    lockable: true,
    cells: { critical: 'block', high: 'warn', medium: 'notify', low: null }
  },
  {
    type: 'license-unknown',
    label: '许可证（未知型）',
    lockable: true,
    cells: { critical: 'warn', high: 'warn', medium: 'notify', low: null }
  },
  {
    type: 'license-weak',
    label: '许可证（弱保护）',
    lockable: true,
    cells: { critical: 'notify', high: 'notify', medium: 'notify', low: null }
  }
]

/* ==========================================================================
   5. 扫描能力（需求文档 4.3.1）
   ========================================================================== */

/**
 * 四类扫描能力。
 * locked=true 表示不可关闭（安全底线）。
 */
export const SCAN_ITEMS = [
  { code: 'vuln', label: '已知安全漏洞检测', desc: 'CVE 漏洞扫描、依赖项安全审查', default: true, locked: false, cost: '中' },
  { code: 'sca', label: 'SCA 成分分析', desc: '组件识别、SBOM 生成、依赖树', default: true, locked: false, cost: '快' },
  { code: 'malicious', label: '恶意代码检测', desc: '投毒、后门、挖矿脚本检测', default: true, locked: true, cost: '慢' },
  { code: 'license', label: '许可证合规检查', desc: '许可证兼容性、版权声明', default: true, locked: false, cost: '快' }
]

/* ==========================================================================
   5.1 扫描分支（需求文档 4.3.2）
   ========================================================================== */

/**
 * 扫描分支模式。
 *
 * 关键前提：tosslib 的扫描接口收的都是「文件」（jar/zip/tar.gz/容器镜像），
 * 不认识 git 引用。所以「扫哪个分支」是**平台侧的决定**——平台负责
 * checkout 指定 ref → 打包 → 交给引擎。引擎返回结果里也不含 ref，
 * ref / commit 由平台侧在写入扫描记录时补上。
 *
 * 两种模式：
 * - default：跟随仓库默认分支。**不是硬编码 main**——读仓库自身配置的默认分支
 *   （main / master / develop 都可能），仓库改了自动跟随，无需逐仓库维护。
 * - custom：由企业统一指定扫描哪个分支（如 main），可追加额外的长期分支
 *   （如 release/*）。适用于分支命名规范的团队。
 *
 * 两者的区别只在「谁来定这个分支名」：仓库自己定，还是企业统一定。
 */
export const SCAN_BRANCH_MODES = [
  {
    value: 'default',
    label: '跟随仓库默认分支',
    desc: '按各仓库自己配置的默认分支扫描（main / master / develop 等），仓库改默认分支时自动跟随，无需逐仓库维护',
    badge: 'ds-badge-primary'
  },
  {
    value: 'custom',
    label: '指定扫描分支',
    desc: '由企业统一指定扫描哪个分支（如 main）。适用于分支命名规范的团队；可追加额外的长期分支（如 release/*）',
    badge: ''
  }
]

/** 默认的指定分支付值（切换到「指定扫描分支」时的初始值） */
export const DEFAULT_SCAN_BRANCH = 'main'

/** 取扫描分支模式的展示元数据 */
export function scanBranchModeMeta(value) {
  return SCAN_BRANCH_MODES.find(m => m.value === value) || SCAN_BRANCH_MODES[0]
}

/** commit id 缩写（展示用 7 位，与 git 默认缩写一致；完整值保留在数据里） */
export function shortCommit(sha) {
  if (!sha || typeof sha !== 'string') return '—'
  return sha.slice(0, 7)
}

/* ==========================================================================
   6. 强制档位（需求文档 4.4.1）
   ========================================================================== */

export const ENFORCEMENT_LEVELS = [
  { code: 'none', label: '不强制', desc: '组织级与项目级均可修改' },
  { code: 'repo', label: '对项目强制', desc: '项目级不可改，组织级可改' },
  { code: 'org', label: '对组织和项目强制', desc: '组织级与项目级均不可改' }
]

/* ==========================================================================
   7. 处置期限 SLA（需求文档 4.7.1）
   ========================================================================== */

export const DEFAULT_SLA_DAYS = {
  critical: 7,
  high: 30,
  medium: 90,
  low: 180
}

/** 超期升级阶梯（需求文档 4.7.2） */
export const SLA_ESCALATION = [
  { overDays: 0, action: '通知责任人 + 项目维护者', level: '项目' },
  { overDays: 7, action: '通知组织安全负责人，进入组织看板高优区', level: '组织' },
  { overDays: 30, action: '通知企业安全管理员，进入企业看板高优区', level: '企业' },
  { overDays: 90, action: '进入企业合规风险清单，纳入季度报告', level: '合规' }
]

/* ==========================================================================
   8. 配置状态（需求文档 3.3）
   ========================================================================== */

export const CONFIG_STATUS_META = {
  applied: { label: '已应用', badge: 'ds-badge-success', desc: '仓库完全遵循企业策略' },
  overridden: { label: '被覆盖', badge: 'ds-badge-warning', desc: '项目维护者修改了未被强制的开关' },
  detached: { label: '已脱离', badge: '', desc: '仓库被显式移出策略托管' },
  failed: { label: '应用失败', badge: 'ds-badge-danger', desc: '应用过程中出错' },
  pending: { label: '待应用', badge: 'ds-badge-primary', desc: '已选中但尚未应用' }
}

/* ==========================================================================
   9. 工具函数
   ========================================================================== */

/** 取状态展示元数据 */
export function stateMeta(state) {
  return ALERT_STATE_META[state] || { label: state, dot: 'bg-fg-3', badge: '', counted: false, desc: '' }
}

/** 取关闭原因元数据 */
export function dismissReasonMeta(code) {
  return DISMISS_REASONS.find(r => r.code === code) || null
}

/** 取风险类别元数据 */
export function riskTypeMeta(type) {
  return RISK_TYPE_META[type] || { label: type, badge: '', icon: 'help_outline' }
}

/** 取严重度元数据 */
export function severityMeta(code) {
  return SEVERITIES.find(s => s.code === code) || { code, label: code, badge: '', text: 'text-fg-2', order: 9 }
}

/** 取门禁档位元数据 */
export function gateLevelMeta(code) {
  return GATE_LEVEL_META[code] || { label: '—', badge: '', desc: '' }
}

/** 判断状态转换是否合法 */
export function canTransition(from, to) {
  const allowed = STATE_TRANSITIONS[from]
  return Array.isArray(allowed) && allowed.includes(to)
}

/** 计算处置期限（按 SLA 与严重度） */
export function dueDateFrom(severity, createdAt, slaDays = DEFAULT_SLA_DAYS) {
  const days = slaDays[severity] ?? slaDays.medium
  const base = createdAt ? new Date(createdAt) : new Date()
  const due = new Date(base.getTime() + days * 24 * 3600 * 1000)
  return due
}

/** 计算距今天数（用于告警存活时长） */
export function ageInDays(from, to = new Date()) {
  if (!from) return 0
  const start = new Date(from)
  return Math.max(0, Math.floor((new Date(to) - start) / (24 * 3600 * 1000)))
}

/** 判断是否超期 */
export function isOverdue(dueAt, now = new Date()) {
  if (!dueAt) return false
  return new Date(dueAt) < new Date(now)
}

/** 按严重度排序 */
export function bySeverity(a, b) {
  return severityMeta(a.severity).order - severityMeta(b.severity).order
}

/** 格式化日期时间 */
export function formatDateTime(d) {
  const date = d ? new Date(d) : new Date()
  const p = n => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())} ${p(date.getHours())}:${p(date.getMinutes())}`
}

/** 格式化日期 */
export function formatDate(d) {
  const date = d ? new Date(d) : new Date()
  const p = n => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`
}
