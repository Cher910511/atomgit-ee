<template>
  <div class="issue-config space-y-6">
    <!-- Global Alerts -->
    <GlobalAlerts page-name="issue-config" />

    <!-- Header -->
    <div class="mb-6">
      <h1 class="text-2xl font-bold text-gray-900 dark:text-white mb-2">Issue 高级功能</h1>
      <p class="text-sm text-gray-500 dark:text-gray-400 mb-4">企业下新加入组织的 issue 高级功能设置</p>
      <div class="flex items-center gap-2">
        <input 
          type="checkbox" 
          id="enable-advanced" 
          v-model="advancedEnabled"
          class="rounded border-gray-300 text-primary shadow-sm focus:border-primary focus:ring focus:ring-primary focus:ring-opacity-50 dark:bg-zinc-800 dark:border-zinc-600"
        />
        <label for="enable-advanced" class="text-sm text-gray-900 dark:text-white">
          启用 Issue 高级功能后，支持 Issue 配置自定义类型及状态，为项目管理提供更精细的分类和处理方式。
        </label>
      </div>
    </div>

    <!-- Tabs -->
    <div class="border-b border-gray-200 dark:border-gray-700 mb-6">
      <nav class="-mb-px flex space-x-6">
        <a
          v-for="tab in tabs"
          :key="tab.id"
          href="#"
          class="py-2 px-1 text-sm font-medium transition-colors"
          :class="activeTab === tab.id
            ? 'border-b-2 border-black dark:border-white text-gray-900 dark:text-white'
            : 'border-b-2 border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:border-gray-300'"
          @click.prevent="activeTab = tab.id"
        >
          {{ tab.label }}
        </a>
      </nav>
    </div>

    <!-- Type Config Section -->
    <div v-if="activeTab === 'type'" class="mb-6">
      <h2 class="text-lg font-bold text-gray-900 dark:text-white mb-4">Issue 类型配置</h2>
      <div class="flex gap-3 mb-6">
        <button class="ds-btn-primary text-sm px-4 py-2 rounded-md flex items-center gap-2 transition-colors shadow-sm font-medium">
          <span class="material-icons-outlined text-sm">add</span>
          新增 issue 类型
        </button>
        <button class="ds-btn-ghost text-sm px-4 py-2 rounded-md flex items-center gap-2 transition-colors border">
          <span class="material-icons-outlined text-sm">add</span>
          安全 issue 类型
        </button>
      </div>

      <!-- List Card -->
      <div class="border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-surface-dark overflow-hidden shadow-sm">
        <div class="bg-gray-50 dark:bg-gray-800/50 px-6 py-3 border-b border-gray-200 dark:border-gray-700">
          <h3 class="text-sm font-bold text-gray-900 dark:text-white">{{ issueTypes.length }} Issue 类型</h3>
        </div>
        <ul class="divide-y divide-gray-200 dark:divide-gray-700">
          <li v-for="type in issueTypes" :key="type.id" class="px-6 py-4 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors group">
            <div class="flex items-center gap-4 flex-1">
              <span class="material-icons-outlined text-gray-400 cursor-move opacity-0 group-hover:opacity-100 transition-opacity">drag_indicator</span>
              <span class="text-sm font-bold w-24 text-gray-900 dark:text-white">{{ type.name }}</span>
              <span class="text-sm text-gray-500 dark:text-gray-400">{{ type.desc }}</span>
            </div>
            <div class="flex items-center gap-6">
               <!-- Toggle -->
              <div class="relative inline-block w-12 align-middle select-none h-6">
                <input 
                  type="checkbox" 
                  :id="'toggle-' + type.id" 
                  v-model="type.enabled"
                  class="toggle-checkbox absolute block w-6 h-6 rounded-full bg-white border-4 appearance-none cursor-pointer outline-none border-gray-300"
                />
                <label 
                  :for="'toggle-' + type.id" 
                  class="toggle-label block overflow-hidden h-6 rounded-full bg-gray-300 cursor-pointer"
                ></label>
              </div>
              
              <div class="flex items-center gap-4 text-sm text-gray-500 dark:text-gray-400">
                <button class="text-primary transition-colors">编辑</button>
                <button class="text-primary transition-colors">状态设置</button>
                <button class="text-primary transition-colors">优先级设置</button>
                <button class="text-primary transition-colors">工作流设置</button>
                <button class="text-primary transition-colors">自定义字段设置</button>
                <button class="hover:text-red-600 dark:hover:text-red-400 transition-colors">删除</button>
              </div>
            </div>
          </li>
        </ul>
      </div>
    </div>

    <!-- Priority Config Section -->
    <div v-else-if="activeTab === 'priority'" class="mb-6">
      <h2 class="text-lg font-bold text-gray-900 dark:text-white mb-4">Issue 优先级配置</h2>
      <p class="text-sm text-gray-500 dark:text-gray-400 mb-4">配置企业内 Issue 可用的优先级及其排序，供新建与筛选时使用。</p>
      <div class="border border-dashed border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-800/40 px-6 py-10 text-center text-sm text-gray-400">
        优先级配置暂未开放（原型占位）
      </div>
    </div>

    <!-- Status Config Section -->
    <div v-else-if="activeTab === 'status'" class="mb-6">
      <h2 class="text-lg font-bold text-gray-900 dark:text-white mb-4">Issue 状态配置</h2>
      <p class="text-sm text-gray-500 dark:text-gray-400 mb-4">配置企业内 Issue 的状态流转（如待处理 / 处理中 / 已完成 / 已关闭）。</p>
      <div class="border border-dashed border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-800/40 px-6 py-10 text-center text-sm text-gray-400">
        状态配置暂未开放（原型占位）
      </div>
    </div>

    <!-- Custom Field Config Section -->
    <div v-else-if="activeTab === 'custom-field'" class="mb-6">
      <h2 class="text-lg font-bold text-gray-900 dark:text-white mb-4">Issue 自定义字段配置</h2>
      <p class="text-sm text-gray-500 dark:text-gray-400 mb-4">为 Issue 增加企业级自定义字段（文本、单选、日期等），满足组织化统计需求。</p>
      <div class="border border-dashed border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-800/40 px-6 py-10 text-center text-sm text-gray-400">
        自定义字段配置暂未开放（原型占位）
      </div>
    </div>

     <!-- Pagination (Simplified for visual match) -->
    <div class="flex items-center justify-end gap-2 text-sm text-gray-500 dark:text-gray-400 pb-2">
        <button class="flex items-center hover:text-gray-900 dark:hover:text-white disabled:opacity-50" disabled>
            <span class="material-icons-outlined text-sm">chevron_left</span>
            上一页
        </button>
        <button class="ds-nav-selected w-8 h-8 flex items-center justify-center rounded font-medium">1</button>
        <button class="w-8 h-8 flex items-center justify-center rounded hover:bg-gray-100 dark:hover:bg-gray-800">2</button>
        <button class="w-8 h-8 flex items-center justify-center rounded hover:bg-gray-100 dark:hover:bg-gray-800">3</button>
        <span class="w-8 h-8 flex items-center justify-center">...</span>
        <button class="w-8 h-8 flex items-center justify-center rounded hover:bg-gray-100 dark:hover:bg-gray-800">100</button>
        <button class="flex items-center hover:text-gray-900 dark:hover:text-white">
            下一页
            <span class="material-icons-outlined text-sm">chevron_right</span>
        </button>
    </div>
  </div>
</template>

<script>
import GlobalAlerts from './GlobalAlerts.vue'

export default {
  name: 'IssueConfig',
  components: {
    GlobalAlerts
  },
  data() {
    return {
      advancedEnabled: true,
      activeTab: 'type',
      tabs: [
        { id: 'type', label: '类型配置' },
        { id: 'priority', label: '优先级配置' },
        { id: 'status', label: '状态配置' },
        { id: 'custom-field', label: '自定义字段配置' }
      ],
      issueTypes: [
        { id: 1, name: '需求', desc: 'something isn’t working', enabled: true },
        { id: 2, name: '缺陷', desc: 'something isn’t working', enabled: true },
        { id: 3, name: '咨询', desc: 'something isn’t working', enabled: true },
        { id: 4, name: '安全漏洞', desc: 'something isn’t working', enabled: true }
      ]
    }
  }
}
</script>

<style scoped>
/* Unified Smooth Toggle */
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
