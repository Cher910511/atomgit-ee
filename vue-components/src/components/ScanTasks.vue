<template>
  <div class="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
    <!-- Header -->
    <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-6 mb-8">
      <div class="space-y-4">
        <div class="flex items-center gap-4">
          <ViewSelector :selected-view="internalSelectedView" @change="handleViewChange" />
          <div class="w-px h-8 bg-border"></div>
          <h1 class="ds-section-title" style="margin-bottom:0">扫描任务</h1>
        </div>
        <p class="text-sm text-fg-2 font-medium max-w-2xl">
          管理企业代码资产的检测队列、调度周期与失败重试。检测由 tosslib 引擎执行，结论自动回流到安全总览与各风险清单。
        </p>
      </div>
      <div class="flex items-center gap-3">
        <button class="ds-btn ds-btn-ghost" @click="refreshQueue">
          <span class="material-icons-round">refresh</span>
          刷新队列
        </button>
        <button class="ds-btn ds-btn-primary" @click="showScheduleModal = true">
          <span class="material-icons-round">schedule</span>
          调度设置
        </button>
      </div>
    </div>

    <!-- Alert -->
    <AlertBanner
      v-model="showAlert"
      type="warning"
      title="扫描覆盖不完整"
      icon="info"
    >
      当前有 {{ failedCount }} 个仓库扫描失败（仓库过大超时 / 二进制包解析失败），这些仓库的风险数据不是最新，请重试或调整扫描范围。
    </AlertBanner>

    <!-- KPI -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      <div v-for="stat in stats" :key="stat.label" class="ds-card p-6">
        <div class="flex items-center justify-between mb-4">
          <span class="ds-stat-label">{{ stat.label }}</span>
          <div class="w-10 h-10 rounded-xl flex items-center justify-center" :class="stat.iconBg">
            <span class="material-icons-round text-lg" :class="stat.iconColor">{{ stat.icon }}</span>
          </div>
        </div>
        <div class="flex items-baseline gap-2">
          <span class="ds-stat-value text-4xl">{{ stat.value }}</span>
          <span class="ds-stat-label">{{ stat.unit }}</span>
        </div>
        <p class="text-xs font-medium mt-3 text-fg-3">{{ stat.description }}</p>
      </div>
    </div>

    <!-- Task Table -->
    <div class="ds-card overflow-hidden">
      <div class="px-6 py-4 border-b border-border flex flex-wrap justify-between items-center gap-4">
        <div class="flex items-center gap-3">
          <h3 class="text-sm font-semibold text-fg">扫描队列</h3>
          <span class="ds-badge">{{ tasks.length }} 个任务</span>
        </div>
        <div class="flex items-center gap-3">
          <div class="relative">
            <span class="material-icons-round absolute left-3 top-1/2 -translate-y-1/2 text-fg-3" style="font-size:18px;">search</span>
            <input
              v-model="searchQuery"
              type="text"
              class="ds-input pl-10 w-64"
              placeholder="搜索仓库或制品名称..."
            />
          </div>
          <div class="ds-segment">
            <button
              v-for="f in statusFilters"
              :key="f.id"
              class="ds-segment-item"
              :class="{ active: statusFilter === f.id }"
              @click="statusFilter = f.id"
            >
              {{ f.label }}
              <span class="ds-segment-count">{{ countByStatus(f.id) }}</span>
            </button>
          </div>
        </div>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="text-xs font-semibold text-fg-3 uppercase tracking-wider border-b border-border">
              <th class="px-6 py-4">扫描对象</th>
              <th class="px-6 py-4">扫描 Ref</th>
              <th class="px-6 py-4">触发方式</th>
              <th class="px-6 py-4">检测项</th>
              <th class="px-6 py-4">状态</th>
              <th class="px-6 py-4">扫描时间</th>
              <th class="px-6 py-4 text-right">操作</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-border">
            <tr
              v-for="task in filteredTasks"
              :key="task.id"
              class="hover:bg-surface-2 transition-colors"
            >
              <td class="px-6 py-5">
                <div class="flex flex-col">
                  <span class="text-sm font-semibold text-fg">{{ task.target }}</span>
                  <span class="text-xs text-fg-3 mt-0.5">{{ task.scope }} · {{ task.scanType }}</span>
                </div>
              </td>
              <td class="px-6 py-5">
                <div class="flex flex-col gap-0.5">
                  <span class="text-xs font-medium text-fg-2 font-mono flex items-center gap-1">
                    <span class="material-icons-round text-fg-3" style="font-size:13px;">call_split</span>
                    {{ task.ref }}
                  </span>
                  <span
                    v-if="task.commit"
                    class="text-[10px] text-fg-3 font-mono"
                    :title="`本次扫描的提交：${task.commit}`"
                  >{{ shortCommit(task.commit) }}</span>
                  <span v-else class="text-[10px] text-fg-3">—</span>
                </div>
              </td>
              <td class="px-6 py-5">
                <span class="ds-badge">{{ task.trigger }}</span>
              </td>
              <td class="px-6 py-5">
                <div class="flex flex-wrap gap-1.5 max-w-xs">
                  <span
                    v-for="g in task.groups"
                    :key="g"
                    class="text-xs px-2 py-0.5 rounded bg-surface-2 text-fg-2 border border-border"
                  >{{ g }}</span>
                </div>
              </td>
              <td class="px-6 py-5">
                <div class="flex flex-col gap-2 min-w-[140px]">
                  <div class="flex items-center gap-2">
                    <div class="w-1.5 h-1.5 rounded-full" :class="task.statusDot"></div>
                    <span class="text-xs font-semibold text-fg">{{ task.statusText }}</span>
                  </div>
                  <div v-if="task.status === 'scanning'" class="ds-progress h-1.5">
                    <div class="ds-progress-bar" :style="{ width: task.progress + '%' }"></div>
                  </div>
                  <span v-else-if="task.status === 'failed'" class="text-xs text-danger font-medium">
                    {{ task.failReason }}
                  </span>
                </div>
              </td>
              <td class="px-6 py-5">
                <span class="text-xs text-fg-2 font-medium ds-num">{{ task.scanTime }}</span>
              </td>
              <td class="px-6 py-5 text-right">
                <div class="flex items-center justify-end gap-2">
                  <button
                    v-if="task.status === 'failed'"
                    class="ds-btn ds-btn-ghost"
                    style="height:30px;padding:0 10px;font-size:12px;"
                    @click="retryTask(task)"
                  >
                    <span class="material-icons-round" style="font-size:15px;">refresh</span>
                    重试
                  </button>
                  <button
                    v-if="task.status === 'success'"
                    class="ds-link text-xs"
                    @click="openTask(task)"
                  >查看结论</button>
                  <button
                    v-if="task.status === 'queued'"
                    class="text-xs text-fg-3 hover:text-danger transition-colors"
                    @click="cancelTask(task)"
                  >取消</button>
                </div>
              </td>
            </tr>
            <tr v-if="!filteredTasks.length">
              <td colspan="6" class="px-6 py-16 text-center">
                <span class="material-icons-round text-4xl text-fg-3">inbox</span>
                <p class="text-sm text-fg-3 mt-3">当前筛选条件下没有扫描任务</p>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Schedule Modal -->
    <transition
      enter-active-class="transition ease-out duration-300"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition ease-in duration-200"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div v-if="showScheduleModal" class="fixed inset-0 z-[100] flex items-center justify-center p-4">
        <div class="fixed inset-0 bg-slate-900/60 backdrop-blur-sm" @click="showScheduleModal = false"></div>
        <div class="relative w-full max-w-2xl ds-card shadow-lg max-h-[90vh] overflow-hidden flex flex-col z-10">
          <div class="flex items-center justify-between px-6 py-5 border-b border-border shrink-0">
            <div>
              <h2 class="text-lg font-bold text-fg">扫描调度设置</h2>
              <p class="text-xs text-fg-3 mt-0.5">配置全量扫描周期与扫描范围</p>
            </div>
            <button class="ds-btn-icon" @click="showScheduleModal = false">
              <span class="material-icons-round">close</span>
            </button>
          </div>

          <div class="overflow-y-auto p-6 space-y-6">
            <section>
              <label class="ds-stat-label block mb-3">全量扫描周期</label>
              <div class="flex flex-wrap gap-3">
                <button
                  v-for="opt in intervalOptions"
                  :key="opt.value"
                  class="ds-chip"
                  :class="{ 'ds-nav-selected': schedule.interval === opt.value }"
                  @click="schedule.interval = opt.value"
                >{{ opt.label }}</button>
              </div>
            </section>

            <section>
              <label class="ds-stat-label block mb-3">扫描范围</label>
              <div class="space-y-3">
                <label
                  v-for="opt in scopeOptions"
                  :key="opt.value"
                  class="flex items-start gap-3 p-4 rounded-lg border cursor-pointer transition-colors"
                  :class="schedule.scope === opt.value ? 'border-primary bg-primary-soft' : 'border-border hover:border-border-strong'"
                  @click="schedule.scope = opt.value"
                >
                  <input type="radio" :value="opt.value" v-model="schedule.scope" class="mt-1" @click.stop />
                  <div>
                    <div class="text-sm font-semibold text-fg">{{ opt.label }}</div>
                    <div class="text-xs text-fg-3 mt-0.5">{{ opt.desc }}</div>
                  </div>
                </label>
              </div>
            </section>

            <section>
              <label class="ds-stat-label block mb-3">扫描类型</label>
              <div class="space-y-2">
                <label
                  v-for="opt in typeOptions"
                  :key="opt.key"
                  class="flex items-center gap-3 p-3 rounded-lg border border-border hover:border-border-strong cursor-pointer transition-colors"
                >
                  <input type="checkbox" v-model="schedule.types[opt.key]" />
                  <div class="flex-1">
                    <div class="text-sm font-medium text-fg">{{ opt.label }}</div>
                    <div class="text-xs text-fg-3 mt-0.5">{{ opt.desc }}</div>
                  </div>
                </label>
              </div>
            </section>
          </div>

          <div class="px-6 py-4 border-t border-border flex items-center justify-end gap-3 shrink-0">
            <button class="ds-btn ds-btn-ghost" @click="showScheduleModal = false">取消</button>
            <button class="ds-btn ds-btn-primary" @click="saveSchedule">保存设置</button>
          </div>
        </div>
      </div>
    </transition>
  </div>
