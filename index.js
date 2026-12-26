/**
 * Host half of the theme pack: a volatile Config field persists the selected
 * theme through the Host settings document; the Web client reads and writes it
 * through ctx.configForms and applies the palette with ctx.theme.overrideTokens.
 */
import z from '@deepseek-ai/schemastery'

export const Config = z.object({
  theme: z.union(['default', 'claude-code', 'kimi-app', 'github', 'quota-tray']).default('default').volatile(),
})

/**
 * Mark this plugin as owning its own settings surface, so a generic
 * schema-driven page (none ships today) would not duplicate the theme page.
 * @param ctx Host plugin context.
 */
export function apply(ctx) {
  ctx.inject(['settings'], (child) => {
    child.effect(
      () => child.settings.configure({ auto: false }, ctx.fiber),
      'theme-pack: own settings page',
    )
  })
}
