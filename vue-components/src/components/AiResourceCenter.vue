<template>
  <div class="flex flex-1 overflow-hidden bg-background-light dark:bg-background-dark">
    <aside class="w-64 flex-shrink-0 bg-surface-light dark:bg-surface-dark border-r border-border-light dark:border-border-dark hidden lg:block overflow-y-auto">
      <div class="py-8 px-4 space-y-8">
        <div>
          <h3 class="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4 px-3">AI 资源 · AI Assets</h3>
          <nav class="space-y-1.5">
            <a v-for="item in resourceItems" :key="item.id" href="#" @click.prevent="activeCategory = item.id" :class="[activeCategory === item.id ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-lg shadow-indigo-500/20' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800', 'flex items-center justify-between px-4 py-3 text-sm font-bold rounded-xl transition-all no-underline']">
              <span class="flex items-center"><span class="material-icons-round mr-3 text-lg">{{ item.icon }}</span>{{ item.name }}</span><span v-if="item.count" class="text-[10px] px-2 py-0.5 rounded-full" :class="activeCategory === item.id ? 'bg-white/20' : 'bg-slate-100 dark:bg-slate-700'">{{ item.count }}</span>
            </a>
          </nav>
        </div>
        <div>
          <h3 class="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4 px-3">访问治理 · Governance</h3>
          <nav class="space-y-1.5"><a v-for="item in governanceItems" :key="item.id" href="#" @click.prevent="activeCategory = item.id" :class="[activeCategory === item.id ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800', 'flex items-center px-4 py-3 text-sm font-bold rounded-xl no-underline']"><span class="material-icons-round mr-3 text-lg">{{ item.icon }}</span>{{ item.name }}</a></nav>
        </div>
      </div>
    </aside>

    <main class="flex-1 overflow-y-auto custom-scrollbar">
      <div class="lg:hidden p-4 pb-0"><select v-model="activeCategory" class="w-full rounded-xl border border-slate-200 bg-white dark:bg-slate-800 dark:border-slate-700 px-4 py-3 text-sm font-bold"><option v-for="item in mobileItems" :key="item.id" :value="item.id">{{ item.name }}</option></select></div>
      <div v-if="activeCategory === 'tokens'" class="max-w-[1920px] mx-auto p-8"><TokenManagement /></div>
      <div v-else class="max-w-[1920px] mx-auto p-8 space-y-8">
        <div v-if="notice" class="rounded-xl bg-violet-50 dark:bg-violet-900/20 px-4 py-3 text-sm font-bold text-violet-700 dark:text-violet-300">{{ notice }}</div>
        <header class="relative overflow-hidden rounded-3xl bg-slate-950 text-white px-9 py-8 shadow-xl">
          <div class="absolute -right-12 -top-20 w-80 h-80 rounded-full bg-violet-500/20 blur-3xl"></div><div class="absolute right-44 -bottom-24 w-64 h-64 rounded-full bg-blue-500/20 blur-3xl"></div>
          <div class="relative flex flex-col xl:flex-row xl:items-end justify-between gap-6"><div><div class="text-[10px] font-black text-violet-300 uppercase tracking-[0.25em] mb-3">Enterprise AI Control Plane</div><h1 class="text-3xl font-black text-white" style="margin-bottom: 8px; -webkit-text-fill-color: white; background: none;">{{ pageTitle }}</h1><p class="text-slate-300 font-medium max-w-3xl" style="margin-bottom: 0;">{{ pageDescription }}</p></div><button class="px-5 py-3 rounded-xl bg-white text-slate-900 text-xs font-black flex items-center gap-2 self-start" @click="notice = `${createLabel}流程已打开，可继续配置名称、权限范围和责任团队。`"><span class="material-icons-round text-base">add</span>{{ createLabel }}</button></div>
        </header>

        <section v-if="activeCategory === 'overview'" class="space-y-7">
          <div class="grid grid-cols-1 md:grid-cols-4 gap-5"><button v-for="item in overviewCards" :key="item.id" @click="activeCategory = item.id" class="text-left bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-6 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all"><div class="w-11 h-11 rounded-xl flex items-center justify-center" :class="item.color"><span class="material-icons-round">{{ item.icon }}</span></div><div class="text-3xl font-black text-slate-900 dark:text-white mt-5">{{ item.value }}</div><div class="text-sm font-black text-slate-700 dark:text-slate-200 mt-1">{{ item.label }}</div><div class="text-xs text-slate-400 mt-2">{{ item.note }}</div></button></div>
          <div class="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <div class="xl:col-span-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-7 shadow-sm"><div class="flex justify-between items-center mb-7"><h2 class="text-lg font-black" style="margin-bottom: 0;">AI 资源活跃度</h2><span class="text-xs text-slate-400">近 30 天</span></div><div class="grid grid-cols-7 gap-3 items-end h-44"><div v-for="bar in activityBars" :key="bar.label" class="flex flex-col items-center justify-end h-full gap-2"><div class="w-full max-w-14 rounded-t-xl bg-gradient-to-t from-indigo-600 to-violet-400" :style="{ height: bar.value + '%' }"></div><span class="text-[10px] text-slate-400">{{ bar.label }}</span></div></div></div>
            <div class="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-7 shadow-sm"><h2 class="text-lg font-black" style="margin-bottom: 20px;">治理待办</h2><div class="space-y-4"><div v-for="task in tasks" :key="task.title" class="p-4 bg-slate-50 dark:bg-slate-900/40 rounded-xl"><div class="flex items-start gap-3"><span class="material-icons-round text-amber-500 text-lg">{{ task.icon }}</span><div><div class="text-sm font-black text-slate-800 dark:text-white">{{ task.title }}</div><div class="text-xs text-slate-400 mt-1">{{ task.note }}</div></div></div></div></div></div>
          </div>
        </section>

        <section v-else-if="activeCategory !== 'policies'" class="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-sm overflow-hidden">
          <div class="px-6 py-5 border-b border-slate-200 dark:border-slate-700 flex flex-col md:flex-row md:items-center justify-between gap-4"><div class="relative"><span class="material-icons-round absolute left-3 top-2.5 text-slate-400 text-lg">search</span><input v-model="query" class="w-80 max-w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm" :placeholder="`搜索${pageTitle}`" /></div><div class="flex gap-2"><button class="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold">所有团队</button><button class="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold">状态</button></div></div>
          <div class="divide-y divide-slate-100 dark:divide-slate-700"><article v-for="item in filteredItems" :key="item.name" class="px-6 py-5 flex flex-col lg:flex-row lg:items-center gap-5 hover:bg-slate-50 dark:hover:bg-slate-700/30"><div class="w-11 h-11 rounded-xl bg-violet-50 dark:bg-violet-900/30 text-violet-600 flex items-center justify-center flex-shrink-0"><span class="material-icons-round">{{ currentIcon }}</span></div><div class="flex-1 min-w-0"><div class="flex items-center gap-3"><h3 class="text-base font-black truncate" style="margin-bottom: 0;">{{ item.name }}</h3><span class="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600 text-[10px] font-black">{{ item.status }}</span></div><p class="text-xs text-slate-500 mt-2" style="margin-bottom: 0;">{{ item.description }}</p></div><div class="grid grid-cols-2 md:grid-cols-3 gap-8 text-xs min-w-[360px]"><div><span class="block text-slate-400 mb-1">责任团队</span><strong>{{ item.owner }}</strong></div><div><span class="block text-slate-400 mb-1">{{ item.metricLabel }}</span><strong>{{ item.metric }}</strong></div><div><span class="block text-slate-400 mb-1">最近更新</span><strong>{{ item.updated }}</strong></div></div><button class="p-2 text-slate-400 hover:text-primary"><span class="material-icons-round">more_horiz</span></button></article></div>
        </section>

        <section v-else class="grid grid-cols-1 xl:grid-cols-2 gap-6"><div v-for="policy in policies" :key="policy.title" class="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-7 shadow-sm"><div class="flex justify-between"><span class="material-icons-round text-violet-600">{{ policy.icon }}</span><span class="text-[10px] font-black text-emerald-600 bg-emerald-50 rounded-full px-2.5 py-1">已启用</span></div><h3 class="text-lg font-black mt-5">{{ policy.title }}</h3><p class="text-sm text-slate-500">{{ policy.description }}</p><div class="mt-5 pt-5 border-t border-slate-100 dark:border-slate-700 text-xs font-bold text-slate-500">{{ policy.coverage }}</div></div></section>
      </div>
    </main>
  </div>
