<template>
  <div class="space-y-10 animate-in fade-in slide-in-from-bottom-2 duration-500">
    <!-- Global Alerts -->
    <GlobalAlerts page-name="webhook-management" />
    <p v-if="notice" role="status" class="ds-card p-4 text-sm text-fg-2">{{ notice }}</p>

    <!-- Header -->
    <div class="flex items-center justify-between px-2">
      <div>
        <h1 class="text-2xl font-black text-slate-900 dark:text-white tracking-tight">企业级 Webhooks</h1>
        <p class="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-2">Enterprise Webhooks</p>
      </div>
      <button 
        class="px-6 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-gray-300 rounded-xl text-sm font-black uppercase tracking-widest hover:bg-slate-50 dark:hover:bg-slate-700 transition-all shadow-sm active:scale-95 flex items-center gap-2"
        @click="handleAddWebhook"
      >
        <span class="material-icons-round text-lg">add</span>
        添加 Webhook
      </button>
    </div>

    <!-- Main Content -->
    <div class="bg-white dark:bg-surface-dark border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm overflow-hidden">
      <!-- Toolbar -->
      <div class="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div class="relative w-full md:w-96">
          <span class="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
            <span class="material-icons-round text-lg">search</span>
          </span>
          <input 
            v-model="searchQuery"
            type="text" 
            placeholder="搜索 URL..." 
            class="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg py-2 pl-10 pr-4 text-sm font-bold text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
          />
        </div>
      </div>

      <!-- Table -->
      <div class="overflow-x-auto"><table class="w-full text-left border-collapse">
        <tbody>
          <tr 
            v-for="hook in paginatedHooks" 
            :key="hook.id" 
            class="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors group border-b border-slate-100 dark:border-slate-800 last:border-0"
          >
            <td class="px-6 py-5 w-16 align-top">
              <span 
                class="material-icons-round text-2xl"
                :class="hook.active ? 'text-green-500' : 'text-slate-300'"
              >{{ hook.active ? 'check_circle_outline' : 'highlight_off' }}</span>
            </td>
            <td class="px-6 py-5">
              <div class="flex flex-col">
                <span class="text-sm font-bold text-slate-900 dark:text-white font-mono break-all">{{ hook.url }}</span>
                <span class="text-xs text-slate-500 mt-1 font-medium">Events: {{ hook.events.join(', ') }}</span>
                <span class="text-[10px] text-slate-400 mt-1 uppercase tracking-wider">{{ hook.createdAt }}</span>
              </div>
            </td>
            <td class="px-6 py-5 text-right align-top">
              <div class="flex items-center justify-end gap-3 whitespace-nowrap">
                <button 
                  class="text-xs font-bold text-slate-500 hover:text-slate-900 dark:hover:text-white px-2 py-1 rounded hover:bg-slate-100 dark:hover:bg-slate-700 transition"
                  @click="handleEdit(hook)"
                >
                  编辑
                </button>
                <button 
                  class="text-xs font-bold text-slate-500 hover:text-slate-900 dark:hover:text-white px-2 py-1 rounded hover:bg-slate-100 dark:hover:bg-slate-700 transition"
                  @click="handleTest(hook)"
                >
                  模拟测试
                </button>
                <button 
                  class="text-slate-400 hover:text-red-500 transition-colors p-1"
                  @click="handleDelete(hook)"
                  title="删除"
                >
                  <span class="material-icons-round text-lg">delete</span>
                </button>
              </div>
            </td>
          </tr>
          <!-- Empty State -->
          <tr v-if="filteredHooks.length === 0">
            <td colspan="3" class="px-6 py-12 text-center text-slate-400 dark:text-slate-600">
              <div class="flex flex-col items-center gap-2">
                <span class="material-icons-round text-3xl opacity-50">webhook</span>
                <span class="text-xs font-bold uppercase tracking-widest">暂无 Webhooks</span>
              </div>
            </td>
          </tr>
        </tbody>
      </table></div>

      <!-- Pagination -->
      <div v-if="totalPages > 1" class="px-6 py-4 bg-slate-50 dark:bg-slate-800/30 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
        <p class="text-[10px] font-black text-slate-400 uppercase tracking-widest">
          显示 {{ paginatedHooks.length }} / {{ filteredHooks.length }} 条记录
        </p>
        <div class="flex items-center gap-2">
          <button 
            class="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-[10px] font-black hover:bg-slate-50 dark:hover:bg-slate-800 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
            :disabled="currentPage === 1"
            @click="currentPage--"
          >
            <span class="material-icons-round text-base">chevron_left</span>
          </button>
          
          <button 
            v-for="page in totalPages" 
            :key="page"
            class="w-8 h-8 rounded-lg text-[10px] font-black transition-all flex items-center justify-center"
            :class="currentPage === page ? 'ds-nav-selected shadow-sm' : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'"
            @click="currentPage = page"
          >
            {{ page }}
          </button>

          <button 
            class="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-[10px] font-black hover:bg-slate-50 dark:hover:bg-slate-800 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
            :disabled="currentPage === totalPages"
            @click="currentPage++"
          >
            <span class="material-icons-round text-base">chevron_right</span>
          </button>
        </div>
      </div>
    </div>
    <dialog ref="editor" class="ds-card text-fg p-6 w-[calc(100%_-_2rem)] max-w-xl max-h-[85vh] overflow-y-auto" aria-labelledby="webhook-editor-title">
      <form @submit.prevent="saveWebhook" class="space-y-5">
        <h2 id="webhook-editor-title" class="ds-section-title">{{ editingId ? '编辑 Webhook' : '添加 Webhook' }}</h2>
        <p class="text-sm text-fg-2">配置事件订阅与接收地址。原型仅在本次页面会话保存，不发送网络请求。</p>
        <label class="block text-sm">接收地址<input v-model="draft.url" autofocus required type="url" maxlength="2048" placeholder="https://example.com/webhook" class="ds-input w-full mt-2" /></label>
        <fieldset><legend class="text-sm mb-3">订阅事件</legend><div class="grid grid-cols-2 gap-3"><label v-for="event in eventOptions" :key="event" class="flex items-center gap-2 text-sm"><input v-model="draft.events" type="checkbox" :value="event" />{{ event === '*' ? '全部事件' : event }}</label></div></fieldset>
        <label class="flex items-center gap-2 text-sm"><input v-model="draft.active" type="checkbox" />启用此 Webhook</label>
        <p v-if="formError" role="alert" class="text-sm text-danger">{{ formError }}</p>
        <div class="flex justify-end gap-3"><button type="button" class="ds-btn ds-btn-ghost" @click="$refs.editor.close()">取消</button><button type="submit" class="ds-btn ds-btn-primary">保存</button></div>
      </form>
    </dialog>

    <!-- 删除确认弹窗（组件内原生 dialog，替代原生 confirm，autofocus 在取消侧） -->
    <dialog ref="removeDialog" class="ds-card text-fg p-6 w-[calc(100%_-_2rem)] max-w-lg" aria-labelledby="webhook-remove-title">
      <h2 id="webhook-remove-title" class="ds-section-title">删除 Webhook</h2>
      <p class="my-5 text-sm text-fg-2">确认删除此 Webhook 吗？删除操作仅在当前页面会话生效。</p>
      <div class="flex justify-end gap-3">
        <button autofocus class="ds-btn ds-btn-ghost" @click="$refs.removeDialog.close()">取消</button>
        <button class="ds-btn ds-btn-primary" @click="confirmDelete">确认删除</button>
      </div>
    </dialog>
  </div>