</template>

<script>
import ViewSelector from './ViewSelector.vue'
import AlertBanner from './AlertBanner.vue'
import { shortCommit } from '../constants/security.js'

export default {
  name: 'ScanTasks',
  components: {
    ViewSelector,
    AlertBanner
  },
  props: {
    selectedView: {
      type: Object,
      default: () => ({ id: 'enterprise', label: '全企业视图 (Enterprise)', orgId: 'enterprise' })
    }
  },
  data() {
    return {
      showAlert: true,
      showScheduleModal: false,
      searchQuery: '',
      statusFilter: 'all',
      internalSelectedView: this.selectedView || { id: 'enterprise', label: '全企业视图 (Enterprise)', orgId: 'enterprise' },
      statusFilters: [
        { id: 'all', label: '全部' },
        { id: 'scanning', label: '扫描中' },
        { id: 'success', label: '成功' },
        { id: 'failed', label: '失败' },
        { id: 'queued', label: '排队中' }
      ],
      schedule: {
        interval: 'weekly',
        scope: 'all',
        types: { source: true, binary: false }
      },
      intervalOptions: [
        { label: '每天', value: 'daily' },
        { label: '每周', value: 'weekly' },
        { label: '每两周', value: 'biweekly' },
        { label: '仅手动', value: 'manual' }
      ],
      scopeOptions: [
        { value: 'all', label: '全部组织', desc: '企业内所有组织的仓库与制品均纳入扫描范围' },
        { value: 'selected', label: '指定组织', desc: '仅扫描选中的组织，适用于分批纳管场景' }
      ],
      typeOptions: [
        { key: 'source', label: '源码包', desc: '对仓库源码与依赖清单执行完整检测' },
        { key: 'binary', label: '二进制包', desc: '对构建产物与制品执行二进制成分分析，耗时较长' }
      ],
      tasks: [
        {
          id: 'T-2401',
          target: 'atomgit-core',
          scope: 'Core Platform Group',
          scanType: '源码包',
          ref: 'main',
          commit: 'e403decb6e20091b5402780a7ccd2085f98aa3cd',
          trigger: '纳管',
          groups: ['漏洞', '成分', '恶意代码', '许可证'],
          status: 'scanning',
          statusText: '扫描中',
          statusDot: 'bg-primary',
          progress: 65,
          scanTime: '2026-09-20 10:27'
        },
        {
          id: 'T-2402',
          target: 'atomgit-ui',
          scope: 'Core Platform Group',
          scanType: '源码包',
          // MR 增量：ref 由事件决定（合并结果），不是某个分支
          ref: 'refs/pull/418/merge',
          commit: '7c1f9a2d4b8e5f3a6c0d9e1b2a4f7c8d3e5b6a9f',
          trigger: 'MR 增量',
          groups: ['漏洞', '成分'],
          status: 'success',
          statusText: '成功',
          statusDot: 'bg-success',
          scanTime: '2026-09-20 09:52'
        },
        {
          id: 'T-2403',
          target: 'cloud-compute-engine',
          scope: 'Cloud Services Team',
          scanType: '二进制包',
          ref: 'release/2.4',
          commit: '2b8c4d6e8f0a1c3e5d7f9b1c3e5a7d9f1b3e5c7a',
          trigger: '流水线',
          groups: ['漏洞', '成分', '许可证'],
          status: 'failed',
          statusText: '失败',
          statusDot: 'bg-danger',
          failReason: '仓库过大，扫描超时（> 30min）',
          scanTime: '2026-09-20 09:15'
        },
        {
          id: 'T-2404',
          target: 'training-scripts-llm',
          scope: 'AI & Data Intelligence',
          scanType: '源码包',
          ref: 'main',
          commit: '5d7f9b1c3e5a7d9f1b3e5c7a9d1f3b5e7a9c1d3f',
          trigger: '纳管',
          groups: ['漏洞', '成分', '恶意代码', '许可证'],
          status: 'failed',
          statusText: '失败',
          statusDot: 'bg-danger',
          failReason: '二进制包解析失败（unrecognized format）',
          scanTime: '2026-09-20 08:40'
        },
        {
          id: 'T-2405',
          target: 'k8s-operator-utils',
          scope: 'Infrastructure & SRE',
          scanType: '源码包',
          ref: 'main',
          commit: '',
          trigger: '周期',
          groups: ['漏洞', '成分', '许可证'],
          status: 'queued',
          statusText: '排队中',
          statusDot: 'bg-warning',
          scanTime: '—'
        },
        {
          id: 'T-2406',
          target: 'registry.atomgit.com/base/java',
          scope: 'platform-images',
          scanType: '二进制包',
          // 制品发布：ref 为打的 Tag
          ref: 'v1.8.0',
          commit: '9c3e5a7d1f3b5e7a9c1d3f5b7e9a1c3d5f7b9e1a',
          trigger: '制品发布',
          groups: ['漏洞', '成分', '恶意代码', '许可证'],
          status: 'success',
          statusText: '成功',
          statusDot: 'bg-success',
          scanTime: '2026-09-19 22:10'
        }
      ]
    }
  },
  computed: {
    filteredTasks() {
      let list = this.tasks
      if (this.statusFilter !== 'all') {
        list = list.filter(t => t.status === this.statusFilter)
      }
      const q = this.searchQuery.trim().toLowerCase()
      if (q) {
        list = list.filter(t =>
          t.target.toLowerCase().includes(q) || t.scope.toLowerCase().includes(q)
        )
      }
      return list
    },
    failedCount() {
      return this.tasks.filter(t => t.status === 'failed').length
    },
    stats() {
      const total = this.tasks.length
      const success = this.tasks.filter(t => t.status === 'success').length
      const scanning = this.tasks.filter(t => t.status === 'scanning').length
      const failed = this.failedCount
      const coverage = total ? Math.round((success / total) * 100) : 0
      return [
        {
          label: '任务总数',
          value: String(total),
          unit: 'Tasks',
          description: '本周期内企业全部扫描任务',
          icon: 'list_alt',
          iconBg: 'bg-info-soft',
          iconColor: 'text-info'
        },
        {
          label: '检测覆盖率',
          value: coverage + '%',
          unit: 'Coverage',
          description: `${success}/${total} 个对象已完成检测`,
          icon: 'verified_user',
          iconBg: 'bg-primary-soft',
          iconColor: 'text-primary-fg'
        },
        {
          label: '进行中',
          value: String(scanning),
          unit: 'Running',
          description: '正在执行的检测任务',
          icon: 'autorenew',
          iconBg: 'bg-info-soft',
          iconColor: 'text-info'
        },
        {
          label: '扫描失败',
          value: String(failed),
          unit: 'Failed',
          description: '需重试或调整扫描范围',
          icon: 'error_outline',
          iconBg: 'bg-danger-soft',
          iconColor: 'text-danger'
        }
      ]
    }
  },
  watch: {
    selectedView: {
      handler(newVal) {
        if (newVal) this.internalSelectedView = newVal
      },
      deep: true
    }
  },
  methods: {
    // 模板里用到的 commit 缩写工具（导入的函数需映射到实例上才能在模板调用）
    shortCommit,
    handleViewChange(view) {
      this.internalSelectedView = view
      this.$emit('view-change', view)
    },
    countByStatus(id) {
      if (id === 'all') return this.tasks.length
      return this.tasks.filter(t => t.status === id).length
    },
    retryTask(task) {
      task.status = 'queued'
      task.statusText = '排队中'
      task.statusDot = 'bg-warning'
      task.failReason = ''
      task.scanTime = '—'
    },
    cancelTask(task) {
      const idx = this.tasks.findIndex(t => t.id === task.id)
      if (idx > -1) this.tasks.splice(idx, 1)
    },
    refreshQueue() {
      // 原型：仅刷新进行中任务的进度展示
      this.tasks.forEach(t => {
        if (t.status === 'scanning' && t.progress < 95) {
          t.progress = Math.min(95, t.progress + 5)
        }
      })
    },
    openTask(task) {
      this.$emit('open-task', task)
    },
    saveSchedule() {
      this.showScheduleModal = false
      this.$emit('schedule-saved', { ...this.schedule })
    }
  }
}
</script>
