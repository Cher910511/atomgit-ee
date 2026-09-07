/** @type {import('tailwindcss').Config}
 *
 * AtomGit Enterprise Design System — Tailwind 映射层
 * 规则：
 *  1. 语义色全部走 CSS 变量（tokens.css），明暗主题由 html.dark 切换；
 *  2. 旧类名（background-light / surface-light / border-light 等）保留为别名，
 *     存量组件无需修改即可接入新规范；
 *  3. slate / blue 色板整体替换为 DS 冷灰 / 品牌蓝，实现全局视觉收敛。
 */
export default {
        content: [
                "./index.html",
                "./src/**/*.{vue,js,ts,jsx,tsx}",
        ],
        darkMode: "class",
        theme: {
                extend: {
                        screens: {
                                'full-hd': '1920px',
                        },
                        colors: {
                                /* ---- DS 语义色（推荐新代码使用） ---- */
                                primary: {
                                        DEFAULT: 'var(--ds-primary)',
                                        50: 'var(--ds-primary-50)',
                                        100: 'var(--ds-primary-100)',
                                        200: 'var(--ds-primary-200)',
                                        300: 'var(--ds-primary-300)',
                                        400: 'var(--ds-primary-400)',
                                        500: 'var(--ds-primary-500)',
                                        700: 'var(--ds-primary-700)',
                                        800: 'var(--ds-primary-800)',
                                        900: 'var(--ds-primary-900)',
                                        950: 'var(--ds-primary-950)',
                                        soft: 'var(--ds-primary-soft)',
                                        fg: 'var(--ds-primary-fg)',
                                },
                                background: 'var(--ds-bg)',
                                surface: {
                                        DEFAULT: 'var(--ds-surface)',
                                        2: 'var(--ds-surface-2)',
                                },
                                border: {
                                        DEFAULT: 'var(--ds-border)',
                                        strong: 'var(--ds-border-strong)',
                                },
                                fg: {
                                        DEFAULT: 'var(--ds-fg)',
                                        2: 'var(--ds-fg-2)',
                                        3: 'var(--ds-fg-3)',
                                },
                                success: 'var(--ds-success)',
                                warning: 'var(--ds-warning)',
                                danger: 'var(--ds-danger)',
                                info: 'var(--ds-info)',
                                /* 功能色浅底（标签/徽章背景） */
                                'success-soft': 'var(--ds-success-bg)',
                                'warning-soft': 'var(--ds-warning-bg)',
                                'danger-soft': 'var(--ds-danger-bg)',
                                'info-soft': 'var(--ds-info-bg)',

                                /* ---- 旧类名别名（兼容存量组件，勿再新增使用） ---- */
                                "background-light": 'var(--ds-bg)',
                                "background-dark": 'var(--ds-bg)',
                                "surface-light": 'var(--ds-surface)',
                                "surface-dark": 'var(--ds-surface)',
                                "border-light": 'var(--ds-border)',
                                "border-dark": 'var(--ds-border)',

                                /* ---- 色板替换：slate → DS 冷灰 ---- */
                                slate: {
                                        50:  '#f7f8fa',
                                        100: '#eef0f3',
                                        200: '#e2e5ea',
                                        300: '#cbd0d9',
                                        400: '#9aa1af',
                                        500: '#6b7280',
                                        600: '#4b5563',
                                        700: '#374151',
                                        800: '#1f2733',
                                        900: '#12171f',
                                        950: '#0b0e14',
                                },
                                /* ---- 色板替换：blue → DS 品牌蓝 ---- */
                                blue: {
                                        50:  '#eef4ff',
                                        100: '#dfe9fe',
                                        200: '#c5d6fd',
                                        300: '#a1bafb',
                                        400: '#7a97f8',
                                        500: '#5a74f1',
                                        600: '#4353e8',
                                        700: '#3640c9',
                                        800: '#2e36a1',
                                        900: '#2b337f',
                                        950: '#191d4d',
                                },
                        },
                        textColor: { primary: { DEFAULT: 'var(--ds-primary-fg)' } },
                        fontFamily: {
                                sans: ['Inter', 'Noto Sans SC', '-apple-system', 'PingFang SC', 'Microsoft YaHei', 'sans-serif'],
                                display: ['Inter', 'Noto Sans SC', 'sans-serif'],
                                body: ['Inter', 'Noto Sans SC', 'sans-serif'],
                        },
                        borderRadius: {
                                sm: 'var(--ds-radius-sm)',
                                DEFAULT: 'var(--ds-radius-md)',
                                md: 'var(--ds-radius-md)',
                                lg: 'var(--ds-radius-lg)',
                                xl: 'var(--ds-radius-xl)',
                        },
                        boxShadow: {
                                xs: 'var(--ds-shadow-xs)',
                                sm: 'var(--ds-shadow-sm)',
                                md: 'var(--ds-shadow-md)',
                                lg: 'var(--ds-shadow-lg)',
                        },
                },
        },
        plugins: [],
}
