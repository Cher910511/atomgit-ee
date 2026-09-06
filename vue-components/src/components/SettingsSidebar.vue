<template>
  <aside class="w-full lg:w-64 flex-shrink-0 bg-surface-light dark:bg-surface-dark border-r border-border-light dark:border-border-dark overflow-y-auto custom-scrollbar lg:h-full">
    <label class="block lg:hidden p-4 text-sm text-fg">企业管理栏目
      <select :value="activeCategory" @change="$emit('category-change', $event.target.value)" class="ds-input mt-2">
        <optgroup v-for="section in sections" :key="section.title" :label="section.title"><option v-for="item in section.items" :key="item.id" :value="item.id">{{ item.name }}{{ item.id === 'orgs' && orgCount !== null ? `（${orgCount}）` : '' }}</option></optgroup>
      </select>
    </label>
    <div class="hidden lg:block py-8 px-4 space-y-8">
      <div v-for="section in sections" :key="section.title">
        <h3 class="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4 px-2">{{ section.title }}</h3>
        <nav class="space-y-1">
          <a
            v-for="item in section.items"
            :key="item.id"
            href="#"
            @click.prevent="$emit('category-change', item.id)"
            :class="[
              activeCategory === item.id
                ? 'bg-slate-900 text-white shadow-xl shadow-slate-200 dark:shadow-slate-900/20 active:scale-95 active'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800',
              'group flex items-center justify-between px-4 py-3.5 text-sm font-bold rounded-xl transition-all no-underline'
            ]"
          >
            <div class="flex items-center">
              <span
                class="material-icons-round mr-3 text-xl"
                :class="activeCategory === item.id ? 'text-white' : 'text-slate-400 group-hover:text-slate-500'"
              >
                {{ item.icon }}
              </span>
              {{ item.name }}
            </div>
            <span 
              v-if="item.id === 'orgs' ? orgCount !== null : item.count"
              :class="[
                'text-[10px] px-1.5 py-0.5 rounded-lg font-black',
                activeCategory === item.id ? 'bg-white/20 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
              ]"
            >
              {{ item.id === 'orgs' ? orgCount : item.count }}
            </span>
          </a>
        </nav>
      </div>
    </div>
  </aside>
</template>

<script>
export default {
  name: 'SettingsSidebar',
  props: {
    orgCount: { type: Number, default: null },
    activeCategory: {
      type: String,
      default: 'members'
    }
  },
  data() {
    return {
      sections: [
        {
          title: '组织与成员',
          items: [
            { id: 'basic_info', name: '企业信息', icon: 'business' },
            { id: 'members', name: '企业成员管理', icon: 'group', count: 121 },
            { id: 'roles', name: '角色与权限', icon: 'badge', count: 12 },
            { id: 'orgs', name: '组织管理', icon: 'domain' }
          ]
        },
        {
          title: 'DevOps 基础设施',
          items: [
            { id: 'runners', name: '构建资源 (Runners)', icon: 'layers' },
            { id: 'webhooks', name: '企业 WebHooks', icon: 'webhook' }
          ]
        },
        {
          title: '安全与策略',
          items: [
            { id: 'rulesets', name: 'Rulesets 规则集', icon: 'policy', count: 20 },
            { id: 'ip_whitelist', name: 'IP 白名单', icon: 'network_check' },
            { id: 'cla_config', name: '合规设置 (CLA)', icon: 'gavel' },
            { id: 'audit_logs', name: '审计日志', icon: 'receipt_long' }
          ]
        },
        {
          title: '运营配置',
          items: [
            { id: 'issue_conf', name: 'Issue 字段配置', icon: 'settings_applications' },
            { id: 'announcements', name: '企业公告', icon: 'campaign' },
            { id: 'wiki_sync', name: 'Wiki 同步', icon: 'sync_alt' }
          ]
        }
      ]
    }
  }
}
</script>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 4px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(148, 163, 184, 0.15);
  border-radius: 0.75rem;
}
</style>
