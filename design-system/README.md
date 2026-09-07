# AtomGit Enterprise Design System v1.0

企业版原型统一视觉规范。设计基准：1920px 桌面端 dashboard，参考 Linear / Vercel / GitLab 的企业级风格——低饱和中性色、单一品牌主色、8px 间距网格、细边框 + 柔和分层阴影。

## 主色与交互状态

界面采用黑白灰底色与唯一的靛蓝品牌强调色，主色取 `--ds-primary`（`#4353E8`）。主操作使用蓝底白字，悬停使用 `--ds-primary-700`；不得按栏目另设黑色、白色、绿色或紫色主按钮。取消、返回、关闭等次要操作使用中性描边或透明按钮，不与主操作争夺强调层级。

导航、页签、分页及筛选控件的选中态使用品牌蓝文字、品牌浅底或蓝色指示线；侧栏统一品牌浅底与蓝色文字，图标及计数跟随选中态。输入焦点、复选框、单选框与开启的开关也使用品牌色。明暗主题共享同一套交互语义，通过语义变量适配背景与文字，不能在暗色主题中将主按钮改成白底黑字。

品牌文字使用 `--ds-primary-fg`，浅色主题为主色，暗色主题为同色系 `--ds-primary-300`，保证深色底上的阅读对比度；按钮填充仍使用 `--ds-primary`。侧栏选中项使用 `.ds-nav-selected`，其计数使用 `.ds-nav-count`。`.ds-btn-dark` 仅作为历史页面的主按钮别名保留，与 `.ds-btn-primary` 同色，新组件不再使用该别名。

正文、卡片、代码区域、遮罩及装饰性中性底色保持不变。成功、警告、危险、风险等级及多系列图表保留各自语义色；危险操作不改为品牌蓝。当前统一范围为 Vue 工作台及两份同构公共设计样式，不对历史独立 HTML 页面的布局和业务流程作改版。

## 文件结构

| 文件 | 职责 |
| --- | --- |
| `tokens.css` | 唯一事实来源：色板、语义色、字阶、圆角、阴影、间距（CSS 变量，含明暗双主题） |
| `base.css` | 全局基础样式 + `.ds-*` 可复用组件类（卡片/按钮/徽章/告警/导航/表单/统计） |
| `theme.js` | Tailwind theme 映射（颜色全部走 CSS 变量）+ `AtomGitTheme` 主题切换 API |

## 页面接入（4 行）

```html
<link href="design-system/tokens.css" rel="stylesheet"/>
<script src="https://cdn.tailwindcss.com"></script>
<script src="design-system/theme.js"></script>
<link href="design-system/base.css" rel="stylesheet"/>
<script>window.AtomGitTheme.init();</script>  <!-- 防闪烁，尽早执行 -->
```

## 使用约定

1. **颜色只引用语义变量**，不写死色值：
   - 背景 `var(--ds-bg)`、卡片 `var(--ds-surface)`、边框 `var(--ds-border)`
   - 文字三级：`--ds-fg`（主）/ `--ds-fg-2`（次）/ `--ds-fg-3`（辅助）
   - 主色 `var(--ds-primary)`，功能色 `--ds-success / --ds-warning / --ds-danger / --ds-info`
   - Tailwind 类可直接用：`bg-surface`、`text-fg-2`、`border-border`、`text-primary` 等
2. **统计数字**加 `.ds-num`（等宽数字 + 紧字距）；大数字用 `.ds-stat-value`。
3. **组件优先用 `.ds-*` 类**：`.ds-card`、`.ds-btn-primary`、`.ds-badge-success`、`.ds-alert-warning`、`.ds-nav-tab.active`、`.ds-input`、`.ds-section-title`、`.ds-progress`。零散布局再用 Tailwind 工具类补。
4. **明暗主题**：业务页面不需要写任何 `dark:` 变体，切 `html.dark` 即全量生效。
5. **间距**遵循 8px 网格（允许 4px 半档），卡片内边距 24/32px，卡片圆角 12px。

## 主题切换 API

```js
AtomGitTheme.init();          // 初始化（读取 localStorage，默认 light）
AtomGitTheme.toggle();        // 明暗切换并持久化
AtomGitTheme.set('system');   // 跟随系统
AtomGitTheme.current();       // 'light' | 'dark'
```

## 维护规则

- 新增颜色/尺寸 → 只改 `tokens.css`，禁止在页面里散落新色值。
- 新增跨页面复用的组件 → 沉淀到 `base.css` 的 `.ds-*` 命名空间。
- 单页面私有的样式留在页面 `<style>` 内，不污染公共层。

## Vue 项目接入（vue-components/）

规范已同步到 Vue 工程，两处保持同构：

| HTML 原型 | Vue 工程 | 说明 |
| --- | --- | --- |
| `design-system/tokens.css` | `src/styles/tokens.css` | 同一份 tokens，改任一需同步 |
| `design-system/base.css` | `src/styles/ds-base.css` | 同上 |
| `design-system/theme.js` | `src/composables/useTheme.js` | `useTheme()` 提供 `theme / initTheme / toggleTheme / setTheme` |
| theme.js 内的 tailwind 映射 | `tailwind.config.js` | 额外保留 `background-light` 等旧类名别名 + slate/blue 色板替换 |

`main.js` 引入顺序固定：`tokens.css → ds-base.css → main.css`（tailwind + 旧类兼容层），并在 mount 前 `initTheme()` 防闪烁。

存量组件无需改动即可继承新视觉（通过别名与色板替换）；新/改的组件直接使用 `.ds-*` 类与 `bg-surface / text-fg / border-border` 等语义工具类。
