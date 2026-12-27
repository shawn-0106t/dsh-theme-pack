# DSH Theme Pack

English | [简体中文](README.zh-CN.md)

## Overview

A local DeepSeek Harness Web interface theme pack. It adds a **Settings → Themes** picker with five choices: Claude Code, Kimi app, GitHub, Quota Tray, and DSH default.

## Use Cases

- **Use a warmer or quieter interface**: switch from DSH's default palette to the clay-and-paper Claude Code palette or the warm white Kimi app palette.
- **Keep a familiar developer-tool look**: use GitHub Light for the light palette and GitHub Dark Dimmed for the dark palette.
- **Change just the accent color**: Quota Tray keeps DSH's own surfaces and replaces only the blue accent with plum.
- **Follow the system appearance**: every palette has light and dark values and continues to follow DSH's built-in appearance setting.

## Prerequisites

- DeepSeek Harness with support for local bundles. The package declares `engines.dsh` as `^0.4.0-rc.1`.
- Node.js and pnpm 11.28.5 to restore the locked dependencies. The current verified environment is Node.js 24.22.3 and DSH 0.4.0-rc.1.
- No account, API key, or environment variable is required.

```bash
npx --yes pnpm@11.28.5 install --frozen-lockfile
```

## Usage

1. **Install the locked dependencies**: run the command above in the repository root. The local linked bundle needs its own `node_modules`.
2. **Add and enable the local bundle**: in DSH, open **Plugins**, add this repository root as a local bundle, and enable `@local/dsh-theme-pack`.
3. **Choose a theme**: open **Settings → Themes** and select one of the five cards. The change applies immediately and is saved to the Host settings document, so it survives a refresh or restart.
4. **Restore the built-in colors**: select **DSH default**. This removes the color override; it does not disable or uninstall the plugin.
5. **Choose light or dark**: use DSH's built-in Light / Dark / System appearance setting. The theme pack only supplies the light and dark values for the selected palette.

For palette details, token coverage, and known limitations, see the import's original [English detail document](docs/DETAIL.en.md) or its [Chinese companion](docs/DETAIL.md).

## FAQ

**Q1: Why is there no Themes entry in Settings?**
Check that `@local/dsh-theme-pack` is installed and enabled in **Plugins**, then reload the page and reopen Settings. For a linked checkout, run `npx --yes pnpm@11.28.5 install --frozen-lockfile` in this repository first; without `node_modules`, the Host half cannot import its dependency. Also confirm that DSH is using the profile where you installed the bundle.

**Q2: I selected a theme, but light/dark mode did not change. Why?**
Each theme is an overlay with separate light and dark palettes, not a fixed mode. Change DSH's appearance setting to Light, Dark, or System; the selected theme follows it.

**Q3: The plugin stopped loading after I moved or deleted this directory. What should I do?**
Local bundles are linked to their checkout, so moving the directory breaks that link. Restore the repository to a stable path, run the dependency install command there, then add the new directory in **Plugins** and enable it. Remove the old link if DSH still lists it.

**Q4: Does choosing DSH default uninstall the plugin?**
No. It only returns to the built-in palette. Disable or remove the bundle in **Plugins** to unload it.

## Notes

- Colors only: backgrounds, text, borders, buttons, cards, menus, inputs, bubbles, and code-block backgrounds. Layout, fonts, radii, icon shapes, and syntax colors stay as DSH provides them. Quota Tray changes accent tokens only, so most surfaces look unchanged.
- The three full palettes override 103 tokens each; Quota Tray overrides 14. Token names can change between DSH releases, so recheck the palette after upgrading DSH.
- The native window title bar follows light/dark only. Themes load after sign-in, so the first paint can briefly show the default palette.
- The package remains local-first and is not published to an npm registry.

## License

Released under the [MIT License](LICENSE).

## Project Structure

```text
theme/
├── client.js              # Browser-side picker and token palettes
├── index.js               # Host-side config and settings ownership
├── cordis.patch.yml       # Bundle entry that mounts the plugin
├── package.json           # Bundle metadata, exports, and dependencies
├── pnpm-lock.yaml         # Locked dependency graph
├── icon.svg               # Plugin icon
├── LICENSE                # MIT License
├── locale/
│   ├── en.json            # English plugin metadata
│   └── zh.json            # Chinese plugin metadata
├── docs/
│   ├── DETAIL.md          # Chinese detail document
│   └── DETAIL.en.md       # English detail document
├── test/
│   ├── client.test.js     # Picker, palettes, persistence, cleanup
│   ├── host.test.js       # Config schema and settings ownership
│   ├── package.test.js    # Manifest, locale, and icon contracts
│   ├── helpers/
│   │   └── client-harness.js # VM loader and DSH service fakes
│   └── fixtures/
│       └── full-palette-tokens.json # Golden values for every full-palette token
├── .github/
│   ├── workflows/
│   │   └── ci.yml         # Secret scan and Node 24 checks
│   └── dependabot.yml     # Weekly dependency updates
├── README.md              # This guide
├── README.zh-CN.md        # Chinese guide
├── AGENTS.md              # Repository maintenance and verification rules
├── .gitignore             # Excludes dependencies and local secrets
├── .gitattributes         # Enforces LF line endings
└── node_modules/          # Installed locally and ignored by Git
```

---

Author: Shawn Qi (@shawn-0106t) ｜ Last updated: 2026-12-27

[![](https://img.shields.io/badge/powered_by-dsh-4D6BFE?style=flat-square&logo=deepseek&logoColor=white)](https://github.com/deepseek-ai/deepseek-harness)
