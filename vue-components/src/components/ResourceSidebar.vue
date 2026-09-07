<template>
  <aside class="w-full lg:w-64 flex-shrink-0 bg-surface-light dark:bg-surface-dark border-r border-border-light dark:border-border-dark overflow-y-auto custom-scrollbar lg:h-full shadow-sm">
    <!-- 移动端分类切换（<lg 屏幕用下拉替代侧栏） -->
    <label class="block lg:hidden p-4 text-sm text-fg">资源中心栏目
      <select :value="activeCategory" @change="$emit('category-change', $event.target.value)" class="ds-input mt-2">
        <optgroup v-for="section in sections" :key="section.title" :label="section.title">
          <option v-for="item in section.items" :key="item.id" :value="item.id">{{ item.name }}</option>
        </optgroup>
      </select>
    </label>
    <div class="hidden lg:block py-8 px-4 space-y-8">
      <div>
        <h3 class="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4 px-3 opacity-70">资源中心 · Resources</h3>
        <nav class="space-y-1">
          <a
            v-for="item in resourceItems"
            :key="item.id"
            href="#"
            @click.prevent="$emit('category-change', item.id)"
            :class="[
              activeCategory === item.id
                ? 'ds-nav-selected active'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800',
              'group flex items-center justify-between px-4 py-3 text-sm font-bold rounded-xl transition-all no-underline'
            ]"
          >
            <div class="flex items-center">
              <span
                class="material-icons-round mr-3 text-lg"
                :class="activeCategory === item.id ? 'text-primary' : 'text-slate-400 group-hover:text-slate-500'"
              >
                {{ item.icon }}
              </span>
              {{ item.name }}
            </div>
            <span
              :class="[
                activeCategory === item.id
                  ? 'ds-nav-count'
                  : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400 group-hover:bg-slate-200 dark:group-hover:bg-slate-600',
                'py-0.5 px-2 rounded-full text-xs transition-colors'
              ]"
            >
              {{ item.count }}
            </span>
          </a>
        </nav>
      </div>

      <div>
        <h3 class="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4 px-3 opacity-70">预警与治理 · Security</h3>
        <nav class="space-y-1">
          <a
            v-for="item in warningItems"
            :key="item.id"
            href="#"
            @click.prevent="$emit('category-change', item.id)"
            :class="[
              activeCategory === item.id
                ? 'ds-nav-selected active'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800',
              'group flex items-center px-4 py-3 text-sm font-bold rounded-xl transition-colors no-underline'
            ]"
          >
            <span
              class="material-icons-round mr-3 text-lg"
              :class="activeCategory === item.id ? 'text-primary' : 'text-slate-400 group-hover:text-slate-500'"
            >
              {{ item.icon }}
            </span>
            {{ item.name }}
          </a>
        </nav>
      </div>

      <div>
        <h3 class="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4 px-3 opacity-70">CANNLab 配置管理 · CANNLab</h3>
        <nav class="space-y-1">
          <a
            v-for="item in cannItems"
            :key="item.id"
            href="#"
            @click.prevent="$emit('category-change', item.id)"
            :class="[
              activeCategory === item.id
                ? 'ds-nav-selected active'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800',
              'group flex items-center justify-between px-4 py-3 text-sm font-bold rounded-xl transition-all no-underline'
            ]"
          >
            <div class="flex items-center">
              <span
                class="material-icons-round mr-3 text-lg"
                :class="activeCategory === item.id ? 'text-primary' : 'text-slate-400 group-hover:text-slate-500'"
              >
                {{ item.icon }}
              </span>
              {{ item.name }}
            </div>
            <span
              :class="[
                activeCategory === item.id
                  ? 'ds-nav-count'
                  : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400 group-hover:bg-slate-200 dark:group-hover:bg-slate-600',
                'py-0.5 px-2 rounded-full text-xs transition-colors'
              ]"
            >
              {{ item.count }}
            </span>
          </a>
        </nav>
      </div>
    </div>
  </aside>
</template>

<script>
export default {
  name: 'ResourceSidebar',
  props: {
    activeCategory: {
      type: String,
      default: 'issues'
    }
  },
  data() {
    return {
      resourceItems: [
        { id: 'issues', name: '企业 Issues', icon: 'adjust', count: 121 },
        { id: 'kanban', name: '企业看板', icon: 'view_kanban', count: 121 },
        { id: 'pull_requests', name: 'Pull Requests', icon: 'call_merge', count: 132 },
        { id: 'projects', name: '企业项目', icon: 'folder_copy', count: 65 },
        { id: 'milestones', name: '企业里程碑', icon: 'flag', count: 121 }
      ],
      warningItems: [
        { id: 'lfs', name: '企业 LFS', icon: 'storage' },
        { id: 'warning', name: '资源使用预警', icon: 'warning' }
      ],
      cannItems: [
        { id: 'cann_image', name: '开发环境镜像管理', icon: 'dns', count: 28 },
        { id: 'cann_template', name: '模板管理', icon: 'dashboard_customize', count: 17 },
        { id: 'cann_coretime', name: '卡时核时管理', icon: 'timelapse', count: 10 },
        { id: 'cann_whitelist', name: '用户名单管理', icon: 'verified_user', count: 12 }
      ]
    }
  },
  computed: {
    // 移动端下拉选项：与桌面侧栏分组保持一致
    sections() {
      return [
        { title: '资源中心 · Resources', items: this.resourceItems },
        { title: '预警与治理 · Security', items: this.warningItems },
        { title: 'CANNLab 配置管理 · CANNLab', items: this.cannItems }
      ]
    }
  }
}
</script>
