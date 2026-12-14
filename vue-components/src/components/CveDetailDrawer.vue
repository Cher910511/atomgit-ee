<template>
  <Teleport to="body">
    <div v-if="show" class="fixed inset-0 z-50 overflow-hidden">
      <div class="absolute inset-0 bg-slate-900/50 backdrop-blur-sm transition-opacity" @click="$emit('close')"></div>

      <div class="absolute inset-y-0 right-0 max-w-full flex">
        <div class="w-screen max-w-2xl transform transition ease-in-out duration-300 sm:duration-500" :class="show ? 'translate-x-0' : 'translate-x-full'">
          <div class="h-full flex flex-col bg-white dark:bg-background-dark shadow-xl overflow-hidden">
            <!-- Header -->
            <div class="px-6 py-5 border-b border-gray-200 dark:border-gray-700 flex items-start justify-between bg-white dark:bg-background-dark/95 backdrop-blur sticky top-0 z-10">
              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-3 mb-1.5">
                  <h2 class="text-xl font-black text-slate-900 dark:text-white tracking-tighter font-mono">{{ cveData.id || '漏洞详情' }}</h2>
                </div>
                <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-bold text-slate-500">
                  <span v-if="cveData.cwe" class="flex items-center gap-1.5">
                    <span class="material-icons-outlined text-sm">bug_report</span>
                    {{ cveData.cwe }}
                  </span>
                  <span v-if="cveData.publishedAt" class="flex items-center gap-1.5">
                    <span class="material-icons-outlined text-sm">event</span>
                    发布时间：{{ cveData.publishedAt }}
                  </span>
                </div>
              </div>
              <button class="text-slate-400 hover:text-slate-500 dark:hover:text-slate-300 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 p-1 transition-colors shrink-0" @click="$emit('close')">
                <span class="material-icons-outlined text-2xl">close</span>
              </button>
            </div>

            <!-- Content -->
            <div class="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-8">
              <!-- 漏洞信息 -->
              <section class="space-y-4">
                <h3 class="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">漏洞信息</h3>

                <div>
                  <p class="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2">漏洞名称</p>
                  <p class="text-base font-black text-slate-900 dark:text-white leading-snug">{{ cveData.vulnName || '—' }}</p>
                </div>

                <div>
                  <p class="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2">关联漏洞编号</p>
                  <div v-if="relatedCveIds.length" class="flex flex-wrap gap-2">
                    <span v-for="r in relatedCveIds" :key="r" class="inline-flex items-center px-2.5 py-1 rounded-lg text-[10px] font-black font-mono bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">{{ r }}</span>
                  </div>
                  <p v-else class="text-sm text-slate-400">—</p>
                </div>

                <div v-if="cveData.description">
                  <p class="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2">简介</p>
                  <p class="text-sm leading-relaxed text-slate-600 dark:text-slate-300 font-medium bg-slate-50 dark:bg-slate-900/50 p-4 rounded-2xl border border-slate-100 dark:border-slate-800">
                    {{ descExpanded ? cveData.description : truncatedDescription }}
                  </p>
                  <button
                    v-if="descLong"
                    class="mt-2 text-[10px] font-black text-primary uppercase tracking-widest hover:underline"
                    @click="descExpanded = !descExpanded"
                  >
                    {{ descExpanded ? '收起' : '展开更多' }}
                  </button>
                </div>

                <div v-if="extraLinks.length">
                  <p class="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2">额外信息</p>
                  <ul class="space-y-1.5">
                    <li v-for="link in extraLinks" :key="link">
                      <a :href="link" target="_blank" rel="noopener" class="text-xs text-primary hover:underline break-all leading-relaxed">{{ link }}</a>
                    </li>
                  </ul>
                </div>

                <div>
                  <p class="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2">补丁链接</p>
                  <a v-if="cveData.patchLink" :href="cveData.patchLink" target="_blank" rel="noopener" class="text-xs text-primary hover:underline break-all">{{ cveData.patchLink }}</a>
                  <p v-else class="text-sm text-slate-400">—</p>
                </div>
              </section>

              <!-- 安全问题 -->
              <section v-if="securityAttrs.length" class="space-y-4">
                <h3 class="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">安全问题</h3>
                <div class="grid grid-cols-2 gap-4">
                  <div v-for="a in securityAttrs" :key="a.label" class="p-4 bg-slate-50 dark:bg-slate-900/50 rounded-2xl border border-slate-100 dark:border-slate-800">
                    <span class="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1">{{ a.label }}</span>
                    <span class="text-sm font-black text-slate-900 dark:text-white">{{ a.value }}</span>
                  </div>
                </div>
              </section>

              <!-- 影响的组件 -->
              <section v-if="affectedComponents.length" class="space-y-4 pb-4">
                <h3 class="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">影响的组件</h3>
                <div class="bg-white dark:bg-surface-dark border border-slate-100 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
                  <table class="w-full text-left text-sm">
                    <thead class="bg-slate-50 dark:bg-slate-900/50 text-[9px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 dark:border-slate-800">
                      <tr>
                        <th class="px-6 py-4">组件名</th>
                        <th class="px-6 py-4 text-right">深度</th>
                      </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-50 dark:divide-slate-800">
                      <tr v-for="c in affectedComponents" :key="c.name" class="hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors">
                        <td class="px-6 py-4">
                          <div class="flex items-center gap-3">
                            <div class="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
                              <span class="material-icons-round text-sm">inventory_2</span>
                            </div>
                            <span class="text-xs font-bold text-slate-900 dark:text-white font-mono break-all">{{ c.name }}</span>
                          </div>
                        </td>
                        <td class="px-6 py-4 text-right">
                          <span class="text-xs font-bold text-slate-400">{{ c.depth || '—' }}</span>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </section>
            </div>

            <!-- Footer -->
            <div class="p-6 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-background-dark/95 backdrop-blur z-10 flex flex-wrap gap-3">
              <button
                v-if="hasFix"
                class="flex-1 px-4 py-2.5 rounded-xl bg-primary text-white text-[10px] font-black uppercase tracking-widest hover:bg-primary-700 transition-all active:scale-95 shadow-sm flex items-center justify-center gap-2"
                @click="showFixMr = true"
              >
                <span class="material-icons-round text-sm">smart_toy</span>
                创建修复 MR
              </button>
              <button class="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 text-[10px] font-black uppercase tracking-widest hover:bg-white dark:hover:bg-slate-700 transition-all active:scale-95 shadow-sm" @click="$emit('close')">
                关闭
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </Teleport>

  <!-- 自动修复 MR 弹窗（与项目安全页共用同一个组件） -->
  <FixMrDialog
    :show="showFixMr"
    :fix="fixPayload"
    @close="showFixMr = false"
    @created="handleFixCreated"
  />
