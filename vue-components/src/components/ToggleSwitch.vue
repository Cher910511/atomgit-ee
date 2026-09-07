<template>
  <div class="inline-flex items-center gap-2">
    <button
      type="button"
      role="switch"
      :aria-checked="modelValue ? 'true' : 'false'"
      :aria-label="label || '开关'"
      :disabled="disabled"
      class="relative inline-flex shrink-0 h-6 w-11 items-center rounded-full transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:opacity-50 disabled:cursor-not-allowed"
      :class="modelValue ? 'bg-primary' : 'bg-gray-300 dark:bg-gray-600'"
      @click="toggle"
    >
      <span
        class="inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform duration-200"
        :class="modelValue ? 'translate-x-[22px]' : 'translate-x-0.5'"
      ></span>
    </button>
    <span v-if="label" class="text-sm text-fg-2">{{ label }}</span>
  </div>
</template>

<script>
export default {
  name: 'ToggleSwitch',
  props: {
    modelValue: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
    label: { type: String, default: '' },
  },
  emits: ['update:modelValue', 'change'],
  methods: {
    toggle() {
      if (this.disabled) return;
      const next = !this.modelValue;
      this.$emit('update:modelValue', next);
      this.$emit('change', next);
    },
  },
};
</script>
