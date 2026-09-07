<template>
  <!-- 发票抬头设置弹窗：使用公共 BaseModal 组件承载 -->
  <BaseModal
    :show="show"
    title="发票抬头设置"
    width="max-w-2xl"
    @close="$emit('close')"
  >
    <!-- Body -->
    <div class="p-8 overflow-y-auto custom-scrollbar max-h-[70vh]">
      <p class="text-[10px] font-black text-slate-400 uppercase tracking-widest">Invoice Title Settings</p>
      <div class="space-y-6">
        <!-- Type Selection -->
        <div class="space-y-3">
          <label class="text-xs font-black text-slate-500 uppercase tracking-widest">抬头类型</label>
          <div class="flex items-center gap-6">
            <label class="flex items-center gap-3 cursor-pointer group p-3 border border-slate-200 dark:border-slate-700 rounded-xl hover:border-primary transition-all flex-1" :class="{'bg-primary/5 border-primary ring-1 ring-primary/20': form.type === 'enterprise'}">
              <div class="relative flex items-center">
                <input type="radio" v-model="form.type" value="enterprise" class="sr-only">
                <div class="w-5 h-5 rounded-full border border-slate-300 dark:border-slate-600 transition-all flex items-center justify-center" :class="{'border-primary bg-primary': form.type === 'enterprise'}">
                  <span v-if="form.type === 'enterprise'" class="w-2 h-2 rounded-full bg-white"></span>
                </div>
              </div>
              <div>
                <span class="block text-sm font-bold text-slate-900 dark:text-white">企业</span>
                <span class="text-xs text-slate-500">增值税专用/普通发票</span>
              </div>
            </label>
                  
            <label class="flex items-center gap-3 cursor-pointer group p-3 border border-slate-200 dark:border-slate-700 rounded-xl hover:border-primary transition-all flex-1" :class="{'bg-primary/5 border-primary ring-1 ring-primary/20': form.type === 'personal'}">
              <div class="relative flex items-center">
                <input type="radio" v-model="form.type" value="personal" class="sr-only">
                <div class="w-5 h-5 rounded-full border border-slate-300 dark:border-slate-600 transition-all flex items-center justify-center" :class="{'border-primary bg-primary': form.type === 'personal'}">
                  <span v-if="form.type === 'personal'" class="w-2 h-2 rounded-full bg-white"></span>
                </div>
              </div>
              <div>
                <span class="block text-sm font-bold text-slate-900 dark:text-white">个人/非企业单位</span>
                <span class="text-xs text-slate-500">仅限增值税普通发票</span>
              </div>
            </label>
          </div>
        </div>

        <!-- Main Fields -->
        <div class="grid grid-cols-1 gap-6">
          <div class="space-y-2">
            <label class="text-xs font-black text-slate-500 uppercase tracking-widest flex items-center gap-1">
              发票抬头 <span class="text-red-500">*</span>
            </label>
            <input 
              v-model="form.title"
              type="text" 
              class="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm font-bold text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
              placeholder="请填写营业执照上的法定名称"
            >
          </div>

          <div v-if="form.type === 'enterprise'" class="space-y-2">
            <label class="text-xs font-black text-slate-500 uppercase tracking-widest flex items-center gap-1">
              纳税人识别号 <span class="text-red-500">*</span>
            </label>
            <input 
              v-model="form.taxId"
              type="text" 
              class="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm font-black font-mono text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all uppercase"
              placeholder="请填写纳税人识别号"
            >
          </div>

          <!-- Bank Info Group -->
          <div v-if="form.type === 'enterprise'" class="grid grid-cols-2 gap-6">
            <div class="space-y-2">
              <label class="text-xs font-black text-slate-500 uppercase tracking-widest">开户银行</label>
              <input 
                v-model="form.bankName"
                type="text" 
                class="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm font-medium text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                placeholder="选填"
              >
            </div>
            <div class="space-y-2">
              <label class="text-xs font-black text-slate-500 uppercase tracking-widest">银行账号</label>
              <input 
                v-model="form.bankAccount"
                type="text" 
                class="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm font-mono font-medium text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                placeholder="选填"
              >
            </div>
          </div>

          <!-- Address Group -->
          <div v-if="form.type === 'enterprise'" class="grid grid-cols-2 gap-6">
            <div class="space-y-2">
              <label class="text-xs font-black text-slate-500 uppercase tracking-widest">注册地址</label>
              <input 
                v-model="form.address"
                type="text" 
                class="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm font-medium text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                placeholder="选填"
              >
            </div>
            <div class="space-y-2">
              <label class="text-xs font-black text-slate-500 uppercase tracking-widest">注册电话</label>
              <input 
                v-model="form.phone"
                type="text" 
                class="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm font-mono font-medium text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                placeholder="选填"
              >
            </div>
          </div>
        </div>

        <!-- Default Checkbox -->
        <div class="flex items-center gap-3 pt-2">
          <label class="relative flex items-center cursor-pointer group">
            <input type="checkbox" v-model="form.isDefault" class="sr-only">
            <div class="w-5 h-5 rounded border-2 border-slate-300 dark:border-slate-600 transition-all flex items-center justify-center" :class="{'bg-primary border-primary': form.isDefault}">
              <span v-if="form.isDefault" class="material-icons-round text-white text-xs font-bold">check</span>
            </div>
          </label>
          <span class="text-sm font-bold text-slate-600 dark:text-slate-400 select-none cursor-pointer" @click="form.isDefault = !form.isDefault">设为默认抬头</span>
        </div>
      </div>
    </div>

    <!-- 内联校验错误（替代 alert 弹窗） -->
    <p v-if="errorMessage" role="alert" class="mt-4 text-sm font-bold text-red-500">{{ errorMessage }}</p>

    <!-- Footer：放入 BaseModal 的 footer 插槽 -->
    <template #footer>
      <button
        class="rounded-xl px-6 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-sm font-black uppercase tracking-widest hover:bg-slate-50 dark:hover:bg-slate-700 transition-all shadow-sm"
        @click="$emit('close')"
      >
        取消
      </button>
      <button
        class="rounded-xl px-6 py-3 bg-primary text-white text-sm font-black uppercase tracking-widest shadow-xl shadow-primary/20 hover:bg-primary-dark transition-all flex items-center gap-2"
        @click="saveTitle"
      >
        <span class="material-icons-round text-lg">save</span>
        保存抬头
      </button>
    </template>
  </BaseModal>
