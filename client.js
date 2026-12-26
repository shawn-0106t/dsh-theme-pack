/**
 * Browser half of the theme pack.
 *
 * The selected theme is stored in the plugin's volatile Host Config
 * (`theme-pack.theme`) and read through ctx.configForms. Applying a theme is a
 * single ctx.theme.overrideTokens layer, so the built-in light/dark/system
 * preference keeps working; the Settings page only chooses which palette the
 * layer contains.
 */
window.__ModuleLoader__.load({
  id: '@local/dsh-theme-pack',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useEffect, useState } = React

    const NS = 'theme-pack'
    const SOURCE = '@local/dsh-theme-pack'
    const DEFAULT_THEME = 'default'
    /** Themes that provide a complete role palette. */
    const PALETTE_THEME_IDS = ['claude-code', 'kimi-app', 'github']
    /** Themes that override the accent hue only and inherit every DSH surface. */
    const ACCENT_THEME_IDS = ['quota-tray']
    const THEME_IDS = [...PALETTE_THEME_IDS, ...ACCENT_THEME_IDS]
    const UI_THEME_IDS = [DEFAULT_THEME, ...THEME_IDS]

    /**
     * Quota Tray (the rationalism-design "quiet utility panel" case) ships a
     * monochrome ladder plus one plum hue spent on just two roles: usage and
     * selection. Its paper and ink sit within a step of DSH's own surfaces, so
     * this theme keeps every DSH default color and swaps only the hue DSH
     * spends on links, business state, blue labels, info fills, document
     * selection, the thinking gradient, the message chart and the toast
     * action. Roles: ink = anything read as text or as a mark, bar = fills
     * and graphics, tint = tinted surfaces, selection = text selection wash,
     * deep / deepShimmer = the two ends of the thinking gradient, toast = the
     * action color on the dark toast surface.
     */
    const QUOTA_TRAY = {
      light: {
        ink: '#6c5293',
        bar: '#7d61a6',
        tint: 'rgba(140, 116, 177, 0.14)',
        activeAccent: '#eae6f1',
        selection: 'rgba(140, 116, 177, 0.4)',
        deep: '#5f4a86',
        deepShimmer: '#7d61a6',
        toast: '#c3b8d4',
      },
      dark: {
        ink: '#b5abc4',
        bar: '#8c74b1',
        tint: '#3a3348',
        activeAccent: '#353638',
        selection: 'rgba(140, 116, 177, 0.4)',
        deep: '#b5abc4',
        deepShimmer: '#d4cde2',
        toast: '#c3b8d4',
      },
    }

    /**
     * Token to role wiring for the accent-only theme. `button-info-fill` is
     * read as text on the "Recommended" chip as well as a white-label fill, so
     * it takes the text-grade ink and the hover takes the fill-grade bar. The
     * chip's own wash is the one surface that has to follow: it is DSH's
     * accent-tinted row, so leaving it pale blue would pair a blue wash with
     * plum text. Its dark value is already neutral in DSH and stays as-is.
     */
    const ACCENT_TOKENS = {
      '--dsw-alias-link': 'ink',
      '--dsw-alias-state-business-primary': 'ink',
      '--dsw-alias-state-business-tertiary': 'tint',
      '--dsw-alias-label-primary-bluish': 'ink',
      '--dsw-alias-brand-primary-new-colorprimary-new-color': 'ink',
      '--dsw-alias-button-info-fill': 'ink',
      '--dsw-alias-button-info-hover': 'bar',
      '--dsw-alias-bg-document-selection': 'selection',
      '--dsw-alias-trajectory-accent': 'bar',
      '--dsw-alias-chart-messages': 'bar',
      '--dsw-alias-label-deep-diving': 'deep',
      '--dsw-alias-label-deep-diving-shimmer': 'deepShimmer',
      '--dsw-alias-toast-action': 'toast',
      '--dsw-specific-sidebar-nav-item-active-accent': 'activeAccent',
    }

    /**
     * Per-theme role palettes. Every builder input exists in both modes.
     */
    const PALETTES = {
      'claude-code': {
        light: {
          bg: '#faf9f5',
          surface: '#f5f4ed',
          raised: '#ffffff',
          overlay: '#ffffff',
          ink: '#141413',
          muted: '#5e5d59',
          faint: '#87867f',
          line: '#e8e6dc',
          lineStrong: '#d1cfc5',
          accent: '#c6613f',
          accentText: '#a84b2a',
          accentSoft: 'rgba(198, 97, 63, 0.14)',
          brand: '#141413',
          brandHover: '#2a2a28',
          onBrand: '#faf9f5',
          sidebar: '#f5f4ed',
          codeBg: '#f5f4ed',
          menu: 'rgba(250, 249, 245, 0.92)',
          menuHeader: 'rgba(245, 244, 237, 0.96)',
          bubble: '#f5f4ed',
          bubbleAlt: '#efece4',
          hover: 'rgba(20, 20, 19, 0.05)',
          active: 'rgba(20, 20, 19, 0.08)',
          danger: '#b53333',
          success: '#3b7756',
          warn: '#8f5a1f',
        },
        dark: {
          bg: '#141413',
          surface: '#262624',
          raised: '#1a1918',
          overlay: '#1a1918',
          ink: '#faf9f5',
          muted: '#b0aea5',
          faint: '#87867f',
          line: '#3d3d3a',
          lineStrong: '#5e5d59',
          accent: '#c46849',
          accentText: '#e08a6a',
          accentSoft: 'rgba(196, 104, 73, 0.2)',
          brand: '#faf9f5',
          brandHover: '#e8e4da',
          onBrand: '#141413',
          sidebar: '#1a1918',
          codeBg: '#1a1918',
          menu: 'rgba(20, 20, 19, 0.92)',
          menuHeader: 'rgba(26, 25, 24, 0.96)',
          bubble: '#262624',
          bubbleAlt: '#2f2e2b',
          hover: 'rgba(250, 249, 245, 0.06)',
          active: 'rgba(250, 249, 245, 0.1)',
          danger: '#d9877d',
          success: '#6aa98a',
          warn: '#d19a5a',
        },
      },
      'kimi-app': {
        light: {
          bg: '#fbfaf9',
          surface: '#f5f5f5',
          raised: '#ffffff',
          overlay: '#ffffff',
          ink: '#171717',
          muted: '#5f5f5f',
          faint: '#8a8a8a',
          line: 'rgba(0, 0, 0, 0.13)',
          lineStrong: 'rgba(0, 0, 0, 0.24)',
          accent: '#1783ff',
          accentText: '#0b6bcb',
          accentSoft: 'rgba(23, 131, 255, 0.12)',
          brand: '#171717',
          brandHover: '#2b2b2b',
          onBrand: '#ffffff',
          sidebar: '#fbfaf9',
          codeBg: '#f5f5f5',
          menu: 'rgba(255, 255, 255, 0.92)',
          menuHeader: 'rgba(245, 245, 245, 0.96)',
          bubble: '#f5f5f5',
          bubbleAlt: '#ececec',
          hover: 'rgba(0, 0, 0, 0.05)',
          active: 'rgba(0, 0, 0, 0.08)',
          danger: '#c42b31',
          success: '#1f7a4d',
          warn: '#8f5f00',
        },
        dark: {
          bg: '#121212',
          surface: '#292929',
          raised: '#1f1f1f',
          overlay: '#1f1f1f',
          ink: '#f0f0f0',
          muted: '#a1a1a1',
          faint: '#7a7a7a',
          line: 'rgba(255, 255, 255, 0.12)',
          lineStrong: 'rgba(255, 255, 255, 0.22)',
          accent: '#1a88ff',
          accentText: '#6cb6ff',
          accentSoft: 'rgba(26, 136, 255, 0.18)',
          brand: '#e6e6e6',
          brandHover: '#ffffff',
          onBrand: '#121212',
          sidebar: '#181817',
          codeBg: '#1f1f1f',
          menu: 'rgba(24, 24, 24, 0.92)',
          menuHeader: 'rgba(31, 31, 31, 0.96)',
          bubble: '#292929',
          bubbleAlt: '#333333',
          hover: 'rgba(255, 255, 255, 0.06)',
          active: 'rgba(255, 255, 255, 0.1)',
          danger: '#ff6369',
          success: '#3dd68c',
          warn: '#ffb224',
        },
      },
      github: {
        light: {
          bg: '#ffffff',
          surface: '#f6f8fa',
          raised: '#ffffff',
          overlay: '#ffffff',
          ink: '#1f2328',
          muted: '#656d76',
          faint: '#6e7781',
          line: '#d0d7de',
          lineStrong: '#afb8c1',
          accent: '#0969da',
          accentText: '#0969da',
          accentSoft: 'rgba(9, 105, 218, 0.12)',
          brand: '#1a7f37',
          brandHover: '#15702f',
          onBrand: '#ffffff',
          sidebar: '#f6f8fa',
          codeBg: '#f6f8fa',
          menu: 'rgba(255, 255, 255, 0.94)',
          menuHeader: 'rgba(246, 248, 250, 0.96)',
          bubble: '#f6f8fa',
          bubbleAlt: '#eaeef2',
          hover: 'rgba(31, 35, 40, 0.06)',
          active: 'rgba(31, 35, 40, 0.1)',
          danger: '#cf222e',
          success: '#1a7f37',
          warn: '#9a6700',
        },
        dark: {
          bg: '#22272e',
          surface: '#1c2128',
          raised: '#2d333b',
          overlay: '#2d333b',
          ink: '#adbac7',
          muted: '#8b949e',
          faint: '#636e7b',
          line: '#444c56',
          lineStrong: '#57606a',
          accent: '#539bf5',
          accentText: '#539bf5',
          accentSoft: 'rgba(83, 155, 245, 0.16)',
          brand: '#2d6a3a',
          brandHover: '#3a7d46',
          onBrand: '#ffffff',
          sidebar: '#1c2128',
          codeBg: '#1c2128',
          menu: 'rgba(45, 51, 59, 0.94)',
          menuHeader: 'rgba(28, 33, 40, 0.96)',
          bubble: '#2d333b',
          bubbleAlt: '#373e47',
          hover: 'rgba(255, 255, 255, 0.06)',
          active: 'rgba(255, 255, 255, 0.1)',
          danger: '#f47067',
          success: '#57ab5a',
          warn: '#c69026',
        },
      },
    }

    /**
     * Map one mode's role palette to the DSH alias/surface tokens this pack
     * themes. Static palette and semantic content colors stay untouched.
     */
    function buildTokens(p) {
      return {
        '--dsw-alias-bg-base': p.bg,
        '--dsw-alias-bg-layer-1': p.raised,
        '--dsw-alias-bg-layer-2': p.surface,
        '--dsw-alias-bg-layer-3': p.raised,
        '--dsw-alias-bg-overlay': p.overlay,
        '--dsw-alias-bg-module-platform': p.surface,
        '--dsw-alias-bg-multi-select': p.surface,
        '--dsw-alias-bg-document-preview': p.surface,
        '--dsw-alias-label-document-preview': p.muted,
        '--dsw-alias-bg-document-selection': p.accentSoft,
        '--dsw-alias-border-l1': p.line,
        '--dsw-alias-border-l2': p.lineStrong,
        '--dsw-alias-border-l3': p.lineStrong,
        '--dsw-alias-border-l4': p.lineStrong,
        '--dsw-alias-border-selected': p.accentText,
        '--dsw-alias-brand-primary': p.brand,
        '--dsw-alias-brand-primary-invert': p.ink,
        '--dsw-alias-brand-primary-new-colorprimary-new-color': p.accentText,
        '--dsw-alias-brand-text': p.ink,
        '--dsw-alias-label-primary': p.ink,
        '--dsw-alias-label-secondary': p.muted,
        '--dsw-alias-label-tertiary': p.muted,
        '--dsw-alias-label-caption': p.muted,
        '--dsw-alias-label-primary-inverted': p.bg,
        '--dsw-alias-label-primary-foreground': p.onBrand,
        '--dsw-alias-label-primary-dimmed': p.muted,
        '--dsw-alias-label-primary-bluish': p.ink,
        '--dsw-alias-label-on-color': p.onBrand,
        '--dsw-alias-menu-icon': p.muted,
        '--dsw-alias-link': p.accentText,
        '--dsw-alias-state-business-primary': p.accentText,
        '--dsw-alias-state-business-tertiary': p.accentSoft,
        '--dsw-alias-label-deep-diving': p.accentText,
        '--dsw-alias-label-deep-diving-shimmer': p.accentSoft,
        '--dsw-alias-card-fill': p.raised,
        '--dsw-alias-card-fill-hover': p.surface,
        '--dsw-alias-card-tile-fill': p.surface,
        '--dsw-alias-markdown-code-block': p.codeBg,
        '--dsw-alias-markdown-code-block-banner': p.surface,
        '--dsw-alias-markdown-code-segment-selected': p.raised,
        '--dsw-alias-markdown-code-segment-unselected': p.surface,
        '--dsw-alias-markdown-inline-code': p.surface,
        '--dsw-alias-markdown-placeholder': p.surface,
        '--dsw-alias-markdown-tag': p.surface,
        '--dsw-alias-markdown-citation': p.surface,
        '--dsw-alias-turn-trigger-bg': p.codeBg,
        '--dsw-alias-turn-trigger-bg-hover': p.hover,
        '--dsw-alias-interactive-bg-hover': p.hover,
        '--dsw-alias-interactive-bg-hover-accent': p.active,
        '--dsw-alias-interactive-bg-active': p.active,
        '--dsw-alias-interactive-bg-hover-solid': p.surface,
        '--dsw-alias-button-primary-fill': p.brand,
        '--dsw-alias-button-primary-hover': p.brandHover,
        '--dsw-alias-button-primary-dimmed': p.surface,
        '--dsw-alias-button-floating-fill': p.raised,
        '--dsw-alias-button-floating-hover': p.surface,
        '--dsw-alias-button-elevated-fill': p.raised,
        '--dsw-alias-button-ghost-active-fill': p.surface,
        '--dsw-alias-button-ghost-active-border': p.lineStrong,
        '--dsw-alias-button-contrast-fill': p.ink,
        '--dsw-alias-button-info-fill': p.accentText,
        '--dsw-alias-button-info-hover': p.accent,
        '--dsw-alias-scrollbar-bg-l1': p.line,
        '--dsw-alias-scrollbar-bg-l2': p.line,
        '--dsw-alias-scrollbar-hover-l1': p.lineStrong,
        '--dsw-alias-scrollbar-hover-l2': p.lineStrong,
        '--dsw-alias-state-error-primary': p.danger,
        '--dsw-alias-state-error-secondary': p.danger,
        '--dsw-alias-state-success-primary': p.success,
        '--dsw-alias-state-success-secondary': p.success,
        '--dsw-alias-state-success-tertiary': p.surface,
        '--dsw-alias-state-warn-primary': p.warn,
        '--dsw-alias-state-warn-secondary': p.warn,
        '--dsw-alias-state-warn-tertiary': p.surface,
        '--dsw-alias-state-warn-label': p.warn,
        '--dsw-alias-state-done-primary': p.accentText,
        '--dsw-alias-trajectory-accent': p.accentText,
        '--dsw-alias-state-idle-primary': p.lineStrong,
        '--dsw-alias-chart-messages': p.accentText,
        '--dsw-alias-chart-system': p.muted,
        '--dsw-alias-chart-tools': p.accent,
        '--dsw-alias-toast-bg': p.raised,
        '--dsw-alias-toast-label': p.ink,
        '--dsw-alias-toast-action': p.accentText,
        '--dsw-alias-tooltip-bg': p.raised,
        '--dsw-alias-tooltip-label': p.ink,
        '--dsw-alias-hovercard-bg': p.raised,
        '--dsw-alias-hovercard-label-primary': p.ink,
        '--dsw-alias-hovercard-label-secondary': p.muted,
        '--dsw-alias-hovercard-label-tertiary': p.muted,
        '--dsw-menu-surface-fill': p.menu,
        '--dsw-specific-menu': p.menu,
        '--dsw-alias-menu-group-header-fill': p.menuHeader,
        '--dsw-specific-input-major': p.raised,
        '--dsw-specific-login-input': p.surface,
        '--dsw-specific-bubble': p.bubble,
        '--dsw-specific-bubble-highlight': p.bubbleAlt,
        '--dsw-specific-selector': p.surface,
        '--dsw-specific-tip': p.surface,
        '--dsw-specific-sidebar-fill': p.sidebar,
        '--dsw-specific-sidebar-nav-item-active': p.active,
        '--dsw-specific-sidebar-nav-item-active-accent': p.surface,
        '--dsw-specific-sidebar-right-flash': p.accentText,
      }
    }

    /** Accent-only token map: every token left out keeps its DSH default value. */
    const QUOTA_TRAY_TOKENS = {}
    for (const [token, role] of Object.entries(ACCENT_TOKENS)) {
      QUOTA_TRAY_TOKENS[token] = { light: QUOTA_TRAY.light[role], dark: QUOTA_TRAY.dark[role] }
    }

    const TOKENS = { 'quota-tray': QUOTA_TRAY_TOKENS }
    for (const id of PALETTE_THEME_IDS) {
      const light = buildTokens(PALETTES[id].light)
      const dark = buildTokens(PALETTES[id].dark)
      const pair = {}
      for (const name of Object.keys(light)) {
        pair[name] = { light: light[name], dark: dark[name] }
      }
      TOKENS[id] = pair
    }

    const THEMES = [
      {
        id: 'claude-code',
        titleKey: 'claude',
        sourceKey: 'claudeSource',
        descKey: 'claudeDesc',
        preview: {
          light: [PALETTES['claude-code'].light.bg, PALETTES['claude-code'].light.surface, PALETTES['claude-code'].light.sidebar, PALETTES['claude-code'].light.ink, PALETTES['claude-code'].light.accent, PALETTES['claude-code'].light.codeBg],
          dark: [PALETTES['claude-code'].dark.bg, PALETTES['claude-code'].dark.surface, PALETTES['claude-code'].dark.sidebar, PALETTES['claude-code'].dark.ink, PALETTES['claude-code'].dark.accent, PALETTES['claude-code'].dark.codeBg],
        },
      },
      {
        id: 'kimi-app',
        titleKey: 'kimi',
        sourceKey: 'kimiSource',
        descKey: 'kimiDesc',
        preview: {
          light: [PALETTES['kimi-app'].light.bg, PALETTES['kimi-app'].light.surface, PALETTES['kimi-app'].light.sidebar, PALETTES['kimi-app'].light.ink, PALETTES['kimi-app'].light.accent, PALETTES['kimi-app'].light.codeBg],
          dark: [PALETTES['kimi-app'].dark.bg, PALETTES['kimi-app'].dark.surface, PALETTES['kimi-app'].dark.sidebar, PALETTES['kimi-app'].dark.ink, PALETTES['kimi-app'].dark.accent, PALETTES['kimi-app'].dark.codeBg],
        },
      },
      {
        id: 'github',
        titleKey: 'github',
        sourceKey: 'githubSource',
        descKey: 'githubDesc',
        preview: {
          light: [PALETTES.github.light.bg, PALETTES.github.light.surface, PALETTES.github.light.sidebar, PALETTES.github.light.ink, PALETTES.github.light.accent, PALETTES.github.light.codeBg],
          dark: [PALETTES.github.dark.bg, PALETTES.github.dark.surface, PALETTES.github.dark.sidebar, PALETTES.github.dark.ink, PALETTES.github.dark.accent, PALETTES.github.dark.codeBg],
        },
      },
      {
        id: 'quota-tray',
        titleKey: 'quotaTray',
        sourceKey: 'quotaTraySource',
        descKey: 'quotaTrayDesc',
        preview: {
          light: ['#ffffff', '#fafafa', '#f9fafb', '#0f1115', QUOTA_TRAY.light.ink, '#f9fafb'],
          dark: ['#151517', '#212123', '#1b1b1c', '#f9fafb', QUOTA_TRAY.dark.ink, '#1b1b1c'],
        },
      },
      {
        id: DEFAULT_THEME,
        titleKey: 'defaultTitle',
        sourceKey: 'defaultSource',
        descKey: 'defaultDesc',
        preview: {
          light: ['#ffffff', '#fafafa', '#f9fafb', '#0f1115', '#4176e6', '#f9fafb'],
          dark: ['#151517', '#212123', '#1b1b1c', '#f9fafb', '#7aaaFF', '#1b1b1c'],
        },
      },
    ]

    const EN = {
      nav: 'Themes',
      title: 'Themes',
      intro: 'Choose an interface theme. Changes apply immediately and are saved to this app; light and dark still follow Settings → General → Appearance.',
      currentDefault: 'Current: DSH default',
      currentTheme: 'Current: ',
      appearanceHint: 'Light/dark: Settings → General → Appearance',
      note: 'Themes change colors and code-block backgrounds only; layout, fonts, radii and icon shapes stay as DSH.',
      saveFailed: 'Could not save the theme. Kept the last saved theme.',
      readOnly: 'This profile is read-only, so the theme cannot be saved.',
      lightShort: 'L',
      darkShort: 'D',
      claude: 'Claude Code',
      claudeSource: 'Warm paper + clay',
      claudeDesc: 'Warm paper, ink text and a clay accent.',
      kimi: 'Kimi app',
      kimiSource: 'Warm paper + blue',
      kimiDesc: 'Warm paper, black tiers and a blue accent.',
      github: 'GitHub',
      githubSource: 'Light + Dark Dimmed',
      githubDesc: 'Primer colors from GitHub Light and Dark Dimmed.',
      quotaTray: 'Quota Tray',
      quotaTraySource: 'DSH neutrals + plum',
      quotaTrayDesc: 'DSH default surfaces; only its blue accent becomes the Quota Tray plum.',
      defaultTitle: 'DSH default',
      defaultSource: 'Original palette',
      defaultDesc: "DSH's own light and dark colors.",
    }

    const ZH = {
      nav: '主题',
      title: '主题',
      intro: '选择一套界面主题。切换立即生效，并保存到本机；浅色/深色仍由设置 → 通用设置 → 外观决定。',
      currentDefault: '当前：DSH 默认',
      currentTheme: '当前：',
      appearanceHint: '浅色/深色：设置 → 通用设置 → 外观',
      note: '主题只改颜色与代码块背景；布局、字体、圆角与图标形状保持 DSH 默认。',
      saveFailed: '保存失败，已保留上次保存的主题。',
      readOnly: '当前配置为只读，无法保存主题。',
      lightShort: '浅',
      darkShort: '深',
      claude: 'Claude Code',
      claudeSource: '暖纸 + 陶土',
      claudeDesc: '暖纸底、墨色文字与陶土强调色。',
      kimi: 'Kimi app',
      kimiSource: '暖白 + 蓝色',
      kimiDesc: '暖白纸面、黑色层级与蓝色强调。',
      github: 'GitHub',
      githubSource: 'Light + Dark Dimmed',
      githubDesc: 'GitHub Light 与 Dark Dimmed 的 Primer 配色。',
      quotaTray: 'Quota Tray',
      quotaTraySource: 'DSH 中性色 + 梅紫',
      quotaTrayDesc: '中性色、层级与代码块沿用 DSH 默认，只把蓝色强调换成 Quota Tray 的梅紫。',
      defaultTitle: 'DSH 默认',
      defaultSource: '原始配色',
      defaultDesc: 'DSH 自带的浅色与深色配色。',
    }

    const PAGE_CSS = `
.dsh-theme-pack-page { max-width: 760px; padding: 4px 0 28px; }
.dsh-theme-pack-title { margin: 0 0 4px; font-family: var(--dsw-font-family); font-size: 16px; line-height: 1.5; font-weight: 600; color: var(--dsw-alias-label-primary); }
.dsh-theme-pack-intro { margin: 0 0 10px; max-width: 60em; font-size: 12px; line-height: 1.7; color: var(--dsw-alias-label-secondary); }
.dsh-theme-pack-current { margin: 0 0 4px; font-size: 12px; line-height: 1.6; color: var(--dsw-alias-label-primary); }
.dsh-theme-pack-hint { margin: 0 0 14px; font-size: 11px; line-height: 1.6; color: var(--dsw-alias-label-secondary); }
.dsh-theme-pack-list { display: flex; flex-direction: column; gap: 8px; }
.dsh-theme-pack-card { position: relative; display: grid; grid-template-columns: 144px minmax(0, 1fr) 18px; align-items: center; gap: 14px; padding: 12px 14px; border: 1px solid var(--dsw-alias-settings-card-stroke); border-radius: var(--dsw-radius-xl); background: var(--dsw-alias-settings-card-fill); cursor: pointer; transition: background-color .15s ease, border-color .15s ease; }
.dsh-theme-pack-card[data-selected='true'] { border-color: var(--dsw-alias-border-selected); }
.dsh-theme-pack-card[data-disabled='true'] { opacity: .6; cursor: default; }
.dsh-theme-pack-card:has(.dsh-theme-pack-input:focus-visible) { outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 2px; }
@media (hover: hover) {
  .dsh-theme-pack-card:not([data-disabled='true']):hover { background: var(--dsw-alias-interactive-bg-hover); }
}
.dsh-theme-pack-card:not([data-disabled='true']):active { background: var(--dsw-alias-interactive-bg-active); }
.dsh-theme-pack-input { position: absolute; width: 1px; height: 1px; opacity: 0; pointer-events: none; }
.dsh-theme-pack-preview { display: flex; flex-direction: column; gap: 4px; }
.dsh-theme-pack-preview-row { display: flex; align-items: center; gap: 3px; }
.dsh-theme-pack-mode { width: 13px; flex: 0 0 13px; font-size: 10px; line-height: 1; font-weight: 500; color: var(--dsw-alias-label-secondary); text-align: center; }
.dsh-theme-pack-swatch { width: 16px; height: 13px; border-radius: 3px; box-shadow: inset 0 0 0 1px var(--dsw-alias-border-l1); }
.dsh-theme-pack-copy { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.dsh-theme-pack-name { font-size: 14px; font-weight: 500; line-height: 1.4; color: var(--dsw-alias-label-primary); }
.dsh-theme-pack-source { font-size: 10px; line-height: 1.4; letter-spacing: .02em; color: var(--dsw-alias-label-secondary); }
.dsh-theme-pack-desc { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; font-size: 12px; line-height: 1.5; color: var(--dsw-alias-label-secondary); }
.dsh-theme-pack-check { width: 18px; height: 18px; border-radius: 50%; border: 1.5px solid var(--dsw-alias-label-secondary); display: flex; align-items: center; justify-content: center; color: var(--dsw-alias-label-on-color); }
.dsh-theme-pack-card[data-selected='true'] .dsh-theme-pack-check { background: var(--dsw-alias-brand-primary); border-color: var(--dsw-alias-brand-primary); }
.dsh-theme-pack-card[data-default='true'][data-selected='true'] .dsh-theme-pack-check { background: transparent; border-color: var(--dsw-alias-label-primary); color: var(--dsw-alias-label-primary); }
.dsh-theme-pack-note { margin: 14px 0 0; font-size: 11px; line-height: 1.6; color: var(--dsw-alias-label-secondary); }
.dsh-theme-pack-readonly { margin: 12px 0 0; font-size: 12px; line-height: 1.5; color: var(--dsw-alias-state-warn-primary); }
.dsh-theme-pack-error { margin: 10px 0 0; font-size: 12px; line-height: 1.5; color: var(--dsw-alias-state-error-primary); }
@media (max-width: 600px) {
  .dsh-theme-pack-card { grid-template-columns: 128px minmax(0, 1fr) 18px; gap: 10px; }
  .dsh-theme-pack-swatch { width: 14px; height: 12px; }
  .dsh-theme-pack-mode { width: 12px; flex-basis: 12px; }
}
@media (prefers-reduced-motion: reduce) {
  .dsh-theme-pack-card { transition: none; }
}
`

    function readTheme(form) {
      const snapshot = form.getSnapshot()
      const value = snapshot && snapshot.value
      const id = value && typeof value === 'object' ? value.theme : undefined
      return UI_THEME_IDS.includes(id) ? id : DEFAULT_THEME
    }

    function themeLabel(id, t) {
      const theme = THEMES.find((item) => item.id === id)
      return theme ? t(theme.titleKey) : id
    }

    function ThemeIcon({ size }) {
      const px = typeof size === 'number' ? size : 16
      return h(
        'svg',
        { width: px, height: px, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true' },
        h('rect', { x: 2, y: 2, width: 5, height: 5, rx: 1.2, fill: 'currentColor', opacity: 0.9 }),
        h('rect', { x: 9, y: 2, width: 5, height: 5, rx: 1.2, fill: 'currentColor', opacity: 0.55 }),
        h('rect', { x: 2, y: 9, width: 5, height: 5, rx: 1.2, fill: 'currentColor', opacity: 0.55 }),
        h('rect', { x: 9, y: 9, width: 5, height: 5, rx: 1.2, fill: 'currentColor', opacity: 0.3 }),
      )
    }

    function ThemeCard({ theme, selected, disabled, t, onSelect }) {
      const row = (mode, colors) => h(
        'span',
        { className: 'dsh-theme-pack-preview-row' },
        h('span', { className: 'dsh-theme-pack-mode', 'aria-hidden': 'true' }, t(mode === 'light' ? 'lightShort' : 'darkShort')),
        colors.map((color, index) => h('span', {
          key: mode + '-' + index,
          className: 'dsh-theme-pack-swatch',
          style: { background: color },
          'aria-hidden': 'true',
        })),
      )
      const describedBy = 'dsh-theme-pack-desc-' + theme.id
      return h(
        'label',
        {
          className: 'dsh-theme-pack-card',
          'data-selected': selected ? 'true' : 'false',
          'data-disabled': disabled ? 'true' : 'false',
          'data-default': theme.id === DEFAULT_THEME ? 'true' : 'false',
          title: t(theme.descKey),
        },
        h('input', {
          className: 'dsh-theme-pack-input',
          type: 'radio',
          name: 'dsh-theme-pack',
          value: theme.id,
          checked: selected,
          disabled,
          'aria-label': t(theme.titleKey),
          'aria-describedby': describedBy,
          onChange: () => onSelect(theme.id),
        }),
        h(
          'span',
          { className: 'dsh-theme-pack-preview', 'aria-hidden': 'true' },
          row('light', theme.preview.light),
          row('dark', theme.preview.dark),
        ),
        h(
          'span',
          { className: 'dsh-theme-pack-copy' },
          h('span', { className: 'dsh-theme-pack-name' }, t(theme.titleKey)),
          h('span', { className: 'dsh-theme-pack-source' }, t(theme.sourceKey)),
          h('span', { className: 'dsh-theme-pack-desc', id: describedBy }, t(theme.descKey)),
        ),
        h(
          'span',
          { className: 'dsh-theme-pack-check', 'aria-hidden': 'true' },
          selected
            ? h(
              'svg',
              { width: 10, height: 10, viewBox: '0 0 10 10', fill: 'none' },
              h('path', {
                d: 'M2 5.2 4.1 7.2 8 2.9',
                stroke: 'currentColor',
                strokeWidth: 1.6,
                strokeLinecap: 'round',
                strokeLinejoin: 'round',
              }),
            )
            : null,
        ),
      )
    }

    function createApply(ctx) {
      const form = ctx.configForms.get(NS)
      let layerDispose
      let currentTheme = null
      let disposed = false

      const setThemeLayer = (id) => {
        if (disposed || id === currentTheme) return
        currentTheme = id
        if (layerDispose) {
          layerDispose()
          layerDispose = undefined
        }
        if (id !== DEFAULT_THEME && TOKENS[id]) {
          layerDispose = ctx.theme.overrideTokens(SOURCE, TOKENS[id])
        }
      }

      let writeSeq = 0
      const chooseTheme = async (id) => {
        if (disposed) return
        if (id !== DEFAULT_THEME && !THEME_IDS.includes(id)) return
        const seq = ++writeSeq
        setThemeLayer(id)
        try {
          const accepted = await form.set('theme', id)
          if (seq !== writeSeq || disposed) return
          if (!accepted) {
            setThemeLayer(readTheme(form))
            throw new Error('theme selection was not accepted')
          }
        } catch (error) {
          if (seq !== writeSeq || disposed) return
          setThemeLayer(readTheme(form))
          throw error
        }
      }

      setThemeLayer(readTheme(form))
      ctx.effect(() => form.subscribe(() => { setThemeLayer(readTheme(form)) }), 'theme-pack: persisted theme')
      ctx.effect(() => () => {
        disposed = true
        if (layerDispose) {
          layerDispose()
          layerDispose = undefined
        }
      }, 'theme-pack: palette layer')

      return { form, chooseTheme }
    }

    function ThemePage({ t: providedT, form, chooseTheme }) {
      const t = typeof providedT === 'function' ? providedT : (key) => key
      const [selected, setSelected] = useState(() => readTheme(form))
      const [writable, setWritable] = useState(true)
      const [error, setError] = useState('')

      useEffect(() => {
        const sync = () => {
          const snapshot = form.getSnapshot()
          setSelected(readTheme(form))
          setWritable(snapshot.status === 'ready' ? snapshot.writable !== false : true)
        }
        sync()
        return form.subscribe(sync)
      }, [form])

      const disabled = !writable
      const onSelect = (id) => {
        if (disabled) return
        setError('')
        setSelected(id)
        void chooseTheme(id).catch(() => {
          setSelected(readTheme(form))
          setError(t('saveFailed'))
        })
      }

      const current = selected === DEFAULT_THEME
        ? t('currentDefault')
        : t('currentTheme') + themeLabel(selected, t)

      return h(
        'div',
        { className: 'dsh-theme-pack-page' },
        h('style', null, PAGE_CSS),
        h('h2', { className: 'dsh-theme-pack-title', id: 'dsh-theme-pack-title' }, t('title')),
        h('p', { className: 'dsh-theme-pack-intro' }, t('intro')),
        h('p', { className: 'dsh-theme-pack-current', 'aria-live': 'polite' }, current),
        h('p', { className: 'dsh-theme-pack-hint' }, t('appearanceHint')),
        h(
          'div',
          { className: 'dsh-theme-pack-list', role: 'radiogroup', 'aria-labelledby': 'dsh-theme-pack-title' },
          THEMES.map((theme) => h(ThemeCard, {
            key: theme.id,
            theme,
            selected: selected === theme.id,
            disabled,
            t,
            onSelect,
          })),
        ),
        h('p', { className: 'dsh-theme-pack-note' }, t('note')),
        disabled ? h('p', { className: 'dsh-theme-pack-readonly', role: 'status' }, t('readOnly')) : null,
        error ? h('p', { className: 'dsh-theme-pack-error', role: 'alert' }, error) : null,
      )
    }

    return {
      inject: ['theme', 'configForms', 'slots', 'locale'],
      apply(ctx) {
        const t = ctx.locale.bind(NS)
        ctx.effect(() => ctx.locale.register(NS, {
          zh: ZH,
          en: EN,
          ja: EN,
          es: EN,
          fr: EN,
          de: EN,
          ru: EN,
          pt: EN,
        }), 'theme-pack: dictionaries')

        const { form, chooseTheme } = createApply(ctx)

        ctx.effect(
          () => ctx.configForms.whileServed([NS], () => {
            const disposeSection = ctx.slots.inject('settings.section', () => ctx.slots.register({
              name: 'settings.section',
              id: 'themes',
              order: 5,
              label: () => t('nav'),
              locale: NS,
              inject: () => ({ form, chooseTheme }),
            }, ThemePage))
            const disposeIcon = ctx.slots.inject('settings.section.icon', () => ctx.slots.register({
              name: 'settings.section.icon',
              id: 'themes',
            }, ThemeIcon))
            return () => {
              disposeSection()
              disposeIcon()
            }
          }),
          'theme-pack: settings page',
        )
      },
    }
  },
})
