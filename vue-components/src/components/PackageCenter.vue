<template>
  <div class="flex flex-1 overflow-hidden bg-background-light dark:bg-background-dark">
    <aside class="w-64 flex-shrink-0 bg-surface-light dark:bg-surface-dark border-r border-border-light dark:border-border-dark hidden lg:block overflow-y-auto">
      <div class="py-8 px-4 space-y-8">
        <div>
          <h3 class="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4 px-3">制品中心</h3>
          <nav class="space-y-1.5">
            <a v-for="item in packageTypes" :key="item.id" href="#" @click.prevent="activeType = item.id" :class="[activeType === item.id ? 'ds-nav-selected active' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800', 'flex items-center justify-between px-4 py-3 text-sm font-bold rounded-xl transition-all no-underline']">
              <span class="flex items-center"><span class="material-icons-round mr-3 text-lg">{{ item.icon }}</span>{{ item.name }}</span>
              <span class="text-[10px] px-2 py-0.5 rounded-full" :class="activeType === item.id ? 'ds-nav-count' : 'bg-slate-100 dark:bg-slate-700'">{{ item.count }}</span>
            </a>
          </nav>
        </div>
        <div>
          <h3 class="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4 px-3">治理策略</h3>
          <nav class="space-y-1.5">
            <a v-for="item in governanceItems" :key="item.id" href="#" @click.prevent="activeType = item.id" :class="[activeType === item.id ? 'ds-nav-selected active' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800', 'flex items-center px-4 py-3 text-sm font-bold rounded-xl transition-all no-underline']">
              <span class="material-icons-round mr-3 text-lg">{{ item.icon }}</span>{{ item.name }}
            </a>
          </nav>
        </div>
      </div>
    </aside>

    <main class="flex-1 overflow-y-auto custom-scrollbar">
      <div class="max-w-[1920px] mx-auto p-8 space-y-8">
        <select v-model="activeType" class="lg:hidden w-full rounded-xl border border-slate-200 bg-white dark:bg-slate-800 dark:border-slate-700 px-4 py-3 text-sm font-bold"><option v-for="item in mobileItems" :key="item.id" :value="item.id">{{ item.name }}</option></select>
        <div v-if="notice" class="rounded-xl bg-blue-50 dark:bg-blue-900/20 px-4 py-3 text-sm font-bold text-blue-700 dark:text-blue-300">{{ notice }}</div>
        <div class="flex flex-col xl:flex-row xl:items-end justify-between gap-5">
          <div>
            <div class="flex items-center gap-2 text-xs font-black text-primary uppercase tracking-[0.2em] mb-3"><span class="material-icons-round text-base">inventory_2</span>Enterprise Package Registry</div>
            <h1 class="text-3xl font-black text-slate-900 dark:text-white tracking-tight" style="margin-bottom: 8px;">制品中心</h1>
            <p class="text-slate-500 font-medium">统一管理企业 npm、Maven 与 Docker 制品，并追踪来源、风险、使用范围和保留策略。</p>
          </div>
          <div class="flex flex-wrap gap-3">
            <div class="relative"><span class="material-icons-round absolute left-3 top-2.5 text-slate-400 text-lg">search</span><input v-model="query" class="w-72 pl-10 pr-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm" placeholder="搜索制品、版本或责任团队" /></div>
            <button class="ds-btn-primary px-5 py-2.5 rounded-xl text-xs font-black flex items-center gap-2" @click="notice = '发布制品流程已打开：请选择制品类型并上传构建产物。'"><span class="material-icons-round text-base">upload</span>发布制品</button>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-4 gap-5">
          <div v-for="stat in stats" :key="stat.label" class="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-6 shadow-sm">
            <div class="flex items-center justify-between"><span class="text-xs font-bold text-slate-500">{{ stat.label }}</span><span class="material-icons-round text-slate-300">{{ stat.icon }}</span></div>
            <div class="text-3xl font-black text-slate-900 dark:text-white mt-4">{{ stat.value }}</div>
            <div class="text-[11px] font-bold mt-2" :class="stat.tone">{{ stat.note }}</div>
          </div>
        </div>

        <section v-if="['npm', 'maven', 'docker', 'all'].includes(activeType)" class="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-sm overflow-hidden">
          <div class="px-6 py-5 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
            <div><h2 class="text-lg font-black text-slate-900 dark:text-white" style="margin-bottom: 2px;">{{ activeTitle }}</h2><p class="text-xs text-slate-500" style="margin-bottom: 0;">默认按最近更新排序，可下钻到版本、SBOM 与依赖方。</p></div>
            <button class="ds-btn ds-btn-ghost" :aria-expanded="showFilters" @click="showFilters = !showFilters"><span class="material-icons-round text-sm">tune</span>筛选</button>
          </div>
          <div v-if="showFilters" class="p-4 flex flex-wrap items-center gap-4 border-b border-border bg-surface">
            <label class="text-sm text-fg-2">责任团队 <select v-model="ownerFilter" class="ds-input"><option value="">全部团队</option><option v-for="owner in owners" :key="owner">{{ owner }}</option></select></label>
            <label class="text-sm text-fg-2">风险 <select v-model="riskFilter" class="ds-input"><option value="">全部风险</option><option>安全</option><option>待处理</option></select></label>
            <button class="ds-btn ds-btn-ghost" @click="ownerFilter = ''; riskFilter = ''; query = ''">重置</button>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-sm text-left">
              <thead class="bg-slate-50 dark:bg-slate-900/40 text-[10px] uppercase tracking-widest text-slate-400"><tr><th class="px-6 py-4">制品</th><th class="px-6 py-4">类型</th><th class="px-6 py-4">最新版本</th><th class="px-6 py-4">责任团队</th><th class="px-6 py-4">依赖仓库</th><th class="px-6 py-4">安全状态</th><th class="px-6 py-4">更新时间</th></tr></thead>
              <tbody class="divide-y divide-slate-100 dark:divide-slate-700">
                <tr v-for="pkg in filteredPackages" :key="pkg.name" class="hover:bg-slate-50 dark:hover:bg-slate-700/40">
                  <td class="px-6 py-5">
                    <button class="font-semibold text-primary text-left" @click="openDetail(pkg)">{{ pkg.name }}</button>
                    <div class="text-xs text-slate-400 mt-1">{{ pkg.scope }}</div>
                  </td>
                  <td class="px-6 py-5"><span class="px-2.5 py-1 rounded-lg text-[10px] font-black" :class="typeClass(pkg.type)">{{ pkg.type }}</span></td>
                  <td class="px-6 py-5 font-mono font-bold">{{ pkg.version }}</td>
                  <td class="px-6 py-5">{{ pkg.owner }}</td>
                  <td class="px-6 py-5 font-black">{{ pkg.repos }}</td>
                  <td class="px-6 py-5">
                    <div class="flex flex-col gap-1.5 items-start">
                      <span class="ds-badge" :class="pkg.securityBadgeClass">
                        <span class="material-icons-round" style="font-size:13px;">{{ pkg.securityIcon }}</span>
                        {{ pkg.securityStatus }}
                      </span>
                      <span v-if="pkg.securityNote" class="text-[11px] font-medium" :class="pkg.securityNoteClass">
                        {{ pkg.securityNote }}
                      </span>
                    </div>
                  </td>
                  <td class="px-6 py-5 text-slate-500">{{ pkg.updated }}</td>
                </tr>
                <tr v-if="!filteredPackages.length"><td colspan="7" class="p-12 text-center text-fg-2">没有符合条件的制品，请调整搜索或筛选条件。</td></tr>
              </tbody>
            </table>
          </div>
        </section>

        <section v-else class="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <div v-for="policy in visiblePolicies" :key="policy.title" class="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-7 shadow-sm">
            <div class="flex items-start justify-between"><div class="w-11 h-11 rounded-xl bg-indigo-50 dark:bg-indigo-900/30 text-primary flex items-center justify-center"><span class="material-icons-round">{{ policy.icon }}</span></div><span class="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-600 text-[10px] font-black">已启用</span></div>
            <h3 class="text-lg font-black mt-5">{{ policy.title }}</h3><p class="text-sm text-slate-500">{{ policy.description }}</p><div class="mt-5 pt-5 border-t border-slate-100 dark:border-slate-700 text-xs font-bold text-slate-500">{{ policy.coverage }}</div>
          </div>
        </section>
      </div>
    </main>
    <dialog ref="detailDialog" aria-labelledby="package-detail-title" class="ds-card text-fg p-6 w-[calc(100%_-_2rem)] max-w-2xl max-h-[85vh] overflow-y-auto">
      <template v-if="selectedPackage">
        <div class="flex items-start justify-between gap-4"><h2 id="package-detail-title" class="ds-section-title break-all">{{ selectedPackage.name }}</h2><button autofocus class="ds-btn ds-btn-ghost" aria-label="关闭制品详情" @click="$refs.detailDialog.close()">关闭</button></div>
        <p class="text-fg-2 mt-2">当前版本与发布信息</p>
        <dl class="grid grid-cols-2 gap-6 my-6 text-sm"><div v-for="field in detailFields" :key="field.label"><dt class="text-fg-3 mb-1">{{ field.label }}</dt><dd class="text-fg break-words">{{ field.value }}</dd></div></dl>

        <!-- 安全结论 -->
        <section class="mb-6">
          <h3 class="ds-stat-label mb-3">安全结论</h3>
          <div class="ds-card p-4">
            <div class="flex items-center gap-3 mb-4">
              <span class="ds-badge" :class="selectedPackage.securityBadgeClass">
                <span class="material-icons-round" style="font-size:13px;">{{ selectedPackage.securityIcon }}</span>
                {{ selectedPackage.securityStatus }}
              </span>
              <span v-if="selectedPackage.securityNote" class="text-xs font-medium" :class="selectedPackage.securityNoteClass">
                {{ selectedPackage.securityNote }}
              </span>
            </div>
            <dl class="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
              <div>
                <dt class="text-fg-3 text-xs mb-0.5">组件数</dt>
                <dd class="text-fg font-semibold ds-num">{{ selectedPackage.security.components }}</dd>
              </div>
              <div>
                <dt class="text-fg-3 text-xs mb-0.5">已知漏洞</dt>
                <dd class="text-fg font-semibold ds-num">{{ selectedPackage.security.vulns }}</dd>
              </div>
              <div>
                <dt class="text-fg-3 text-xs mb-0.5">恶意代码</dt>
                <dd class="font-semibold ds-num" :class="selectedPackage.security.malicious ? 'text-danger' : 'text-fg'">
                  {{ selectedPackage.security.malicious }}
                </dd>
              </div>
              <div>
                <dt class="text-fg-3 text-xs mb-0.5">许可证风险</dt>
                <dd class="text-fg font-semibold ds-num">{{ selectedPackage.security.licenseRisk }}</dd>
              </div>
            </dl>
            <p class="text-xs text-fg-3 mt-4 pt-3 border-t border-border ds-num">
              最近扫描 {{ selectedPackage.security.lastScan }}
            </p>
          </div>
        </section>

        <div class="ds-alert-danger" v-if="selectedPackage.securityStatus === '检出恶意代码'">
          <span class="material-icons-round mt-0.5" style="font-size:20px;">gpp_bad</span>
          <div class="flex-1">
            <span class="ds-alert-title">该制品已被阻断</span>
            <span class="ds-alert-body">检出恶意代码特征，已标记为不可发布、不可被依赖。请联系责任团队复核构建链路。</span>
          </div>
        </div>
        <div class="ds-alert-warning" v-else-if="selectedPackage.securityStatus !== '已扫描 · 安全'">
          <span class="material-icons-round mt-0.5" style="font-size:20px;">warning</span>
          <div class="flex-1">
            <span class="ds-alert-title">该制品存在待处理风险</span>
            <span class="ds-alert-body">请联系责任团队完成审查后再使用。</span>
          </div>
        </div>
        <p class="text-sm text-fg-3 mt-4">当前为示例制品数据，版本历史、SBOM 明细与依赖仓库清单尚未接入。</p>
      </template>
    </dialog>
  </div>
