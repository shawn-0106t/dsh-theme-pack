import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

import {
  SOURCE,
  createClientHarness,
  findAll,
  loadClientModule,
  textOf,
} from './helpers/client-harness.js'

const FULL_THEMES = ['claude-code', 'kimi-app', 'github']
const THEME_ORDER = ['claude-code', 'kimi-app', 'github', 'quota-tray', 'default']
const FULL_TOKEN_FIXTURE = JSON.parse(readFileSync(
  new URL('./fixtures/full-palette-tokens.json', import.meta.url),
  'utf8',
))
const QUOTA_TRAY_TOKENS = {
  '--dsw-alias-link': { light: '#6c5293', dark: '#b5abc4' },
  '--dsw-alias-state-business-primary': { light: '#6c5293', dark: '#b5abc4' },
  '--dsw-alias-state-business-tertiary': { light: 'rgba(140, 116, 177, 0.14)', dark: '#3a3348' },
  '--dsw-alias-label-primary-bluish': { light: '#6c5293', dark: '#b5abc4' },
  '--dsw-alias-brand-primary-new-colorprimary-new-color': { light: '#6c5293', dark: '#b5abc4' },
  '--dsw-alias-button-info-fill': { light: '#6c5293', dark: '#b5abc4' },
  '--dsw-alias-button-info-hover': { light: '#7d61a6', dark: '#8c74b1' },
  '--dsw-alias-bg-document-selection': { light: 'rgba(140, 116, 177, 0.4)', dark: 'rgba(140, 116, 177, 0.4)' },
  '--dsw-alias-trajectory-accent': { light: '#7d61a6', dark: '#8c74b1' },
  '--dsw-alias-chart-messages': { light: '#7d61a6', dark: '#8c74b1' },
  '--dsw-alias-label-deep-diving': { light: '#5f4a86', dark: '#b5abc4' },
  '--dsw-alias-label-deep-diving-shimmer': { light: '#7d61a6', dark: '#d4cde2' },
  '--dsw-alias-toast-action': { light: '#c3b8d4', dark: '#c3b8d4' },
  '--dsw-specific-sidebar-nav-item-active-accent': { light: '#eae6f1', dark: '#353638' },
}

function inactiveLayers(harness) {
  return harness.layers.filter((layer) => !layer.disposed)
}

function radioInputs(tree) {
  return findAll(tree, (node) => node.type === 'input')
}

function nextTurn() {
  return new Promise((resolve) => setImmediate(resolve))
}

test('browser module registers through the DSH loader with the expected contract', () => {
  const loaded = loadClientModule()
  assert.equal(loaded.registration.id, SOURCE)
  assert.deepEqual(loaded.requests, ['react'])
  assert.deepEqual(Array.from(loaded.plugin.inject), ['theme', 'configForms', 'slots', 'locale'])
  assert.equal(typeof loaded.plugin.apply, 'function')
})

test('DSH default, invalid, and missing persisted values do not create an override layer', (t) => {
  for (const options of [
    { theme: 'default' },
    { theme: 'not-a-theme' },
    { theme: undefined },
    { value: {} },
    { value: undefined },
  ]) {
    const harness = createClientHarness(options)
    t.after(() => harness.dispose())
    assert.equal(harness.layers.length, 0)
    assert.equal(harness.activeLayer(), null)
  }
})

test('apply registers locale dictionaries and the settings page plus icon', (t) => {
  const harness = createClientHarness({ theme: 'kimi-app' })
  t.after(() => harness.dispose())

  assert.deepEqual(harness.slotLookups, ['settings.section', 'settings.section.icon'])
  assert.equal(harness.pageEntry.options.id, 'themes')
  assert.equal(harness.pageEntry.options.order, 5)
  assert.equal(harness.pageEntry.options.locale, 'theme-pack')
  assert.equal(harness.pageEntry.options.label(), '主题')
  assert.equal(harness.iconEntry.options.id, 'themes')
  assert.deepEqual(Object.keys(harness.pageEntry.options.inject()).sort(), ['chooseTheme', 'form'])

  const dictionaries = harness.dictionaries.get('theme-pack')
  assert.ok(dictionaries)
  assert.equal(dictionaries.en.nav, 'Themes')
  assert.equal(dictionaries.zh.nav, '主题')
  assert.deepEqual(harness.configureCalls[0], ['get', 'theme-pack'])
  assert.ok(harness.configureCalls.some(([kind, namespaces]) =>
    kind === 'whileServed' && namespaces.length === 1 && namespaces[0] === 'theme-pack'))
})

