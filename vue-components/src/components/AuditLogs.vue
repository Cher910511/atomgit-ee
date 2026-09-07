<template>
  <div class="audit-logs space-y-6">
    <!-- Global Alerts -->
    <GlobalAlerts page-name="audit-logs" />

    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
      <h1 class="text-2xl font-bold text-gray-900 dark:text-white">审计日志</h1>
      <button class="ds-btn ds-btn-ghost" @click="exportCsv">
        <span class="material-icons-round text-lg mr-2" aria-hidden="true">download</span>
        导出 CSV
      </button>
    </div>

    <!-- Filters -->
    <div class="mb-6 p-4 bg-gray-50 dark:bg-gray-800/50 rounded-lg border border-gray-200 dark:border-gray-700 flex flex-wrap gap-4 items-end">
      <div class="flex-1 min-w-[200px]">
        <label for="audit-user" class="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">用户</label>
        <div class="relative">
          <span class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <span class="material-icons-round text-gray-400 text-sm" aria-hidden="true">person_search</span>
          </span>
          <input 
            v-model="filters.user" type="text" id="audit-user"
            placeholder="搜索用户..." 
            class="block w-full pl-9 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md leading-5 bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary sm:text-sm transition-colors"
          />
        </div>
      </div>
      <div class="w-full sm:w-auto min-w-[200px]">
        <label for="audit-action" class="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">操作类型</label>
        <select v-model="filters.action" id="audit-action" class="block w-full pl-3 pr-10 py-2 text-base border-gray-300 dark:border-gray-600 focus:outline-none focus:ring-primary focus:border-primary sm:text-sm rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-white">
          <option>所有操作</option>
          <option>登录/登出</option>
          <option>设置更新</option>
          <option>组织变动</option>
          <option>权限修改</option><option>系统任务</option>
        </select>
      </div>
      <div class="w-full sm:w-auto">
        <label for="audit-date" class="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">操作时间</label>
        <div class="relative rounded-md shadow-sm">
          <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <span class="material-icons-round text-gray-400 text-sm" aria-hidden="true">calendar_today</span>
          </div>
          <input 
            v-model="filters.date" type="date" id="audit-date"
            class="focus:ring-primary focus:border-primary block w-full pl-10 sm:text-sm border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-white py-2"
          />
        </div>
      </div>
      <div class="w-full sm:w-auto pb-[1px]">
        <button @click="appliedFilters = { ...filters }" class="ds-btn ds-btn-primary">
          筛选
        </button><button class="ds-btn ds-btn-ghost ml-2" @click="resetFilters">重置</button>
      </div>
    </div>

    <!-- Table -->
    <div class="bg-white dark:bg-surface-dark shadow-sm rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
      <div class="overflow-x-auto">
        <table class="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
          <thead class="bg-gray-50 dark:bg-gray-800">
            <tr>
              <th class="px-6 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Actor</th>
              <th class="px-6 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Action</th>
              <th class="px-6 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Target</th>
              <th class="px-6 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Time</th>
            </tr>
          </thead>
          <tbody class="bg-white dark:bg-surface-dark divide-y divide-gray-200 dark:divide-gray-700">
            <tr v-for="log in filteredLogs" :key="log.id" class="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
              <td class="px-6 py-4 whitespace-nowrap">
                <div class="flex items-center">
                  <div class="flex-shrink-0 h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold" :class="log.avatarClass">
                    {{ log.initials }}
                  </div>
                  <div class="ml-4">
                    <div class="text-sm font-bold text-gray-900 dark:text-white">{{ log.user }}</div>
                  </div>
                </div>
              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <span class="px-2 inline-flex text-xs leading-5 font-semibold rounded font-mono" :class="log.actionClass">
                  {{ log.action }}
                </span>
              </td>
              <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400 font-mono">
                {{ log.target }}
              </td>
              <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                {{ log.time }}
              </td>
            </tr>
            <tr v-if="!filteredLogs.length"><td colspan="4" class="p-10 text-center text-fg-2">没有符合条件的审计记录。</td></tr>
          </tbody>
        </table>
      </div>
      
      <p class="p-4 text-sm text-fg-2">共 {{ filteredLogs.length }} 条记录 · 当前为示例审计数据</p>
    </div>
  </div>
</template>

<script>
import GlobalAlerts from './GlobalAlerts.vue'

export default {
  name: 'AuditLogs',
  computed: {
    filteredLogs() {
      const { user, action, date } = this.appliedFilters
      const prefixes = { '登录/登出': ['auth.', 'login', 'logout'], '设置更新': ['settings.'], '组织变动': ['org.'], '权限修改': ['member.', 'permission.'], '系统任务': ['backup.'] }
      return this.logs.filter(log => log.user.toLowerCase().includes(user.trim().toLowerCase()) && (action === '所有操作' || prefixes[action]?.some(prefix => log.action.startsWith(prefix))) && (!date || log.time.startsWith(date)))
    }
  },
  methods: {
    resetFilters() { this.filters = { user: '', action: '所有操作', date: '' }; this.appliedFilters = { ...this.filters } },
    csvContent() {
      const rows = [['用户', '操作', '目标', '时间'], ...this.filteredLogs.map(log => [log.user, log.action, log.target, log.time])]
      return '\uFEFF' + rows.map(row => row.map(value => {
        const text = String(value)
        const safe = /^[\s]*[=+@-]/.test(text) ? "'" + text : text
        return '"' + safe.replaceAll('"', '""') + '"'
      }).join(',')).join('\r\n')
    },
    exportCsv() {
      const url = URL.createObjectURL(new Blob([this.csvContent()], { type: 'text/csv;charset=utf-8' }))
      const link = document.createElement('a')
      link.href = url
      link.download = 'audit-logs.csv'
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    }
  },
  components: {
    GlobalAlerts
  },
  data() {
    return {
      filters: { user: '', action: '所有操作', date: '' },
      appliedFilters: { user: '', action: '所有操作', date: '' },
      logs: [
        {
          id: 1,
          user: 'Admin',
          initials: 'A',
          avatarClass: 'bg-gray-200 dark:bg-gray-600 text-gray-600 dark:text-gray-300',
          action: 'settings.ip_allowlist.update',
          actionClass: 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300',
          target: '203.0.113.0/24',
          time: '2026-09-06 10:50:00'
        },
        {
          id: 2,
          user: 'Li Zhang',
          initials: 'LZ',
          avatarClass: 'bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-300',
          action: 'org.create',
          actionClass: 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300',
          target: 'Frontend Team',
          time: '2026-09-06 09:00:00'
        },
        {
          id: 3,
          user: 'Wang Wei',
          initials: 'WW',
          avatarClass: 'bg-purple-100 dark:bg-purple-900 text-purple-600 dark:text-purple-300',
          action: 'member.remove',
          actionClass: 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300',
          target: 'user_id: 88412',
          time: '2026-09-06 06:00:00'
        },
        {
          id: 4,
          user: 'System',
          initials: 'S',
          avatarClass: 'bg-orange-100 dark:bg-orange-900 text-orange-600 dark:text-orange-300',
          action: 'backup.automatic',
          actionClass: 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300',
          target: 'Daily Backup',
          time: '2026-09-05 11:00:00'
        }
      ]
    }
  }
}
</script>
