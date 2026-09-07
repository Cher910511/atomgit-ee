# vue-components 原型代码审查报告

> 审查日期：2026-09-08 ｜ **修复状态：✅ 已全部修复（2026-09-08）**
> 审查范围：`vue-components/` 全部 97 个 Vue 组件（约 22,600 行）、`src/App.vue`、`src/main.js`、`src/composables/*`、`src/styles/*`
> 审查方式：构建与测试实测 + 6 组并行逐文件通读审查（框架仪表盘 / 资源制品 / 交付效能 / 运营社区 / 安全合规 / 设置财务 AI）
>
> ## 修复结果摘要
>
> | 验证项 | 修复前 | 修复后 |
> | --- | --- | --- |
> | `npm run build` | ✅ 但主 chunk 918kB 超 500kB 警告 | ✅ 主 chunk 49.5kB（8 个中心视图 `defineAsyncComponent` 分包），无警告 |
> | 5 个 Playwright 测试 | 4 通过 / 1 超时失败 | ✅ 全部通过（含 brand-colors 66 组合） |
> | 高严重度问题（第三节 24 项） | 24 处 | ✅ 0 处（另含 useTheme/useGlobalAlerts 框架问题） |
> | 原生 `alert()/confirm()` | 16 文件约 25 处 | ✅ 0 处真实调用（统一为内联红字 / notice / 组件内 `<dialog>` 确认） |
> | `console.log` | 约 20 处 | ✅ 0 处真实调用（仅注释提及） |
> | `:key="index"` | 20 处 | ✅ 改为业务键或模块级 uid（纯静态列表保留并注释说明） |
> | 移动端侧栏断链 | 6 个 Sidebar `<lg` 无导航 | ✅ 全部补齐移动端 select（参照 SettingsSidebar） |
> | 弹窗实现 | 两套并存、一半无 a11y | ✅ 统一 `BaseModal`（原生 `<dialog>` + backdrop + Esc + 焦点管理），新增 `TablePagination`/`ToggleSwitch`/`SearchBar` 公共件 |
> | `selectedView` 状态分裂 | 4 处各自为政 | ✅ 由 PipelineCenter 统一下发 |
>
> 修复过程同步更新了 3 个受交互范式变化影响的测试断言（org-management / runner-management 的删除确认、brand-colors 的窄视口 hover 目标）。


---

## 一、总体结论

整体评价：**视觉完成度较高、组件分层清晰（Center / Sidebar / 子页 / 弹窗），暗色模式 Tailwind `dark:` 覆盖整体较好；但交互完整度明显偏低**——大量"按钮有样式无行为"的断链（全项目估计 60+ 处）、假分页 / 假计数与真实数据矛盾、弹窗实现两套并存且一半无障碍不达标。各页面明显由不同批次生成，缺少统一交互规范。

关键数字：

| 维度 | 数据 |
| --- | --- |
| 高严重度问题 | 24 处 |
| 中严重度问题 | 60+ 处 |
| 低严重度问题 | 70+ 处 |
| 交互断链（按钮/搜索/筛选无处理） | 60+ 处 |
| 误用原生 `alert()/confirm()` | 16 个文件、约 25 处 |
| 遗留 `console.log` | 约 20 处（15 个文件） |
| `Date.now()` 充当自增 id | 12 个文件 |
| `v-for` 使用 `:key="index"` | 20 处 |

**优先修复顺序建议**：先修 24 个高严重度（尤其会让演示"穿帮"的数据错乱与断链），再抽 4 类公共件（BaseModal / Pagination / SearchBar / ToggleSwitch）收敛重复代码，最后统一清理 alert 与可访问性问题。

---

## 二、构建与测试实测结果

| 检查项 | 结果 |
| --- | --- |
| `npm run build` | ✅ 成功（1.75s，155 modules） |
| chunk 体积 | ⚠️ 主 chunk 918kB（gzip 219kB）超过 500kB 警告阈值，建议按中心视图做动态 `import()` 代码分割 |
| `enterprise-settings.test.mjs` | ✅ PASS |
| `kanban-detail.test.mjs` | ✅ PASS |
| `org-management.test.mjs` | ✅ PASS |
| `runner-management.test.mjs` | ✅ PASS |
| `brand-colors.test.mjs` | ❌ TimeoutError 超时失败，需排查（疑似 Playwright 启动/等待条件问题） |

