<template>
  <div class="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-500">
    <!-- Search Bar -->
    <div class="relative">
      <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
        <span class="material-icons-round text-fg-3" style="font-size: 20px;">search</span>
      </div>
      <input
        type="text"
        class="ds-input pl-10"
        placeholder="搜索 Issues..."
      />
    </div>
    <!-- Filter Toolbar -->
    <div class="flex flex-col xl:flex-row xl:items-center justify-between gap-4 border-b border-border pb-4">
      <!-- Status Tabs -->
      <div class="ds-segment w-fit">
        <button
          v-for="tab in tabs"
          :key="tab.id"
          @click="activeTab = tab.id"
          :class="['ds-segment-item', { active: activeTab === tab.id }]"
        >
          <span>{{ tab.label }}</span>
          <span class="ds-segment-count ds-num">{{ tab.count }}</span>
        </button>
      </div>

      <!-- Dimension Filters -->
      <div class="flex items-center flex-wrap gap-2">
        <button v-for="filter in dimensionFilters" :key="filter" class="ds-chip">
          <span>{{ filter }}</span>
          <span class="material-icons-round">expand_more</span>
        </button>
        <div class="w-px h-5 bg-border mx-1 hidden sm:block"></div>
        <button class="ds-chip" style="border-color: transparent; background: transparent;">
          <span class="material-icons-round">sort</span>
          <span>排序</span>
        </button>
      </div>
    </div>

    <!-- Issue List -->
    <div class="space-y-3">
      <div
        v-for="issue in filteredIssues"
        :key="issue.id"
        class="ds-card ds-card-hover p-4 group relative cursor-pointer"
      >
        <div class="flex items-start gap-4">
          <div class="mt-1 flex-shrink-0">
            <span
              class="material-icons-round"
              style="font-size: 20px;"
              :class="statusColorClass(issue.status)"
            >
              {{ statusIcon(issue.status) }}
            </span>
          </div>
          <div class="flex-1 min-w-0">
            <div class="flex items-center justify-between mb-1.5">
              <div class="flex items-center gap-2 pr-20">
                <h3 class="font-semibold text-fg truncate group-hover:text-primary transition-colors" style="font-size: var(--ds-text-lg); margin: 0;">
                  {{ issue.title }}
                </h3>
                <span
                  v-for="label in issue.labels"
                  :key="label.name"
                  :class="[
                    'ds-badge whitespace-nowrap font-semibold',
                    labelClasses(label.color)
                  ]"
                >
                  <span v-if="label.icon" class="material-icons-round" style="font-size: 12px;">{{ label.icon }}</span>
                  {{ label.name }}
                </span>
              </div>
              <div class="flex items-center text-fg-3 space-x-4 flex-shrink-0" style="font-size: var(--ds-text-xs);">
                <span class="flex items-center gap-1 ds-num"><span class="material-icons-round" style="font-size: 14px;">chat_bubble_outline</span> {{ issue.comments }}</span>
                <span class="flex items-center gap-1"><span class="material-icons-round" style="font-size: 14px;">schedule</span> {{ issue.updatedAt }}</span>
              </div>
            </div>

            <div class="flex items-center text-fg-2 space-x-2 flex-wrap gap-y-1" style="font-size: var(--ds-text-xs);">
              <span class="font-mono text-fg-3">{{ issue.repo }} #{{ issue.number }}</span>
              <span class="w-1 h-1 rounded-full bg-border-strong"></span>
              <div class="flex items-center gap-1">
                <img v-if="issue.author.avatar" :src="issue.author.avatar" alt="" class="w-4 h-4 rounded-full shadow-xs">
                <span v-else class="w-4 h-4 rounded-full bg-surface-2 border border-border flex items-center justify-center font-bold text-fg-3" style="font-size: 8px;">{{ issue.author.name[0] }}</span>
                <span>{{ issue.author.name }} {{ issue.createdAt }}</span>
              </div>

              <template v-if="issue.assignees && issue.assignees.length">
                <span class="w-1 h-1 rounded-full bg-border-strong"></span>
                <div class="flex -space-x-1.5 overflow-hidden">
                  <!-- 列表项仅含头像 URL、无唯一业务字段，且为纯静态展示不增删排序，故保留 index 作为 key -->
                  <img
                    v-for="(assignee, idx) in issue.assignees.slice(0, 3)"
                    :key="idx"
                    :src="assignee.avatar"
                    alt=""
                    class="inline-block h-4 w-4 rounded-full ring-2 ring-surface"
                  />
                </div>
                <span class="text-fg-3 ml-1" v-if="issue.assignees.length > 3">+{{ issue.assignees.length - 3 }} 负责</span>
                <span class="text-fg-3 ml-1" v-else>负责</span>
              </template>
            </div>
          </div>
        </div>

        <!-- Hover Actions -->
        <div class="hidden group-hover:flex items-center space-x-1 absolute right-4 top-3 bg-surface shadow-sm border border-border rounded-md p-1 z-10">
          <button class="p-1 text-fg-3 hover:text-primary hover:bg-surface-2 transition-all rounded" title="Assign to me">
            <span class="material-icons-round" style="font-size: 18px;">person_add</span>
          </button>
          <button class="p-1 text-fg-3 hover:text-info hover:bg-surface-2 transition-all rounded" title="Preview">
            <span class="material-icons-round" style="font-size: 18px;">visibility</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Pagination -->
    <div class="mt-8 flex justify-center pb-4">
      <nav aria-label="Pagination" class="flex items-center space-x-1">
        <button class="ds-btn ds-btn-ghost" style="height: 32px; padding: 0 12px; font-size: var(--ds-text-sm);">
          <span class="material-icons-round" style="font-size: 16px;">chevron_left</span> 上一页
        </button>
        <button class="ds-nav-selected ds-btn" style="height: 32px; padding: 0 14px; font-size: var(--ds-text-sm);">1</button>
        <button class="ds-btn ds-btn-ghost" style="height: 32px; padding: 0 14px; font-size: var(--ds-text-sm);">2</button>
        <button class="ds-btn ds-btn-ghost hidden md:inline-flex" style="height: 32px; padding: 0 14px; font-size: var(--ds-text-sm);">3</button>
        <span class="relative inline-flex items-center px-3 py-2 font-bold text-fg-3" style="font-size: var(--ds-text-sm);">...</span>
        <button class="ds-btn ds-btn-ghost hidden md:inline-flex" style="height: 32px; padding: 0 14px; font-size: var(--ds-text-sm);">100</button>
        <button class="ds-btn ds-btn-ghost" style="height: 32px; padding: 0 12px; font-size: var(--ds-text-sm);">
          下一页 <span class="material-icons-round" style="font-size: 16px;">chevron_right</span>
        </button>
      </nav>
    </div>

    <p class="text-center ds-stat-label mt-12 mb-4" style="margin-bottom: var(--ds-space-4);">AtomGit Enterprise · © 2024</p>
  </div>
