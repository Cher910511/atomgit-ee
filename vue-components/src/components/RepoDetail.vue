<template>
  <div class="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-500">
    <!-- 面包屑 + 返回 -->
    <div class="flex items-center gap-3">
      <button type="button" aria-label="返回项目列表" class="ds-btn ds-btn-icon" @click="$emit('back')">
        <span class="material-icons-round">arrow_back</span>
      </button>
      <nav class="flex items-center gap-2 text-sm text-fg-3">
        <span>{{ repo.owner }}</span>
        <span>/</span>
        <span class="text-fg font-semibold">{{ repo.name }}</span>
      </nav>
      <span class="ds-badge" :class="repo.visibility === 'private' ? '' : 'ds-badge-primary'">
        <span class="material-icons-round" style="font-size:13px;">{{ repo.visibility === 'private' ? 'lock' : 'lock_open' }}</span>
        {{ repo.visibilityText }}
      </span>
    </div>

    <!-- 仓库头部 -->
    <div class="ds-card p-6">
      <div class="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
        <div class="flex-1 min-w-0">
          <h1 class="text-xl font-bold text-fg tracking-tight mb-2 break-all">{{ repo.name }}</h1>
          <p class="text-sm text-fg-2 leading-relaxed mb-4">{{ repo.description }}</p>
          <div class="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-fg-3">
            <span class="flex items-center gap-1.5">
              <span class="w-2.5 h-2.5 rounded-full" :class="repo.langColor"></span>
              {{ repo.language }}
            </span>
            <span class="flex items-center gap-1.5">
              <span class="material-icons-round" style="font-size:14px;">star_border</span>
              {{ repo.stars }}
            </span>
            <span class="flex items-center gap-1.5">
              <span class="material-icons-round" style="font-size:14px;">call_split</span>
              {{ repo.forks }}
            </span>
            <span class="flex items-center gap-1.5">
              <span class="material-icons-round" style="font-size:14px;">history</span>
              {{ repo.updatedAt }}更新
            </span>
          </div>
        </div>

        <!-- 安全状态摘要（醒目，因为这是本页重点） -->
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
            <span v-if="repo.security.critical" class="text-danger font-semibold ds-num">
              超危 {{ repo.security.critical }}
            </span>
            <span v-if="repo.security.high" class="text-warning font-semibold ds-num">
              高危 {{ repo.security.high }}
            </span>
            <span v-if="repo.security.malicious" class="text-danger font-semibold ds-num">
              恶意代码 {{ repo.security.malicious }}
            </span>
            <span class="text-fg-3">共 {{ repo.security.total }} 项风险</span>
          </div>
          <p class="text-xs text-primary-fg mt-3 flex items-center gap-1">
            查看安全详情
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

      <!-- 代码页签：仓库概览 + 扫描覆盖 -->
      <div v-if="activeTab === 'code'" class="p-6 space-y-6">
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div class="lg:col-span-2 ds-card overflow-hidden">
            <div class="px-6 py-4 border-b border-border flex items-center justify-between">
              <h3 class="text-sm font-semibold text-fg">最近提交</h3>
              <span class="text-xs text-fg-3">分支 {{ defaultBranch }}</span>
            </div>
            <div class="divide-y divide-border">
              <div v-for="c in commits" :key="c.sha" class="px-6 py-4 flex items-start gap-4">
                <div class="w-8 h-8 rounded-lg bg-surface-2 flex items-center justify-center shrink-0">
                  <span class="material-icons-round text-fg-3" style="font-size:16px;">commit</span>
                </div>
                <div class="flex-1 min-w-0">
                  <p class="text-sm font-medium text-fg truncate">{{ c.message }}</p>
                  <p class="text-xs text-fg-3 mt-1">
                    <span class="font-mono">{{ c.sha }}</span>
                    <span class="mx-2">·</span>{{ c.author }}
                    <span class="mx-2">·</span>{{ c.at }}
                  </p>
                </div>
                <span v-if="c.scanned" class="ds-badge ds-badge-success shrink-0">已扫描</span>
              </div>
            </div>
          </div>

          <div class="space-y-6">
            <div class="ds-card p-6">
              <h3 class="ds-stat-label mb-4">仓库概览</h3>
              <div class="space-y-3 text-sm">
                <div class="flex items-center justify-between">
                  <span class="text-fg-3">默认分支</span>
                  <span class="font-mono font-semibold text-fg">{{ defaultBranch }}</span>
                </div>
                <div class="flex items-center justify-between">
                  <span class="text-fg-3">分支数</span>
                  <span class="font-semibold text-fg ds-num">{{ branches.length }}</span>
                </div>
                <div class="flex items-center justify-between">
                  <span class="text-fg-3">提交数</span>
                  <span class="font-semibold text-fg ds-num">{{ repo.commits }}</span>
                </div>
              </div>
            </div>

            <div class="ds-card p-6">
              <h3 class="ds-stat-label mb-4">语言构成</h3>
              <div class="space-y-3">
                <div v-for="l in languages" :key="l.name">
                  <div class="flex items-center justify-between text-xs mb-1.5">
                    <span class="text-fg-2 font-medium">{{ l.name }}</span>
                    <span class="text-fg-3 ds-num">{{ l.percent }}%</span>
                  </div>
                  <div class="ds-progress h-1.5">
                    <div class="ds-progress-bar" :class="l.barClass" :style="{ width: l.percent + '%' }"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="ds-alert ds-alert-info">
          <span class="material-icons-round mt-0.5" style="font-size:20px;">fact_check</span>
          <div class="flex-1">
            <span class="ds-alert-title">扫描覆盖</span>
            <span class="ds-alert-body">
              本次扫描覆盖默认分支 <span class="font-mono">{{ defaultBranch }}</span> 的最近 {{ commits.length }} 次提交中的 {{ scannedCommitCount }} 次；未覆盖的提交不参与风险判定，其引入的风险将在下次扫描后出现在「安全」页签。
            </span>
          </div>
        </div>
      </div>

      <!-- Issues 页签：复用既有 Issue 列表 -->
      <div v-else-if="activeTab === 'issues'" class="p-6">
        <IssueList />
      </div>

      <!-- Pull Requests 页签：复用既有 PR 列表（含 MR 安全检查项） -->
      <div v-else-if="activeTab === 'pulls'" class="p-6">
        <PullRequestList />
      </div>

      <!-- 流水线页签：最近运行 + 安全门禁结论 -->
      <div v-else-if="activeTab === 'pipelines'" class="p-6 space-y-6">
        <div class="ds-alert ds-alert-info">
          <span class="material-icons-round mt-0.5" style="font-size:20px;">verified</span>
          <div class="flex-1">
            <span class="ds-alert-title">发布门禁与流水线联动</span>
            <span class="ds-alert-body">
              流水线在构建阶段执行安全合规检查，命中阻断策略时发布门禁判为 FAILED，制品不可发布。判定依据的策略包版本会记入审计。
            </span>
          </div>
        </div>

        <div class="ds-card overflow-hidden">
          <div class="px-6 py-4 border-b border-border flex items-center justify-between">
            <h3 class="text-sm font-semibold text-fg">最近运行</h3>
            <span class="ds-badge ds-badge-primary">Live</span>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="text-xs font-semibold text-fg-3 uppercase tracking-wider border-b border-border bg-surface-2">
                  <th class="px-6 py-4">运行</th>
                  <th class="px-6 py-4">分支</th>
                  <th class="px-6 py-4">触发者</th>
                  <th class="px-6 py-4">状态</th>
                  <th class="px-6 py-4">安全门禁结论</th>
                  <th class="px-6 py-4">策略包</th>
                  <th class="px-6 py-4 text-right">耗时</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-border">
                <tr v-for="p in pipelines" :key="p.id" class="hover:bg-surface-2 transition-colors">
                  <td class="px-6 py-4">
                    <span class="text-sm font-semibold text-fg font-mono">{{ p.id }}</span>
                  </td>
                  <td class="px-6 py-4">
                    <span class="text-xs font-mono text-fg-2">{{ p.branch }}</span>
                  </td>
                  <td class="px-6 py-4">
                    <span class="text-xs text-fg-2">{{ p.actor }}</span>
                  </td>
                  <td class="px-6 py-4">
                    <span class="ds-badge" :class="p.status === 'success' ? 'ds-badge-success' : 'ds-badge-danger'">
                      {{ p.status === 'success' ? '成功' : '失败' }}
                    </span>
                  </td>
                  <td class="px-6 py-4">
                    <span class="ds-badge" :class="p.gate === 'PASSED' ? 'ds-badge-success' : 'ds-badge-danger'">
                      {{ p.gate }}
                    </span>
                  </td>
                  <td class="px-6 py-4">
                    <span class="text-xs font-mono text-fg-3">{{ p.policyPack }}</span>
                  </td>
                  <td class="px-6 py-4 text-right">
                    <span class="text-xs text-fg-2 ds-num">{{ p.duration }}</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- 安全页签：内嵌仓库安全视图 -->
      <div v-else-if="activeTab === 'security'" class="p-6">
        <!-- 安全页签内的两级视图：总览（默认分支最新扫描） ↔ 扫描记录 -->
        <ScanRecords
          v-if="securityView === 'records'"
          :key="`records-${repo.id}`"
          :repo-name="repo.name"
          :selected-view="selectedView"
          :default-branch="defaultBranch"
          @back="securityView = 'overview'"
          @open-cve="handleOpenCve"
          @open-malicious="handleOpenMalicious"
        />
        <RepositorySecurity
          v-else
          :repo-name="repo.name"
          :selected-view="selectedView"
          @rescan="$emit('rescan', repo)"
          @open-scan-records="securityView = 'records'"
          @open-cve="handleOpenCve"
          @open-malicious="handleOpenMalicious"
        />
      </div>

      <!-- 设置页签：安全配置的应用状态 -->
      <div v-else class="p-6 space-y-6">
        <div class="ds-card p-6">
          <div class="flex items-start justify-between gap-4 mb-5">
            <div>
              <h3 class="text-sm font-semibold text-fg">企业策略应用状态</h3>
              <p class="text-xs text-fg-3 mt-1">本项目受企业策略包强制约束，被锁定的配置项不可在本层级修改。</p>
            </div>
            <span class="ds-badge" :class="policyStatus.badge">{{ policyStatus.label }}</span>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div class="p-4 rounded-lg border border-border">
              <span class="ds-stat-label">策略包版本</span>
              <p class="text-sm font-bold text-fg font-mono mt-1">{{ policyStatus.policyPack }}</p>
            </div>
            <div class="p-4 rounded-lg border border-border">
              <span class="ds-stat-label">生效时间</span>
              <p class="text-sm font-bold text-fg mt-1">{{ policyStatus.appliedAt }}</p>
            </div>
            <div class="p-4 rounded-lg border border-border">
              <span class="ds-stat-label">最近扫描</span>
              <p class="text-sm font-bold text-fg mt-1">{{ policyStatus.lastScan }}</p>
            </div>
          </div>

          <h4 class="ds-stat-label mb-3">强制下发项</h4>
          <div class="rounded-lg border border-border overflow-hidden">
            <table class="w-full text-left text-xs">
              <thead class="bg-surface-2">
                <tr class="text-fg-3">
                  <th class="px-4 py-3 font-semibold">配置项</th>
                  <th class="px-4 py-3 font-semibold">当前取值</th>
                  <th class="px-4 py-3 font-semibold">状态</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-border">
                <tr v-for="e in enforcedItems" :key="e.label">
                  <td class="px-4 py-3 text-fg-2">{{ e.label }}</td>
                  <td class="px-4 py-3 text-fg font-medium">{{ e.value }}</td>
                  <td class="px-4 py-3">
                    <span class="ds-badge" :class="e.locked ? 'ds-badge-warning' : ''">
                      <span v-if="e.locked" class="material-icons-round" style="font-size:12px;margin-right:3px;">lock</span>
                      {{ e.locked ? '企业强制 · 不可修改' : '可修改' }}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- 扫描分支（企业策略决定，本层级只读展示） -->
        <div class="ds-card p-6">
          <div class="flex items-start justify-between gap-4 mb-5">
            <div>
              <h3 class="text-sm font-semibold text-fg mb-1">扫描分支</h3>
              <p class="text-xs text-fg-3">由企业策略包决定，本层级不可修改。决定哪些提交会被打包送给检测引擎。</p>
            </div>
            <span class="ds-badge" :class="branchConfig.mode === 'default' ? 'ds-badge-primary' : ''">
              {{ branchConfig.modeLabel }}
            </span>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5">
            <div class="p-4 rounded-lg border border-border">
              <span class="ds-stat-label">本仓库默认分支</span>
              <p class="text-sm font-bold text-fg font-mono mt-1 flex items-center gap-1.5">
                <span class="material-icons-round text-fg-3" style="font-size:15px;">call_split</span>
                {{ branchConfig.defaultBranch }}
              </p>
            </div>
            <div class="p-4 rounded-lg border border-border">
              <span class="ds-stat-label">本次扫描的 ref</span>
              <p class="text-sm font-bold text-fg font-mono mt-1 break-all">{{ branchConfig.scannedRef }}</p>
            </div>
            <div class="p-4 rounded-lg border border-border">
              <span class="ds-stat-label">额外扫描分支</span>
              <p class="text-sm font-bold text-fg font-mono mt-1">
                {{ branchConfig.extraBranches.length ? branchConfig.extraBranches.join('、') : '—' }}
              </p>
            </div>
          </div>

          <div class="ds-alert ds-alert-info">
            <span class="material-icons-round mt-0.5" style="font-size:18px;">info</span>
            <div class="flex-1">
              <span class="ds-alert-body">{{ branchConfig.note }}</span>
            </div>
          </div>
        </div>

        <div class="ds-card p-6">
          <h3 class="text-sm font-semibold text-fg mb-1">扫描项开关</h3>
          <p class="text-xs text-fg-3 mb-5">四类检测能力的启用状态。带锁的项为企业安全底线，永久强制开启。</p>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div
              v-for="s in scanItems"
              :key="s.code"
              class="flex items-center gap-3 p-3 rounded-lg border border-border"
            >
              <span class="material-icons-round" :class="s.enabled ? 'text-success' : 'text-fg-3'" style="font-size:18px;">
                {{ s.enabled ? 'check_circle' : 'radio_button_unchecked' }}
              </span>
              <div class="flex-1 min-w-0">
                <div class="flex items-center gap-2">
                  <span class="text-sm font-medium text-fg">{{ s.label }}</span>
                  <span v-if="s.locked" class="material-icons-round text-warning" style="font-size:14px;" title="安全底线 · 不可关闭">lock</span>
                </div>
                <p class="text-xs text-fg-3 mt-0.5">{{ s.desc }}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 漏洞详情抽屉（仓库安全页 CVE Tab 的「详情」） -->
    <CveDetailDrawer
      :show="showCveDrawer"
      :cve-data="cveDrawerData"
      @close="showCveDrawer = false"
    />

    <!-- 统一告警详情抽屉（恶意代码） -->
    <AlertDetailDrawer
      :show="showAlertDrawer"
      :alert="alertDrawerData"
      @close="showAlertDrawer = false"
    />
  </div>
