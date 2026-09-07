/* ==========================================================================
   AtomGit Enterprise Theme Config v1.0
   依赖：tailwindcss CDN（必须先加载）、tokens.css
   作用：
     1. 把 Design Tokens 映射为 Tailwind theme（业务页可继续用 Tailwind 类，
        颜色全部走 CSS 变量，明暗主题零成本切换）；
     2. 提供 AtomGitTheme 全局对象：主题初始化 / 切换 / 持久化。
   用法：
     <script src="https://cdn.tailwindcss.com"></script>
     <script src="design-system/theme.js"></script>
   ========================================================================== */

(function () {
  /* ---------- 1. Tailwind 主题映射 ---------- */
  if (window.tailwind) {
    window.tailwind.config = {
      darkMode: 'class',
      theme: {
        extend: {
          screens: { 'full-hd': '1920px' },
          colors: {
            primary: {
              DEFAULT: 'var(--ds-primary)',
              50: 'var(--ds-primary-50)', 100: 'var(--ds-primary-100)',
              200: 'var(--ds-primary-200)', 300: 'var(--ds-primary-300)',
              400: 'var(--ds-primary-400)', 500: 'var(--ds-primary-500)',
              700: 'var(--ds-primary-700)', 800: 'var(--ds-primary-800)',
              900: 'var(--ds-primary-900)', 950: 'var(--ds-primary-950)',
              soft: 'var(--ds-primary-soft)',
              fg: 'var(--ds-primary-fg)',
            },
            background: 'var(--ds-bg)',
            surface: { DEFAULT: 'var(--ds-surface)', 2: 'var(--ds-surface-2)' },
            border: { DEFAULT: 'var(--ds-border)', strong: 'var(--ds-border-strong)' },
            fg: { DEFAULT: 'var(--ds-fg)', 2: 'var(--ds-fg-2)', 3: 'var(--ds-fg-3)' },
            success: 'var(--ds-success)',
            warning: 'var(--ds-warning)',
            danger: 'var(--ds-danger)',
            info: 'var(--ds-info)',
          },
          textColor: { primary: { DEFAULT: 'var(--ds-primary-fg)' } },
          fontFamily: {
            sans: ['Inter', 'Noto Sans SC', '-apple-system', 'PingFang SC', 'Microsoft YaHei', 'sans-serif'],
            display: ['Inter', 'Noto Sans SC', 'sans-serif'],
          },
          borderRadius: {
            sm: 'var(--ds-radius-sm)', DEFAULT: 'var(--ds-radius-md)',
            md: 'var(--ds-radius-md)', lg: 'var(--ds-radius-lg)', xl: 'var(--ds-radius-xl)',
          },
          boxShadow: {
            xs: 'var(--ds-shadow-xs)', sm: 'var(--ds-shadow-sm)',
            md: 'var(--ds-shadow-md)', lg: 'var(--ds-shadow-lg)',
          },
        },
      },
    };
  }

  /* ---------- 2. 主题管理 ---------- */
  var STORAGE_KEY = 'atomgit-theme'; // 'light' | 'dark' | 'system'

  function resolve(mode) {
    if (mode === 'system') {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return mode;
  }

  function apply(mode) {
    var effective = resolve(mode);
    document.documentElement.classList.toggle('dark', effective === 'dark');
    document.documentElement.style.colorScheme = effective;
    return effective;
  }

  window.AtomGitTheme = {
    /** 页面加载时调用：读取本地存储并应用；监听系统主题变化 */
    init: function () {
      var saved = localStorage.getItem(STORAGE_KEY) || 'light';
      var effective = apply(saved);
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () {
        if ((localStorage.getItem(STORAGE_KEY) || 'system') === 'system') apply('system');
      });
      return effective;
    },
    /** 在 light / dark 之间切换并持久化，返回切换后的主题 */
    toggle: function () {
      var next = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
      localStorage.setItem(STORAGE_KEY, next);
      return apply(next);
    },
    /** 显式设置主题：'light' | 'dark' | 'system' */
    set: function (mode) {
      localStorage.setItem(STORAGE_KEY, mode);
      return apply(mode);
    },
    /** 当前生效的主题（'light' | 'dark'） */
    current: function () {
      return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
    },
  };
})();
