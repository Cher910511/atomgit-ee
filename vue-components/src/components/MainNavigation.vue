<template>
  <div class="bg-surface-light dark:bg-surface-dark border-b border-border-light dark:border-border-dark shadow-sm/50 sticky top-[60px] z-40 h-[56px] overflow-x-auto">
    <div class="layout-container flex h-full gap-7 text-sm min-w-max">
        <a
          v-for="item in navItems"
          :key="item.id"
          :href="item.href"
          :class="[
            'flex items-center gap-2 px-1 h-full border-b-2 transition no-underline',
            item.active
              ? 'text-primary font-semibold border-primary'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border-transparent hover:border-slate-300 dark:hover:border-slate-600'
          ]"
          @click.prevent="handleNavClick(item)"
        >
        <span class="material-icons-round text-xl">{{ item.icon }}</span>
        {{ item.label }}
      </a>
    </div>
  </div>
</template>

<script>
export default {
  name: 'MainNavigation',
  props: {
    activeNav: {
      type: String,
      default: 'dashboard'
    }
  },
  data() {
    return {
      navItems: [
        { id: 'dashboard', label: '概览', icon: 'space_dashboard', href: '#', active: true },
        { id: 'resources', label: '项目协作', icon: 'inventory_2', href: '#', active: false },
        { id: 'delivery', label: '研发效能', icon: 'alt_route', href: '#', active: false },
        { id: 'security', label: '安全合规', icon: 'shield', href: '#', active: false },
        { id: 'community', label: '社区运营', icon: 'groups', href: '#', active: false },
        { id: 'packages', label: '制品中心', icon: 'inventory_2', href: '#', active: false },
        { id: 'ai', label: 'AI 资源', icon: 'auto_awesome', href: '#', active: false },
        { id: 'billing', label: '成本账单', icon: 'payments', href: '#', active: false },
        { id: 'admin', label: '企业管理', icon: 'settings_suggest', href: '#', active: false }
      ]
    }
  },
  watch: {
    activeNav: {
      immediate: true,
      handler(newVal) {
        this.navItems.forEach(item => {
          item.active = item.id === newVal
        })
      }
    }
  },
  methods: {
    handleNavClick(item) {
      this.$emit('nav-change', item.id)
    }
  }
}
</script>
