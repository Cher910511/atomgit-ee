<template>
  <div class="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
    <!-- Header -->
    <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-6 mb-8">
      <div class="space-y-4">
        <div class="flex items-center gap-4">
          <ViewSelector :selected-view="internalSelectedView" @change="handleViewChange" />
          <div class="w-px h-8 bg-border"></div>
          <h1 class="ds-section-title" style="margin-bottom:0">覆盖率</h1>
        </div>
        <p class="text-sm text-fg-2 font-medium max-w-2xl">
          评估安全能力在各组织、各仓库的采纳情况，识别尚未被保护的代码资产。
        </p>
      </div>
      <div class="flex items-center gap-3">
        <button class="ds-btn ds-btn-ghost" @click="exportCoverage">
          <span class="material-icons-round">download</span>
          导出覆盖率
        </button>
        <button class="ds-btn ds-btn-primary" @click="applyToAll">
          <span class="material-icons-round">playlist_add_check</span>
          批量应用配置
        </button>
      </div>
    </div>

    <!-- 覆盖率总览 -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      <div v-for="stat in coverageStats" :key="stat.label" class="ds-card p-6">
        <div class="flex items-center justify-between mb-4">
          <span class="ds-stat-label">{{ stat.label }}</span>
          <div class="w-10 h-10 rounded-xl flex items-center justify-center" :class="stat.iconBg">
            <span class="material-icons-round text-lg" :class="stat.iconColor">{{ stat.icon }}</span>
          </div>
        </div>
        <div class="flex items-baseline gap-2">
          <span class="ds-stat-value text-4xl">{{ stat.value }}</span>
          <span class="ds-stat-label">{{ stat.unit }}</span>
        </div>
        <div v-if="stat.percent !== undefined" class="ds-progress h-1.5 mt-4">
          <div class="ds-progress-bar" :class="stat.barClass" :style="{ width: stat.percent + '%' }"></div>
        </div>
        <p class="text-xs font-medium mt-3 text-fg-3">{{ stat.description }}</p>
      </div>
    </div>

    <!-- 各能力启用率 -->
    <div class="ds-card p-6">
      <div class="flex items-center justify-between mb-5">
        <h3 class="text-sm font-semibold text-fg">各扫描能力启用率</h3>
        <span class="text-xs text-fg-3">按已纳管仓库统计</span>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-5">
        <div v-for="item in abilityRates" :key="item.code">
          <div class="flex items-center justify-between mb-2">
            <div class="flex items-center gap-2">
              <span class="text-sm font-medium text-fg">{{ item.label }}</span>
              <span v-if="item.locked" class="ds-badge ds-badge-danger">强制</span>
            </div>
            <span class="text-sm font-bold text-fg ds-num">{{ item.rate }}%</span>
          </div>
          <div class="ds-progress h-2">
            <div class="ds-progress-bar" :class="item.rate === 100 ? 'bg-success' : 'bg-warning'" :style="{ width: item.rate + '%' }"></div>
          </div>
          <p class="text-xs text-fg-3 mt-1.5 ds-num">{{ item.enabled }}/{{ totalRepos }} 个仓库已启用</p>
        </div>
      </div>
    </div>

    <!-- 组织维度对比 -->
    <div class="ds-card overflow-hidden">
      <div class="px-6 py-4 border-b border-border flex flex-wrap items-center justify-between gap-4">
        <h3 class="text-sm font-semibold text-fg">组织维度对比</h3>
        <div class="flex items-center gap-3">
          <div class="relative">
            <span class="material-icons-round absolute left-3 top-1/2 -translate-y-1/2 text-fg-3" style="font-size:18px;">search</span>
            <input v-model="orgQuery" type="text" class="ds-input pl-10 w-56" placeholder="搜索组织..." />
          </div>
        </div>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="text-xs font-semibold text-fg-3 uppercase tracking-wider border-b border-border bg-surface-2">
              <th class="px-6 py-4">组织</th>
              <th class="px-6 py-4">仓库总数</th>
              <th class="px-6 py-4">已纳管</th>
              <th class="px-6 py-4">扫描完成</th>
              <th class="px-6 py-4">覆盖率</th>
              <th class="px-6 py-4">环比</th>
              <th class="px-6 py-4 text-right">操作</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-border">
            <tr v-for="org in filteredOrgs" :key="org.name" class="hover:bg-surface-2 transition-colors">
              <td class="px-6 py-5">
                <div class="flex items-center gap-3">
                  <div class="w-8 h-8 rounded-lg bg-primary-soft flex items-center justify-center shrink-0">
                    <span class="material-icons-round text-primary-fg" style="font-size:18px;">hub</span>
                  </div>
                  <span class="text-sm font-semibold text-fg">{{ org.name }}</span>
                </div>
              </td>
              <td class="px-6 py-5 text-sm text-fg-2 ds-num">{{ org.total }}</td>
              <td class="px-6 py-5">
                <div class="flex items-center gap-2">
                  <span class="text-sm font-semibold text-fg ds-num">{{ org.managed }}</span>
                  <div class="w-16 ds-progress h-1.5">
                    <div class="ds-progress-bar" :style="{ width: (org.managed / org.total * 100) + '%' }"></div>
                  </div>
                </div>
              </td>
              <td class="px-6 py-5">
                <div class="flex items-center gap-2">
                  <span class="text-sm font-semibold text-fg ds-num">{{ org.scanned }}</span>
                  <div class="w-16 ds-progress h-1.5">
                    <div class="ds-progress-bar bg-success" :style="{ width: (org.scanned / org.total * 100) + '%' }"></div>
                  </div>
                </div>
              </td>
              <td class="px-6 py-5">
                <span class="ds-badge" :class="coverageBadge(org.rate)">{{ org.rate }}%</span>
              </td>
              <td class="px-6 py-5">
                <span class="text-xs font-semibold flex items-center gap-1" :class="org.delta >= 0 ? 'text-success' : 'text-danger'">
                  <span class="material-icons-round" style="font-size:14px;">{{ org.delta >= 0 ? 'trending_up' : 'trending_down' }}</span>
                  {{ org.delta >= 0 ? '+' : '' }}{{ org.delta }}%
                </span>
              </td>
              <td class="px-6 py-5 text-right">
                <button class="ds-link text-xs whitespace-nowrap" @click="drillOrg(org)">查看仓库</button>
              </td>
            </tr>
            <tr v-if="!filteredOrgs.length">
              <td colspan="7" class="px-6 py-16 text-center">
                <span class="material-icons-round text-4xl text-fg-3">search_off</span>
                <p class="text-sm text-fg-3 mt-3">未找到匹配的组织</p>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 未覆盖清单 -->
    <div class="ds-card overflow-hidden">
      <div class="px-6 py-4 border-b border-border flex flex-wrap items-center justify-between gap-4">
        <div class="flex items-center gap-3">
          <h3 class="text-sm font-semibold text-fg">未覆盖清单</h3>
          <span class="ds-badge ds-badge-warning">{{ uncoveredRepos.length }} 个仓库待处理</span>
        </div>
        <div class="ds-segment">
          <button
            v-for="f in reasonFilters"
            :key="f.id"
            class="ds-segment-item"
            :class="{ active: reasonFilter === f.id }"
            @click="reasonFilter = f.id"
          >
            {{ f.label }}
            <span class="ds-segment-count">{{ countByReason(f.id) }}</span>
          </button>
        </div>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="text-xs font-semibold text-fg-3 uppercase tracking-wider border-b border-border bg-surface-2">
              <th class="px-6 py-4 w-10">
                <input type="checkbox" :checked="allUncoveredSelected" @change="toggleAllUncovered" />
              </th>
              <th class="px-6 py-4">仓库</th>
              <th class="px-6 py-4">未覆盖原因</th>
              <th class="px-6 py-4">负责人</th>
              <th class="px-6 py-4">建议动作</th>
              <th class="px-6 py-4 text-right">操作</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-border">
            <tr
              v-for="repo in filteredUncovered"
              :key="repo.repo"
              class="hover:bg-surface-2 transition-colors"
              :class="{ 'bg-primary-soft/40': selectedRepos.includes(repo.repo) }"
            >
              <td class="px-6 py-5">
                <input type="checkbox" :value="repo.repo" v-model="selectedRepos" />
              </td>
              <td class="px-6 py-5">
                <div class="flex flex-col">
                  <span class="text-sm font-semibold text-fg">{{ repo.repo }}</span>
                  <span class="text-xs text-fg-3 mt-0.5">{{ repo.org }}</span>
                </div>
              </td>
              <td class="px-6 py-5">
                <span class="ds-badge" :class="reasonBadge(repo.reason)">{{ reasonLabel(repo.reason) }}</span>
              </td>
              <td class="px-6 py-5">
                <span v-if="repo.owner" class="text-xs font-medium text-fg-2">{{ repo.owner }}</span>
                <span v-else class="text-xs text-fg-3 italic">未指定</span>
              </td>
              <td class="px-6 py-5">
                <span class="text-xs text-fg-2">{{ repo.suggestion }}</span>
              </td>
              <td class="px-6 py-5 text-right">
                <div class="flex items-center justify-end gap-2">
                  <button
                    v-if="repo.reason === 'unmanaged' || repo.reason === 'detached'"
                    class="ds-btn ds-btn-ghost whitespace-nowrap"
                    style="height:28px;padding:0 10px;font-size:12px;"
                    @click="applyConfig(repo)"
                  >
                    应用配置
                  </button>
                  <button
                    v-else-if="repo.reason === 'failed'"
                    class="ds-btn ds-btn-ghost whitespace-nowrap"
                    style="height:28px;padding:0 10px;font-size:12px;"
                    @click="retryScan(repo)"
                  >
                    重试扫描
                  </button>
                  <button class="ds-link text-xs whitespace-nowrap" @click="drillRepo(repo)">详情</button>
                </div>
              </td>
            </tr>
            <tr v-if="!filteredUncovered.length">
              <td colspan="6" class="px-6 py-16 text-center">
                <span class="material-icons-round text-4xl text-success">verified</span>
                <p class="text-sm text-fg-2 mt-3 font-medium">当前筛选条件下无未覆盖仓库</p>
                <p class="text-xs text-fg-3 mt-1">全部代码资产已被安全能力覆盖</p>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="px-6 py-4 border-t border-border flex flex-wrap items-center justify-between gap-4">
        <p class="text-xs text-fg-3">
          共 <span class="font-semibold text-fg-2 ds-num">{{ filteredUncovered.length }}</span> 条待处理记录
          <span v-if="selectedRepos.length" class="ml-3 text-primary-fg font-semibold">已选 {{ selectedRepos.length }} 个</span>
        </p>
        <button
          v-if="selectedRepos.length"
          class="ds-btn ds-btn-primary"
          @click="applySelected"
        >
          <span class="material-icons-round">playlist_add_check</span>
          批量应用配置（{{ selectedRepos.length }}）
        </button>
      </div>
    </div>

    <!-- 配置状态概览 -->
    <div class="ds-card p-6">
      <h3 class="text-sm font-semibold text-fg mb-5">配置状态分布</h3>
      <div class="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div
          v-for="s in configStatusList"
          :key="s.code"
          class="p-4 rounded-xl border border-border cursor-pointer transition-all hover:shadow-md"
          :class="{ 'ring-2 ring-primary': statusFilter === s.code }"
          @click="statusFilter = statusFilter === s.code ? '' : s.code"
        >
          <div class="flex items-center justify-between mb-3">
            <span class="ds-badge" :class="s.badge">{{ s.label }}</span>
            <span class="material-icons-round text-fg-3" style="font-size:16px;">{{ s.icon }}</span>
          </div>
          <p class="ds-stat-value text-2xl">{{ s.count }}</p>
          <p class="text-xs text-fg-3 mt-1.5 leading-relaxed">{{ s.desc }}</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import ViewSelector from './ViewSelector.vue'
