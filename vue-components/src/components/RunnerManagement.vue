<template>
  <div class="space-y-10 animate-in fade-in slide-in-from-bottom-2 duration-500">
    <!-- List View -->
    <div v-if="!showCreateView" class="space-y-10">
      <!-- Global Alerts -->
      <GlobalAlerts page-name="runner-management" />
      <p v-if="notice" role="status" class="ds-card p-4 text-sm text-fg-2">{{ notice }}</p>

      <!-- Header -->
      <div class="flex flex-wrap items-center justify-between gap-4 px-2">
        <div>
          <h1 class="text-2xl font-semibold text-fg tracking-tight">Runner 资源管理</h1>
          <p class="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-2">Self-hosted Runners Management</p>
        </div>
        <button 
          class="ds-btn ds-btn-primary"
          @click="openRunnerForm()"
        >
          <span class="material-icons-round text-lg">add</span>
          接入新 Runner
        </button>
      </div>

      <!-- Main Content -->
      <div class="bg-white dark:bg-surface-dark border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm overflow-hidden">
        <!-- Toolbar -->
        <div class="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div class="relative w-full md:w-80">
            <span class="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
              <span class="material-icons-round text-lg">search</span>
            </span>
            <input 
              v-model="searchQuery"
              type="text" 
              placeholder="搜索 Runner..." 
              class="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg py-2 pl-10 pr-4 text-sm font-bold text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
            />
          </div>
          <div class="flex bg-slate-100 dark:bg-slate-800/50 p-1 rounded-lg">
            <button 
              v-for="filter in filters" 
              :key="filter.value"
              @click="currentFilter = filter.value"
              class="px-4 py-1.5 text-xs font-black rounded-md transition-all"
              :class="currentFilter === filter.value ? 'ds-nav-selected shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'"
            >
              {{ filter.label }}
            </button>
          </div>
        </div>

        <!-- Table -->
        <div class="overflow-x-auto"><table class="w-full text-left border-collapse">
          <thead>
            <tr class="bg-slate-50/50 dark:bg-slate-800/50 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] border-b border-slate-100 dark:border-slate-800">
              <th class="px-6 py-4 w-1/4">Runner 名称</th>
              <th class="px-6 py-4 w-1/6">状态</th>
              <th class="px-6 py-4 w-1/4">可见范围</th>
              <th class="px-6 py-4 text-right">操作</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
            <tr v-for="runner in filteredRunners" :key="runner.id" class="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors group">
              <td class="px-6 py-4">
                <button v-if="runner.status === 'pending'" class="text-primary font-mono text-sm text-left" @click="openRunnerForm(runner)">{{ runner.name }}</button>
                <div v-else class="font-bold text-slate-900 dark:text-white font-mono text-sm">{{ runner.name }}</div>
                <p v-if="runner.status === 'pending'" class="text-xs text-fg-2 mt-1">接入草稿 · 点击继续配置</p>
              </td>
              <td class="px-6 py-4">
                <div class="flex items-center gap-2">
                  <span class="h-2 w-2 rounded-full" :class="runner.status === 'idle' ? 'bg-success' : runner.status === 'active' ? 'bg-primary animate-pulse' : 'bg-warning'"></span>
                  <span class="text-xs font-bold" :class="runner.status === 'idle' ? 'text-success' : runner.status === 'active' ? 'text-primary' : 'text-warning'">
                    {{ runner.status === 'idle' ? '空闲' : runner.status === 'active' ? '运行中' : '待接入' }}
                  </span>
                </div>
              </td>
              <td class="px-6 py-4">
                <span 
                  class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-black tracking-wider border"
                  :class="runner.scope === 'public' ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 border-blue-100 dark:border-blue-800' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'"
                >
                  <span class="material-icons-round text-[14px]">{{ runner.scope === 'public' ? 'public' : 'business' }}</span>
                  {{ runner.scope === 'public' ? '企业公共池' : runner.assignedTo }}
                </span>
              </td>
              <td class="px-6 py-4 text-right">
                <div class="flex items-center justify-end gap-3 whitespace-nowrap">
                  <button 
                    v-if="runner.scope === 'public'"
                    class="text-xs font-bold text-primary hover:underline"
                    @click="handleAssign(runner)"
                  >
                    分配组织
                  </button>
                  <button 
                    v-else
                    class="text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:underline"
                    @click="handleReclaim(runner)"
                  >
                    回收资源
                  </button>
                  <button 
                    class="text-slate-400 hover:text-red-500 dark:hover:text-red-400 transition-colors p-1"
                    title="删除 Runner"
                    @click="handleDelete(runner)"
                  >
                    <span class="material-icons-round text-lg">delete</span>
                  </button>
                </div>
              </td>
            </tr>
            <!-- Empty State -->
            <tr v-if="filteredRunners.length === 0">
              <td colspan="4" class="px-6 py-12 text-center text-slate-400 dark:text-slate-600">
                <div class="flex flex-col items-center gap-2">
                  <span class="material-icons-round text-3xl opacity-50">search_off</span>
                  <span class="text-xs font-bold uppercase tracking-widest">没有找到匹配的 Runner</span>
                </div>
              </td>
            </tr>
          </tbody>
        </table></div>
      </div>
    </div>

    <!-- Create View -->
    <CreateRunner v-else :initial-draft="editingRunner" :error="createError" @save="saveRunnerDraft" @back="showCreateView = false" />
    <dialog ref="assignmentDialog" class="ds-card text-fg p-6 w-[calc(100%_-_2rem)] max-w-lg" aria-labelledby="runner-assignment-title">
      <form class="space-y-5" @submit.prevent="saveAssignment">
        <h2 id="runner-assignment-title" class="ds-section-title">分配组织</h2>
        <p class="text-sm text-fg-2">{{ selectedRunner?.name }} 将从企业公共池转为所选组织专用。此原型仅更新当前页面数据。</p>
        <label class="block text-sm">目标组织<select v-model="selectedOrganization" autofocus required class="ds-input w-full mt-2"><option value="" disabled>请选择组织</option><option v-for="organization in organizations" :key="organization">{{ organization }}</option></select></label>
        <p v-if="assignmentError" role="alert" class="text-sm text-danger">{{ assignmentError }}</p>
        <div class="flex justify-end gap-3"><button type="button" class="ds-btn ds-btn-ghost" @click="$refs.assignmentDialog.close()">取消</button><button type="submit" class="ds-btn ds-btn-primary">确认分配</button></div>
      </form>
    </dialog>
    <!-- 回收/删除确认弹窗（组件内原生 dialog，替代原生 confirm，autofocus 在取消侧） -->
    <dialog ref="runnerConfirmDialog" class="ds-card text-fg p-6 w-[calc(100%_-_2rem)] max-w-lg" aria-labelledby="runner-confirm-title">
      <h2 id="runner-confirm-title" class="ds-section-title">{{ confirmAction === 'reclaim' ? '回收 Runner' : '删除 Runner' }}</h2>
      <p class="my-5 text-sm text-fg-2">{{ confirmMessage }}</p>
      <div class="flex justify-end gap-3">
        <button autofocus class="ds-btn ds-btn-ghost" @click="$refs.runnerConfirmDialog.close()">取消</button>
        <button class="ds-btn ds-btn-primary" @click="confirmRunnerAction">确认</button>
      </div>
    </dialog>
  </div>
