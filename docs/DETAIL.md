# 主题选择器

在 **设置 → 主题** 中，把 DSH Web 界面切换为 Claude Code、Kimi app、GitHub 或 Quota Tray 风格。

## 主题

- **Claude Code**：暖纸底（`#faf9f5`）、墨色文字、陶土强调色；深色对应 `#141413`。
- **Kimi app**：暖白纸面、alpha 黑层级、稀疏的 KMBlue（`#1783ff`）。
- **GitHub**：浅色使用 GitHub Light（`#ffffff`），深色使用 GitHub Dark Dimmed（`#22272e`）。
- **Quota Tray**：只换强调色——把 DSH 默认花在蓝色上的 14 个 token 换成梅紫（文字与标记：浅 `#6c5293` / 深 `#b5abc4`；填充：浅 `#7d61a6` / 深 `#8c74b1`）；背景、文字层级、边框、卡片、气泡、代码块全部沿用 DSH 默认。取色设计来源是 `rationalism-design` 技能里的 Quota Tray 案例（原色 `#8c74b1` / `#9d88bc`），那套配色只让一个色相承担「用量」和「选中」两个角色；这里按 DSH 自己的文字与填充配对重新分配了明度。
- **DSH 默认**：恢复 DSH 自带的浅色与深色配色。

四套主题都跟随 **设置 → 通用 → 外观** 的 Light / Dark / System，不是固定的明暗主题。

## 使用

1. 打开 **设置 → 主题**。
2. 点选一套主题。切换立即生效，并写入本机 Host settings；刷新或重启后保留。
3. 点 **DSH 默认** 卡片回到原样，不需要禁用插件。

## 范围

- 只改变颜色：背景、文字、边框、按钮、卡片、菜单、输入框、气泡、代码块背景等。Quota Tray 只动强调色 token，上列表面几乎不变化。
- 不改变布局、圆角、字体、图标；代码语法色保持 DSH 默认。
- 原生窗口标题栏仍只跟随 light/dark，不跟随主题色。
- 主题在登录后加载；首次进入可能出现短暂的默认配色。

## 已知限制

- 主题由 `ctx.theme.overrideTokens` 叠加在当前 light/dark 主题上。Claude Code / Kimi app / GitHub 三套完整主题各覆盖 103 个 token，包括 `--dsw-alias-*` 以及少量没有 alias 的表面 token（`--dsw-menu-surface-fill`、`--dsw-specific-menu`、`--dsw-specific-input-major`、`--dsw-specific-bubble` 等）；Quota Tray 是只换强调色的主题，仅覆盖 14 个 token，其余全部沿用 DSH 默认。这些名称随 DSH 版本变化，升级后需复查。
- 不覆盖 `--dsw-static-*`。三套完整主题把语义色（error/success/warn）做同色相适配；Quota Tray 的语义色完全沿用 DSH 默认。当前验证版本：DSH theme 0.4.0-rc.1。
- `--dsw-alias-button-info-fill` 在 DSH 里既当白字填充（发送按钮）又当颜色文字（「Recommended」徽标字色）：两者对比度要求相反，Quota Tray 选择保住文字一侧，深色下白箭头对比度约 2.19（DSH 自带深色为 2.32，属同一取舍）。
- Quota Tray 唯一动到的表面是徽标底色 `--dsw-specific-sidebar-nav-item-active-accent`：DSH 浅色给它的是淡蓝底，配梅紫字会变成蓝底紫字，所以换成本色相的淡梅底（`#eae6f1`）；深色该项在 DSH 里本就是中性灰（`#353638`），原值保留。
- 第三方主题层不参与内置 Appearance 的持久化 schema；选择值保存在本插件自己的 `theme-pack` 配置字段（Host settings 文档）。
- 插件目录内带 `node_modules`（`@deepseek-ai/schemastery@3.20.1`），因为本地目录是 link 安装；移动或删除目录会使插件失效。重新安装时执行一次 `pnpm install`。

## 卸载

在 **插件** 页停用或移除此 bundle。停用后覆盖层立即移除，界面回到 DSH 默认主题；Host 配置中的 `theme` 值会保留，重新启用时继续使用。

[![](https://img.shields.io/badge/powered_by-dsh-4D6BFE?style=flat-square&logo=deepseek&logoColor=white)](https://github.com/deepseek-ai/deepseek-harness)

