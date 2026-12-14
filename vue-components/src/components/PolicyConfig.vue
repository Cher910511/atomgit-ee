<template>
  <div class="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
    <!-- Header -->
    <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-6 mb-8">
      <div class="space-y-4">
        <div class="flex items-center gap-4">
          <ViewSelector :selected-view="internalSelectedView" @change="handleViewChange" />
          <div class="w-px h-8 bg-border"></div>
          <h1 class="ds-section-title" style="margin-bottom:0">安全策略包</h1>
        </div>
        <p class="text-sm text-fg-2 font-medium max-w-2xl">
          企业级安全策略的唯一事实来源。策略包版本化发布，可强制下发到组织级与项目级，所有扫描结论与门禁判定均记录当时生效的策略包版本。
        </p>
      </div>
      <div class="flex items-center gap-3">
        <button class="ds-btn ds-btn-ghost" @click="showVersionHistory = !showVersionHistory">
          <span class="material-icons-round">history</span>
          版本历史
        </button>
        <button class="ds-btn ds-btn-primary" @click="createDraft">
          <span class="material-icons-round">add</span>
          新建策略包
        </button>
      </div>
    </div>

    <!-- 当前生效策略包 -->
    <div class="ds-card p-6">
      <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div class="flex items-center gap-4">
          <div class="w-12 h-12 rounded-xl bg-success-soft flex items-center justify-center shrink-0">
            <span class="material-icons-round text-success text-2xl">verified_user</span>
          </div>
          <div>
            <div class="flex flex-wrap items-center gap-2 mb-1">
              <span class="text-base font-bold text-fg font-mono">{{ activePolicy.version }}</span>
              <span class="ds-badge ds-badge-success">生效中</span>
              <span v-if="hasDraft" class="ds-badge ds-badge-warning">存在未发布草稿</span>
            </div>
            <p class="text-xs text-fg-3 ds-num">
              发布于 {{ activePolicy.publishedAt }} · 发布人 {{ activePolicy.publishedBy }} · 覆盖 {{ activePolicy.orgCount }} 个组织 / {{ activePolicy.repoCount }} 个仓库
            </p>
          </div>
        </div>
        <div class="flex flex-wrap items-center gap-3">
          <button class="ds-btn ds-btn-ghost" @click="showImpact = true">
            <span class="material-icons-round">analytics</span>
            影响面预览
          </button>
          <button v-if="hasDraft" class="ds-btn ds-btn-primary" @click="publishDraft">
            <span class="material-icons-round">publish</span>
            发布草稿
          </button>
        </div>
      </div>
    </div>

    <!-- 配置分区导航 -->
    <div class="ds-segment">
      <button
        v-for="t in sections"
        :key="t.id"
        class="ds-segment-item"
        :class="{ active: activeSection === t.id }"
        @click="activeSection = t.id"
      >
        <span class="material-icons-round" style="font-size:16px;">{{ t.icon }}</span>
        {{ t.label }}
      </button>
    </div>

    <!-- 1. 扫描范围与扫描项 -->
    <div v-if="activeSection === 'scan'" class="space-y-6">
      <div class="ds-card p-6">
        <h3 class="text-sm font-semibold text-fg mb-5">扫描范围</h3>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label class="ds-stat-label block mb-3">纳管范围</label>
            <div class="space-y-2">
              <label
                v-for="opt in scopeOptions"
                :key="opt.value"
                class="flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors"
                :class="draft.scope === opt.value ? 'border-primary bg-primary-soft' : 'border-border hover:border-border-strong'"
                @click="draft.scope = opt.value"
              >
                <input type="radio" :value="opt.value" v-model="draft.scope" class="mt-1" @click.stop />
                <div>
                  <div class="text-sm font-medium text-fg">{{ opt.label }}</div>
                  <div class="text-xs text-fg-3 mt-0.5">{{ opt.desc }}</div>
                </div>
              </label>
            </div>
          </div>
          <div class="space-y-5">
            <div>
              <label class="ds-stat-label block mb-3">可见性范围</label>
              <select v-model="draft.visibility" class="ds-input">
                <option value="all">全部仓库</option>
                <option value="public">仅公开</option>
                <option value="private">仅私有与内部</option>
              </select>
            </div>
            <div>
              <label class="ds-stat-label block mb-3">全量扫描周期</label>
              <select v-model="draft.interval" class="ds-input">
                <option value="daily">每天</option>
                <option value="weekly">每周</option>
                <option value="biweekly">每两周</option>
                <option value="manual">仅手动</option>
              </select>
            </div>
            <div class="space-y-2">
              <label class="flex items-center gap-3 p-3 rounded-lg border border-border hover:border-border-strong cursor-pointer transition-colors">
                <input type="checkbox" v-model="draft.scanArchived" />
                <div class="flex-1">
                  <div class="text-sm font-medium text-fg">扫描归档仓库</div>
                  <div class="text-xs text-fg-3 mt-0.5">归档仓库仍需许可证检查</div>
                </div>
              </label>
              <label class="flex items-center gap-3 p-3 rounded-lg border border-border hover:border-border-strong cursor-pointer transition-colors">
                <input type="checkbox" v-model="draft.scanBinary" />
                <div class="flex-1">
                  <div class="text-sm font-medium text-fg">扫描二进制包</div>
                  <div class="text-xs text-fg-3 mt-0.5">耗时较长，默认关闭</div>
                </div>
              </label>
            </div>
          </div>
        </div>
      </div>

      <!-- 扫描分支 -->
      <div class="ds-card p-6">
        <div class="flex items-start justify-between gap-4 mb-5">
          <div>
            <h3 class="text-sm font-semibold text-fg mb-1">扫描分支</h3>
            <p class="text-xs text-fg-3 leading-relaxed max-w-2xl">
              决定把哪些代码提交交给检测引擎。引擎收的是打包后的文件、不认识 git 分支，所以「扫哪个分支」由平台侧决定：平台 checkout 指定 ref → 打包 → 扫描。
            </p>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div class="space-y-2">
            <label
              v-for="m in branchModes"
              :key="m.value"
              class="flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors"
              :class="draft.branchMode === m.value ? 'border-primary bg-primary-soft' : 'border-border hover:border-border-strong'"
              @click="draft.branchMode = m.value"
            >
              <input type="radio" :value="m.value" v-model="draft.branchMode" class="mt-1" @click.stop />
              <div>
                <div class="text-sm font-medium text-fg flex items-center gap-2">
                  {{ m.label }}
                  <span v-if="m.value === 'default'" class="ds-badge ds-badge-primary">推荐</span>
                </div>
                <div class="text-xs text-fg-3 mt-0.5 leading-relaxed">{{ m.desc }}</div>
              </div>
            </label>
          </div>

          <div class="space-y-4">
            <div v-if="draft.branchMode === 'custom'">
              <label class="ds-stat-label block mb-2">扫描分支</label>
              <input
                v-model="draft.scanBranch"
                type="text"
                class="ds-input font-mono"
                placeholder="如 main / master / develop"
              />
              <p class="text-xs text-fg-3 mt-2 leading-relaxed">
                企业内所有仓库统一扫描该分支。若某仓库没有这个分支，该仓库的扫描任务会失败并提示「分支不存在」。
              </p>
            </div>
            <p v-else class="text-xs text-fg-3 leading-relaxed">
              不指定具体分支，按各仓库自己配置的默认分支扫描。仓库改默认分支时自动跟随，无需逐仓库维护——这也是推荐做法。
            </p>

            <div>
              <label class="ds-stat-label block mb-2">
                额外扫描分支
                <span class="text-[10px] font-normal text-fg-3 normal-case ml-1">（选填，支持通配）</span>
              </label>
              <div class="rounded-lg border border-border overflow-hidden">
                <div class="divide-y divide-border">
                  <div v-for="(b, i) in extraBranches" :key="i" class="px-4 py-2.5 flex items-center gap-2">
                    <span class="material-icons-round text-fg-3" style="font-size:15px;">call_split</span>
                    <input
                      v-model="extraBranches[i]"
                      type="text"
                      class="flex-1 bg-transparent border-none text-xs font-mono text-fg-2 focus:outline-none"
                    />
                    <button class="ds-btn ds-btn-icon" title="移除" @click="extraBranches.splice(i, 1)">
                      <span class="material-icons-round" style="font-size:15px;">close</span>
                    </button>
                  </div>
                  <div v-if="!extraBranches.length" class="px-4 py-3 text-xs text-fg-3">未追加额外分支</div>
                </div>
                <button
                  class="w-full px-4 py-2.5 text-xs font-semibold text-primary-fg hover:bg-surface-2 transition-colors border-t border-border flex items-center justify-center gap-1"
                  @click="extraBranches.push('release/*')"
                >
                  <span class="material-icons-round" style="font-size:15px;">add</span>
                  追加分支
                </button>
              </div>
              <p class="text-xs text-fg-3 mt-2 leading-relaxed">
                长期维护分支可追加（如 <span class="font-mono text-fg-2">release/*</span>、<span class="font-mono text-fg-2">develop</span>）。特性分支不建议——数量多且随时合并。
              </p>
            </div>
          </div>
        </div>

        <div class="ds-alert ds-alert-info mt-5">
          <span class="material-icons-round mt-0.5" style="font-size:18px;">info</span>
          <div class="flex-1">
            <span class="ds-alert-body">
              <span class="font-semibold text-fg">为什么默认跟随仓库默认分支</span>：分支是「进行中的工作」，一个仓库可能有几十个特性分支，全扫既耗资源、结论也没有意义。默认分支代表仓库的当前状态，是风险基线。跟随仓库自身配置也避免了「企业指定 main，但有的仓库主分支叫 master」导致任务失败。MR 门禁与发布门禁不受此配置影响——它们按事件取 ref（MR 取合并结果、发布取打的 Tag）。
            </span>
          </div>
        </div>
      </div>

      <div class="ds-card p-6">
        <div class="flex items-center justify-between mb-5">
          <h3 class="text-sm font-semibold text-fg">扫描项开关</h3>
          <span class="text-xs text-fg-3">共 {{ scanItems.length }} 项，其中 {{ lockedCount }} 项不可关闭</span>
        </div>
        <div class="space-y-3">
          <div
            v-for="item in scanItems"
            :key="item.code"
            class="flex items-center justify-between p-4 rounded-lg border border-border"
            :class="item.locked ? 'bg-surface-2' : 'hover:border-border-strong transition-colors'"
          >
            <div class="flex items-center gap-4 flex-1 min-w-0">
              <div class="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                :class="item.locked ? 'bg-danger-soft' : 'bg-primary-soft'">
                <span class="material-icons-round" :class="item.locked ? 'text-danger' : 'text-primary-fg'">
                  {{ item.locked ? 'lock' : 'check_circle' }}
                </span>
              </div>
              <div class="flex-1 min-w-0">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="text-sm font-semibold text-fg">{{ item.label }}</span>
                  <span v-if="item.locked" class="ds-badge ds-badge-danger">安全底线 · 不可关闭</span>
                  <span class="ds-badge">耗时 {{ item.cost }}</span>
                </div>
                <p class="text-xs text-fg-3 mt-0.5">{{ item.desc }}</p>
              </div>
            </div>
            <button
              :disabled="item.locked"
              class="w-12 h-6 rounded-full p-1 transition-all duration-300 relative shrink-0"
              :class="[item.enabled ? 'bg-primary' : 'bg-gray-300 dark:bg-slate-600', item.locked ? 'opacity-60 cursor-not-allowed' : '']"
              @click="!item.locked && (item.enabled = !item.enabled)"
            >
              <div class="w-4 h-4 bg-white rounded-full transition-all duration-300 shadow-sm" :class="item.enabled ? 'translate-x-6' : 'translate-x-0'"></div>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 2. 门禁档位矩阵 -->
    <div v-else-if="activeSection === 'gate'" class="space-y-6">
      <div class="ds-alert ds-alert-info">
        <span class="material-icons-round mt-0.5" style="font-size:20px;">info</span>
        <div class="flex-1">
          <span class="ds-alert-title">门禁只对增量生效</span>
          <span class="ds-alert-body">
            门禁仅判定 MR 本次变更引入的风险；存量风险以提示形式展示，不阻塞合并。恶意代码任何严重度均不可配置为「提示」。
          </span>
        </div>
      </div>

      <div class="ds-card overflow-hidden">
        <div class="px-6 py-4 border-b border-border flex items-center justify-between">
          <h3 class="text-sm font-semibold text-fg">门禁档位矩阵</h3>
          <span class="text-xs text-fg-3">按「风险类别 × 严重度」配置三档</span>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="text-xs font-semibold text-fg-3 uppercase tracking-wider border-b border-border bg-surface-2">
                <th class="px-6 py-4">风险类别</th>
                <th v-for="s in severities" :key="s.code" class="px-6 py-4">{{ s.label }}</th>
                <th class="px-6 py-4">可下调</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-border">
              <tr v-for="row in gateMatrix" :key="row.type" class="hover:bg-surface-2 transition-colors">
                <td class="px-6 py-4">
                  <div class="flex items-center gap-2">
                    <span class="text-sm font-semibold text-fg">{{ row.label }}</span>
                    <span v-if="!row.lockable" class="material-icons-round text-danger" style="font-size:15px;" title="安全底线，不可下调">lock</span>
                  </div>
                </td>
                <td v-for="s in severities" :key="s.code" class="px-6 py-4">
                  <select
                    v-if="row.cells[s.code]"
                    v-model="row.cells[s.code]"
                    :disabled="isCellLocked(row, s.code)"
                    class="ds-input w-28"
                    :class="isCellLocked(row, s.code) ? 'opacity-60 cursor-not-allowed' : ''"
                  >
                    <option v-for="l in gateLevels" :key="l.code" :value="l.code">{{ l.label }}</option>
                  </select>
                  <span v-else class="text-fg-3 text-sm">—</span>
                </td>
                <td class="px-6 py-4">
                  <span class="ds-badge" :class="row.lockable ? 'ds-badge-success' : 'ds-badge-danger'">
                    {{ row.lockable ? '可' : '不可' }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="ds-card p-6">
        <h3 class="text-sm font-semibold text-fg mb-5">档位含义</h3>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div v-for="l in gateLevels" :key="l.code" class="p-4 rounded-lg border border-border">
            <div class="flex items-center gap-2 mb-2">
              <span class="ds-badge" :class="l.badge">{{ l.label }}</span>
            </div>
            <p class="text-xs text-fg-2 leading-relaxed">{{ l.desc }}</p>
          </div>
        </div>
      </div>
    </div>

    <!-- 3. 强制档位 -->
    <div v-else-if="activeSection === 'enforce'" class="space-y-6">
      <div class="ds-alert ds-alert-warning">
        <span class="material-icons-round mt-0.5" style="font-size:20px;">gpp_maybe</span>
        <div class="flex-1">
          <span class="ds-alert-title">强制档位决定三层架构是否成立</span>
          <span class="ds-alert-body">
            企业级可锁定组织级与项目级的配置项，保证策略一致性。被强制的开关在下层为只读状态，并显示来源策略包。
          </span>
        </div>
      </div>

      <div class="ds-card p-6">
        <h3 class="text-sm font-semibold text-fg mb-5">全局强制档位</h3>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <label
            v-for="l in enforcementLevels"
            :key="l.code"
            class="flex items-start gap-3 p-5 rounded-xl border cursor-pointer transition-all"
            :class="draft.enforcement === l.code ? 'border-primary bg-primary-soft ring-2 ring-primary/20' : 'border-border hover:border-border-strong'"
            @click="draft.enforcement = l.code"
          >
            <input type="radio" :value="l.code" v-model="draft.enforcement" class="mt-1" @click.stop />
            <div>
              <div class="text-sm font-semibold text-fg mb-1">{{ l.label }}</div>
              <div class="text-xs text-fg-3 leading-relaxed">{{ l.desc }}</div>
            </div>
          </label>
        </div>
      </div>

      <div class="ds-card p-6">
        <div class="flex items-center justify-between mb-5">
          <h3 class="text-sm font-semibold text-fg">可强制项清单</h3>
          <span class="text-xs text-fg-3">勾选表示该项被企业强制锁定</span>
        </div>
        <div class="space-y-2">
          <label
            v-for="item in enforceableItems"
            :key="item.code"
            class="flex items-center gap-3 p-4 rounded-lg border border-border hover:border-border-strong cursor-pointer transition-colors"
            :class="item.locked ? 'bg-surface-2' : ''"
          >
            <input type="checkbox" v-model="item.enforced" :disabled="item.locked" />
            <div class="flex-1">
              <div class="flex flex-wrap items-center gap-2">
                <span class="text-sm font-medium text-fg">{{ item.label }}</span>
                <span v-if="item.locked" class="ds-badge ds-badge-danger">永久强制</span>
              </div>
              <p class="text-xs text-fg-3 mt-0.5">{{ item.desc }}</p>
            </div>
            <span v-if="item.enforced" class="material-icons-round text-primary-fg" style="font-size:18px;">lock</span>
          </label>
        </div>
      </div>

      <!-- 下层视图预览 -->
      <div class="ds-card p-6">
        <h3 class="text-sm font-semibold text-fg mb-5">下层视图预览</h3>
        <p class="text-xs text-fg-3 mb-4">被强制的配置项在组织级与项目级呈现如下形态：</p>
        <div class="space-y-3">
          <div
            v-for="item in enforceableItems.filter(i => i.enforced)"
            :key="item.code"
            class="flex items-center justify-between p-4 rounded-lg border border-border bg-surface-2"
          >
            <div>
              <div class="text-sm font-medium text-fg">{{ item.label }}</div>
              <div class="text-xs text-fg-3 mt-0.5">由企业策略 {{ draft.version }} 强制 · 组织管理员与项目维护者不可修改</div>
            </div>
            <span class="material-icons-round text-fg-3" style="font-size:18px;">lock</span>
          </div>
          <div v-if="!enforceableItems.some(i => i.enforced)" class="text-center py-8 text-sm text-fg-3">
            尚未勾选任何强制项
          </div>
        </div>
      </div>
    </div>

    <!-- 5. 自定义规则 -->
    <div v-else class="space-y-6">
      <div class="ds-card p-6">
        <div class="flex items-center justify-between mb-5">
          <h3 class="text-sm font-semibold text-fg">自定义检测规则</h3>
          <button class="ds-btn ds-btn-ghost" @click="addCustomRule">
            <span class="material-icons-round">add</span>
            新增规则
          </button>
        </div>

        <div v-if="customRules.length" class="space-y-3">
          <div v-for="(rule, i) in customRules" :key="i" class="p-4 rounded-lg border border-border">
            <div class="flex items-start justify-between gap-4 mb-3">
              <div class="flex-1 min-w-0">
                <div class="flex flex-wrap items-center gap-2 mb-1">
                  <span class="text-sm font-semibold text-fg">{{ rule.name }}</span>
                  <span class="ds-badge">{{ ruleKindLabel(rule.kind) }}</span>
                  <span class="ds-badge" :class="severityMeta(rule.severity).badge">{{ severityMeta(rule.severity).label }}</span>
                </div>
                <p class="text-xs text-fg-3">{{ rule.desc }}</p>
              </div>
              <button class="text-xs text-danger hover:underline shrink-0" @click="customRules.splice(i, 1)">删除</button>
            </div>
            <div class="rounded bg-surface-2 border border-border p-3">
              <pre class="text-xs font-mono text-fg-2 whitespace-pre-wrap break-all">{{ rule.pattern }}</pre>
            </div>
          </div>
        </div>
        <div v-else class="py-12 text-center">
          <span class="material-icons-round text-4xl text-fg-3">rule</span>
          <p class="text-sm text-fg-3 mt-3">暂无自定义规则</p>
        </div>
      </div>
    </div>

    <!-- 底部操作栏 -->
    <div class="ds-card p-5 flex flex-wrap items-center justify-between gap-4 sticky bottom-4">
      <p class="text-xs text-fg-3">
        <span v-if="hasDraft" class="text-warning font-semibold">草稿未发布，不影响线上判定</span>
        <span v-else>当前配置与生效版本一致</span>
      </p>
      <div class="flex items-center gap-3">
        <button class="ds-btn ds-btn-ghost" @click="resetDraft">重置</button>
        <button class="ds-btn ds-btn-ghost" @click="saveDraft">保存草稿</button>
        <button class="ds-btn ds-btn-primary" @click="showImpact = true">发布前预览影响面</button>
      </div>
    </div>

    <!-- 影响面预览弹窗 -->
    <transition
      enter-active-class="transition ease-out duration-300"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition ease-in duration-200"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div v-if="showImpact" class="fixed inset-0 z-[200] flex items-center justify-center p-4">
        <div class="fixed inset-0 bg-slate-900/60 backdrop-blur-sm" @click="showImpact = false"></div>
        <div class="relative w-full max-w-lg ds-card shadow-lg overflow-hidden z-10">
          <div class="px-6 py-5 border-b border-border flex items-center justify-between">
            <h2 class="text-lg font-bold text-fg">发布影响面预览</h2>
            <button class="ds-btn-icon" @click="showImpact = false">
              <span class="material-icons-round">close</span>
            </button>
          </div>
          <div class="p-6 space-y-4">
            <div class="grid grid-cols-2 gap-4">
              <div v-for="s in impactStats" :key="s.label" class="p-4 rounded-lg border border-border">
                <p class="ds-stat-label mb-2">{{ s.label }}</p>
                <p class="ds-stat-value text-2xl">{{ s.value }}</p>
                <p class="text-xs mt-1" :class="s.noteClass">{{ s.note }}</p>
              </div>
            </div>
            <div v-if="tightenedItems.length" class="ds-alert ds-alert-warning">
              <span class="material-icons-round mt-0.5" style="font-size:20px;">warning</span>
              <div class="flex-1">
                <span class="ds-alert-title">检测到策略收紧</span>
                <span class="ds-alert-body">
                  以下档位由宽松改为严格，发布后可能导致部分 MR 被阻断：{{ tightenedItems.join('、') }}。
                </span>
              </div>
            </div>
            <div v-else class="ds-alert ds-alert-info">
              <span class="material-icons-round mt-0.5" style="font-size:20px;">info</span>
              <div class="flex-1">
                <span class="ds-alert-title">无策略收紧</span>
                <span class="ds-alert-body">本次变更不会新增阻断，可安全发布。</span>
              </div>
            </div>
          </div>
          <div class="px-6 py-4 border-t border-border flex items-center justify-end gap-3">
            <button class="ds-btn ds-btn-ghost" @click="showImpact = false">取消</button>
            <button class="ds-btn ds-btn-primary" @click="publishDraft">确认发布</button>
          </div>
        </div>
      </div>
    </transition>
  </div>
</template>

<script>
import ViewSelector from './ViewSelector.vue'
import {
  SCAN_ITEMS,
  SCAN_BRANCH_MODES,
  DEFAULT_SCAN_BRANCH,
  DEFAULT_GATE_MATRIX,
  GATE_LEVEL_META,
  ENFORCEMENT_LEVELS,
  SEVERITIES,
  DEFAULT_SLA_DAYS,
  SLA_ESCALATION,
  severityMeta,
  formatDate
} from '../constants/security.js'

export default {
  name: 'PolicyConfig',
  components: { ViewSelector },
  props: {
    selectedView: {
      type: Object,
      default: () => ({ id: 'enterprise', label: '全企业视图 (Enterprise)', orgId: 'enterprise' })
    }
  },
  emits: ['view-change'],
  data() {
    return {
      internalSelectedView: this.selectedView || { id: 'enterprise', label: '全企业视图 (Enterprise)', orgId: 'enterprise' },
      activeSection: 'scan',
      showVersionHistory: false,
      showImpact: false,
      sections: [
        { id: 'scan', label: '扫描范围与扫描项', icon: 'radar' },
        { id: 'gate', label: '门禁档位', icon: 'block' },
        { id: 'enforce', label: '强制下发', icon: 'lock' },
        { id: 'sla', label: '处置期限（SLA）', icon: 'schedule' },
        { id: 'custom', label: '自定义规则', icon: 'rule' }
      ],
      activePolicy: {
        version: 'enterprise-2026.09',
        publishedAt: '2026-09-01 10:00',
        publishedBy: '企业管理员 · 陈明',
        orgCount: 4,
        repoCount: 58
      },
      hasDraft: false,
      severities: SEVERITIES,
      gateLevels: Object.entries(GATE_LEVEL_META).map(([code, meta]) => ({ code, ...meta })),
      enforcementLevels: ENFORCEMENT_LEVELS,
      slaEscalation: SLA_ESCALATION,
      scopeOptions: [
        { value: 'all', label: '全部组织', desc: '企业内所有组织的仓库与制品均纳入扫描范围' },
        { value: 'selected', label: '指定组织', desc: '仅扫描选中的组织，适用于分批纳管场景' }
      ],
      branchModes: SCAN_BRANCH_MODES,
      // 额外扫描的长期分支（第一版仅演示，接后端后按仓库/组织维度存储）
      extraBranches: ['release/*'],
      draft: {
        version: 'enterprise-2026.10',
        scope: 'all',
        visibility: 'all',
        interval: 'weekly',
        // 扫描分支：默认「跟随仓库默认分支」；选「指定扫描分支」时才用到 scanBranch
        branchMode: 'default',
        scanBranch: DEFAULT_SCAN_BRANCH,
        scanArchived: true,
        scanBinary: false,
        enforcement: 'repo',
        sla: { ...DEFAULT_SLA_DAYS }
      },
      scanItems: SCAN_ITEMS.map(i => ({ ...i, enabled: i.default })),
      gateMatrix: DEFAULT_GATE_MATRIX.map(r => ({ ...r, cells: { ...r.cells } })),
      enforceableItems: [
        { code: 'scan_items', label: '扫描项开关', desc: '锁定各类扫描能力的启用状态', enforced: true, locked: false },
        { code: 'gate', label: '门禁档位', desc: '锁定 MR 门禁的三档判定规则', enforced: true, locked: false },
        { code: 'scope', label: '扫描范围', desc: '锁定纳管范围与可见性', enforced: false, locked: false },
        { code: 'interval', label: '扫描频率', desc: '锁定全量扫描周期', enforced: false, locked: false },
        { code: 'sla', label: '处置期限', desc: '锁定各严重度的处置期限与超期升级规则', enforced: true, locked: false },
        { code: 'malicious', label: '恶意代码检测', desc: '安全底线，永久强制开启', enforced: true, locked: true }
      ],
      customRules: [
        {
          name: '企业内部 API Key',
          kind: 'secret',
          severity: 'high',
          desc: '企业内部 API Key 格式，泄露后可能导致接口滥用',
          pattern: "pattern: 'corp_[a-zA-Z0-9]{32}'\\naction: block"
        }
      ],
      versionHistory: [
        { version: 'enterprise-2026.09', status: '生效中', publishedAt: '2026-09-01 10:00', by: '陈明', note: '收紧高危漏洞门禁为建议' },
        { version: 'enterprise-2026.08', status: '已归档', publishedAt: '2026-08-01 09:30', by: '陈明', note: '首次全量纳管' },
        { version: 'enterprise-2026.07', status: '已归档', publishedAt: '2026-07-01 14:20', by: '李娜', note: '初始版本' }
      ]
    }
  },
  computed: {
    lockedCount() {
      return this.scanItems.filter(i => i.locked).length
    },
    impactStats() {
      return [
        { label: '受影响组织', value: '4', note: '全部组织', noteClass: 'text-fg-3' },
        { label: '受影响仓库', value: '58', note: '含 3 个归档仓库', noteClass: 'text-fg-3' },
        { label: '预计新增扫描任务', value: '58', note: '按每周周期', noteClass: 'text-info' },
        { label: '预计将被阻断', value: '2', note: '2 个仓库存在超危漏洞', noteClass: 'text-danger' }
      ]
    },
    tightenedItems() {
      const order = { notify: 0, warn: 1, block: 2 }
      const baseline = DEFAULT_GATE_MATRIX
      const list = []
      this.gateMatrix.forEach(row => {
        const base = baseline.find(b => b.type === row.type)
        if (!base) return
        Object.keys(row.cells).forEach(sev => {
          const now = row.cells[sev]
          const was = base.cells[sev]
          if (now && was && order[now] > order[was]) {
            list.push(`${row.label}·${severityMeta(sev).label}`)
          }
        })
      })
      return list
    }
  },
  watch: {
    selectedView: {
      handler(v) { if (v) this.internalSelectedView = v },
      deep: true
    },
    draft: {
      handler() { this.hasDraft = true },
      deep: true
    }
  },
  methods: {
    severityMeta,
    handleViewChange(view) {
      this.internalSelectedView = view
      this.$emit('view-change', view)
    },
    isCellLocked(row, sev) {
      if (row.lockable) return false
      // 恶意代码：超危/高危固定阻断，不可修改
      return sev === 'critical' || sev === 'high'
    },
    createDraft() {
      this.draft.version = 'enterprise-2026.' + String(Math.floor(Math.random() * 90) + 10)
      this.hasDraft = true
    },
    saveDraft() {
      this.hasDraft = true
    },
    resetDraft() {
      this.draft.scope = 'all'
      this.draft.visibility = 'all'
      this.draft.interval = 'weekly'
      this.draft.scanArchived = true
      this.draft.scanBinary = false
      this.draft.enforcement = 'repo'
      this.draft.sla = { ...DEFAULT_SLA_DAYS }
      this.gateMatrix = DEFAULT_GATE_MATRIX.map(r => ({ ...r, cells: { ...r.cells } }))
      this.hasDraft = false
    },
    publishDraft() {
      this.activePolicy.version = this.draft.version
      this.activePolicy.publishedAt = formatDate(new Date()) + ' 10:00'
      this.versionHistory.unshift({
        version: this.draft.version,
        status: '生效中',
        publishedAt: this.activePolicy.publishedAt,
        by: '当前用户',
        note: '通过原型发布'
      })
      this.versionHistory.forEach((v, i) => {
        if (i > 0 && v.status === '生效中') v.status = '已归档'
      })
      this.hasDraft = false
      this.showImpact = false
      this.$emit('policy-published', { version: this.draft.version })
    },
    addCustomRule() {
      this.customRules.push({
        name: '新规则',
        kind: 'secret',
        severity: 'medium',
        desc: '请填写规则说明',
        pattern: "pattern: '...'"
      })
    },
    ruleKindLabel(kind) {
      return { secret: '敏感信息模式', license: '许可证名单', component: '组件黑白名单', malicious: '恶意代码特征' }[kind] || kind
    }
  }
}
</script>