通用扫描：无 `v-html`（XSS 面干净）；`v-for` 共 196 处，其中 20 处用 index 作 key；16 个文件内联 `:style`。

---

## 三、高严重度问题汇总（P0，建议立即修）

| # | 位置 | 问题 | 建议方案 |
| --- | --- | --- | --- |
| 1 | `UsageReport.vue:100` | `v-for="platform in platforms"` 引用未定义数据（data 里只有从未使用的 `usageData`），整个"执行平台分布"卡片渲染为空 | 将 `usageData` 改名为 `platforms`（或补字段），删除死代码 |
| 2 | `DevCoreTimeList.vue:563-575` | 冻结/解冻修改的是计算属性 `quotasWithMeta` 产出的浅拷贝副本，过滤条件变化重算后状态**静默回滚** | `handleToggleFreeze` 内先 `this.quotas.find(x => x.id === q.id)` 再改源数据 |
| 3 | `DevTemplateList.vue:837-852` | `handleEdit` 硬编码 `cpu:8, memory:32, npu:'Ascend 910B'`，保存后把任意模板的真实 spec 覆写为该值，挂盘/脚本配置也被重置 | 模板数据模型保存结构化规格字段，编辑时回填真实值 |
| 4 | `IssueList.vue:236-238` | tab 定义 `open/closed/all`，数据状态值是 `open/resolved`，切"已关闭"永远空列表而计数显示 56 | 统一状态枚举或补充 closed 数据 |
| 5 | `MilestoneList.vue:148-201` | tab 含"已完成 count:8"，但 4 条数据全是 active，切过去必为空 | 补 completed 数据或改为动态计数 |
| 6 | `SbomAnalysis.vue:685` | 画布平移完全失效：`startPan` 判断 `target !== currentTarget`，但内容层覆盖全容器，条件永假 | 内容层改 `pointer-events-none`、节点单独 `pointer-events-auto` |
| 7 | `CveManagement.vue:140` | "全部关联项目清单" Modal 是死代码：`showProjectsModal` 无任何地方置 true | 给受影响项目单元格加 `@click.stop` 打开 Modal |
| 8 | `GiftManagement.vue:481` | `gift.stock \|\| ''` 把库存 0 吞成空串，保存后变成"不限制"，语义被篡改 | 改 `gift.stock ?? ''`，用 `typeof stock === 'number'` 判空 |
| 9 | `GiftManagement.vue:323-328,504-515` | 编辑第三方礼品提示"仅可编辑积分与限制"，但保存时 `Object.assign` 全量覆盖名称/描述/图片 | 按 `source === 'provider'` 分支只合并允许字段 |
| 10 | `MedalManagement.vue:437-459` | 编辑勋章复用创建弹窗：标题不变、表单字段硬编码、最后一步直接 closeModal **从不写回 medals**，编辑完全不生效 | 区分 create/edit 模式，保存时 `Object.assign` 回源对象 |
| 11 | `ContributorDetail.vue:306-314` | `getHeatmapColor` 在模板中每次调用 `Math.random()`，任何重渲染导致 364 个热力格子集体闪烁 | 预生成颜色到 data/computed 一次 |
| 12 | `ContributorDetail.vue:238-245` | `contributorId` prop 接收但完全未使用，详情页永远渲染硬编码 "Alex Chen" | 按 id 查表渲染对应贡献者 |
| 13 | `UserPoints.vue:105` | 每行"调整积分"主按钮无 `@click`，核心操作断链 | 接调整积分弹窗 |
| 14 | `FulfillmentManagement.vue:96-101` | 异常记录"手动重试"主操作无处理，本页核心意义断链 | 实现重试调用 + 状态流转 |
| 15 | `PointRules.vue:8-13,123-128` | 搜索框无过滤逻辑；规则卡片"编辑/删除"按钮均无处理 | 绑定过滤 computed；接入编辑弹窗与二次确认 |
| 16 | `BillingCenter.vue:96` + `BillingDetail.vue:173-236` | 账单详情跳转不传参，详情页永远是硬编码的"2023年10月"假数据 | `currentBill = bill` 作 props 下发，全部字段由入参驱动 |
| 17 | `RoleEditModal.vue:210-216` | 编辑角色时权限被硬编码 mock 覆盖，保存后丢失角色原有权限 | 回填 `this.form.permissions = [...this.roleData.permissions]` |
| 18 | `InvoiceManagement.vue:71-78` | 核心动作"申请合并开票"按钮无 click 处理与 emits，交互断链 | 增加处理函数：校验所选账单 → 确认弹窗 → 更新开票历史 |
| 19 | `BillingSidebar.vue:2` | 侧栏 `hidden lg:block` 且无移动端替代，`<lg` 屏幕计费中心完全无法切换分类 | 仿照 `SettingsSidebar.vue:3-7` 增加移动端 `<select>` |
| 20 | `NewAnnouncementModal.vue:89-92` | "预览"按钮无处理，交互断链 | 实现预览或移除 |
| 21 | `IssueConfig.vue:26-37` | 四个 tab 均 `<a href="#">` 无 click 处理，永远停留"类型配置"，其余三页不可达 | 补 `activeTab` 状态 + 切换逻辑 |
| 22 | `DeveloperWorkspace.vue:205-208` | 详情弹窗把对象 key 直接当标签展示，用户看到 `type: open`、`stars: 3.2k` 等英文字段名直出，演示最扎眼 | 建 key→中文标签映射表 |
| 23 | `AlertBanner.vue:78-86` | prop 有 `default: true` 导致 `internalShow` 是死代码，未绑 v-model 的使用方（`GlobalAlerts.vue:11`）点关闭无效果 | 去掉 default，以 `internalShow` 为单一数据源 |
| 24 | `useGlobalAlerts.js:29-31` | 模块加载时 `JSON.parse(localStorage…)` 无 try/catch，storage 污染会导致**应用启动即崩溃** | 包 try/catch，异常时回退空数组 |

