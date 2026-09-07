<template>
  <main class="min-w-0 space-y-5">
    <div class="flex flex-wrap justify-between items-center gap-4">
      <div class="flex items-center gap-3 min-w-0">
        <button type="button" aria-label="返回看板列表" class="ds-btn ds-btn-icon" @click="$emit('back')"><span class="material-icons-round">arrow_back</span></button>
        <h1 class="text-2xl font-semibold text-fg break-words">{{ kanbanName }}</h1>
        <span v-if="kanbanStatus === 'closed'" class="ds-badge">已关闭</span>
      </div>
      <div class="flex flex-wrap gap-2">
        <button type="button" class="ds-btn ds-btn-ghost" @click="openSettings">看板设置</button>
        <button type="button" class="ds-btn ds-btn-primary" :disabled="kanbanStatus === 'closed'" @click="openTask()">新建工作项</button>
      </div>
    </div>
    <p class="text-sm text-fg-2">{{ description || '管理当前看板的工作项、负责人和交付状态。' }}</p>
    <p class="text-xs text-fg-3">修改仅在本次看板会话内保存，离开看板栏目或刷新后重置。{{ kanbanStatus === 'closed' ? '已关闭看板仅供查看，可在看板设置中重新开启。' : '' }}</p>
    <p v-if="notice" role="status" class="ds-card p-4 text-sm text-fg-2">{{ notice }}</p>
    <div class="flex gap-2 overflow-x-auto" aria-label="看板视图">
      <button v-for="view in views" :key="view.id" type="button" class="ds-btn shrink-0" :class="activeView === view.id ? 'ds-nav-selected' : 'ds-btn-ghost'" :aria-pressed="activeView === view.id" @click="activeView = view.id">
        <span class="material-icons-round" aria-hidden="true">{{ view.icon }}</span>{{ view.label }}
      </button>
    </div>
    <div class="ds-card p-4 flex flex-wrap items-end gap-3">
      <label class="flex-1 min-w-[180px] text-sm">搜索工作项<input v-model="query" class="ds-input mt-2" placeholder="标题、编号、负责人或标签" /></label>
      <label class="text-sm">事项状态<select v-model="statusFilter" class="ds-input mt-2"><option value="">全部事项</option><option v-for="status in statuses" :key="status">{{ status }}</option></select></label>
      <label class="text-sm">所属项目<select v-model="projectFilter" class="ds-input mt-2"><option value="">全部项目</option><option v-for="project in projects" :key="project">{{ project }}</option></select></label>
      <label class="text-sm">排序<select v-model="sortOrder" class="ds-input mt-2"><option value="created-desc">创建时间从新到旧</option><option value="created-asc">创建时间从旧到新</option><option value="updated-desc">最近更新</option><option value="title">标题排序</option></select></label>
      <button type="button" class="ds-btn ds-btn-ghost" @click="openDateFilter">日期筛选{{ dateFilter.from || dateFilter.to ? ' · 已启用' : '' }}</button>
      <button type="button" class="ds-btn ds-btn-ghost" @click="resetFilters">重置筛选</button>
      <button type="button" class="ds-btn ds-btn-ghost" @click="exportTasks">导出当前结果</button>
    </div>
    <p class="text-sm text-fg-2">匹配 {{ filteredTasks.length }} 项，共 {{ tasks.length }} 项。{{ dateSummary }}</p>
    <div v-if="selectedIds.length" class="ds-card p-4 flex flex-wrap items-center gap-3 text-sm">
      <span>已选择 {{ selectedIds.length }} 项</span>
      <label>批量状态<select v-model="bulkStatus" class="ds-input mt-2"><option v-for="status in statuses" :key="status">{{ status }}</option></select></label>
      <button type="button" class="ds-btn ds-btn-primary" :disabled="kanbanStatus === 'closed'" @click="applyBulkStatus">应用状态</button>
      <button type="button" class="ds-btn ds-btn-ghost" @click="selectedIds = []">取消选择</button>
    </div>
    <p v-if="!filteredTasks.length" class="ds-card p-8 text-center text-fg-2">{{ tasks.length ? '没有符合条件的工作项，请调整筛选。' : '此看板暂无工作项。' }}</p>
    <div v-if="activeView === 'table' && filteredTasks.length" class="ds-card overflow-x-auto">
      <table class="w-full min-w-[1040px] text-left text-sm">
        <thead><tr class="bg-surface-2 text-fg-2">
          <th class="p-3"><input type="checkbox" aria-label="选择当前筛选的全部工作项" :checked="allSelected" :indeterminate.prop="selectedIds.length > 0 && !allSelected" @change="toggleAll($event.target.checked)" /></th>
          <th class="p-3">标题</th><th class="p-3">负责人</th><th class="p-3">标签</th><th class="p-3">创建时间</th><th class="p-3">所属项目</th><th class="p-3">状态与操作</th>
        </tr></thead>
        <tbody><tr v-for="item in paginatedTasks" :key="item.id" class="border-t border-border">
          <td class="p-3"><input v-model="selectedIds" type="checkbox" :value="item.id" :aria-label="`选择工作项 ${item.id}`" /></td>
          <td class="p-3 min-w-[260px]"><span class="text-xs text-fg-3">#{{ item.id }}</span><button type="button" class="block text-left text-primary font-medium mt-1" @click="openTask(item)">{{ item.title }}</button><p v-if="item.subtasks" class="text-xs text-fg-3 mt-1">子任务 {{ item.subtasks.done }}／{{ item.subtasks.total }} 完成</p></td>
          <td class="p-3">{{ item.owner }}</td>
          <td class="p-3"><div class="flex flex-wrap gap-1"><span v-for="tag in item.labels" :key="tag" class="ds-badge">{{ tag }}</span></div></td>
          <td class="p-3 whitespace-nowrap text-fg-2">{{ item.createdAt.slice(0, 10) }}</td>
          <td class="p-3 text-fg-2">{{ item.projectPath }}</td>
          <td class="p-3"><span :class="statusClass(item.status)">{{ item.status }}</span><button type="button" class="ds-btn ds-btn-ghost mt-2" @click="openTask(item)">{{ kanbanStatus === 'closed' ? '查看' : '编辑' }}</button></td>
        </tr></tbody>
      </table>
    </div>
    <div v-if="activeView === 'table' && filteredTasks.length" class="flex justify-center items-center gap-3 text-sm">
      <button type="button" class="ds-btn ds-btn-ghost" :disabled="currentPage === 1" @click="currentPage--">上一页</button>
      <span>第 {{ currentPage }}／{{ totalPages }} 页</span>
      <button type="button" class="ds-btn ds-btn-ghost" :disabled="currentPage === totalPages" @click="currentPage++">下一页</button>
    </div>
    <div v-if="activeView === 'analytics'" class="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
      <button v-for="stat in statusStats" :key="stat.status" type="button" class="ds-card p-6 text-left" @click="statusFilter = statusFilter === stat.status ? '' : stat.status">
        <span class="text-sm text-fg-2">{{ stat.status }}</span><span class="block text-3xl ds-num my-3 text-fg">{{ stat.count }}</span>
        <span class="block h-2 rounded bg-surface-2 overflow-hidden"><span class="block h-full bg-primary" :style="{ width: stat.percent + '%' }"></span></span>
        <span class="block text-xs text-fg-3 mt-2">占当前结果 {{ stat.percent }}％ · 点击筛选</span>
      </button>
    </div>
    <div v-if="activeView === 'users' || activeView === 'labels'" class="grid lg:grid-cols-2 gap-4">
      <p class="text-xs text-fg-3 lg:col-span-2">一项工作可属于多个{{ activeView === 'users' ? '负责人' : '标签' }}组，各组数量可能重叠。</p>
      <section v-for="group in taskGroups" :key="group.name" class="ds-card p-5 space-y-3">
        <h2 class="font-semibold text-fg">{{ group.name }} <span class="text-fg-3 ds-num">{{ group.tasks.length }}</span></h2>
        <button v-for="item in group.tasks" :key="item.id" type="button" class="block w-full text-left border-t border-border py-3 text-sm text-primary" @click="openTask(item)">#{{ item.id }} {{ item.title }} <span :class="statusClass(item.status)">{{ item.status }}</span></button>
      </section>
    </div>
    <div v-if="activeView === 'text'" class="space-y-4">
      <article v-for="item in filteredTasks" :key="item.id" class="ds-card p-6 space-y-3">
        <button type="button" class="text-primary font-semibold text-left" @click="openTask(item)">#{{ item.id }} {{ item.title }}</button>
        <p class="text-sm text-fg-2">{{ item.owner }} · {{ item.projectPath }} · {{ item.status }}</p>
        <p class="text-sm text-fg whitespace-pre-wrap">{{ item.description || '暂无工作项描述。' }}</p>
      </article>
    </div>
    <dialog ref="taskEditor" class="ds-card text-fg p-6 w-[calc(100%_-_2rem)] max-w-xl max-h-[85vh] overflow-y-auto" aria-labelledby="kanban-task-title">
      <form class="space-y-4" @submit.prevent="saveTask">
        <h2 id="kanban-task-title" class="ds-section-title">{{ taskDraft.id ? '工作项详情' : '新建工作项' }}</h2>
        <fieldset :disabled="kanbanStatus === 'closed'" class="space-y-4">
          <label class="block text-sm">工作项标题<input v-model="taskDraft.title" autofocus required maxlength="200" class="ds-input mt-2" /></label>
          <label class="block text-sm">负责人<input v-model="taskDraft.owner" maxlength="100" class="ds-input mt-2" placeholder="未分配，多人用逗号分隔" /></label>
          <label class="block text-sm">项目路径<input v-model="taskDraft.projectPath" required maxlength="160" class="ds-input mt-2" placeholder="namespace/project" /></label>
          <label class="block text-sm">工作项状态<select v-model="taskDraft.status" class="ds-input mt-2"><option v-for="status in statuses" :key="status">{{ status }}</option></select></label>
          <label class="block text-sm">标签<input v-model="taskDraft.labelsInput" maxlength="500" class="ds-input mt-2" placeholder="多个标签用逗号分隔" /></label>
          <label class="block text-sm">截止日期<input v-model="taskDraft.dueDate" type="date" class="ds-input mt-2" /></label>
          <label class="block text-sm">工作项描述<textarea v-model="taskDraft.description" maxlength="2000" rows="4" class="ds-input mt-2 h-auto py-2"></textarea></label>
        </fieldset>
        <p v-if="editorError" role="alert" class="text-sm text-danger">{{ editorError }}</p>
        <div class="flex justify-end gap-3"><button type="button" class="ds-btn ds-btn-ghost" @click="$refs.taskEditor.close()">{{ kanbanStatus === 'closed' ? '关闭' : '取消' }}</button><button v-if="kanbanStatus !== 'closed'" type="submit" class="ds-btn ds-btn-primary">保存工作项</button></div>
      </form>
    </dialog>
    <dialog ref="dateEditor" class="ds-card text-fg p-6 w-[calc(100%_-_2rem)] max-w-lg max-h-[85vh] overflow-y-auto" aria-labelledby="kanban-date-title">
      <form class="space-y-4" @submit.prevent="applyDateFilter">
        <h2 id="kanban-date-title" class="ds-section-title">日期筛选</h2>
        <label class="block text-sm">日期字段<select v-model="dateDraft.field" autofocus class="ds-input mt-2"><option value="createdAt">创建时间</option><option value="updatedAt">更新时间</option><option value="dueDate">截止时间</option></select></label>
        <div class="flex flex-wrap gap-2"><button v-for="range in dateRanges" :key="range" type="button" class="ds-btn ds-btn-ghost" @click="setDateRange(range)">{{ range }}</button></div>
        <label class="block text-sm">开始日期<input v-model="dateDraft.from" type="date" class="ds-input mt-2" /></label>
        <label class="block text-sm">结束日期<input v-model="dateDraft.to" type="date" class="ds-input mt-2" /></label>
        <p v-if="dateError" role="alert" class="text-sm text-danger">{{ dateError }}</p>
        <div class="flex flex-wrap justify-end gap-2"><button type="button" class="ds-btn ds-btn-ghost" @click="dateDraft.from = ''; dateDraft.to = ''">清空日期</button><button type="button" class="ds-btn ds-btn-ghost" @click="$refs.dateEditor.close()">取消</button><button type="submit" class="ds-btn ds-btn-primary">应用日期筛选</button></div>
      </form>
    </dialog>
    <dialog ref="settingsEditor" class="ds-card text-fg p-6 w-[calc(100%_-_2rem)] max-w-lg max-h-[85vh] overflow-y-auto" aria-labelledby="kanban-settings-title">
      <form class="space-y-4" @submit.prevent="saveSettings">
        <h2 id="kanban-settings-title" class="ds-section-title">看板设置</h2>
        <label class="block text-sm">看板名称<input v-model="boardDraft.name" autofocus required maxlength="100" class="ds-input mt-2" /></label>
        <label class="block text-sm">看板描述<textarea v-model="boardDraft.description" maxlength="500" class="ds-input mt-2 h-24 py-2"></textarea></label>
        <label class="block text-sm">默认视图<select v-model="boardDraft.defaultView" class="ds-input mt-2"><option v-for="view in views" :key="view.id" :value="view.id">{{ view.label }}</option></select></label>
        <label class="block text-sm">看板状态<select v-model="boardDraft.status" class="ds-input mt-2"><option value="open">开启</option><option value="closed">关闭</option></select></label>
        <p v-if="settingsError" role="alert" class="text-sm text-danger">{{ settingsError }}</p>
        <div class="flex justify-end gap-3"><button type="button" class="ds-btn ds-btn-ghost" @click="$refs.settingsEditor.close()">取消</button><button type="submit" class="ds-btn ds-btn-primary">保存看板设置</button></div>
      </form>
    </dialog>
  </main>
