<template>
  <nav class="bg-surface border-b border-border sticky top-0 z-50" style="height: var(--ds-header-h);">
    <div class="layout-container header-content h-full flex items-center justify-between gap-2">
      <!-- Logo and Company Name -->
      <div class="flex items-center gap-3 min-w-0">
        <div class="w-8 h-8 shrink-0 rounded-md bg-gradient-to-br from-red-400 to-red-600 flex items-center justify-center text-white font-bold text-sm shadow-xs">
          A
        </div>
        <div class="flex items-center gap-2.5 min-w-0">
          <span class="font-bold text-fg truncate" :title="companyName" style="font-size: var(--ds-text-lg);">{{ companyName }}</span>
          <span class="ds-badge hidden sm:inline-flex shrink-0">企业版</span>
        </div>
      </div>

      <!-- Search Bar -->
      <div class="hidden md:block flex-1 min-w-0 max-w-2xl mx-6 xl:mx-12">
        <div class="relative">
          <span class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <span class="material-icons-round text-fg-3" style="font-size: 20px;">search</span>
          </span>
          <input
            v-model="searchQuery"
            class="ds-input pl-10 pr-12"
            :placeholder="searchPlaceholder"
            type="text"
            @keyup.enter="handleSearch"
          />
          <div class="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
            <kbd class="ds-badge" style="height: 20px; padding: 0 6px;">/</kbd>
          </div>
        </div>
      </div>

      <!-- Action Buttons -->
      <div class="header-actions flex shrink-0 items-center gap-1 sm:gap-2 lg:gap-4">
        <button class="ds-btn ds-btn-primary create-project-button" aria-label="新建项目" @click="handleCreateProject">
          <span class="material-icons-round">add</span><span class="hidden lg:inline">新建项目</span>
        </button>
        <div class="hidden lg:block h-5 w-px bg-border"></div>
        <div class="flex items-center gap-1 sm:gap-1.5">
          <button class="ds-btn-icon relative" title="通知" @click="handleNotifications">
            <span class="material-icons-round" style="font-size: 22px;">notifications_none</span>
            <span
              v-if="hasNotifications"
              class="absolute top-1.5 right-1.5 block h-2 w-2 rounded-full bg-danger ring-2 ring-surface"
            ></span>
          </button>

          <!-- Theme Toggle -->
          <button
            class="ds-btn-icon"
            :title="theme === 'dark' ? '切换到亮色模式' : '切换到暗色模式'"
            @click="toggleTheme"
          >
            <span class="material-icons-round" style="font-size: 22px;">
              {{ theme === 'dark' ? 'light_mode' : 'dark_mode' }}
            </span>
          </button>

          <button class="ds-btn-icon" title="帮助" @click="handleHelp">
            <span class="material-icons-round" style="font-size: 22px;">help_outline</span>
          </button>

          <button
            type="button"
            aria-label="账户信息"
            class="ds-avatar w-8 h-8 shrink-0 bg-pink-100 dark:bg-pink-900/50 text-pink-600 dark:text-pink-300 text-sm hover:shadow-md ml-1"
            @click="handleUserProfile"
          >
            {{ userInitials }}
          </button>
        </div>
      </div>
    </div>
  </nav>
</template>

<script>
import { useTheme } from '../composables/useTheme'

export default {
  name: 'AppHeader',
  props: {
    companyName: {
      type: String,
      default: 'Acme Corp'
    },
    userInitials: {
      type: String,
      default: 'JS'
    },
    hasNotifications: {
      type: Boolean,
      default: true
    },
    searchPlaceholder: {
      type: String,
      default: '在 AtomGit 中搜索项目、代码或成员...'
    }
  },
  setup() {
    const { theme, toggleTheme } = useTheme()
    return { theme, toggleTheme }
  },
  data() {
    return {
      searchQuery: ''
    }
  },
  methods: {
    handleSearch() {
      this.$emit('search', this.searchQuery)
    },
    handleCreateProject() {
      this.$emit('create-project')
    },
    handleNotifications() {
      this.$emit('notifications')
    },
    handleHelp() {
      this.$emit('help')
    },
    handleUserProfile() {
      this.$emit('user-profile')
    }
  }
}
</script>

<style scoped>
@media (max-width: 767px) {
  .header-content { padding-left: 16px; padding-right: 16px; }
  .header-actions .ds-btn-icon { width: 32px; height: 32px; }
  .create-project-button { width: 32px; padding: 0; }
}
</style>
