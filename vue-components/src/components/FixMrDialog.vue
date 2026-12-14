<template>
  <Teleport to="body">
    <div v-if="show" class="fixed inset-0 z-[220] overflow-hidden">
      <div class="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" @click="$emit('close')"></div>

      <div class="absolute inset-y-0 right-0 max-w-full flex">
        <div class="w-screen max-w-2xl bg-surface shadow-xl flex flex-col">
          <!-- 头部 -->
          <div class="px-6 py-5 border-b border-border flex items-start justify-between gap-4 shrink-0">
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2 mb-2">
                <span class="ds-badge ds-badge-primary">
                  <span class="material-icons-round" style="font-size:13px;">smart_toy</span>
                  自动修复
                </span>
                <span v-if="severityLabel" class="ds-badge" :class="severityBadge">{{ severityLabel }}</span>
              </div>
              <h2 class="text-lg font-bold text-fg break-all">
                {{ created ? '修复 MR 已创建' : '创建修复 MR' }}
              </h2>
              <p class="text-xs text-fg-3 mt-1">
                {{ created ? '检测引擎会在复扫时确认修复结果，合并后本次告警自动置为已修复。' : '系统将自动建立修复分支、更新依赖清单，并提交合并请求供你审查。' }}
              </p>
            </div>
            <button class="ds-btn-icon shrink-0" @click="$emit('close')">
              <span class="material-icons-round">close</span>
            </button>
          </div>

          <!-- 内容 -->
          <div class="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-7">
            <!-- 修复方案 -->
            <section>
              <h3 class="ds-stat-label mb-3">修复方案</h3>
              <div class="ds-card p-4 space-y-3">
                <div class="flex items-center gap-3">
                  <span class="material-icons-round text-success" style="font-size:20px;">build_circle</span>
                  <span class="text-sm font-semibold text-fg">{{ fix.advice || '按建议版本升级依赖' }}</span>
                </div>
                <div class="space-y-2 text-xs">
                  <div v-if="packageName" class="flex gap-2">
                    <span class="text-fg-3 w-24 shrink-0">受影响依赖</span>
                    <span class="text-fg-2 font-mono font-semibold break-all">{{ packageName }}</span>
                  </div>
                  <div v-if="fix.versionChange" class="flex gap-2">
                    <span class="text-fg-3 w-24 shrink-0">版本变更</span>
                    <span class="font-mono">
                      <span class="text-fg-3">{{ currentVersion }}</span>
                      <span class="material-icons-round text-fg-3 align-middle mx-1" style="font-size:14px;">arrow_forward</span>
                      <span class="text-success font-semibold">{{ targetVersion }}</span>
                    </span>
                  </div>
                  <div v-if="fix.compat" class="flex gap-2">
                    <span class="text-fg-3 w-24 shrink-0">修复兼容性</span>
                    <span class="text-fg-2">{{ fix.compat }}</span>
                  </div>
                  <div v-if="fix.adviceId" class="flex gap-2">
                    <span class="text-fg-3 w-24 shrink-0">建议 ID</span>
                    <span class="text-fg-2 font-mono">{{ fix.adviceId }}</span>
                  </div>
                </div>
              </div>
            </section>

            <!-- 自动生成内容 -->
            <section>
              <h3 class="ds-stat-label mb-3">自动生成内容</h3>
              <div class="space-y-4">
                <div>
                  <p class="text-xs text-fg-3 mb-1.5">目标分支</p>
                  <div class="flex items-center gap-2">
                    <span class="material-icons-round text-fg-3" style="font-size:16px;">call_split</span>
                    <span class="text-sm font-mono font-semibold text-fg">{{ fix.targetBranch }}</span>
                    <span class="ds-badge ds-badge-primary" style="font-size:9px;padding:1px 6px;">默认分支</span>
                  </div>
                  <p class="text-xs text-fg-3 mt-1.5 leading-relaxed">
                    安全修复只对仓库默认分支建立 MR。其他分支要修，需自行同步或单独发起。
                  </p>
                </div>

                <div>
                  <p class="text-xs text-fg-3 mb-1.5">修复分支</p>
                  <div class="flex items-center gap-2 px-3 py-2 rounded-lg bg-surface-2 border border-border">
                    <span class="material-icons-round text-fg-3" style="font-size:16px;">account_tree</span>
                    <span class="text-xs font-mono text-fg-2 break-all">{{ branchName }}</span>
                  </div>
                </div>

                <div>
                  <p class="text-xs text-fg-3 mb-1.5">MR 标题</p>
                  <div class="px-3 py-2 rounded-lg bg-surface-2 border border-border">
                    <span class="text-xs font-semibold text-fg break-all">{{ mrTitle }}</span>
                  </div>
                </div>

                <!-- 变更预览 -->
                <div>
                  <p class="text-xs text-fg-3 mb-1.5">变更预览</p>
                  <div class="rounded-lg overflow-hidden border border-border">
                    <div class="px-3 py-2 bg-surface-2 border-b border-border flex items-center gap-2">
                      <span class="material-icons-round text-fg-3" style="font-size:15px;">description</span>
                      <span class="text-xs font-mono text-fg-2">{{ manifestFile }}</span>
                    </div>
                    <div class="p-3 bg-slate-900 text-xs font-mono space-y-0.5 overflow-x-auto">
                      <p v-for="(d, i) in diffLines" :key="i" :class="d.cls">{{ d.text }}</p>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <!-- 创建结果 -->
            <section v-if="created">
              <div class="ds-alert ds-alert-success">
                <span class="material-icons-round mt-0.5" style="font-size:18px;">check_circle</span>
                <div class="flex-1">
                  <span class="ds-alert-title">MR {{ createdMr.id }} 已创建</span>
                  <span class="ds-alert-body">
                    分支 <span class="font-mono">{{ branchName }}</span> 已推送。
                    <template v-if="!fix.autoMerge">
                      复扫确认修复后合并，本次告警会自动置为「已修复」。
                    </template>
                  </span>
                  <div class="flex flex-wrap gap-2 mt-3">
                    <span class="ds-badge ds-badge-primary">
                      <span class="material-icons-round" style="font-size:13px;">merge</span>
                      查看 MR
                    </span>
                    <span class="ds-badge">
                      <span class="material-icons-round" style="font-size:13px;">content_copy</span>
                      复制克隆命令
                    </span>
                  </div>
                  <p class="text-[10px] text-fg-3 mt-3 leading-relaxed">
                    想在本地修改？检出该修复分支即可（原型不提供真实命令）。
                  </p>
                </div>
              </div>
            </section>

            <!-- 说明：为什么不能自动修 -->
            <section v-else>
              <div class="ds-alert ds-alert-info">
                <span class="material-icons-round mt-0.5" style="font-size:18px;">info</span>
                <div class="flex-1">
                  <span class="ds-alert-title">这是「有补丁版本」才能自动修的</span>
                  <span class="ds-alert-body">
                    只有当该漏洞存在<span class="font-semibold text-fg">已发布的修复版本</span>时，系统才能自动生成 MR。若无修复版本，请按建议动作手工处置。
                  </span>
                </div>
              </div>
            </section>
          </div>

          <!-- 底部操作 -->
          <div class="px-6 py-4 border-t border-border flex flex-wrap items-center gap-3 shrink-0">
            <template v-if="!created">
              <button class="ds-btn ds-btn-primary" @click="confirmCreate">
                <span class="material-icons-round">merge</span>
                创建修复 MR
              </button>
              <button class="ds-btn ds-btn-ghost" @click="$emit('close')">取消</button>
            </template>
            <template v-else>
              <button class="ds-btn ds-btn-primary" @click="$emit('close')">完成</button>
            </template>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script>
