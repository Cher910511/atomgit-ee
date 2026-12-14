<template>
  <transition
    enter-active-class="transition ease-out duration-300"
    enter-from-class="opacity-0"
    enter-to-class="opacity-100"
    leave-active-class="transition ease-in duration-200"
    leave-from-class="opacity-100"
    leave-to-class="opacity-0"
  >
    <div v-if="show && alert" class="fixed inset-0 z-[200]">
      <div class="fixed inset-0 bg-slate-900/60 backdrop-blur-sm" @click="$emit('close')"></div>

      <div class="fixed inset-y-0 right-0 w-full max-w-[760px] bg-surface border-l border-border flex flex-col z-10 shadow-lg">
        <!-- 头部 -->
        <div class="px-8 py-6 border-b border-border flex justify-between items-start shrink-0">
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2 mb-2">
              <span class="ds-badge" :class="typeMeta.badge">
                <span class="material-icons-round" style="font-size:13px;">{{ typeMeta.icon }}</span>
                {{ typeMeta.label }}
              </span>
              <span class="ds-badge" :class="sevMeta.badge">{{ sevMeta.label }}</span>
              <span class="ds-badge" :class="alert.baseline ? '' : 'ds-badge-warning'">
                {{ alert.baseline ? '存量' : '增量' }}
              </span>
              <span class="ds-badge" :class="stateInfo.badge">
                <span class="w-1.5 h-1.5 rounded-full" :class="stateInfo.dot"></span>
                {{ stateInfo.label }}
              </span>
            </div>
            <h2 class="text-xl font-bold text-fg font-mono truncate">{{ alert.title }}</h2>
            <p class="text-xs text-fg-3 mt-1.5">{{ alert.org }} / {{ alert.repo }}</p>
          </div>
          <button class="ds-btn-icon shrink-0" @click="$emit('close')">
            <span class="material-icons-round">close</span>
          </button>
        </div>

        <!-- 超期提示 -->
        <div v-if="overdue && isOpen" class="px-8 py-3 bg-danger-soft border-b border-border flex items-center gap-2 shrink-0">
          <span class="material-icons-round text-danger" style="font-size:18px;">schedule</span>
          <span class="text-xs font-semibold text-danger">
            已超期 {{ overdueDays }} 天（处置期限 {{ formatDate(alert.dueAt) }}），已按规则升级至{{ escalationLevel }}
          </span>
        </div>

        <!-- 内容区 -->
        <div class="flex-1 overflow-y-auto px-8 py-6 space-y-8">
          <!-- 检测结论（恶意代码不展示：这些字段在列表里已有，避免重复） -->
          <section v-if="alert.type !== 'malicious'">
            <h3 class="ds-stat-label mb-4">检测结论</h3>
            <div class="grid grid-cols-2 gap-y-5 gap-x-6">
              <div v-for="f in conclusionFields" :key="f.label">
                <p class="text-xs text-fg-3 mb-1">{{ f.label }}</p>
                <p class="text-sm font-semibold" :class="f.class || 'text-fg'">{{ f.value }}</p>
              </div>
            </div>
          </section>

          <!-- 文件基本信息（仅恶意代码） -->
          <template v-if="alert.type === 'malicious'">
            <section>
              <h3 class="ds-stat-label mb-4">文件基本信息</h3>
              <div class="space-y-4">
                <div>
                  <p class="text-xs text-fg-3 mb-1">文件名称</p>
                  <p class="text-sm font-semibold text-fg font-mono break-all">{{ alert.fileName || '—' }}</p>
                </div>
                <div>
                  <p class="text-xs text-fg-3 mb-1">文件位置</p>
                  <p class="text-sm text-fg-2 font-mono break-all leading-relaxed">{{ alert.originalFileName || '—' }}</p>
                </div>
              </div>
            </section>

            <div class="border-t border-border"></div>

            <!-- 威胁内容 -->
            <section>
              <h3 class="ds-stat-label mb-4">威胁内容</h3>
              <div>
                <p class="text-xs text-fg-3 mb-1">检查结果</p>
                <p class="text-sm text-fg-2 leading-relaxed">{{ threatContent || '—' }}</p>
              </div>
            </section>
          </template>

          <!-- 描述（非恶意代码类型） -->
          <section v-else-if="threatContent">
            <h3 class="ds-stat-label mb-3">详情简介</h3>
            <p class="text-sm text-fg-2 leading-relaxed">{{ threatContent }}</p>
          </section>

          <!-- 安全向量（仅漏洞） -->
          <template v-if="alert.vector && alert.vector.length">
            <div class="border-t border-border"></div>
            <section>
              <h3 class="ds-stat-label mb-4">安全向量</h3>
              <div class="grid grid-cols-2 gap-y-4 gap-x-6">
                <div v-for="v in alert.vector" :key="v.label">
                  <p class="text-xs text-fg-3 mb-1">{{ v.label }}</p>
                  <p class="text-sm font-semibold" :class="v.class">{{ v.value }}</p>
                </div>
              </div>
            </section>
          </template>

          <!-- 关键日志（恶意代码）：按命中规则分组 -->
          <template v-if="criticalLogGroups.length">
            <div class="border-t border-border"></div>
            <section>
              <button class="flex items-center justify-between w-full mb-4 group" @click="showLogs = !showLogs">
                <div class="flex items-center gap-2">
                  <h3 class="ds-stat-label">关键日志</h3>
                  <span class="ds-badge">{{ criticalLogGroups.length }} 条规则 · {{ criticalLogLineCount }} 行命中</span>
                </div>
                <span class="material-icons-round text-fg-3 group-hover:text-fg transition-transform" :class="{ 'rotate-180': showLogs }">expand_more</span>
              </button>
              <p v-if="!showLogs" class="text-xs text-fg-3">
                关键日志记录了命中的检测规则及对应代码行，是判定「是否恶意」的证据链，展开可逐条核对。
              </p>
              <div v-else class="space-y-3">
                <div
                  v-for="g in criticalLogGroups"
                  :key="g.rule"
                  class="rounded-lg bg-surface-2 border border-border overflow-hidden"
                >
                  <div class="px-4 py-2.5 border-b border-border flex items-center gap-2">
                    <span class="material-icons-round text-danger" style="font-size:15px;">rule</span>
                    <span class="text-xs font-semibold text-fg font-mono break-all flex-1">{{ g.rule }}</span>
                    <span class="ds-badge shrink-0">{{ g.lines.length }} 行</span>
                  </div>
                  <pre class="text-xs font-mono text-fg-2 leading-relaxed whitespace-pre-wrap break-all p-4">{{ g.lines.join('\n') }}</pre>
                </div>
              </div>
            </section>
          </template>

          <!-- 修复建议：仅漏洞有此结构化字段（tosslib 恶意代码接口不提供修复建议） -->
          <template v-if="alert.type !== 'malicious' && (alert.fixVersion || alert.fixAdvice)">
            <div class="border-t border-border"></div>
            <section>
              <h3 class="ds-stat-label mb-4">修复建议</h3>
              <div class="ds-card p-4">
                <div class="flex items-center gap-3 mb-3">
                  <span class="material-icons-round text-success" style="font-size:20px;">build_circle</span>
                  <span class="text-sm font-semibold text-fg">{{ alert.fixAdvice || '按建议版本升级' }}</span>
                </div>
                <div class="space-y-2 text-xs">
                  <div v-if="alert.fixVersion" class="flex gap-2">
                    <span class="text-fg-3 w-20 shrink-0">补丁版本</span>
                    <span class="text-fg-2 font-mono font-semibold">{{ alert.fixVersion }}</span>
                  </div>
                  <div v-if="alert.fixCompat" class="flex gap-2">
                    <span class="text-fg-3 w-20 shrink-0">修复兼容性</span>
                    <span class="text-fg-2">{{ alert.fixCompat }}</span>
                  </div>
                  <div v-if="alert.fixAdviceId" class="flex gap-2">
                    <span class="text-fg-3 w-20 shrink-0">建议 ID</span>
                    <span class="text-fg-2 font-mono">{{ alert.fixAdviceId }}</span>
                  </div>
                </div>
              </div>
            </section>
          </template>

          <!-- 处置时间线（恶意代码不展示：详情只保留文件信息 / 威胁内容 / 关键日志） -->
          <template v-if="alert.type !== 'malicious'">
            <div class="border-t border-border"></div>
            <section>
              <h3 class="ds-stat-label mb-4">处置时间线</h3>
              <div class="space-y-4">
                <div v-for="(ev, i) in timeline" :key="i" class="flex gap-4">
                  <div class="flex flex-col items-center shrink-0">
                    <div class="w-2 h-2 rounded-full mt-1.5" :class="ev.dot"></div>
                    <div v-if="i < timeline.length - 1" class="w-px flex-1 bg-border mt-1"></div>
                  </div>
                  <div class="flex-1 pb-1">
                    <div class="flex flex-wrap items-center gap-2">
                      <span class="text-sm font-semibold text-fg">{{ ev.label }}</span>
                      <span class="text-xs text-fg-3">{{ ev.at }}</span>
                    </div>
                    <p v-if="ev.detail" class="text-xs text-fg-2 mt-1 leading-relaxed">{{ ev.detail }}</p>
                    <p v-if="ev.actor" class="text-xs text-fg-3 mt-0.5">操作人：{{ ev.actor }}</p>
                  </div>
                </div>
              </div>
            </section>
          </template>

          <!-- 处置区 -->
          <div class="border-t border-border"></div>
          <section class="pb-4">
            <h3 class="ds-stat-label mb-4">处置</h3>

            <!-- 已关闭/已修复：展示结论 + 重开 -->
            <div v-if="!isOpen" class="ds-card p-5">
              <div class="flex items-start gap-3 mb-3">
                <div class="w-9 h-9 rounded-lg flex items-center justify-center shrink-0" :class="stateInfo.badge || 'bg-surface-2'">
                  <span class="material-icons-round text-lg">{{ closedIcon }}</span>
                </div>
                <div class="flex-1">
                  <p class="text-sm font-bold text-fg">{{ closedTitle }}</p>
                  <p class="text-xs text-fg-3 mt-0.5">{{ alert.disposedBy }} · {{ alert.disposedAt }}</p>
                </div>
              </div>
              <p v-if="alert.dismissComment" class="text-sm text-fg-2 leading-relaxed">{{ alert.dismissComment }}</p>

              <div class="flex flex-wrap gap-3 mt-4">
                <button class="ds-btn ds-btn-ghost" @click="reopen">
                  <span class="material-icons-round">replay</span>
                  重新打开
                </button>
                <button v-if="alert.state === 'dismissed'" class="ds-btn ds-btn-ghost" @click="switchToFix">
                  <span class="material-icons-round">build</span>
                  转为修复中
                </button>
              </div>
            </div>

            <!-- 待处理/修复中/已重开：处置动作 -->
            <div v-else class="space-y-5">
              <!-- 快速动作 -->
              <div class="flex flex-wrap gap-3">
                <!-- 恶意代码不提供自动修复 MR：投毒/后门无法靠升版本解决，
                     必须人工定位并替换，这也与 GitHub「只为漏洞告警开 PR、
                     不为恶意代码告警开 PR」的行为一致 -->
                <button
                  v-if="alert.type !== 'malicious'"
                  class="ds-btn ds-btn-primary"
                  @click="createFixMr"
                >
                  <span class="material-icons-round">merge</span>
                  创建修复 MR
                </button>
                <button
                  v-if="alert.state !== 'fixing'"
                  class="ds-btn ds-btn-ghost"
                  @click="markFixing"
                >
                  <span class="material-icons-round">build</span>
                  标记修复中
                </button>
                <button
                  v-if="alert.state === 'fixing'"
                  class="ds-btn ds-btn-ghost"
                  @click="markFixed"
                >
                  <span class="material-icons-round">check</span>
                  标记已修复
                </button>
                <button
                  class="ds-btn ds-btn-ghost"
                  @click="mode = mode === 'dismiss' ? '' : 'dismiss'"
                >
                  <span class="material-icons-round">block</span>
                  关闭告警
                </button>
              </div>

              <!-- 关闭表单 -->
              <div v-if="mode === 'dismiss'" class="ds-card p-5 space-y-4">
                <div>
                  <label class="ds-stat-label block mb-2">关闭原因（必选）</label>
                  <div class="space-y-2">
                    <label
                      v-for="r in dismissReasons"
                      :key="r.code"
                      class="flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors"
                      :class="dismissReason === r.code ? 'border-primary bg-primary-soft' : 'border-border hover:border-border-strong'"
                      @click="dismissReason = r.code"
                    >
                      <input type="radio" :value="r.code" v-model="dismissReason" class="mt-1" @click.stop />
                      <div class="flex-1">
                        <div class="flex flex-wrap items-center gap-2">
                          <span class="text-sm font-semibold text-fg">{{ r.label }}</span>
                          <span v-if="!r.countsMttr" class="ds-badge ds-badge-warning">不计入平均修复时长</span>
                        </div>
                        <p class="text-xs text-fg-3 mt-0.5">{{ r.desc }}</p>
                      </div>
                    </label>
                  </div>
                </div>

                <div>
                  <label class="ds-stat-label block mb-2">
                    关闭备注
                    <span v-if="needComment" class="text-danger">（该原因必填）</span>
                    <span v-else class="text-fg-3">（选填）</span>
                  </label>
                  <textarea
                    v-model="dismissComment"
                    rows="3"
                    class="ds-input"
                    style="height:auto;padding:10px 12px;"
                    placeholder="填写判定依据，将记入告警时间线与企业审计日志..."
                  ></textarea>
                </div>

                <div class="flex items-center gap-3">
                  <button
                    class="ds-btn ds-btn-primary"
                    :class="{ 'opacity-50 cursor-not-allowed': !canDismiss }"
                    :disabled="!canDismiss"
                    @click="confirmDismiss"
                  >
                    确认关闭
                  </button>
                  <button class="ds-btn ds-btn-ghost" @click="mode = ''">取消</button>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  </transition>
