<template>
  <div class="flex flex-wrap gap-4 items-center justify-between">
    <p class="text-[10px] font-black text-slate-400 uppercase tracking-widest">
      共 <span class="text-fg">{{ total }}</span> 条
    </p>

    <div v-if="total > 0 && totalPages > 1" class="flex items-center gap-2">
      <button
        type="button"
        class="ds-btn ds-btn-ghost"
        :disabled="page <= 1"
        aria-label="上一页"
        @click="goTo(page - 1)"
      >
        ‹
      </button>
      <span class="text-sm text-fg-2">{{ page }} ／ {{ totalPages }}</span>
      <button
        type="button"
        class="ds-btn ds-btn-ghost"
        :disabled="page >= totalPages"
        aria-label="下一页"
        @click="goTo(page + 1)"
      >
        ›
      </button>
    </div>
  </div>
</template>

<script>
export default {
  name: 'TablePagination',
  props: {
    total: { type: Number, default: 0 },
    page: { type: Number, default: 1 },
    pageSize: { type: Number, default: 10 },
  },
  emits: ['update:page', 'change'],
  computed: {
    totalPages() {
      if (this.pageSize <= 0) return 1;
      return Math.max(1, Math.ceil(this.total / this.pageSize));
    },
  },
  methods: {
    goTo(target) {
      const next = Math.min(Math.max(1, target), this.totalPages);
      if (next === this.page) return;
      this.$emit('update:page', next);
      this.$emit('change', next);
    },
  },
};
</script>