test('English and Chinese dictionaries are complete, and registered aliases match English', (t) => {
  const harness = createClientHarness({ theme: 'kimi-app' })
  t.after(() => harness.dispose())
  const dictionaries = harness.dictionaries.get('theme-pack')
  const englishKeys = Object.keys(dictionaries.en).sort()
  const english = JSON.parse(JSON.stringify(dictionaries.en))

  assert.ok(dictionaries.en)
  assert.ok(dictionaries.zh)
  assert.deepEqual(Object.keys(dictionaries.zh).sort(), englishKeys)
  for (const language of Object.keys(dictionaries)) {
    const table = dictionaries[language]
    for (const key of englishKeys) {
      assert.equal(typeof table[key], 'string')
      assert.ok(table[key].length > 0)
    }
    if (language !== 'zh') {
      assert.deepEqual(JSON.parse(JSON.stringify(table)), english, `${language} should fall back to English`)
    }
  }
})

test('full palettes contain 103 paired color tokens and share the same key set', (t) => {
  const tokensByTheme = {}
  for (const theme of FULL_THEMES) {
    const harness = createClientHarness({ theme })
    t.after(() => harness.dispose())
    assert.equal(harness.layers.length, 1)
    assert.equal(harness.layers[0].source, SOURCE)
    tokensByTheme[theme] = harness.layers[0].tokens
  }

  const referenceKeys = Object.keys(tokensByTheme['kimi-app']).sort()
  assert.equal(referenceKeys.length, 103)
  assert.equal(new Set(referenceKeys).size, referenceKeys.length)
  assert.ok(referenceKeys.every((name) => name.startsWith('--dsw-')))
  assert.ok(referenceKeys.every((name) => !name.startsWith('--dsw-static-')))

  for (const theme of FULL_THEMES) {
    const tokens = tokensByTheme[theme]
    assert.deepEqual(Object.keys(tokens).sort(), referenceKeys, `${theme} token set`)
    for (const [name, pair] of Object.entries(tokens)) {
      assert.deepEqual(Object.keys(pair).sort(), ['dark', 'light'], `${theme} ${name} modes`)
      assert.equal(typeof pair.light, 'string')
      assert.equal(typeof pair.dark, 'string')
      assert.ok(pair.light.length > 0, `${theme} ${name} light value`)
      assert.ok(pair.dark.length > 0, `${theme} ${name} dark value`)
    }
  }
  assert.deepEqual(tokensByTheme, FULL_TOKEN_FIXTURE)

  assert.deepEqual(tokensByTheme['claude-code']['--dsw-alias-bg-base'], {
    light: '#faf9f5',
    dark: '#141413',
  })
  assert.deepEqual(tokensByTheme['claude-code']['--dsw-alias-link'], {
    light: '#a84b2a',
    dark: '#e08a6a',
  })
  assert.deepEqual(tokensByTheme['claude-code']['--dsw-alias-button-primary-fill'], {
    light: '#141413',
    dark: '#faf9f5',
  })

  assert.deepEqual(tokensByTheme['kimi-app']['--dsw-alias-bg-base'], {
    light: '#fbfaf9',
    dark: '#121212',
  })
  assert.deepEqual(tokensByTheme['kimi-app']['--dsw-alias-link'], {
    light: '#0b6bcb',
    dark: '#6cb6ff',
  })
  assert.deepEqual(tokensByTheme['kimi-app']['--dsw-alias-brand-primary'], {
    light: '#171717',
    dark: '#e6e6e6',
  })

  assert.deepEqual(tokensByTheme.github['--dsw-alias-bg-base'], {
    light: '#ffffff',
    dark: '#22272e',
  })
  assert.deepEqual(tokensByTheme.github['--dsw-alias-link'], {
    light: '#0969da',
    dark: '#539bf5',
  })
  assert.deepEqual(tokensByTheme.github['--dsw-alias-button-primary-fill'], {
    light: '#1a7f37',
    dark: '#2d6a3a',
  })
})

