<template>
  <div class="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
    <!-- Header -->
    <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-6 mb-8">
      <div class="space-y-4">
        <div class="flex items-center gap-4">
          <ViewSelector :selected-view="selectedView" @change="$emit('view-change', $event)" />
          <div class="w-px h-8 bg-border"></div>
          <h1 class="ds-section-title" style="margin-bottom:0">安全总览</h1>
        </div>
        <p class="text-sm text-fg-2 font-medium max-w-2xl">
          实时监控企业代码资产的安全水位与处置效能。所有 KPI 可点击下钻。
        </p>
      </div>
      <div class="flex items-center gap-3">
        <select v-model="period" class="ds-input w-32">
          <option value="7d">近 7 天</option>
          <option value="30d">近 30 天</option>
          <option value="90d">近 90 天</option>
        </select>
        <button class="ds-btn ds-btn-primary" @click="$emit('navigate', 'policy')">
          <span class="material-icons-round">radar</span>
          扫描配置
        </button>
      </div>
    </div>

    <!-- Global Alerts -->
    <GlobalAlerts page-name="security-overview" />

    <!-- 6 KPI -->
    <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
      <!-- 安全评分 -->
      <div class="bg-slate-900 dark:bg-black rounded-xl p-8 text-white relative overflow-hidden shadow-2xl group transition-all hover:scale-[1.02]">
        <div class="absolute -right-10 -top-10 opacity-10 group-hover:opacity-20 transition-opacity">
          <span class="material-icons-round text-[180px]">shield</span>
        </div>
        <h3 class="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4">安全评分</h3>
        <div class="flex items-center gap-4 relative z-10">
          <span class="text-6xl font-black italic tracking-tighter ds-num">85</span>
          <div class="flex flex-col">
            <span class="text-emerald-400 text-xs font-black uppercase tracking-widest">B+ 等级</span>
            <span class="text-[10px] text-slate-500 font-bold mt-1 uppercase">良好</span>
          </div>
        </div>
        <div class="mt-8 w-full bg-slate-800 rounded-full h-2 overflow-hidden relative z-10">
          <div class="bg-emerald-500 h-full rounded-full transition-all duration-1000" style="width: 85%"></div>
        </div>
        <p class="text-[10px] text-slate-500 font-bold mt-4 leading-relaxed uppercase tracking-wider relative z-10">
          基于漏洞密度、恶意代码数、许可证风险与检测覆盖率综合计算
        </p>
      </div>

      <!-- 5 个 KPI 卡 -->
      <div
        v-for="stat in securityStats"
        :key="stat.label"
        class="ds-card p-6 flex flex-col transition-all hover:shadow-md cursor-pointer"
        @click="$emit('navigate', stat.action)"
      >
        <div class="flex items-center justify-between mb-4">
          <span class="ds-stat-label">{{ stat.label }}</span>
          <div class="w-10 h-10 rounded-xl flex items-center justify-center" :class="stat.iconBg">
            <span class="material-icons-round text-lg" :class="stat.iconColor">{{ stat.icon }}</span>
          </div>
        </div>
        <div class="flex items-baseline gap-2">
          <span class="ds-stat-value text-4xl">{{ stat.value }}</span>
          <span class="ds-stat-label">{{ stat.unit }}</span>
          <span
            v-if="stat.delta"
            class="ds-badge ml-auto"
            :class="stat.deltaBadge"
            :title="`近 ${periodLabel}新增 ${stat.delta} 项`"
          >新增 {{ stat.delta }}</span>
        </div>
        <p class="text-xs font-medium mt-3 leading-relaxed" :class="stat.descColor">{{ stat.description }}</p>
        <span class="text-xs font-medium text-primary-fg mt-auto pt-3 flex items-center gap-1">
          {{ stat.actionLabel }}
          <span class="material-icons-round" style="font-size:14px;">arrow_forward</span>
        </span>
      </div>
    </div>

    <!-- 检测动态（最新）+ 漏洞级别分布 -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <!-- 检测动态 -->
      <div class="lg:col-span-2 ds-card overflow-hidden">
        <div class="px-8 py-5 border-b border-border flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 class="text-base font-bold text-fg">检测动态（最新）</h3>
            <p class="text-xs text-fg-3 mt-1">漏洞 / 恶意代码 / 许可证的最近检出事件，近 {{ periodLabel }}</p>
          </div>
          <span class="ds-badge">共 {{ detectionFeed.length }} 条</span>
        </div>
        <div class="divide-y divide-border">
          <div
            v-for="(f, i) in detectionFeed"
            :key="i"
            class="px-8 py-4 flex items-center gap-4 hover:bg-surface-2 transition-colors cursor-pointer group"
            @click="$emit('navigate', f.action)"
          >
            <div class="w-9 h-9 rounded-lg flex items-center justify-center shrink-0" :class="f.iconBg">
              <span class="material-icons-round text-lg" :class="f.iconColor">{{ f.icon }}</span>
            </div>
            <div class="flex-1 min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <span class="ds-badge" :class="f.badge">{{ f.typeLabel }}</span>
                <span class="text-sm font-semibold text-fg font-mono truncate group-hover:text-primary-fg transition-colors">{{ f.title }}</span>
              </div>
              <p class="text-xs text-fg-3 mt-1 truncate" :title="f.subtitle">{{ f.subtitle }}</p>
            </div>
            <span class="text-xs text-fg-3 shrink-0 ds-num">{{ f.at }}</span>
          </div>
        </div>
      </div>

      <!-- 漏洞级别分布（环形图） -->
      <div class="ds-card p-8 flex flex-col">
        <div class="flex items-center justify-between mb-6">
          <div>
            <h3 class="text-base font-bold text-fg">漏洞级别分布</h3>
            <p class="text-xs text-fg-3 mt-1">全企业已知漏洞按级别</p>
          </div>
        </div>

        <!-- 环形图：各段用 stroke-dasharray 画弧，圆心显示总数 -->
        <div class="relative flex justify-center items-center mb-6">
          <svg class="w-40 h-40 -rotate-90" viewBox="0 0 160 160">
            <!-- 轨道 -->
            <circle
              cx="80" cy="80" :r="vulnDonutRadius"
              fill="transparent" stroke="currentColor"
              class="text-surface-2" stroke-width="18"
            ></circle>
            <!-- 各级别弧段 -->
            <circle
              v-for="s in vulnDonutSegments"
              :key="s.code"
              cx="80" cy="80" :r="vulnDonutRadius"
              fill="transparent" stroke="currentColor"
              :class="s.strokeClass" stroke-width="18"
              :stroke-dasharray="s.dashArray"
              :stroke-dashoffset="s.dashOffset"
            >
              <title>{{ s.label }}：{{ s.count }} 个 · {{ s.percent }}%</title>
            </circle>
          </svg>
          <div class="absolute inset-0 flex flex-col items-center justify-center">
            <span class="text-3xl font-black ds-num text-fg">{{ vulnLevelTotal }}</span>
            <span class="text-[10px] font-bold text-fg-3 uppercase tracking-widest">漏洞总数</span>
          </div>
        </div>

        <!-- 图例 -->
        <div class="space-y-3 flex-1">
          <div v-for="s in vulnLevelDistribution" :key="s.code" class="flex items-center gap-3">
            <span class="w-2.5 h-2.5 rounded-full shrink-0" :class="s.barColor"></span>
            <span class="text-sm font-medium text-fg flex-1">{{ s.label }}</span>
            <span class="text-sm font-bold ds-num" :class="s.textColor">{{ s.count }}</span>
            <span class="text-xs text-fg-3 ds-num w-10 text-right">{{ s.percent }}%</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 恶意代码检出 + 未处置告警趋势 -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <!-- 恶意代码检出（按手法） -->
      <div class="ds-card p-8 flex flex-col">
        <div class="flex items-center justify-between mb-6">
          <div>
            <h3 class="text-base font-bold text-fg">恶意代码检出</h3>
            <p class="text-xs text-fg-3 mt-1">按恶意手法分组</p>
          </div>
          <span class="ds-badge ds-badge-danger">{{ maliciousTotal }} 项</span>
        </div>
        <div class="space-y-4 flex-1">
          <div
            v-for="m in maliciousByMethod"
            :key="m.method"
            class="flex items-center justify-between gap-3 cursor-pointer group"
            @click="$emit('navigate', 'malicious')"
          >
            <div class="flex items-center gap-2.5 min-w-0">
              <span class="w-2.5 h-2.5 rounded-full shrink-0" :class="m.dot"></span>
              <div class="min-w-0">
                <p class="text-sm font-medium text-fg truncate group-hover:text-primary-fg transition-colors">{{ m.method }}</p>
                <p class="text-xs text-fg-3 truncate">{{ m.project }}</p>
              </div>
            </div>
            <div class="flex items-center gap-2 shrink-0">
              <span class="ds-badge" :class="m.badge">{{ m.level }}</span>
              <span class="text-lg font-bold ds-num text-fg">{{ m.count }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 未处置告警趋势 -->
      <div class="lg:col-span-2 ds-card p-8 flex flex-col">
        <div class="flex items-center justify-between mb-8">
          <div>
            <h3 class="text-base font-bold text-fg">未处置告警趋势</h3>
            <p class="text-xs text-fg-3 mt-1">按严重度分组，近 {{ periodLabel }}</p>
          </div>
          <div class="flex flex-wrap items-center gap-4">
            <div v-for="s in severities" :key="s.code" class="flex items-center gap-2">
              <span class="w-2.5 h-2.5 rounded-full" :class="sevDot(s.code)"></span>
              <span class="text-xs font-medium text-fg-2">{{ s.label }}</span>
            </div>
          </div>
        </div>

        <div class="flex items-end justify-between gap-3 h-56 px-2">
          <div v-for="d in openTrend" :key="d.date" class="flex-1 flex flex-col items-center gap-3 h-full justify-end group">
            <div class="w-full flex flex-col justify-end h-full rounded-t overflow-hidden">
              <div class="w-full bg-danger transition-all" :style="{ height: (d.critical / maxOpen * 100) + '%' }" :title="'超危 ' + d.critical"></div>
              <div class="w-full bg-warning transition-all" :style="{ height: (d.high / maxOpen * 100) + '%' }" :title="'高危 ' + d.high"></div>
              <div class="w-full bg-primary transition-all" :style="{ height: (d.medium / maxOpen * 100) + '%' }" :title="'中危 ' + d.medium"></div>
              <div class="w-full bg-info transition-all" :style="{ height: (d.low / maxOpen * 100) + '%' }" :title="'低危 ' + d.low"></div>
            </div>
            <span class="text-xs text-fg-3 ds-num">{{ d.date }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 告警状态 -->
    <div class="ds-card p-8">
      <div class="flex items-center justify-between mb-6">
        <div>
          <h3 class="text-base font-bold text-fg">告警状态</h3>
          <p class="text-xs text-fg-3 mt-1">期末快照</p>
        </div>
      </div>
      <div class="grid grid-cols-2 md:grid-cols-4 gap-5">
        <div v-for="m in detectionMetrics" :key="m.label" class="flex items-center gap-3">
          <div class="w-9 h-9 rounded-lg flex items-center justify-center shrink-0" :class="m.iconBg">
            <span class="material-icons-round text-lg" :class="m.iconColor">{{ m.icon }}</span>
          </div>
          <div class="min-w-0">
            <p class="text-xl font-bold ds-num" :class="m.valueClass">{{ m.value }}</p>
            <p class="text-xs text-fg-3 truncate">{{ m.label }}</p>
          </div>
        </div>
      </div>
    </div>

    <!-- 告警流入流出 + 跨组织处置对比 -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <!-- 流入流出 -->
      <div class="ds-card p-8">
        <div class="flex items-center justify-between mb-8">
          <div>
            <h3 class="text-base font-bold text-fg">告警流入流出</h3>
            <p class="text-xs text-fg-3 mt-1">新增 / 关闭 / 净差值</p>
          </div>
          <div class="flex items-center gap-4">
            <div class="flex items-center gap-2">
              <span class="w-2.5 h-2.5 rounded-full bg-danger"></span>
              <span class="text-xs font-medium text-fg-2">新增</span>
            </div>
            <div class="flex items-center gap-2">
              <span class="w-2.5 h-2.5 rounded-full bg-success"></span>
              <span class="text-xs font-medium text-fg-2">关闭</span>
            </div>
          </div>
        </div>
        <div class="flex items-end justify-between gap-4 h-48 px-2">
          <div v-for="d in activity" :key="d.date" class="flex-1 flex flex-col items-center gap-3 h-full justify-end">
            <div class="w-full flex items-end gap-1 h-full">
              <div class="flex-1 rounded-t bg-danger/70" :style="{ height: (d.created / maxActivity * 100) + '%' }"></div>
              <div class="flex-1 rounded-t bg-success/70" :style="{ height: (d.closed / maxActivity * 100) + '%' }"></div>
            </div>
            <span class="text-xs text-fg-3 ds-num">{{ d.date }}</span>
          </div>
        </div>
        <div class="mt-6 pt-5 border-t border-border flex items-center gap-8">
          <div>
            <span class="ds-stat-label">期内新增</span>
            <p class="ds-stat-value text-xl mt-1">{{ activityTotals.created }}</p>
          </div>
          <div>
            <span class="ds-stat-label">期内关闭</span>
            <p class="ds-stat-value text-xl mt-1 text-success">{{ activityTotals.closed }}</p>
          </div>
          <div>
            <span class="ds-stat-label">净差值</span>
            <p class="ds-stat-value text-xl mt-1" :class="activityTotals.net <= 0 ? 'text-success' : 'text-danger'">
              {{ activityTotals.net > 0 ? '+' : '' }}{{ activityTotals.net }}
            </p>
          </div>
        </div>
      </div>

      <!-- 跨组织对比 -->
      <div class="ds-card p-8 flex flex-col">
        <div class="flex items-center justify-between mb-6">
          <div>
            <h3 class="text-base font-bold text-fg">跨组织处置对比</h3>
            <p class="text-xs text-fg-3 mt-1">按平均修复时长升序</p>
          </div>
        </div>

        <div class="space-y-4 flex-1">
          <div v-for="org in orgMetrics" :key="org.name">
            <div class="flex items-center justify-between mb-2">
              <span class="text-sm font-medium text-fg truncate">{{ org.name }}</span>
              <div class="flex items-center gap-3 shrink-0">
                <span class="text-xs text-fg-3 ds-num">{{ org.mttr }} 天</span>
                <span class="ds-badge" :class="resolveBadge(org.resolveRate)">{{ org.resolveRate }}%</span>
              </div>
            </div>
            <div class="ds-progress h-2">
              <div class="ds-progress-bar" :class="mttrBarClass(org.mttr)" :style="{ width: mttrPercent(org.mttr) + '%' }"></div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 拦截 vs 引入 + 门禁拦截 -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <!-- 拦截 vs 引入 -->
      <div class="ds-card p-8">
        <div class="flex items-center justify-between mb-8">
          <div>
            <h3 class="text-base font-bold text-fg">拦截 vs 引入</h3>
            <p class="text-xs text-fg-3 mt-1">在 MR 中被拦截的缺陷 vs 被引入的缺陷</p>
          </div>
          <div class="flex items-center gap-4">
            <div class="flex items-center gap-2">
              <span class="w-2.5 h-2.5 rounded-full bg-success"></span>
              <span class="text-xs font-medium text-fg-2">拦截</span>
            </div>
            <div class="flex items-center gap-2">
              <span class="w-2.5 h-2.5 rounded-full bg-danger"></span>
              <span class="text-xs font-medium text-fg-2">引入</span>
            </div>
          </div>
        </div>
        <div class="flex items-end justify-between gap-4 h-48 px-2">
          <div v-for="d in preventionTrend" :key="d.date" class="flex-1 flex flex-col items-center gap-3 h-full justify-end">
            <div class="w-full flex items-end gap-1 h-full">
              <div class="flex-1 rounded-t bg-success/70" :style="{ height: (d.prevented / maxPrevention * 100) + '%' }"></div>
              <div class="flex-1 rounded-t bg-danger/70" :style="{ height: (d.introduced / maxPrevention * 100) + '%' }"></div>
            </div>
            <span class="text-xs text-fg-3 ds-num">{{ d.date }}</span>
          </div>
        </div>
      </div>

      <!-- 门禁拦截统计 -->
      <div class="ds-card p-8 flex flex-col">
        <h3 class="text-base font-bold text-fg mb-1">门禁拦截</h3>
        <p class="text-xs text-fg-3 mb-6">期内统计</p>

        <div class="space-y-5 flex-1">
          <div v-for="g in gateStats" :key="g.label" class="flex items-center justify-between">
            <div class="flex items-center gap-2.5">
              <div class="w-9 h-9 rounded-lg flex items-center justify-center" :class="g.iconBg">
                <span class="material-icons-round text-lg" :class="g.iconColor">{{ g.icon }}</span>
              </div>
              <div>
                <p class="text-sm font-medium text-fg">{{ g.label }}</p>
                <p class="text-xs text-fg-3">{{ g.sub }}</p>
              </div>
            </div>
            <span class="text-2xl font-bold ds-num" :class="g.valueClass">{{ g.value }}</span>
          </div>
        </div>

        <button
          class="mt-6 w-full py-3 border border-border rounded-xl text-xs font-semibold text-fg-3 hover:bg-surface-2 transition-all hover:text-fg"
          @click="$emit('navigate', 'cve')"
        >
          查看被拦截的漏洞
        </button>
      </div>
    </div>

      <!-- 影响面 Top 榜 -->
      <div class="ds-card overflow-hidden">
        <div class="px-6 border-b border-border flex flex-wrap items-center justify-between gap-4">
          <div class="flex items-center gap-1">
            <button
              v-for="t in topTabs"
              :key="t.id"
              class="ds-nav-tab"
              :class="{ active: topTab === t.id }"
              @click="topTab = t.id"
            >
              {{ t.label }}
            </button>
          </div>
          <span class="text-xs text-fg-3">{{ topHint }}</span>
        </div>

        <div class="overflow-x-auto">
          <!-- 仓库榜：按未处置告警数排序 -->
          <table v-if="topTab === 'repo'" class="w-full text-left border-collapse">
            <thead>
              <tr class="text-xs font-semibold text-fg-3 uppercase tracking-wider border-b border-border bg-surface-2">
                <th class="px-6 py-4 w-12">#</th>
                <th class="px-6 py-4">仓库</th>
                <th class="px-6 py-4">未处置</th>
                <th class="px-6 py-4">超危</th>
                <th class="px-6 py-4">高危</th>
                <th class="px-6 py-4">中危</th>
                <th class="px-6 py-4">低危</th>
                <th class="px-6 py-4 text-right">操作</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-border">
              <tr v-for="(row, i) in topRepos" :key="row.name" class="hover:bg-surface-2 transition-colors">
                <td class="px-6 py-4">
                  <span class="text-sm font-bold text-fg-3 ds-num">{{ i + 1 }}</span>
                </td>
                <td class="px-6 py-4">
                  <div class="flex flex-col max-w-sm">
                    <span class="text-sm font-semibold text-fg font-mono truncate">{{ row.name }}</span>
                    <span v-if="row.org" class="text-xs text-fg-3 mt-0.5">{{ row.org }}</span>
                  </div>
                </td>
                <td class="px-6 py-4">
                  <span class="text-sm font-bold text-fg ds-num">{{ row.total }}</span>
                </td>
                <td class="px-6 py-4">
                  <span class="ds-badge ds-badge-danger ds-num">{{ row.critical }}</span>
                </td>
                <td class="px-6 py-4">
                  <span class="ds-badge ds-badge-warning ds-num">{{ row.high }}</span>
                </td>
                <td class="px-6 py-4">
                  <span class="ds-badge ds-badge-primary ds-num">{{ row.medium }}</span>
                </td>
                <td class="px-6 py-4">
                  <span class="ds-badge ds-num">{{ row.low }}</span>
                </td>
                <td class="px-6 py-4 text-right">
                  <button class="ds-link text-xs whitespace-nowrap" @click="openTopDetail">查看明细</button>
                </td>
              </tr>
            </tbody>
          </table>

          <!-- 漏洞公告榜：最高的危险级别 + 最新的发布 -->
          <table v-else-if="topTab === 'advisory'" class="w-full text-left border-collapse">
            <thead>
              <tr class="text-xs font-semibold text-fg-3 uppercase tracking-wider border-b border-border bg-surface-2">
                <th class="px-6 py-4 w-12">#</th>
                <th class="px-6 py-4">漏洞编号</th>
                <th class="px-6 py-4">漏洞级别</th>
                <th class="px-6 py-4">风险评分</th>
                <th class="px-6 py-4">发布时间</th>
                <th class="px-6 py-4">受影响项目</th>
                <th class="px-6 py-4 text-right">操作</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-border">
              <tr v-for="(row, i) in topAdvisories" :key="row.id" class="hover:bg-surface-2 transition-colors">
                <td class="px-6 py-4">
                  <span class="text-sm font-bold text-fg-3 ds-num">{{ i + 1 }}</span>
                </td>
                <td class="px-6 py-4">
                  <span class="text-sm font-semibold text-fg font-mono">{{ row.id }}</span>
                </td>
                <td class="px-6 py-4">
                  <span class="ds-badge" :class="sevMeta(row.severity).badge">{{ sevMeta(row.severity).label }}</span>
                </td>
                <td class="px-6 py-4">
                  <span class="text-sm font-bold text-fg ds-num">{{ row.score }}</span>
                  <span class="text-xs text-fg-3 ml-1.5">{{ row.cvssVersion }}</span>
                </td>
                <td class="px-6 py-4">
                  <span class="text-xs text-fg-2 ds-num">{{ row.publishedAt }}</span>
                </td>
                <td class="px-6 py-4">
                  <span class="text-xs text-fg-2 ds-num">{{ row.projectCount }}</span>
                  <span class="text-xs text-fg-3 ml-1">个项目</span>
                </td>
                <td class="px-6 py-4 text-right">
                  <button class="ds-link text-xs whitespace-nowrap" @click="openTopDetail">查看明细</button>
                </td>
              </tr>
            </tbody>
          </table>

          <!-- 恶意代码榜：最高的威胁等级 + 最新的检出 -->
          <table v-else class="w-full text-left border-collapse">
            <thead>
              <tr class="text-xs font-semibold text-fg-3 uppercase tracking-wider border-b border-border bg-surface-2">
                <th class="px-6 py-4 w-12">#</th>
                <th class="px-6 py-4">项目</th>
                <th class="px-6 py-4">威胁等级</th>
                <th class="px-6 py-4">恶意手法</th>
                <th class="px-6 py-4">置信度</th>
                <th class="px-6 py-4">检出时间</th>
                <th class="px-6 py-4 text-right">操作</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-border">
              <tr v-for="(row, i) in topMalicious" :key="row.repo + row.ref" class="hover:bg-surface-2 transition-colors">
                <td class="px-6 py-4">
                  <span class="text-sm font-bold text-fg-3 ds-num">{{ i + 1 }}</span>
                </td>
                <td class="px-6 py-4">
                  <div class="flex items-center gap-2 max-w-sm">
                    <span class="text-sm font-semibold text-fg font-mono truncate">{{ row.repo }}</span>
                    <span class="ds-badge shrink-0" style="font-size:9px;padding:1px 6px;">{{ row.ref }}</span>
                  </div>
                </td>
                <td class="px-6 py-4">
                  <span class="ds-badge" :class="sevMeta(threatSeverity(row.threatLevel)).badge">{{ row.threatLevel }}</span>
                </td>
                <td class="px-6 py-4">
                  <span class="text-xs text-fg-2">{{ row.maliciousType }} · {{ row.subType }}</span>
                </td>
                <td class="px-6 py-4">
                  <span class="text-xs font-semibold text-fg-2">{{ row.confidence }}</span>
                </td>
                <td class="px-6 py-4">
                  <span class="text-xs text-fg-2 ds-num">{{ row.detectedAt }}</span>
                </td>
                <td class="px-6 py-4 text-right">
                  <button class="ds-link text-xs whitespace-nowrap" @click="openTopDetail">查看明细</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
  </div>
</template>

<script>
import ViewSelector from './ViewSelector.vue'
import GlobalAlerts from './GlobalAlerts.vue'
import { SEVERITIES, severityMeta, THREAT_LEVEL_TO_SEVERITY } from '../constants/security.js'

export default {
  name: 'SecurityOverview',
  components: {
    ViewSelector,
    GlobalAlerts
  },
  props: {
    selectedView: {
      type: Object,
      required: true
    }
  },
  emits: ['view-change', 'navigate'],
  data() {
    return {
      period: '30d',
      topTab: 'repo',
      severities: SEVERITIES,
      topTabs: [
        { id: 'repo', label: 'Top 10 仓库' },
        { id: 'advisory', label: 'Top 10 漏洞公告' },
        { id: 'malicious', label: 'Top 10 恶意代码' }
      ],
      securityStats: [
        {
          label: '已知漏洞',
          value: '15',
          unit: 'Issues',
          description: '超危 3 / 高危 4 / 中危 6 / 低危 2',
          descColor: 'text-danger',
          icon: 'bug_report',
          iconBg: 'bg-danger-soft',
          iconColor: 'text-danger',
          delta: 3,
          deltaBadge: 'ds-badge-danger',
          action: 'cve',
          actionLabel: '查看漏洞管理'
        },
        {
          label: '风险组件',
          value: '4',
          unit: 'Risky',
          description: '含超危 2 / 高危 1 / 中危 1',
          descColor: 'text-warning',
          icon: 'warning',
          iconBg: 'bg-warning-soft',
          iconColor: 'text-warning',
          delta: 1,
          deltaBadge: 'ds-badge-warning',
          action: 'sbom',
          actionLabel: '查看成分分析'
        },
        {
          label: '恶意代码',
          value: '1',
          unit: 'Findings',
          description: '严重级别，已自动阻断发布',
          descColor: 'text-danger',
          icon: 'gpp_bad',
          iconBg: 'bg-danger-soft',
          iconColor: 'text-danger',
          delta: 1,
          deltaBadge: 'ds-badge-danger',
          action: 'malicious',
          actionLabel: '进入应急处置'
        },
        {
          label: '许可证风险',
          value: '1',
          unit: 'Risks',
          description: '未批准 1 / 已批准 2',
          descColor: 'text-warning',
          icon: 'gavel',
          iconBg: 'bg-warning-soft',
          iconColor: 'text-warning',
          action: 'license',
          actionLabel: '查看许可证合规'
        },
        {
          label: '检测覆盖率',
          value: '98%',
          unit: 'Total',
          description: '56/58 仓库已完成检测',
          descColor: 'text-info',
          icon: 'verified_user',
          iconBg: 'bg-info-soft',
          iconColor: 'text-info',
          delta: 2,
          deltaBadge: 'ds-badge-primary',
          action: 'coverage',
          actionLabel: '查看覆盖率'
        }
      ],
      // 检测动态：漏洞 / 恶意代码 / 许可证的最近检出事件（全部来自本模块已有数据）
      detectionFeed: [
        {
          typeLabel: '恶意代码', title: 'activemq-artemis · 2.43.0', subtitle: 'Java · 恶意行为 · 木马下载执行 · 置信度高', at: '2026-09-20 10:27',
          icon: 'gpp_bad', iconBg: 'bg-danger-soft', iconColor: 'text-danger', badge: 'ds-badge-danger', action: 'malicious'
        },
        {
          typeLabel: '漏洞', title: 'CVE-2026-33579', subtitle: 'CVSS 9.9 · 超危 · 影响 3 个项目', at: '2026-09-20 10:27',
          icon: 'bug_report', iconBg: 'bg-danger-soft', iconColor: 'text-danger', badge: 'ds-badge-danger', action: 'cve'
        },
        {
          typeLabel: '许可证', title: 'Unidentified License', subtitle: '未批准 · 影响 internal-fork-utils', at: '2026-09-20 10:27',
          icon: 'gavel', iconBg: 'bg-warning-soft', iconColor: 'text-warning', badge: 'ds-badge-warning', action: 'license'
        },
        {
          typeLabel: '漏洞', title: 'CVE-2026-34512', subtitle: 'CVSS 8.1 · 高危 · 影响 2 个项目', at: '2026-09-18 09:15',
          icon: 'bug_report', iconBg: 'bg-warning-soft', iconColor: 'text-warning', badge: 'ds-badge-warning', action: 'cve'
        },
        {
          typeLabel: '恶意代码', title: 'k8s-operator-utils · v1.8.0', subtitle: 'Java · 恶意行为 · 命令调用执行 · 已判定误报', at: '2026-09-15 16:20',
          icon: 'gpp_bad', iconBg: 'bg-surface-2', iconColor: 'text-fg-3', badge: '', action: 'malicious'
        }
      ],
      // 恶意代码按手法分组（来自恶意代码栏目的检出结论）
      maliciousMethodData: [
        { method: '木马下载执行', project: 'activemq-artemis · 2.43.0', level: '中危', badge: 'ds-badge-warning', dot: 'bg-warning', count: 1 },
        { method: '凭据外泄', project: 'atomgit-ui · release/4.1', level: '高危', badge: 'ds-badge-danger', dot: 'bg-danger', count: 1 },
        { method: '命令调用执行', project: 'k8s-operator-utils · v1.8.0', level: '低危', badge: '', dot: 'bg-info', count: 1 }
      ],
      // 全企业漏洞级别分布（与漏洞管理栏目的口径一致）
      vulnLevelData: { critical: 3, high: 4, medium: 6, low: 2 },
      openTrend: [
        { date: '08-22', critical: 14, high: 32, medium: 48, low: 20 },
        { date: '08-26', critical: 13, high: 30, medium: 50, low: 19 },
        { date: '08-30', critical: 15, high: 34, medium: 52, low: 22 },
        { date: '09-03', critical: 14, high: 33, medium: 49, low: 20 },
        { date: '09-07', critical: 12, high: 30, medium: 46, low: 18 },
        { date: '09-11', critical: 13, high: 31, medium: 47, low: 19 },
        { date: '09-15', critical: 12, high: 29, medium: 45, low: 17 },
        { date: '09-20', critical: 12, high: 38, medium: 54, low: 20 }
      ],
      detectionMetrics: [
        { label: '未处置告警', value: '124', sub: '期末快照', icon: 'pending_actions', iconBg: 'bg-danger-soft', iconColor: 'text-danger', valueClass: 'text-danger' },
        { label: '平均存活时长', value: '18.5', sub: '天', icon: 'hourglass_bottom', iconBg: 'bg-warning-soft', iconColor: 'text-warning', valueClass: 'text-fg' },
        { label: '重新打开', value: '7', sub: '期内被重开', icon: 'replay', iconBg: 'bg-info-soft', iconColor: 'text-info', valueClass: 'text-fg' },
        { label: '超期未处置', value: '5', sub: '已按阶梯升级', icon: 'schedule', iconBg: 'bg-danger-soft', iconColor: 'text-danger', valueClass: 'text-danger' }
      ],
      topRepos: [
        { name: 'legacy-parser', org: 'Legacy Systems', total: 34, critical: 7, high: 12, medium: 11, low: 4 },
        { name: 'old-worker-node', org: 'Legacy Systems', total: 28, critical: 5, high: 10, medium: 9, low: 4 },
        { name: 'cloud-compute-engine', org: 'Cloud Services Team', total: 22, critical: 3, high: 8, medium: 8, low: 3 },
        { name: 'training-scripts-llm', org: 'AI & Data Intelligence', total: 19, critical: 2, high: 7, medium: 7, low: 3 },
        { name: 'atomgit-core', org: 'Core Platform Group', total: 16, critical: 2, high: 5, medium: 6, low: 3 },
        { name: 'terraform-modules', org: 'Infrastructure & SRE', total: 14, critical: 1, high: 5, medium: 5, low: 3 },
        { name: 'k8s-operator-utils', org: 'Infrastructure & SRE', total: 12, critical: 1, high: 4, medium: 5, low: 2 },
        { name: 'atomgit-ui', org: 'Core Platform Group', total: 11, critical: 0, high: 4, medium: 5, low: 2 },
        { name: 'serverless-v3', org: 'Cloud Services Team', total: 9, critical: 1, high: 3, medium: 4, low: 1 },
        { name: 'data-lake-connector', org: 'AI & Data Intelligence', total: 8, critical: 0, high: 3, medium: 4, low: 1 }
      ],
      // 漏洞公告榜：口径为「最高的危险级别 + 最新的发布」，数据取自漏洞管理栏目
      // （字段与 CveManagement 的 cveData 一致，避免两处数字对不上）
      topAdvisories: [
        { id: 'CVE-2026-33579', severity: 'critical', score: 9.9, cvssVersion: 'CVSS 3.1', publishedAt: '2026-03-31', projectCount: 3 },
        { id: 'CVE-2026-34512', severity: 'high', score: 8.1, cvssVersion: 'CVSS 3.1', publishedAt: '2026-04-10', projectCount: 3 },
        { id: 'CVE-2026-35625', severity: 'high', score: 7.8, cvssVersion: 'CVSS 3.1', publishedAt: '2026-04-10', projectCount: 2 },
        { id: 'CVE-2026-35629', severity: 'high', score: 7.4, cvssVersion: 'CVSS 3.1', publishedAt: '2026-04-10', projectCount: 2 },
        { id: 'CVE-2026-34426', severity: 'high', score: 7.3, cvssVersion: 'CVSS 3.1', publishedAt: '2026-04-03', projectCount: 2 },
        { id: 'CVE-2026-35623', severity: 'medium', score: 6.5, cvssVersion: 'CVSS 3.1', publishedAt: '2026-04-10', projectCount: 2 },
        { id: 'CVE-2026-35628', severity: 'medium', score: 6.5, cvssVersion: 'CVSS 3.1', publishedAt: '2026-04-10', projectCount: 1 },
        { id: 'CVE-2026-34511', severity: 'medium', score: 5.9, cvssVersion: 'CVSS 3.1', publishedAt: '2026-04-04', projectCount: 1 },
        { id: 'CVE-2026-35617', severity: 'medium', score: 5.4, cvssVersion: 'CVSS 3.1', publishedAt: '2026-04-10', projectCount: 1 },
        { id: 'CVE-2026-34425', severity: 'medium', score: 4.3, cvssVersion: 'CVSS 3.1', publishedAt: '2026-04-03', projectCount: 1 }
      ],
      // 恶意代码榜：口径为「最高的威胁等级 + 最新的检出」，数据取自恶意代码栏目
      topMalicious: [
        { repo: 'atomgit-ui', ref: 'release/4.1', threatLevel: '高危', maliciousType: '恶意行为', subType: '凭据外泄', confidence: '高', detectedAt: '2026-09-18 11:02' },
        { repo: 'activemq-artemis', ref: '2.43.0', threatLevel: '中危', maliciousType: '恶意行为', subType: '木马下载执行', confidence: '高', detectedAt: '2026-09-20 10:27' },
        { repo: 'k8s-operator-utils', ref: 'v1.8.0', threatLevel: '低危', maliciousType: '恶意行为', subType: '命令调用执行', confidence: '中', detectedAt: '2026-09-15 16:20' }
      ],
      activity: [
        { date: '08-22', created: 18, closed: 14 },
        { date: '08-26', created: 12, closed: 20 },
        { date: '08-30', created: 22, closed: 16 },
        { date: '09-03', created: 15, closed: 24 },
        { date: '09-07', created: 9, closed: 19 },
        { date: '09-11', created: 14, closed: 21 },
        { date: '09-15', created: 7, closed: 18 },
        { date: '09-20', created: 11, closed: 22 }
      ],
      orgMetrics: [
        { name: 'Core Platform Group', mttr: 6.2, resolveRate: 108 },
        { name: 'Frontend Platform', mttr: 8.5, resolveRate: 102 },
        { name: 'Infrastructure & SRE', mttr: 11.3, resolveRate: 96 },
        { name: 'Cloud Services Team', mttr: 15.8, resolveRate: 88 },
        { name: 'AI & Data Intelligence', mttr: 18.4, resolveRate: 82 },
        { name: 'Legacy Systems', mttr: 42.6, resolveRate: 54 }
      ],
      preventionTrend: [
        { date: '08-22', prevented: 12, introduced: 3 },
        { date: '08-26', prevented: 15, introduced: 2 },
        { date: '08-30', prevented: 11, introduced: 4 },
        { date: '09-03', prevented: 18, introduced: 1 },
        { date: '09-07', prevented: 14, introduced: 2 },
        { date: '09-11', prevented: 20, introduced: 1 },
        { date: '09-15', prevented: 16, introduced: 0 },
        { date: '09-20', prevented: 22, introduced: 1 }
      ],
      gateStats: [
        { label: '门禁阻断', value: '28', sub: '命中阻断策略', icon: 'block', iconBg: 'bg-danger-soft', iconColor: 'text-danger', valueClass: 'text-danger' },
        { label: 'MR 中修复', value: '58', sub: '合并前已修复', icon: 'check_circle', iconBg: 'bg-success-soft', iconColor: 'text-success', valueClass: 'text-success' },
        { label: 'MR 检查通过', value: '214', sub: '未引入新风险', icon: 'verified_user', iconBg: 'bg-info-soft', iconColor: 'text-info', valueClass: 'text-fg' },
        { label: '自动关闭', value: '9', sub: '按规则自动关闭', icon: 'auto_delete', iconBg: 'bg-info-soft', iconColor: 'text-info', valueClass: 'text-fg' }
      ]
    }
  },
  computed: {
    periodLabel() {
      return { '7d': '7 天', '30d': '30 天', '90d': '90 天' }[this.period] || '30 天'
    },
    maxOpen() {
      return Math.max(...this.openTrend.map(d => d.critical + d.high + d.medium + d.low), 1)
    },
    maxActivity() {
      return Math.max(...this.activity.flatMap(d => [d.created, d.closed]), 1)
    },
    maxPrevention() {
      return Math.max(...this.preventionTrend.flatMap(d => [d.prevented, d.introduced]), 1)
    },
    activityTotals() {
      const created = this.activity.reduce((s, d) => s + d.created, 0)
      const closed = this.activity.reduce((s, d) => s + d.closed, 0)
      return { created, closed, net: created - closed }
    },
    // 榜单排序口径提示（随当前榜切换）
    topHint() {
      return {
        repo: '按未处置告警数排序，取 Top 10',
        advisory: '按危险级别从高到低、同级按发布时间从新到旧',
        malicious: '按威胁等级从高到低、同级按检出时间从新到旧'
      }[this.topTab] || ''
    },
    // 全企业漏洞级别分布（超危 / 高危 / 中危 / 低危）
    vulnLevelDistribution() {
      const d = this.vulnLevelData
      const total = this.vulnLevelTotal || 1
      return [
        { code: 'critical', label: '超危', count: d.critical, barColor: 'bg-danger', textColor: 'text-danger' },
        { code: 'high', label: '高危', count: d.high, barColor: 'bg-warning', textColor: 'text-warning' },
        { code: 'medium', label: '中危', count: d.medium, barColor: 'bg-primary', textColor: 'text-primary-fg' },
        { code: 'low', label: '低危', count: d.low, barColor: 'bg-info', textColor: 'text-info' }
      ].map(s => ({ ...s, percent: Math.round(s.count / total * 100) }))
    },
    vulnLevelTotal() {
      const d = this.vulnLevelData
      return d.critical + d.high + d.medium + d.low
    },
    // 环形图半径（viewBox 160×160，圆心 80,80）
    vulnDonutRadius() {
      return 60
    },
    // 环形图分段：周长 = 2πr，每段用自己的长度 + 累计偏移画弧，拼成整圈
    vulnDonutSegments() {
      const C = 2 * Math.PI * this.vulnDonutRadius
      const total = this.vulnLevelTotal || 1
      const strokeClasses = {
        critical: 'text-danger',
        high: 'text-warning',
        medium: 'text-primary',
        low: 'text-info'
      }
      let accumulated = 0
      return this.vulnLevelDistribution
        .filter(s => s.count > 0)
        .map(s => {
          const len = s.count / total * C
          const seg = {
            code: s.code,
            label: s.label,
            count: s.count,
            percent: s.percent,
            strokeClass: strokeClasses[s.code] || 'text-fg-3',
            dashArray: `${len} ${C - len}`,
            dashOffset: -accumulated
          }
          accumulated += len
          return seg
        })
    },
    maliciousByMethod() {
      return this.maliciousMethodData
    },
    maliciousTotal() {
      return this.maliciousMethodData.reduce((s, m) => s + m.count, 0)
    }
  },
  methods: {
    // Top 榜「查看明细」：按当前榜类型跳到对应的跨仓库清单页
    openTopDetail() {
      const target = { repo: 'sbom', advisory: 'cve', malicious: 'malicious' }[this.topTab] || 'cve'
      this.$emit('navigate', target)
    },
    sevDot(code) {
      return { critical: 'bg-danger', high: 'bg-warning', medium: 'bg-primary', low: 'bg-info' }[code] || 'bg-fg-3'
    },
    // 漏洞级别元数据（超危 / 高危 / 中危 / 低危）
    sevMeta(code) {
      return severityMeta(code)
    },
    // 威胁等级（如「中危」）→ 内部 severity code，用于取徽章配色
    threatSeverity(level) {
      return THREAT_LEVEL_TO_SEVERITY[level] || 'medium'
    },
    mttrPercent(days) {
      return Math.min(100, Math.round(days / 45 * 100))
    },
    mttrBarClass(days) {
      if (days <= 10) return 'bg-success'
      if (days <= 20) return 'bg-warning'
      return 'bg-danger'
    },
    resolveBadge(rate) {
      if (rate >= 100) return 'ds-badge-success'
      if (rate >= 80) return 'ds-badge-warning'
      return 'ds-badge-danger'
    }
  }
}
</script>
