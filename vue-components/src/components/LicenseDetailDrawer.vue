<template>
  <Teleport to="body">
    <div v-if="show" class="fixed inset-0 z-50 overflow-hidden">
      <div class="absolute inset-0 bg-slate-900/50 backdrop-blur-sm transition-opacity" @click="$emit('close')"></div>
      <div class="absolute inset-y-0 right-0 max-w-full flex">
        <div class="w-screen max-w-2xl bg-white dark:bg-background-dark shadow-xl overflow-hidden flex flex-col">
          <!-- Header -->
          <div class="px-6 py-5 border-b border-border flex items-start justify-between gap-4 shrink-0">
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-3 mb-2">
                <h2 class="text-xl font-black text-fg tracking-tight break-all">{{ license.name || '许可证详情' }}</h2>
                <span class="ds-badge" :class="license.approved ? 'ds-badge-success' : 'ds-badge-danger'">
                  {{ license.approved ? '已批准' : '未批准' }}
                </span>
              </div>
              <p class="text-xs text-fg-3 flex flex-wrap items-center gap-x-4 gap-y-1">
                <span>版本：<span class="font-mono font-semibold text-fg-2">{{ license.version || '—' }}</span></span>
                <span>类型：<span class="font-mono font-semibold text-fg-2">{{ license.type || '—' }}</span></span>
                <span>状态：<span class="font-semibold text-fg-2">{{ license.approved ? '已批准' : '未批准' }}</span></span>
                <span v-if="license.riskLevel">集成风险：<span class="font-semibold text-fg-2">{{ license.riskLevel }}</span></span>
              </p>
            </div>
            <button class="ds-btn-icon shrink-0" @click="$emit('close')">
              <span class="material-icons-round">close</span>
            </button>
          </div>

          <!-- Content -->
          <div class="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-8">
            <!-- 影响组件（有则显示） -->
            <section v-if="components.length">
              <h3 class="text-[10px] font-black text-fg-3 uppercase tracking-[0.3em] mb-3">影响组件</h3>
              <div class="flex flex-wrap gap-2">
                <span
                  v-for="c in components"
                  :key="c"
                  class="text-xs px-2.5 py-1 rounded-lg bg-surface-2 text-fg-2 border border-border font-mono"
                >{{ c }}</span>
              </div>
            </section>

            <!-- 许可证属性 -->
            <section>
              <h3 class="text-[10px] font-black text-fg-3 uppercase tracking-[0.3em] mb-4">许可证属性</h3>
              <div v-if="attributeGroups.length" class="space-y-4">
                <div v-for="g in attributeGroups" :key="g.key" class="rounded-xl border border-border overflow-hidden">
                  <div class="px-4 py-2.5 border-b border-border flex items-center gap-2 bg-surface-2">
                    <span class="w-2.5 h-2.5 rounded-full" :class="g.barColor"></span>
                    <span class="text-xs font-semibold text-fg">{{ g.label }}</span>
                    <span class="ds-badge ml-auto">{{ g.items.length }} 项</span>
                  </div>
                  <div class="p-4 flex flex-wrap gap-2">
                    <span
                      v-for="item in g.items"
                      :key="item"
                      class="text-xs px-2.5 py-1 rounded-lg border"
                      :class="g.chipClass"
                    >{{ item }}</span>
                  </div>
                </div>
              </div>
              <p v-else class="text-sm text-fg-3">该许可证未提供条款属性</p>
            </section>

            <!-- 描述 -->
            <section v-if="license.description">
              <h3 class="text-[10px] font-black text-fg-3 uppercase tracking-[0.3em] mb-3">描述</h3>
              <p class="text-sm text-fg-2 leading-relaxed">{{ license.description }}</p>
            </section>
          </div>

          <!-- Footer -->
          <div class="p-6 border-t border-border bg-surface-2 shrink-0">
            <button class="ds-btn ds-btn-ghost w-full" @click="$emit('close')">关闭</button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script>
export default {
  name: 'LicenseDetailDrawer',
  props: {
    show: {
      type: Boolean,
      default: false
    },
    // 许可证对象：name / version / type / approved / riskLevel / attributes / description
    // attributes: { permitted: [], limited: [], required: [] }
    license: {
      type: Object,
      default: () => ({})
    }
  },
  emits: ['close'],
  computed: {
    components() {
      const list = this.license?.components
      return Array.isArray(list) ? list : []
    },
    // 三类条款属性：允许的 / 受限的 / 必要的（空组不渲染）
    attributeGroups() {
      const a = this.license?.attributes || {}
      return [
        {
          key: 'permitted',
          label: '允许的',
          items: a.permitted || [],
          barColor: 'bg-success',
          chipClass: 'border-success/30 bg-success-soft text-success'
        },
        {
          key: 'limited',
          label: '受限的',
          items: a.limited || [],
          barColor: 'bg-warning',
          chipClass: 'border-warning/30 bg-warning-soft text-warning'
        },
        {
          key: 'required',
          label: '必要的',
          items: a.required || [],
          barColor: 'bg-primary',
          chipClass: 'border-primary/30 bg-primary-soft text-primary-fg'
        }
      ].filter(g => g.items.length)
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