test('Quota Tray overrides exactly its 14 accent tokens', (t) => {
  const harness = createClientHarness({ theme: 'quota-tray' })
  t.after(() => harness.dispose())
  assert.equal(harness.layers.length, 1)
  assert.equal(harness.layers[0].source, SOURCE)
  assert.deepEqual(harness.layers[0].tokens, QUOTA_TRAY_TOKENS)
  assert.equal(Object.keys(harness.layers[0].tokens).length, 14)
  assert.ok(!('--dsw-alias-bg-base' in harness.layers[0].tokens))
  assert.ok(!('--dsw-alias-button-primary-fill' in harness.layers[0].tokens))
  assert.ok(!('--dsw-specific-sidebar-fill' in harness.layers[0].tokens))
})

test('choosing a theme applies it immediately and persists the theme id', async (t) => {
  const harness = createClientHarness({ theme: 'kimi-app' })
  t.after(() => harness.dispose())
  const original = harness.activeLayer()

  await harness.chooseTheme('github')

  assert.deepEqual(harness.setCalls, [{ key: 'theme', value: 'github' }])
  assert.equal(harness.snapshot().value.theme, 'github')
  assert.equal(original.disposed, true)
  assert.equal(harness.layers.length, 2)
  assert.deepEqual(inactiveLayers(harness), [harness.layers[1]])
  assert.equal(harness.activeLayer().source, SOURCE)
  assert.deepEqual(harness.activeLayer().tokens['--dsw-alias-bg-base'], {
    light: '#ffffff',
    dark: '#22272e',
  })
})

test('choosing DSH default disposes the layer and creates no replacement', async (t) => {
  const harness = createClientHarness({ theme: 'github' })
  t.after(() => harness.dispose())
  const original = harness.activeLayer()

  await harness.chooseTheme('default')

  assert.equal(original.disposed, true)
  assert.equal(harness.layers.length, 1)
  assert.equal(harness.activeLayer(), null)
  assert.deepEqual(harness.setCalls, [{ key: 'theme', value: 'default' }])
  assert.equal(harness.snapshot().value.theme, 'default')
})

test('unknown selection ids are ignored before touching persisted state', async (t) => {
  const harness = createClientHarness({ theme: 'kimi-app' })
  t.after(() => harness.dispose())
  const original = harness.activeLayer()

  await harness.chooseTheme('solarized')
  await harness.chooseTheme(undefined)

  assert.equal(harness.activeLayer(), original)
  assert.equal(original.disposed, false)
  assert.equal(harness.layers.length, 1)
  assert.deepEqual(harness.setCalls, [])
})

test('a refused write rolls back to the persisted palette and reports failure', async (t) => {
  const harness = createClientHarness({
    theme: 'kimi-app',
    setImpl: async () => false,
  })
  t.after(() => harness.dispose())

  await assert.rejects(
    harness.chooseTheme('claude-code'),
    /theme selection was not accepted/,
  )

  assert.deepEqual(harness.setCalls, [{ key: 'theme', value: 'claude-code' }])
  assert.equal(harness.snapshot().value.theme, 'kimi-app')
  assert.equal(inactiveLayers(harness).length, 1)
  assert.equal(harness.activeLayer(), inactiveLayers(harness)[0])
  assert.deepEqual(harness.activeLayer().tokens['--dsw-alias-bg-base'], {
    light: '#fbfaf9',
    dark: '#121212',
  })
  assert.equal(harness.layers.every((layer, index, all) =>
    index === all.length - 1 || layer.disposed), true)
})

