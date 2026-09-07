<template>
  <!-- 添加组织弹窗：使用公共 BaseModal 组件承载 -->
  <BaseModal
    :show="show"
    title="添加组织"
    width="max-w-lg"
    @close="$emit('close')"
  >
    <!-- Body -->
    <div class="space-y-6 overflow-y-auto max-h-[70vh] custom-scrollbar">
      <p class="text-[10px] font-black text-slate-400 uppercase tracking-widest">Create New Organization</p>
      <!-- Org Name -->
      <div class="space-y-2">
        <label class="block text-xs font-black text-slate-500 uppercase tracking-widest">
          组织名称 <span class="text-red-500">*</span>
        </label>
        <input 
          v-model="form.name"
          autofocus
          aria-label="组织名称"
          maxlength="100"
          type="text" 
          placeholder="例如：技术研发中心" 
          class="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-bold text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
        >
      </div>

      <!-- Org Slug -->
      <div class="space-y-2">
        <label class="block text-xs font-black text-slate-500 uppercase tracking-widest">
          组织标识 (URL路径) <span class="text-red-500">*</span>
        </label>
        <div class="flex rounded-xl shadow-sm overflow-hidden border border-slate-200 dark:border-slate-700 focus-within:ring-2 focus-within:ring-primary/20 focus-within:border-primary transition-all">
          <span class="inline-flex items-center px-4 bg-slate-100 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 text-sm font-medium border-r border-slate-200 dark:border-slate-700">
            atomgit.com/
          </span>
          <input 
            v-model="form.slug"
            aria-label="组织标识"
            maxlength="100"
            type="text" 
            placeholder="tech-center" 
            class="flex-1 px-4 py-3 bg-slate-50 dark:bg-slate-800 border-none text-sm font-bold text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none"
          >
        </div>
        <p class="text-[10px] text-slate-400 dark:text-slate-500 px-1">
          仅支持小写字母、数字和连字符，连字符不能在首尾或连续出现，设置后不可修改。
        </p>
      </div>

      <!-- Description -->
      <div class="space-y-2">
        <label class="block text-xs font-black text-slate-500 uppercase tracking-widest">组织描述</label>
        <textarea 
          v-model="form.description"
          maxlength="500"
          aria-label="组织描述"
          rows="3" 
          placeholder="请输入组织简介..." 
          class="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-medium text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all resize-none"
        ></textarea>
      </div>

      <!-- Visibility -->
      <div class="space-y-2">
        <label class="block text-xs font-black text-slate-500 uppercase tracking-widest">可见性设置</label>
        <div class="grid grid-cols-1 gap-3">
          <label class="relative flex items-start p-4 border border-slate-200 dark:border-slate-700 rounded-xl cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-all has-[:checked]:border-primary has-[:checked]:bg-primary/5 has-[:checked]:ring-1 has-[:checked]:ring-primary">
            <div class="flex items-center h-5">
              <input type="radio" v-model="form.visibility" value="public" class="focus:ring-primary h-4 w-4 text-primary border-slate-300 dark:border-slate-600 bg-transparent">
            </div>
            <div class="ml-3">
              <span class="block text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span class="material-icons-round text-base text-slate-500">public</span> 公开组织
              </span>
              <span class="block text-slate-500 dark:text-slate-400 text-xs mt-0.5 font-medium">任何互联网用户都可以看到此组织。</span>
            </div>
          </label>
          <label class="relative flex items-start p-4 border border-slate-200 dark:border-slate-700 rounded-xl cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-all has-[:checked]:border-primary has-[:checked]:bg-primary/5 has-[:checked]:ring-1 has-[:checked]:ring-primary">
            <div class="flex items-center h-5">
              <input type="radio" v-model="form.visibility" value="private" class="focus:ring-primary h-4 w-4 text-primary border-slate-300 dark:border-slate-600 bg-transparent">
            </div>
            <div class="ml-3">
              <span class="block text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span class="material-icons-round text-base text-slate-500">lock</span> 私有组织
              </span>
              <span class="block text-slate-500 dark:text-slate-400 text-xs mt-0.5 font-medium">只有组织成员可以看到此组织。</span>
            </div>
          </label>
        </div>
      </div>
    </div>

    <!-- Footer：放入 BaseModal 的 footer 插槽 -->
    <template #footer>
      <p v-if="error" role="alert" class="mr-auto text-sm text-danger">{{ error }}</p>
      <button
        class="rounded-xl px-6 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-sm font-black uppercase tracking-widest hover:bg-slate-50 dark:hover:bg-slate-700 transition-all shadow-sm"
        @click="$emit('close')"
      >
        取消
      </button>
      <button
        class="ds-btn-primary rounded-xl px-6 py-3 text-sm font-black uppercase tracking-widest shadow-xl transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
        :disabled="!isValid"
        @click="handleSubmit"
      >
        <span class="material-icons-round text-lg">check</span>
        确定创建
      </button>
    </template>
  </BaseModal>
</template>

<script>
import BaseModal from './BaseModal.vue'

export default {
  name: 'NewOrgModal',
  components: {
    BaseModal
  },
  props: {
    error: { type: String, default: '' },
    show: {
      type: Boolean,
      default: false
    }
  },
  emits: ['close', 'submit'],
  data() {
    return {
      form: {
        name: '',
        slug: '',
        description: '',
        visibility: 'private'
      }
    }
  },
  computed: {
    isValid() {
      return this.form.name.trim().length > 0 && this.form.name.trim().length <= 100 && this.form.slug.trim().length <= 100 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(this.form.slug.trim())
    }
  },
  watch: {
    show(newVal) {
      if (newVal) {
        this.form = {
          name: '',
          slug: '',
          description: '',
          visibility: 'private'
        }
      }
    },
    'form.name'(newVal) {
      if (!this.form.slug && newVal) {
        // Simple auto-slug (optional enhancement)
        // this.form.slug = newVal.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')
      }
    }
  },
  methods: {
    handleSubmit() {
      if (!this.isValid) return
      this.$emit('submit', { ...this.form })
    }
  }
}
</script>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 4px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background-color: #CBD5E1;
  border-radius: 20px;
}
.dark .custom-scrollbar::-webkit-scrollbar-thumb {
  background-color: #475569;
}
</style>