另有两处中严重度但影响全局的框架问题：

- `useTheme.js:33 vs 37`：默认值不一致——读取时 `|| 'light'`，系统主题监听里 `|| 'system'`，从未设置过的用户初始强制 light、系统切暗色又应用暗色，行为自相矛盾。统一默认值。
- `useGlobalAlerts.js:43-48`：`pageName` 为 null 时，带 `pages: ['xxx']` 的定向告警会在所有页面显示，与注释语义矛盾。应 `pages.length > 0 && !pageName` 时返回 false。

---

## 四、中严重度问题（按主题分类）

### 4.1 逻辑错误 / 状态管理

| 位置 | 问题 | 建议方案 |
| --- | --- | --- |
| `App.vue:42-58` | 仪表盘两条 banner 与 `useGlobalAlerts` 内容重复，两套关闭机制（v-model 刷新即恢复 vs localStorage 持久化），状态不一致 | 统一走 `useGlobalAlerts`，仪表盘复用 `<GlobalAlerts>` |
| `DevCoreTimeList.vue:444,462-467,540-548,576-586` | ①不限额用户使用率显示 0% 与"已使用"矛盾；②核时与卡时混加；③"重置"可把额度清 0；④明细抽屉持有副本不随源更新 | 不限额显示"—"；分列展示；reset 校验 amount；抽屉只存 id 实时取 |
| `DevImageList.vue:141-146,479-486` | scanning 态仍显示"扫描"按钮（后分支永不可达），可重复触发叠加 setTimeout，且定时器无清理 | v-if 改 `['pending','failed'].includes(img.scan)`；保存 timer id 并在回调前校验状态 |
| `EfficiencyAnalysis.vue:226-229` | 四张 KPI 卡点击都到同一详情页，`type` 只打 log 被丢弃 | type 作 prop 传给 `EfficiencyDetail` 切换数据 |
| `EfficiencyAnalysis/ContributionAnalysis/TrafficAnalytics + PipelineCenter` | 全局 `selectedView` 与各子组件内部视图状态四处分裂，全局切换对前两者完全失效 | 统一由父组件下发 prop + 事件上抛 |
| `DevTemplateList.vue:262,744,849,883-893` | 占位符承诺"名称唯一"但从不查重；上架弹窗 Esc 关闭不复位 `publishTarget` | 提交时按 name 去重；watch 弹窗关闭统一复位 |
| `RunnerManagement.vue:128-136` | 原生 `<dialog>` 无 `@close` 处理，Esc 关闭后表单状态残留 | 监听 `@close` 复位 |
| `ResourceCenter.vue:34-44,42,130` | 看板详情隐藏整个侧栏失去导航；模板内 `Object.assign` 深改子组件数据且未判空；白名单页带硬编码假模板进入 | 保留侧栏/面包屑；改 `handleUpdateBoard` 判空；默认置空 |
| `ResourceSidebar.vue:121-136` | 各分类 count 全硬编码（issues/kanban 均 121），与实际 4 条数据矛盾 | 由各列表上报真实计数 |
| `ResourceStats.vue:16-18,33-37,147-149` | "刷新"按钮、时间范围 select、核心 CTA"立即扩容"均无处理 | 绑定事件或 emit |
| `WikiSettings.vue:60-66,78` | 状态点写死"Running"与 fail 日志矛盾；`more_vert` 无菜单；日志筛选 select 无绑定 | 状态由数据驱动；补筛选逻辑 |
| `LfsList.vue:291-313` | 全选基于 `lfsObjects` 全量而非 `filteredLfs`，搜索后全选会波及被过滤项 | 全选只作用于过滤结果 |
| `PackageCenter.vue:37,110` | 主 CTA"发布制品"仅设一句文案无表单；`visiblePolicies` 用 icon 字符串判断分类导致混入 | 接发布弹窗；policy 增加 category 字段 |
| `AnnouncementManagement.vue:174-191,63` | "生效中"过滤恒真；弹窗填的 scope/type/expiry 被丢弃；置顶未按 isTop 排序 | 引入 status 字段真实过滤；保留字段并展示；渲染前排序 |
| `NewAnnouncementModal.vue:8-9` | 关闭不重置表单，再次打开残留上次输入 | watch show 时重置 |
| `SbomAnalysis.vue:63,731` | 列表搜索无绑定；树节点缺字段传入详情抽屉出现大片空值 | 绑定过滤 computed；树节点只展示基本信息或补数据 |
| `CveManagement.vue:19` | `searchQuery` 绑定但从未参与过滤 | 增加 `filteredCves` computed |
| `SbomDetailDrawer.vue:87` | 漏洞徽章硬编码 `High`，Medium 数据也显示 High | 显示 `v.severity` 并按级着色 |
| `NewRuleModal.vue:452-457,503-509` | 表单从不重置；custom 属性名未校验可提交无法求值的规则 | show 时整体重置；补校验 |
| `TokenModal.vue:208-211,198-204` | 提交零校验（可产生无名 Token）；审批模式不回显申请人 scopes/有效期 | 校验 name/scopes；pendingRequests 带申请数据回显 |
| `TokenManagement.vue:206,214` | `parseInt('never')||30` 使"永久"Token 显示 30 天过期 | 对 `'never'` 特判显示"永久" |
| `NewIpModal.vue:158` | CIDR 仅校验非空，`abc` 可入库 | IPv4 CIDR 正则校验 + 查重 |
| `IpAllowlistManagement.vue:130-132` | 删除安全敏感的白名单规则无二次确认 | 加确认并提示影响范围 |
| `TrustedGovernance.vue:233,317,279-283` | Temperature 徽章硬编码与滑块脱节；API key 明文假密钥可回显；测试连接/保存配置均无 handler | 徽章绑定数据；密钥默认遮蔽"已配置"；实现保存关闭+notice |
| `ClaConfig.vue:23-37` | 整页无保存入口，CLA 开关与表单无联动 | 补保存按钮与开关联动 |
| `BillingOverview.vue:164-171,152` | 支付后账单状态不同步仍显示"待支付"；年份筛选纯摆设 | 状态置"核销中"；按年度过滤或空态 |
| `MemberManagement.vue:330-358,337` | 外部协作者流程未生效（type 被忽略、可选企业管理员角色、邮箱被强制拼内部域名） | 按 type 过滤角色；collaborator 必填完整邮箱 |
| `PaymentModal.vue:206-212` | clipboard 未 catch，失败仍显示"已复制" | promise catch 后降级/失败提示 |
| `RoleManagement.vue:227-245` | 筛选后无 watch 收敛 currentPage，可能停留空页 | watch totalPages 钳制 |
| `InvoiceTitleList.vue:88-92,158-177` | 删除无确认；保存不更新列表；编辑回填 mock 假值污染字段 | 补确认与真实增改，数据模型补全字段 |
| `KanbanDetail.vue:230-238` | 仅 `kanbanId===1` 注入种子任务，其余看板永远空表 | 由 props/watch 派生 demo 数据 |
| `IssueConfig.vue:58` | 标题写死"3 Issue 类型"实际 4 条 | 改 `{{ issueTypes.length }}` |
| `ProjectList.vue:71-73` | internal 项目显示开锁图标，语义不符 | 三态可见性图标 |
| `AppHeader.vue:28-30` | 展示 `<kbd>/</kbd>` 快捷键提示但无任何 "/" 键盘监听 | 补 keydown 或删提示 |
| `SeatUsage.vue:92-107` | 默认分项 380+48+12=440 ≠ usedSeats 428，一眼穿帮 | 数据改自洽（如 440） |
| `SeatUsage.vue:116-121` | 阈值 90% 显示 WARN 但顶部告警按 85% 口径 | 统一阈值与文案 |
| `DevMetrics.vue:57-98` / `ResourcesSection.vue:56-118` | 默认 props 与 App.vue 数据整段复制，必然漂移 | 删子组件默认值，数据只留父级 |
| `GlobalAlerts.vue:34` | `useGlobalAlerts(props.pageName)` 仅 setup 取值一次 | pageName 纳入 computed |

