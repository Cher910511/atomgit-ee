<template>
  <div class="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
    <!-- 扫描状态条 -->
    <div class="ds-card p-5">
      <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div class="flex items-center gap-4">
          <div class="w-11 h-11 rounded-xl flex items-center justify-center shrink-0" :class="scanStatusBg">
            <span class="material-icons-round" :class="scanStatusColor">{{ scanStatusIcon }}</span>
          </div>
          <div>
            <div class="flex items-center gap-2.5 mb-1">
              <span class="text-sm font-bold text-fg">{{ scanStatusText }}</span>
              <span class="ds-badge">{{ scanType }}</span>
              <span class="ds-badge">{{ repoName }}</span>
            </div>
            <p class="text-xs text-fg-3 ds-num flex flex-wrap items-center gap-x-3 gap-y-1">
              <span>最近扫描 {{ lastScanTime }}</span>
              <span class="flex items-center gap-1" :title="`本次扫描的提交：${scannedCommit}`">
                <span class="material-icons-round" style="font-size:13px;">commit</span>
                <span class="font-mono text-fg-2">{{ shortScannedCommit }}</span>
              </span>
              <span class="flex items-center gap-1" :title="`扫描的 ref：${scannedRef}`">
                <span class="material-icons-round" style="font-size:13px;">call_split</span>
                <span class="font-mono text-fg-2">{{ scannedRef }}</span>
              </span>
            </p>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <button class="ds-btn ds-btn-ghost" @click="$emit('open-scan-records')">
            <span class="material-icons-round">history</span>
            扫描记录
          </button>
          <button class="ds-btn ds-btn-primary" @click="rescan">
            <span class="material-icons-round">refresh</span>
            重新扫描
          </button>
        </div>
      </div>

      <!-- 口径说明：本页只展示默认分支的最新扫描 -->
      <div v-if="!scanOverride" class="ds-alert ds-alert-info mt-5">
        <span class="material-icons-round mt-0.5" style="font-size:18px;">info</span>
        <div class="flex-1">
          <span class="ds-alert-body">
            本页展示<span class="font-semibold text-fg">默认分支 <span class="font-mono">{{ scannedRef }}</span> 的最新一次扫描结果</span>。其他分支、release 分支或 Tag 的扫描结果需从「扫描记录」进入查看——它们不进本页，避免把不同 ref 的风险混在一起。
          </span>
        </div>
      </div>

      <!-- 检测项通过情况 -->
      <div class="flex flex-wrap gap-2 mt-5 pt-5 border-t border-border">
        <div
          v-for="g in checkGroups"
          :key="g.name"
          class="flex items-center gap-2 px-3 py-2 rounded-lg border border-border bg-surface-2"
        >
          <div class="w-1.5 h-1.5 rounded-full" :class="g.dot"></div>
          <span class="text-xs font-medium text-fg-2">{{ g.name }}</span>
          <span class="text-xs font-semibold" :class="g.textColor">{{ g.statusText }}</span>
        </div>
      </div>
    </div>

    <!-- 风险概览 -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-5">
      <div v-for="kpi in kpis" :key="kpi.label" class="ds-card p-5">
        <div class="flex items-center justify-between mb-3">
          <span class="ds-stat-label">{{ kpi.label }}</span>
          <span class="material-icons-round text-lg" :class="kpi.iconColor">{{ kpi.icon }}</span>
        </div>
        <div class="flex items-baseline gap-1.5">
          <span class="ds-stat-value text-3xl">{{ kpi.value }}</span>
          <span class="text-xs text-fg-3 font-medium">{{ kpi.unit }}</span>
        </div>
        <p class="text-xs mt-2 font-medium" :class="kpi.noteColor">{{ kpi.note }}</p>
      </div>
    </div>

    <!-- 明细 Tabs -->
    <div class="ds-card overflow-hidden">
      <div class="px-6 border-b border-border flex items-center justify-between flex-wrap gap-4">
        <div class="flex items-center gap-1">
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

        <div v-if="activeTab === 'component'" class="relative py-2">
          <span class="material-icons-round absolute left-3 top-1/2 -translate-y-1/2 text-fg-3" style="font-size:18px;">search</span>
          <input
            v-model="searchQuery"
            type="text"
            class="ds-input pl-10 w-56"
            placeholder="搜索组件..."
          />
        </div>
      </div>

      <!-- 成分分析 Tab -->
      <div v-if="activeTab === 'component'" class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="text-xs font-semibold text-fg-3 uppercase tracking-wider border-b border-border bg-surface-2">
              <th class="px-6 py-4">组件</th>
              <th class="px-6 py-4">供应商</th>
              <th class="px-6 py-4">当前版本</th>
              <th class="px-6 py-4">推荐版本</th>
              <th class="px-6 py-4">漏洞分布</th>
              <th class="px-6 py-4">许可证</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-border">
            <tr v-for="c in filteredComponents" :key="c.name" class="hover:bg-surface-2 transition-colors">
              <td class="px-6 py-4">
                <div class="flex flex-col">
                  <span class="text-sm font-semibold text-fg font-mono">{{ c.name }}</span>
                  <span class="text-xs text-fg-3 mt-0.5">{{ c.ecosystem }} · {{ c.language }}</span>
                </div>
              </td>
              <td class="px-6 py-4">
                <span class="text-xs text-fg-2 font-mono">{{ c.vendor }}</span>
              </td>
              <td class="px-6 py-4">
                <span class="text-xs text-fg-2 font-mono ds-num">{{ c.currentVersion }}</span>
              </td>
              <td class="px-6 py-4">
                <span
                  class="text-xs font-mono ds-num font-semibold"
                  :class="c.currentVersion !== c.recommendedVersion ? 'text-primary-fg' : 'text-fg-3'"
                >{{ c.recommendedVersion }}</span>
              </td>
              <td class="px-6 py-4">
                <div class="flex items-center gap-1">
                  <span
                    v-for="vc in vulnCells(c.vuln)"
                    :key="vc.key"
                    class="w-6 h-6 rounded-md flex items-center justify-center text-[10px] font-black"
                    :class="vc.cls"
                    :title="vc.label + '：' + vc.value"
                  >{{ vc.value }}</span>
                </div>
              </td>
              <td class="px-6 py-4">
                <span class="ds-badge" :class="licenseBadgeClass(c.license)">{{ c.license }}</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- 漏洞 Tab -->
      <div v-else-if="activeTab === 'vuln'" class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="text-xs font-semibold text-fg-3 uppercase tracking-wider border-b border-border bg-surface-2">
              <th class="px-6 py-4">CVE ID</th>
              <th class="px-6 py-4">CWE 编号</th>
              <th class="px-6 py-4">CVSS</th>
              <th class="px-6 py-4">影响组件 / 版本</th>
              <th class="px-6 py-4">修复版本</th>
              <th class="px-6 py-4">发布时间</th>
              <th class="px-6 py-4 text-right">操作</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-border">
            <tr v-for="v in vulnerabilities" :key="v.cveId" class="hover:bg-surface-2 transition-colors">
              <td class="px-6 py-4">
                <span class="text-sm font-semibold text-fg font-mono">{{ v.cveId }}</span>
              </td>
              <td class="px-6 py-4">
                <span class="text-xs text-fg-2 font-mono">{{ v.cweId }}</span>
              </td>
              <td class="px-6 py-4">
                <div class="flex items-center gap-2">
                  <span class="ds-badge" :class="severityBadge(v.severity)">{{ v.severity }}</span>
                  <span class="text-sm font-bold ds-num" :class="severityText(v.severity)">{{ v.cvss }}</span>
                </div>
              </td>
              <td class="px-6 py-4">
                <span class="text-xs text-fg-2 font-mono">{{ v.affected }}</span>
              </td>
              <td class="px-6 py-4">
                <span class="text-xs text-primary-fg font-mono font-semibold">{{ v.fixedVersion }}</span>
              </td>
              <td class="px-6 py-4">
                <span class="text-xs text-fg-2 ds-num">{{ v.publishedAt }}</span>
              </td>
              <td class="px-6 py-4 text-right">
                <button class="ds-link text-xs whitespace-nowrap" @click="$emit('open-cve', v)">详情</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- 恶意代码 Tab -->
      <div v-else-if="activeTab === 'malicious'" class="p-6">
        <div v-if="maliciousFindings.length" class="space-y-4">
          <div
            v-for="m in maliciousFindings"
            :key="m.ref + m.maliciousSubType"
            class="p-5 rounded-xl border border-border hover:border-border-strong transition-colors"
          >
            <div class="flex items-start gap-4">
              <div class="w-10 h-10 rounded-xl bg-danger-soft flex items-center justify-center shrink-0">
                <span class="material-icons-round text-danger">gpp_bad</span>
              </div>
              <div class="flex-1 min-w-0">
                <div class="flex flex-wrap items-center gap-2.5 mb-2">
                  <span class="text-sm font-bold text-fg">{{ m.repo }}</span>
                  <span class="ds-badge" style="font-size:9px;padding:1px 6px;">{{ m.refType }}</span>
                  <span class="text-xs font-mono text-fg-3">{{ m.ref }}</span>
                  <span class="ds-badge" :class="threatBadge(m.threatLevel)">{{ m.threatLevel }}</span>
                  <span class="ds-badge">{{ m.maliciousCategory }}</span>
                  <span class="ds-badge">{{ m.maliciousType }}</span>
                  <span class="ds-badge ds-badge-warning">{{ m.maliciousSubType }}</span>
                </div>
                <p class="text-xs text-fg-3 font-mono mb-2 truncate" :title="m.originalFileName">{{ m.originalFileName }}</p>
                <p class="text-sm text-fg-2 leading-relaxed">{{ m.detectResult }}</p>
                <div class="flex flex-wrap items-center gap-5 mt-3 text-xs text-fg-3">
                  <span>置信度 <span class="font-semibold text-fg-2">{{ m.confidence }}</span></span>
                  <span>{{ m.detectedAt }}</span>
                </div>
              </div>
              <button class="ds-btn ds-btn-ghost shrink-0" @click="$emit('open-malicious', m)">详情</button>
            </div>
          </div>
        </div>
        <div v-else class="py-12 text-center">
          <span class="material-icons-round text-4xl text-success">verified</span>
          <p class="text-sm text-fg-2 mt-3 font-medium">本次扫描未检出恶意特征</p>
          <p class="text-xs text-fg-3 mt-1">未检出不代表绝对安全，仅表示在当前规则集与扫描范围内的结果</p>
        </div>
      </div>

      <!-- 许可证 Tab -->
      <div v-else-if="activeTab === 'license'" class="p-6 space-y-6">
        <!-- 许可证指标（5 项） -->
        <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          <div v-for="s in licenseStats" :key="s.label" class="p-4 rounded-xl border border-border bg-surface-2">
            <div class="flex items-center justify-between mb-3">
              <span class="ds-stat-label">{{ s.label }}</span>
              <span class="material-icons-round" :class="s.iconColor" style="font-size:18px;">{{ s.icon }}</span>
            </div>
            <div class="flex items-baseline gap-1.5">
              <span class="text-2xl font-black ds-num" :class="s.valueColor || 'text-fg'">{{ s.value }}</span>
              <span v-if="s.unit" class="text-xs text-fg-3">{{ s.unit }}</span>
            </div>
            <p class="text-[10px] text-fg-3 mt-1.5">{{ s.description }}</p>
          </div>
        </div>

        <!-- 许可证权限分布 -->
        <div class="ds-card p-5">
          <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h4 class="text-sm font-semibold text-fg">许可证权限分布</h4>
              <p class="text-xs text-fg-3 mt-0.5">本仓库全部许可证条款按「允许 / 受限 / 必要」三类汇总</p>
            </div>
            <span class="ds-badge">共 {{ licenseAttrTotal }} 项条款</span>
          </div>

          <div class="flex h-3 rounded-full overflow-hidden mb-4">
            <div
              v-for="g in licenseAttrGroups"
              :key="g.key"
              :class="g.barColor"
              :style="{ width: g.percent + '%' }"
              :title="g.label + '：' + g.count + ' 项 · ' + g.percent + '%'"
            ></div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div v-for="g in licenseAttrGroups" :key="g.key" class="p-3 rounded-lg border border-border">
              <div class="flex items-center justify-between mb-1.5">
                <span class="flex items-center gap-2 text-xs font-semibold text-fg">
                  <span class="w-2 h-2 rounded-full" :class="g.barColor"></span>
                  {{ g.label }}
                </span>
                <span class="text-sm font-black ds-num" :class="g.textColor">{{ g.percent }}%</span>
              </div>
              <p class="text-[10px] text-fg-3 leading-relaxed">
                <span class="font-semibold text-fg-2 ds-num">{{ g.count }} 项</span>
                <span class="mx-1">·</span>{{ g.items.join(' / ') }}
              </p>
            </div>
          </div>
        </div>

        <!-- 许可证明细 -->
        <div class="ds-card overflow-hidden">
          <div class="px-5 py-3 border-b border-border flex items-center gap-2">
            <h4 class="text-sm font-semibold text-fg">许可证明细</h4>
            <span class="ds-badge">{{ licenseFindings.length }} 条</span>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="text-xs font-semibold text-fg-3 uppercase tracking-wider border-b border-border bg-surface-2">
                  <th class="px-4 py-4 w-12">#</th>
                  <th class="px-6 py-4">许可证名称</th>
                  <th class="px-6 py-4">许可证类型</th>
                  <th class="px-6 py-4">是否批准</th>
                  <th class="px-6 py-4 text-right">详情</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-border">
                <tr v-for="(lic, i) in licenseFindings" :key="lic.name" class="hover:bg-surface-2 transition-colors group">
                  <td class="px-4 py-4">
                    <span class="text-sm font-bold text-fg-3 ds-num">{{ i + 1 }}</span>
                  </td>
                  <td class="px-6 py-4">
                    <span class="text-sm font-semibold text-fg group-hover:text-primary-fg transition-colors">{{ lic.name }}</span>
                  </td>
                  <td class="px-6 py-4">
                    <span class="ds-badge font-mono">{{ lic.type }}</span>
                  </td>
                  <td class="px-6 py-4">
                    <span class="ds-badge" :class="lic.approved ? 'ds-badge-success' : 'ds-badge-danger'">
                      {{ lic.approved ? '已批准' : '未批准' }}
                    </span>
                  </td>
                  <td class="px-6 py-4 text-right">
                    <button class="ds-link text-xs whitespace-nowrap" @click="openLicenseDetail(lic)">
                      查看 {{ lic.name }}
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>

    <!-- 许可证详情抽屉（与「安全合规 → 许可证合规」共用同一个组件） -->
    <LicenseDetailDrawer
      :show="showLicenseDrawer"
      :license="selectedLicense"
      @close="showLicenseDrawer = false"
    />
  </div>
