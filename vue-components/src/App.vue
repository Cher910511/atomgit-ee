<template>
  <div class="bg-background-light dark:bg-background-dark text-slate-800 dark:text-slate-200 transition-colors duration-200 h-dvh overflow-hidden flex flex-col">
    <!-- Header -->
    <AppHeader
      :company-name="companyName"
      :user-initials="userInitials"
      :has-notifications="hasNotifications"
      @search="handleSearch"
      @create-project="handleCreateProject"
      @notifications="handleNotifications"
      @help="handleHelp"
      @user-profile="handleUserProfile"
    />

    <!-- Main Navigation -->
    <MainNavigation
      :active-nav="activeNav"
      @nav-change="handleNavChange"
    />

    <!-- Main Content -->
    <!-- Dashboard View -->
    <main v-if="activeNav === 'dashboard'" class="layout-container py-6 lg:py-10 space-y-8 lg:space-y-10 flex-1 overflow-y-auto custom-scrollbar">
      <DeveloperWorkspace
        @navigate-projects="handleNavigateToResourceCenter('projects')"
        @navigate-pipelines="handleNavigateToPipelines"
      />

      <div class="flex items-center gap-4 pt-2">
        <div class="w-10 h-10 rounded-xl bg-slate-800 dark:bg-slate-700 text-white flex items-center justify-center">
          <span class="material-icons-round text-xl">domain</span>
        </div>
        <div>
          <h2 class="text-xl font-bold text-slate-900 dark:text-white !mb-0">企业运营概览</h2>
          <p class="text-sm text-slate-500 dark:text-slate-400 !mb-0 mt-1">企业资源、研发效能与服务运行情况</p>
        </div>
        <div class="flex-1 border-b border-dashed border-slate-300 dark:border-slate-700 ml-3"></div>
      </div>

      <!-- 全局告警（数据源与关闭机制统一走 useGlobalAlerts） -->
      <GlobalAlerts page-name="dashboard" />

      <!-- Seat Usage -->
      <SeatUsage
        :used-seats="seatData.used"
        :total-seats="seatData.total"
        :stats="seatData.stats"
        @navigate-to-members="handleNavigateToMembers"
      />

      <!-- Dev Metrics -->
      <DevMetrics
        :days="14"
        :date-range="dateRange"
        :metrics="devMetrics"
        @custom-date="handleCustomDate"
        @navigate-to-efficiency-detail="handleNavigateToEfficiencyDetail"
      />

      <!-- Resources Section -->
      <ResourcesSection
        :resource-cards="resourceCards"
        :ci-days="14"
        :ci-total-runs="ciData.totalRuns"
        :ci-failure-rate="ciData.failureRate"
        :ci-peak-value="ciData.peakValue"
        :ci-metrics="ciData.metrics"
        @navigate-to-resource-center="handleNavigateToResourceCenter"
        @navigate-to-usage-report="handleNavigateToUsageReport"
      />
    </main>

    <!-- Resource Center View -->
    <ResourceCenter
      v-if="activeNav === 'resources'"
      :key="`resource-${resourceCategory}`"
      :initial-category="resourceCategory"
      @navigate-security="handleNavigateToSecurity"
    />

    <!-- Delivery Center View -->
    <PipelineCenter
      v-if="activeNav === 'delivery'"
      :key="`delivery-${pipelineCategory}`"
      :initial-category="pipelineCategory"
      @navigate-security="handleNavigateToSecurity"
      @rerun-pipeline="handleRerunPipeline"
    />

    <!-- Operation Center View -->
    <OperationCenter v-if="activeNav === 'community'" />

    <!-- Compliance Center View -->
    <ComplianceCenter
      v-if="activeNav === 'security'"
      :key="`security-${securityCategory}`"
      :initial-category="securityCategory"
    />

    <PackageCenter v-if="activeNav === 'packages'" />

    <AiResourceCenter v-if="activeNav === 'ai'" />

    <!-- Billing Center View -->
    <BillingCenter v-if="activeNav === 'billing'" />

    <!-- Settings Center View -->
    <SettingsCenter
      v-if="activeNav === 'admin'"
      :initial-category="settingsCategory"
    />

    <div v-if="actionMessage" class="fixed right-5 bottom-5 z-[80] max-w-sm rounded-xl bg-slate-900 px-5 py-4 text-sm font-bold text-white shadow-2xl dark:bg-white dark:text-slate-900">
      {{ actionMessage }}
      <button class="ml-4 text-slate-300 dark:text-slate-500" @click="actionMessage = ''">关闭</button>
    </div>
  </div>
