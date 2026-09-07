/* ==========================================================================
   useTheme — AtomGit Enterprise 主题管理（对齐 design-system/theme.js）
   用法：
     import { useTheme } from '@/composables/useTheme'  （或相对路径）
     const { theme, mode, initTheme, toggleTheme, setTheme } = useTheme()
   在 main.js 中先调用 initTheme() 再 mount，避免主题闪烁。
   ========================================================================== */
import { ref } from 'vue'

const STORAGE_KEY = 'atomgit-theme' // 'light' | 'dark' | 'system'
const DEFAULT_MODE = 'system' // 默认模式：跟随系统主题

const theme = ref('light') // 当前生效主题：'light' | 'dark'
const mode = ref(DEFAULT_MODE) // 存储的原始模式：'light' | 'dark' | 'system'（UI 可据此区分 system 状态）
let mediaListenerBound = false

function resolve(value) {
  if (value === 'system') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  }
  return value
}

function apply(value) {
  const effective = resolve(value)
  document.documentElement.classList.toggle('dark', effective === 'dark')
  document.documentElement.style.colorScheme = effective
  theme.value = effective
  mode.value = value
  return effective
}

export function useTheme() {
  /** 应用启动时调用：读取本地存储并应用；'system' 模式下监听系统主题变化 */
  function initTheme() {
    const saved = localStorage.getItem(STORAGE_KEY) || DEFAULT_MODE
    const effective = apply(saved)
    if (!mediaListenerBound) {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
        if ((localStorage.getItem(STORAGE_KEY) || DEFAULT_MODE) === 'system') apply('system')
      })
      mediaListenerBound = true
    }
    return effective
  }

  /** 在 light / dark 之间切换并持久化 */
  function toggleTheme() {
    const next = theme.value === 'dark' ? 'light' : 'dark'
    localStorage.setItem(STORAGE_KEY, next)
    return apply(next)
  }

  /** 显式设置主题：'light' | 'dark' | 'system' */
  function setTheme(value) {
    localStorage.setItem(STORAGE_KEY, value)
    return apply(value)
  }

  // theme 为当前生效主题（light/dark），mode 为存储的原始模式（含 system），便于 UI 区分跟随系统状态
  return { theme, mode, initTheme, toggleTheme, setTheme }
}
