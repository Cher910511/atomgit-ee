<template>
  <div class="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-500">
    <!-- 面包屑 + 返回 -->
    <div class="flex items-center gap-3">
      <button type="button" aria-label="返回组织列表" class="ds-btn ds-btn-icon" @click="$emit('back')">
        <span class="material-icons-round">arrow_back</span>
      </button>
      <nav class="flex items-center gap-2 text-sm text-fg-3">
        <span>组织管理</span>
        <span>/</span>
        <span class="text-fg font-semibold">{{ org.name }}</span>
      </nav>
      <span class="ds-badge" :class="org.visibility === 'public' ? 'ds-badge-primary' : ''">
        <span class="material-icons-round" style="font-size:13px;">{{ org.visibility === 'public' ? 'public' : 'lock' }}</span>
        {{ org.visibility === 'public' ? '公开' : '私有' }}
      </span>
    </div>

    <!-- 组织头部 -->
    <div class="ds-card p-6">
      <div class="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
        <div class="flex items-start gap-4 flex-1 min-w-0">
          <div class="w-14 h-14 rounded-xl bg-slate-900 dark:bg-slate-700 flex items-center justify-center text-white font-bold text-lg shrink-0">
            {{ org.initials }}
          </div>
          <div class="min-w-0">
            <h1 class="text-xl font-bold text-fg tracking-tight mb-1.5 break-all">{{ org.name }}</h1>
            <p class="text-xs text-fg-3 font-mono mb-3">atomgit.com/{{ org.slug }}</p>
            <div class="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-fg-3">
              <span class="flex items-center gap-1.5">
                <span class="material-icons-round" style="font-size:14px;">group</span>
                {{ org.members.length }} 位成员
              </span>
              <span class="flex items-center gap-1.5">
                <span class="material-icons-round" style="font-size:14px;">folder</span>
                {{ repoCount }} 个仓库
              </span>
              <span class="flex items-center gap-1.5">
                <span class="material-icons-round" style="font-size:14px;">event</span>
                {{ org.createdAt }} 创建
              </span>
            </div>
          </div>
        </div>

        <!-- 组织安全状态摘要 -->
        <div
          class="shrink-0 rounded-xl border p-4 min-w-[240px] cursor-pointer transition-all hover:shadow-md"
          :class="riskSummaryClass"
          @click="activeTab = 'security'"
        >
          <div class="flex items-center gap-2 mb-3">
            <span class="material-icons-round" :class="riskSummaryIconColor">{{ riskSummaryIcon }}</span>
            <span class="text-sm font-semibold text-fg">{{ riskSummaryText }}</span>
          </div>
          <div class="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
            <span v-if="security.critical" class="text-danger font-semibold ds-num">超危 {{ security.critical }}</span>
            <span v-if="security.high" class="text-warning font-semibold ds-num">高危 {{ security.high }}</span>
            <span v-if="security.malicious" class="text-danger font-semibold ds-num">恶意代码 {{ security.malicious }}</span>
            <span class="text-fg-3">共 {{ security.total }} 项风险</span>
          </div>
          <p class="text-xs text-primary-fg mt-3 flex items-center gap-1">
            查看组织安全详情
            <span class="material-icons-round" style="font-size:13px;">arrow_forward</span>
          </p>
        </div>
      </div>
    </div>

    <!-- 页签导航 -->
    <div class="ds-card overflow-hidden">
      <div class="px-6 border-b border-border overflow-x-auto">
        <div class="flex items-center gap-1 min-w-max">
          <button
            v-for="t in tabs"
            :key="t.id"
            class="ds-nav-tab"
            :class="{ active: activeTab === t.id }"
            @click="activeTab = t.id"
          >
            <span class="material-icons-round">{{ t.icon }}</span>
            {{ t.label }}
            <span v-if="t.count !== undefined" class="ds-badge ml-1">{{ t.count }}</span>
          </button>
        </div>
      </div>

      <!-- 安全页签：内嵌组织级安全视图 -->
      <div v-if="activeTab === 'security'" class="p-6">
        <OrgSecurity
          :org-name="org.name"
          :org-slug="org.slug"
          :repo-count="repoCount"
          @open-task="$emit('open-task', $event)"
        />
      </div>

      <!-- 成员页签 -->
      <div v-else-if="activeTab === 'members'" class="p-6">
        <div class="flex flex-col items-center justify-center py-16 text-center">
          <div class="w-20 h-20 bg-surface-2 rounded-3xl flex items-center justify-center mb-5">
            <span class="material-icons-round text-4xl text-fg-3">group</span>
          </div>
          <h2 class="text-lg font-bold text-fg mb-2">组织成员</h2>
          <p class="text-sm text-fg-3 max-w-md leading-relaxed mb-6">
            共 {{ org.members.length }} 位成员。成员与角色管理在组织管理页的行内操作中完成。
          </p>
          <button class="ds-btn ds-btn-ghost" @click="$emit('manage-members', org)">
            <span class="material-icons-round">group</span>
            前往成员管理
          </button>
        </div>
      </div>

      <!-- 设置页签 -->
      <div v-else-if="activeTab === 'settings'" class="p-6">
        <div class="flex flex-col items-center justify-center py-16 text-center">
          <div class="w-20 h-20 bg-surface-2 rounded-3xl items-center justify-center mb-5 flex">
            <span class="material-icons-round text-4xl text-fg-3">settings</span>
          </div>
          <h2 class="text-lg font-bold text-fg mb-2">组织设置</h2>
          <p class="text-sm text-fg-3 max-w-md leading-relaxed mb-6">
            修改组织名称、描述与可见性。组织标识不可修改。
          </p>
          <button class="ds-btn ds-btn-ghost" @click="$emit('manage-settings', org)">
            <span class="material-icons-round">settings</span>
            前往组织设置
          </button>
        </div>
      </div>

      <!-- 其他页签：占位 -->
      <div v-else class="p-6">
        <div class="flex flex-col items-center justify-center py-16 text-center">
          <div class="w-20 h-20 bg-surface-2 rounded-3xl flex items-center justify-center mb-5">
            <span class="material-icons-round text-4xl text-fg-3">{{ activeTabIcon }}</span>
          </div>
          <h2 class="text-lg font-bold text-fg mb-2">{{ activeTabLabel }}</h2>
          <p class="text-sm text-fg-3 max-w-md leading-relaxed">
            该页签属于组织管理既有功能，不在安全合规原型范围内。本次仅实现「安全」页签。
          </p>
          <button class="ds-btn ds-btn-primary mt-6" @click="activeTab = 'security'">
            <span class="material-icons-round">shield</span>
            返回安全页签
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import OrgSecurity from './OrgSecurity.vue'

