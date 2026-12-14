<template>
  <div class="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
    <!-- View Selector & Title Header -->
    <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-6 mb-8">
      <div class="space-y-4">
        <div class="flex items-center gap-4">
          <ViewSelector :selected-view="internalSelectedView" @change="handleViewChange" />
          <div class="w-px h-8 bg-slate-200 dark:bg-slate-800"></div>
          <div>
            <h1 class="text-2xl font-black text-slate-900 dark:text-white tracking-tight" style="margin-bottom: 0px;">漏洞管理 (CVE)</h1>
          </div>
        </div>
      </div>
      <div class="flex items-center gap-3">
        <div class="relative group">
          <span class="material-icons-round absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">search</span>
          <input 
            type="text" 
            v-model="searchQuery"
            placeholder="搜索漏洞编号或 CWE..."
            class="pl-10 pr-4 py-2.5 bg-white dark:bg-surface-dark border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:ring-primary focus:border-primary transition-all w-64 shadow-sm"
          />
        </div>
        <button class="flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-surface-dark border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-black uppercase tracking-widest hover:border-primary/50 transition-all shadow-sm group">
          <span class="material-icons-round text-slate-400 group-hover:text-primary transition-colors">filter_list</span>
          筛选
        </button>
      </div>
    </div>

    <!-- Alert Banners -->
    <div class="space-y-3">
      <div class="bg-red-50/50 dark:bg-red-900/10 border border-red-100 dark:border-red-900/20 rounded-xl p-4 flex items-start group relative overflow-hidden">
        <div class="absolute -right-4 -top-4 w-24 h-24 bg-red-500/5 blur-2xl rounded-full"></div>
        <span class="material-icons-round text-red-500 text-lg mt-0.5 mr-3">report_problem</span>
        <div class="flex-1 text-sm text-red-800 dark:text-red-200 relative z-10">
          <span class="font-black mr-1 uppercase tracking-tighter">关键警报:</span> 
          检测到 <span class="font-black underline underline-offset-4 decoration-red-500/30">{{ topRiskCve.id }}</span>（{{ topRiskCve.cvssVersion }} 评分 {{ topRiskCve.score }}）影响了 {{ topRiskCve.projectCount }} 个项目，请优先处理。
        </div>
        <button class="text-red-400 hover:text-red-600 transition-colors relative z-10"><span class="material-icons-round">close</span></button>
      </div>
    </div>

    <!-- 漏洞级别分布（按现有 CVE 数据统计） -->
    <div class="bg-white dark:bg-surface-dark border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm p-6">
      <div class="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h3 class="text-xs font-black text-slate-400 uppercase tracking-[0.2em]">漏洞级别分布</h3>
          <p class="text-xs text-slate-400 mt-1">按 CVSS 评分归入四个级别，共 {{ cveData.length }} 条</p>
        </div>
        <span class="text-[10px] font-black text-slate-300 uppercase tracking-widest">Total: {{ cveData.length }}</span>
      </div>

      <!-- 堆叠占比条 -->
      <div class="flex h-3 rounded-full overflow-hidden mb-5 bg-slate-100 dark:bg-slate-800">
        <div
          v-for="s in severityDistribution"
          :key="s.code"
          :class="s.barColor"
          :style="{ width: s.percent + '%' }"
          :title="s.label + '：' + s.count + ' 条 · ' + s.percent + '%'"
        ></div>
      </div>

      <!-- 四个级别 -->
      <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div
          v-for="s in severityDistribution"
          :key="s.code"
          class="p-4 rounded-xl border border-slate-100 dark:border-slate-800"
        >
          <div class="flex items-center justify-between mb-2">
            <span class="flex items-center gap-2 text-xs font-black text-slate-500 dark:text-slate-400">
              <span class="w-2.5 h-2.5 rounded-full" :class="s.barColor"></span>
              {{ s.label }}
            </span>
            <span class="text-base font-black ds-num" :class="s.textColor">{{ s.count }}</span>
          </div>
          <div class="flex items-baseline gap-2">
            <span class="text-[10px] font-bold text-slate-400 ds-num">{{ s.percent }}%</span>
            <span class="text-[10px] text-slate-300">占全部漏洞</span>
          </div>
        </div>
      </div>
    </div>

    <!-- CVE List Table -->
    <div class="bg-white dark:bg-surface-dark border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm overflow-hidden group">
      <div class="px-8 py-5 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/30 dark:bg-slate-900/50">
        <h3 class="text-xs font-black text-slate-400 uppercase tracking-[0.2em]">漏洞列表</h3>
        <div class="flex items-center gap-2">
          <span class="text-[10px] bg-emerald-500/10 text-emerald-500 px-2 py-0.5 rounded-lg font-black tracking-widest uppercase">Live Scan</span>
          <span class="text-[10px] text-slate-300 font-bold ml-2">Total: {{ cveData.length }} Results</span>
        </div>
      </div>
      <div class="overflow-x-auto custom-scrollbar">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] border-b border-slate-50 dark:border-slate-800">
              <th class="px-8 py-5">漏洞编号</th>
              <th class="px-8 py-5">风险评分</th>
              <th class="px-8 py-5">漏洞级别</th>
              <th class="px-8 py-5">发布日期</th>
              <th class="px-8 py-5">受影响项目</th>
              <th class="px-8 py-5 text-right">操作</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-50 dark:divide-slate-800">
            <tr v-for="cve in filteredCves" :key="cve.id" class="hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors group/row cursor-pointer" @click="openDetail(cve)">
              <td class="px-8 py-6">
                <span class="text-sm font-black text-slate-900 dark:text-white group-hover/row:text-primary transition-colors font-mono tracking-tight">{{ cve.id }}</span>
              </td>
              <td class="px-8 py-6">
                <span class="text-sm font-black text-slate-900 dark:text-white ds-num">{{ cve.score }}</span>
                <span class="text-[10px] font-bold text-slate-400 ml-1.5">{{ cve.cvssVersion }}</span>
              </td>
              <td class="px-8 py-6">
                <span :class="['inline-flex items-center px-3 py-1 rounded-lg text-[10px] font-black border', sevMeta(cve.severity).badge]">
                  {{ sevMeta(cve.severity).label }}
                </span>
              </td>
              <td class="px-8 py-6">
                <span class="text-xs font-bold text-slate-500 dark:text-slate-400 font-mono">{{ cve.publishedAt }}</span>
              </td>
              <td class="px-8 py-6">
                <button class="flex items-center gap-2 group/link" @click.stop="openProjectsModal(cve)">
                  <span class="text-xs font-black text-slate-700 dark:text-slate-300 ds-num">{{ (cve.projects || []).length }}</span>
                  <span class="text-[10px] font-bold text-slate-400">个项目</span>
                  <span class="material-icons-round text-xs text-slate-400 group-hover/link:text-primary transition-colors">launch</span>
                </button>
              </td>
              <td class="px-8 py-6 text-right">
                <button class="text-[10px] font-black text-primary hover:text-primary-fg transition-colors uppercase tracking-widest" @click.stop="openDetail(cve)">
                  详情
                </button>
              </td>
            </tr>
            <tr v-if="!filteredCves.length">
              <td colspan="6" class="px-8 py-16 text-center">
                <span class="material-icons-round text-4xl text-slate-300 dark:text-slate-600">search_off</span>
                <p class="text-xs font-black text-slate-400 uppercase tracking-widest mt-3">未找到匹配的漏洞</p>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- CVE Detail Drawer (Unified Style) -->
    <CveDetailDrawer 
      :show="showDetail" 
      :cveData="selectedCve || {}" 
      @close="showDetail = false"
    />

    <!-- Projects Full List Modal (Same as SBOM) -->
    <transition
      enter-active-class="transition ease-out duration-300"
      enter-from-class="opacity-0 scale-95"
      enter-to-class="opacity-100 scale-100"
      leave-active-class="transition ease-in duration-200"
      leave-from-class="opacity-100 scale-100"
      leave-to-class="opacity-0 scale-95"
    >
      <div v-if="showProjectsModal" class="fixed inset-0 z-[200] flex items-center justify-center p-4">
        <div class="fixed inset-0 bg-slate-900/60 backdrop-blur-md" @click="showProjectsModal = false"></div>
        <div class="relative w-full max-w-md bg-white dark:bg-surface-dark rounded-3xl shadow-high-end border border-slate-200 dark:border-slate-800 overflow-hidden transform-gpu flex flex-col max-h-[70vh]">
          <!-- Modal Header -->
          <div class="p-8 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between shrink-0 bg-slate-50/30 dark:bg-slate-900/30">
            <div>
              <h3 class="text-xl font-black text-slate-900 dark:text-white tracking-tight">全部关联项目清单</h3>
              <p class="text-[9px] font-black text-slate-400 uppercase tracking-widest mt-0.5">Full Impact Assessment for {{ selectedCve.id }}</p>
            </div>
            <button @click="showProjectsModal = false" class="w-10 h-10 flex items-center justify-center rounded-2xl bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 text-slate-400 hover:text-primary transition-all shadow-sm">
              <span class="material-icons-round text-lg">close</span>
            </button>
          </div>
          
          <!-- Modal Body -->
          <div class="p-6 overflow-y-auto custom-scrollbar space-y-3">
             <div v-for="p in (selectedCve.projects || impactProjects)" :key="p.name" class="p-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-2xl border border-transparent hover:border-slate-100 dark:hover:border-slate-700 flex items-center gap-4 group transition-all cursor-pointer">
              <div class="w-12 h-12 rounded-xl bg-white dark:bg-slate-800 shadow-sm border border-slate-100 dark:border-slate-700 flex items-center justify-center text-slate-400 group-hover:text-primary group-hover:border-primary/20 transition-all">
                <span class="material-icons-round text-xl">folder</span>
              </div>
              <div class="flex-1 overflow-hidden">
                <p class="text-[9px] font-black text-slate-400 uppercase tracking-widest opacity-70 truncate">{{ p.org || 'GitCode Solution' }}</p>
                <p class="text-sm font-black text-slate-900 dark:text-white tracking-tight truncate">{{ p.name.split('/').pop().trim() }}</p>
              </div>
              <span class="material-icons-round text-slate-300 text-sm opacity-0 group-hover:opacity-100 transition-opacity">open_in_new</span>
            </div>
          </div>
          
          <!-- Modal Footer -->
          <div class="p-6 bg-slate-50 dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 shrink-0 flex gap-4">
            <button class="flex-1 py-4 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] hover:bg-white dark:hover:bg-slate-800 transition-all flex items-center justify-center gap-2 shadow-sm">
              <span class="material-icons-round text-sm">download</span>
              导出 CSV 清单
            </button>
            <button @click="showProjectsModal = false" class="ds-btn-ghost flex-1 py-4 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] shadow-lg active:scale-95 transition-all">确认关闭</button>
          </div>
        </div>
      </div>
    </transition>
  </div>
