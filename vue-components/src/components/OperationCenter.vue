<template>
  <div class="flex flex-1 overflow-hidden bg-background-light dark:bg-background-dark">
    <!-- Sidebar -->
    <OperationSidebar
      :active-category="currentCategory"
      @category-change="handleCategoryChange"
    />

    <!-- Main Content Area -->
    <main class="flex-1 overflow-y-auto custom-scrollbar relative">
      <!-- 移动端分类切换（与 OperationSidebar 的分类保持双向同步） -->
      <div class="lg:hidden px-6 pt-6">
        <select :value="currentCategory" @change="handleCategoryChange($event.target.value)" class="ds-input" aria-label="运营中心分类">
          <optgroup v-for="section in mobileSections" :key="section.title" :label="section.title">
            <option v-for="item in section.items" :key="item.id" :value="item.id">{{ item.name }}</option>
          </optgroup>
        </select>
      </div>

      <div class="max-w-[1920px] mx-auto p-8 min-h-full">
        <!-- Render current category component -->
        <template v-if="currentCategory === 'traffic'">
          <TrafficAnalytics />
        </template>
        <template v-else-if="currentCategory === 'ecology'">
          <ContributionAnalysis />
        </template>
        <template v-else-if="currentCategory === 'points'">
          <PointRules />
        </template>
        <template v-else-if="currentCategory === 'user_points'">
          <UserPoints />
        </template>
        <template v-else-if="currentCategory === 'gift_management'">
          <GiftManagement />
        </template>
        <template v-else-if="currentCategory === 'fulfillment'">
          <FulfillmentManagement />
        </template>
        <template v-else-if="currentCategory === 'medals'">
          <MedalManagement />
        </template>
        <template v-else>
          <div class="py-32 flex flex-col items-center justify-center text-center">
            <div class="relative mb-8">
              <div class="absolute inset-0 bg-primary/5 rounded-full blur-3xl scale-150 animate-pulse"></div>
              <div class="relative w-24 h-24 bg-surface-light dark:bg-surface-dark border border-border-light dark:border-border-dark rounded-xl shadow-soft flex items-center justify-center">
                <span class="material-icons-round text-5xl text-slate-300 dark:text-slate-600 animate-bounce">construction</span>
              </div>
            </div>
            <h2 class="text-2xl font-black text-slate-900 dark:text-white tracking-tight mb-3">
              该功能正在全力构建中
            </h2>
            <p class="text-sm text-slate-500 dark:text-slate-400 max-w-sm leading-relaxed font-medium">
              我们正在为您打造更强大的社区治理工具，包括用户画像管理与进阶勋章体系，敬请期待。
            </p>
            <div class="mt-10 flex gap-4">
              <div class="h-1.5 w-12 bg-primary/20 rounded-full overflow-hidden">
                <div class="h-full bg-primary animate-[shimmer_2s_infinite]"></div>
              </div>
              <div class="h-1.5 w-12 bg-slate-100 dark:bg-slate-800 rounded-full"></div>
              <div class="h-1.5 w-12 bg-slate-100 dark:bg-slate-800 rounded-full"></div>
            </div>
          </div>
        </template>
      </div>
    </main>
  </div>
</template>

<script>
import OperationSidebar from './OperationSidebar.vue'
import PointRules from './PointRules.vue'
import UserPoints from './UserPoints.vue'
import GiftManagement from './GiftManagement.vue'
import FulfillmentManagement from './FulfillmentManagement.vue'
import MedalManagement from './MedalManagement.vue'
import TrafficAnalytics from './TrafficAnalytics.vue'
import ContributionAnalysis from './ContributionAnalysis.vue'

export default {
  name: 'OperationCenter',
  components: {
    OperationSidebar,
    PointRules,
    UserPoints,
    GiftManagement,
    FulfillmentManagement,
    MedalManagement,
    TrafficAnalytics,
    ContributionAnalysis
  },
  data() {
    return {
      currentCategory: 'traffic'
    }
  },
  computed: {
    // 移动端下拉选项：与 OperationSidebar 的分组保持一致
    mobileSections() {
      return [
        { title: '社区洞察 · Insights', items: ['traffic', 'ecology'] },
        { title: '激励体系 · Incentives', items: ['points', 'user_points', 'gift_management', 'fulfillment'] },
        { title: '荣誉体系 · Recognition', items: ['medals'] }
      ]
    }
  },
  methods: {
    handleCategoryChange(categoryId) {
      this.currentCategory = categoryId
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
  background: rgba(148, 163, 184, 0.1);
  border-radius: 0.75rem;
}
.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: rgba(148, 163, 184, 0.2);
}
</style>
