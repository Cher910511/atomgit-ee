<template>
  <div class="bg-surface border-b border-border sticky z-40 h-[52px] overflow-x-auto" style="top: var(--ds-header-h);">
    <div class="layout-container navigation-content flex h-full gap-7 min-w-max">
        <a
          v-for="item in navItems"
          :key="item.id"
          :href="item.href"
          :class="['ds-nav-tab no-underline h-full', { active: item.active }]"
          @click.prevent="handleNavClick(item)"
        >
        <span class="material-icons-round">{{ item.icon }}</span>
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

<style scoped>
@media (max-width: 767px) {
  .navigation-content { padding-left: 16px; padding-right: 16px; }
}
</style>
