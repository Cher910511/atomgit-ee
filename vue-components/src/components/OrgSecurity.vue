<template>
  <div class="space-y-6">
    <!-- 组织作用域提示 -->
    <div class="ds-card p-4 flex flex-wrap items-center justify-between gap-4">
      <div class="flex items-center gap-3">
        <div class="w-9 h-9 rounded-lg bg-primary-soft flex items-center justify-center shrink-0">
          <span class="material-icons-round text-primary-fg" style="font-size:18px;">hub</span>
        </div>
        <div>
          <p class="text-sm font-semibold text-fg">组织安全视图 · {{ orgName }}</p>
          <p class="text-xs text-fg-3 mt-0.5">仅显示本组织仓库的安全数据</p>
        </div>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <span class="ds-badge">{{ repoCount }} 个仓库</span>
        <span class="ds-badge ds-badge-primary">策略来源 {{ policyPack }}</span>
      </div>
    </div>

    <!-- 组织级分区导航 -->
    <div class="ds-segment">
      <button
        v-for="t in sections"
        :key="t.id"
        class="ds-segment-item"
        :class="{ active: activeSection === t.id }"
        @click="activeSection = t.id"
      >
        <span class="material-icons-round" style="font-size:16px;">{{ t.icon }}</span>
        {{ t.label }}
        <span v-if="t.count !== undefined" class="ds-segment-count">{{ t.count }}</span>
      </button>
    </div>

    <!-- 扫描任务 -->
    <ScanTasks
      v-if="activeSection === 'tasks'"
      :selected-view="orgScope"
      @open-task="$emit('open-task', $event)"
    />

    <!-- 可信治理策略 -->
    <TrustedGovernance
      v-else
      :selected-view="orgScope"
    />
  </div>
</template>

<script>
import ScanTasks from './ScanTasks.vue'
import TrustedGovernance from './TrustedGovernance.vue'

export default {
  name: 'OrgSecurity',
  components: {
    ScanTasks,
    TrustedGovernance
  },
  props: {
    orgName: {
      type: String,
      default: 'Frontend Team'
    },
    orgSlug: {
      type: String,
      default: 'frontend-team'
    },
    repoCount: {
      type: Number,
      default: 12
    },
    policyPack: {
      type: String,
      default: 'enterprise-2026.09'
    }
  },
  emits: ['open-task'],
  data() {
    return {
      activeSection: 'tasks',
      sections: [
        { id: 'tasks', label: '扫描任务', icon: 'list_alt' },
        { id: 'trust', label: '可信治理策略', icon: 'verified' }
      ]
    }
  },
  computed: {
    // 组织作用域：传给各子组件，用于作用域选择器显示与数据过滤
    orgScope() {
      return {
        id: this.orgSlug,
        label: `${this.orgName} (组织)`,
        orgId: this.orgSlug,
        isOrg: true
      }
    }
  }
}
</script>