</template>

<script>
import GlobalAlerts from './GlobalAlerts.vue'
import CreateRunner from './CreateRunner.vue'

export default {
  name: 'RunnerManagement',
  components: {
    GlobalAlerts,
    CreateRunner
  },
  data() {
    return {
      showCreateView: false,
      editingRunner: null, createError: '',
      notice: '', selectedRunner: null, selectedOrganization: '', assignmentError: '',
      // 回收/删除确认弹窗状态（替代原生 confirm）
      confirmAction: '', // 'reclaim' | 'delete'
      confirmMessage: '',
      confirmTarget: null,
      organizations: ['AI Research', 'Frontend Team'],
      searchQuery: '',
      currentFilter: 'all',
      filters: [
        { label: '全部', value: 'all' },
        { label: '公共池', value: 'public' },
        { label: '已分配', value: 'assigned' }
      ],
      runners: [
        { id: 1, name: 'ubuntu-worker-01', status: 'idle', scope: 'public', assignedTo: null },
        { id: 2, name: 'gpu-trainer-04', status: 'active', scope: 'assigned', assignedTo: 'AI Research' },
        { id: 3, name: 'build-node-18', status: 'idle', scope: 'assigned', assignedTo: 'Frontend Team' }
      ]
    }
  },
  computed: {
    filteredRunners() {
      return this.runners.filter(runner => {
        const matchesSearch = `${runner.name} ${runner.assignedTo || ''}`.toLowerCase().includes(this.searchQuery.trim().toLowerCase())
        const matchesFilter = this.currentFilter === 'all' 
          ? true 
          : this.currentFilter === 'public' 
            ? runner.scope === 'public'
            : runner.scope === 'assigned'
        return matchesSearch && matchesFilter
      })
    }
  },
  methods: {
    openRunnerForm(runner = null) {
      this.editingRunner = runner
      this.createError = ''
      this.showCreateView = true
    },
    saveRunnerDraft(draft) {
      const name = draft.name.trim()
      if (!name || this.runners.some(runner => runner.id !== this.editingRunner?.id && runner.name.toLowerCase() === name.toLowerCase())) { this.createError = 'Runner 名称不能为空或与已有资源重复。'; return }
      const saved = { ...draft, name, status: 'pending', scope: 'public', assignedTo: null }
      if (this.editingRunner) Object.assign(this.editingRunner, saved)
      else this.runners.unshift({ ...saved, id: crypto.randomUUID() })
      this.searchQuery = ''
      this.currentFilter = 'all'
      this.showCreateView = false
      this.notice = `已保存「${name}」的接入草稿，尚未连接主机，不会执行流水线任务。`
    },
    handleAddRunner() {
      // Logic moved to template click handler
    },
    handleAssign(runner) {
      if (runner.status === 'pending') { this.notice = '该 Runner 尚未接入，请先完成主机连接后再分配。'; return }
      if (runner.status !== 'idle') { this.notice = 'Runner 正在执行任务，请等待任务结束后再分配。'; return }
      this.selectedRunner = runner
      this.selectedOrganization = ''
      this.assignmentError = ''
      this.$refs.assignmentDialog.showModal()
    },
    saveAssignment() {
      if (!this.organizations.includes(this.selectedOrganization)) { this.assignmentError = '请选择有效的目标组织。'; return }
      if (!this.selectedRunner || this.selectedRunner.status !== 'idle' || this.selectedRunner.scope !== 'public') { this.assignmentError = 'Runner 状态已变化，请关闭后重新选择。'; return }
      this.selectedRunner.scope = 'assigned'
      this.selectedRunner.assignedTo = this.selectedOrganization
      this.notice = `${this.selectedRunner.name} 已分配给 ${this.selectedOrganization}。`
      this.$refs.assignmentDialog.close()
    },
    handleReclaim(runner) {
      if (runner.status !== 'idle') { this.notice = 'Runner 正在执行任务，当前不能回收。'; return }
      // 回收确认改为组件内原生 dialog（不用原生 confirm）
      this.confirmAction = 'reclaim'
      this.confirmTarget = runner
      this.confirmMessage = `确认回收 ${runner.name} 到公共池吗？`
      this.$refs.runnerConfirmDialog.showModal()
    },
    handleDelete(runner) {
      if (runner.status === 'active') { this.notice = 'Runner 正在执行任务，当前不能删除。'; return }
      // 删除确认改为组件内原生 dialog（不用原生 confirm）
      this.confirmAction = 'delete'
      this.confirmTarget = runner
      this.confirmMessage = `确认删除 Runner ${runner.name} 吗？`
      this.$refs.runnerConfirmDialog.showModal()
    },
    // 确认弹窗点击「确认」后执行回收或删除
    confirmRunnerAction() {
      if (this.confirmAction === 'reclaim' && this.confirmTarget) {
        const runner = this.confirmTarget
        if (runner.status !== 'idle') { this.notice = 'Runner 正在执行任务，当前不能回收。' }
        else {
          runner.scope = 'public'
          runner.assignedTo = null
          this.notice = `${runner.name} 已回收到企业公共池。`
        }
      } else if (this.confirmAction === 'delete' && this.confirmTarget) {
        const runner = this.confirmTarget
        if (runner.status === 'active') { this.notice = 'Runner 正在执行任务，当前不能删除。' }
        else {
          this.runners = this.runners.filter(r => r.id !== runner.id)
          this.notice = `${runner.name} 已删除（仅当前页面会话生效）。`
        }
      }
      this.$refs.runnerConfirmDialog.close()
      this.confirmTarget = null
      this.confirmAction = ''
    }
  }
}
</script>

<style scoped>
dialog { margin: auto !important; }
dialog::backdrop { background: rgb(0 0 0 / 40%); }
</style>