### 4.2 响应式 / 移动端断链

| 位置 | 问题 | 建议方案 |
| --- | --- | --- |
| `ResourceSidebar.vue:2` / `OperationSidebar.vue:2` / `DataSidebar.vue:2` / `ComplianceSidebar.vue:2` / `PipelineSidebar.vue:2` | 侧栏均 `hidden lg:block` 且无移动端替代，`<lg` 屏幕无法切换分类 | 仿照 `SettingsSidebar.vue:3-7` / `AiResourceCenter.vue:21` 统一加移动端 select/抽屉 |
| `DevMetrics.vue:23` | `grid-cols-4` 无断点，移动端 4 列含图表卡片不可读 | `grid-cols-1 sm:grid-cols-2 xl:grid-cols-4` |
| `ResourcesSection.vue:10,12,29` | `grid-cols-12` 全断点固定无小屏回退 | `grid-cols-1 lg:grid-cols-12` |
| `ViewSelector.vue:24` | 下拉固定 `w-[420px] left-0`，小屏横向溢出被裁切 | `max-w-[calc(100vw-2rem)]` |
| `App.vue:2` | `h-screen` 移动端地址栏收展会出问题 | 改 `h-dvh` |
| `AppHeader.vue:16` | 搜索框 `hidden md:block`，移动端无搜索入口 | 移动端提供搜索图标入口 |