</template>

<script>
import AlertBanner from './AlertBanner.vue'

export default {
  name: 'IssueList',
  components: {
    AlertBanner
  },
  data() {
    return {
      showAlert: true,
      activeTab: 'open',
      dimensionFilters: ['所属组织', '所属项目', '负责人', 'Label'],
      issues: [
        {
          id: 1,
          title: '[Bug] The issue of occupying space in the non displayed part of a semicircle pie chart',
          status: 'open',
          repo: 'csdn / jupyter',
          number: 1,
          labels: [
            { name: 'bug', color: 'red' }
          ],
          author: { name: 'Aresn', avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBC6hl4O-drgAKltrTuPrT_UIJm3lYmpVEdMEO4xtCA9KiG04QS4vKLa9JoMOpNeiwLO0sJt9AQ1FpOCwo4dY3kdoJ47jiYeW1CywweZjIiaLfmD_hfauRat5F-WM1sbstNDeyt99ViSEyfU9GKjr187krzy5Yizyeh4keJdNmjTka4eI-r9ZCrN8zOM-0tt49nimuQ0GfwizeFyXNam-hO8Ajjx8DyPLN7TRzQHQllj5cv4oyc7w90kaYCj6PSd5_pBft4HPzUwvsN' },
          createdAt: '1 周前创建',
          updatedAt: '12小时前',
          comments: 23,
          assignees: [
            { avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCa7BzYBNBBWe_HAb3kAt0PiSz1-TAOCbT1hUbJgrYgPj9Cp9IgbA5wX8orbHZqrp9b8bvXgFAZ7Jl9ahsxa5NhYcwSiozPxnvMJuIQbhlHfzV4Ukz_tysjBTqIOrrO_pGliaC9r2ZkVlyLOkPWSAkJ23lxE-Kn-xJHZu9QKyz4mBqv7G8oIw_wpYTgpyzosJ-WWdS-yniwzoJxCnJgl0YTPha_jSdaK0I7bUKI_iT2iCP5uLw25Y3hVM-GXLIg9DX9cpYkIMf77wpG' },
            { avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCNoIeLPTpEOTg9Zng1308IrI8s0Z_0MOENFiEqivkFUIN3MMQIzldRs3lyJme30Oqmy9qfEeCiVvnh957kYEYoHwLIEDvrQ9JEJuDFbqFe_7xeBwdgeWJijM2b31JenJyobfbDu_hbKxiuPMMFo6VpSR9GLoBwYgEtTZTPCugdAD-MGIqRRN3xdFkYiqWrDV7LlEPxvwBCQu4bUYlekYXeEM9mCMvWFOjRgocQs9wYvAUAUoTQBDjzyAPIPMi4xoqSr1YdRFTKwvw5' },
            { avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCjKmL03hzI-7lS5ZFKDZD3L84sxMgmugW1HOqy9oXBBedJeRyhUAJfgMaoKX5nHWs_SmeLJaxOWakO5lFau1L6xnhWMPIwXS73DE6ffYI9ERj5X6gxvtRvdZQkJO6HxMA6R6uSj6_DX-CuFvS3S93miJONIwsEt29BZ1YD82D10JiX5DSdMWkIySa79TTPXx1dpONHwMxs9WsYVc8-RlkandDgRivf4d73hQsZa4O6brEr8s_F6nCntcFebDZEAn6Tqqc888G7fTZq' }
          ]
        },
        {
          id: 2,
          title: 'removeData',
          status: 'open',
          repo: 'csdn / jupyter-notebook',
          number: 1,
          labels: [],
          author: { name: 'Aresn', avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuB1sGRrFm-G6emY_jIxBAlDrVRQalyMwPN9qnmv0zZxzgCeSqFAxbH5OSRvG7Ul0u0aboBXJazYfIOeCT402ybwf3ordpXpwxqZHpLy_lKi6jeroIYXQMSyxeNEO2DsU7JpIxZCArU4GKWa_otZX9ghu6txfMVhpiYhqyPVbD3lamzUIJi7vBc8Lj3KWO_spWxDbZsZbQME1QCX3-FKs9N9Md7OQ1TURt2bL-lxNqfNMzgkxgFCS_mBCPOUcCS2ytPmkWl5w7A79TjR' },
          createdAt: '1 周前创建',
          updatedAt: '12小时前',
          comments: 23,
          assignees: [
            { avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCZvvXIwgEbm4Xj6Hd_qvYzUXIiX6BVvaXs_P0fzPXXUojHrPDWNDc0g1fldZ9BvMUoDPjYp0P1nasJrQlnaiIjk81F-0FO2fyPv2eVQYyd2U10kAfIzwS_Dsm4RJh0voIbYhfSE9vDA0gY-IIxUaxAzkP4H9mXlwFrWqGe_B83IUsqFPRaSATjY5zcDJKFs9NNW6cRXKvA5Az8GLr5nuB6I81sN51fgtGaJosHK4u5zfHSWt1u3Dr5iZN6UwM6uuu17fpwpy3TJZz8' }
          ]
        },
        {
          id: 3,
          title: '[Bug] Heatmap in some Size show a blank space at left top',
          status: 'closed',
          repo: 'csdn / jupyter-notebook',
          number: 1,
          labels: [
            { name: 'documentation', color: 'blue' },
            { name: 'help wanted', color: 'green' }
          ],
          author: { name: 'Aresn', avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBC6hl4O-drgAKltrTuPrT_UIJm3lYmpVEdMEO4xtCA9KiG04QS4vKLa9JoMOpNeiwLO0sJt9AQ1FpOCwo4dY3kdoJ47jiYeW1CyweZjIiaLfmD_hfauRat5F-WM1sbstNDeyt99ViSEyfU9GKjr187krzy5Yizyeh4keJdNmjTka4eI-r9ZCrN8zOM-0tt49nimuQ0GfwizeFyXNam-hO8Ajjx8DyPLN7TRzQHQllj5cv4oyc7w90kaYCj6PSd5_pBft4HPzUwvsN' },
          createdAt: '1 周前创建',
          updatedAt: '12小时前',
          comments: 23,
          assignees: []
        },
        {
          id: 4,
          title: 'Issue 详情头部描述组件需要适配移动端触屏反馈',
          status: 'open',
          repo: 'csdn / jupyter-notebook',
          number: 1,
          labels: [
            { name: 'verified', color: 'green', icon: 'check' },
            { name: 'bug', color: 'red' }
          ],
          author: { name: 'Aresn', avatar: null },
          createdAt: '昨天创建',
          updatedAt: '刚才',
          comments: 5,
          assignees: [
            { avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDKsmRdFvu1M_mOlfUcZ3CZUGGl_7cWxFzGMDpZjFrziGI_1WbqnzMQBn4VPJpeNaabIeRPFjH96H5EQg_LGLN5k3kL4dKueHyxCpednPy6tRwzECut4GXCpQ_2A6QfFYaZpAq44kHU3sy6U3ubLWdxMaiyiwTWL89_ZvFflM-ReZ_jEadAzUF_GK1wOJ6bV_X-xFVWnD2RfNhjFzjwYw1iv2RWUtsFsqj86UNfTD_xu_qQfbFesieu6OwjcvpmPgtak1Xp-1xBmj6X' }
          ]
        }
      ]
    }
  },
  computed: {
    /* tabs 计数由 issues 实际数据动态统计，保证与列表一致 */
    tabCounts() {
      return {
        open: this.issues.filter(i => i.status === 'open').length,
        closed: this.issues.filter(i => i.status === 'closed').length,
        all: this.issues.length
      }
    },
    tabs() {
      return [
        { id: 'open', label: '开启中', count: this.tabCounts.open },
        { id: 'closed', label: '已关闭', count: this.tabCounts.closed },
        { id: 'all', label: '全部', count: this.tabCounts.all }
      ]
    },
    filteredIssues() {
      if (this.activeTab === 'all') return this.issues
      return this.issues.filter(i => i.status === this.activeTab)
    }
  },
  methods: {
    statusIcon(status) {
      if (status === 'closed') return 'check_circle'
      return 'adjust'
    },
    statusColorClass(status) {
      /* DS 语义：开启=success，已关闭=primary（原 purple 已并入品牌色） */
      if (status === 'closed') return 'text-primary'
      return 'text-success'
    },
    labelClasses(color) {
      /* DS 功能色浅底徽章 */
      const map = {
        red: 'bg-danger-soft text-danger',
        green: 'bg-success-soft text-success',
        blue: 'bg-info-soft text-info',
        gray: 'bg-surface-2 text-fg-2 border-border',
        purple: 'bg-primary-soft text-primary'
      }
      return map[color] || map.gray
    }
  }
}
</script>
