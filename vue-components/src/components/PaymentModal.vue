<template>
  <!-- 账单结算弹窗：使用公共 BaseModal 组件承载 -->
  <BaseModal
    :show="show"
    title="账单结算 - 线下汇款"
    width="max-w-[680px]"
    @close="$emit('close')"
  >
    <!-- Modal Body -->
    <div class="p-6 overflow-y-auto custom-scrollbar max-h-[70vh]">
      <p class="text-[10px] font-black text-slate-400 uppercase tracking-widest">Offline Bank Transfer</p>
      <!-- Amount Section -->
      <div class="text-center mb-8 p-6 bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-800 dark:to-slate-900 rounded-xl border border-slate-200 dark:border-slate-700">
        <p class="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">应付金额</p>
        <p class="text-5xl font-black text-slate-900 dark:text-white tracking-tight">
          <span class="text-2xl align-top mr-1 relative top-1">¥</span>{{ amount }}
        </p>
      </div>

      <!-- Bank Information -->
      <div class="bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-800 p-6 mb-6">
        <div class="flex items-center gap-3 mb-5">
          <div class="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <span class="material-icons-round text-primary text-xl">account_balance</span>
          </div>
          <h4 class="text-sm font-black text-slate-900 dark:text-white uppercase tracking-widest">汇款信息</h4>
        </div>
        <div class="space-y-4">
          <div class="flex items-start gap-4">
            <span class="text-sm text-slate-500 dark:text-slate-400 font-bold w-24 flex-shrink-0">开户名称</span>
            <span class="text-sm text-slate-900 dark:text-white font-black select-all">{{ bankInfo.accountName }}</span>
          </div>
          <div class="flex items-start gap-4">
            <span class="text-sm text-slate-500 dark:text-slate-400 font-bold w-24 flex-shrink-0">开户银行</span>
            <span class="text-sm text-slate-900 dark:text-white font-black">{{ bankInfo.bankName }}</span>
          </div>
          <div class="flex items-start gap-4">
            <span class="text-sm text-slate-500 dark:text-slate-400 font-bold w-24 flex-shrink-0">银行账号</span>
            <div class="flex items-center gap-3 flex-1">
              <span class="text-base font-mono font-black text-slate-900 dark:text-white select-all tracking-wide">{{ bankInfo.accountNumber }}</span>
              <button
                class="text-primary hover:text-primary-dark transition-colors flex items-center gap-1 text-xs font-black bg-primary/10 hover:bg-primary/20 px-3 py-1.5 rounded-lg"
                @click="copyAccountNumber"
              >
                <span class="material-icons-round text-sm">content_copy</span>
                {{ copied ? '已复制' : '复制' }}
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Alert / Notice -->
      <AlertBanner
        type="warning"
        icon="warning"
        :dismissible="false"
        class="mb-6"
      >
        <span class="font-black">温馨提示：</span>请务必在转账备注中填写账单编号
        <span class="font-mono bg-amber-100 dark:bg-amber-900/40 px-2 py-0.5 rounded mx-1 font-black">{{ billNumber }}</span>
        或企业 ID，以便财务系统快速核销入账。
      </AlertBanner>

      <!-- Upload Section -->
      <div class="space-y-3">
        <label class="block text-sm font-black text-slate-900 dark:text-white uppercase tracking-widest">上传汇款凭证</label>
        <div
          class="mt-2 flex justify-center rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 px-6 py-10 hover:bg-slate-50 dark:hover:bg-slate-800/50 hover:border-primary/40 transition-all cursor-pointer group relative"
          @click="triggerFileInput"
          @dragover.prevent="isDragging = true"
          @dragleave.prevent="isDragging = false"
          @drop.prevent="handleFileDrop"
          :class="{ 'border-primary bg-primary/5': isDragging }"
        >
          <div class="text-center">
            <span class="material-icons-round mx-auto text-5xl text-slate-300 dark:text-slate-600 group-hover:text-primary transition-colors mb-4 block">cloud_upload</span>
            <div class="flex text-sm leading-6 text-slate-600 dark:text-slate-400 justify-center mb-2">
              <label class="relative cursor-pointer rounded-lg font-black text-primary hover:text-primary-dark">
                <span>点击上传</span>
                <input
                  ref="fileInput"
                  class="sr-only"
                  type="file"
                  accept="image/jpeg,image/png,application/pdf"
                  @change="handleFileSelect"
                />
              </label>
              <p class="pl-1 font-bold">或拖拽文件到此处</p>
            </div>
            <p class="text-xs leading-5 text-slate-400 dark:text-slate-500">支持 JPG, PNG, PDF 格式，文件大小不超过 5MB</p>
                  
            <!-- Selected File Display -->
            <div v-if="selectedFile" class="mt-4 p-3 bg-slate-100 dark:bg-slate-800 rounded-lg flex items-center justify-between">
              <div class="flex items-center gap-2">
                <span class="material-icons-round text-primary text-lg">description</span>
                <span class="text-sm font-bold text-slate-900 dark:text-white">{{ selectedFile.name }}</span>
                <span class="text-xs text-slate-500">({{ formatFileSize(selectedFile.size) }})</span>
              </div>
              <button
                class="text-slate-400 hover:text-red-500 transition-colors"
                @click.stop="removeFile"
              >
                <span class="material-icons-round text-lg">close</span>
              </button>
            </div>
          </div>
        </div>
      </div>

        <!-- 内联错误提示（替代 alert 弹窗） -->
        <p v-if="errorMessage" role="alert" class="text-sm font-bold text-red-500">{{ errorMessage }}</p>
    </div>

    <!-- Modal Footer：放入 BaseModal 的 footer 插槽 -->
    <template #footer>
      <button
        class="rounded-xl px-6 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-sm font-black uppercase tracking-widest hover:bg-slate-50 dark:hover:bg-slate-700 transition-all shadow-sm"
        @click="$emit('close')"
      >
        取消
      </button>
      <button
        class="rounded-xl px-6 py-3 bg-primary text-white text-sm font-black uppercase tracking-widest shadow-xl shadow-primary/20 hover:bg-primary-dark transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
        :disabled="!selectedFile"
        @click="submitVoucher"
      >
        <span class="material-icons-round text-lg">check_circle</span>
        提交凭证
      </button>
    </template>
  </BaseModal>