### 4.3 弹窗 / 抽屉通用缺陷

两套弹窗实现并存：`MemberManagement/InviteMemberModal/OrgManagement/AiResourceCenter/WebhookManagement` 用原生 `<dialog>`（有焦点陷阱，是正确范式）；`RoleEditModal/PaymentModal/InvoiceTitleModal/InviteOrgModal/NewOrgModal/NewRuleModal/PropertyModal/TokenModal/NewWikiModal/PointRules/GiftManagement/MedalManagement/DevTemplateList/DevCoreTimeList/DevWhitelistList/DevImageList` 手写 fixed overlay——普遍**无 `role="dialog"`/`aria-modal`、无 Esc 关闭、无焦点陷阱、无背景滚动锁定**。

| 位置 | 问题 | 建议方案 |
| --- | --- | --- |
| `CveDetailDrawer.vue:3` / `SbomDetailDrawer.vue:3` / `WikiSyncLogDrawer.vue:7` | `v-if="show"` 直接销毁节点，内部 `:class="show ? … : 'translate-x-full'"` 的滑出/滑入过渡永不生效 | 用 `<Transition>` 包裹或保留节点切 class |
| `NewWikiModal.vue:106-108` | 校验用原生 `alert()` 且只校验 name 不校验 URL | 行内错误提示 + URL 校验（参照 KanbanList formError 模式） |
| `PaymentModal.vue:264-271` | 打开弹窗不重置上次选择的文件，可能误提交旧凭证 | watch show 打开时重置 selectedFile |

**统一建议**：抽一个 `BaseModal.vue`（Teleport + Transition + Esc + focus trap + 滚动锁定 + `role="dialog"`），全项目弹窗/抽屉收敛到它。

---

## 五、跨文件重复代码（重构收敛建议）