</template>

<script>
import LicenseDetailDrawer from './LicenseDetailDrawer.vue'
import { shortCommit } from '../constants/security.js'

export default {
  name: 'RepositorySecurity',
  components: { LicenseDetailDrawer },
  props: {
    repoName: {
      type: String,
      default: 'atomgit-core'
    },
    selectedView: {
      type: Object,
      default: () => ({ id: 'enterprise', label: '全企业视图 (Enterprise)', orgId: 'enterprise' })
    },
    // 由「扫描记录」页传入：指定要展示的某一次扫描（不传则为默认分支最新一次）
    scanOverride: {
      type: Object,
      default: null
    }
  },
  emits: ['open-scan-records', 'open-cve', 'open-malicious', 'rescan'],
  data() {
    return {
      activeTab: 'component',
      searchQuery: '',
      // 许可证详情抽屉
      showLicenseDrawer: false,
      selectedLicense: {},
      lastScanTime: '2026-09-20 10:27',
      scanType: '源码包',
      scanStatus: 'success',
      // 本次扫描的 ref 与 commit（平台侧记录：引擎不返回 git 引用，由平台 checkout 时写入）
      scannedRef: 'main',
      scannedCommit: 'e403decb6e20091b5402780a7ccd2085f98aa3cd',
      checkGroups: [
        { name: '已知安全漏洞检测', status: 'warn', statusText: '发现 4 项', dot: 'bg-warning', textColor: 'text-warning' },
        { name: 'SCA 成分分析', status: 'pass', statusText: '通过', dot: 'bg-success', textColor: 'text-success' },
        { name: '恶意代码检测', status: 'warn', statusText: '1 项待处置', dot: 'bg-warning', textColor: 'text-warning' },
        { name: '许可证合规检查', status: 'warn', statusText: '1 项未批准', dot: 'bg-warning', textColor: 'text-warning' }
      ],
      tabs: [
        { id: 'component', label: '成分分析', icon: 'pie_chart', count: 17 },
        { id: 'vuln', label: '漏洞', icon: 'bug_report', count: 15 },
        { id: 'malicious', label: '恶意代码', icon: 'gpp_bad', count: 1 },
        { id: 'license', label: '许可证', icon: 'gavel', count: 6 }
      ],
      components: [
        {
          name: 'spring-messaging', vendor: 'org.springframework', ecosystem: 'maven', language: 'Java',
          currentVersion: '4.3.7.RELEASE', recommendedVersion: '7.0.1+', license: 'eCos-2.0',
          vuln: { critical: 1, high: 0, medium: 1, low: 0 }
        },
        {
          name: 'spring-webmvc', vendor: 'org.springframework', ecosystem: 'maven', language: 'Java',
          currentVersion: '4.3.7.RELEASE', recommendedVersion: '7.0.1+', license: 'eCos-2.0',
          vuln: { critical: 1, high: 1, medium: 1, low: 1 }
        },
        {
          name: 'cxf-rt-transports-http', vendor: 'org.apache.cxf', ecosystem: 'maven', language: 'Java',
          currentVersion: '3.1.2', recommendedVersion: '3.6.9+', license: 'Apache-2.0',
          vuln: { critical: 0, high: 1, medium: 1, low: 0 }
        },
        {
          name: 'okhttp', vendor: 'com.squareup.okhttp3', ecosystem: 'maven', language: 'Java',
          currentVersion: '3.6.0', recommendedVersion: '5.2.3', license: 'Apache-2.0',
          vuln: { critical: 0, high: 0, medium: 1, low: 0 }
        },
        {
          name: 'fastjson', vendor: 'com.alibaba', ecosystem: 'maven', language: 'Java',
          currentVersion: '1.2.68', recommendedVersion: '1.2.83', license: 'Apache-2.0',
          vuln: { critical: 0, high: 2, medium: 0, low: 0 }
        },
        {
          name: 'lodash', vendor: 'npm', ecosystem: 'npm', language: 'JavaScript',
          currentVersion: '4.17.21', recommendedVersion: '4.17.22+', license: 'MIT',
          vuln: { critical: 0, high: 1, medium: 0, low: 0 }
        },
        {
          name: 'jackson-core', vendor: 'com.fasterxml.jackson.core', ecosystem: 'maven', language: 'Java',
          currentVersion: '2.11.0', recommendedVersion: '2.17.0', license: 'BSD-3-Clause',
          vuln: { critical: 0, high: 0, medium: 0, low: 0 }
        }
      ],
      // 每条带 fixedVersion 的漏洞都可由平台自动生成修复 MR（缺该字段则无法自动修）
      vulnerabilities: [
        {
          cveId: 'CVE-2018-1275', cweId: 'CWE-502', cvss: 9.8, severity: '超危',
          affected: 'spring-messaging @ 4.3.7.RELEASE', fixedVersion: '7.0.1+', publishedAt: '2018-04-12',
          ecosystem: 'maven'
        },
        {
          cveId: 'CVE-2018-8039', cweId: 'CWE-400', cvss: 8.1, severity: '高危',
          affected: 'cxf-rt-transports-http @ 3.1.2', fixedVersion: '3.6.9+', publishedAt: '2018-08-01',
          ecosystem: 'maven'
        },
        {
          cveId: 'CVE-2024-38828', cweId: 'CWE-918', cvss: 5.3, severity: '中危',
          affected: 'spring-webmvc @ 4.3.7.RELEASE', fixedVersion: '7.0.1+', publishedAt: '2024-10-14',
          ecosystem: 'maven'
        },
        {
          cveId: 'CVE-2023-30533', cweId: 'CWE-79', cvss: 7.5, severity: '高危',
          affected: 'lodash @ 4.17.21', fixedVersion: '4.17.22+', publishedAt: '2023-06-20',
          ecosystem: 'npm'
        }
      ],
      maliciousFindings: [
        {
          repo: 'atomgit-core',
          refType: '版本',
          ref: '2.43.0',
          fileName: '2.42.0.tar.gz',
          originalFileName: '2.42.0.tar.gz>/artemis-2.42.0/artemis-commons/src/main/java/org/apache/activemq/artemis/core/server/NetworkHealthCheck.java',
          maliciousCategory: 'Java',
          maliciousType: '恶意行为',
          maliciousSubType: '木马下载执行',
          threatLevel: '中危',
          confidence: '高',
          detectResult: '疑似存在木马下载执行, 包含: 文件下载行为,命令调用执行行为',
          criticalLog: '->Rule_D_HTTP_HttpURLConnection\nline[27]: import java.net.URLConnection;\nline[150]: this.addURL(new URL(address.trim()));\nline[418]: URLConnection connection = url.openConnection();\nline[420]: InputStream is = connection.getInputStream();\n->Rule_E_ProcessBuilder\nline[285]: component.start();\nline[379]: Process pingProcess = processBuilder.start();\nline[392]: ProcessBuilder builder = new ProcessBuilder(command.split(" "));',
          detectedAt: '2026-09-20 10:27'
        }
      ],
      // 字段对齐 tosslib 许可证输出：名称 / 类型（SPDX 短标识）/ 是否批准 / 版本 /
      // 集成风险 / 三类条款属性 / 描述。点「查看 xxx」打开共享的 LicenseDetailDrawer。
      licenseFindings: [
        {
          name: 'Apache License 2.0',
          type: 'apache',
          approved: true,
          version: '3.28.0',
          riskLevel: '低',
          components: ['okhttp', 'cxf-rt-transports-http'],
          attributes: {
            permitted: ['商业使用', '修改', '分发', '专利使用', '私有使用'],
            limited: ['商标使用', '责任承担', '质保担保'],
            required: ['保留版权声明', '记录修改内容']
          },
          description: '一个宽松许可证，其主要条件要求保留版权和许可证声明。贡献者明确授予专利权。许可的作品、修改版和更大的作品可以在不同条款下分发，并且无需提供源代码。'
        },
        {
          name: 'MIT License',
          type: 'mit',
          approved: true,
          version: '4.17.21',
          riskLevel: '低',
          components: ['lodash'],
          attributes: {
            permitted: ['商业使用', '修改', '分发', '私有使用'],
            limited: ['责任承担', '质保担保'],
            required: ['保留版权声明']
          },
          description: '一个极简的宽松许可证，只需保留版权与许可证声明即可自由使用、修改和分发。'
        },
        {
          name: 'BSD 3-Clause',
          type: 'bsd-3-clause',
          approved: true,
          version: '2.11.0',
          riskLevel: '低',
          components: ['jackson-core'],
          attributes: {
            permitted: ['商业使用', '修改', '分发', '私有使用'],
            limited: ['责任承担', '质保担保'],
            required: ['保留版权声明']
          },
          description: '宽松许可证，允许自由使用与分发，但不得使用原作者名义为衍生产品背书。'
        },
        {
          name: 'Mozilla Public License 2.0',
          type: 'mpl-2.0',
          approved: true,
          version: '9.0.56',
          riskLevel: '中',
          components: ['tomcat-embed-core'],
          attributes: {
            permitted: ['商业使用', '修改', '分发', '专利使用', '私有使用'],
            limited: ['商标使用', '责任承担', '质保担保'],
            required: ['保留版权声明', '记录修改内容', '源码公开（仅限 MPL 覆盖文件）']
          },
          description: '弱著佐权许可证。修改 MPL 覆盖的文件并分发时需公开该文件源码，但可与闭源代码组合。'
        },
        {
          name: 'eCos License version 2.0',
          type: 'ecos-2.0',
          approved: true,
          version: '4.3.7.RELEASE',
          riskLevel: '高',
          components: ['spring-webmvc', 'spring-messaging'],
          attributes: {
            permitted: ['商业使用', '修改', '分发'],
            limited: ['商标使用', '责任承担', '质保担保'],
            required: ['保留版权声明', '记录修改内容', '源码公开（衍生作品）']
          },
          description: '类 GPL / 源码可用型许可证，含传染性约束——衍生作品分发时需按相同条款提供源码，需法务确认后再对外交付。'
        },
        {
          name: 'Unidentified License',
          type: 'unknown',
          approved: false,
          version: '1.0.4',
          riskLevel: '高',
          components: ['internal-fork-utils'],
          attributes: {},
          description: '未能识别的许可证文本。条款归属不明确，建议人工核实后再决定是否使用。'
        }
      ]
    }
  },
  computed: {
    // 状态条展示用的 commit 缩写（7 位）；完整 sha 保留在 scannedCommit 里供悬停查看
    shortScannedCommit() {
      return shortCommit(this.scannedCommit)
    },
    // 许可证指标（5 项）：总数 / 已批准 / 未批准 / 类型 / 集成风险
    licenseStats() {
      const list = this.licenseFindings
      const approved = list.filter(l => l.approved).length
      const unapproved = list.length - approved
      const types = new Set(list.map(l => l.type)).size
      // 集成风险取最高一档
      const order = { 低: 0, 中: 1, 高: 2 }
      let risk = '低'
      list.forEach(l => {
        if ((order[l.riskLevel] ?? 0) > (order[risk] ?? 0)) risk = l.riskLevel
      })
      return [
        {
          label: '许可证总数',
          value: String(list.length),
          unit: 'Licenses',
          description: '本次扫描识别到的许可证条目',
          icon: 'gavel',
          iconColor: 'text-info'
        },
        {
          label: '已批准',
          value: String(approved),
          unit: 'Approved',
          description: '企业已批准的许可证',
          icon: 'check_circle',
          iconColor: 'text-success'
        },
        {
          label: '未批准',
          value: String(unapproved),
          unit: 'Pending',
          description: '需法务确认后方可使用',
          icon: 'error_outline',
          iconColor: unapproved ? 'text-danger' : 'text-fg-3',
          valueColor: unapproved ? 'text-danger' : 'text-fg'
        },
        {
          label: '许可证类型',
          value: String(types),
          unit: 'Types',
          description: '去重后的许可证种类数',
          icon: 'category',
          iconColor: 'text-primary-fg'
        },
        {
          label: '集成风险',
          value: risk,
          unit: '',
          description: '取全部许可证中最高的一档',
          icon: 'shield',
          iconColor: risk === '低' ? 'text-success' : 'text-warning',
          valueColor: risk === '低' ? 'text-success' : 'text-warning'
        }
      ]
    },
    // 全部许可证的三类条款汇总
    licenseAttrTotals() {
      const acc = { permitted: [], limited: [], required: [] }
      this.licenseFindings.forEach(l => {
        const a = l.attributes || {}
        acc.permitted.push(...(a.permitted || []))
        acc.limited.push(...(a.limited || []))
        acc.required.push(...(a.required || []))
      })
      return acc
    },
    licenseAttrTotal() {
      const t = this.licenseAttrTotals
      return t.permitted.length + t.limited.length + t.required.length
    },
    licenseAttrGroups() {
      const t = this.licenseAttrTotals
      const total = this.licenseAttrTotal || 1
      return [
        { key: 'permitted', label: '允许', items: t.permitted, barColor: 'bg-success', textColor: 'text-success' },
        { key: 'limited', label: '受限', items: t.limited, barColor: 'bg-warning', textColor: 'text-warning' },
        { key: 'required', label: '必要', items: t.required, barColor: 'bg-primary', textColor: 'text-primary-fg' }
      ].map(g => ({
        ...g,
        count: g.items.length,
        percent: Math.round(g.items.length / total * 100)
      }))
    },
    filteredComponents() {
      const q = this.searchQuery.trim().toLowerCase()
      if (!q) return this.components
      return this.components.filter(c =>
        c.name.toLowerCase().includes(q) || c.vendor.toLowerCase().includes(q)
      )
    },
    scanStatusBg() {
      return {
        success: 'bg-success-soft',
        scanning: 'bg-info-soft',
        failed: 'bg-danger-soft'
      }[this.scanStatus] || 'bg-surface-2'
    },
    scanStatusColor() {
      return {
        success: 'text-success',
        scanning: 'text-info',
        failed: 'text-danger'
      }[this.scanStatus] || 'text-fg-3'
    },
    scanStatusIcon() {
      return {
        success: 'verified_user',
        scanning: 'autorenew',
        failed: 'error_outline'
      }[this.scanStatus] || 'help_outline'
    },
    scanStatusText() {
      return {
        success: '扫描完成',
        scanning: '扫描中',
        failed: '扫描失败'
      }[this.scanStatus] || '未扫描'
    },
    kpis() {
      const risky = this.components.filter(c => this.hasVuln(c.vuln)).length
      const vulnTotal = this.components.reduce(
        (sum, c) => sum + c.vuln.critical + c.vuln.high + c.vuln.medium + c.vuln.low, 0
      )
      const licenses = new Set(this.components.map(c => c.license)).size
      return [
        {
          label: '组件总数', value: String(this.components.length), unit: 'Components',
          note: '本次扫描解析到的全部组件', icon: 'widgets', iconColor: 'text-info', noteColor: 'text-fg-3'
        },
        {
          label: '风险组件', value: String(risky), unit: 'Risky',
          note: '含已知漏洞的组件', icon: 'warning', iconColor: 'text-warning', noteColor: 'text-warning'
        },
        {
          label: '已知漏洞', value: String(vulnTotal), unit: 'CVEs',
          note: '按组件漏洞分布汇总', icon: 'bug_report', iconColor: 'text-danger', noteColor: 'text-danger'
        },
        {
          label: '许可证数', value: String(licenses), unit: 'Licenses',
          note: '去重后的许可证种类', icon: 'gavel', iconColor: 'text-primary-fg', noteColor: 'text-fg-3'
        },
        {
          label: '恶意代码', value: String(this.maliciousFindings.length), unit: 'Findings',
          note: '命中即阻断发布', icon: 'gpp_bad', iconColor: 'text-danger', noteColor: 'text-danger'
        }
      ]
    }
  },
  watch: {
    // 「扫描记录」页指定了某一次扫描时，状态条元信息随之切换（不指定则为默认分支最新一次）
    scanOverride: {
      handler(val) {
        if (!val) return
        this.lastScanTime = val.scanTime || this.lastScanTime
        this.scannedRef = val.ref || this.scannedRef
        this.scannedCommit = val.commit || this.scannedCommit
        this.scanStatus = val.status || this.scanStatus
      },
      immediate: true
    }
  },
  methods: {
    hasVuln(vuln) {
      return (vuln.critical + vuln.high + vuln.medium + vuln.low) > 0
    },
    // 漏洞分布四宫格（与企业版「成分分析 (SBOM)」同款）：超危 / 高危 / 中危 / 低危
    vulnCells(vuln) {
      const v = vuln || { critical: 0, high: 0, medium: 0, low: 0 }
      return [
        { key: 'c', label: '超危', value: v.critical, cls: v.critical ? 'bg-danger text-white' : 'bg-surface-2 text-fg-3' },
        { key: 'h', label: '高危', value: v.high, cls: v.high ? 'bg-warning text-white' : 'bg-surface-2 text-fg-3' },
        { key: 'm', label: '中危', value: v.medium, cls: v.medium ? 'bg-primary text-white' : 'bg-surface-2 text-fg-3' },
        { key: 'l', label: '低危', value: v.low, cls: v.low ? 'bg-info text-white' : 'bg-surface-2 text-fg-3' }
      ]
    },
    licenseBadgeClass(license) {
      if (license === 'eCos-2.0') return 'ds-badge-danger'
      if (license === 'MIT' || license === 'Apache-2.0' || license === 'BSD-3-Clause') return 'ds-badge-success'
      return ''
    },
    severityBadge(severity) {
      return {
        '超危': 'ds-badge-danger',
        '高危': 'ds-badge-warning',
        '中危': 'ds-badge-primary',
        '低危': ''
      }[severity] || ''
    },
    severityText(severity) {
      return {
        '超危': 'text-danger',
        '高危': 'text-warning',
        '中危': 'text-primary-fg',
        '低危': 'text-fg-2'
      }[severity] || 'text-fg-2'
    },
    // 威胁等级徽章（兼容「中危」与「中」两种写法）
    threatBadge(level) {
      const normalized = { 高: '高危', 中: '中危', 低: '低危' }[level] || level
      return this.severityBadge(normalized)
    },
    rescan() {
      this.$emit('rescan', this.repoName)
    },
    // 许可证 Tab 的「查看 xxx」：打开共享的许可证详情抽屉（三类条款属性 + 描述）
    openLicenseDetail(lic) {
      this.selectedLicense = lic
      this.showLicenseDrawer = true
    }
  }
}
</script>