</template>

<script>
import GlobalAlerts from './GlobalAlerts.vue'

export default {
  name: 'WebhookManagement',
  components: {
    GlobalAlerts
  },
  data() {
    return {
      searchQuery: '',
      notice: '', formError: '', editingId: null, draft: { url: '', events: [], active: true },
      pendingDelete: null, // 待确认删除的 Webhook（组件内确认）
      eventOptions: ['push', 'pull_request', 'issues', 'note', 'release', 'merge_request', '*'],
      currentPage: 1,
      pageSize: 5,
      items: [
        { 
          id: 1, 
          url: 'https://jenkins.internal/hooks/gitcode-ci', 
          active: true, 
          events: ['push', 'pull_request'], 
          createdAt: '2023-10-15' 
        },
        { 
          id: 2, 
          url: 'https://slack.com/api/webhooks/T00000000/B00000000/XXXXXXXXXXXXXXXXXXXXXXXX', 
          active: true, 
          events: ['issues', 'note'], 
          createdAt: '2023-11-02' 
        },
        { 
          id: 3, 
          url: 'https://example.com/hooks/audit-log', 
          active: false, 
          events: ['*'], 
          createdAt: '2023-09-20' 
        },
        { 
          id: 4, 
          url: 'https://prod-deploy.internal/trigger', 
          active: true, 
          events: ['release'], 
          createdAt: '2023-12-01' 
        },
        { 
          id: 5, 
          url: 'https://notify.dingtalk.com/robot/send?access_token=xxxx', 
          active: true, 
          events: ['push'], 
          createdAt: '2023-12-05' 
        },
        { 
          id: 6, 
          url: 'https://api.my-service.com/webhooks/gitcode', 
          active: true, 
          events: ['pull_request', 'merge_request'], 
          createdAt: '2023-12-10' 
        }
      ]
    }
  },
  computed: {
    filteredHooks() {
      if (!this.searchQuery) return this.items
      return this.items.filter(item => 
        item.url.toLowerCase().includes(this.searchQuery.trim().toLowerCase())
      )
    },
    totalPages() {
      return Math.ceil(this.filteredHooks.length / this.pageSize)
    },
    paginatedHooks() {
      const start = (this.currentPage - 1) * this.pageSize
      const end = start + this.pageSize
      return this.filteredHooks.slice(start, end)
    }
  },
  watch: {
    searchQuery() {
      this.currentPage = 1
    }
  },
  methods: {
    handleAddWebhook() {
      this.editingId = null
      this.draft = { url: '', events: ['push'], active: true }
      this.formError = ''
      this.$refs.editor.showModal()
    },
    handleEdit(hook) {
      this.editingId = hook.id
      this.draft = { url: hook.url, events: [...hook.events], active: hook.active }
      this.formError = ''
      this.$refs.editor.showModal()
    },
    saveWebhook() {
      const url = this.draft.url.trim()
      let parsed
      try { parsed = new URL(url) } catch { this.formError = '请输入有效的接收地址。'; return }
      if (!['http:', 'https:'].includes(parsed.protocol) || parsed.username || parsed.password) { this.formError = '地址必须使用 HTTP 或 HTTPS，且不能包含用户名或密码。'; return }
      if (!this.draft.events.length) { this.formError = '请至少选择一个订阅事件。'; return }
      if (this.items.some(item => item.id !== this.editingId && item.url === url)) { this.formError = '该接收地址已存在。'; return }
      const values = { url, active: this.draft.active, events: this.draft.events.includes('*') ? ['*'] : [...this.draft.events] }
      if (this.editingId) Object.assign(this.items.find(item => item.id === this.editingId), values)
      else this.items.unshift({ ...values, id: Math.max(0, ...this.items.map(item => item.id)) + 1, createdAt: new Date().toLocaleDateString('sv-SE') })
      this.searchQuery = ''
      this.currentPage = 1
      this.notice = 'Webhook 配置已保存到当前页面会话。'
      this.$refs.editor.close()
    },
    handleTest(hook) {
      this.notice = hook.active ? `模拟测试完成：已构造 ${hook.events.join('、')} 事件，未向接收地址发送请求。` : '此 Webhook 已停用，请先启用后再模拟测试。'
    },
    handleDelete(hook) {
      // 删除确认改为组件内原生 dialog（不用原生 confirm）
      this.pendingDelete = hook
      this.$refs.removeDialog.showModal()
    },
    confirmDelete() {
      if (this.pendingDelete) {
        this.items = this.items.filter(i => i.id !== this.pendingDelete.id)
        this.currentPage = Math.max(1, Math.min(this.currentPage, Math.ceil(this.items.length / this.pageSize)))
        this.notice = 'Webhook 已删除（仅当前页面会话生效）。'
      }
      this.$refs.removeDialog.close()
      this.pendingDelete = null
    }
  }
}
</script>

<style scoped>
dialog::backdrop { background: rgb(0 0 0 / 40%); }
</style>
