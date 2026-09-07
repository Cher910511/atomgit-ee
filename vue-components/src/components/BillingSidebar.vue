<template>
  <aside class="w-full lg:w-64 flex-shrink-0 bg-surface-light dark:bg-surface-dark border-r border-border-light dark:border-border-dark overflow-y-auto custom-scrollbar lg:h-full">
    <!-- 移动端分类切换（<lg 屏幕用下拉替代侧栏） -->
    <label class="block lg:hidden p-4 text-sm text-fg">账单中心栏目
      <select :value="activeCategory" @change="$emit('category-change', $event.target.value)" class="ds-input mt-2">
        <option v-for="item in navItems" :key="item.id" :value="item.id">{{ item.name }}</option>
      </select>
    </label>
    <div class="hidden lg:block py-8 px-4">
      <h3 class="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-6 px-2">账单中心</h3>
      <nav class="space-y-1">
        <a
          v-for="item in navItems"
          :key="item.id"
          href="#"
          @click.prevent="$emit('category-change', item.id)"
          :class="[
            activeCategory === item.id
              ? 'ds-nav-selected active'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800',
            'group flex items-center px-4 py-3.5 text-sm font-bold rounded-xl transition-all no-underline'
          ]"
        >
          <span
            class="material-icons-round mr-3 text-xl"
            :class="activeCategory === item.id ? 'text-primary' : 'text-slate-400 group-hover:text-slate-500'"
          >
            {{ item.icon }}
          </span>
          {{ item.name }}
          <div v-if="activeCategory === item.id" class="ml-auto w-1.5 h-1.5 rounded-full bg-primary-fg"></div>
        </a>
      </nav>
    </div>
  </aside>
</template>

<script>
export default {
  name: 'BillingSidebar',
  props: {
    activeCategory: {
      type: String,
      default: 'overview'
    }
  },
  data() {
    return {
      navItems: [
        { id: 'cost', name: '资源与成本', icon: 'analytics' },
        { id: 'overview', name: '账单总览', icon: 'account_balance_wallet' },
        { id: 'records', name: '付费记录', icon: 'receipt' },
        { id: 'invoice', name: '发票管理', icon: 'description' }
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
</style>