test('a rejected write rolls back to the persisted palette and preserves the error', async (t) => {
  const failure = new Error('settings unavailable')
  const harness = createClientHarness({
    theme: 'github',
    setImpl: async () => {
      throw failure
    },
  })
  t.after(() => harness.dispose())

  await assert.rejects(harness.chooseTheme('quota-tray'), (error) => error === failure)

  assert.equal(harness.snapshot().value.theme, 'github')
  assert.equal(inactiveLayers(harness).length, 1)
  assert.deepEqual(harness.activeLayer().tokens['--dsw-alias-bg-base'], {
    light: '#ffffff',
    dark: '#22272e',
  })
  assert.equal(harness.layers[1].disposed, true)
  assert.ok(!('--dsw-alias-bg-base' in harness.layers[1].tokens))
})

test('a stale write failure cannot roll back a newer selection', async (t) => {
  const pending = []
  const harness = createClientHarness({
    theme: 'kimi-app',
    setImpl: () => new Promise((resolve, reject) => {
      pending.push({ resolve, reject })
    }),
  })
  t.after(() => harness.dispose())

  const first = harness.chooseTheme('github')
  const firstLayer = harness.activeLayer()
  assert.deepEqual(firstLayer.tokens['--dsw-alias-bg-base'], { light: '#ffffff', dark: '#22272e' })

  const second = harness.chooseTheme('claude-code')
  const secondLayer = harness.activeLayer()
  assert.equal(firstLayer.disposed, true)
  assert.deepEqual(secondLayer.tokens['--dsw-alias-bg-base'], { light: '#faf9f5', dark: '#141413' })
  assert.equal(pending.length, 2)

  pending[0].reject(new Error('older write failed'))
  await first
  assert.equal(harness.activeLayer(), secondLayer)
  assert.equal(secondLayer.disposed, false)
  assert.deepEqual(inactiveLayers(harness), [secondLayer])
  assert.equal(harness.setCalls.length, 2)

  pending[1].resolve(true)
  await second
  assert.equal(harness.activeLayer(), secondLayer)
  assert.equal(inactiveLayers(harness).length, 1)
})

test('persisted form updates replace and dispose the applied palette', (t) => {
  const harness = createClientHarness({ theme: 'kimi-app' })
  t.after(() => harness.dispose())
  const original = harness.activeLayer()

  harness.setSnapshotTheme('github')
  assert.equal(original.disposed, true)
  assert.equal(inactiveLayers(harness).length, 1)
  assert.deepEqual(harness.activeLayer().tokens['--dsw-alias-bg-base'], {
    light: '#ffffff',
    dark: '#22272e',
  })
  assert.deepEqual(harness.setCalls, [])

  const github = harness.activeLayer()
  harness.setSnapshotTheme('default')
  assert.equal(github.disposed, true)
  assert.equal(harness.activeLayer(), null)
  assert.equal(harness.layers.length, 2)

  harness.setSnapshotTheme('not-a-theme')
  assert.equal(harness.activeLayer(), null)
  assert.equal(harness.layers.length, 2)
})

test('a mounted page follows external persisted updates and unsubscribes on unmount', (t) => {
  const harness = createClientHarness({ theme: 'kimi-app' })
  t.after(() => harness.dispose())
  const view = harness.renderThemePage()
  assert.equal(harness.subscriberCount(), 2)

  harness.setSnapshotTheme('github')
  assert.deepEqual(radioInputs(view.tree).map((input) => input.props.checked), [
    false,
    false,
    true,
    false,
    false,
  ])
  assert.equal(
    textOf(findAll(view.tree, (node) => node.props.className === 'dsh-theme-pack-current')[0]),
    '当前：GitHub',
  )
  assert.equal(harness.activeLayer().tokens['--dsw-alias-bg-base'].light, '#ffffff')

  harness.setSnapshotTheme('default')
  assert.deepEqual(radioInputs(view.tree).map((input) => input.props.checked), [
    false,
    false,
    false,
    false,
    true,
  ])
  assert.equal(
    textOf(findAll(view.tree, (node) => node.props.className === 'dsh-theme-pack-current')[0]),
    '当前：DSH 默认',
  )
  assert.equal(harness.activeLayer(), null)

  harness.setSnapshotTheme('claude-code')
  const renderedBeforeUnmount = view.tree
  view.unmount()
  assert.equal(harness.subscriberCount(), 1)

  harness.setSnapshotTheme('quota-tray')
  assert.equal(view.tree, renderedBeforeUnmount)
  assert.equal(harness.activeLayer().tokens['--dsw-alias-link'].light, '#6c5293')
  assert.equal(harness.subscriberCount(), 1)
})