</template>

<script>
import AlertBanner from './AlertBanner.vue'
import BaseModal from './BaseModal.vue'

export default {
  name: 'PaymentModal',
  components: {
    AlertBanner,
    BaseModal
  },
  props: {
    show: {
      type: Boolean,
      default: false
    },
    amount: {
      type: String,
      default: '12,450.00'
    },
    billNumber: {
      type: String,
      default: 'BILL-20231001'
    }
  },
  emits: ['close', 'submit'],
  data() {
    return {
      copied: false,
      isDragging: false,
      selectedFile: null,
      // 内联错误提示（替代 alert 弹窗）
      errorMessage: '',
      bankInfo: {
        accountName: '深圳开源共创科技有限公司',
        bankName: '招商银行股份有限公司深圳坂雪岗支行',
        accountNumber: '7559 7916 6110 000'
      }
    }
  },
  methods: {
    copyAccountNumber() {
      navigator.clipboard.writeText(this.bankInfo.accountNumber.replace(/\s/g, ''))
      this.copied = true
      setTimeout(() => {
        this.copied = false
      }, 2000)
    },
    triggerFileInput() {
      this.$refs.fileInput.click()
    },
    handleFileSelect(event) {
      const file = event.target.files[0]
      if (file) {
        this.validateAndSetFile(file)
      }
    },
    handleFileDrop(event) {
      this.isDragging = false
      const file = event.dataTransfer.files[0]
      if (file) {
        this.validateAndSetFile(file)
      }
    },
    validateAndSetFile(file) {
      // Validate file type
      const allowedTypes = ['image/jpeg', 'image/png', 'application/pdf']
      if (!allowedTypes.includes(file.type)) {
        this.errorMessage = '仅支持 JPG, PNG, PDF 格式'
        return
      }
      
      // Validate file size (5MB)
      if (file.size > 5 * 1024 * 1024) {
        this.errorMessage = '文件大小不能超过 5MB'
        return
      }
      
      this.errorMessage = ''
      this.selectedFile = file
    },
    removeFile() {
      this.selectedFile = null
      if (this.$refs.fileInput) {
        this.$refs.fileInput.value = ''
      }
    },
    formatFileSize(bytes) {
      if (bytes === 0) return '0 Bytes'
      const k = 1024
      const sizes = ['Bytes', 'KB', 'MB']
      const i = Math.floor(Math.log(bytes) / Math.log(k))
      return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i]
    },
    submitVoucher() {
      if (!this.selectedFile) {
        this.errorMessage = '请先上传汇款凭证'
        return
      }
      
      this.errorMessage = ''
      this.$emit('submit', {
        file: this.selectedFile,
        billNumber: this.billNumber,
        amount: this.amount
      })
      
      // Reset
      this.removeFile()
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
