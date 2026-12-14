<template>
  <div class="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-500">
    <!-- Search Bar -->
    <div class="relative rounded-md shadow-sm">
      <div class="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
        <span class="material-icons-round text-slate-400 text-xl">search</span>
      </div>
      <input
        type="text"
        class="focus:ring-primary focus:border-primary block w-full pl-10 pr-4 py-3 sm:text-sm border-slate-300 dark:border-slate-700 dark:bg-surface-dark dark:text-white rounded-lg transition-all shadow-sm placeholder-slate-400"
        placeholder="搜索 Pull Requests, Issues 或用户..."
      />
    </div>

    <!-- Filter Toolbar -->
    <div class="flex flex-col xl:flex-row xl:items-center justify-between gap-4 border-b border-border-light dark:border-border-dark pb-4">
      <!-- Status Tabs -->
      <div class="flex items-center space-x-1 p-1 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-100 dark:border-slate-800/50 w-fit">
        <button
          v-for="tab in tabs"
          :key="tab.id"
          @click="activeTab = tab.id"
          :class="[
            'flex items-center space-x-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all',
            activeTab === tab.id
              ? 'ds-nav-selected shadow-sm'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-white/50 dark:hover:bg-slate-700/50'
          ]"
        >
          <span>{{ tab.label }}</span>
          <span :class="[
            'px-1.5 py-0.5 rounded-md text-xs font-semibold',
            activeTab === tab.id ? 'ds-nav-count' : 'bg-transparent text-slate-400'
          ]">{{ tab.count }}</span>
        </button>
      </div>

      <!-- Dimension Filters -->
      <div class="flex items-center flex-wrap gap-2">
        <div v-for="filter in dimensionFilters" :key="filter" class="relative group">
          <button class="flex items-center space-x-1 px-3 py-1.5 text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 transition-all">
            <span>{{ filter }}</span>
            <span class="material-icons-round text-sm opacity-50">expand_more</span>
          </button>
        </div>
        <div class="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-1 hidden sm:block"></div>
        <button class="flex items-center space-x-1.5 text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white px-3 py-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 border border-transparent hover:border-slate-200 dark:hover:border-slate-700 transition-all">
          <span class="material-icons-round text-base">sort</span>
          <span>排序</span>
        </button>
      </div>
    </div>

    <!-- Pull Request List -->
    <div class="space-y-4">
      <div
        v-for="pr in filteredPRs"
        :key="pr.id"
        class="bg-surface-light dark:bg-surface-dark border border-border-light dark:border-border-dark rounded-xl p-4 hover:shadow-soft hover:border-primary dark:hover:border-slate-600 transition-all group relative cursor-pointer"
      >
        <div class="flex items-start gap-4">
          <div class="mt-1 flex-shrink-0">
            <span
              class="material-icons-round text-xl"
              :class="statusIconColor(pr.status)"
              :title="statusTitle(pr.status)"
            >{{ statusIcon(pr.status) }}</span>
          </div>
          <div class="flex-1 min-w-0">
            <div class="flex items-center justify-between mb-1.5">
              <div class="flex items-center gap-2 pr-20">
                <h3 class="text-base font-semibold text-slate-900 dark:text-white truncate group-hover:text-primary transition-colors">
                  {{ pr.title }}
                </h3>
                <span
                  v-for="label in pr.labels"
                  :key="label.name"
                  :class="[
                    'px-2 py-0.5 rounded text-[10px] font-bold border whitespace-nowrap',
                    labelClasses(label.color)
                  ]"
                >
                  {{ label.name }}
                </span>
                <span v-if="pr.verified" class="material-icons-round text-xs text-emerald-500" title="已验证">check_circle</span>
              </div>
              <div class="flex items-center text-xs text-slate-400 dark:text-slate-500 space-x-4 flex-shrink-0">
                <span class="flex items-center gap-1"><span class="material-icons-round text-sm">chat_bubble_outline</span> {{ pr.comments }}</span>
                <span class="flex items-center gap-1"><span class="material-icons-round text-sm">schedule</span> {{ pr.updatedAt }}</span>
              </div>
            </div>
            
            <div class="flex items-center text-xs text-slate-500 dark:text-slate-400 space-x-2 flex-wrap gap-y-1">
              <span class="font-mono text-slate-400 dark:text-slate-500">{{ pr.repoPath }} #{{ pr.id }}</span>
              <span class="w-1 h-1 rounded-full bg-slate-200 dark:bg-slate-700"></span>
              <div class="flex items-center gap-1">
                <div :class="['w-4 h-4 rounded-full shadow-sm', pr.authorBg]"></div>
                <span>{{ pr.authorName }} {{ pr.createdAt }}创建</span>
              </div>
              <span class="w-1 h-1 rounded-full bg-slate-200 dark:bg-slate-700"></span>
              <span class="font-mono text-slate-400">{{ pr.sourceBranch }}</span>
              <span class="text-slate-300 dark:text-slate-600">合并到</span>
              <span class="font-mono px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-slate-600 dark:text-slate-300">{{ pr.targetBranch }}</span>
              <div class="flex items-center gap-1 ml-2">
                <span v-if="pr.additions" class="text-emerald-500 dark:text-emerald-400">+{{ pr.additions }}</span>
                <span v-if="pr.deletions" class="text-rose-500 dark:text-rose-400">-{{ pr.deletions }}</span>
              </div>
            </div>

            <div v-if="pr.description" class="mt-2">
              <p class="text-xs text-slate-400 dark:text-slate-500 truncate max-w-3xl italic">
                {{ pr.description }}
              </p>
            </div>

            <!-- 安全检查项 -->
            <div v-if="pr.security" class="mt-3">
              <button
                class="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-all"
                :class="securitySummaryClass(pr.security)"
                @click.stop="toggleSecurity(pr.id)"
              >
                <span class="material-icons-round" style="font-size:16px;">{{ securitySummaryIcon(pr.security) }}</span>
                <span>{{ securitySummaryText(pr.security) }}</span>
                <span
                  class="material-icons-round transition-transform"
                  style="font-size:16px;"
                  :class="{ 'rotate-180': expandedSecurity.includes(pr.id) }"
                >expand_more</span>
              </button>

              <!-- 展开的检查明细 -->
              <div
                v-if="expandedSecurity.includes(pr.id)"
                class="mt-3 rounded-lg border border-border bg-surface-2 overflow-hidden"
                @click.stop
              >
                <div class="px-4 py-3 border-b border-border flex items-center justify-between">
                  <span class="ds-stat-label">安全检查</span>
                  <span class="text-xs text-fg-3">仅检测本 MR 引入的变更</span>
                </div>

                <div class="divide-y divide-border">
                  <div
                    v-for="chk in pr.security.checks"
                    :key="chk.name"
                    class="px-4 py-3 flex items-start gap-3"
                  >
                    <span
                      class="material-icons-round shrink-0 mt-0.5"
                      style="font-size:18px;"
                      :class="checkIconClass(chk.status)"
                    >{{ checkIcon(chk.status) }}</span>
                    <div class="flex-1 min-w-0">
                      <div class="flex flex-wrap items-center gap-2">
                        <span class="text-xs font-semibold text-fg">{{ chk.name }}</span>
                        <span v-if="chk.badge" class="ds-badge" :class="checkBadgeClass(chk.status)">{{ chk.badge }}</span>
                      </div>
                      <p class="text-xs text-fg-2 mt-1 leading-relaxed">{{ chk.detail }}</p>

                      <!-- 字段级依据 -->
                      <div v-if="chk.evidence" class="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-fg-3">
                        <span v-for="e in chk.evidence" :key="e.label">
                          {{ e.label }} <span class="font-semibold text-fg-2 font-mono">{{ e.value }}</span>
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <!-- 阻断处置出口 -->
                <div
                  v-if="pr.security.blocked"
                  class="px-4 py-3 border-t border-border flex flex-wrap items-center justify-between gap-3 bg-danger-soft"
                >
                  <div class="flex items-center gap-2 text-xs text-danger font-medium">
                    <span class="material-icons-round" style="font-size:16px;">block</span>
                    <span>命中阻断策略，合并按钮已禁用</span>
                  </div>
                  <div class="flex items-center gap-2">
                    <button class="ds-btn ds-btn-primary" style="height:30px;padding:0 12px;font-size:12px;" @click="createFixMr(pr)">
                      <span class="material-icons-round" style="font-size:15px;">merge</span>
                      创建修复 MR
                    </button>
                  </div>
                </div>

                <!-- 存量风险提示（不阻塞） -->
                <div
                  v-else-if="pr.security.baselineRiskCount"
                  class="px-4 py-3 border-t border-border flex items-center gap-2 text-xs text-fg-3"
                >
                  <span class="material-icons-round" style="font-size:16px;">info</span>
                  <span>本 MR 未引入新风险，但该仓库存在 {{ pr.security.baselineRiskCount }} 个存量风险，不阻塞本次合并。</span>
                </div>

                <!-- 依赖审查 -->
                <div v-if="pr.dependencyReview" class="border-t border-border">
                  <div class="px-4 py-3 flex items-center justify-between bg-surface-2">
                    <div class="flex items-center gap-2">
                      <span class="material-icons-round text-fg-3" style="font-size:16px;">account_tree</span>
                      <span class="ds-stat-label">依赖审查</span>
                      <span class="ds-badge">{{ depChangeCount(pr.dependencyReview) }} 项变更</span>
                    </div>
                    <span class="text-xs text-fg-3">本次 MR 的依赖与许可证变化</span>
                  </div>

                  <div class="divide-y divide-border">
                    <!-- 新增依赖 -->
                    <div v-if="pr.dependencyReview.added?.length" class="px-4 py-3">
                      <div class="flex items-center gap-2 mb-2">
                        <span class="material-icons-round text-success" style="font-size:15px;">add_circle</span>
                        <span class="text-xs font-semibold text-fg">新增依赖</span>
                        <span class="ds-badge ds-badge-success">{{ pr.dependencyReview.added.length }}</span>
                      </div>
                      <div class="space-y-1.5">
                        <div v-for="d in pr.dependencyReview.added" :key="d.name"
                          class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs pl-6">
                          <span class="font-mono font-semibold text-fg-2">{{ d.name }}@{{ d.version }}</span>
                          <span class="ds-badge" :class="licenseBadge(d.license)">{{ d.license }}</span>
                          <span v-if="d.hasVuln" class="ds-badge ds-badge-danger">
                            <span class="material-icons-round" style="font-size:12px;">bug_report</span>
                            {{ d.vulnLabel }}
                          </span>
                          <span v-else class="ds-badge ds-badge-success">无已知漏洞</span>
                        </div>
                      </div>
                    </div>

                    <!-- 升级依赖 -->
                    <div v-if="pr.dependencyReview.upgraded?.length" class="px-4 py-3">
                      <div class="flex items-center gap-2 mb-2">
                        <span class="material-icons-round text-info" style="font-size:15px;">arrow_upward</span>
                        <span class="text-xs font-semibold text-fg">升级依赖</span>
                        <span class="ds-badge ds-badge-primary">{{ pr.dependencyReview.upgraded.length }}</span>
                      </div>
                      <div class="space-y-1.5">
                        <div v-for="d in pr.dependencyReview.upgraded" :key="d.name"
                          class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs pl-6">
                          <span class="font-mono font-semibold text-fg-2">{{ d.name }}</span>
                          <span class="font-mono text-fg-3">{{ d.from }}</span>
                          <span class="material-icons-round text-fg-3" style="font-size:13px;">arrow_forward</span>
                          <span class="font-mono text-success font-semibold">{{ d.to }}</span>
                          <span v-if="d.fixedVuln" class="ds-badge ds-badge-success">{{ d.fixedVuln }}</span>
                        </div>
                      </div>
                    </div>

                    <!-- 降级依赖 -->
                    <div v-if="pr.dependencyReview.downgraded?.length" class="px-4 py-3">
                      <div class="flex items-center gap-2 mb-2">
                        <span class="material-icons-round text-warning" style="font-size:15px;">arrow_downward</span>
                        <span class="text-xs font-semibold text-fg">降级依赖</span>
                        <span class="ds-badge ds-badge-warning">{{ pr.dependencyReview.downgraded.length }}</span>
                      </div>
                      <div class="space-y-1.5">
                        <div v-for="d in pr.dependencyReview.downgraded" :key="d.name"
                          class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs pl-6">
                          <span class="font-mono font-semibold text-fg-2">{{ d.name }}</span>
                          <span class="font-mono text-fg-3">{{ d.from }}</span>
                          <span class="material-icons-round text-fg-3" style="font-size:13px;">arrow_forward</span>
                          <span class="font-mono text-warning font-semibold">{{ d.to }}</span>
                          <span v-if="d.risk" class="ds-badge ds-badge-warning">{{ d.risk }}</span>
                        </div>
                      </div>
                    </div>

                    <!-- 移除依赖 -->
                    <div v-if="pr.dependencyReview.removed?.length" class="px-4 py-3">
                      <div class="flex items-center gap-2 mb-2">
                        <span class="material-icons-round text-fg-3" style="font-size:15px;">remove_circle</span>
                        <span class="text-xs font-semibold text-fg">移除依赖</span>
                        <span class="ds-badge">{{ pr.dependencyReview.removed.length }}</span>
                      </div>
                      <div class="space-y-1.5">
                        <div v-for="d in pr.dependencyReview.removed" :key="d.name"
                          class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs pl-6">
                          <span class="font-mono font-semibold text-fg-2 line-through">{{ d.name }}@{{ d.version }}</span>
                        </div>
                      </div>
                    </div>

                    <!-- 许可证变化 -->
                    <div v-if="pr.dependencyReview.licenseChanges?.length" class="px-4 py-3">
                      <div class="flex items-center gap-2 mb-2">
                        <span class="material-icons-round text-warning" style="font-size:15px;">gavel</span>
                        <span class="text-xs font-semibold text-fg">许可证变化</span>
                      </div>
                      <div class="space-y-1.5">
                        <div v-for="(l, i) in pr.dependencyReview.licenseChanges" :key="i"
                          class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs pl-6">
                          <span class="material-icons-round" style="font-size:13px;"
                            :class="l.action === 'added' ? 'text-warning' : 'text-fg-3'">
                            {{ l.action === 'added' ? 'add' : 'remove' }}
                          </span>
                          <span class="ds-badge" :class="licenseBadge(l.license)">{{ l.license }}</span>
                          <span class="text-fg-3">{{ l.detail }}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <!-- 风险汇总 -->
                  <div class="px-4 py-3 bg-surface-2 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
                    <span class="text-fg-3">本次变更引入风险</span>
                    <span v-if="pr.dependencyReview.riskSummary?.critical" class="ds-badge ds-badge-danger ds-num">
                      超危 {{ pr.dependencyReview.riskSummary.critical }}
                    </span>
                    <span v-if="pr.dependencyReview.riskSummary?.high" class="ds-badge ds-badge-warning ds-num">
                      高危 {{ pr.dependencyReview.riskSummary.high }}
                    </span>
                    <span v-if="pr.dependencyReview.riskSummary?.medium" class="ds-badge ds-badge-primary ds-num">
                      中危 {{ pr.dependencyReview.riskSummary.medium }}
                    </span>
                    <span v-if="!depHasRisk(pr.dependencyReview)" class="ds-badge ds-badge-success">
                      未引入风险
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Pagination -->
    <div class="mt-8 flex justify-center pb-4">
      <nav aria-label="Pagination" class="flex items-center space-x-1">
        <button class="relative inline-flex items-center px-3 py-2 text-xs font-bold text-slate-500 bg-white dark:bg-surface-dark dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md border border-transparent hover:border-slate-200 dark:hover:border-slate-700 transition-all">
          <span class="material-icons-round text-sm">chevron_left</span> 上一页
        </button>
        <button class="ds-nav-selected z-10 relative inline-flex items-center px-4 py-2 text-xs font-bold rounded-md shadow-sm">1</button>
        <button class="bg-white dark:bg-surface-dark text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 relative inline-flex items-center px-4 py-2 text-xs font-bold rounded-md transition-all">2</button>
        <button class="bg-white dark:bg-surface-dark text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hidden md:inline-flex relative items-center px-4 py-2 text-xs font-bold rounded-md transition-all">3</button>
        <span class="relative inline-flex items-center px-4 py-2 text-xs font-bold text-slate-400 bg-transparent">...</span>
        <button class="bg-white dark:bg-surface-dark text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hidden md:inline-flex relative items-center px-4 py-2 text-xs font-bold rounded-md transition-all">100</button>
        <button class="relative inline-flex items-center px-3 py-2 text-xs font-bold text-slate-500 bg-white dark:bg-surface-dark dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md border border-transparent hover:border-slate-200 dark:hover:border-slate-700 transition-all">
          下一页 <span class="material-icons-round text-sm">chevron_right</span>
        </button>
      </nav>
    <p class="text-center text-[11px] font-bold text-slate-400 mt-12 mb-4 uppercase tracking-widest">AtomGit Enterprise · © 2024</p>
    </div>
  </div>
