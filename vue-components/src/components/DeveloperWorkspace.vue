<template>
  <section class="space-y-6">
    <div class="flex items-end justify-between gap-6">
      <div>
        <div class="flex items-center gap-3 mb-2">
          <span class="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm">
            <span class="material-icons-round text-xl">person</span>
          </span>
          <div>
            <div class="text-2xl font-bold text-slate-900 dark:text-white">上午好，James</div>
            <p class="text-sm text-slate-500 dark:text-slate-400 !mb-0 mt-1">这里是与你相关的项目动态和待处理工作。</p>
          </div>
        </div>
      </div>
      <div class="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
        <span class="material-icons-round text-base">sync</span>
        数据更新于 2 分钟前
      </div>
    </div>

    <div class="grid grid-cols-1 xl:grid-cols-12 gap-6">
      <div class="xl:col-span-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-sm overflow-hidden">
        <div class="px-6 pt-5 border-b border-slate-100 dark:border-slate-700">
          <div class="flex items-center justify-between mb-4">
            <div>
              <h2 class="text-base font-bold text-slate-900 dark:text-white !mb-0">我的项目</h2>
              <p class="text-xs text-slate-500 dark:text-slate-400 !mb-0 mt-1">仅展示你有权限访问的项目</p>
            </div>
            <button class="text-sm text-primary font-medium" @click="$emit('navigate-projects')">查看全部</button>
          </div>
          <div class="flex gap-6">
            <button
              v-for="tab in projectTabs"
              :key="tab.id"
              class="pb-3 text-sm border-b-2 transition-colors"
              :class="activeProjectType === tab.id ? 'text-primary border-primary-fg font-semibold' : 'text-slate-500 border-transparent hover:text-slate-800 dark:hover:text-white'"
              @click="activeProjectType = tab.id"
            >
              {{ tab.label }} <span class="ml-1 text-xs">{{ projectCount(tab.id) }}</span>
            </button>
          </div>
        </div>
        <div class="divide-y divide-slate-100 dark:divide-slate-700">
          <button
            v-for="project in visibleProjects"
            :key="project.name"
            class="w-full px-6 py-4 flex items-center gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-700/40 transition-colors"
            @click="openDetail('project', project)"
          >
            <span class="w-9 h-9 rounded-lg flex items-center justify-center" :class="project.type === 'open' ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30' : 'bg-indigo-50 text-indigo-600 dark:bg-indigo-900/30'">
              <span class="material-icons-round text-lg">{{ project.type === 'open' ? 'public' : 'lock' }}</span>
            </span>
            <span class="min-w-0 flex-1">
              <span class="block text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">{{ project.name }}</span>
              <span class="flex items-center gap-1.5 mt-1.5 min-w-0">
                <span
                  class="shrink-0 text-[10px] px-1.5 py-0.5 rounded font-medium"
                  :class="project.type === 'open' ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-300' : 'bg-indigo-50 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-300'"
                >{{ project.type === 'open' ? '开源' : '内源' }}</span>
                <span class="shrink-0 text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300 font-medium">{{ project.role }}</span>
                <span class="text-xs text-slate-400 truncate">{{ project.updated }}</span>
              </span>
            </span>
            <span class="text-xs text-slate-400 flex items-center gap-1"><span class="material-icons-round text-sm">star_outline</span>{{ project.stars }}</span>
          </button>
        </div>
      </div>

      <div class="xl:col-span-8 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-sm overflow-hidden">
        <div class="px-6 pt-5 border-b border-slate-100 dark:border-slate-700">
          <div class="flex items-center justify-between mb-4">
            <div>
              <h2 class="text-base font-bold text-slate-900 dark:text-white !mb-0">待我处理</h2>
              <p class="text-xs text-slate-500 dark:text-slate-400 !mb-0 mt-1">指派给你或等待你评审的工作项</p>
            </div>
            <span class="text-xs px-2.5 py-1 rounded-full bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-300">{{ pendingTotal }} 项待处理</span>
          </div>
          <div class="flex gap-2 pb-4">
            <button
              v-for="filter in workFilters"
              :key="filter.id"
              class="px-3 py-1.5 rounded-lg text-sm font-medium transition-colors"
              :class="activeWorkType === filter.id ? 'ds-nav-selected shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-300'"
              @click="activeWorkType = filter.id"
            >{{ filter.label }} {{ workCount(filter.id) }}</button>
          </div>
        </div>
        <div class="divide-y divide-slate-100 dark:divide-slate-700">
          <button v-for="item in visibleWorkItems" :key="item.id" class="w-full px-6 py-3.5 flex items-center gap-4 text-left hover:bg-slate-50 dark:hover:bg-slate-700/40 transition-colors" @click="openDetail('work', item)">
            <span class="material-icons-round text-xl" :class="workTypeMeta[item.type].color">{{ workTypeMeta[item.type].icon }}</span>
            <span class="min-w-0 flex-1">
              <span class="flex items-center gap-2">
                <span class="text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">{{ item.title }}</span>
                <span v-if="item.urgent" class="shrink-0 text-[10px] px-1.5 py-0.5 rounded bg-red-50 text-red-600 dark:bg-red-900/30">紧急</span>
              </span>
              <span class="block text-xs text-slate-400 mt-1">{{ item.project }} · {{ item.action }}</span>
            </span>
            <span class="text-xs text-slate-400 shrink-0">{{ item.time }}</span>
            <span class="material-icons-round text-slate-300 text-lg">chevron_right</span>
          </button>
        </div>
      </div>
    </div>

    <div class="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-sm overflow-hidden">
      <div class="px-6 py-5 flex items-center justify-between border-b border-slate-100 dark:border-slate-700">
        <div>
          <h2 class="text-base font-bold text-slate-900 dark:text-white !mb-0">最近运行的流水线</h2>
          <p class="text-xs text-slate-500 dark:text-slate-400 !mb-0 mt-1">你最近触发或关注项目的运行记录</p>
        </div>
        <button class="text-sm text-primary font-medium" @click="$emit('navigate-pipelines')">查看全部记录</button>
      </div>
      <div class="grid grid-cols-1 xl:grid-cols-3 xl:divide-x divide-y xl:divide-y-0 divide-slate-100 dark:divide-slate-700">
        <button v-for="run in pipelineRuns" :key="run.id" class="p-5 text-left hover:bg-slate-50 dark:hover:bg-slate-700/40 transition-colors" @click="openDetail('pipeline', run)">
          <div class="flex items-start gap-3">
            <span class="w-9 h-9 rounded-full flex items-center justify-center" :class="run.statusClass">
              <span class="material-icons-round text-lg">{{ run.icon }}</span>
            </span>
            <span class="min-w-0 flex-1">
              <span class="flex items-center justify-between gap-2">
                <span class="text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">{{ run.project }}</span>
                <span class="text-xs font-medium" :class="run.textClass">{{ run.status }}</span>
              </span>
              <span class="block text-xs text-slate-500 dark:text-slate-400 mt-1 truncate">{{ run.pipeline }} · {{ run.branch }}</span>
              <span class="block text-xs text-slate-400 mt-2">{{ run.trigger }} · {{ run.time }} · {{ run.duration }}</span>
            </span>
          </div>
        </button>
      </div>
    </div>

    <div v-if="selectedDetail" class="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 p-6" @click.self="selectedDetail = null">
      <div class="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-800 p-7 shadow-2xl">
        <div class="flex items-start justify-between gap-4"><div><div class="text-xs font-bold text-primary mb-2">{{ detailTypeLabel }}</div><h3 class="text-xl font-black text-slate-900 dark:text-white">{{ detailTitle }}</h3></div><button class="text-slate-400" @click="selectedDetail = null"><span class="material-icons-round">close</span></button></div>
        <div class="mt-6 space-y-3 text-sm"><p v-for="row in detailRows" :key="row.label" class="flex justify-between gap-6 !mb-0"><span class="text-slate-400">{{ row.label }}</span><strong class="text-right">{{ row.value }}</strong></p></div>
        <button class="ds-btn-ghost mt-7 w-full rounded-xl px-5 py-3 text-sm font-bold" @click="selectedDetail = null">关闭详情</button>
      </div>
    </div>
  </section>
