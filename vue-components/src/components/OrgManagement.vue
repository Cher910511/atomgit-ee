<template>
  <div class="space-y-10 animate-in fade-in slide-in-from-bottom-2 duration-500">
    <!-- Global Alerts -->
    <GlobalAlerts page-name="org-management" />
    <p class="text-sm text-fg-2">组织与成员均为示例数据，修改保留在本次企业管理会话中，刷新或离开企业管理后重置，不影响真实组织或企业成员权限。</p>
    <p v-if="notice" role="status" class="ds-card p-4 text-sm text-fg-2">{{ notice }}</p>

    <!-- Header -->
    <div class="flex flex-wrap items-center justify-between gap-4 px-2">
      <div>
        <h1 class="text-2xl font-semibold text-fg">组织管理</h1>
        <p class="text-sm text-fg-2 mt-2">管理组织资料及组织内成员权限</p>
      </div>
      <div class="flex items-center gap-3">
        <button 
          class="ds-btn ds-btn-ghost"
          @click="inviteError = ''; showInviteModal = true"
        >
          <span class="material-icons-round text-lg">link</span>
          关联已有组织
        </button>
        <button 
          class="ds-btn ds-btn-primary"
          @click="createError = ''; showCreateModal = true"
        >
          <span class="material-icons-round text-lg">add_business</span>
          添加组织
        </button>
      </div>
    </div>

    <!-- Org List Table -->
    <div class="ds-card overflow-x-auto">
      <table class="w-full min-w-[720px] text-left border-collapse">
        <thead>
          <tr class="bg-slate-50/50 dark:bg-slate-800/50 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] border-b border-slate-100 dark:border-slate-800">
            <th class="px-8 py-5 w-4/12">组织名称</th>
            <th class="px-8 py-5 w-2/12">可见性</th>
            <th class="px-8 py-5 w-2/12">成员数量</th>
            <th class="px-8 py-5 w-2/12">创建时间</th>
            <th class="px-8 py-5 w-2/12 text-right">操作</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
          <tr v-for="org in orgs" :key="org.id" class="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors group cursor-pointer" @click="$emit('select-org', org)">
            <td class="px-8 py-6">
              <div class="flex items-center gap-4">
                <div class="w-10 h-10 rounded-lg bg-slate-900 dark:bg-slate-700 flex items-center justify-center text-white font-black text-sm shadow-md">
                   {{ org.initials }}
                </div>
                <div>
                   <h3 class="text-sm font-bold text-slate-900 dark:text-white group-hover:text-primary transition-colors">{{ org.name }}</h3>
                   <p class="text-[10px] text-slate-500 font-mono mt-0.5">atomgit.com/{{ org.slug }}</p>
                </div>
              </div>
            </td>
            <td class="px-8 py-6">
               <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest border"
                 :class="org.visibility === 'public' ? 'bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 border-green-200 dark:border-green-800' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700'"
               >
                 <span class="material-icons-round text-[14px]">{{ org.visibility === 'public' ? 'public' : 'lock' }}</span>
                 {{ org.visibility === 'public' ? '公开' : '私有' }}
               </span>
            </td>
            <td class="px-8 py-6">
               <div class="flex items-center gap-2">
                 <span class="text-sm font-bold text-slate-900 dark:text-white ds-num">{{ org.members.length }}</span>
                 <span class="text-xs text-slate-400">人</span>
               </div>
            </td>
            <td class="px-8 py-6">
               <span class="text-xs font-medium text-slate-500 dark:text-slate-400">{{ org.createdAt }}</span>
            </td>
            <td class="px-8 py-6 text-right">
              <div class="flex items-center justify-end gap-1">
                 <button 
                  class="p-2 rounded-lg text-slate-400 hover:text-primary hover:bg-slate-100 dark:hover:bg-slate-800 transition-all" 
                  title="成员管理" 
                  @click.stop="handleManageMembers(org)"
                 >
                    <span class="material-icons-round text-lg">group</span>
                 </button>
                 <button 
                  class="p-2 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-all" 
                  title="组织设置" 
                  @click.stop="handleManageSettings(org)"
                 >
                    <span class="material-icons-round text-lg">settings</span>
                 </button>
                 <button 
                  class="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all" 
                  title="删除组织" 
                  @click.stop="handleDelete(org)"
                 >
                    <span class="material-icons-round text-lg">delete</span>
                 </button>
              </div>
            </td>
          </tr>
          <!-- Empty State -->
          <tr v-if="orgs.length === 0">
            <td colspan="5" class="px-8 py-12 text-center text-slate-400 dark:text-slate-600">
              <div class="flex flex-col items-center gap-3">
                <span class="material-icons-round text-4xl opacity-50">domain_disabled</span>
                <span class="text-xs font-bold uppercase tracking-widest">暂无组织，请点击右上角新建</span>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- New Org Modal -->
    <NewOrgModal
      :show="showCreateModal"
      :error="createError"
      @close="showCreateModal = false"
      @submit="handleCreateOrg"
    />

    <!-- Invite Org Modal -->
    <InviteOrgModal
      :show="showInviteModal"
      :error="inviteError"
      @close="showInviteModal = false"
      @submit="handleInviteOrg"
    />
    <!-- 删除组织确认弹窗（原生 dialog，替代原生 confirm） -->
    <dialog ref="removeDialog" class="ds-card text-fg p-6 w-[calc(100%_-_2rem)] max-w-lg" aria-labelledby="remove-org-title">
      <h2 id="remove-org-title" class="ds-section-title">删除组织</h2>
      <p class="my-5 text-sm text-fg-2">确认删除「{{ removingOrg?.name }}」的组织示例及其成员配置吗？此操作仅影响当前企业管理会话。</p>
      <div class="flex justify-end gap-3">
        <button autofocus class="ds-btn ds-btn-ghost" @click="$refs.removeDialog.close()">取消</button>
        <button class="ds-btn ds-btn-primary text-danger" @click="confirmDeleteOrg">确认删除</button>
      </div>
    </dialog>
    <dialog ref="settingsEditor" class="ds-card text-fg p-6 w-[calc(100%_-_2rem)] max-w-xl max-h-[85vh] overflow-y-auto" aria-labelledby="org-settings-title">
      <form class="space-y-5" @submit.prevent="saveSettings">
        <h2 id="org-settings-title" class="ds-section-title">组织设置 · {{ activeOrg?.name }}</h2>
        <p class="text-sm text-fg-2">仅修改此组织的示例资料。组织标识不可修改。</p>
        <label class="block text-sm">组织名称<input v-model="settingsDraft.name" autofocus required maxlength="100" class="ds-input w-full mt-2" /></label>
        <p class="text-sm text-fg-2 break-all">组织标识：{{ activeOrg?.slug }}</p>
        <label class="block text-sm">组织描述<textarea v-model="settingsDraft.description" maxlength="500" rows="3" class="ds-input w-full h-auto py-2 mt-2"></textarea></label>
        <label class="block text-sm">可见性<select v-model="settingsDraft.visibility" class="ds-input w-full mt-2"><option value="private">私有</option><option value="public">公开</option></select></label>
        <label v-if="activeOrg?.conflictRole" class="block text-sm">关联时的冲突角色策略<select v-model="settingsDraft.conflictRole" class="ds-input w-full mt-2"><option value="member">成员</option><option value="admin">管理员</option><option value="guest">访客</option></select><span class="block mt-2 text-fg-2">仅保存示例策略，不修改已有成员角色。</span></label>
        <p v-if="editorError" role="alert" class="text-sm text-danger">{{ editorError }}</p>
        <div class="flex justify-end gap-3"><button type="button" class="ds-btn ds-btn-ghost" @click="$refs.settingsEditor.close()">取消</button><button type="submit" class="ds-btn ds-btn-primary">保存设置</button></div>
      </form>
    </dialog>
    <dialog ref="membersEditor" class="ds-card text-fg p-6 w-[calc(100%_-_2rem)] max-w-2xl max-h-[85vh] overflow-y-auto" aria-labelledby="org-members-title">
      <div class="space-y-5">
        <h2 id="org-members-title" class="ds-section-title">组织成员 · {{ activeOrg?.name }}</h2>
        <p class="text-sm text-fg-2">角色仅作用于此组织。保存后更新成员列表与人数，取消放弃本次修改；至少保留一位组织管理员。</p>
        <label class="block text-sm">搜索成员<input v-model="memberSearch" autofocus class="ds-input w-full mt-2" placeholder="搜索姓名或邮箱" /></label>
        <ul class="divide-y divide-border">
          <li v-for="member in filteredDraftMembers" :key="member.email" class="py-3 flex flex-wrap items-center gap-3">
            <div class="flex-1 min-w-0"><p class="text-sm break-words">{{ member.name }}</p><p class="text-xs text-fg-2 break-all">{{ member.email }}</p></div>
            <select v-model="member.role" :aria-label="`${member.name}的组织角色`" class="ds-input sm:w-36"><option value="admin">组织管理员</option><option value="member">成员</option><option value="guest">访客</option></select>
            <button type="button" class="ds-btn ds-btn-ghost text-danger" :aria-label="`移除${member.name}`" @click="removeDraftMember(member)">移除</button>
          </li>
        </ul>
        <p v-if="!filteredDraftMembers.length" class="text-sm text-fg-2">未找到匹配的成员。</p>
        <form class="space-y-3 border-t border-border pt-4" @submit.prevent="addDraftMember">
          <h3 class="text-sm font-semibold">添加示例成员</h3>
          <div class="grid sm:grid-cols-2 gap-3"><label class="text-sm">成员姓名<input v-model="newMember.name" required maxlength="100" class="ds-input w-full mt-2" /></label><label class="text-sm">成员邮箱<input v-model="newMember.email" required type="email" maxlength="254" class="ds-input w-full mt-2" /></label></div>
          <label class="block text-sm">新成员角色<select v-model="newMember.role" class="ds-input w-full mt-2"><option value="member">成员</option><option value="admin">组织管理员</option><option value="guest">访客</option></select></label>
          <button class="ds-btn ds-btn-ghost" type="submit">添加到待保存列表</button>
        </form>
        <p v-if="editorError" role="alert" class="text-sm text-danger">{{ editorError }}</p>
        <p class="text-sm text-fg-2">待保存成员：{{ membersDraft.length }} 人</p>
        <div class="flex justify-end gap-3"><button type="button" class="ds-btn ds-btn-ghost" @click="$refs.membersEditor.close()">取消</button><button type="button" class="ds-btn ds-btn-primary" @click="saveMembers">保存成员</button></div>
      </div>
    </dialog>
  </div>