原型各页面由不同批次生成，以下模式被大量复制粘贴，建议抽公共件统一收敛：

| 重复模式 | 涉及文件（示例） | 建议 |
| --- | --- | --- |
| 弹窗骨架（Teleport+遮罩+头部+footer，约 80-100 行/份） | DevTemplateList、DevCoreTimeList、DevWhitelistList、DevImageList、PointRules、GiftManagement、MedalManagement、NewRuleModal、PropertyModal、TokenModal、PaymentModal、InvoiceTitleModal、RoleEditModal、InviteOrgModal、NewOrgModal、NewWikiModal… | 抽 `BaseModal.vue` / `BaseDrawer.vue` |
| 假分页条（页码 1/2/3 无事件 + "共 N 条"假数） | ExecutionRecord、EfficiencyDetail、TrafficAnalytics、DevCoreTimeList、DevWhitelistList、DevImageList、DevTemplateList、IssueList、PullRequestList、PointRules、GiftManagement、AnnouncementManagement、CostAnalysis、BillingDetail、PaymentRecords、MemberManagement、RoleManagement…（17+ 处） | 抽 `TablePagination.vue`；无分页需求时移除 |
| 搜索栏 + 筛选 chips + 状态 Tab 组 | IssueList、PullRequestList、MilestoneList、ProjectList、LfsList、KanbanList、CveManagement、SbomAnalysis 等 | 抽 `SearchBar.vue` / `FilterTabs.vue`（计数由 props 动态计算） |
| 自研 toggle 开关 | PointRules.vue:106-119 与 334-346（同文件两份）等 3+ 处 | 抽 `ToggleSwitch.vue`（含 `role="switch"`、键盘支持） |
| `.custom-scrollbar` 样式块 | 10+ 个文件原样复制 | 提取到全局 CSS |
| `dialog { margin:auto !important }` + `::backdrop` | 6+ 个文件 | 全局化 |
| Center/Sidebar 壳层结构 + `handleCategoryChange` | Operation/Data/Compliance/Pipeline/Billing/Settings 六组 | 抽 `SidebarShell` 或共享 composable |
| "模块完善中"占位块 | SettingsCenter.vue:54-69 ↔ BillingCenter.vue:33-47 | 抽 `ModulePlaceholder.vue`（props: icon/title/desc/backTo） |
| AlertBanner 文案块逐字重复 | QualityReport.vue:15-31 ↔ UsageReport.vue:14-31 ↔ App.vue ↔ ExecutionRecord | 统一由 `GlobalAlerts` 提供 |
| badge 映射函数（statusMeta/scanMeta/userTypeMeta 等） | 各列表组件 | 收敛到公共函数/设计令牌 |
| `internalSelectedView` + deep watch 同步 prop 样板 | CveManagement、ClaCompliance（而 SecurityOverview/SbomAnalysis 又直接用 prop） | 统一一种模式并抽 composable |
| 交互断链共性 | `<a href="#">` + click.prevent 做导航/Tab（无 `aria-current`）、hover-only 操作（触屏/键盘不可达） | 统一改 `<button>` 或真实路由；hover 操作补 `focus-within` |
| 死组件 | `BillingManagement.vue`（全项目无引用，与 BillingOverview 近乎重复）；`RunnerManagement.handleAddRunner`、`DevTemplateList.handlePublish` 等空壳方法 | 删除 |
| 数据复制 | DevMetrics/ResourcesSection 默认 props ↔ App.vue 数据整段重复；SbomAnalysis 中 fastjson 在 components/treeData 两处定义 | 数据单源 |

---

## 六、低严重度问题（汇总清单）

### 6.1 调试残留与代码卫生

