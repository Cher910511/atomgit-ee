<template>
  <div class="cla-config space-y-6">
    <!-- Global Alerts -->
    <GlobalAlerts page-name="cla-config" />

    <!-- 保存成功提示（toast 样式） -->
    <p v-if="savedTip" role="status" class="ds-card flex items-center gap-2 px-4 py-3 text-sm text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-900/20 rounded-lg">
      <span class="material-icons-outlined text-base">check_circle</span>
      {{ savedTip }}
    </p>

    <!-- Header Section -->
    <div class="mb-8 flex items-center justify-between gap-4">
      <h1 class="text-2xl font-bold text-gray-900 dark:text-white">合规性设置</h1>
      <button
        type="button"
        class="ds-btn-primary px-4 py-2 rounded-md text-sm font-medium shadow-sm transition-colors active:scale-95 flex items-center gap-2"
        @click="saveConfig"
      >
        <span class="material-icons-outlined text-[18px]">save</span>
        保存配置
      </button>
    </div>

    <!-- CLA Card -->
    <div class="bg-white dark:bg-surface-dark border border-gray-200 dark:border-gray-700 rounded-lg shadow-sm">
      <div class="p-6 border-b border-gray-200 dark:border-gray-700 flex items-start justify-between">
        <div>
          <h2 class="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
            CLA (Contributor License Agreement)
          </h2>
          <p class="mt-2 text-sm text-gray-500 dark:text-gray-400">
            强制外部贡献者在提交 PR 前签署 CLA 协议。
          </p>
        </div>
        <div class="flex items-center">
          <div class="relative inline-block w-12 mr-2 align-middle select-none transition duration-200 ease-in">
            <input 
              type="checkbox" 
              name="toggle" 
              id="toggle" 
              v-model="claEnabled"
              class="toggle-checkbox absolute block w-6 h-6 rounded-full bg-white border-4 appearance-none cursor-pointer border-gray-300 checked:border-primary outline-none"
            />
            <label 
              for="toggle" 
              class="toggle-label block overflow-hidden h-6 rounded-full bg-gray-300 cursor-pointer checked:bg-primary"
            ></label>
          </div>
        </div>
      </div>

      <div class="p-6 space-y-8">
        <div>
          <label class="block text-sm font-medium text-gray-900 dark:text-white mb-2" for="check-url">外部 CLA 校验接口</label>
          <div class="flex rounded-md shadow-sm">
            <div class="relative flex-grow focus-within:z-10">
              <input 
                type="text" 
                id="check-url" 
                v-model="checkUrl"
                class="block w-full rounded-l-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 focus:border-primary focus:ring-primary sm:text-sm py-2.5 px-3 border transition-colors"
              />
            </div>
            <button 
              type="button" 
              class="relative -ml-px inline-flex items-center space-x-2 rounded-r-md border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-600 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-colors"
              @click="verifyConnection"
            >
              <span>验证连接</span>
            </button>
          </div>
          <p v-if="verifyStatus" role="status" class="mt-2 text-xs font-medium" :class="verifySuccess ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'">
            {{ verifyStatus }}
          </p>
          <p class="mt-2 text-xs text-gray-500 dark:text-gray-400">
            系统将向该地址发送 POST 请求以校验贡献者是否已签署协议。
          </p>
        </div>

        <div>
          <label class="block text-sm font-medium text-gray-900 dark:text-white mb-2" for="interface-secret">
            接口 Secret
            <span class="ml-1 text-xs font-normal text-gray-500 dark:text-gray-400">(用于签名校验)</span>
          </label>
          <div class="relative rounded-md shadow-sm max-w-lg">
            <input 
              :type="showSecret ? 'text' : 'password'" 
              id="interface-secret" 
              v-model="secret"
              placeholder="••••••••••••••••"
              class="block w-full rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 focus:border-primary focus:ring-primary sm:text-sm py-2.5 px-3 border transition-colors"
            />
            <div 
              class="absolute inset-y-0 right-0 pr-3 flex items-center cursor-pointer"
              @click="showSecret = !showSecret"
            >
              <span class="material-icons-outlined text-gray-400 text-sm">
                {{ showSecret ? 'visibility_off' : 'visibility' }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import GlobalAlerts from './GlobalAlerts.vue'

export default {
  name: 'ClaConfig',
  components: {
    GlobalAlerts
  },
  data() {
    return {
      claEnabled: true,
      checkUrl: 'https://cla.atomgit.com/check',
      secret: '',
      showSecret: false,
      // 验证连接的内联状态提示
      verifyStatus: '',
      verifySuccess: false,
      // 保存配置的内联提示（存本地状态即可）
      savedTip: '',
      saveTimer: null
    }
  },
  beforeUnmount() {
    if (this.saveTimer) clearTimeout(this.saveTimer)
  },
  methods: {
    // 基本 URL 校验：需以 http(s):// 开头
    isValidUrl(url) {
      return /^https?:\/\/\S+$/i.test(url)
    },
    verifyConnection() {
      // 内联状态提示替代原生 alert，并先做基本 URL 校验
      if (!this.checkUrl.trim()) {
        this.verifySuccess = false
        this.verifyStatus = '请先填写外部 CLA 校验接口地址'
        return
      }
      if (!this.isValidUrl(this.checkUrl.trim())) {
        this.verifySuccess = false
        this.verifyStatus = 'URL 格式不正确，需以 http:// 或 https:// 开头'
        return
      }
      // 演示环境固定返回验证成功
      this.verifySuccess = true
      this.verifyStatus = '验证请求已发送，连接正常'
    },
    saveConfig() {
      // 演示环境仅保存到本地状态，并展示成功提示
      this.savedTip = '配置已保存'
      if (this.saveTimer) clearTimeout(this.saveTimer)
      this.saveTimer = setTimeout(() => {
        this.savedTip = ''
      }, 3000)
    }
  }
}
</script>

<style scoped>
/* Toggle Switch Styles */
.toggle-checkbox {
  right: auto;
  left: 0;
  transition: transform 0.2s ease-in-out, border-color 0.2s;
  transform: translateX(0);
}
.toggle-checkbox:checked {
  right: auto;
  left: 0;
  transform: translateX(100%);
  border-color: var(--ds-primary);
}
.toggle-checkbox:checked + .toggle-label {
  background-color: var(--ds-primary);
}
</style>
