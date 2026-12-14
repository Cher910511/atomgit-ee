<template>
  <div class="space-y-6">
    <!-- 列表视图：历次扫描记录 -->
    <template v-if="!viewing">
      <!-- 说明 -->
      <div class="ds-card p-5 flex flex-wrap items-start justify-between gap-4">
        <div class="flex items-start gap-3">
          <div class="w-9 h-9 rounded-lg bg-primary-soft flex items-center justify-center shrink-0">
            <span class="material-icons-round text-primary-fg" style="font-size:18px;">history</span>
          </div>
          <div>
            <p class="text-sm font-semibold text-fg">扫描记录 · {{ repoName }}</p>
            <p class="text-xs text-fg-3 mt-0.5 leading-relaxed max-w-2xl">
              每次扫描按「扫的是哪个 ref」各留一条记录。项目「安全」页签只展示<span class="font-semibold text-fg">默认分支的最新一次</span>扫描结果；要查看其他分支、release 分支或 Tag 的结果，从这里进入。
            </p>
          </div>
        </div>
        <button class="ds-btn ds-btn-ghost" @click="$emit('back')">
          <span class="material-icons-round">arrow_back</span>
          返回安全总览
        </button>
      </div>

      <!-- 统计 -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div v-for="s in stats" :key="s.label" class="ds-card p-6">
          <div class="flex items-center justify-between mb-4">
            <span class="ds-stat-label">{{ s.label }}</span>
            <div class="w-10 h-10 rounded-xl flex items-center justify-center" :class="s.iconBg">
              <span class="material-icons-round text-lg" :class="s.iconColor">{{ s.icon }}</span>
            </div>
          </div>
          <div class="flex items-baseline gap-2">
            <span class="ds-stat-value text-4xl">{{ s.value }}</span>
            <span class="ds-stat-label">{{ s.unit }}</span>
          </div>
          <p class="text-xs font-medium mt-3 text-fg-3">{{ s.description }}</p>
        </div>
      </div>

      <!-- 记录表 -->
      <div class="ds-card overflow-hidden">
        <div class="px-6 py-4 border-b border-border flex flex-wrap justify-between items-center gap-4">
          <div class="flex items-center gap-3">
            <h3 class="text-sm font-semibold text-fg">扫描记录</h3>
            <span class="ds-badge">{{ filteredRecords.length }} 条</span>
          </div>
          <div class="flex flex-wrap items-center gap-3">
            <div class="relative">
              <span class="material-icons-round absolute left-3 top-1/2 -translate-y-1/2 text-fg-3" style="font-size:18px;">search</span>
              <input
                v-model="searchQuery"
                type="text"
                class="ds-input pl-10 w-56"
                placeholder="搜索 ref、commit 或触发方式..."
              />
            </div>
            <div class="ds-segment">
              <button
                v-for="f in refFilters"
                :key="f.id"
                class="ds-segment-item"
                :class="{ active: refFilter === f.id }"
                @click="refFilter = f.id"
              >
                {{ f.label }}
                <span class="ds-segment-count">{{ f.count }}</span>
              </button>
            </div>
          </div>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="text-xs font-semibold text-fg-3 uppercase tracking-wider border-b border-border bg-surface-2">
                <th class="px-6 py-4">扫描 Ref</th>
                <th class="px-6 py-4">Commit</th>
                <th class="px-6 py-4">触发方式</th>
                <th class="px-6 py-4">扫描时间</th>
                <th class="px-6 py-4">风险概览</th>
                <th class="px-6 py-4">状态</th>
                <th class="px-6 py-4 text-right">操作</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-border">
              <tr
                v-for="r in filteredRecords"
                :key="r.id"
                class="hover:bg-surface-2 transition-colors"
              >
                <td class="px-6 py-5">
                  <div class="flex flex-col gap-1">
                    <div class="flex items-center gap-2">
                      <span class="material-icons-round text-fg-3" style="font-size:14px;">call_split</span>
                      <span class="text-sm font-semibold text-fg font-mono">{{ r.ref }}</span>
                      <span class="ds-badge" style="font-size:9px;padding:1px 6px;">{{ r.refType }}</span>
                    </div>
                    <span v-if="r.isDefault" class="ds-badge ds-badge-primary" style="font-size:9px;padding:1px 6px;width:fit-content;">
                      默认分支
                    </span>
                  </div>
                </td>
                <td class="px-6 py-5">
                  <span class="text-xs font-mono text-fg-2" :title="r.commit">{{ shortCommit(r.commit) }}</span>
                </td>
                <td class="px-6 py-5">
                  <span class="ds-badge">{{ r.trigger }}</span>
                </td>
                <td class="px-6 py-5">
                  <span class="text-xs text-fg-2 ds-num">{{ r.scanTime }}</span>
                </td>
                <td class="px-6 py-5">
                  <div v-if="r.status === 'success'" class="flex items-center gap-1">
                    <span
                      v-for="c in vulnCells(r)"
                      :key="c.key"
                      class="w-6 h-6 rounded-md flex items-center justify-center text-[10px] font-black"
                      :class="c.cls"
                      :title="c.label + '：' + c.value"
                    >{{ c.value }}</span>
                    <span v-if="r.malicious" class="ds-badge ds-badge-danger ml-1">恶意代码 {{ r.malicious }}</span>
                    <span v-if="r.licenses" class="ds-badge ml-1">许可证 {{ r.licenses }}</span>
                  </div>
                  <span v-else class="text-xs text-fg-3">—</span>
                </td>
                <td class="px-6 py-5">
                  <div class="flex items-center gap-2">
                    <div class="w-1.5 h-1.5 rounded-full" :class="r.statusDot"></div>
                    <span class="text-xs font-semibold text-fg whitespace-nowrap">{{ r.statusText }}</span>
                  </div>
                </td>
                <td class="px-6 py-5 text-right">
                  <button
                    v-if="r.status === 'success'"
                    class="ds-btn ds-btn-primary whitespace-nowrap"
                    style="height:30px;padding:0 12px;font-size:12px;"
                    @click="openRecord(r)"
                  >
                    查看结果
                  </button>
                  <button v-else class="ds-link text-xs whitespace-nowrap" @click="openRecord(r)">查看失败原因</button>
                </td>
              </tr>
              <tr v-if="!filteredRecords.length">
                <td colspan="7" class="px-6 py-16 text-center">
                  <span class="material-icons-round text-4xl text-fg-3">history_toggle_off</span>
                  <p class="text-sm text-fg-3 mt-3">当前筛选条件下没有扫描记录</p>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>

    <!-- 详情视图：某一次扫描的结果 -->
    <template v-else>
      <div class="ds-card p-5 flex flex-wrap items-start justify-between gap-4">
        <div class="flex items-start gap-3">
          <div class="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
            :class="viewing.isDefault ? 'bg-primary-soft' : 'bg-warning-soft'">
            <span class="material-icons-round" :class="viewing.isDefault ? 'text-primary-fg' : 'text-warning'" style="font-size:18px;">
              {{ viewing.isDefault ? 'shield' : 'history' }}
            </span>
          </div>
          <div>
            <div class="flex flex-wrap items-center gap-2 mb-1">
              <p class="text-sm font-semibold text-fg">正在查看扫描结果</p>
              <span class="ds-badge" style="font-size:9px;padding:1px 6px;">{{ viewing.refType }}</span>
              <span class="text-sm font-bold text-fg font-mono">{{ viewing.ref }}</span>
              <span class="text-xs font-mono text-fg-3" :title="viewing.commit">{{ shortCommit(viewing.commit) }}</span>
            </div>
            <p class="text-xs text-fg-3 leading-relaxed max-w-2xl">
              <template v-if="viewing.isDefault">
                这就是默认分支的最新一次扫描，与项目「安全」页签展示的内容一致。
              </template>
              <template v-else>
                这是 <span class="font-mono">{{ viewing.ref }}</span> 在 {{ viewing.scanTime }} 的扫描结果，<span class="font-semibold text-fg">不是</span>默认分支的最新结果。非默认分支不在项目「安全」页签展示，仅供按分支排查使用。
              </template>
            </p>
          </div>
        </div>
        <button class="ds-btn ds-btn-ghost" @click="viewing = null">
          <span class="material-icons-round">arrow_back</span>
          返回扫描记录
        </button>
      </div>

      <!-- 失败记录：展示失败原因，不展示结果 -->
      <div v-if="viewing.status !== 'success'" class="ds-card p-6">
        <div class="ds-alert ds-alert-danger">
          <span class="material-icons-round mt-0.5" style="font-size:20px;">error_outline</span>
          <div class="flex-1">
            <span class="ds-alert-title">该次扫描未成功，无结果数据</span>
            <span class="ds-alert-body">{{ viewing.failReason || '扫描任务失败，请重试或调整扫描范围。' }}</span>
          </div>
        </div>
      </div>

      <!-- 成功记录：复用仓库安全视图 -->
      <RepositorySecurity
        v-else
        :key="viewing.id"
        :repo-name="repoName"
        :selected-view="selectedView"
        :scan-override="viewing"
        @open-cve="$emit('open-cve', $event)"
        @open-malicious="$emit('open-malicious', $event)"
      />
    </template>
  </div>