- `console.log` 约 20 处：`App.vue:302`、`PipelineCenter.vue:86,90`、`ComplianceCenter.vue:102,106`、`SettingsCenter.vue:153`、`BillingCenter.vue:94,98`、`BillingOverview.vue:165`、`InvoiceTitleList.vue:173`、`OperationCenter.vue:92`、`DataCenter.vue:107`、`RulesetManagement.vue:117-140`、`PointRules.vue:635`、`MedalManagement.vue:452-464`、`GiftManagement.vue:536`、`EfficiencyAnalysis.vue:227`、`ClaConfig.vue:111`、`TokenManagement.vue:198` 等 → 统一移除。
- `Date.now()` 充当自增 id（12 个文件）：删除场景下会重复；`PointRules.vue:584` 的 `length + 1` 同理 → 统一 `crypto.randomUUID()`（`RunnerManagement` 已是正确范例）；`Math.random().toString(16)` 生成 id（DevImageList/DevTemplateList）同理。
- `:key="index"` 20 处 → 改业务键（`bill.month`、`row.date`、`transactionId` 等）。
- watch(immediate) 与 mounted 重复初始化：`ResourceCenter.vue:133-148`、`PipelineCenter.vue:67-82`、`DataCenter.vue:77-92` → 保留 watch 删除 mounted。
- 死数据/死字段：`DeveloperWorkspace.vue:151-168` 的 `count` 字段、`KanbanList.vue:133-137` 的 tabs count、`App.vue:305` 的 `handleManageSeats` 转调、`PropertyModal.vue:198,226` 形同虚设的 `showNewRow`、`NewOrgModal.vue:184-189` 全注释 watch。

### 6.2 可访问性（a11y）共性问题

| 问题 | 典型位置 | 建议 |
| --- | --- | --- |
| 整卡 `<div @click>` 可点击但不可聚焦、无键盘支持 | MetricCard.vue:2-4、ResourceCard.vue:3、CIInsights.vue、BasicSettings.vue:23-25 | `role="button"` + tabindex + Enter/Space，或改 `<button>` |
| `<a href="#">` 导航无 `aria-current` | 各 Sidebar、MainNavigation、IssueConfig | 改 `<button>` 或补 `:aria-current` |
| hover-only 操作触屏/键盘不可达 | IssueList:113-118、MilestoneList:109-116、LfsList:138、SecurityOverview:87 | 补 `focus-within` 常显 |
| 模态无 Esc/focus trap/`aria-modal` | 见 4.3 | BaseModal 统一解决 |
| 图标按钮无 `aria-label` | BillingOverview、BillingDetail、InvoiceManagement、SbomAnalysis:269-271、AlertBanner:22-28 等 | 补齐（MemberManagement 已是标准） |
| 进度条/表单 label 缺语义 | SeatUsage:36-40、RoleEditModal:50-56、InvoiceTitleModal:81-89 | `role="progressbar"`/`aria-valuenow`；label `for/id` 关联 |
| Toast 无 `aria-live` | App.vue:125-128 | 补 `aria-live="polite"` |
| InvoiceManagement:50-55 纯 div 模拟复选框 | 键盘完全不可操作 | 改真实 `<input type="checkbox">` |

### 6.3 暗色模式 / 样式一致性

- DS token（`text-fg-*`/`bg-surface`/`border-border`）与 slate/gray 硬编码在同一页面混用（PackageCenter.vue:54、WikiSettings 全文、IssueList vs PullRequestList）→ 暗色下对比度不一致，建议统一 token 体系。
- `AiResourceCenter.vue:39` 徽章无 dark 变体，暗色刺眼。
- `CostAnalysis.vue:62` AI Token 卡暗色下突兀变红，与其他卡不一致。
- 表格缺 `overflow-x-auto`：GiftManagement:65、BillingOverview、BillingDetail、PaymentRecords、InvoiceTitleList（MemberManagement:74-75 已是标准）。
- `BillingCenter.vue:11` 主区 `p-12` 无小屏降级。
- `SecurityOverview.vue:84-85` 柱高 `/1.5` 硬编码像素换算 → 百分比高度。
- `CIInsights.vue:67` SVG 渐变 id 硬编码，多实例会互相覆盖 → 加实例后缀。

### 6.4 数据自洽性（演示穿帮点）