import { CONFIG_STATUS_META } from '../constants/security.js'

export default {
  name: 'CoverageView',
  components: { ViewSelector },
  props: {
    selectedView: {
      type: Object,
      default: () => ({ id: 'enterprise', label: '全企业视图 (Enterprise)', orgId: 'enterprise' })
    }
  },
  emits: ['view-change', 'apply-config'],
  data() {
    return {
      internalSelectedView: this.selectedView || { id: 'enterprise', label: '全企业视图 (Enterprise)', orgId: 'enterprise' },
      orgQuery: '',
      reasonFilter: 'all',
      statusFilter: '',
      selectedRepos: [],
      totalRepos: 58,
      reasonFilters: [
        { id: 'all', label: '全部' },
        { id: 'unmanaged', label: '未纳管' },
        { id: 'failed', label: '扫描失败' },
        { id: 'detached', label: '已脱离' },
        { id: 'excluded', label: '已排除' }
      ],
      abilityRates: [
        { code: 'vuln', label: '已知安全漏洞检测', rate: 100, enabled: 56, locked: false },
        { code: 'sca', label: 'SCA 成分分析', rate: 100, enabled: 56, locked: false },
        { code: 'malicious', label: '恶意代码检测', rate: 96, enabled: 54, locked: true },
        { code: 'license', label: '许可证合规检查', rate: 98, enabled: 55, locked: false }
      ],
      orgs: [
        { name: 'Core Platform Group', total: 12, managed: 12, scanned: 12, rate: 100, delta: 0 },
        { name: 'Cloud Services Team', total: 10, managed: 10, scanned: 9, rate: 90, delta: 5 },
        { name: 'AI & Data Intelligence', total: 9, managed: 8, scanned: 7, rate: 78, delta: 12 },
        { name: 'Infrastructure & SRE', total: 14, managed: 13, scanned: 13, rate: 93, delta: 3 },
        { name: 'Frontend Platform', total: 8, managed: 8, scanned: 8, rate: 100, delta: 0 },
        { name: 'Legacy Systems', total: 5, managed: 3, scanned: 2, rate: 40, delta: -8 }
      ],
      uncoveredRepos: [
        {
          repo: 'legacy-parser', org: 'Legacy Systems', reason: 'unmanaged',
          owner: '遗留系统组', suggestion: '纳入扫描范围'
        },
        {
          repo: 'old-worker-node', org: 'Legacy Systems', reason: 'unmanaged',
          owner: '遗留系统组', suggestion: '纳入扫描范围'
        },
        {
          repo: 'cloud-compute-engine', org: 'Cloud Services Team', reason: 'failed',
          owner: '王强', suggestion: '重试扫描或调整超时阈值'
        },
        {
          repo: 'training-scripts-llm', org: 'AI & Data Intelligence', reason: 'failed',
          owner: '刘洋', suggestion: '二进制包解析失败，跳过二进制扫描'
        },
        {
          repo: 'terraform-modules', org: 'Infrastructure & SRE', reason: 'detached',
          owner: '陈静', suggestion: '重新应用企业策略'
        },
        {
          repo: 'design-assets', org: 'Frontend Platform', reason: 'excluded',
          owner: '赵敏', suggestion: '按排除规则跳过（纯静态资源）'
        }
      ],
      configStatusList: [
        { code: 'applied', ...CONFIG_STATUS_META.applied, count: 48, icon: 'check_circle' },
        { code: 'overridden', ...CONFIG_STATUS_META.overridden, count: 4, icon: 'edit' },
        { code: 'detached', ...CONFIG_STATUS_META.detached, count: 1, icon: 'link_off' },
        { code: 'failed', ...CONFIG_STATUS_META.failed, count: 2, icon: 'error_outline' },
        { code: 'pending', ...CONFIG_STATUS_META.pending, count: 3, icon: 'schedule' }
      ]
    }
  },
  computed: {
    filteredOrgs() {
      const q = this.orgQuery.trim().toLowerCase()
      if (!q) return this.orgs
      return this.orgs.filter(o => o.name.toLowerCase().includes(q))
    },
    filteredUncovered() {
      let list = this.uncoveredRepos
      if (this.reasonFilter !== 'all') {
        list = list.filter(r => r.reason === this.reasonFilter)
      }
      return list
    },
    allUncoveredSelected() {
      return this.filteredUncovered.length > 0 && this.filteredUncovered.every(r => this.selectedRepos.includes(r.repo))
    },
    coverageStats() {
      const managed = this.orgs.reduce((s, o) => s + o.managed, 0)
      const scanned = this.orgs.reduce((s, o) => s + o.scanned, 0)
      const scanRate = Math.round(scanned / this.totalRepos * 100)
      const managedRate = Math.round(managed / this.totalRepos * 100)
      const enforcedOk = this.configStatusList.find(s => s.code === 'applied')?.count || 0
      const enforcedRate = Math.round(enforcedOk / this.totalRepos * 100)
      return [
        {
          label: '扫描覆盖率', value: scanRate + '%', unit: 'Coverage', percent: scanRate,
          description: `${scanned}/${this.totalRepos} 个仓库已完成检测`,
          icon: 'radar', iconBg: 'bg-primary-soft', iconColor: 'text-primary-fg',
          barClass: scanRate >= 95 ? 'bg-success' : 'bg-warning'
        },
        {
          label: '配置覆盖率', value: managedRate + '%', unit: 'Managed', percent: managedRate,
          description: `${managed}/${this.totalRepos} 个仓库已应用安全配置`,
          icon: 'settings_suggest', iconBg: 'bg-info-soft', iconColor: 'text-info',
          barClass: managedRate >= 95 ? 'bg-success' : 'bg-warning'
        },
        {
          label: '强制生效率', value: enforcedRate + '%', unit: 'Enforced', percent: enforcedRate,
          description: `${enforcedOk} 个仓库正确遵循企业强制项`,
          icon: 'lock', iconBg: 'bg-success-soft', iconColor: 'text-success',
          barClass: enforcedRate >= 90 ? 'bg-success' : 'bg-warning'
        },
        {
          label: '待处理未覆盖', value: String(this.uncoveredRepos.filter(r => r.reason !== 'excluded').length), unit: 'Repos',
          description: '需纳入扫描或重试的仓库数',
          icon: 'error_outline', iconBg: 'bg-warning-soft', iconColor: 'text-warning'
        }
      ]
    }
  },
  watch: {
    selectedView: {
      handler(v) { if (v) this.internalSelectedView = v },
      deep: true
    }
  },
  methods: {
    handleViewChange(view) {
      this.internalSelectedView = view
      this.$emit('view-change', view)
    },
    countByReason(id) {
      if (id === 'all') return this.uncoveredRepos.length
      return this.uncoveredRepos.filter(r => r.reason === id).length
    },
    coverageBadge(rate) {
      if (rate >= 95) return 'ds-badge-success'
      if (rate >= 80) return 'ds-badge-warning'
      return 'ds-badge-danger'
    },
    reasonLabel(reason) {
      return { unmanaged: '未纳管', failed: '扫描失败', detached: '已脱离', excluded: '已排除' }[reason] || reason
    },
    reasonBadge(reason) {
      return {
        unmanaged: 'ds-badge-warning',
        failed: 'ds-badge-danger',
        detached: 'ds-badge-primary',
        excluded: ''
      }[reason] || ''
    },
    toggleAllUncovered(e) {
      if (e.target.checked) {
        this.selectedRepos = this.filteredUncovered.map(r => r.repo)
      } else {
        this.selectedRepos = []
      }
    },
    applyConfig(repo) {
      this.$emit('apply-config', { repos: [repo.repo], org: repo.org })
      this.uncoveredRepos = this.uncoveredRepos.filter(r => r.repo !== repo.repo)
    },
    retryScan(repo) {
      this.$emit('retry-scan', { repo: repo.repo, org: repo.org })
      this.uncoveredRepos = this.uncoveredRepos.filter(r => r.repo !== repo.repo)
    },
    applySelected() {
      this.$emit('apply-config', { repos: this.selectedRepos.slice() })
      this.uncoveredRepos = this.uncoveredRepos.filter(r => !this.selectedRepos.includes(r.repo))
      this.selectedRepos = []
    },
    applyToAll() {
      const repos = this.uncoveredRepos.filter(r => r.reason === 'unmanaged' || r.reason === 'detached').map(r => r.repo)
      if (!repos.length) return
      this.$emit('apply-config', { repos })
      this.uncoveredRepos = this.uncoveredRepos.filter(r => !repos.includes(r.repo))
    },
    drillOrg(org) {
      this.$emit('drill-org', org)
    },
    drillRepo(repo) {
      this.$emit('drill-repo', repo)
    },
    exportCoverage() {
      this.$emit('export', { orgs: this.filteredOrgs, uncovered: this.filteredUncovered })
    }
  }
}
</script>