</template>

<script>
import RepositorySecurity from './RepositorySecurity.vue'
import { shortCommit } from '../constants/security.js'

export default {
  name: 'ScanRecords',
  components: { RepositorySecurity },
  props: {
    repoName: {
      type: String,
      default: 'atomgit-core'
    },
    selectedView: {
      type: Object,
      default: () => ({ id: 'enterprise', label: '全企业视图 (Enterprise)', orgId: 'enterprise' })
    },
    defaultBranch: {
      type: String,
      default: 'main'
    }
  },
  emits: ['back', 'open-cve', 'open-malicious'],
  data() {
    return {
      viewing: null,
      searchQuery: '',
      refFilter: 'all',
      records: [
        {
          id: 'S-2401',
          ref: 'main',
          refType: '分支',
          isDefault: true,
          commit: 'e403decb6e20091b5402780a7ccd2085f98aa3cd',
          trigger: '周期',
          scanTime: '2026-09-20 10:27',
          status: 'success',
          statusText: '扫描完成',
          statusDot: 'bg-success',
          vuln: { critical: 1, high: 1, medium: 2, low: 1 },
          malicious: 1,
          licenses: 6
        },
        {
          id: 'S-2398',
          ref: 'release/2.4',
          refType: '分支',
          isDefault: false,
          commit: '2b8c4d6e8f0a1c3e5d7f9b1c3e5a7d9f1b3e5c7a',
          trigger: '流水线',
          scanTime: '2026-09-18 09:15',
          status: 'success',
          statusText: '扫描完成',
          statusDot: 'bg-success',
          vuln: { critical: 0, high: 2, medium: 1, low: 3 },
          malicious: 0,
          licenses: 5
        },
        {
          id: 'S-2391',
          ref: 'v1.8.0',
          refType: 'Tag',
          isDefault: false,
          commit: '9c3e5a7d1f3b5e7a9c1d3f5b7e9a1c3d5f7b9e1a',
          trigger: '制品发布',
          scanTime: '2026-09-15 11:02',
          status: 'success',
          statusText: '扫描完成',
          statusDot: 'bg-success',
          vuln: { critical: 0, high: 1, medium: 2, low: 2 },
          malicious: 0,
          licenses: 4
        },
        {
          id: 'S-2387',
          ref: 'main',
          refType: '分支',
          isDefault: true,
          commit: '5d7f9b1c3e5a7d9f1b3e5c7a9d1f3b5e7a9c1d3f',
          trigger: '纳管',
          scanTime: '2026-09-15 08:40',
          status: 'success',
          statusText: '扫描完成',
          statusDot: 'bg-success',
          vuln: { critical: 1, high: 2, medium: 2, low: 1 },
          malicious: 1,
          licenses: 6
        },
        {
          id: 'S-2380',
          ref: 'release/2.3',
          refType: '分支',
          isDefault: false,
          commit: '7c1f9a2d4b8e5f3a6c0d9e1b2a4f7c8d3e5b6a9f',
          trigger: '流水线',
          scanTime: '2026-09-10 14:30',
          status: 'failed',
          statusText: '扫描失败',
          statusDot: 'bg-danger',
          failReason: '仓库过大，扫描超时（> 30min）',
          vuln: { critical: 0, high: 0, medium: 0, low: 0 },
          malicious: 0,
          licenses: 0
        },
        {
          id: 'S-2375',
          ref: 'feature/pair-scope',
          refType: '分支',
          isDefault: false,
          commit: 'a3f1c09b7d2e4856f0b1c3a5d7e9f2b4086c1a3e',
          trigger: 'MR 增量',
          scanTime: '2026-09-08 16:20',
          status: 'success',
          statusText: '扫描完成',
          statusDot: 'bg-success',
          vuln: { critical: 0, high: 0, medium: 1, low: 0 },
          malicious: 0,
          licenses: 2
        }
      ]
    }
  },
  computed: {
    filteredRecords() {
      let list = this.records
      if (this.refFilter === 'default') {
        list = list.filter(r => r.isDefault)
      } else if (this.refFilter === 'other') {
        list = list.filter(r => !r.isDefault)
      }
      const q = this.searchQuery.trim().toLowerCase()
      if (q) {
        list = list.filter(r =>
          r.ref.toLowerCase().includes(q) ||
          r.commit.toLowerCase().includes(q) ||
          r.trigger.toLowerCase().includes(q)
        )
      }
      return list
    },
    refFilters() {
      return [
        { id: 'all', label: '全部', count: this.records.length },
        { id: 'default', label: '默认分支', count: this.records.filter(r => r.isDefault).length },
        { id: 'other', label: '其他 ref', count: this.records.filter(r => !r.isDefault).length }
      ]
    },
    stats() {
      const total = this.records.length
      const refs = new Set(this.records.map(r => r.ref))
      const failed = this.records.filter(r => r.status === 'failed').length
      return [
        {
          label: '扫描记录',
          value: String(total),
          unit: 'Records',
          description: '本仓库保留的历次扫描',
          icon: 'history',
          iconBg: 'bg-info-soft',
          iconColor: 'text-info'
        },
        {
          label: '覆盖 Ref',
          value: String(refs.size),
          unit: 'Refs',
          description: '被扫过的分支与 Tag 数',
          icon: 'call_split',
          iconBg: 'bg-primary-soft',
          iconColor: 'text-primary-fg'
        },
        {
          label: '非默认分支记录',
          value: String(this.records.filter(r => !r.isDefault).length),
          unit: 'Refs',
          description: '仅在扫描记录中可见，不进项目安全页',
          icon: 'alt_route',
          iconBg: 'bg-warning-soft',
          iconColor: 'text-warning'
        },
        {
          label: '失败次数',
          value: String(failed),
          unit: 'Failed',
          description: '需重试或调整扫描范围',
          icon: 'error_outline',
          iconBg: 'bg-danger-soft',
          iconColor: 'text-danger'
        }
      ]
    }
  },
  methods: {
    shortCommit,
    // 与仓库安全页同款四宫格
    vulnCells(r) {
      const v = r.vuln || { critical: 0, high: 0, medium: 0, low: 0 }
      return [
        { key: 'c', label: '超危', value: v.critical, cls: v.critical ? 'bg-danger text-white' : 'bg-surface-2 text-fg-3' },
        { key: 'h', label: '高危', value: v.high, cls: v.high ? 'bg-warning text-white' : 'bg-surface-2 text-fg-3' },
        { key: 'm', label: '中危', value: v.medium, cls: v.medium ? 'bg-primary text-white' : 'bg-surface-2 text-fg-3' },
        { key: 'l', label: '低危', value: v.low, cls: v.low ? 'bg-info text-white' : 'bg-surface-2 text-fg-3' }
      ]
    },
    openRecord(r) {
      this.viewing = r
    }
  }
}
</script>
