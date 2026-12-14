<template>
  <aside class="w-full lg:w-64 flex-shrink-0 bg-surface-light dark:bg-surface-dark border-r border-border-light dark:border-border-dark overflow-y-auto custom-scrollbar lg:h-full shadow-sm">
    <!-- 移动端：以下拉选择代替侧栏分类导航 -->
    <label class="block lg:hidden p-4 text-sm text-fg">安全管理栏目
      <select :value="activeCategory" @change="$emit('category-change', $event.target.value)" class="ds-input mt-2">
        <optgroup v-for="g in groups" :key="g.id" :label="g.label">
          <option v-for="item in g.items" :key="item.id" :value="item.id">{{ item.name }}</option>
        </optgroup>
      </select>
    </label>

    <!-- 桌面端：按层级分组的侧栏导航 -->
    <div class="hidden lg:block py-8 px-4 space-y-8">
      <div v-for="g in groups" :key="g.id">
        <div class="mb-4 px-3">
          <h3 class="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] opacity-70">{{ g.label }}</h3>
          <p class="text-[10px] text-slate-400 mt-1 leading-relaxed opacity-80">{{ g.desc }}</p>
        </div>
        <nav class="space-y-1.5">
          <a
            v-for="item in g.items"
            :key="item.id"
            href="#"
            @click.prevent="$emit('category-change', item.id)"
            :class="[
              activeCategory === item.id
                ? 'ds-nav-selected active'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/50 hover:pl-5',
              'group flex items-center px-4 py-3 text-sm font-black rounded-xl transition-all duration-300 no-underline'
            ]"
          >
            <span
              class="material-icons-round mr-3 text-xl transition-transform group-hover:scale-110"
              :class="activeCategory === item.id ? 'text-primary' : 'text-slate-400'"
            >
              {{ item.icon }}
            </span>
            <span class="tracking-tight flex-1">{{ item.name }}</span>
            <span
              v-if="item.count"
              class="text-[10px] px-2 py-0.5 rounded-full"
              :class="activeCategory === item.id ? 'ds-nav-count' : 'bg-slate-100 dark:bg-slate-700 text-slate-500'"
            >{{ item.count }}</span>
          </a>
        </nav>
      </div>
    </div>
  </aside>
</template>

<script>
export default {
  name: 'ComplianceSidebar',
  props: {
    activeCategory: {
      type: String,
      default: 'overview'
    }
  },
  emits: ['category-change'],
  data() {
    return {
      // 本模块承载企业级（定策略、看全局、担合规）与跨仓库治理结果清单。
      // 组织级视图在「企业管理 → 组织管理 → 组织详情 → 安全页签」；
      // 项目级视图在「项目协作 → 企业项目 → 仓库详情 → 安全页签」。
      groups: [
        {
          id: 'enterprise',
          label: '企业级 · Enterprise',
          desc: '定策略、看全局、担合规',
          items: [
            { id: 'overview', name: '安全总览', icon: 'shield' },
            { id: 'policy', name: '安全策略包', icon: 'policy' },
            { id: 'coverage', name: '覆盖率', icon: 'donut_large' }
          ]
        },
        {
          id: 'analytics',
          label: '治理结果 · Analytics',
          desc: '跨仓库风险清单，供排查与追溯',
          items: [
            { id: 'sbom', name: '成分分析 (SBOM)', icon: 'pie_chart' },
            { id: 'cve', name: '漏洞管理 (CVE)', icon: 'bug_report' },
            { id: 'malicious', name: '恶意代码', icon: 'gpp_bad' },
            { id: 'license', name: '许可证合规', icon: 'gavel' }
          ]
        }
      ]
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
  background: rgba(148, 163, 184, 0.15);
  border-radius: 0.75rem;
}
.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: rgba(148, 163, 184, 0.25);
}
</style>