</template>

<script>
import {
  ALERT_STATES,
  DISMISS_REASONS,
  riskTypeMeta,
  severityMeta,
  stateMeta,
  dismissReasonMeta,
  ageInDays,
  isOverdue,
  formatDate,
  formatDateTime,
  SLA_ESCALATION,
  parseCriticalLog
} from '../constants/security.js'

export default {
  name: 'AlertDetailDrawer',
  props: {
    show: { type: Boolean, default: false },
    alert: { type: Object, default: null }
  },
  emits: ['close', 'dispose', 'reopen', 'create-fix-mr'],
  data() {
    return {
      showLogs: false,
      mode: '',
      dismissReason: '',
      dismissComment: '',
      dismissReasons: DISMISS_REASONS,
      states: ALERT_STATES
    }
  },
  computed: {
    typeMeta() {
      return riskTypeMeta(this.alert?.type)
    },
    sevMeta() {
      return severityMeta(this.alert?.severity)
    },
    stateInfo() {
      return stateMeta(this.alert?.state)
    },
    isOpen() {
      const s = this.alert?.state
      return s === 'open' || s === 'fixing' || s === 'reopened'
    },
    overdue() {
      return isOverdue(this.alert?.dueAt)
    },
    overdueDays() {
      return ageInDays(this.alert?.dueAt)
    },
    escalationLevel() {
      if (!this.overdue) return '—'
      const d = this.overdueDays
      let level = '项目'
      SLA_ESCALATION.forEach(s => {
        if (d >= s.overDays) level = s.level
      })
      return level
    },
    needComment() {
      const r = dismissReasonMeta(this.dismissReason)
      return r ? r.requireComment : false
    },
    // 威胁内容：恶意代码用 tosslib 的 detectedResult，其他类型回落到 description
    threatContent() {
      const a = this.alert
      if (!a) return ''
      if (a.type === 'malicious') return a.detectResult || a.description || ''
      return a.description || ''
    },
    // 关键日志按 `->规则名` 分组（tosslib critical_log 的原始结构）
    criticalLogGroups() {
      return parseCriticalLog(this.alert?.criticalLog)
    },
    criticalLogLineCount() {
      return this.criticalLogGroups.reduce((sum, g) => sum + g.lines.length, 0)
    },
    canDismiss() {
      if (!this.dismissReason) return false
      if (this.needComment && !this.dismissComment.trim()) return false
      return true
    },
    conclusionFields() {
      const a = this.alert
      if (!a) return []
      const base = []
      if (a.type === 'vuln') {
        base.push(
          { label: 'CVE 编号', value: a.cveId || '—' },
          { label: 'CWE 编号', value: a.cweId || '—' },
          { label: 'CVSS 打分', value: a.cvss || '—', class: 'text-danger' },
          { label: '严重程度', value: this.sevMeta.label, class: this.sevMeta.text },
          { label: '发布时间', value: a.publishedAt || '—' },
          { label: '影响组件', value: a.component || '—' }
        )
      } else if (a.type === 'malicious') {
        base.push(
          { label: '恶意类别', value: a.maliciousCategory || '—' },
          { label: '恶意类型', value: a.maliciousType || '—' },
          { label: '恶意类型小类', value: a.maliciousSubType || '—' },
          { label: '威胁等级', value: a.threatLevel || this.sevMeta.label, class: 'text-danger' },
          { label: '置信度', value: a.confidence || '—' }
        )
      } else if (a.type === 'license') {
        base.push(
          { label: '许可证名称', value: a.licenseName || a.title || '—' },
          { label: '许可证种类', value: a.licenseCategory || '—' },
          { label: '策略归类', value: a.riskClass || '—' },
          { label: '许可证分数', value: a.licenseScore || '—' },
          { label: '影响组件', value: a.component || '—' }
        )
      }
      base.push(
        { label: '首次发现', value: a.firstSeen || '—' },
        { label: '最近发现', value: a.lastSeen || '—' },
        { label: '存活时长', value: ageInDays(a.firstSeen) + ' 天' },
        { label: '处置期限', value: a.dueAt ? formatDate(a.dueAt) : '—', class: this.overdue ? 'text-danger' : 'text-fg' },
        { label: '责任人', value: a.assignee || '未派发' },
        { label: '策略包', value: a.policyPack || '—' }
      )
      return base
    },
    timeline() {
      const a = this.alert
      if (!a) return []
      const list = []
      if (a.firstSeen) {
        list.push({ label: '检出', at: a.firstSeen, actor: '检测引擎', detail: a.traceId ? `扫描链路 ${a.traceId}` : '', dot: 'bg-danger' })
      }
      if (a.assignee && a.assignedAt) {
        list.push({ label: '分派责任人', at: a.assignedAt, actor: a.assignedBy || '组织安全负责人', detail: `指派给 ${a.assignee}`, dot: 'bg-info' })
      }
      if (a.fixMrId) {
        list.push({ label: '创建修复 MR', at: a.fixMrAt, actor: a.disposedBy || '—', detail: a.fixMrId, dot: 'bg-warning' })
      }
      if (a.state === 'fixed') {
        list.push({ label: '复扫确认已修复', at: a.fixedAt, actor: '检测引擎', detail: '复扫未再检出，自动确认', dot: 'bg-success' })
      }
      if (a.state === 'dismissed') {
        const r = dismissReasonMeta(a.dismissReason)
        list.push({
          label: '关闭告警',
          at: a.disposedAt,
          actor: a.disposedBy,
          detail: `原因：${r ? r.label : a.dismissReason || '—'}${a.dismissComment ? '；备注：' + a.dismissComment : ''}`,
          dot: 'bg-fg-3'
        })
      }
      if (a.reopenCount) {
        list.push({ label: `重新打开（第 ${a.reopenCount} 次）`, at: a.reopenedAt, actor: a.reopenedBy, detail: a.reopenReason, dot: 'bg-danger' })
      }
      return list
    },
    closedIcon() {
      return { fixed: 'check_circle', dismissed: 'block' }[this.alert?.state] || 'rule'
    },
    closedTitle() {
      return { fixed: '已修复', dismissed: '已关闭' }[this.alert?.state] || '已处置'
    }
  },
  watch: {
    show(val) {
      if (val) {
        this.mode = ''
        this.dismissReason = ''
        this.dismissComment = ''
        this.showLogs = false
      }
    }
  },
  methods: {
    formatDate,
    formatDateTime,
    createFixMr() {
      this.$emit('create-fix-mr', this.alert)
    },
    markFixing() {
      this.$emit('dispose', {
        alert: this.alert,
        action: 'mark_fixing',
        payload: { state: 'fixing' }
      })
    },
    markFixed() {
      this.$emit('dispose', {
        alert: this.alert,
        action: 'mark_fixed',
        payload: { state: 'fixed' }
      })
    },
    switchToFix() {
      this.$emit('dispose', {
        alert: this.alert,
        action: 'mark_fixing',
        payload: { state: 'fixing' }
      })
    },
    confirmDismiss() {
      if (!this.canDismiss) return
      this.$emit('dispose', {
        alert: this.alert,
        action: 'dismiss',
        payload: {
          state: 'dismissed',
          dismissReason: this.dismissReason,
          dismissComment: this.dismissComment
        }
      })
      this.mode = ''
    },
    reopen() {
      this.$emit('reopen', this.alert)
    }
  }
}
</script>
