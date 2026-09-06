<template>
  <div class="space-y-6">
    <div class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 class="text-2xl font-semibold text-fg">{{ initialDraft ? '继续配置 Runner' : '接入主机 Runner' }}</h1>
        <p class="text-sm text-fg-2 mt-2">配置主机环境、安装准备和工作流匹配标签。</p>
      </div>
      <button type="button" class="ds-btn ds-btn-ghost" @click="$emit('back')">返回构建资源列表</button>
    </div>
    <p class="ds-alert ds-alert-info text-sm">原型仅生成可复制的配置预览，保存后为待接入草稿。真实安装脚本与一次性凭据需从 AtomGit 平台获取，本页不会连接主机。</p>
    <form class="ds-card p-6 space-y-5" @submit.prevent="generatePreview">
      <div class="grid md:grid-cols-2 gap-4">
        <label class="block text-sm">Runner 名称<input v-model="form.name" required maxlength="100" class="ds-input mt-2" placeholder="例如：build-worker-01" /></label>
        <label class="block text-sm">Runner 工作目录<input v-model="form.workDirectory" required maxlength="240" class="ds-input mt-2" placeholder="/opt/atomgit-runner" /><span class="block text-xs text-fg-2 mt-2">填写主机绝对路径，使用字母、数字、点、下划线和连字符。</span></label>
      </div>
      <div class="grid sm:grid-cols-2 gap-4">
        <label class="block text-sm">环境镜像<select v-model="form.image" class="ds-input mt-2"><option value="ubuntu">Ubuntu</option><option value="euler">EulerOS</option></select></label>
        <label class="block text-sm">系统架构<select v-model="form.architecture" class="ds-input mt-2"><option value="x64">x64</option><option value="arm64">ARM64</option></select></label>
      </div>
      <fieldset>
        <legend class="text-sm mb-3">安装准备</legend>
        <div class="grid sm:grid-cols-2 gap-3 text-sm">
          <label class="flex items-center gap-2"><input v-model="form.installJdk" type="checkbox" />自动安装 JDK</label>
          <label class="flex items-center gap-2"><input v-model="form.installGit" type="checkbox" />自动安装 Git</label>
          <label class="flex items-center gap-2"><input v-model="form.installDocker" type="checkbox" />自动安装 Docker</label>
          <label class="flex items-center gap-2"><input v-model="form.restartWithoutRegistration" type="checkbox" />重启免注册</label>
        </div>
      </fieldset>
      <label class="block text-sm">自定义标签<input v-model="form.customLabels" maxlength="500" class="ds-input mt-2" placeholder="gpu, env=staging, team=backend" /><span class="block text-xs text-fg-2 mt-2">用逗号分隔，最多 20 个；标签支持字母、数字、点、下划线、连字符及键值形式。系统自动附加 self-hosted、os 与 arch 标签。</span></label>
      <p class="text-sm text-fg-2 break-words">当前标签：{{ labels.join('，') }}</p>
      <p v-if="formError || error" role="alert" class="text-sm text-danger">{{ formError || error }}</p>
      <div class="flex flex-wrap gap-3">
        <button type="submit" class="ds-btn ds-btn-ghost">生成接入预览</button>
        <button type="button" class="ds-btn ds-btn-primary" @click="saveDraft">保存接入草稿</button>
        <button type="button" class="ds-btn ds-btn-ghost" @click="$emit('back')">取消</button>
      </div>
    </form>
    <p v-if="notice" role="status" class="text-sm text-fg-2">{{ notice }}</p>
    <div v-if="preview" class="space-y-5">
      <section class="ds-card p-6 space-y-3">
        <div class="flex flex-wrap justify-between items-center gap-3"><h2 class="ds-section-title">安装脚本示例</h2><button type="button" class="ds-btn ds-btn-ghost" @click="copyContent(installationScript, '安装脚本示例')">复制安装示例</button></div>
        <p class="text-sm text-fg-2">此示例只记录配置并主动停止执行。实际安装请使用平台为此 Runner 生成的完整脚本。</p>
        <textarea :value="installationScript" readonly aria-label="安装脚本示例" class="ds-input w-full h-72 py-3 font-mono text-xs resize-y" spellcheck="false"></textarea>
      </section>
      <section class="ds-card p-6 space-y-3">
        <div class="flex flex-wrap justify-between items-center gap-3"><h2 class="ds-section-title">工作流标签配置</h2><button type="button" class="ds-btn ds-btn-ghost" @click="copyContent(workflowExample, '工作流标签配置')">复制工作流配置</button></div>
        <p class="text-sm text-fg-2">主机接入后，将标签放入工作流任务的 runs-on。任务标签必须匹配 Runner 已注册的标签。</p>
        <textarea :value="workflowExample" readonly aria-label="工作流标签配置" class="ds-input w-full h-24 py-3 font-mono text-xs resize-y" spellcheck="false"></textarea>
      </section>
    </div>
    <a href="https://docs.gitcode.com/docs/help/home/org_project/pipeline/runner-management/using-self-hosted-runners/" target="_blank" rel="noopener noreferrer" class="inline-flex text-sm text-primary">查看 AtomGit 自托管 Runner 官方文档</a>
  </div>
