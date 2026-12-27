# AGENTS.md

本文件约束在此仓库中工作的 coding agent。全局指令仍然适用；这里只记录 theme 插件的项目事实、维护约束与验证清单。

## 项目定位

- 这是 DeepSeek Harness（DSH）的本地 bundle：`@local/dsh-theme-pack`，当前版本 `0.3.0`。源码以 MIT 公开在 GitHub；`package.json` 保留 `private: true` 以防止误发布到 npm。
- 它只给 DSH Web 界面增加颜色主题：**设置 → 主题** 提供 Claude Code、Kimi app、GitHub、Quota Tray 和 DSH 默认五个选项。
- 项目没有 build 步骤，入口直接由 DSH 加载。不要擅自引入 bundler、TypeScript 编译或前端框架；新增运行文件时同步更新 `package.json` 的 `exports` 与 `files`。
- 用户文档见 `README.md`（英文主文档）、`README.zh-CN.md`（中文）以及 `docs/DETAIL.md` / `docs/DETAIL.en.md`。不要继续堆叠重复的用户说明，系统开发约定写在本文件。

## 代码地图

| 位置 | 职责 |
| --- | --- |
| `index.js` | Host 端：定义 `Config.theme` 的合法值与默认值，并把主题设置页标记为插件自有设置面 |
| `client.js` | Browser 端：主题色值和 token 映射、`window.__ModuleLoader__` 注册、设置页渲染、持久化与覆盖层的应用/回退 |
| `cordis.patch.yml` | bundle patch：插入 `id: theme-pack`、`name: @local/dsh-theme-pack` 的插件行 |
| `locale/en.json`、`locale/zh.json` | 插件列表/详情页元数据；`meta.detail` 指向双语文档 |
| `package.json`、`pnpm-lock.yaml`、`LICENSE` | 包身份与 MIT 声明、DSH bundle/client 声明与锁定依赖 |
| `test/*.test.js`、`test/helpers/client-harness.js` | Node 内置测试与 Client VM/DSH 服务假实现；不属于发布文件 |
| `docs/DETAIL*.md` | 用户可见的主题范围、已知限制与卸载说明 |
| `.github/workflows/ci.yml`、`.github/dependabot.yml` | 公开仓库 CI 门禁与每周依赖更新 |

### 不能无意改动的接线

以下标识已经进入安装配置或用户持久化数据，改名/改值视为迁移而不是重构：

- 包名 `@local/dsh-theme-pack`、bundle 行 `id: theme-pack`、配置键 `theme`。
- `index.js` 的 `Config.theme` 枚举：`default`、`claude-code`、`kimi-app`、`github`、`quota-tray`。
- Client 端 `NS = 'theme-pack'`、locale 注册名、设置页 slot id `themes`。

## 维护不变量

- 主题只通过 `ctx.theme.overrideTokens(SOURCE, TOKENS[id])` 覆盖颜色 token；保留 DSH 的 light/dark/system 机制，不写死明暗模式。
- 选择 `DSH default` 时不创建覆盖层；取消选择、替换主题或销毁插件时调用旧 layer 的 disposer。不得留下孤立覆盖层。
- 每个配色都必须同时提供 `light` 和 `dark`；完整配色的两个模式必须生成相同 token 集。Quota Tray 是 accent-only 主题，不能顺手覆盖表面/布局 token。
- 主题只改颜色。不要改布局、字体、圆角、图标或语法高亮；主题设置页自身的 CSS 仅用于该设置页。
- 持久化走 `ctx.configForms`。写入失败或写入未被接受时，界面状态必须回退到已保存的主题。
- 新增或修改可见文案时，同时更新 `client.js` 的 `EN` 与 `ZH` 字典；其他已注册语言当前回退到英文。插件列表元数据变更时，同步 `locale/en.json` 与 `locale/zh.json`。
- 只依赖锁定文件中的 `@deepseek-ai/schemastery`；除非有明确理由并先让用户确认，不要新增依赖或测试框架。
- 所有会进入 Git 的内容都必须可移植：不写本机绝对路径、用户名、账号、token、密钥或私有配置。`node_modules/`、`.env`、证书和 `credentials*` 不入库。

## 本地依赖与运行

本地 link 安装不会替插件安装自己的依赖。在仓库根目录执行：

```powershell
npx --yes pnpm@11.28.5 install --frozen-lockfile
```

当前开发环境没有全局 `pnpm`；使用上面的 `npx` 命令。不要手改 `pnpm-lock.yaml` 或用 npm 生成另一份锁文件。

修改由当前 profile link 加载的本地代码后，通过 DSH 的 `plugin_manager` 操作重新加载，不手写 profile 配置：

1. `list_plugins` 取得准确 entryId；本插件当前为 `include:theme-pack`。
2. `set_plugin` 将该 entry 设为 `enabled: true` 触发 recomposition，再刷新/检查实际页面。
3. 如果移动了仓库目录、改变了依赖来源，或 `plugin_manager` 返回 `restart-required` / `package-moved`，应告知用户完整重启 DSH；仅刷新页面不够。

不要为了验证而删除用户的 profile 或旧源码备份；遇到安装/链接状态不确定时先只读检查。

## 公开仓库与发布基线

