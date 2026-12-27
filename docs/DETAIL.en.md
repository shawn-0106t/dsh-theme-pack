# Theme picker

Choose **Settings → Themes** to switch the DSH Web interface between Claude Code, Kimi app, GitHub and Quota Tray.

## Themes

- **Claude Code**: warm paper (`#faf9f5`), ink text, clay accent; dark mode uses `#141413`.
- **Kimi app**: warm paper, black tiers and a sparse blue accent (`#1783ff`).
- **GitHub**: GitHub Light (`#ffffff`) in light mode and GitHub Dark Dimmed (`#22272e`) in dark mode.
- **Quota Tray**: accent only — the 14 tokens DSH spends on blue become plum (text and marks: `#6c5293` light / `#b5abc4` dark; fills: `#7d61a6` light / `#8c74b1` dark); backgrounds, text tiers, borders, cards, bubbles and code blocks all stay at DSH defaults. The color source is the Quota Tray case in the `rationalism-design` skill (its own `#8c74b1` / `#9d88bc`), whose palette spends a single hue on usage and selection only; the lightness split here follows DSH's own text-versus-fill pairing.
- **DSH default**: restores DSH's own light and dark palettes.

Themes follow **Settings → General → Appearance** (Light / Dark / System); they are not fixed light or dark themes.

## Usage

1. Open **Settings → Themes**.
2. Pick a theme. It applies immediately and is saved to the Host settings document, so it survives a refresh or restart.
3. Pick **DSH default** to restore the original interface without disabling the plugin.

## Scope

- Colors only: backgrounds, text, borders, buttons, cards, menus, inputs, bubbles and code-block backgrounds. Quota Tray touches accent tokens only, so most of those surfaces do not change at all.
- Layout, radii, font family, font sizes and icon shapes stay as DSH.
- Code syntax colors stay at DSH defaults.
- The native window title bar still follows light/dark only.
- Themes load after sign-in; the first paint can briefly show the default palette.

## Known limitations

- Applied through `ctx.theme.overrideTokens` over the active light/dark theme. The three full themes (Claude Code, Kimi app, GitHub) override 103 tokens each, including `--dsw-alias-*` and a few surface tokens without aliases (`--dsw-menu-surface-fill`, `--dsw-specific-menu`, `--dsw-specific-input-major`, `--dsw-specific-bubble`, …). Quota Tray is accent-only and overrides 14 tokens, leaving everything else at DSH defaults. These names can change between DSH releases; re-audit after upgrading. Verified against DSH theme 0.4.0-rc.1.
- `--dsw-static-*` is not overridden. The three full themes adapt error/success/warn within their hue; Quota Tray leaves the semantic colors at DSH defaults.
- `--dsw-alias-button-info-fill` serves two opposing roles in DSH: the white-label fill of the send button and the text color of the 11px “Recommended” chip. Quota Tray keeps the text side legible, so the send arrow lands near 2.19 in dark mode (DSH's own dark value scores 2.32 — the same trade-off).
- The one surface Quota Tray touches is the chip wash `--dsw-specific-sidebar-nav-item-active-accent`: DSH tints it pale blue in light mode, which would pair a blue wash with plum text, so it takes a pale plum (`#eae6f1`). In dark mode DSH already uses a neutral gray (`#353638`), so that value is kept.
- Third-party override layers do not participate in the built-in Appearance persistence schema; the selection lives in this plugin's own `theme-pack` Host Config.
- The plugin directory contains `node_modules` (`@deepseek-ai/schemastery@3.20.1`) because local bundles are link-installed. Moving or deleting the directory breaks the plugin; run `pnpm install` again after re-installing.

## Uninstall

Disable or remove the bundle on the **Plugins** page. Disabling removes the override layer immediately and the interface returns to the DSH default theme; the saved `theme` value stays in Host Config and is used again after re-enabling.

[![](https://img.shields.io/badge/powered_by-dsh-4D6BFE?style=flat-square&logo=deepseek&logoColor=white)](https://github.com/deepseek-ai/deepseek-harness)

