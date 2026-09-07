<template>
  <div class="relative">
    <span class="material-icons-round absolute left-3 top-1/2 -translate-y-1/2 text-fg-3 pointer-events-none" aria-hidden="true">search</span>
    <input
      type="text"
      :value="modelValue"
      :placeholder="placeholder"
      class="w-full h-10 pl-10 pr-9 rounded-lg bg-surface-2 border border-border text-fg placeholder:text-fg-3 text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-colors"
      @input="onInput"
    />
    <button
      v-if="modelValue"
      type="button"
      class="absolute right-2 top-1/2 -translate-y-1/2 text-fg-3 hover:text-fg-2 transition-colors"
      aria-label="清空"
      @click="onClear"
    >
      <span class="material-icons-round">close</span>
    </button>
  </div>
</template>

<script>
export default {
  name: 'SearchBar',
  props: {
    modelValue: { type: String, default: '' },
    placeholder: { type: String, default: '搜索…' },
  },
  emits: ['update:modelValue'],
  methods: {
    onInput(e) {
      this.$emit('update:modelValue', e.target.value);
    },
    onClear() {
      this.$emit('update:modelValue', '');
    },
  },
};
</script>