</template>

<script>
import ViewSelector from './ViewSelector.vue'
import CveDetailDrawer from './CveDetailDrawer.vue'
import { severityMeta } from '../constants/security.js'

export default {
  name: 'CveManagement',
  components: {
    ViewSelector,
    CveDetailDrawer
  },
  props: {
    selectedView: {
      type: Object,
      default: () => ({ id: 'enterprise', label: '全企业视图 (Enterprise)', orgId: 'enterprise' })
    }
  },
  data() {
    return {
      showDetail: false,
      showProjectsModal: false,
      selectedCve: null,
      searchQuery: '',
      internalSelectedView: this.selectedView || { id: 'enterprise', label: '全企业视图 (Enterprise)', orgId: 'enterprise' },
      // 字段命名与 tosslib 漏洞输出对齐：漏洞编号 / 风险评分 / 漏洞级别 / 发布日期。
      // 详情字段（漏洞名称、关联漏洞编号、简介、额外信息、补丁链接、安全问题、影响的组件）
      // 均来自引擎，缺失时留空并在界面上显示「—」，不做编造。
      cveData: [
        {
          id: 'CVE-2026-33579',
          score: 9.9,
          cvssVersion: 'CVSS 3.1',
          severity: 'critical',
          publishedAt: '2026-03-31',
          cwe: 'CWE-863',
          vulnName: 'OpenClaw < 2026.3.28 - Privilege Escalation via Missing Caller Scope Validation in Device Pair Approval',
          relatedCveIds: [],
          description: 'OpenClaw before 2026.3.28 contains a privilege escalation vulnerability in the /pair approve command path that fails to forward caller scopes into the core approval check. A caller with pairing privileges but without admin privileges can approve pending device requests asking for broader scopes including admin access by exploiting the missing scope validation in extensions/device-pair/index.ts and src/infra/device-pairing.ts.',
          extraLinks: [
            'https://github.com/openclaw/openclaw/security/advisories/GHSA-hc5h-pmr3-3497',
            'https://github.com/openclaw/openclaw/commit/e403decb6e20091b5402780a7ccd2085f98aa3cd',
            'https://www.vulncheck.com/advisories/openclaw-privilege-escalation-via-missing-caller-scope-validation-in-device-pair-approval'
          ],
          patchLink: '',
          securityAttrs: [
            { label: '攻击向量', value: '网络远程' },
            { label: '攻击复杂度', value: '低' },
            { label: '用户交互', value: '无需用户交互' },
            { label: '需要特殊权限', value: '低权限' }
          ],
          affectedComponents: [
            { name: 'OpenClaw/OpenClaw', depth: '' }
          ],
          projects: [
            { org: 'Core Platform Group', name: 'openclaw-gateway' },
            { org: 'Cloud Services Team', name: 'device-pair-service' },
            { org: 'Infrastructure & SRE', name: 'edge-agent' }
          ]
        },
        {
          id: 'CVE-2026-34425',
          score: 4.3,
          cvssVersion: 'CVSS 3.1',
          severity: 'medium',
          publishedAt: '2026-04-03',
          projects: [{ org: 'Frontend Platform', name: 'atomgit-ui' }]
        },
        {
          id: 'CVE-2026-34426',
          score: 7.3,
          cvssVersion: 'CVSS 3.1',
          severity: 'high',
          publishedAt: '2026-04-03',
          projects: [
            { org: 'Cloud Services Team', name: 'cloud-compute-engine' },
            { org: 'Core Platform Group', name: 'atomgit-core' }
          ]
        },
        {
          id: 'CVE-2026-34511',
          score: 5.9,
          cvssVersion: 'CVSS 3.1',
          severity: 'medium',
          publishedAt: '2026-04-04',
          projects: [{ org: 'Infrastructure & SRE', name: 'k8s-operator-utils' }]
        },
        {
          id: 'CVE-2026-34512',
          score: 8.1,
          cvssVersion: 'CVSS 3.1',
          severity: 'high',
          publishedAt: '2026-04-10',
          projects: [
            { org: 'Cloud Services Team', name: 'cloud-compute-engine' },
            { org: 'Infrastructure & SRE', name: 'terraform-modules' },
            { org: 'Core Platform Group', name: 'atomgit-core' }
          ]
        },
        {
          id: 'CVE-2026-35617',
          score: 5.4,
          cvssVersion: 'CVSS 3.1',
          severity: 'medium',
          publishedAt: '2026-04-10',
          projects: [{ org: 'AI & Data Intelligence', name: 'training-scripts-llm' }]
        },
        {
          id: 'CVE-2026-35623',
          score: 6.5,
          cvssVersion: 'CVSS 3.1',
          severity: 'medium',
          publishedAt: '2026-04-10',
          projects: [
            { org: 'Legacy Systems', name: 'legacy-parser' },
            { org: 'Frontend Platform', name: 'atomgit-ui' }
          ]
        },
        {
          id: 'CVE-2026-35625',
          score: 7.8,
          cvssVersion: 'CVSS 3.1',
          severity: 'high',
          publishedAt: '2026-04-10',
          projects: [
            { org: 'Core Platform Group', name: 'atomgit-core' },
            { org: 'Cloud Services Team', name: 'device-pair-service' }
          ]
        },
        {
          id: 'CVE-2026-35628',
          score: 6.5,
          cvssVersion: 'CVSS 3.1',
          severity: 'medium',
          publishedAt: '2026-04-10',
          projects: [{ org: 'Legacy Systems', name: 'old-worker-node' }]
        },
        {
          id: 'CVE-2026-35629',
          score: 7.4,
          cvssVersion: 'CVSS 3.1',
          severity: 'high',
          publishedAt: '2026-04-10',
          projects: [
            { org: 'Infrastructure & SRE', name: 'edge-agent' },
            { org: 'Core Platform Group', name: 'openclaw-gateway' }
          ]
        }
      ],
      impactProjects: [
        { name: 'GitCode-Solution / premium-core', build: 'Build #921324' },
        { name: 'GitCode-Solution / cloud-compute', build: 'Build #921320' },
        { name: 'Infrastructure / sso-manager', build: 'Build #921318' },
        { name: 'AI-Ops / data-lake-connector', build: 'Build #921315' }
      ]
    }
  },
  computed: {
    // 头部关键警报取风险评分最高的一条（评分口径来自引擎）
    topRiskCve() {
      if (!this.cveData.length) return { id: '—', score: '—', cvssVersion: '', projectCount: 0 }
      const top = this.cveData.reduce((a, b) => (b.score > a.score ? b : a))
      return {
        id: top.id,
        score: top.score,
        cvssVersion: top.cvssVersion || '',
        projectCount: (top.projects || []).length
      }
    },
    filteredCves() {
      const q = this.searchQuery.trim().toLowerCase()
      if (!q) return this.cveData
      return this.cveData.filter(c =>
        c.id.toLowerCase().includes(q) ||
        (c.vulnName || '').toLowerCase().includes(q) ||
        (c.cwe || '').toLowerCase().includes(q)
      )
    },
    // 漏洞级别分布：按 severity 统计超危 / 高危 / 中危 / 低危（口径来自引擎的 CVSS 分级）
    severityDistribution() {
      const total = this.cveData.length || 1
      const defs = [
        { code: 'critical', label: '超危', barColor: 'bg-danger', textColor: 'text-danger' },
        { code: 'high', label: '高危', barColor: 'bg-warning', textColor: 'text-warning' },
        { code: 'medium', label: '中危', barColor: 'bg-primary', textColor: 'text-primary-fg' },
        { code: 'low', label: '低危', barColor: 'bg-info', textColor: 'text-info' }
      ]
      return defs.map(d => {
        const count = this.cveData.filter(c => c.severity === d.code).length
        return {
          ...d,
          count,
          percent: Math.round(count / total * 100)
        }
      })
    }
  },
  methods: {
    // 漏洞级别元数据（超危/高危/中危/低危，复用全局严重度色板）
    sevMeta(code) {
      return severityMeta(code)
    },
    handleViewChange(view) {
      this.internalSelectedView = view
      this.$emit('view-change', view)
    },
    openDetail(cve) {
      this.selectedCve = cve
      this.showDetail = true
    },
    // 打开该 CVE 的「全部关联项目清单」Modal
    openProjectsModal(cve) {
      this.selectedCve = cve
      this.showDetail = false
      this.showProjectsModal = true
    }
  },
  watch: {
    selectedView: {
      handler(newVal) {
        if (newVal) this.internalSelectedView = newVal
      },
      deep: true
    }
  }
}
</script>

<style scoped>
.shadow-high-end {
  box-shadow: -20px 0 50px -12px rgba(0, 0, 0, 0.15);
}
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