</template>

<script>
import FixMrDialog from './FixMrDialog.vue'

export default {
  name: 'CveDetailDrawer',
  components: { FixMrDialog },
  props: {
    show: Boolean,
    // 漏洞字段：id / cwe / publishedAt / vulnName / relatedCveIds / description /
    // extraLinks / patchLink / securityAttrs / affectedComponents
    // 修复字段（有则显示「创建修复 MR」）：fixedVersion / fixCompat / fixAdvice /
    // fixAdviceId / repo / defaultBranch / manifestFile / affected / severity
    cveData: {
      type: Object,
      required: true
    }
  },
  emits: ['close', 'fix-mr-created'],
  data() {
    return {
      descExpanded: false,
      showFixMr: false
    }
  },
  computed: {
    // 有已发布的修复版本才可自动生成 MR（与 GitHub「有补丁才开 PR」一致）
    hasFix() {
      return Boolean(this.cveData?.fixedVersion)
    },
    // 传给 FixMrDialog 的修复对象
    fixPayload() {
      const d = this.cveData || {}
      return {
        cveId: d.id,
        severityCode: d.severity,
        packageName: d.affectedComponents?.[0]?.name || d.affected || '',
        currentVersion: d.currentVersion || '',
        fixedVersion: d.fixedVersion || '',
        compat: d.fixCompat || '',
        advice: d.fixAdvice || '',
        adviceId: d.fixAdviceId || '',
        repo: d.repo || '',
        targetBranch: d.defaultBranch || 'main',
        manifestFile: d.manifestFile || '',
        versionChange: Boolean(d.currentVersion && d.fixedVersion)
      }
    },
    relatedCveIds() {
      const list = this.cveData?.relatedCveIds
      return Array.isArray(list) ? list.filter(Boolean) : []
    },
    extraLinks() {
      const list = this.cveData?.extraLinks
      return Array.isArray(list) ? list.filter(Boolean) : []
    },
    securityAttrs() {
      const list = this.cveData?.securityAttrs
      return Array.isArray(list) ? list.filter(a => a && a.value) : []
    },
    affectedComponents() {
      const list = this.cveData?.affectedComponents
      return Array.isArray(list) ? list.filter(Boolean) : []
    },
    descLong() {
      return (this.cveData?.description || '').length > 180
    },
    truncatedDescription() {
      const d = this.cveData?.description || ''
      return this.descLong ? d.slice(0, 180) + '…' : d
    }
  },
  watch: {
    // 切换漏洞时重置简介展开状态
    'cveData.id'() {
      this.descExpanded = false
    }
  },
  methods: {
    // 修复 MR 创建成功：向上抛给页面（真实实现由平台建分支并提交 MR）
    handleFixCreated(payload) {
      this.$emit('fix-mr-created', payload)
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