test('disposing the plugin releases the layer, subscription, locale, and both slots', async (t) => {
  const harness = createClientHarness({ theme: 'kimi-app' })
  t.after(() => harness.dispose())
  const layer = harness.activeLayer()

  assert.equal(harness.subscriberCount(), 1)
  assert.equal(harness.dictionaries.size, 1)
  assert.ok(harness.slotEntries.every((entry) => !entry.disposed))

  harness.dispose()

  assert.equal(layer.disposed, true)
  assert.equal(harness.activeLayer(), null)
  assert.equal(harness.subscriberCount(), 0)
  assert.equal(harness.dictionaries.size, 0)
  assert.ok(harness.slotEntries.every((entry) => entry.disposed))

  await harness.chooseTheme('github')
  assert.deepEqual(harness.setCalls, [])
  assert.equal(harness.layers.length, 1)
})

test('theme settings page renders five radio cards with the persisted selection', (t) => {
  const harness = createClientHarness({ theme: 'kimi-app' })
  t.after(() => harness.dispose())
  const view = harness.renderThemePage()
  const tree = view.tree

  assert.equal(tree.type, 'div')
  assert.equal(tree.props.className, 'dsh-theme-pack-page')
  assert.equal(textOf(findAll(tree, (node) => node.type === 'h2')[0]), '主题')
  assert.equal(
    textOf(findAll(tree, (node) => node.props.className === 'dsh-theme-pack-current')[0]),
    '当前：Kimi app',
  )
  assert.equal(findAll(tree, (node) => node.props.role === 'radiogroup').length, 1)

  const inputs = radioInputs(tree)
  assert.deepEqual(inputs.map((input) => input.props.value), THEME_ORDER)
  assert.deepEqual(inputs.map((input) => input.props.checked), [false, true, false, false, false])
  assert.deepEqual(inputs.map((input) => input.props['aria-label']), [
    'Claude Code',
    'Kimi app',
    'GitHub',
    'Quota Tray',
    'DSH 默认',
  ])
  assert.ok(inputs.every((input) => input.props.type === 'radio'))
  assert.ok(inputs.every((input) => input.props.name === 'dsh-theme-pack'))
  assert.ok(inputs.every((input) => input.props.disabled === false))

  const cards = findAll(tree, (node) =>
    node.type === 'label' && node.props.className === 'dsh-theme-pack-card')
  assert.equal(cards.length, 5)
  assert.deepEqual(cards.map((card) => card.props['data-selected']), [
    'false',
    'true',
    'false',
    'false',
    'false',
  ])
  assert.deepEqual(cards.map((card) => card.props['data-default']), [
    'false',
    'false',
    'false',
    'false',
    'true',
  ])
})

test('theme settings page falls back visibly to DSH default for invalid saved state', (t) => {
  const harness = createClientHarness({ theme: 'not-a-theme' })
  t.after(() => harness.dispose())
  const view = harness.renderThemePage()
  const tree = view.tree

  const inputs = radioInputs(tree)
  assert.deepEqual(inputs.map((input) => input.props.checked), [false, false, false, false, true])
  assert.equal(
    textOf(findAll(tree, (node) => node.props.className === 'dsh-theme-pack-current')[0]),
    '当前：DSH 默认',
  )
})

test('English and fallback-language pages render the English labels', (t) => {
  for (const locale of ['en', 'ja', 'es', 'fr', 'de', 'ru', 'pt']) {
    const harness = createClientHarness({ theme: 'github', locale })
    t.after(() => harness.dispose())
    const view = harness.renderThemePage()
    const tree = view.tree

    assert.equal(textOf(findAll(tree, (node) => node.type === 'h2')[0]), 'Themes')
    assert.equal(
      textOf(findAll(tree, (node) => node.props.className === 'dsh-theme-pack-current')[0]),
      'Current: GitHub',
    )
    const inputs = radioInputs(tree)
    assert.deepEqual(inputs.map((input) => input.props.checked), [false, false, true, false, false])
    assert.deepEqual(inputs.map((input) => input.props['aria-label']), [
      'Claude Code',
      'Kimi app',
      'GitHub',
      'Quota Tray',
      'DSH default',
    ])
  }
})