- GitHub 仓库为 `shawn-0106t/dsh-theme-pack`，源码采用 [MIT License](LICENSE)。贡献按同许可证提交；修改许可证或版权声明属于维护者决策。
- `README.md` 与 `docs/DETAIL.en.md` 是英文权威文本，对应的中文文档随之同步。
- `.github/workflows/ci.yml` 在 push 到 `main`、pull request 与手动触发时运行全历史 gitleaks 和使用 Node.js 24 的 `test` job；后者执行冻结安装、`npm run check` 与提交空白检查。Dependabot 对 npm 与 GitHub Actions 每周分组更新 patch/minor。
- `main` 的 branch protection 要求 `test` 与 `gitleaks` 检查通过。不要用 `--no-verify`、跳过测试或强制推送绕过门禁；若上游 action 或门禁失败，先查清根因。
- 公开仓库保持轻量：当前不维护单独的行为准则、贡献指南、安全政策、issue 模板或 PR 模板，除非维护者明确决定扩充公开协作范围。
- 当前没有自动发布到 npm，也没有 GitHub Release 工作流。`private: true` 仍然保留；版本号只在有意的行为发布时调整。

## 修改流程与检查清单

1. 先读相关代码与原始说明；保持改动集中，不顺手重排整份 `client.js` 或原始详情文档。
2. 修改配色时同步检查：
   - `index.js` 的 `Config.theme` 枚举；
   - `client.js` 的 `PALETTE_THEME_IDS` / `ACCENT_THEME_IDS`、`THEMES`、预览色、标题/来源/描述键；
   - `PALETTES` 或 `QUOTA_TRAY`、`buildTokens()` / `ACCENT_TOKENS` 的 token 映射；
   - `EN` / `ZH` 字典、必要时的 `locale/*.json` 与两份 `docs/DETAIL*.md`。
3. 替换 DSH token 名之前，先用当前运行版本的 DSH Theme token 列表核对（可用 `cordis_inspect` 的 client `Theme.listTokens`）；不要只凭旧文档猜名字。若覆盖数量或限制改变，更新两份 `DETAIL` 中的对应文字。
4. 自动检查（在仓库根目录）：

   ```powershell
   npm run check
   git diff --check
   ```

   `npm run check` 先对 `index.js`、`client.js` 做语法检查，再运行 `test/*.test.js`；只跑测试用 `npm test`。当前 33 个测试覆盖 Host `Config`、完整配色的逐 token 基准与 Quota Tray 的 14 项覆盖、写入/失败回退/过期请求、外部更新与清理、设置页渲染/交互/只读状态、英文回退、MIT 许可、包与 locale 契约。没有第三方测试依赖，也不需要 build。
5. 改动行为时，在对应的 `test/*.test.js` 补回归测试。Client 测试通过 `test/helpers/client-harness.js` 里的 `window.__ModuleLoader__`、React 与 DSH 服务假实现加载真实 `client.js`；不要为了可测性把测试框架或 helper 带进运行时，也不要把它列入 `package.json` 的 `files`。`npm test` 只运行明确列出的测试文件，避免把 helper 计为测试。
6. 运行态验证不只看日志：在 DSH 实际打开 **设置 → 主题**，确认入口可见、预期卡片选中、切换立即生效、刷新后保留，并恢复你改动过的主题选择。若无法操作界面，明确报告只完成了哪些静态/运行时检查。
7. 文档修改保持双语同步：`README.md` 与 `README.zh-CN.md` 对照，`docs/DETAIL.en.md` 与 `docs/DETAIL.md` 对照。更新 `README` 中的项目结构树如果目录增删；更新本文件仅当工程约定变化。
8. 提交前检查 `git diff` 和 `git status`，只暂存本次改动。pre-commit 会运行 gitleaks 与隐私/路径扫描，不要用 `--no-verify` 绕过真实命中。Commit message 用英文、祈使句，例如 `fix: keep theme layer after save failure`。

## DSH 版本与测试提醒

- 声明的兼容范围在 `package.json` 的 `engines.dsh`；实际运行版本用 DSH Runtime 查询，不要从旧文档、profile `node_modules` 或本仓库的 `package.json` 推测当前版本。
- 当前代码已在本机 DSH `0.4.0-rc.1` 中完成“设置 → 主题”实测：入口可见、原 `kimi-app` 选中态正确；五套主题在浅色与深色外观下均即时切换；恢复 Kimi app 后 `F5` 刷新仍保持，已还原为 Kimi app 与原“跟随系统”外观。升级 DSH 后应重新检查 token 名、对比度取舍与真实主题页；不要在没有证据时把新版本写入“已验证”。
- 主题覆盖的是 DSH 私有 CSS token，可能随上游版本变化；现有测试锁定配置枚举、完整配色的逐 token 基准（`test/fixtures/full-palette-tokens.json`）、Quota Tray 的 accent-only 覆盖、持久化回退、默认主题不创建覆盖层，并检查设置页的渲染、点击、只读状态和选中态。修改配色时同步更新该 fixture 与测试，新增测试也应优先断言这些稳定行为，少写脆弱的整页样式快照。

[![](https://img.shields.io/badge/powered_by-dsh-4D6BFE?style=flat-square&logo=deepseek&logoColor=white)](https://github.com/deepseek-ai/deepseek-harness)
