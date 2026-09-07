<template>
  <dialog ref="dialog" class="ds-card text-fg p-0 w-[calc(100%_-_2rem)] max-w-lg max-h-[calc(100dvh_-_2rem)] overflow-y-auto" aria-labelledby="invite-member-title" @cancel.prevent="$emit('close')">
        <form @submit.prevent="handleSubmit">
          <!-- Header -->
          <div class="px-6 py-5 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center bg-white dark:bg-surface-dark">
            <div>
              <h3 id="invite-member-title" class="ds-section-title">
                {{ type === 'member' ? '添加企业成员' : '邀请外部协作者' }}
              </h3>
              <p class="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">Invitation & Access Control</p>
            </div>
            <button
              type="button" aria-label="关闭邀请弹窗"
              class="text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl p-2 transition-all"
              @click="$emit('close')"
            >
              <span class="material-icons-round text-xl">close</span>
            </button>
          </div>

          <!-- Body -->
          <div class="p-6 space-y-6">
            <!-- Identifier Input -->
            <div class="space-y-2">
              <label for="invite-identifier" class="block text-xs font-black text-slate-500 uppercase tracking-widest">用户名或邮箱</label>
              <div class="relative group">
                <span class="absolute left-4 top-3.5 material-icons-round text-slate-400 group-focus-within:text-primary transition-colors text-lg">person_search</span>
                <input
                  v-model="form.identifier"
                  id="invite-identifier" autofocus
                  type="text"
                  placeholder="输入 AtomGit 用户名或邮箱地址"
                  class="w-full pl-11 pr-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-bold text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                />
              </div>
            </div>

            <!-- Role Selection -->
            <div class="space-y-2">
              <label for="invite-role" class="block text-xs font-black text-slate-500 uppercase tracking-widest">设置角色</label>
              <div class="relative">
                <select
                  v-model="form.role"
                  id="invite-role"
                  class="w-full appearance-none pl-4 pr-10 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all cursor-pointer"
                >
                  <option 
                    v-for="role in roles" 
                    :key="role.value" 
                    :value="role.value"
                  >
                    {{ role.label }}
                  </option>
                </select>
                <div class="absolute right-4 top-3.5 pointer-events-none">
                  <span class="material-icons-round text-slate-400">expand_more</span>
                </div>
              </div>
              <!-- Role Description Helper -->
              <p class="text-[10px] text-slate-500 dark:text-slate-400 px-1">
                {{ roles.find(r => r.value === form.role)?.desc }}
              </p>
            </div>

            <!-- Expiry Selection -->
            <div class="space-y-2">
              <label for="invite-expiry" class="block text-xs font-black text-slate-500 uppercase tracking-widest">有效期</label>
              <div class="relative">
                <select
                  v-model="form.expiry"
                  id="invite-expiry"
                  class="w-full appearance-none pl-4 pr-10 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all cursor-pointer"
                >
                  <option value="forever">永久有效</option>
                  <option value="30days">30 天</option>
                  <option value="90days">90 天</option>
                  <option value="180days">180 天</option>
                  <option value="1year">1 年</option>
                  <option value="custom">自定义日期...</option>
                </select>
                <label v-if="form.expiry === 'custom'" class="block text-sm text-fg mt-3">到期日期<input v-model="customDate" type="date" :min="today" class="ds-input w-full mt-2" /></label>
                <div class="absolute right-4 top-3.5 pointer-events-none">
                  <span class="material-icons-round text-slate-400">expand_more</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Footer -->
          <p v-if="error" role="alert" class="px-6 pb-4 text-sm text-danger">{{ error }}</p>
          <div class="bg-slate-50 dark:bg-slate-800/50 px-6 py-4 flex items-center justify-end gap-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button" class="ds-btn ds-btn-ghost"
              @click="$emit('close')"
            >
              取消
            </button>
            <button
              type="submit" class="ds-btn ds-btn-primary"
              :disabled="!isValid"
            >
              <span class="material-icons-round text-lg">send</span>
              发出邀请
            </button>
          </div>
        </form>
  </dialog>
</template>

<script>
export default {
  name: 'InviteMemberModal',
  props: {
    error: { type: String, default: '' },
    show: {
      type: Boolean,
      default: false
    },
    type: {
      type: String,
      default: 'member' // 'member' or 'collaborator'
    }
  },
  emits: ['close', 'submit'],
  data() {
    return {
      customDate: '', today: new Date().toLocaleDateString('sv-SE'),
      form: {
        identifier: '',
        role: 'developer',
        expiry: 'forever'
      },
      roles: [
        { label: '企业管理员', value: 'admin', icon: 'admin_panel_settings', desc: '拥有企业所有资源的管理权限' },
        { label: '开发者', value: 'developer', icon: 'code', desc: '可以访问和操作被授权的项目' },
        { label: '运维工程师', value: 'ops', icon: 'dns', desc: '管理基础设施和部署流程' },
        { label: '访客', value: 'guest', icon: 'visibility', desc: '仅拥有只读权限' }
      ]
    }
  },
  computed: {
    isValid() {
      const identifier = this.form.identifier.trim()
      const validIdentifier = identifier.includes('@') ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier) : /^[a-zA-Z0-9][a-zA-Z0-9_-]*$/.test(identifier)
      return validIdentifier && (this.form.expiry !== 'custom' || (/^\d{4}-\d{2}-\d{2}$/.test(this.customDate) && this.customDate >= this.today))
    }
  },
  watch: {
    show(newVal) {
      if (newVal) {
        this.customDate = ''
        // Reset form when opened
        this.form = {
          identifier: '',
          role: this.type === 'member' ? 'developer' : 'guest',
          expiry: 'forever'
        }
        this.$nextTick(() => this.$refs.dialog.showModal())
      } else this.$refs.dialog.close()
    }
  },
  methods: {
    handleSubmit() {
      if (!this.isValid) return
      let expiry = this.form.expiry
      if (expiry === 'custom') expiry = this.customDate
      else if (expiry !== 'forever') {
        const date = new Date()
        date.setDate(date.getDate() + { '30days': 30, '90days': 90, '180days': 180, '1year': 365 }[expiry])
        expiry = date.toLocaleDateString('sv-SE')
      }
      this.$emit('submit', { ...this.form, identifier: this.form.identifier.trim(), expiry, type: this.type })
    }
  }
}
</script>

<style scoped>
dialog { margin: auto !important; }
dialog::backdrop { background: rgb(0 0 0 / 40%); }
</style>