- 假计数与真实数据矛盾：`CveManagement.vue:50`（Total 124 vs 3 行）、`SbomAnalysis.vue:137-143`（of 56 vs 3 条）、`ContributorList.vue:113`（共 498 vs 6 条）、`FulfillmentManagement.vue:23-25`（3 条异常 vs 1 条）、`SettingsSidebar.vue:66-81`（121/12/20 假数）、`ExecutionRecord.vue:122`（of 2,480 vs 3 条）、`KanbanDetail.vue` 分页等 → 全部改为由数据计算。
- `KanbanList.vue:147` 成员头像 URL 含空格必然加载失败。
- `LfsList.vue:252` SHA256 含非十六进制字符，不合法。
- `PointRules.vue:150-151`、`GiftManagement.vue:65` 等分页/上下架直接切换无确认无反馈。
- 文案口径矛盾：`ExecutionRecord.vue:9 vs 23`（24 小时 vs 30 天）、`App.vue:190` dateRange 15 天 vs "近 14 天"、`TrafficAnalytics.vue:461-466` 占比合计 85% 缺"其他"项。
- `UserPoints.vue:89` 积分余额显示 `¥` 单位错误 → 改"积分"。
- `DevTemplateList.vue:641,647,779-780`：引用镜像状态硬编码"已上架"、"创建时间"展示 updatedAt、发布校验硬编码 pass:true。
- `CveDetailDrawer.vue:62` 修复版本目标对所有 CVE 硬编码 → 来自数据字段。
- `MedalManagement.vue:386` count 数字存字符串。
- `AuditLogs.vue:113-114` 登录筛选映射选不中任何示例数据；日期筛选依赖字符串前缀格式。
- `TokenManagement.vue:205,213` token 前缀随机可能取到空串；且签发成功后缺"一次性展示明文"环节（真实 Token 产品必备流程）。

---

## 七、建议修复路线图

### P0 — 立即修复（演示会穿帮 / 功能性失效）

1. **6 处功能性失效**：UsageReport 的 `platforms` 未定义（#1）、DevCoreTimeList 冻结回滚（#2）、DevTemplateList 编辑覆写 spec（#3）、SbomAnalysis 画布平移失效（#6）、CveManagement Modal 死代码（#7）、AlertBanner 非受控失效（#23）。
2. **数据自洽**：IssueList/MilestoneList 空 tab（#4/#5）、SeatUsage 428≠440、各类假计数改动态计算。
3. **核心断链**：账单详情传参（#16）、申请合并开票（#18）、调整积分（#13）、手动重试（#14）、规则编辑/删除（#15）、IssueConfig tab（#21）、勋章编辑回写（#10）。
4. **启动崩溃风险**：`useGlobalAlerts` JSON.parse 加 try/catch（#24）；`useTheme` 默认值统一。

### P1 — 本迭代内收敛

1. 抽 4 个公共件：`BaseModal`、`TablePagination`、`SearchBar/FilterTabs`、`ToggleSwitch`，逐批替换。
2. 移动端导航补齐：BillingSidebar + 其余 5 个 Sidebar 统一加小屏 select/抽屉；DevMetrics/ResourcesSection 补网格断点。
3. 弹窗状态卫生：所有表单弹窗 show 时重置；`<dialog>` 补 `@close` 复位；确认类操作从 `confirm()/alert()` 迁移到组件内弹窗/toast（16 个文件约 25 处）。
4. `selectedView` 状态统一由 PipelineCenter 下发；DevMetrics/ResourcesSection 默认 props 删除，数据单源。

### P2 — 进入真实开发前

1. 可访问性专项：a11y 清单逐项过（6.2 节）。
2. 代码清理：console.log、死组件/死方法、`:key="index"`、Date.now() id。
3. 构建优化：按 8 个中心视图动态 `import()` 代码分割，消除 918kB 主 chunk。
4. 修复 `brand-colors.test.mjs` 超时并纳入回归。
5. mock 数据抽离为独立模块（如 `src/mocks/`），为真实 API 对接预留边界。

---

## 八、值得保留的正面范例

以下组件可作为后续统一的参照标准：

- **`WebhookManagement.vue`**：原生 `<dialog>`、URL 校验、防重复提交、分页钳制——弹窗与表单的标杆。
- **`RunnerManagement.vue` / `CreateRunner.vue`**：内联 `role="alert"` 校验、`crypto.randomUUID()`、watch 重置预览——表单与校验的标杆。
- **`MemberManagement.vue`**：`<dialog>` 二次确认（autofocus 放取消侧）、`isExpiring` 计算、`overflow-x-auto` 表格——确认交互的标杆。
- **`KanbanDetail.vue`**：筛选/分页/导出全链路可用，且 CSV 导出含公式注入防护——列表页的标杆。
- **`AuditLogs.vue`**：CSV 导出同样有公式注入防护。
- **`SettingsSidebar.vue` / `AiResourceCenter.vue`**：已内置移动端导航，其余 5 个 Sidebar 应向它们看齐。