</template>

<script>
const seedTasks = [
        {
          id: 223,
          typeIcon: 'check_circle_outline',
          typeColor: 'text-emerald-500',
          title: '第一版 UI 设计界面列表 - 需要跟进设计稿的复核工作',
          subtasks: { done: 3, total: 5 },
          assignees: [
            'https://lh3.googleusercontent.com/aida-public/AB6AXuCQx2Va1PVoek9btg-BJURsWBQ5zUz_oGT5s0xTdTKGUAOPUL0XFBluqx5QrJddYtasjmBoLbzObQf4zn8FBfYP7rcNNXJPFGKxdLsfxr1R1WSKbMJtDjCoJuQK5ObX_zHF-7hxW00fFNpd_0pQG54su5DyQCOSXYKVUdhblS7mZuc_oUbxrroqxDho8KH_62duPy1CIkcnpu4B2-AiFzjUQu-vG5S3oNEgKjfoSK5awmcK7zCCnrYuYp75pEL3jCf9zeR5zrdu1qLd'
          ],
          extraAssignees: 2,
          tags: [
            { name: 'bug', classes: 'bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800' },
            { name: 'high priority', classes: 'bg-orange-50 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300 border-orange-200 dark:border-orange-800' }
          ],
          date: '24/04/05',
          time: '14:20',
          projectPath: 'gitoc/design-sys',
          status: '完成',
          statusClasses: 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800'
        },
        {
          id: 224,
          typeIcon: 'radio_button_checked',
          typeColor: 'text-primary',
          title: '项目进度看板组件开发 #223',
          assignees: [
            'https://lh3.googleusercontent.com/aida-public/AB6AXuBDWGsrN6O7Sc5B1uD4yWFueZaXADUl6grk2hLjsccOD7e7Nk_6iifQF3_mTeu2_-mIx1EEsav4NzdnNX3YqEHXy-kl8MkjTPYHzeIsnDXrs_8erTNz-V-Q5GGIgtU3T_RU1YtX5yyLkabngdeYMHoP-NiwadcufZYiMJa4NAZo93-BnjaCMN-01_DmBXCqB_jzstq40Tqq9Xw3uxJwBc4KjHWJhOj7ZeWeg50iHIqGiSEo5g6W72-SrihoN1LbbDhzt-63EVuGvnTe'
          ],
          tags: [
            { name: 'feature', classes: 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800' },
            { name: 'assigned', classes: 'bg-purple-50 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800' }
          ],
          date: '24/04/05',
          time: '11:00',
          projectPath: 'gitoc/frontend',
          status: '进行中',
          statusClasses: 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800'
        },
        {
          id: 225,
          typeIcon: 'remove_circle_outline',
          typeColor: 'text-slate-400',
          title: '通用项目卡片组件 #225',
          team: true,
          tags: [
            { name: 'duplicate', classes: 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700' },
            { name: 'help wanted', classes: 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800' }
          ],
          date: '24/04/05',
          time: '09:15',
          projectPath: 'gitoc/common-ui',
          status: '已取消',
          statusClasses: 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
        },
        {
          id: 226,
          typeIcon: 'check_circle_outline',
          typeColor: 'text-emerald-500',
          title: '新建资源警告逻辑 #226',
          assignees: [
            'https://lh3.googleusercontent.com/aida-public/AB6AXuDaYI-r7pQqUbRizMLvSmm1JB-HFwJdrwK06udYUlznOeFDbyHuE8oyky-kqGrGu4nG5QF7qoFkZi0Zxw-XJdGAqmVvFIhIfdIAQ0jSyDYENFOiAnwcVV1yOl04NcVNfzro6fVwYHhc1WVGzBRPjjn2tPxuZ987Ke4l2C1Y1dxgw0qyURmJvT-3Ff_7joSgyiNyqpcgwdObJO2C1Rlj1BBE7dNo-8n94ACcGvY6O5B6RgOP9k03V-_0WqCCCT1dCeN8a5jV9HJvIjzx'
          ],
          tags: [
            { name: 'backend', classes: 'bg-cyan-50 dark:bg-cyan-900/30 text-cyan-700 dark:text-cyan-300 border-cyan-200 dark:border-cyan-800' }
          ],
          date: '24/04/04',
          time: '18:00',
          projectPath: 'gitoc/backend-api',
          status: '完成',
          statusClasses: 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800'
        },
        {
          id: 228,
          typeIcon: 'check_circle_outline',
          typeColor: 'text-emerald-500',
          title: '通用 commit 信息卡片 (Commit) #228',
          assignees: [
            'https://lh3.googleusercontent.com/aida-public/AB6AXuAHH8d3kqlg7VVoj3H7jVF17CJR7Jx1ts8Gu0p51zDG10iS2rxQ4TK28krDUs7F5LMjc_i1D3NuPK87O9yHDMb53Kmv8SrPym5US0CDTt-UB3mcVGVVZL2uQk0qCjqreVZFno16SxYaLj9j5zqCS3U37HXafh5lBS5OIp5CgBdhMA_bndR3blIrS4Z4MsqZTSGK6-X_9rQBweRPoXaBtDxxMPlv1luU5ZN3Jkb6EAIayyQm8XdHRA1NNTLgZS5OmMRvwUlsSoSL6PmQ'
          ],
          tags: [
            { name: 'documentation', classes: 'bg-teal-50 dark:bg-teal-900/30 text-teal-700 dark:text-teal-300 border-teal-200 dark:border-teal-800' }
          ],
          date: '24/04/04',
          time: '12:00',
          projectPath: 'gitoc/docs',
          status: '完成',
          statusClasses: 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800'
        }
      ]

function localDate(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export default {
  name: 'KanbanDetail',
  props: {
    kanbanId: { type: [String, Number], default: 1 },
    kanbanName: { type: String, default: '企业看板' },
    kanbanStatus: { type: String, default: 'open' },
    boardNames: { type: Array, default: () => [] }
  },
  emits: ['back', 'update-board'],
  data() {
    const owners = ['设计负责人, 设计协作成员 A, 设计协作成员 B', '前端负责人', 'Frontend Team', '后端负责人', '文档负责人']
    const tasks = Number(this.kanbanId) === 1 ? seedTasks.map((task, index) => ({
      ...task,
      owner: owners[index],
      labels: task.tags.map(tag => tag.name),
      description: '',
      dueDate: '',
      createdAt: `20${task.date.replaceAll('/', '-')}T${task.time}:00`,
      updatedAt: `20${task.date.replaceAll('/', '-')}T${task.time}:00`
    })) : []
    return {
      tasks, query: '', statusFilter: '', projectFilter: '', sortOrder: 'created-desc',
      activeView: 'table', defaultView: 'table', description: '', notice: '',
      currentPage: 1, pageSize: 5, selectedIds: [], bulkStatus: '完成',
      statuses: ['待办', '进行中', '完成', '已取消'],
      dateFilter: { field: 'createdAt', from: '', to: '' },
      dateDraft: {}, dateError: '', taskDraft: {}, editorError: '', boardDraft: {}, settingsError: '',
      dateRanges: ['今天', '昨天', '近7天', '近30天'],
      views: [
        { id: 'table', label: '数据表格视图', icon: 'table_chart' },
        { id: 'analytics', label: '数据分布统计视图', icon: 'bar_chart' },
        { id: 'users', label: '用户视图', icon: 'people' },
        { id: 'labels', label: '标签分组', icon: 'label' },
        { id: 'text', label: '文本视图', icon: 'description' }
      ]
    }
  },
  computed: {
    projects() { return [...new Set(this.tasks.map(task => task.projectPath))].sort() },
    filteredTasks() {
      const query = this.query.trim().toLowerCase()
      return this.tasks.filter(task => {
        const text = `${task.id} ${task.title} ${task.owner} ${task.projectPath} ${task.labels.join(' ')}`.toLowerCase()
        const date = (task[this.dateFilter.field] || '').slice(0, 10)
        return (!query || text.includes(query)) &&
          (!this.statusFilter || task.status === this.statusFilter) &&
          (!this.projectFilter || task.projectPath === this.projectFilter) &&
          (!this.dateFilter.from || date >= this.dateFilter.from) &&
          (!this.dateFilter.to || (date && date <= this.dateFilter.to))
      }).sort((a, b) => {
        if (this.sortOrder === 'title') return a.title.localeCompare(b.title, 'zh-CN')
        if (this.sortOrder === 'created-asc') return a.createdAt.localeCompare(b.createdAt)
        const field = this.sortOrder === 'updated-desc' ? 'updatedAt' : 'createdAt'
        return b[field].localeCompare(a[field])
      })
    },
    totalPages() { return Math.max(1, Math.ceil(this.filteredTasks.length / this.pageSize)) },
    paginatedTasks() { return this.filteredTasks.slice((this.currentPage - 1) * this.pageSize, this.currentPage * this.pageSize) },
    allSelected() { return this.filteredTasks.length > 0 && this.filteredTasks.every(task => this.selectedIds.includes(task.id)) },
    dateSummary() {
      if (!this.dateFilter.from && !this.dateFilter.to) return ''
      return `${{ createdAt: '创建时间', updatedAt: '更新时间', dueDate: '截止时间' }[this.dateFilter.field]}：${this.dateFilter.from || '不限'} 至 ${this.dateFilter.to || '不限'}`
    },
    statusStats() {
      return this.statuses.map(status => {
        const count = this.filteredTasks.filter(task => task.status === status).length
        return { status, count, percent: this.filteredTasks.length ? Math.round(count / this.filteredTasks.length * 100) : 0 }
      })
    },
    taskGroups() {
      const groups = new Map()
      this.filteredTasks.forEach(task => {
        const names = this.activeView === 'users' ? task.owner.split(',').map(name => name.trim()) : task.labels.length ? task.labels : ['未标记']
        names.forEach(name => {
          if (!groups.has(name)) groups.set(name, [])
          groups.get(name).push(task)
        })
      })
      return [...groups].sort(([a], [b]) => a.localeCompare(b, 'zh-CN')).map(([name, tasks]) => ({ name, tasks }))
    }
  },
  watch: {
    filteredTasks(items) {
      this.currentPage = 1
      const visible = new Set(items.map(task => task.id))
      this.selectedIds = this.selectedIds.filter(id => visible.has(id))
    }
  },
  methods: {
    statusClass(status) {
      return 'ds-badge ' + ({ '完成': 'ds-badge-success', '进行中': 'ds-badge-primary', '待办': 'ds-badge-warning' }[status] || '')
    },
    resetFilters() {
      this.query = ''; this.statusFilter = ''; this.projectFilter = ''
      this.dateFilter = { field: 'createdAt', from: '', to: '' }
      this.selectedIds = []
    },
    openTask(item = null) {
      if (!item && this.kanbanStatus === 'closed') return
      this.taskDraft = item ? { ...item, labelsInput: item.labels.join(', ') } : {
        id: null, title: '', owner: '', projectPath: '', status: '待办', labelsInput: '', description: '', dueDate: ''
      }
      this.editorError = ''
      this.$refs.taskEditor.showModal()
    },
    saveTask() {
      if (this.kanbanStatus === 'closed') { this.editorError = '看板已关闭，请先重新开启。'; return }
      const title = this.taskDraft.title.trim(), projectPath = this.taskDraft.projectPath.trim()
      if (!title || title.length > 200 || !projectPath || projectPath.length > 160 || /\s/.test(projectPath)) { this.editorError = '请输入有效标题及不含空格的项目路径。'; return }
      const labels = [...new Set(this.taskDraft.labelsInput.split(/[,，]/).map(label => label.trim()).filter(Boolean))]
      if (labels.length > 20 || labels.some(label => label.length > 50)) { this.editorError = '最多填写 20 个标签，每个标签不超过 50 个字符。'; return }
      const now = new Date(), timestamp = `${localDate(now)}T${now.toTimeString().slice(0, 8)}`
      const saved = {
        title, projectPath, labels,
        owner: [...new Set(this.taskDraft.owner.split(/[,，]/).map(name => name.trim()).filter(Boolean))].join(', ') || '未分配',
        status: this.taskDraft.status, dueDate: this.taskDraft.dueDate,
        description: this.taskDraft.description.trim(), updatedAt: timestamp
      }
      if (this.taskDraft.id) Object.assign(this.tasks.find(task => task.id === this.taskDraft.id), saved)
      else {
        this.tasks.unshift({ ...saved, id: Math.max(0, ...this.tasks.map(task => task.id)) + 1, createdAt: timestamp })
        this.resetFilters()
      }
      this.notice = `已保存工作项「${title}」，仅影响当前看板。`
      this.$emit('update-board', { updatedAt: '刚刚' })
      this.$refs.taskEditor.close()
    },
    toggleAll(checked) { this.selectedIds = checked ? this.filteredTasks.map(task => task.id) : [] },
    applyBulkStatus() {
      if (this.kanbanStatus === 'closed' || !this.selectedIds.length) return
      const ids = new Set(this.selectedIds), now = new Date()
      this.tasks.forEach(task => { if (ids.has(task.id)) { task.status = this.bulkStatus; task.updatedAt = `${localDate(now)}T${now.toTimeString().slice(0, 8)}` } })
      this.notice = `已将 ${ids.size} 项工作状态更新为「${this.bulkStatus}」。`
      this.selectedIds = []
      this.$emit('update-board', { updatedAt: '刚刚' })
    },
    openDateFilter() {
      this.dateDraft = { ...this.dateFilter }; this.dateError = ''
      this.$refs.dateEditor.showModal()
    },
    setDateRange(range) {
      const end = new Date(), start = new Date()
      if (range === '昨天') { start.setDate(start.getDate() - 1); end.setDate(end.getDate() - 1) }
      else if (range === '近7天') start.setDate(start.getDate() - 6)
      else if (range === '近30天') start.setDate(start.getDate() - 29)
      this.dateDraft.from = localDate(start); this.dateDraft.to = localDate(end); this.dateError = ''
    },
    applyDateFilter() {
      if (this.dateDraft.from && this.dateDraft.to && this.dateDraft.from > this.dateDraft.to) { this.dateError = '开始日期不能晚于结束日期。'; return }
      this.dateFilter = { ...this.dateDraft }
      this.$refs.dateEditor.close()
    },
    openSettings() {
      this.boardDraft = { name: this.kanbanName, status: this.kanbanStatus, description: this.description, defaultView: this.defaultView }
      this.settingsError = ''
      this.$refs.settingsEditor.showModal()
    },
    saveSettings() {
      const name = this.boardDraft.name.trim()
      if (!name || name.length > 100) { this.settingsError = '请输入 1～100 个字符的看板名称。'; return }
      if (name.toLowerCase() !== this.kanbanName.toLowerCase() && this.boardNames.some(existing => existing.toLowerCase() === name.toLowerCase())) { this.settingsError = '该看板名称已存在。'; return }
      this.description = this.boardDraft.description.trim()
      this.defaultView = this.boardDraft.defaultView
      this.activeView = this.defaultView
      this.$emit('update-board', { name, status: this.boardDraft.status, updatedAt: '刚刚' })
      this.notice = '已保存看板设置。'
      this.$refs.settingsEditor.close()
    },
    exportTasks() {
      if (!this.filteredTasks.length) { this.notice = '当前没有可导出的工作项。'; return }
      const quote = value => {
        const text = String(value ?? '')
        return '"' + (/^[=+\-@]/.test(text.trimStart()) ? "'" + text : text).replaceAll('"', '""') + '"'
      }
      const rows = [['编号', '标题', '负责人', '状态', '项目', '标签', '创建时间', '更新时间', '截止日期'], ...this.filteredTasks.map(task => [task.id, task.title, task.owner, task.status, task.projectPath, task.labels.join(', '), task.createdAt, task.updatedAt, task.dueDate])]
      const url = URL.createObjectURL(new Blob(['\uFEFF' + rows.map(row => row.map(quote).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }))
      const link = document.createElement('a')
      link.href = url; link.download = `kanban-${this.kanbanId}.csv`; link.click()
      setTimeout(() => URL.revokeObjectURL(url), 0)
      this.notice = `已导出当前筛选的 ${this.filteredTasks.length} 项工作。`
    }
  }
}

</script>

<style scoped>
dialog { margin: auto !important; }
</style>