</template>

<script>
import { defineAsyncComponent } from 'vue'

// ---------- 首屏 dashboard 静态导入（首屏必需，保持同步加载） ----------
import AppHeader from './components/AppHeader.vue'
import MainNavigation from './components/MainNavigation.vue'
import GlobalAlerts from './components/GlobalAlerts.vue'
import SeatUsage from './components/SeatUsage.vue'
import DevMetrics from './components/DevMetrics.vue'
import ResourcesSection from './components/ResourcesSection.vue'
import DeveloperWorkspace from './components/DeveloperWorkspace.vue'

// ---------- 中心视图异步导入（按需加载，减小主 chunk 体积） ----------
import AsyncViewError from './components/AsyncViewError.vue'

// 应用重新构建后，旧标签页持有的 chunk 文件名会失效（hash 变化）。
// 此时动态导入会 404，表现为「内容区白屏、顶部导航仍在」。
// 这里统一兜底：先自动刷新一次取最新资源，仍失败则展示可重试的提示页。
const CHUNK_RELOAD_KEY = 'atomgit-chunk-reload-at'
const CHUNK_RELOAD_GUARD_MS = 10000

function isChunkLoadError(err) {
  const msg = String((err && err.message) || err || '')
  return /Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed|dynamically imported module/i.test(msg)
}

function lazyView(loader) {
  return defineAsyncComponent({
    loader: async () => {
      try {
        return await loader()
      } catch (err) {
        if (isChunkLoadError(err)) {
          // 限流：短时间内只自动刷新一次，避免资源持续异常时反复刷新
          const last = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY) || 0)
          if (Date.now() - last > CHUNK_RELOAD_GUARD_MS) {
            sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()))
            window.location.reload()
          }
        }
        throw err
      }
    },
    errorComponent: AsyncViewError,
    delay: 200,
    timeout: 20000
  })
}

const ResourceCenter = lazyView(() => import('./components/ResourceCenter.vue'))
const OperationCenter = lazyView(() => import('./components/OperationCenter.vue'))
const PipelineCenter = lazyView(() => import('./components/PipelineCenter.vue'))
const ComplianceCenter = lazyView(() => import('./components/ComplianceCenter.vue'))
const BillingCenter = lazyView(() => import('./components/BillingCenter.vue'))
const SettingsCenter = lazyView(() => import('./components/SettingsCenter.vue'))
const PackageCenter = lazyView(() => import('./components/PackageCenter.vue'))
const AiResourceCenter = lazyView(() => import('./components/AiResourceCenter.vue'))