</template>

<script>
export default {
  name: 'DeveloperWorkspace',
  emits: ['navigate-projects', 'navigate-pipelines'],
  data() {
    return {
      activeProjectType: 'open',
      activeWorkType: 'all',
      selectedDetail: null,
      projectTabs: [
        { id: 'open', label: '开源项目', count: 8 },
        { id: 'inner', label: '内源项目', count: 12 }
      ],
      projects: [
        { name: 'openEuler / community', type: 'open', role: '维护者', updated: '12 分钟前更新', stars: '3.2k' },
        { name: 'MindSpore / docs', type: 'open', role: '开发者', updated: '昨天更新', stars: '1.8k' },
        { name: 'CANN / samples', type: 'open', role: '访客', updated: '3 天前更新', stars: '864' },
        { name: 'commerce / checkout', type: 'inner', role: '开发者', updated: '8 分钟前更新', stars: '42' },
        { name: 'platform / developer-portal', type: 'inner', role: '管理员', updated: '2 小时前更新', stars: '76' },
        { name: 'data / metric-center', type: 'inner', role: '维护者', updated: '昨天更新', stars: '31' }
      ],
      workFilters: [
        { id: 'all', label: '全部', count: 11 },
        { id: 'issue', label: 'Issue', count: 4 },
        { id: 'pr', label: 'PR', count: 5 },
        { id: 'discussion', label: '讨论', count: 2 }
      ],
      workTypeMeta: {
        issue: { icon: 'error_outline', color: 'text-emerald-500' },
        pr: { icon: 'call_merge', color: 'text-violet-500' },
        discussion: { icon: 'forum', color: 'text-blue-500' }
      },
      workItems: [
        { id: 1, type: 'pr', title: 'feat: 支持订单批量退款', project: 'commerce / checkout', action: '等待你评审', time: '18 分钟前', urgent: true },
        { id: 2, type: 'issue', title: '结算页偶现优惠金额计算错误', project: 'commerce / checkout', action: '已指派给你', time: '1 小时前', urgent: true },
        { id: 3, type: 'discussion', title: '开发者门户 2.0 信息架构提案', project: 'platform / developer-portal', action: '提到了你', time: '3 小时前' },
        { id: 4, type: 'pr', title: 'fix: 修正向量检索的超时重试逻辑', project: 'data / metric-center', action: '等待你评审', time: '昨天' },
        { id: 5, type: 'issue', title: '补充 ARM 环境部署指引', project: 'openEuler / community', action: '已指派给你', time: '昨天' }
      ],
      pipelineRuns: [
        { id: 1, project: 'commerce / checkout', pipeline: 'PR 验证', branch: 'feat/refund', status: '运行中', icon: 'sync', statusClass: 'bg-blue-50 text-blue-600 dark:bg-blue-900/30', textClass: 'text-blue-600', trigger: '你触发', time: '5 分钟前', duration: '03:42' },
        { id: 2, project: 'platform / developer-portal', pipeline: '主干构建', branch: 'main', status: '成功', icon: 'check', statusClass: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30', textClass: 'text-emerald-600', trigger: '合并触发', time: '1 小时前', duration: '08:16' },
        { id: 3, project: 'data / metric-center', pipeline: '集成测试', branch: 'fix/retry', status: '失败', icon: 'close', statusClass: 'bg-red-50 text-red-600 dark:bg-red-900/30', textClass: 'text-red-600', trigger: '你触发', time: '昨天', duration: '12:08' }
      ]
    }
  },
  computed: {
    visibleProjects() {
      return this.projects.filter(project => project.type === this.activeProjectType)
    },
    visibleWorkItems() {
      return this.activeWorkType === 'all' ? this.workItems : this.workItems.filter(item => item.type === this.activeWorkType)
    },
    pendingTotal() {
      return this.workItems.length
    },
    detailTypeLabel() {
      return { project: '项目详情', work: '工作项详情', pipeline: '流水线详情' }[this.selectedDetail?.type]
    },
    detailTitle() {
      const item = this.selectedDetail?.item
      return item?.title || item?.name || item?.project || ''
    },
    // 详情弹窗 key → 中文标签映射（覆盖项目 / 工作项 / 流水线详情可能出现的所有字段）
    detailKeyLabels() {
      return {
        name: '名称',
        type: '类型',
        role: '角色',
        updated: '更新时间',
        stars: 'Star 数',
        title: '标题',
        project: '所属项目',
        action: '当前状态',
        time: '时间',
        pipeline: '流水线',
        trigger: '触发方式',
        branch: '分支',
        status: '状态',
        duration: '耗时'
      }
    },
    detailRows() {
      const item = this.selectedDetail?.item || {}
      return Object.entries(item)
        .filter(([key]) => !['id', 'icon', 'statusClass', 'textClass', 'urgent'].includes(key))
        .slice(0, 6)
        .map(([key, value]) => ({ label: this.detailKeyLabels[key] || key, value }))
    }
  },
  methods: {
    openDetail(type, item) { this.selectedDetail = { type, item } },
    projectCount(type) { return this.projects.filter(project => project.type === type).length },
    workCount(type) { return type === 'all' ? this.workItems.length : this.workItems.filter(item => item.type === type).length }
  }
}
</script>