</template>

<script>
import BaseModal from './BaseModal.vue'

export default {
  name: 'InvoiceTitleModal',
  components: {
    BaseModal
  },
  props: {
    show: {
      type: Boolean,
      default: false
    },
    editData: {
      type: Object,
      default: null
    }
  },
  emits: ['close', 'save'],
  data() {
    return {
      // 内联校验错误（替代 alert 弹窗）
      errorMessage: '',
      form: {
        type: 'enterprise',
        title: '',
        taxId: '',
        bankName: '',
        bankAccount: '',
        address: '',
        phone: '',
        isDefault: false
      }
    }
  },
  watch: {
    show(val) {
      if (val) {
        // 打开弹窗时重置校验错误
        this.errorMessage = ''
      }
      if (val && this.editData) {
        this.form = { ...this.editData }
      } else if (val) {
        // Reset form
        this.form = {
          type: 'enterprise',
          title: '',
          taxId: '',
          bankName: '',
          bankAccount: '',
          address: '',
          phone: '',
          isDefault: false
        }
      }
    }
  },
  methods: {
    saveTitle() {
      // Basic validation
      if (!this.form.title) {
        this.errorMessage = '请填写发票抬头'
        return
      }
      if (this.form.type === 'enterprise' && !this.form.taxId) {
        this.errorMessage = '请填写纳税人识别号'
        return
      }

      this.errorMessage = ''
      this.$emit('save', { ...this.form })
    }
  }
}
</script>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 6px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(148, 163, 184, 0.2);
  border-radius: 0.75rem;
}
.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: rgba(148, 163, 184, 0.3);
}
</style>
