/* ==========================================================================
   useTheme — AtomGit Enterprise 主题管理（对齐 design-system/theme.js）
   用法：
     import { useTheme } from '@/composables/useTheme'  （或相对路径）
     const { theme, initTheme, toggleTheme, setTheme } = useTheme()
   在 main.js 中先调用 initTheme() 再 mount，避免主题闪烁。
   ========================================================================== */
import { ref } from 'vue'

const STORAGE_KEY = 'atomgit-theme' // 'light' | 'dark' | 'system'

const theme = ref('light') // 当前生效主题：'light' | 'dark'
let mediaListenerBound = false

function resolve(mode) {
  if (mode === 'system') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  }
  return mode
}

function apply(mode) {
  const effective = resolve(mode)
  document.documentElement.classList.toggle('dark', effective === 'dark')
  document.documentElement.style.colorScheme = effective
  theme.value = effective
  return effective
}

export function useTheme() {
  /** 应用启动时调用：读取本地存储并应用；'system' 模式下监听系统主题变化 */
  function initTheme() {
    const saved = localStorage.getItem(STORAGE_KEY) || 'light'
    const effective = apply(saved)
    if (!mediaListenerBound) {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
        if ((localStorage.getItem(STORAGE_KEY) || 'system') === 'system') apply('system')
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
  function setTheme(mode) {
    localStorage.setItem(STORAGE_KEY, mode)
    return apply(mode)
  }

  return { theme, initTheme, toggleTheme, setTheme }
}