</template>

<script>
import RepositorySecurity from './RepositorySecurity.vue'
import ScanRecords from './ScanRecords.vue'
import IssueList from './IssueList.vue'
import PullRequestList from './PullRequestList.vue'
import CveDetailDrawer from './CveDetailDrawer.vue'
import AlertDetailDrawer from './AlertDetailDrawer.vue'
import { scanBranchModeMeta } from '../constants/security.js'

export default {
  name: 'RepoDetail',
  components: { RepositorySecurity, ScanRecords, IssueList, PullRequestList, CveDetailDrawer, AlertDetailDrawer },
  props: {
    repo: {
      type: Object,
      required: true
    },
    selectedView: {
      type: Object,
      default: () => ({ id: 'enterprise', label: '全企业视图 (Enterprise)', orgId: 'enterprise' })
    }
  },
  emits: ['back', 'rescan'],
  data() {
    return {
      activeTab: 'security',
      // 安全页签内的两级视图：overview（默认分支最新扫描）/ records（历次扫描记录）
      securityView: 'overview',
      defaultBranch: 'main',
      branches: [],
      commits: [],
      languages: [],
      pipelines: [],
      policyStatus: {},
      enforcedItems: [],
      scanItems: [],
      // 扫描分支（由企业策略包决定，本层级只读）
      branchConfig: {
        mode: 'default',
        modeLabel: '',
        defaultBranch: 'main',
        scannedRef: 'main',
        extraBranches: [],
        note: ''
      },
      // 抽屉状态
      showCveDrawer: false,
      cveDrawerData: {},
      showAlertDrawer: false,
      alertDrawerData: {}
    }
  },
  computed: {
    tabs() {
      return [
        { id: 'code', label: '代码', icon: 'code' },
        { id: 'issues', label: 'Issues', icon: 'bug_report' },
        { id: 'pulls', label: 'Pull Requests', icon: 'merge_type' },
        { id: 'pipelines', label: '流水线', icon: 'alt_route' },
        { id: 'security', label: '安全', icon: 'shield', count: this.repo.security.total },
        { id: 'settings', label: '设置', icon: 'settings' }
      ]
    },
    scannedCommitCount() {
      return this.commits.filter(c => c.scanned).length
    },
    riskSummaryClass() {
      const s = this.repo.security
      if (s.malicious || s.critical) return 'border-danger/30 bg-danger-soft'
      if (s.high || s.total) return 'border-warning/30 bg-warning-soft'
      return 'border-success/30 bg-success-soft'
    },
    riskSummaryIcon() {
      const s = this.repo.security
      if (s.malicious || s.critical) return 'gpp_bad'
      if (s.high || s.total) return 'warning'
      return 'verified_user'
    },
    riskSummaryIconColor() {
      const s = this.repo.security
      if (s.malicious || s.critical) return 'text-danger'
      if (s.high || s.total) return 'text-warning'
      return 'text-success'
    },
    riskSummaryText() {
      const s = this.repo.security
      if (s.malicious) return '检出恶意代码，已阻断发布'
      if (s.critical) return '存在超危风险，需优先处理'
      if (s.total) return '存在待处理风险'
      return '安全状态良好'
    }
  },
  watch: {
    repo: {
      handler() {
        this.activeTab = 'security'
        this.loadRepoDetail()
      },
      deep: true
    }
  },
  created() {
    this.loadRepoDetail()
  },
  methods: {
    // 按仓库装载附属数据（原型内静态数据，接后端时按 repo.id 取）
    loadRepoDetail() {
      this.defaultBranch = 'main'
      this.branches = ['main', 'release/2.43', 'feature/pair-scope']
      this.commits = [
        { sha: 'e403dec', message: 'fix(device-pair): forward caller scopes into approval check', author: '张伟', at: '2 小时前', scanned: true },
        { sha: '9b1a4f2', message: 'chore: bump spring-messaging to 4.3.7.RELEASE', author: '李娜', at: '昨天', scanned: true },
        { sha: '3c7d8e1', message: 'feat: add network health check with ping fallback', author: '陈静', at: '3 天前', scanned: true },
        { sha: 'a5f29b0', message: 'docs: update README build instructions', author: '王强', at: '5 天前', scanned: false }
      ]
      this.languages = [
        { name: 'Java', percent: 78, barClass: 'bg-warning' },
        { name: 'Shell', percent: 14, barClass: 'bg-success' },
        { name: 'Other', percent: 8, barClass: 'bg-primary' }
      ]
      this.pipelines = [
        { id: '#10241', branch: 'main', actor: '张伟', status: 'success', gate: 'PASSED', policyPack: 'enterprise-2026.09', duration: '3m 12s' },
        { id: '#10238', branch: 'release/2.43', actor: '李娜', status: 'failed', gate: 'FAILED', policyPack: 'enterprise-2026.09', duration: '2m 47s' },
        { id: '#10230', branch: 'main', actor: '陈静', status: 'success', gate: 'PASSED', policyPack: 'enterprise-2026.09', duration: '3m 05s' }
      ]
      if (this.repo.security.malicious || this.repo.security.critical) {
        this.policyStatus = {
          label: '被覆盖', badge: 'ds-badge-warning',
          policyPack: 'enterprise-2026.09', appliedAt: '2026-09-01 10:00', lastScan: `${this.repo.updatedAt}`
        }
      } else {
        this.policyStatus = {
          label: '已应用', badge: 'ds-badge-success',
          policyPack: 'enterprise-2026.09', appliedAt: '2026-09-01 10:00', lastScan: `${this.repo.updatedAt}`
        }
      }
      this.enforcedItems = [
        { label: '扫描项开关', value: '六项全开', locked: true },
        { label: '门禁档位', value: '超危/高危=阻断，中危=建议', locked: true },
        { label: '扫描范围', value: '全部仓库', locked: false },
        { label: '扫描频率', value: '每周全量', locked: false },
        { label: '处置期限', value: '超危 7 / 高危 30 / 中危 90 / 低危 180 天', locked: true },
        { label: '恶意代码检测', value: '强制开启', locked: true }
      ]
      this.scanItems = [
        { code: 'vuln', label: '已知安全漏洞检测', desc: 'CVE 漏洞扫描、依赖项安全审查', enabled: true, locked: false },
        { code: 'sca', label: 'SCA 成分分析', desc: '组件识别、SBOM 生成、依赖树', enabled: true, locked: false },
        { code: 'malicious', label: '恶意代码检测', desc: '投毒、后门、木马下载执行', enabled: true, locked: true },
        { code: 'license', label: '许可证合规检查', desc: '许可证兼容性、版权声明', enabled: true, locked: false }
      ]
      // 扫描分支：读企业策略包的扫描分支配置，本仓库只读展示结果
      const mode = 'default'
      this.branchConfig = {
        mode,
        modeLabel: scanBranchModeMeta(mode).label,
        defaultBranch: this.defaultBranch,
        scannedRef: this.defaultBranch,
        extraBranches: [],
        note: mode === 'default'
          ? `企业策略为「跟随仓库默认分支」，故按本仓库的默认分支 ${this.defaultBranch} 扫描。仓库改默认分支时会自动跟随，无需逐仓库维护。MR 门禁与发布门禁不受此配置影响：它们按事件取 ref——MR 取合并结果、发布取打的 Tag。`
          : '企业策略为「指定扫描分支」，统一扫描企业指定的分支，本仓库不可修改。MR 门禁与发布门禁不受此配置影响：它们按事件取 ref——MR 取合并结果、发布取打的 Tag。'
      }
    },
    // 仓库安全页 CVE Tab 的「详情」：打开漏洞详情抽屉。
    // 引擎字段（severity / score / cvssVersion / publishedAt / cwe / vulnName 等）已在
    // RepositorySecurity 的 vulnerabilities 里，这里补上详情抽屉需要的展示字段。
    handleOpenCve(v) {
      // `affected` 形如 "spring-messaging @ 4.3.7.RELEASE"，拆出包名与当前版本
      const [pkgRaw, verRaw] = String(v.affected || '').split('@')
      const packageName = (pkgRaw || '').trim()
      const currentVersion = (verRaw || '').trim()
      this.cveDrawerData = {
        id: v.cveId,
        publishedAt: v.publishedAt,
        cwe: v.cweId,
        vulnName: v.vulnName || '',
        severity: ({ 超危: 'critical', 高危: 'high', 中危: 'medium', 低危: 'low' })[v.severity] || 'medium',
        affectedComponents: v.affected ? [{ name: packageName, depth: '' }] : [],
        // 修复字段：决定抽屉底部是否出现「创建修复 MR」
        affected: packageName,
        currentVersion,
        fixedVersion: v.fixedVersion || '',
        repo: this.repo.name,
        defaultBranch: this.defaultBranch,
        manifestFile: this.manifestFor(v.ecosystem)
      }
      this.showCveDrawer = true
    },
    // 按包生态推断依赖清单文件名（自动修复要改的就是这个文件）
    manifestFor(ecosystem) {
      return {
        maven: 'pom.xml',
        npm: 'package.json',
        gradle: 'build.gradle',
        pip: 'requirements.txt',
        go: 'go.mod',
        cargo: 'Cargo.toml'
      }[ecosystem] || 'package.json'
    },
    // 恶意代码 Tab 的「详情」：打开统一告警抽屉（文件基本信息 / 威胁内容 / 关键日志）
    handleOpenMalicious(m) {
      this.alertDrawerData = {
        type: 'malicious',
        title: m.ref,
        repo: m.repo,
        refType: m.refType,
        ref: m.ref,
        fileName: m.fileName,
        originalFileName: m.originalFileName,
        maliciousCategory: m.maliciousCategory,
        maliciousType: m.maliciousType,
        maliciousSubType: m.maliciousSubType,
        threatLevel: m.threatLevel,
        confidence: m.confidence,
        detectResult: m.detectResult,
        criticalLog: m.criticalLog,
        state: 'open',
        org: this.repo.owner
      }
      this.showAlertDrawer = true
    }
  }
}
</script>