</template>

<script>
import TokenManagement from './TokenManagement.vue'

export default {
  name: 'AiResourceCenter', components: { TokenManagement },
  data() {
    return {
      activeCategory: 'overview', query: '', notice: '',
      resourceItems: [{ id: 'overview', name: 'AI 资源概览', icon: 'space_dashboard' }, { id: 'knowledge', name: '企业知识库', icon: 'library_books', count: 18 }, { id: 'skills', name: 'Skills 管理', icon: 'psychology', count: 42 }, { id: 'mcp', name: 'MCP 服务', icon: 'hub', count: 16 }],
      governanceItems: [{ id: 'tokens', name: 'Token 管理', icon: 'key' }, { id: 'policies', name: '访问与使用策略', icon: 'policy' }],
      overviewCards: [{ id: 'knowledge', label: '企业知识库', value: '18', note: '92.4 万条可检索文档', icon: 'library_books', color: 'bg-blue-50 text-blue-600' }, { id: 'skills', label: 'Skills', value: '42', note: '31 个已通过企业审核', icon: 'psychology', color: 'bg-violet-50 text-violet-600' }, { id: 'mcp', label: 'MCP 服务', value: '16', note: '14 个服务运行正常', icon: 'hub', color: 'bg-emerald-50 text-emerald-600' }, { id: 'tokens', label: '活跃 Token', value: '128', note: '9 个将于 30 天内到期', icon: 'key', color: 'bg-amber-50 text-amber-600' }],
      activityBars: [{ label: '一', value: 42 }, { label: '二', value: 58 }, { label: '三', value: 49 }, { label: '四', value: 76 }, { label: '五', value: 68 }, { label: '六', value: 31 }, { label: '日', value: 25 }],
      tasks: [{ title: '3 个 MCP 权限变更待审批', note: '涉及代码仓库与工单数据访问', icon: 'approval' }, { title: '9 个 Token 即将到期', note: '最早将在 7 天后失效', icon: 'schedule' }, { title: '2 个 Skill 存在高风险操作', note: '需要收紧默认执行权限', icon: 'warning' }],
      datasets: {
        knowledge: [{ name: '研发规范与安全基线', status: '正常', description: '聚合企业开发规范、安全制度与常见问题。', owner: '研发效能组', metricLabel: '文档数', metric: '12,480', updated: '20 分钟前' }, { name: '产品与客户知识', status: '正常', description: '用于客服和产品助手的授权产品知识。', owner: '产品运营组', metricLabel: '文档数', metric: '8,936', updated: '2 小时前' }, { name: '代码与 API 知识', status: '同步中', description: '从受权仓库、OpenAPI 文档和内部 Wiki 同步。', owner: 'AI 平台组', metricLabel: '文档数', metric: '31,205', updated: '5 小时前' }],
        skills: [{ name: 'PR 安全评审', status: '已发布', description: '检查代码变更的密钥、依赖与许可证风险。', owner: '安全工程组', metricLabel: '30 天调用', metric: '3,842', updated: '昨天' }, { name: '发版说明生成', status: '已发布', description: '基于合并记录和 Issue 生成结构化版本说明。', owner: 'DevOps 平台组', metricLabel: '30 天调用', metric: '1,276', updated: '3 天前' }, { name: '开源社区周报', status: '内测', description: '聚合流量、贡献者漏斗和响应时长生成运营周报。', owner: '开源运营组', metricLabel: '内测项目', metric: '6', updated: '4 天前' }],
        mcp: [{ name: 'AtomGit Repository MCP', status: '运行中', description: '在授权范围内读取仓库、Issue 和 Pull Request。', owner: '研发平台组', metricLabel: '月调用', metric: '86.2K', updated: '10 分钟前' }, { name: 'CI/CD Operations MCP', status: '运行中', description: '查询流水线、部署环境和 Runner 健康状态。', owner: 'DevOps 平台组', metricLabel: '月调用', metric: '34.8K', updated: '30 分钟前' }, { name: 'Enterprise Knowledge MCP', status: '维护中', description: '向企业 AI 应用提供带权限裁剪的知识检索。', owner: 'AI 平台组', metricLabel: '月调用', metric: '51.3K', updated: '2 小时前' }]
      },
      policies: [{ title: '最小权限授权', icon: 'admin_panel_settings', description: 'MCP、Skill 和 Token 均按组织、仓库与权限点进行授权。', coverage: '覆盖 100% 新建 AI 资源' }, { title: '人机操作边界', icon: 'approval', description: '写入仓库、触发流水线等高风险操作要求显式确认或审批。', coverage: '近 30 天拦截 28 次越权调用' }, { title: '敏感数据隔离', icon: 'lock', description: '知识检索继承源系统权限，敏感字段不进入模型上下文。', coverage: '18 个知识库均已启用' }, { title: '调用审计与限额', icon: 'query_stats', description: '记录主体、模型、工具、耗时与 Token 用量，并按团队配置限额。', coverage: '已接入企业审计日志流' }]
    }
  },
  computed: {
    mobileItems() { return [...this.resourceItems, ...this.governanceItems] },
    pageTitle() { return { overview: 'AI 资源概览', knowledge: '企业知识库', skills: 'Skills 管理', mcp: 'MCP 服务', policies: '访问与使用策略' }[this.activeCategory] },
    pageDescription() { return { overview: '统一管理企业 AI 所需的知识、能力、工具与机器凭据。', knowledge: '集中配置知识源、同步状态、可见范围与检索质量。', skills: '沉淀、审核和发布可被 AI 助手复用的企业工作流。', mcp: '统一注册 MCP 服务，控制工具权限、健康状态和调用证据。', policies: '对 AI 资源的访问、高风险操作、数据使用和成本进行统一治理。' }[this.activeCategory] },
    createLabel() { return { overview: '添加 AI 资源', knowledge: '新建知识库', skills: '创建 Skill', mcp: '注册 MCP 服务', policies: '新建策略' }[this.activeCategory] },
    currentIcon() { return { knowledge: 'library_books', skills: 'psychology', mcp: 'hub' }[this.activeCategory] },
    filteredItems() { return (this.datasets[this.activeCategory] || []).filter(item => `${item.name}${item.owner}${item.description}`.toLowerCase().includes(this.query.toLowerCase())) }
  }
}
</script>
