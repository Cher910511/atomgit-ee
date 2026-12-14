<template>
  <div class="flex flex-1 overflow-hidden bg-background-light dark:bg-background-dark">
    <!-- Sidebar：进入项目详情/看板详情时整页接管，隐藏栏目边栏 -->
    <ResourceSidebar v-if="showCategoryChrome" :active-category="currentCategory" @category-change="handleCategoryChange" />

    <!-- Main Content -->
    <main class="flex-1 overflow-y-auto">
      <!-- 移动端分类切换（与 ResourceSidebar 的分类保持双向同步） -->
      <div v-if="showCategoryChrome" class="lg:hidden px-6 pt-6">
        <select :value="currentCategory" @change="handleCategoryChange($event.target.value)" class="ds-input" aria-label="资源中心分类">
          <optgroup v-for="section in mobileSections" :key="section.title" :label="section.title">
            <option v-for="item in section.items" :key="item.id" :value="item.id">{{ item.name }}</option>
          </optgroup>
        </select>
      </div>

      <div v-if="showCategoryChrome" class="px-6 pt-6 pb-2 space-y-3">
        <!-- Resource Alert -->
        <AlertBanner
          v-model="showResourceAlert"
          type="warning"
          title="资源预警"
          icon="info"
        >
          您企业当前的存储空间已使用 856GB (85%)，接近包年套餐上限，请关注资源消耗或及时扩容
        </AlertBanner>

        <!-- System Alert -->
        <AlertBanner
          v-model="showSystemAlert"
          type="info"
          title="企业公告"
          icon="info"
        >
          AtomGit 将于本周五 22:00 进行版本升级，届时 CI/CD 服务可能会有短时闪断，请知悉
        </AlertBanner>
      </div>

      <div :class="isFullPageView ? 'p-6 lg:p-8' : 'px-6 py-4'">
        <template v-if="currentCategory === 'issues'">
          <IssueList />
        </template>
        <template v-else-if="currentCategory === 'kanban'">
          <KeepAlive><KanbanDetail
            v-if="selectedKanban"
            :key="selectedKanban.id"
            :kanban-id="selectedKanban.id"
            :kanban-name="selectedKanban.name"
            :kanban-status="selectedKanban.status"
            :board-names="kanbanNames"
            @update-board="Object.assign(selectedKanban, $event)"
            @back="selectedKanban = null"
          /></KeepAlive>
          <KanbanList v-show="!selectedKanban" @names-change="kanbanNames = $event" @select-kanban="handleSelectKanban" />
        </template>
        <template v-else-if="currentCategory === 'pull_requests'">
          <PullRequestList />
        </template>
        <template v-else-if="currentCategory === 'projects'">
          <KeepAlive><RepoDetail
            v-if="selectedRepo"
            :key="selectedRepo.id"
            :repo="selectedRepo"
            @back="selectedRepo = null"
            @rescan="handleRescanRepo"
          /></KeepAlive>
          <ProjectList v-show="!selectedRepo" @select-project="handleSelectRepo" />
        </template>
        <template v-else-if="currentCategory === 'milestones'">
          <MilestoneList />
        </template>
        <template v-else-if="currentCategory === 'lfs'">
          <LfsList />
        </template>
        <template v-else-if="currentCategory === 'warning'">
          <ResourceStats />
        </template>
        <template v-else-if="currentCategory === 'cann_image'">
          <DevImageList />
        </template>
        <template v-else-if="currentCategory === 'cann_template'">
          <DevTemplateList @open-whitelist="handleOpenWhitelist" />
        </template>
        <template v-else-if="currentCategory === 'cann_coretime'">
          <DevCoreTimeList />
        </template>
        <template v-else-if="currentCategory === 'cann_whitelist'">
          <DevWhitelistList
            :template-name="selectedTemplate.name"
            :template-id="selectedTemplate.tplId"
            @back="currentCategory = 'cann_template'"
          />
        </template>
      </div>
    </main>
  </div>
</template>

<script>
import ResourceSidebar from './ResourceSidebar.vue'
import IssueList from './IssueList.vue'
import KanbanList from './KanbanList.vue'
import KanbanDetail from './KanbanDetail.vue'
import PullRequestList from './PullRequestList.vue'
import ProjectList from './ProjectList.vue'
import RepoDetail from './RepoDetail.vue'
import MilestoneList from './MilestoneList.vue'
import LfsList from './LfsList.vue'
import ResourceStats from './ResourceStats.vue'
import AlertBanner from './AlertBanner.vue'
import DevImageList from './DevImageList.vue'
import DevTemplateList from './DevTemplateList.vue'
import DevWhitelistList from './DevWhitelistList.vue'
import DevCoreTimeList from './DevCoreTimeList.vue'

export default {
  name: 'ResourceCenter',
  components: {
    ResourceSidebar,
    IssueList,
    KanbanList,
    KanbanDetail,
    PullRequestList,
    ProjectList,
    RepoDetail,
    MilestoneList,
    LfsList,
    ResourceStats,
    AlertBanner,
    DevImageList,
    DevTemplateList,
    DevWhitelistList,
    DevCoreTimeList
  },
  props: {
    initialCategory: {
      type: String,
      default: 'issues'
    }
  },
  data() {
    return {
      currentCategory: this.initialCategory,
      selectedKanban: null,
      selectedRepo: null,
      kanbanNames: [],
      showResourceAlert: true,
      showSystemAlert: true,
      selectedTemplate: { name: 'AI Agent 编程实战环境模板', tplId: 'tpl-3a2b6457' }
    }
  },
  watch: {
    initialCategory: {
      handler(newVal) {
        if (newVal) {
          this.currentCategory = newVal
        }
      },
      immediate: true
    }
  },
  mounted() {
    // 确保在组件挂载时也检查 initialCategory
    if (this.initialCategory) {
      this.currentCategory = this.initialCategory
    }
  },
  computed: {
    // 详情类页面（项目详情 / 看板详情）整页接管：隐藏栏目边栏与资源预警横幅。
    // 理由：详情页是「进入某个对象后的独立上下文」，栏目导航此时是无关噪声；
    // 返回列表后恢复，与 GitHub 点进仓库后进入独立页面的形态一致。
    isFullPageView() {
      if (this.currentCategory === 'projects' && this.selectedRepo) return true
      if (this.currentCategory === 'kanban' && this.selectedKanban) return true
      return false
    },
    // 是否展示栏目脚手架（边栏 + 移动端选择器 + 顶部横幅）
    showCategoryChrome() {
      return !this.isFullPageView
    },
    // 移动端下拉选项：与 ResourceSidebar 的分组保持一致
    mobileSections() {
      return [
        { title: '资源中心 · Resources', items: ['issues', 'kanban', 'pull_requests', 'projects', 'milestones'] },
        { title: '预警与治理 · Security', items: ['lfs', 'warning'] },
        { title: 'CANNLab 配置管理 · CANNLab', items: ['cann_image', 'cann_template', 'cann_coretime', 'cann_whitelist'] }
      ]
    }
  },
  methods: {
    handleCategoryChange(categoryId) {
      this.currentCategory = categoryId
      this.selectedKanban = null
      this.selectedRepo = null
    },
    handleSelectKanban(kanban) {
      this.selectedKanban = kanban
    },
    handleSelectRepo(repo) {
      this.selectedRepo = repo
    },
    handleRescanRepo(repo) {
      this.$emit('rescan-repo', repo)
    },
    handleOpenWhitelist(template) {
      this.selectedTemplate = { name: template.name, tplId: template.tplId }
      this.currentCategory = 'cann_whitelist'
    }
  }
}
</script>