</template>

<script>
export default {
  name: 'PullRequestList',
  data() {
    return {
      activeTab: 'open',
      expandedSecurity: [],
      tabs: [
        { id: 'open', label: '开启中', count: 855 },
        { id: 'merged', label: '已合并', count: 56 },
        { id: 'closed', label: '已关闭', count: 370 },
        { id: 'all', label: '全部', count: 1281 }
      ],
      dimensionFilters: ['所属组织', '所属项目', '负责人', 'Label', '里程碑'],
      pullRequests: [
        {
          id: 1,
          status: 'open',
          title: '[Bug] The issue of occupying space in the non displayed part of a semicircle',
          labels: [{ name: 'duplicate', color: 'gray' }],
          comments: 23,
          updatedAt: '12小时前',
          repoPath: 'csdn / jupyter-notebook',
          authorName: 'Anon',
          authorBg: 'bg-gradient-to-r from-blue-400 to-cyan-300',
          createdAt: '1 周前',
          sourceBranch: 'dev-haclei-test',
          targetBranch: 'main',
          additions: 1,
          deletions: 1,
          verified: false,
          security: {
            blocked: true,
            baselineRiskCount: 6,
            checks: [
              {
                name: '成分变化',
                status: 'warn',
                badge: '2 个新增组件',
                detail: '本次改动新增 2 个依赖组件，其中 1 个含高危漏洞。',
                evidence: [
                  { label: '新增', value: 'lodash@4.17.21' },
                  { label: '推荐版本', value: '4.17.22+' }
                ]
              },
              {
                name: '漏洞变化',
                status: 'fail',
                badge: '1 项阻断',
                detail: '本次改动引入 CVE-2023-30533（lodash 模板注入导致原型污染），修复版本 4.17.22+，修复兼容性「兼容（建议执行回归测试）」。',
                evidence: [
                  { label: 'CVE', value: 'CVE-2023-30533' },
                  { label: 'CWE', value: 'CWE-79' },
                  { label: 'CVSS', value: '7.5' },
                  { label: '影响', value: 'lodash @ 4.17.21' },
                  { label: '修复版本', value: '4.17.22+' }
                ]
              },
              {
                name: '恶意代码',
                status: 'pass',
                badge: '未检出',
                detail: '本次改动未检出恶意特征。'
              },
              {
                name: '许可证变化',
                status: 'pass',
                badge: '无变化',
                detail: '本次改动未引入新的许可证约束。'
              }
            ]
          },
          dependencyReview: {
            added: [
              { name: 'lodash', version: '4.17.21', license: 'MIT', hasVuln: true, vulnLabel: 'CVE-2023-30533 (CVSS 7.5)' },
              { name: 'dayjs', version: '1.11.10', license: 'MIT', hasVuln: false }
            ],
            upgraded: [
              { name: 'axios', from: '1.6.0', to: '1.7.4', fixedVuln: '修复 CVE-2024-28849' }
            ],
            downgraded: [],
            removed: [],
            licenseChanges: [],
            riskSummary: { critical: 0, high: 1, medium: 0 }
          }
        },
        {
          id: 2,
          status: 'merged',
          title: 'removeData',
          labels: [{ name: 'documentation', color: 'blue' }],
          comments: 23,
          updatedAt: '12小时前',
          repoPath: 'csdn / jupyter-notebook',
          authorName: 'Anon',
          authorBg: 'bg-indigo-400',
          createdAt: '1 周前',
          sourceBranch: 'dev-haclei-test',
          targetBranch: 'main',
          additions: 1,
          deletions: 1,
          verified: false
        },
        {
          id: 3,
          status: 'open',
          title: '[Bug] Heatmap in some Size show a blank space at left top',
          labels: [
            { name: 'help wanted', color: 'green' },
            { name: 'feature', color: 'green' }
          ],
          comments: 23,
          updatedAt: '12小时前',
          repoPath: 'csdn / jupyter-notebook',
          authorName: 'Anon',
          authorBg: 'bg-orange-400',
          createdAt: '1 周前',
          sourceBranch: 'dev-haclei-test',
          targetBranch: 'main',
          additions: 1,
          verified: false,
          security: {
            blocked: false,
            baselineRiskCount: 3,
            checks: [
              {
                name: '成分变化',
                status: 'pass',
                badge: '无变化',
                detail: '本次改动未新增或升级依赖组件。'
              },
              {
                name: '漏洞变化',
                status: 'pass',
                badge: '未引入',
                detail: '本次改动未引入新的已知漏洞。'
              },
              {
                name: '恶意代码',
                status: 'pass',
                badge: '未检出',
                detail: '本次改动未检出恶意特征。'
              },
              {
                name: '许可证变化',
                status: 'pass',
                badge: '无变化',
                detail: '本次改动未引入新的许可证约束。'
              }
            ]
          }
        },
        {
          id: 4,
          status: 'closed',
          title: 'generation process for the first time may come into idle until I re-generate.',
          description: '[Bug] The generation process for the first time may come into idle until I re-generate. The it gives me two times of response',
          labels: [
            { name: 'bug', color: 'red' },
            { name: 'help wanted', color: 'purple' }
          ],
          comments: 23,
          updatedAt: '12小时前',
          repoPath: 'csdn / jupyter-notebook',
          authorName: 'Anon',
          authorBg: 'bg-pink-400',
          createdAt: '1 周前',
          sourceBranch: 'dev-haclei-test',
          targetBranch: 'main',
          additions: 1,
          verified: false
        },
        {
          id: 5,
          status: 'open',
          title: 'Some issues about boxplots',
          comments: 23,
          updatedAt: '12小时前',
          repoPath: 'csdn / jupyter-notebook',
          authorName: 'Anon',
          authorBg: 'bg-teal-400',
          createdAt: '1 周前',
          sourceBranch: 'dev-haclei-test',
          targetBranch: 'main',
          additions: 1,
          deletions: 1,
          verified: true,
          security: {
            blocked: true,
            baselineRiskCount: 0,
            checks: [
              {
                name: '成分变化',
                status: 'warn',
                badge: '1 个新增组件',
                detail: '本次改动新增 1 个依赖组件，未发现已知漏洞。',
                evidence: [{ label: '新增', value: 'internal-fork-utils@1.0.4' }]
              },
              {
                name: '漏洞变化',
                status: 'pass',
                badge: '未引入',
                detail: '本次改动未引入新的已知漏洞。'
              },
              {
                name: '恶意代码',
                status: 'fail',
                badge: '阻断',
                detail: '疑似存在木马下载执行：该文件同时命中「HTTP 下载」与「ProcessBuilder 命令执行」两类规则，威胁等级中危、置信度高。建议阻断发布并人工复核构建链路。',
                evidence: [
                  { label: '文件', value: 'artemis-2.43.0/.../NetworkHealthCheck.java' },
                  { label: '恶意类别', value: 'Java' },
                  { label: '恶意类型小类', value: '木马下载执行' },
                  { label: '威胁等级', value: '中危' },
                  { label: '置信度', value: '高' }
                ]
              },
              {
                name: '许可证变化',
                status: 'pass',
                badge: '无变化',
                detail: '本次改动未引入新的许可证约束。'
              }
            ]
          }
        },
        {
          id: 6,
          status: 'open',
          title: 'Some issues about boxplots and datasets',
          comments: 23,
          updatedAt: '12小时前',
          repoPath: 'csdn / jupyter-notebook',
          authorName: 'Anon',
          authorBg: 'bg-blue-500',
          createdAt: '1 周前',
          sourceBranch: 'dev-haclei-test',
          targetBranch: 'main',
          additions: 1,
          deletions: 1,
          verified: true,
          security: {
            blocked: false,
            baselineRiskCount: 12,
            checks: [
              {
                name: '成分变化',
                status: 'pass',
                badge: '无变化',
                detail: '本次改动未新增或升级依赖组件。'
              },
              {
                name: '漏洞变化',
                status: 'pass',
                badge: '未引入',
                detail: '本次改动未引入新的已知漏洞。'
              },
              {
                name: '恶意代码',
                status: 'pass',
                badge: '未检出',
                detail: '本次改动未检出恶意特征。'
              },
              {
                name: '许可证变化',
                status: 'warn',
                badge: '1 项关注',
                detail: '本次改动引入 GPL-3.0 组件，与当前项目许可证策略冲突，建议法务确认。',
                evidence: [{ label: '许可证', value: 'GPL-3.0' }]
              }
            ]
          },
          dependencyReview: {
            added: [
              { name: 'old-parser-lib', version: '0.9.1', license: 'GPL-3.0', hasVuln: false }
            ],
            upgraded: [],
            downgraded: [
              { name: 'jackson-core', from: '2.17.0', to: '2.11.0', risk: '降级至存在已知漏洞的版本' }
            ],
            removed: [
              { name: 'left-pad', version: '1.3.0' }
            ],
            licenseChanges: [
              { action: 'added', license: 'GPL-3.0', detail: '强保护许可证，可能对闭源分发产生传染性约束' }
            ],
            riskSummary: { critical: 0, high: 0, medium: 1 }
          }
        }
      ]
    }
  },
  computed: {
    filteredPRs() {
      if (this.activeTab === 'all') return this.pullRequests
      return this.pullRequests.filter(pr => pr.status === this.activeTab)
    }
  },
  methods: {
    toggleSecurity(id) {
      const idx = this.expandedSecurity.indexOf(id)
      if (idx > -1) {
        this.expandedSecurity.splice(idx, 1)
      } else {
        this.expandedSecurity.push(id)
      }
    },
    securitySummaryText(security) {
      if (security.blocked) return '安全检查 · 命中阻断策略'
      const warnCount = security.checks.filter(c => c.status === 'warn').length
      if (warnCount) return `安全检查 · ${warnCount} 项关注`
      return '安全检查 · 全部通过'
    },
    securitySummaryIcon(security) {
      if (security.blocked) return 'block'
      const warnCount = security.checks.filter(c => c.status === 'warn').length
      if (warnCount) return 'warning_amber'
      return 'verified_user'
    },
    securitySummaryClass(security) {
      if (security.blocked) return 'border-danger/30 bg-danger-soft text-danger'
      const warnCount = security.checks.filter(c => c.status === 'warn').length
      if (warnCount) return 'border-warning/30 bg-warning-soft text-warning'
      return 'border-success/30 bg-success-soft text-success'
    },
    checkIcon(status) {
      return { pass: 'check_circle', warn: 'warning', fail: 'cancel' }[status] || 'help_outline'
    },
    checkIconClass(status) {
      return { pass: 'text-success', warn: 'text-warning', fail: 'text-danger' }[status] || 'text-fg-3'
    },
    checkBadgeClass(status) {
      return {
        pass: 'ds-badge-success',
        warn: 'ds-badge-warning',
        fail: 'ds-badge-danger'
      }[status] || ''
    },
    /* ---- 依赖审查 ---- */
    depChangeCount(review) {
      if (!review) return 0
      return (review.added?.length || 0) + (review.upgraded?.length || 0) +
        (review.downgraded?.length || 0) + (review.removed?.length || 0)
    },
    depHasRisk(review) {
      const s = review?.riskSummary
      if (!s) return false
      return !!(s.critical || s.high || s.medium)
    },
    licenseBadge(license) {
      if (!license) return ''
      if (/GPL|AGPL|eCos/i.test(license)) return 'ds-badge-danger'
      if (/MIT|Apache|BSD|ISC/i.test(license)) return 'ds-badge-success'
      if (/MPL|EPL/i.test(license)) return 'ds-badge-primary'
      return 'ds-badge-warning'
    },
    createFixMr(pr) {
      this.$emit('create-fix-mr', { prId: pr.id, title: pr.title, security: pr.security })
    },
    statusIcon(status) {
      if (status === 'merged') return 'merge'
      if (status === 'closed') return 'block'
      return 'merge_type'
    },
    statusIconColor(status) {
      if (status === 'merged') return 'text-purple-500'
      if (status === 'closed') return 'text-rose-500'
      return 'text-emerald-500'
    },
    statusTitle(status) {
      if (status === 'merged') return 'Merged Pull Request'
      if (status === 'closed') return 'Closed Pull Request'
      return 'Open Pull Request'
    },
    labelClasses(color) {
      const map = {
        red: 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 border-red-100 dark:border-red-800',
        orange: 'bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400 border-orange-100 dark:border-orange-800',
        blue: 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 border-blue-100 dark:border-blue-800',
        purple: 'bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400 border-purple-100 dark:border-purple-800',
        green: 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-800',
        gray: 'bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-100 dark:border-slate-700'
      }
      return map[color] || map.gray
    }
  }
}
</script>