export default {
  name: 'App',
  components: {
    AppHeader,
    MainNavigation,
    GlobalAlerts,
    SeatUsage,
    DevMetrics,
    ResourcesSection,
    ResourceCenter,
    OperationCenter,
    PipelineCenter,
    ComplianceCenter,
    BillingCenter,
    SettingsCenter,
    PackageCenter,
    AiResourceCenter,
    DeveloperWorkspace
  },
  data() {
    return {
      companyName: 'Acme Corp',
      userInitials: 'JS',
      hasNotifications: true,
      activeNav: 'dashboard',
      settingsCategory: 'members',
      resourceCategory: 'issues',
      securityCategory: 'overview',
      pipelineCategory: 'logs',
      actionMessage: '',

      seatData: {
        used: 428,
        total: 500,
        stats: [
          { label: '企业成员', value: 380, description: '核心开发团队人员', color: '#3b82f6' },
          { label: '外部协作者', value: 48, description: '外包及合作伙伴账户', color: '#6366f1' },
          { label: '待处理邀请', value: 12, description: '等待加入确认的用户', color: '#f59e0b' }
        ]
      },
      dateRange: '2026-08-22 ~ 2026-09-05',
      devMetrics: [
        {
          title: '代码提交量',
          value: '12,840',
          stats: [
            { label: '提交人数', value: '312' },
            { label: '人均提交', value: '41.2' }
          ],
          chartPath: 'M0 30 L10 28 L20 32 L30 15 L40 20 L50 10 L60 18 L70 12 L80 16 L90 25 L100 20',
          color: 'blue'
        },
        {
          title: '新增 Issue',
          value: '856',
          stats: [
            { label: '已关闭', value: '642' },
            { label: '活跃负责', value: '128' }
          ],
          chartPath: 'M0 20 L15 22 L30 18 L45 25 L60 10 L75 15 L90 8 L100 12',
          color: 'indigo'
        },
        {
          title: '合并请求 (MR)',
          value: '425',
          stats: [
            { label: '已合并', value: '380', colorClass: 'text-emerald-600 dark:text-emerald-400' },
            { label: '创建者', value: '94' }
          ],
          chartPath: 'M0 35 L20 30 L40 25 L60 10 L80 15 L100 5',
          color: 'emerald'
        },
        {
          title: 'PR 评审 (CR)',
          value: '1,120',
          stats: [
            { label: '评审人数', value: '245' },
            { label: '覆盖率', value: '92%', colorClass: 'text-orange-500' }
          ],
          chartPath: 'M0 25 L20 20 L40 28 L60 15 L80 10 L100 18',
          color: 'orange'
        }
      ],
      resourceCards: [
        {
          icon: 'storage',
          title: '存储使用量',
          mainValue: '1.2',
          unit: 'TB',
          subtitle: '周环比增长',
          badge: { text: '+4.2%', type: 'success' },
          showChart: true,
          chartPath: 'M0 35 Q 50 30 100 20'
        },
        {
          icon: 'code',
          title: '项目总数',
          mainValue: '3,420',
          unit: '',
          subtitle: '本周新增: 12 个活跃项目',
          badge: null,
          showChart: true,
          chartPath: 'M0 35 Q 30 35 100 25'
        }
      ],
      ciData: {
        totalRuns: '24,580',
        failureRate: '3.2',
        peakValue: '230 jobs/h',
        metrics: [
          {
            label: '平均耗时',
            icon: 'schedule',
            value: '4m 12s',
            progressWidth: '66.67%',
            progressColor: 'bg-primary'
          },
          {
            label: '平均排队',
            icon: 'hourglass_empty',
            value: '18s',
            progressWidth: '25%',
            progressColor: 'bg-emerald-400'
          },
          {
            label: '失败耗时',
            icon: 'warning',
            value: '142h',
            warning: '资源浪费风险提示'
          }
        ]
      }
    }
  },
  methods: {
    handleSearch(query) {
      this.actionMessage = query ? `正在搜索“${query}”，原型已记录搜索条件。` : '请输入项目、代码或成员关键词。'
    },
    handleCreateProject() {
      this.actionMessage = '新建项目流程已打开，可继续配置项目名称、可见性与所属组织。'
    },
    handleNotifications() {
      this.actionMessage = '当前有 3 条企业通知待查看。'
    },
    handleHelp() {
      this.actionMessage = '帮助中心入口已打开。'
    },
    handleUserProfile() {
      this.actionMessage = '个人设置入口已打开。'
    },
    handleNavChange(navId) {
      this.activeNav = navId
    },

    handleCustomDate() {
      this.actionMessage = '自定义时间范围已打开。'
    },
    handleNavigateToMembers() {
      this.settingsCategory = 'members'
      this.activeNav = 'admin'
    },
    // 流水线安全门禁：处置后重跑（原型仅提示，不触发真实流水线）
    handleRerunPipeline() {
      this.actionMessage = '已提交重跑请求，流水线将按当前策略包重新评估安全门禁。'
    },
    handleNavigateToEfficiencyDetail() {
      this.pipelineCategory = 'efficiency'
      this.activeNav = 'delivery'
    },
    handleNavigateToResourceCenter(category) {
      this.resourceCategory = category
      this.activeNav = 'resources'
    },
    // 项目级安全页的跨模块跳转：从仓库详情跳到安全合规的工作台
    handleNavigateToSecurity({ category }) {
      this.securityCategory = category || 'overview'
      this.activeNav = 'security'
    },
    handleNavigateToUsageReport() {
      this.pipelineCategory = 'usage'
      this.activeNav = 'delivery'
    },
    handleNavigateToPipelines() {
      this.pipelineCategory = 'logs'
      this.activeNav = 'delivery'
    }
  }
}
</script>