</template>

<script>
import GlobalAlerts from './GlobalAlerts.vue'
import NewOrgModal from './NewOrgModal.vue'
import InviteOrgModal from './InviteOrgModal.vue'

export default {
  name: 'OrgManagement',
  emits: ['count-change', 'select-org'],
  components: {
    GlobalAlerts,
    NewOrgModal,
    InviteOrgModal
  },
  data() {
    return {
      showCreateModal: false,
      showInviteModal: false,
      notice: '', createError: '', inviteError: '', editorError: '',
      activeOrg: null, removingOrg: null, settingsDraft: {}, membersDraft: [], memberSearch: '',
      newMember: { name: '', email: '', role: 'member' },
      orgs: [
        {
          id: 1,
          name: 'Frontend Team',
          slug: 'frontend-team',
          initials: 'FE',
          members: [{ name: 'Li Zhang', email: 'lizhang@atomgit.com', role: 'admin' }, { name: 'Sarah Chen', email: 'sarah@external.com', role: 'member' }],
          visibility: 'private',
          createdAt: '2023-11-15'
        },
        {
          id: 2,
          name: 'Backend Group',
          slug: 'backend-group',
          initials: 'BE',
          members: [{ name: 'Li Zhang', email: 'lizhang@atomgit.com', role: 'admin' }, { name: 'Wang Wei', email: 'wangwei@atomgit.com', role: 'member' }],
          visibility: 'private',
          createdAt: '2023-10-22'
        },
        {
          id: 3,
          name: 'Open Source Community',
          slug: 'opensource',
          initials: 'OS',
          members: [{ name: 'Li Zhang', email: 'lizhang@atomgit.com', role: 'admin' }],
          visibility: 'public',
          createdAt: '2023-09-01'
        }
      ]
    }
  },
  computed: {
    orgCount() { return this.orgs.length },
    filteredDraftMembers() {
      const query = this.memberSearch.trim().toLowerCase()
      return this.membersDraft.filter(member => `${member.name} ${member.email}`.toLowerCase().includes(query))
    }
  },
  watch: {
    orgCount: { immediate: true, handler(count) { this.$emit('count-change', count) } }
  },
  methods: {
    handleCreateOrg(orgData) {
      const name = orgData.name.trim(), slug = orgData.slug.trim()
      if (!name || name.length > 100 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 100) { this.createError = '请输入有效名称及小写字母、数字、连字符组成的组织标识，连字符不能在首尾或连续出现。'; return }
      if (this.orgs.some(org => org.slug.toLowerCase() === slug.toLowerCase())) { this.createError = '该组织标识已存在，请更换。'; return }
      const initials = name.split(/\s+/).map(n => n[0]).join('').substring(0, 2).toUpperCase()
      const today = new Date().toISOString().split('T')[0]
      this.orgs.unshift({
        id: Date.now(),
        name,
        slug,
        description: orgData.description.trim(),
        initials: initials || 'OR',
        members: [{ name: 'Li Zhang', email: 'lizhang@atomgit.com', role: 'admin' }],
        visibility: orgData.visibility || 'private',
        createdAt: today
      })
      this.showCreateModal = false
      this.notice = '已添加组织示例，并初始化一位示例组织管理员。'
    },
    handleInviteOrg(inviteData) {
      const { org, role } = inviteData
      if (!org || !['admin', 'member', 'guest'].includes(role)) { this.inviteError = '请选择组织和有效的冲突角色策略。'; return }
      const today = new Date().toISOString().split('T')[0]
      // Check if already linked
      if (this.orgs.some(o => o.slug.toLowerCase() === org.slug.toLowerCase())) {
        this.inviteError = '该组织已关联，请选择其他组织。'
        return
      }
      this.orgs.unshift({
        id: Date.now(),
        name: org.name,
        slug: org.slug,
        initials: org.initials,
        members: org.members.map(member => ({ ...member })),
        conflictRole: role,
        visibility: 'private', // Default or from API
        createdAt: today
      })
      this.showInviteModal = false
      this.notice = '已关联组织示例并保存冲突角色策略，未发送真实关联请求。'
    },
    handleManageMembers(org) {
      this.activeOrg = org
      this.membersDraft = org.members.map(member => ({ ...member }))
      this.memberSearch = ''
      this.newMember = { name: '', email: '', role: 'member' }
      this.editorError = ''
      this.$refs.membersEditor.showModal()
    },
    handleManageSettings(org) {
      this.activeOrg = org
      this.settingsDraft = { name: org.name, description: org.description || '', visibility: org.visibility, conflictRole: org.conflictRole }
      this.editorError = ''
      this.$refs.settingsEditor.showModal()
    },
    saveSettings() {
      const name = this.settingsDraft.name.trim(), description = this.settingsDraft.description.trim()
      if (!name || name.length > 100 || description.length > 500) { this.editorError = '组织名称须为 1～100 个字符，描述不超过 500 个字符。'; return }
      Object.assign(this.activeOrg, this.settingsDraft, { name, description, initials: name.split(/\s+/).map(n => n[0]).join('').slice(0, 2).toUpperCase() })
      this.$refs.settingsEditor.close()
      this.notice = `已保存「${name}」的示例设置。`
    },
    addDraftMember() {
      const name = this.newMember.name.trim(), email = this.newMember.email.trim().toLowerCase()
      if (!name || name.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) { this.editorError = '请输入成员姓名和有效邮箱。'; return }
      if (this.membersDraft.some(member => member.email.toLowerCase() === email)) { this.editorError = '该邮箱已在此组织成员列表中。'; return }
      this.membersDraft.push({ name, email, role: this.newMember.role })
      this.newMember = { name: '', email: '', role: 'member' }
      this.memberSearch = ''
      this.editorError = ''
    },
    removeDraftMember(member) {
      if (member.role === 'admin' && this.membersDraft.filter(item => item.role === 'admin').length === 1) { this.editorError = '请先指定其他组织管理员，再移除此成员。'; return }
      this.membersDraft = this.membersDraft.filter(item => item.email !== member.email)
      this.editorError = ''
    },
    saveMembers() {
      if (this.newMember.name.trim() || this.newMember.email.trim()) { this.editorError = '新增成员尚未添加，请先添加到待保存列表或清空输入。'; return }
      if (!this.membersDraft.some(member => member.role === 'admin')) { this.editorError = '至少保留一位组织管理员，未保存修改。'; return }
      this.activeOrg.members = this.membersDraft.map(member => ({ ...member }))
      this.$refs.membersEditor.close()
      this.notice = `已保存「${this.activeOrg.name}」的 ${this.activeOrg.members.length} 位示例成员。`
    },
    handleDelete(org) {
      // 原生 confirm 改为原生 <dialog> 确认弹窗
      this.removingOrg = org
      this.$refs.removeDialog.showModal()
    },
    confirmDeleteOrg() {
      if (!this.removingOrg) return
      const org = this.removingOrg
      this.orgs = this.orgs.filter(o => o.id !== org.id)
      this.$refs.removeDialog.close()
      this.removingOrg = null
      this.notice = `已删除「${org.name}」的组织示例。`
    }
  }
}
</script>

<style scoped>
dialog { margin: auto !important; }
</style>