</template>

<script>
export default {
  name: 'CreateRunner',
  props: {
    initialDraft: { type: Object, default: null },
    error: { type: String, default: '' }
  },
  emits: ['back', 'save'],
  data() {
    const saved = this.initialDraft
    return {
      form: {
        name: saved?.name || '',
        workDirectory: saved?.workDirectory || '/opt/atomgit-runner',
        image: saved?.image || 'ubuntu',
        architecture: saved?.architecture || 'x64',
        installJdk: saved?.installJdk ?? true,
        installGit: saved?.installGit ?? true,
        installDocker: saved?.installDocker ?? true,
        restartWithoutRegistration: saved?.restartWithoutRegistration ?? true,
        customLabels: saved?.customLabels || ''
      },
      formError: '', notice: '', preview: null
    }
  },
  computed: {
    labels() {
      return ['self-hosted', `os=${this.form.image}`, `arch=${this.form.architecture}`, ...this.form.customLabels.split(/[,，]/).map(label => label.trim()).filter(Boolean)]
    },
    installationScript() {
      if (!this.preview) return ''
      const config = this.preview
      const dependencies = [config.installJdk && 'JDK', config.installGit && 'Git', config.installDocker && 'Docker'].filter(Boolean).join(', ') || '无'
      return [
        '#!/usr/bin/env bash',
        '# AtomGit 主机 Runner 配置示例',
        `# 名称：${config.name}`,
        `# 工作目录：${config.workDirectory}`,
        `# 环境：${config.image} / ${config.architecture}`,
        `# 标签：${config.labels.join(', ')}`,
        `# 自动安装：${dependencies}`,
        `# 重启免注册：${config.restartWithoutRegistration ? '开启' : '关闭'}`,
        `printf '%s\\n' '这是配置示例，请从 AtomGit 平台获取真实安装脚本。' >&2`,
        'exit 1',
        '',
        '# 平台脚本下载结构，实际地址由平台生成：',
        "# export RUNNER_INSTALL_URL='<platform-generated-url>'",
        "# export RUNNER_INSTALL_FILE='install-octopus-runner.sh'",
        '# curl --fail --location --output "$RUNNER_INSTALL_FILE" "$RUNNER_INSTALL_URL"',
        '# 核对完整脚本后，按平台指引在目标主机执行。'
      ].join('\n')
    },
    workflowExample() {
      return this.preview ? `runs-on: ${JSON.stringify(this.preview.labels)}` : ''
    }
  },
  watch: {
    form: { deep: true, handler() { this.preview = null; this.notice = ''; this.formError = '' } }
  },
  methods: {
    validatedDraft() {
      const name = this.form.name.trim(), workDirectory = this.form.workDirectory.trim()
      if (!name || name.length > 100 || /[\r\n]/.test(name)) { this.formError = '请输入 1～100 个字符的 Runner 名称。'; return null }
      if (!/^(?:\/[a-zA-Z0-9._-]+)+$/.test(workDirectory) || workDirectory.length > 240 || workDirectory.split('/').some(part => part === '.' || part === '..')) { this.formError = '请输入有效的主机绝对工作路径，不使用根目录或相对路径段。'; return null }
      const customLabels = this.form.customLabels.split(/[,，]/).map(label => label.trim()).filter(Boolean)
      if (customLabels.length > 20 || customLabels.some(label => !/^[a-zA-Z0-9][a-zA-Z0-9._-]*(?:=[a-zA-Z0-9][a-zA-Z0-9._-]*)?$/.test(label))) { this.formError = '自定义标签格式不正确，支持 gpu 或 env=staging 等形式，最多 20 个。'; return null }
      if (new Set(this.labels.map(label => label.toLowerCase())).size !== this.labels.length || customLabels.some(label => /^(self-hosted|os|arch)(=|$)/i.test(label))) { this.formError = '标签不能重复，也不能覆盖系统 self-hosted、os 或 arch 标签。'; return null }
      this.formError = ''
      return { ...this.form, name, workDirectory, customLabels: customLabels.join(', '), labels: [...this.labels] }
    },
    generatePreview() {
      const draft = this.validatedDraft()
      if (draft) { this.preview = draft; this.notice = '已生成配置预览；修改表单后需重新生成。' }
    },
    saveDraft() {
      const draft = this.validatedDraft()
      if (draft) this.$emit('save', draft)
    },
    async copyContent(content, label) {
      try {
        await navigator.clipboard.writeText(content)
        this.notice = `已复制${label}。`
      } catch {
        this.notice = '复制失败，请在下方文本框中全选并手动复制。'
      }
    }
  }
}
</script>
