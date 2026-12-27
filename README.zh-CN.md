# DSH 主题包

[English](README.md) | 简体中文

## 工具介绍

一个面向 DeepSeek Harness Web 界面的本地主题包。它在 **设置 → 主题** 中加入一个选择页，提供 Claude Code、Kimi app、GitHub、Quota Tray 与 DSH 默认五种选择。

## 使用场景

- **想要更温暖或安静的界面**：从 DSH 默认配色切换到暖纸与陶土色的 Claude Code，或暖白与蓝色的 Kimi app。
- **习惯开发者工具的视觉风格**：浅色使用 GitHub Light，深色使用 GitHub Dark Dimmed。
- **只想更换强调色**：Quota Tray 保留 DSH 自带的表面层级，只把蓝色强调换成梅紫。
- **继续跟随系统外观**：每套配色都有浅色和深色两组值，仍由 DSH 内置的外观设置决定当前使用哪一组。

## 前置准备

- 支持本地 bundle 的 DeepSeek Harness。包内 `engines.dsh` 声明为 `^0.4.0-rc.1`。
- 用于恢复锁定依赖的 Node.js 与 pnpm 11.28.5。当前验证环境为 Node.js 24.22.3、DSH 0.4.0-rc.1。
- 不需要账号、API Key 或环境变量。

```bash
npx --yes pnpm@11.28.5 install --frozen-lockfile
```

## 使用步骤

1. **安装锁定依赖**：在仓库根目录运行上面的命令。以本地 link 方式安装的 bundle 需要自己的 `node_modules`。
2. **添加并启用本地 bundle**：在 DSH 打开 **插件** 页面，把本仓库根目录作为本地 bundle 添加，并启用 `@local/dsh-theme-pack`。
3. **选择主题**：打开 **设置 → 主题**，点选五张卡片之一。切换立即生效，并写入 Host settings 文档，刷新或重启后仍保留。
4. **恢复内置配色**：选择 **DSH 默认**。它只移除颜色覆盖层，不会停用或卸载插件。
5. **选择浅色或深色**：使用 DSH 内置的浅色 / 深色 / 跟随系统外观设置。主题包只提供所选配色的浅色与深色值。

配色细节、token 覆盖范围与已知限制仍以导入时保留的原始详情文档为准：[中文](docs/DETAIL.md)｜[English](docs/DETAIL.en.md)。

## 常见问题

**Q1：设置里没有主题入口？**
先在 **插件** 页面确认 `@local/dsh-theme-pack` 已安装并启用，再刷新页面、重新打开设置。若是本地 link 安装，请先在仓库根目录运行 `npx --yes pnpm@11.28.5 install --frozen-lockfile`；缺少 `node_modules` 时，Host 端无法导入自己的依赖。同时确认当前 DSH 使用的是安装该 bundle 的 profile。

**Q2：选了主题，但浅色/深色没有变化？**
每套主题都是带有浅色、深色两组配色的覆盖层，并不是固定的明暗模式。请在 DSH 外观设置中切换浅色、深色或跟随系统，所选主题会跟着变化。

**Q3：移动或删除仓库目录后，插件无法加载怎么办？**
本地 bundle 通过 link 指向源码目录，移动目录会让链接失效。把仓库放回稳定路径，在目录内重新运行依赖安装命令，再到 **插件** 页面添加新目录并启用。若 DSH 仍列出旧条目，先移除旧链接。

**Q4：选择 DSH 默认会卸载插件吗？**
不会。它只恢复内置配色。要卸载插件，请在 **插件** 页面停用或移除 bundle。

## 注意事项

- 只改颜色：背景、文字、边框、按钮、卡片、菜单、输入框、气泡、代码块背景等。布局、字体、圆角、图标形状与语法高亮保持 DSH 原样。Quota Tray 只更换强调色 token，因此多数表面看起来不变。
- Claude Code、Kimi app、GitHub 三套完整配色各覆盖 103 个 token；Quota Tray 覆盖 14 个。token 名称可能随 DSH 版本变化，升级后需要复查。
- 原生窗口标题栏仍只跟随浅色/深色。主题在登录后加载，首次绘制时可能短暂显示默认配色。
- 这个 bundle 仍以本地使用为主，未发布到 npm registry。

## 许可证

本项目采用 [MIT License](LICENSE) 发布。

## 项目结构

```text
theme/
├── client.js              # 浏览器端选择页与主题色值
├── index.js               # Host 端配置与设置页归属
├── cordis.patch.yml       # 挂载插件的 bundle 入口
├── package.json           # bundle 元数据、导出与依赖
├── pnpm-lock.yaml         # 锁定依赖版本
├── icon.svg               # 插件图标
├── LICENSE                # MIT 许可证
├── locale/
│   ├── en.json            # 英文插件元数据
│   └── zh.json            # 中文插件元数据
├── docs/
│   ├── DETAIL.md          # 中文详情文档
│   └── DETAIL.en.md       # 英文详情文档
├── test/
│   ├── client.test.js     # 选择页、配色、持久化与清理
│   ├── host.test.js       # 配置 schema 与设置页归属
│   ├── package.test.js    # 包清单、locale 与图标契约
│   ├── helpers/
│   │   └── client-harness.js # VM 加载器与 DSH 服务假实现
│   └── fixtures/
│       └── full-palette-tokens.json # 完整配色逐 token 基准
├── .github/
│   ├── workflows/
│   │   └── ci.yml         # 全历史密钥扫描与 Node 24 检查
│   └── dependabot.yml     # 每周依赖更新
├── README.md              # 英文指南
├── README.zh-CN.md        # 本中文指南
├── AGENTS.md              # 仓库维护与验证约定
├── .gitignore             # 排除依赖与本机敏感文件
├── .gitattributes         # 统一使用 LF 行尾
└── node_modules/          # 本地安装，Git 忽略
```

---

署名：Shawn Qi (@shawn-0106t) ｜ 更新日期：2026-12-27

[![](https://img.shields.io/badge/powered_by-dsh-4D6BFE?style=flat-square&logo=deepseek&logoColor=white)](https://github.com/deepseek-ai/deepseek-harness)
