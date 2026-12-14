<template>
  <div class="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
    <!-- Header -->
    <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-6 mb-8">
      <div class="space-y-4">
        <div class="flex items-center gap-4">
          <ViewSelector :selected-view="internalSelectedView" @change="handleViewChange" />
          <div class="w-px h-8 bg-border"></div>
          <h1 class="ds-section-title" style="margin-bottom:0">许可证合规</h1>
        </div>
        <p class="text-sm text-fg-2 font-medium max-w-2xl">
          按策略引擎对许可证条目归类统计，识别强著佐权与未批准许可证。审查对象是<span class="font-semibold text-fg">引用的组件</span>用了什么许可证。
        </p>
      </div>
      <div class="flex items-center gap-3">
        <button class="ds-btn ds-btn-ghost" @click="exportDetail">
          <span class="material-icons-round">download</span>
          导出明细
        </button>
      </div>
    </div>

    <!-- 未批准许可证告警（有未批准时才显示） -->
    <AlertBanner
      v-if="unapprovedCount > 0"
      v-model="showAlert"
      type="warning"
      title="存在未批准许可证"
      icon="gavel"
    >
      检出 {{ unapprovedCount }} 个未批准许可证，需法务确认后再对外交付。
    </AlertBanner>

    <!-- 许可证指标（6 项） -->
    <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6">
      <div v-for="s in statCards" :key="s.label" class="ds-card p-6">
        <div class="flex items-center justify-between mb-4">
          <span class="ds-stat-label">{{ s.label }}</span>
          <div class="w-10 h-10 rounded-xl flex items-center justify-center" :class="s.iconBg">
            <span class="material-icons-round text-lg" :class="s.iconColor">{{ s.icon }}</span>
          </div>
        </div>
        <div class="flex items-baseline gap-2">
          <span class="ds-stat-value text-4xl">{{ s.value }}</span>
          <span v-if="s.unit" class="ds-stat-label">{{ s.unit }}</span>
        </div>
        <p class="text-xs font-medium mt-3 text-fg-3">{{ s.description }}</p>
      </div>
    </div>

    <!-- 许可证权限分布（第 6 项指标，独占一行） -->
    <div class="ds-card p-6">
      <div class="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h3 class="text-sm font-semibold text-fg">许可证权限分布</h3>
          <p class="text-xs text-fg-3 mt-0.5">全部许可证条款按「允许 / 受限 / 必要」三类汇总</p>
        </div>
        <span class="ds-badge">共 {{ attrTotal }} 项条款</span>
      </div>

      <!-- 三段占比条 -->
      <div class="flex h-3 rounded-full overflow-hidden mb-5">
        <div
          v-for="g in attrGroups"
          :key="g.key"
          :class="g.barColor"
          :style="{ width: g.percent + '%' }"
          :title="g.label + '：' + g.count + ' 项 · ' + g.percent + '%'"
        ></div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div
          v-for="g in attrGroups"
          :key="g.key"
          class="p-4 rounded-xl border border-border bg-surface-2"
        >
          <div class="flex items-center justify-between mb-2">
            <span class="flex items-center gap-2 text-sm font-semibold text-fg">
              <span class="w-2.5 h-2.5 rounded-full" :class="g.barColor"></span>
              {{ g.label }}
            </span>
            <span class="text-lg font-black ds-num" :class="g.textColor">{{ g.percent }}%</span>
          </div>
          <p class="text-xs text-fg-3">
            <span class="font-semibold text-fg-2 ds-num">{{ g.count }} 项</span>
            <span class="mx-1.5">·</span>{{ g.items.join(' / ') }}
          </p>
        </div>
      </div>
    </div>

    <!-- 许可证明细 -->
    <div class="ds-card overflow-hidden">
      <div class="px-6 py-4 border-b border-border flex flex-wrap justify-between items-center gap-4">
        <div class="flex items-center gap-3">
          <h3 class="text-sm font-semibold text-fg">许可证明细</h3>
          <span class="ds-badge">{{ filteredLicenses.length }} 条</span>
        </div>
        <div class="flex flex-wrap items-center gap-3">
          <div class="relative">
            <span class="material-icons-round absolute left-3 top-1/2 -translate-y-1/2 text-fg-3" style="font-size:18px;">search</span>
            <input
              v-model="searchQuery"
              type="text"
              class="ds-input pl-10 w-56"
              placeholder="搜索许可证名称或类型..."
            />
          </div>
          <div class="ds-segment">
            <button
              v-for="f in approvalFilters"
              :key="f.id"
              class="ds-segment-item"
              :class="{ active: approvalFilter === f.id }"
              @click="approvalFilter = f.id"
            >
              {{ f.label }}
              <span class="ds-segment-count">{{ f.count }}</span>
            </button>
          </div>
        </div>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="text-xs font-semibold text-fg-3 uppercase tracking-wider border-b border-border bg-surface-2">
              <th class="px-4 py-4 w-12">#</th>
              <th class="px-6 py-4">许可证名称</th>
              <th class="px-6 py-4">许可证类型</th>
              <th class="px-6 py-4">是否批准</th>
              <th class="px-6 py-4 text-right">详情</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-border">
            <tr
              v-for="(lic, i) in filteredLicenses"
              :key="lic.name"
              class="hover:bg-surface-2 transition-colors group"
            >
              <td class="px-4 py-5">
                <span class="text-sm font-bold text-fg-3 ds-num">{{ i + 1 }}</span>
              </td>
              <td class="px-6 py-5">
                <span class="text-sm font-semibold text-fg group-hover:text-primary-fg transition-colors">{{ lic.name }}</span>
              </td>
              <td class="px-6 py-5">
                <span class="ds-badge font-mono">{{ lic.type }}</span>
              </td>
              <td class="px-6 py-5">
                <span class="ds-badge" :class="lic.approved ? 'ds-badge-success' : 'ds-badge-danger'">
                  {{ lic.approved ? '已批准' : '未批准' }}
                </span>
              </td>
              <td class="px-6 py-5 text-right">
                <button class="ds-link text-xs whitespace-nowrap" @click="openDetail(lic)">
                  查看 {{ lic.name }}
                </button>
              </td>
            </tr>
            <tr v-if="!filteredLicenses.length">
              <td colspan="5" class="px-6 py-16 text-center">
                <span class="material-icons-round text-4xl text-fg-3">search_off</span>
                <p class="text-sm text-fg-3 mt-3">当前筛选条件下没有许可证条目</p>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 许可证详情抽屉（共享组件，仓库安全页的许可证 Tab 复用同一个） -->
    <LicenseDetailDrawer
      :show="showDrawer"
      :license="selected"
      @close="showDrawer = false"
    />
  </div>
