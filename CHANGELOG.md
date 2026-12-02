# 更新日志

本文件记录**大虎故事机**的主要变更。版本号沿用 LPK 包版本（`lzc-appdb/lzc-story/lzc-manifest.yml` 中的 `version`），由人工决定；镜像标签为 `ety001/lzc-story:latest` 与 `latest-<master 短 SHA>`。

## [未发布] — 自 v0.0.13 起（master 至 `411ce66`）

### 新增

- 车机版纯静态页面 `/car`：`public/car/index.html`、`player.html`、`history.html` + PWA `manifest.json` 与图标，兼容老内核（Chrome/WebView ≤ 74、iOS 8）（#13）
- 落地页两个手动入口：**进入普通版** → `/home`、**进入车机版** → `/car/index.html`；入口字号 14px → 24px，提示文案 18px → 22px，便于老人点击（#15）

### 变更

- 入口收敛：移除 `/simple/*` 全部页面（`list`、`history`、`player/[albumId]`、`layout`），老内核统一走 `/car` 静态车机版（#15）
- 落地页自动检测目标改为：Chrome/WebView ≤ 74 → `/car/index.html`，其余 → `/home`（#15）
- 落地页 loading 动画改用 CSS `@keyframes`（含 `-webkit-` 前缀），不再依赖内联 JS 执行（#15）
- `/` 与 `/landing` 改为动态渲染（`export const dynamic = 'force-dynamic'`），每次访问生成新的 nonce（#15）

### 修复

- 页面卡在「加载中...」：当接口 XHR 早于 React hydration 完成时，内联脚本改写的容器与 React 拥有所有权的服务端 HTML 冲突，触发 `Minified React error #418`，React 整页重渲染把内容改回「加载中...」且内联脚本不会再跑。占位改用 `dangerouslySetInnerHTML`，React 不再协调该子树（#14：影响原 `/simple/*` 三页与 `/landing`）
- 客户端路由回到 `/` 时「loading 动画不动、也不跳转」：从播放页左上角返回（`router.push`）或从 `/admin/password/verify` 返回到 `/` 时，React 渲染出的内联 `<script>` 不会被浏览器执行。检测逻辑抽为 `src/app/landing/landing-script.ts`（ES5），CSR 到达时由 `src/app/landing/landing-trigger.tsx` 用 `document.createElement` 补注入（这种方式插入的脚本会被执行），并用每次渲染的 nonce 保证「同一次访问只执行一次」；组件卸载时通过 `window.__landingCancel` 取消待执行的定时器与设备信息上报，用户手动点入口不会被后台定时器拉走（#15）
- `/admin/password/verify` 输入正确密码后停在「验证成功！正在跳转...」不跳转：未登录时点「管理专辑」是客户端路由，middleware 对 `/admin?_rsc=…` 返回 307 → `/admin/password/verify`，这条重定向结果被 Next 客户端路由缓存，随后的 `router.replace('/admin')` 直接复用缓存条目、不发任何请求，导航静默失败。验证成功、设置密码成功、「密码已存在」自动跳转三处改用 `window.location.replace('/admin')` 整页导航绕开缓存（#16）

### 备注

- 播放页左上角「返回」仍走客户端路由 `router.push('/player')`，行为不变。
- 设置密码（`POST /api/admin-password`）不建立会话，因此设置完密码进 `/admin` 仍会 307 到 verify 再输一次密码（既有设计，本次未改动）。
- 本次改动不另起版本号：当前包版本 `0.0.14` 尚未正式发布，验证部署以「同版本号换镜像」的方式安装。

## [0.0.13] - 2026-10-24

- 应用名称由「懒猫故事机」改为「大虎故事机」
- 说明：v0.0.13 的 LPK 打包时间（2026-10-24 10:13）早于 `/car` 页面提交时间（10:23），因此 `/car` 记入上方「未发布」

## [0.0.11] - 2026-09-18

- 普通版与车机版增加单曲循环（#8）
- 音频列表窗口化，支持超长播放列表虚拟滚动（#9）
- 增加媒体控制（Media Session）支持（#10）
- 服务端持久化单曲循环开关状态（#11）
- 将播放历史入口移到专辑列表上方（#12）

更早期版本（v0.0.10 及以前）的变更未在本仓库保留记录。
