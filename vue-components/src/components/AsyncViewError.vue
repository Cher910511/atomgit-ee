<template>
  <div class="flex-1 flex items-center justify-center p-8 min-h-[60vh]">
    <div class="max-w-md w-full text-center">
      <div class="w-16 h-16 mx-auto mb-5 rounded-2xl bg-warning-soft flex items-center justify-center">
        <span class="material-icons-round text-3xl text-warning">cloud_off</span>
      </div>

      <h2 class="text-lg font-bold text-fg mb-2">模块加载失败</h2>
      <p class="text-sm text-fg-2 leading-relaxed mb-6">
        页面资源未能加载，通常是因为应用已更新、而当前页面仍在引用旧版本资源。
        刷新后即可恢复，不会影响已保存的数据。
      </p>

      <div class="flex items-center justify-center gap-3">
        <button class="ds-btn ds-btn-primary" @click="reload">
          <span class="material-icons-round">refresh</span>
          刷新页面
        </button>
        <button class="ds-btn ds-btn-ghost" @click="forceReload">
          <span class="material-icons-round">replay</span>
          强制重新加载
        </button>
      </div>

      <p v-if="error" class="text-xs text-fg-3 mt-6 font-mono break-all">{{ error.message }}</p>
    </div>
  </div>
</template>

<script>
export default {
  name: 'AsyncViewError',
  // defineAsyncComponent 的 errorComponent 会注入这四个 props
  props: {
    error: {
      type: Error,
      default: null
    }
  },
  methods: {
    reload() {
      window.location.reload()
    },
    // 绕过浏览器缓存强制取最新资源：适用于旧 chunk 已被部署覆盖的场景
    forceReload() {
      const url = new URL(window.location.href)
      url.searchParams.set('_r', String(Date.now()))
      window.location.replace(url.toString())
    }
  }
}
</script>