</template>

<script>
import ViewSelector from './ViewSelector.vue'
import LicenseDetailDrawer from './LicenseDetailDrawer.vue'
import AlertBanner from './AlertBanner.vue'

export default {
  name: 'LicenseCompliance',
  components: {
    ViewSelector,
    AlertBanner,
    LicenseDetailDrawer
  },
  props: {
    selectedView: {
      type: Object,
      default: () => ({ id: 'enterprise', label: '全企业视图 (Enterprise)', orgId: 'enterprise' })
    }
  },
  emits: ['view-change', 'export'],
  data() {
    return {
      showAlert: true,
      searchQuery: '',
      approvalFilter: 'all',
      showDrawer: false,
      selected: {},
      internalSelectedView: this.selectedView || { id: 'enterprise', label: '全企业视图 (Enterprise)', orgId: 'enterprise' },
      // 字段对齐 tosslib 许可证指标输出：
      // 名称 / 类型（spdx 短标识）/ 是否批准 / 版本 / 集成风险 / 三类条款属性 / 描述
      licenses: [
        {
          name: 'Apache License 2.0',
          type: 'apache',
          approved: true,
          version: '3.28.0',
          riskLevel: '低',
          attributes: {
            permitted: ['商业使用', '修改', '分发', '专利使用', '私有使用'],
            limited: ['商标使用', '责任承担', '质保担保'],
            required: ['保留版权声明', '记录修改内容']
          },
          description: '一个宽松许可证，其主要条件要求保留版权和许可证声明。贡献者明确授予专利权。许可的作品、修改版和更大的作品可以在不同条款下分发，并且无需提供源代码。'
        }
      ]
    }
  },
  computed: {
    filteredLicenses() {
      let list = this.licenses
      if (this.approvalFilter === 'approved') {
        list = list.filter(l => l.approved)
      } else if (this.approvalFilter === 'unapproved') {
        list = list.filter(l => !l.approved)
      }
      const q = this.searchQuery.trim().toLowerCase()
      if (q) {
        list = list.filter(l =>
          l.name.toLowerCase().includes(q) || l.type.toLowerCase().includes(q)
        )
      }
      return list
    },
    approvalFilters() {
      return [
        { id: 'all', label: '全部', count: this.licenses.length },
        { id: 'approved', label: '已批准', count: this.licenses.filter(l => l.approved).length },
        { id: 'unapproved', label: '未批准', count: this.unapprovedCount }
      ]
    },
    approvedCount() {
      return this.licenses.filter(l => l.approved).length
    },
    unapprovedCount() {
      return this.licenses.filter(l => !l.approved).length
    },
    // 许可证类型：去重后的种类数
    typeCount() {
      return new Set(this.licenses.map(l => l.type)).size
    },
    // 集成风险：取所有许可证中最高的一档
    integratedRisk() {
      const order = { 低: 0, 中: 1, 高: 2 }
      let max = '低'
      this.licenses.forEach(l => {
        if ((order[l.riskLevel] ?? 0) > (order[max] ?? 0)) max = l.riskLevel
      })
      return max
    },
    integratedRiskBadge() {
      return { 高: 'ds-badge-danger', 中: 'ds-badge-warning', 低: 'ds-badge-success' }[this.integratedRisk] || ''
    },
    statCards() {
      return [
        {
          label: '许可证总数',
          value: String(this.licenses.length),
          unit: 'Licenses',
          description: '本次扫描识别到的许可证条目',
          icon: 'gavel',
          iconBg: 'bg-info-soft',
          iconColor: 'text-info'
        },
        {
          label: '已批准',
          value: String(this.approvedCount),
          unit: 'Approved',
          description: '企业已批准的许可证',
          icon: 'check_circle',
          iconBg: 'bg-success-soft',
          iconColor: 'text-success'
        },
        {
          label: '未批准',
          value: String(this.unapprovedCount),
          unit: 'Pending',
          description: '需法务确认后方可使用',
          icon: 'error_outline',
          iconBg: this.unapprovedCount ? 'bg-danger-soft' : 'bg-surface-2',
          iconColor: this.unapprovedCount ? 'text-danger' : 'text-fg-3'
        },
        {
          label: '许可证类型',
          value: String(this.typeCount),
          unit: 'Types',
          description: '去重后的许可证种类数',
          icon: 'category',
          iconBg: 'bg-primary-soft',
          iconColor: 'text-primary-fg'
        },
        {
          label: '集成风险',
          value: this.integratedRisk,
          unit: '',
          description: '取全部许可证中最高的一档',
          icon: 'shield',
          iconBg: this.integratedRisk === '低' ? 'bg-success-soft' : 'bg-warning-soft',
          iconColor: this.integratedRisk === '低' ? 'text-success' : 'text-warning'
        }
      ]
    },
    // 汇总全部许可证的三类条款
    attrTotals() {
      const acc = { permitted: [], limited: [], required: [] }
      this.licenses.forEach(l => {
        const a = l.attributes || {}
        acc.permitted.push(...(a.permitted || []))
        acc.limited.push(...(a.limited || []))
        acc.required.push(...(a.required || []))
      })
      return acc
    },
    attrTotal() {
      const t = this.attrTotals
      return t.permitted.length + t.limited.length + t.required.length
    },
    attrGroups() {
      const t = this.attrTotals
      const total = this.attrTotal || 1
      const defs = [
        { key: 'permitted', label: '允许', items: t.permitted, barColor: 'bg-success', textColor: 'text-success' },
        { key: 'limited', label: '受限', items: t.limited, barColor: 'bg-warning', textColor: 'text-warning' },
        { key: 'required', label: '必要', items: t.required, barColor: 'bg-primary', textColor: 'text-primary-fg' }
      ]
      return defs.map(d => ({
        ...d,
        count: d.items.length,
        percent: Math.round(d.items.length / total * 100)
      }))
    }
  },
  watch: {
    selectedView: {
      handler(newVal) {
        if (newVal) this.internalSelectedView = newVal
      },
      deep: true
    }
  },
  methods: {
    handleViewChange(view) {
      this.internalSelectedView = view
      this.$emit('view-change', view)
    },
    openDetail(lic) {
      this.selected = lic
      this.showDrawer = true
    },
    exportDetail() {
      this.$emit('export', this.filteredLicenses)
    }
  }
}
</script>