test('selecting a card in the rendered page applies and persists the theme', async (t) => {
  const harness = createClientHarness({ theme: 'kimi-app' })
  t.after(() => harness.dispose())
  const view = harness.renderThemePage()
  const original = harness.activeLayer()

  radioInputs(view.tree).find((input) => input.props.value === 'github').props.onChange()
  assert.deepEqual(radioInputs(view.tree).map((input) => input.props.checked), [
    false,
    false,
    true,
    false,
    false,
  ])

  await nextTurn()

  assert.equal(original.disposed, true)
  assert.equal(inactiveLayers(harness).length, 1)
  assert.equal(harness.activeLayer().source, SOURCE)
  assert.equal(harness.snapshot().value.theme, 'github')
  assert.deepEqual(harness.setCalls, [{ key: 'theme', value: 'github' }])
  assert.deepEqual(radioInputs(view.tree).map((input) => input.props.checked), [
    false,
    false,
    true,
    false,
    false,
  ])
  assert.equal(
    textOf(findAll(view.tree, (node) => node.props.className === 'dsh-theme-pack-current')[0]),
    '当前：GitHub',
  )
  assert.equal(findAll(view.tree, (node) => node.props.role === 'alert').length, 0)
})

test('the rendered page restores the saved selection and shows an error when saving fails', async (t) => {
  const harness = createClientHarness({
    theme: 'kimi-app',
    locale: 'en',
    setImpl: async () => false,
  })
  t.after(() => harness.dispose())
  const view = harness.renderThemePage()
  const original = harness.activeLayer()

  radioInputs(view.tree).find((input) => input.props.value === 'github').props.onChange()
  assert.deepEqual(radioInputs(view.tree).map((input) => input.props.checked), [
    false,
    false,
    true,
    false,
    false,
  ])
  assert.equal(harness.activeLayer().tokens['--dsw-alias-bg-base'].light, '#ffffff')

  await nextTurn()

  assert.equal(original.disposed, true)
  assert.equal(inactiveLayers(harness).length, 1)
  assert.deepEqual(harness.activeLayer().tokens['--dsw-alias-bg-base'], {
    light: '#fbfaf9',
    dark: '#121212',
  })
  assert.deepEqual(radioInputs(view.tree).map((input) => input.props.checked), [
    false,
    true,
    false,
    false,
    false,
  ])
  assert.equal(
    textOf(findAll(view.tree, (node) => node.props.className === 'dsh-theme-pack-current')[0]),
    'Current: Kimi app',
  )
  const alerts = findAll(view.tree, (node) => node.props.role === 'alert')
  assert.equal(alerts.length, 1)
  assert.equal(textOf(alerts[0]), 'Could not save the theme. Kept the last saved theme.')
})

test('a read-only form disables the cards and blocks card selection', async (t) => {
  const harness = createClientHarness({ theme: 'kimi-app', writable: false, status: 'ready' })
  t.after(() => harness.dispose())
  const view = harness.renderThemePage()

  assert.ok(radioInputs(view.tree).every((input) => input.props.disabled === true))
  const notices = findAll(view.tree, (node) => node.props.role === 'status')
  assert.equal(notices.length, 1)
  assert.equal(textOf(notices[0]), '当前配置为只读，无法保存主题。')

  radioInputs(view.tree).find((input) => input.props.value === 'github').props.onChange()
  await nextTurn()

  assert.deepEqual(harness.setCalls, [])
  assert.equal(harness.layers.length, 1)
  assert.equal(harness.activeLayer().disposed, false)
  assert.equal(harness.snapshot().value.theme, 'kimi-app')
  assert.deepEqual(radioInputs(view.tree).map((input) => input.props.checked), [
    false,
    true,
    false,
    false,
    false,
  ])
})
