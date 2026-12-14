<template>
  <Teleport to="body">
    <div v-if="show" class="fixed inset-0 z-50 overflow-hidden">
      <div class="absolute inset-0 bg-slate-900/50 backdrop-blur-sm transition-opacity" @click="$emit('close')"></div>

      <div class="absolute inset-y-0 right-0 max-w-full flex">
        <div class="w-screen max-w-2xl transform transition ease-in-out duration-300 sm:duration-500" :class="show ? 'translate-x-0' : 'translate-x-full'">
          <div class="h-full flex flex-col bg-white dark:bg-background-dark shadow-xl overflow-hidden">
            <!-- Header -->
            <div class="px-6 py-5 border-b border-gray-200 dark:border-gray-700 flex items-start justify-between bg-white dark:bg-background-dark/95 backdrop-blur sticky top-0 z-10">
              <div class="flex items-start gap-5">
                <div :class="['size-14 rounded-xl flex items-center justify-center shrink-0 shadow-2xl', headerBg]">
                  <span class="material-icons-round text-3xl text-white">{{ headerIcon }}</span>
                </div>
                <div class="space-y-1.5 min-w-0">
                  <h2 class="text-xl font-black text-slate-900 dark:text-white tracking-tight break-all">{{ component.name }}</h2>
                  <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span class="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] font-mono opacity-70">{{ groupId }}</span>
                    <span class="w-1 h-1 rounded-full bg-slate-300"></span>
                    <span class="text-[10px] font-black text-primary uppercase tracking-widest">{{ component.version }}</span>
                  </div>
                </div>
              </div>
              <button class="text-slate-400 hover:text-slate-500 dark:hover:text-slate-300 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 p-1 transition-colors" @click="$emit('close')">
                <span class="material-icons-round text-2xl">close</span>
              </button>
            </div>

            <!-- Content -->
            <div class="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-8">
              <!-- 升级提示 -->
              <div v-if="hasRecommendation" class="rounded-xl bg-amber-50 dark:bg-amber-900/10 border border-amber-100 dark:border-amber-900/20 p-5 flex gap-4">
                <div class="size-8 rounded-lg bg-amber-500 flex items-center justify-center text-white shrink-0">
                  <span class="material-icons-round text-lg">upgrade</span>
                </div>
                <div>
                  <h4 class="text-sm font-black text-amber-800 dark:text-amber-300">存在可升级版本</h4>
                  <p class="text-[10px] text-amber-600 dark:text-amber-400 mt-1.5 font-bold leading-relaxed tracking-wide">
                    当前 {{ component.version }} → 推荐 {{ component.recommendedVersion }}。升级可消除对应已知漏洞。
                  </p>
                </div>
              </div>

              <!-- 组件清单字段（对齐 tosslib 输出） -->
              <section class="space-y-4">
                <h3 class="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">组件清单</h3>
                <div class="grid grid-cols-2 gap-4">
                  <div v-for="f in componentFields" :key="f.label" class="p-4 bg-slate-50 dark:bg-slate-900/50 rounded-2xl border border-slate-100 dark:border-slate-800 space-y-1">
                    <span class="text-[9px] font-black text-slate-400 uppercase tracking-widest block">{{ f.label }}</span>
                    <span class="text-sm font-black text-slate-900 dark:text-white font-mono break-all">{{ f.value }}</span>
                  </div>
                </div>
              </section>

              <!-- 漏洞信息（对齐 tosslib 输出） -->
              <section class="space-y-4">
                <div class="flex items-center justify-between">
                  <h3 class="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">关联漏洞</h3>
                  <span v-if="vulns.length" class="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                    {{ vulns.length }} 个关联漏洞
                  </span>
                </div>

                <!-- 漏洞分布四宫格 -->
                <div class="grid grid-cols-4 gap-3">
                  <div v-for="c in vulnCells" :key="c.key" class="p-3 rounded-xl border border-slate-100 dark:border-slate-800 text-center">
                    <span class="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1">{{ c.label }}</span>
                    <span class="text-lg font-black font-mono" :class="c.value ? c.textCls : 'text-slate-300 dark:text-slate-600'">{{ c.value }}</span>
                  </div>
                </div>

                <div v-if="vulns.length" class="space-y-4">
                  <div
                    v-for="v in vulns"
                    :key="v.cve"
                    class="p-5 bg-white dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800 rounded-2xl space-y-4"
                  >
                    <!-- 漏洞标题行 -->
                    <div class="flex flex-wrap justify-between items-start gap-2">
                      <span :class="['px-2.5 py-1 text-[9px] font-black rounded uppercase tracking-widest', v.severityClass]">
                        {{ v.severity }}
                      </span>
                      <a
                        v-if="v.reference"
                        :href="v.reference"
                        target="_blank"
                        rel="noopener"
                        class="text-[10px] font-black text-primary font-mono hover:underline flex items-center gap-1"
                      >
                        {{ v.cve }}
                        <span class="material-icons-round text-xs">open_in_new</span>
                      </a>
                      <span v-else class="text-[10px] font-black text-slate-400 font-mono">{{ v.cve }}</span>
                    </div>

                    <!-- 基本信息 -->
                    <div class="grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <span class="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-0.5">CWE 编号</span>
                        <span class="font-bold text-slate-700 dark:text-slate-300 font-mono">{{ v.cwe }}</span>
                      </div>
                      <div>
                        <span class="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-0.5">发布日期</span>
                        <span class="font-bold text-slate-700 dark:text-slate-300 font-mono">{{ v.publishedAt }}</span>
                      </div>
                      <div class="col-span-2">
                        <span class="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-0.5">CVSS 打分</span>
                        <span class="font-bold text-slate-700 dark:text-slate-300">{{ v.cvssText }}</span>
                      </div>
                    </div>

                    <!-- 安全向量 -->
                    <div v-if="v.vector && v.vector.length">
                      <span class="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-2">安全向量</span>
                      <div class="grid grid-cols-2 gap-2">
                        <div v-for="vec in v.vector" :key="vec.label" class="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                          <span class="text-[9px] text-slate-400 font-bold block">{{ vec.label }}</span>
                          <span class="text-xs font-black text-slate-800 dark:text-slate-200">{{ vec.value }}</span>
                        </div>
                      </div>
                    </div>

                    <!-- 简介 -->
                    <div v-if="v.description">
                      <span class="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5">简介</span>
                      <p class="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{{ v.description }}</p>
                    </div>

                    <!-- 附加信息 -->
                    <div v-if="v.extraInfo && v.extraInfo.length">
                      <span class="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5">附加信息</span>
                      <ul class="space-y-1">
                        <li v-for="(info, i) in v.extraInfo" :key="i" class="text-xs text-slate-500 dark:text-slate-400 leading-relaxed break-all">
                          {{ info }}
                        </li>
                      </ul>
                    </div>

                    <!-- 修复建议 -->
                    <div class="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                      <span class="text-[9px] font-black text-slate-400 uppercase tracking-[0.3em] block">修复建议</span>
                      <div class="grid grid-cols-2 gap-3">
                        <div class="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-900/30">
                          <span class="text-[9px] font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-widest block mb-0.5">补丁版本</span>
                          <span class="text-sm font-black text-emerald-700 dark:text-emerald-300 font-mono">{{ v.fixVersion }}</span>
                        </div>
                        <div class="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                          <span class="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-0.5">修复兼容性</span>
                          <span class="text-xs font-bold text-slate-700 dark:text-slate-300 leading-snug">{{ v.fixCompat }}</span>
                        </div>
                      </div>
                      <p class="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{{ v.fixAdvice }}</p>
                    </div>
                  </div>
                </div>

                <div v-else class="flex flex-col items-center justify-center py-10 opacity-40">
                  <span class="material-icons-round text-4xl mb-2 text-slate-400">verified_user</span>
                  <p class="text-[10px] font-black uppercase tracking-widest">该组件暂无已知安全漏洞</p>
                </div>
              </section>

              <!-- 关联受影响项目 -->
              <section class="space-y-4 pb-2">
                <div class="flex items-center justify-between">
                  <h3 class="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">引用该组件的项目</h3>
                  <span class="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                    {{ projects.length }} 个项目
                  </span>
                </div>

                <div v-if="projects.length" class="bg-white dark:bg-surface-dark border border-slate-100 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
                  <table class="w-full text-left text-sm">
                    <thead class="bg-slate-50 dark:bg-slate-900/50 text-[9px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 dark:border-slate-800">
                      <tr>
                        <th class="px-6 py-4">项目</th>
                        <th class="px-6 py-4">所属组织</th>
                      </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-50 dark:divide-slate-800">
                      <tr v-for="p in projects.slice(0, 3)" :key="p.org + '/' + p.name" class="hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors group/proj">
                        <td class="px-6 py-4">
                          <div class="flex items-center gap-3">
                            <div class="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 group-hover/proj:text-primary transition-colors">
                              <span class="material-icons-round text-sm">folder_open</span>
                            </div>
                            <span class="text-xs font-bold text-slate-900 dark:text-white group-hover/proj:text-primary transition-colors truncate max-w-[180px]">{{ p.name }}</span>
                          </div>
                        </td>
                        <td class="px-6 py-4">
                          <span class="text-[10px] font-bold text-slate-400">{{ p.org }}</span>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                  <button
                    v-if="projects.length > 3"
                    class="w-full px-6 py-3 text-[10px] font-black text-primary uppercase tracking-widest hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-all border-t border-slate-100 dark:border-slate-800 flex items-center justify-center gap-1"
                    @click="$emit('open-projects')"
                  >
                    查看全部 {{ projects.length }} 个项目
                    <span class="material-icons-round text-sm">open_in_new</span>
                  </button>
                </div>

                <div v-else class="flex flex-col items-center justify-center py-8 opacity-40">
                  <span class="material-icons-round text-4xl mb-2 text-slate-400">folder_off</span>
                  <p class="text-[10px] font-black uppercase tracking-widest">暂无项目引用该组件</p>
                </div>
              </section>
            </div>

            <!-- Footer -->
            <div class="p-6 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-background-dark/95 backdrop-blur z-10">
              <button class="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 text-[10px] font-black uppercase tracking-widest hover:bg-white dark:hover:bg-slate-700 transition-all active:scale-95 shadow-sm" @click="$emit('close')">
                关闭
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script>
export default {
  name: 'SbomDetailDrawer',
  props: {
    show: Boolean,
    component: {
      type: Object,
      required: true
    }
  },
  emits: ['close', 'open-projects'],
  computed: {
    projects() {
      return Array.isArray(this.component.projects) ? this.component.projects : []
    },
    // 兼容两种来源：组件清单行（有 vendor/ecosystem）与依赖树节点（仅有 name/version）
    groupId() {
      return this.component.groupId || this.component.vendor || this.component.packageName || '—'
    },
    vulns() {
      return Array.isArray(this.component.vulnerabilities) ? this.component.vulnerabilities : []
    },
    hasRecommendation() {
      return !!(this.component.recommendedVersion && this.component.recommendedVersion !== this.component.version)
    },
    headerBg() {
      const v = this.vulns
      if (v.some(x => x.severity === '超危')) return 'bg-rose-500'
      if (v.length) return 'bg-amber-500'
      return 'bg-emerald-500'
    },
    headerIcon() {
      const v = this.vulns
      if (v.some(x => x.severity === '超危')) return 'gpp_bad'
      if (v.length) return 'warning'
      return 'verified_user'
    },
    // 组件清单字段：严格对齐 tosslib「组件清单与 SBOM」输出
    componentFields() {
      const c = this.component
      const fields = [
        { label: '组件名称', value: c.name || '—' },
        { label: '供应商', value: c.vendor || '—' },
        { label: '生态', value: c.ecosystem || '—' },
        { label: '语言', value: c.language || '—' },
        { label: '包管理器', value: c.packageManager || '—' },
        { label: 'GroupID', value: c.groupId || '—' },
        { label: '当前版本', value: c.version || '—' },
        { label: '推荐版本', value: c.recommendedVersion || '—' },
        { label: '最新版本', value: c.latestVersion || c.recommendedVersion || '—' },
        { label: '发布时间', value: c.releaseDate || '—' },
        { label: '许可证', value: c.license || '—' }
      ]
      return fields.filter(f => f.value && f.value !== '—')
    },
    vulnCells() {
      const v = this.component.vuln || { critical: 0, high: 0, medium: 0, low: 0 }
      return [
        { key: 'c', label: '超危', value: v.critical || 0, textCls: 'text-rose-500' },
        { key: 'h', label: '高危', value: v.high || 0, textCls: 'text-amber-500' },
        { key: 'm', label: '中危', value: v.medium || 0, textCls: 'text-blue-500' },
        { key: 'l', label: '低危', value: v.low || 0, textCls: 'text-sky-400' }
      ]
    }
  }
}
</script>

<style scoped>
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
