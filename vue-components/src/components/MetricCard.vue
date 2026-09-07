<template>
  <div
    class="ds-card ds-card-hover p-6 group cursor-pointer"
    @click="handleClick"
  >
    <div class="flex justify-between items-start mb-6">
      <div class="flex flex-col">
        <div class="ds-stat-label mb-2">
          {{ title }}
        </div>
        <div
          class="ds-num ds-stat-value transition-colors group-hover:text-primary"
          style="font-size: var(--ds-text-5xl); line-height: 1.1;"
        >
          {{ value }}
        </div>
      </div>
      <div class="p-2 rounded-lg" :style="{ background: accent.bg }">
        <svg
          class="w-20 h-10"
          fill="none"
          :stroke="accent.fg"
          stroke-width="2.5"
          stroke-linecap="round"
          stroke-linejoin="round"
          viewBox="0 0 100 40"
        >
          <path :d="chartPath"></path>
        </svg>
      </div>
    </div>
    <div class="flex justify-between pt-4 border-t border-border">
      <div v-for="(stat, index) in stats" :key="stat.label" :class="index > 0 ? 'text-right' : ''">
        <span class="ds-stat-label block mb-1">
          {{ stat.label }}
        </span>
        <span
          class="ds-num font-bold"
          :class="stat.colorClass || 'text-fg'"
          style="font-size: var(--ds-text-xl);"
        >
          {{ stat.value }}
        </span>
      </div>
    </div>
  </div>
</template>

<script>
/* 语义强调色映射：blue→info, indigo→primary, emerald→success, orange→warning */
const ACCENT_MAP = {
  blue:    { fg: 'var(--ds-info)',    bg: 'var(--ds-info-bg)' },
  indigo:  { fg: 'var(--ds-primary)', bg: 'var(--ds-primary-soft)' },
  emerald: { fg: 'var(--ds-success)', bg: 'var(--ds-success-bg)' },
  orange:  { fg: 'var(--ds-warning)', bg: 'var(--ds-warning-bg)' }
}

export default {
  name: 'MetricCard',
  props: {
    title: {
      type: String,
      required: true
    },
    value: {
      type: [String, Number],
      required: true
    },
    stats: {
      type: Array,
      default: () => []
    },
    chartPath: {
      type: String,
      default: 'M0 30 L10 28 L20 32 L30 15 L40 20 L50 10 L60 18 L70 12 L80 16 L90 25 L100 20'
    },
    color: {
      type: String,
      default: 'blue',
      validator: (value) => ['blue', 'indigo', 'emerald', 'orange'].includes(value)
    }
  },
  emits: ['click'],
  computed: {
    accent() {
      return ACCENT_MAP[this.color]
    }
  },
  methods: {
    handleClick() {
      this.$emit('click')
    }
  }
}
</script>