</template>

<script>
export default {
  name: 'PackageCenter',
  data() {
    return {
      activeType: 'all', query: '', notice: '', showFilters: false, ownerFilter: '', riskFilter: '', selectedPackage: null,
      packageTypes: [{ id: 'all', name: '全部制品', icon: 'inventory_2', count: 426 }, { id: 'npm', name: 'npm Packages', icon: 'javascript', count: 186 }, { id: 'maven', name: 'Maven Packages', icon: 'coffee', count: 142 }, { id: 'docker', name: 'Docker Images', icon: 'layers', count: 98 }],
      governanceItems: [{ id: 'sources', name: '来源与白名单', icon: 'check_circle' }, { id: 'retention', name: '保留与清理策略', icon: 'auto_delete' }],
      stats: [{ label: '制品总数', value: '426', note: '本月新增 38', icon: 'inventory_2', tone: 'text-emerald-600' }, { label: '占用存储', value: '1.86 TB', note: '预算使用 72%', icon: 'storage', tone: 'text-amber-600' }, { label: '高危漏洞', value: '7', note: '4 个制品待升级', icon: 'security', tone: 'text-red-500' }, { label: '受信发布者', value: '24', note: '覆盖 91% 下载', icon: 'verified_user', tone: 'text-emerald-600' }],
      packages: [
        {
          name: '@atomgit/design-system', scope: 'frontend-platform', type: 'npm', version: '4.8.2',
          owner: '前端平台组', repos: 46, risk: '安全', updated: '2 小时前',
          securityStatus: '已扫描 · 安全', securityIcon: 'verified_user', securityBadgeClass: 'ds-badge-success',
          securityNote: '', securityNoteClass: '',
          security: { components: 42, vulns: 0, malicious: 0, licenseRisk: 0, lastScan: '2026-09-20 09:52' }
        },
        {
          name: 'com.atomgit:auth-sdk', scope: 'identity-services', type: 'Maven', version: '2.12.0',
          owner: '账号平台组', repos: 31, risk: '待处理', updated: '昨天',
          securityStatus: '存在高危漏洞', securityIcon: 'bug_report', securityBadgeClass: 'ds-badge-warning',
          securityNote: '3 项待升级', securityNoteClass: 'text-warning',
          security: { components: 58, vulns: 3, malicious: 0, licenseRisk: 1, lastScan: '2026-09-19 22:10' }
        },
        {
          name: 'registry.atomgit.com/base/java', scope: 'platform-images', type: 'Docker', version: '21.0.4',
          owner: 'DevOps 平台组', repos: 78, risk: '安全', updated: '3 天前',
          securityStatus: '已扫描 · 安全', securityIcon: 'verified_user', securityBadgeClass: 'ds-badge-success',
          securityNote: '', securityNoteClass: '',
          security: { components: 124, vulns: 0, malicious: 0, licenseRisk: 0, lastScan: '2026-09-17 14:30' }
        },
        {
          name: '@atomgit/ai-client', scope: 'ai-foundation', type: 'npm', version: '1.6.1',
          owner: 'AI 平台组', repos: 19, risk: '安全', updated: '5 天前',
          securityStatus: '检出恶意代码', securityIcon: 'gpp_bad', securityBadgeClass: 'ds-badge-danger',
          securityNote: '已阻断，不可被依赖', securityNoteClass: 'text-danger',
          security: { components: 36, vulns: 1, malicious: 1, licenseRisk: 0, lastScan: '2026-09-15 11:02' }
        },
        {
          name: 'internal-fork-utils', scope: 'core-platform', type: 'npm', version: '1.0.4',
          owner: '核心平台组', repos: 8, risk: '待处理', updated: '1 周前',
          securityStatus: '许可证风险', securityIcon: 'gavel', securityBadgeClass: 'ds-badge-warning',
          securityNote: '许可证归属未知', securityNoteClass: 'text-warning',
          security: { components: 12, vulns: 0, malicious: 0, licenseRisk: 1, lastScan: '2026-09-13 16:45' }
        },
        {
          name: 'com.atomgit:legacy-parser', scope: 'legacy-systems', type: 'Maven', version: '0.9.1',
          owner: '遗留系统组', repos: 4, risk: '待处理', updated: '2 周前',
          securityStatus: '未扫描', securityIcon: 'help_outline', securityBadgeClass: '',
          securityNote: '待纳入扫描范围', securityNoteClass: 'text-fg-3',
          security: { components: 0, vulns: 0, malicious: 0, licenseRisk: 0, lastScan: '—' }
        }
      ],
      policies: [{ title: '可信发布者策略', icon: 'check_circle', description: '仅允许已验证的企业成员与 CI 机器身份发布制品。', coverage: '覆盖全部 24 个组织' }, { title: '引入来源白名单', icon: 'fact_check', description: '外部制品必须来自受信源，高风险组件进入人工审批。', coverage: '近 30 天阻断 12 次非受信引入' }, { title: '版本保留策略', icon: 'auto_delete', description: '按制品类型保留稳定版本，已引用和处于调查期的版本不自动清理。', coverage: '预计每月释放 184 GB' }, { title: '漏洞与许可证门禁', icon: 'policy', description: '发布后生成 SBOM，对高危漏洞和不兼容许可证执行阻断。', coverage: '7 个高危问题已分派责任人' }]
    }
  },
  computed: {
    owners() { return [...new Set(this.packages.map(pkg => pkg.owner))] },
    visiblePolicies() { return this.activeType === 'retention' ? this.policies.filter(policy => policy.icon === 'auto_delete') : this.policies.filter(policy => policy.icon !== 'auto_delete') },
    detailFields() { const pkg = this.selectedPackage; return pkg ? [{ label: '类型', value: pkg.type }, { label: '最新版本', value: pkg.version }, { label: '责任团队', value: pkg.owner }, { label: '所属空间', value: pkg.scope }, { label: '依赖仓库数', value: pkg.repos }, { label: '风险状态', value: pkg.risk }, { label: '最近更新', value: pkg.updated }] : [] },
    mobileItems() { return [...this.packageTypes, ...this.governanceItems] },
    activeTitle() { return this.packageTypes.find(item => item.id === this.activeType)?.name || '全部制品' },
    filteredPackages() { return this.packages.filter(pkg => (this.activeType === 'all' || pkg.type.toLowerCase() === this.activeType) && (!this.ownerFilter || pkg.owner === this.ownerFilter) && (!this.riskFilter || pkg.risk === this.riskFilter) && `${pkg.name}${pkg.owner}${pkg.version}`.toLowerCase().includes(this.query.trim().toLowerCase())) }
  },
  methods: {
    openDetail(pkg) { this.selectedPackage = pkg; this.$nextTick(() => this.$refs.detailDialog.showModal()) },
    typeClass(type) { return { npm: 'bg-red-50 text-red-600', Maven: 'bg-orange-50 text-orange-600', Docker: 'bg-blue-50 text-blue-600' }[type] }
  }
}
</script>

<style scoped>
dialog::backdrop { background: rgb(0 0 0 / 40%); }
</style>