import { severityMeta } from '../constants/security.js'

export default {
  name: 'FixMrDialog',
  props: {
    show: { type: Boolean, default: false },
    // 修复对象：
    // { cveId, severity, packageName, currentVersion, fixedVersion, compat,
    //   advice, adviceId, repo, defaultBranch, manifestFile, versionChange }
    fix: { type: Object, default: () => ({}) }
  },
  emits: ['close', 'created'],
  data() {
    return {
      created: false,
      createdMr: {}
    }
  },
  computed: {
    packageName() {
      return this.fix.packageName || ''
    },
    currentVersion() {
      return this.fix.currentVersion || '—'
    },
    targetVersion() {
      return this.fix.fixedVersion || '—'
    },
    severityLabel() {
      const code = this.fix.severityCode
      return code ? severityMeta(code).label : ''
    },
    severityBadge() {
      const code = this.fix.severityCode
      return code ? severityMeta(code).badge : ''
    },
    // 依赖清单文件名（按生态推断，缺省用 package.json）
    manifestFile() {
      return this.fix.manifestFile || 'package.json'
    },
    // 机器人风格的修复分支名（对齐 dependabot/<生态>/<包名>-<目标版本> 形态）
    branchName() {
      const pkg = (this.packageName.split('/').pop() || 'dependency').replace(/[^a-zA-Z0-9._-]/g, '-')
      const ver = String(this.targetVersion).replace(/[^a-zA-Z0-9._-]/g, '')
      return `security-fix/${pkg}-${ver}`
    },
    mrTitle() {
      const pkg = this.packageName || '依赖'
      return `[安全修复] 升级 ${pkg} 到 ${this.targetVersion}${
        this.fix.cveId ? ' 修复 ' + this.fix.cveId : ''
      }`
    },
    // 变更预览（改哪一行）
    diffLines() {
      const pkg = this.packageName.split('/').pop() || 'dependency'
      return [
        { text: ` "${pkg}": {`, cls: 'text-slate-400' },
        { text: `-  "version": "${this.currentVersion}",`, cls: 'text-red-400' },
        { text: `+  "version": "${this.targetVersion}",`, cls: 'text-green-400' },
        { text: ' }', cls: 'text-slate-400' }
      ]
    }
  },
  watch: {
    // 每次打开重置创建状态，避免上次结果串到这次
    show(val) {
      if (val) {
        this.created = false
        this.createdMr = {}
      }
    }
  },
  methods: {
    // 创建 MR：原型为前端置位，真实实现由平台建分支 + 改依赖 + 提交 MR
    confirmCreate() {
      const id = Math.floor(Math.random() * 900 + 100)
      this.createdMr = {
        id: 'MR #' + id,
        branch: this.branchName,
        title: this.mrTitle
      }
      this.created = true
      this.$emit('created', {
        cveId: this.fix.cveId,
        mrId: 'MR #' + id,
        branch: this.branchName,
        targetBranch: this.fix.targetBranch || this.fix.defaultBranch || 'main'
      })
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
