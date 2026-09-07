<template>
  <Transition
    enter-active-class="transition-all duration-300 ease-out"
    enter-from-class="opacity-0 -translate-y-2"
    enter-to-class="opacity-100 translate-y-0"
    leave-active-class="transition-all duration-200 ease-in"
    leave-from-class="opacity-100 translate-y-0"
    leave-to-class="opacity-0 -translate-y-2"
  >
    <div
      v-if="show"
      class="ds-alert mb-4"
      :class="alertClass"
    >
      <span class="material-icons-round mt-0.5" style="font-size: 20px;">{{ icon }}</span>

      <div class="flex-1 pr-6">
        <span v-if="title" class="ds-alert-title">{{ title }}</span>
        <span class="ds-alert-body"><slot>{{ message }}</slot></span>
      </div>

      <button
        v-if="dismissible"
        class="ds-alert-close"
        @click="dismiss"
      >
        <span class="material-icons-round" style="font-size: 18px;">close</span>
      </button>
    </div>
  </Transition>
</template>

<script>
export default {
  name: 'AlertBanner',
  props: {
    type: {
      type: String,
      default: 'info', // warning, info, error, default
      validator: (value) => ['warning', 'info', 'error', 'default'].includes(value)
    },
    title: {
      type: String,
      default: ''
    },
    message: {
      type: String,
      default: ''
    },
    icon: {
      type: String,
      default: 'info'
    },
    dismissible: {
      type: Boolean,
      default: true
    },
    modelValue: {
      type: Boolean,
      default: undefined // 不设默认值：未传时走非受控模式，由 internalShow 作为单一数据源
    }
  },
  emits: ['update:modelValue', 'close'],
  data() {
    return {
      // 非受控模式下的内部显示状态；受控模式下随 modelValue 同步
      internalShow: this.modelValue !== undefined ? this.modelValue : true
    }
  },
  computed: {
    alertClass() {
      return {
        warning: 'ds-alert-warning',
        info: 'ds-alert-info',
        error: 'ds-alert-danger',
        default: 'ds-alert-default'
      }[this.type]
    },
    show: {
      get() {
        return this.modelValue !== undefined ? this.modelValue : this.internalShow
      },
      set(val) {
        this.internalShow = val
        this.$emit('update:modelValue', val)
      }
    }
  },
  watch: {
    modelValue(val) {
      this.internalShow = val
    }
  },
  methods: {
    dismiss() {
      this.show = false
      this.$emit('close')
    }
  }
}
</script>