export default {
  name: 'OrgDetail',
  components: { OrgSecurity },
  props: {
    org: {
      type: Object,
      required: true
    }
  },
  emits: ['back', 'manage-members', 'manage-settings', 'open-task'],
  data() {
    return {
      activeTab: 'security',
      tabs: [
        { id: 'overview', label: '概览', icon: 'dashboard' },
        { id: 'repos', label: '仓库', icon: 'folder', count: 12 },
        { id: 'members', label: '成员', icon: 'group', count: 0 },
        { id: 'security', label: '安全', icon: 'shield', count: 0 },
        { id: 'settings', label: '设置', icon: 'settings' }
      ]
    }
  },
  computed: {
    repoCount() {
      // 示例：按组织 id 派生一个稳定的仓库数
      return 8 + (Number(this.org?.id) || 0) * 2
    },
    security() {
      // 示例：按组织派生安全状态，让不同组织呈现不同水位
      const seed = Number(this.org?.id) || 1
      const map = {
        1: { total: 15, critical: 3, high: 4, malicious: 0 },
        2: { total: 4, critical: 0, high: 1, malicious: 0 },
        3: { total: 0, critical: 0, high: 0, malicious: 0 }
      }
      return map[seed] || { total: 7, critical: 1, high: 2, malicious: 0 }
    },
    riskSummaryClass() {
      const s = this.security
      if (s.malicious || s.critical) return 'border-danger/30 bg-danger-soft'
      if (s.high || s.total) return 'border-warning/30 bg-warning-soft'
      return 'border-success/30 bg-success-soft'
    },
    riskSummaryIcon() {
      const s = this.security
      if (s.malicious || s.critical) return 'gpp_bad'
      if (s.high || s.total) return 'warning'
      return 'verified_user'
    },
    riskSummaryIconColor() {
      const s = this.security
      if (s.malicious || s.critical) return 'text-danger'
      if (s.high || s.total) return 'text-warning'
      return 'text-success'
    },
    riskSummaryText() {
      const s = this.security
      if (s.malicious) return '检出恶意代码，已阻断发布'
      if (s.critical) return '存在超危风险，需优先处理'
      if (s.total) return '存在待处理风险'
      return '安全状态良好'
    },
    activeTabLabel() {
      return this.tabs.find(t => t.id === this.activeTab)?.label || ''
    },
    activeTabIcon() {
      return this.tabs.find(t => t.id === this.activeTab)?.icon || 'construction'
    }
  },
  watch: {
    org: {
      handler() {
        this.activeTab = 'security'
      },
      deep: true
    }
  },
  created() {
    const sec = this.tabs.find(t => t.id === 'security')
    if (sec) sec.count = this.security.total
    const mem = this.tabs.find(t => t.id === 'members')
    if (mem) mem.count = this.org?.members?.length || 0
    const repos = this.tabs.find(t => t.id === 'repos')
    if (repos) repos.count = this.repoCount
  }
}
</script>
