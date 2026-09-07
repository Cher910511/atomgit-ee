<template>
  <Teleport to="body">
    <dialog
      ref="dialogEl"
      class="ds-modal-panel relative w-full bg-white dark:bg-surface rounded-lg text-left overflow-hidden shadow-xl border border-gray-200 dark:border-gray-700 backdrop:bg-gray-900/60 backdrop:backdrop-blur-sm"
      :class="width"
      :aria-label="title || undefined"
      @close="handleNativeClose"
      @cancel="handleCancel"
      @click="onBackdropClick"
    >
      <!-- 头部 -->
      <div class="px-6 pt-5 pb-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
        <h3 class="text-lg leading-6 font-bold text-fg">{{ title }}</h3>
        <button
          type="button"
          class="text-fg-3 hover:text-fg-2 transition-colors"
          aria-label="关闭"
          @click="requestClose"
        >
          <span class="material-icons-round">close</span>
        </button>
      </div>

      <!-- 内容 -->
      <div class="px-6 py-5">
        <slot />
      </div>

      <!-- 可选底部操作区 -->
      <div v-if="$slots.footer" class="px-6 py-4 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-3">
        <slot name="footer" />
      </div>
    </dialog>
  </Teleport>
</template>

<script>
export default {
  name: 'BaseModal',
  props: {
    show: { type: Boolean, default: false },
    title: { type: String, default: '' },
    width: { type: String, default: 'max-w-lg' },
  },
  emits: ['close'],
  watch: {
    show: {
      immediate: true,
      handler(val) {
        if (typeof document === 'undefined') return;
        this.$nextTick(() => {
          const dialog = this.$refs.dialogEl;
          if (!dialog) return;
          if (val && !dialog.open) {
            dialog.showModal();
          } else if (!val && dialog.open) {
            dialog.close();
          }
        });
      },
    },
  },
  beforeUnmount() {
    const dialog = this.$refs.dialogEl;
    if (dialog && dialog.open) dialog.close();
  },
  methods: {
    /** 统一的关闭入口：仅关闭 dialog，由 @close 回调上抛事件 */
    requestClose() {
      const dialog = this.$refs.dialogEl;
      if (dialog && dialog.open) dialog.close();
    },
    /** 原生 dialog 关闭（含 Esc）后同步父组件状态 */
    handleNativeClose() {
      this.$emit('close');
    },
    /** Esc 触发的 cancel：交给 @close 统一处理，避免重复 emit */
    handleCancel() {
      // showModal 的 Esc 会先 cancel 再 close，这里不拦截，保持原生行为
    },
    /** 点击 backdrop 关闭（点击落在 dialog 自身 = 点击了 padding 区域） */
    onBackdropClick(e) {
      if (e.target === this.$refs.dialogEl) this.requestClose();
    },
  },
};
</script>

<style>
dialog.ds-modal-panel {
  margin: auto;
}
dialog.ds-modal-panel::backdrop {
  background: rgb(17 24 39 / 0.6);
  backdrop-filter: blur(4px);
}
</style>
