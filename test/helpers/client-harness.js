import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const CLIENT = join(ROOT, 'client.js')

export const SOURCE = '@local/dsh-theme-pack'

function sameDeps(previous, next) {
  return Array.isArray(previous) && Array.isArray(next)
    && previous.length === next.length
    && previous.every((value, index) => Object.is(value, next[index]))
}

/**
 * Load the browser half through a fake ModuleLoader and mount its page
 * component with a small React-compatible renderer. State updates and effects
 * rerender synchronously so interaction tests can inspect the resulting tree.
 */
export function loadClientModule() {
  let runtime = null

  const React = {
    createElement(type, props, ...children) {
      return { type, props: props ?? {}, children: children.flat(Infinity) }
    },
    useState(initial) {
      if (runtime === null) throw new Error('useState called outside a render')
      const owner = runtime
      const index = runtime.index++
      const previous = runtime.hooks[index]
      const hook = previous?.kind === 'state'
        ? previous
        : { kind: 'state', value: typeof initial === 'function' ? initial() : initial }
      hook.set ??= (next) => {
        const value = typeof next === 'function' ? next(hook.value) : next
        if (Object.is(hook.value, value)) return
        hook.value = value
        owner.schedule()
      }
      runtime.nextHooks[index] = hook
      return [hook.value, hook.set]
    },
    useEffect(callback, deps) {
      if (runtime === null) throw new Error('useEffect called outside a render')
      const index = runtime.index++
      const previous = runtime.hooks[index]
      if (previous?.kind === 'effect' && sameDeps(previous.deps, deps)) {
        runtime.nextHooks[index] = previous
        return
      }
      const hook = { kind: 'effect', deps, cleanup: previous?.cleanup, callback }
      runtime.nextHooks[index] = hook
      runtime.pendingEffects.push(hook)
    },
  }

  const sandbox = {
    window: {
      __ModuleLoader__: {
        load(value) {
          registration = value
        },
      },
    },
  }
  let registration
  vm.runInNewContext(readFileSync(CLIENT, 'utf8'), sandbox, { filename: 'client.js' })
  if (registration === undefined) {
    throw new Error('client.js did not register with window.__ModuleLoader__')
  }

  const requests = []
  const plugin = registration.factory((request) => {
    requests.push(request)
    if (request === 'react') return React
    throw new Error(`Unexpected client require: ${request}`)
  })

  function expand(node) {
    if (node === null || node === undefined || typeof node === 'boolean') return []
    if (Array.isArray(node)) return node.flatMap(expand)
    if (typeof node !== 'object') return [node]
    if (typeof node.type === 'function') return expand(node.type(node.props))
    return [{
      type: node.type,
      props: node.props ?? {},
      children: (node.children ?? []).flatMap(expand),
    }]
  }

  function mount(component, props = {}) {
    const state = {
      hooks: [],
      nextHooks: [],
      pendingEffects: [],
      index: 0,
      rendering: false,
      flushing: false,
      dirty: false,
      unmounted: false,
      tree: null,
    }

    function render() {
      if (state.unmounted) return
      runtime = state
      state.rendering = true
      state.index = 0
      state.nextHooks = []
      state.pendingEffects = []
      state.tree = expand(React.createElement(component, props))[0]
      state.rendering = false
      state.hooks = state.nextHooks

      state.flushing = true
      for (const hook of state.pendingEffects) {
        if (typeof hook.cleanup === 'function') hook.cleanup()
        const cleanup = hook.callback()
        hook.cleanup = typeof cleanup === 'function' ? cleanup : undefined
      }
      state.flushing = false

      if (state.dirty) {
        state.dirty = false
        render()
      }
    }

    state.schedule = () => {
      if (state.unmounted) return
      if (state.rendering || state.flushing) {
        state.dirty = true
        return
      }
      render()
    }

    render()

    return {
      get tree() {
        return state.tree
      },
      unmount() {
        if (state.unmounted) return
        state.unmounted = true
        for (const hook of [...state.hooks].reverse()) {
          if (hook.kind === 'effect' && typeof hook.cleanup === 'function') {
            hook.cleanup()
            hook.cleanup = undefined
          }
        }
      },
    }
  }

  return { registration, plugin, React, requests, mount }
}

/**
 * Instantiate the Client plugin against small fakes of the DSH services it
 * consumes. The fakes record calls instead of rendering a real DSH page.
 */
export function createClientHarness(options = {}) {
  const { plugin, mount } = loadClientModule()
  const {
    status = 'ready',
    writable = true,
    setImpl,
    locale: initialLocale = 'zh',
  } = options
  const initialValue = Object.hasOwn(options, 'value')
    ? options.value
    : { theme: Object.hasOwn(options, 'theme') ? options.theme : 'default' }

  const subscribers = new Set()
  const setCalls = []
  const layers = []
  const effects = []
  const slotEntries = []
  const slotLookups = []
  const dictionaries = new Map()
  const configureCalls = []
  let activeLayer = null
  let activeLocale = initialLocale
  let view = null

  let snapshot = {
    status,
    writable,
    value: initialValue,
  }

  function notify() {
    for (const subscriber of [...subscribers]) subscriber()
  }

  function setSnapshotTheme(nextTheme) {
    snapshot = { ...snapshot, value: { ...(snapshot.value ?? {}), theme: nextTheme } }
    notify()
  }

  const form = {
    getSnapshot() {
      return snapshot
    },
    subscribe(callback) {
      subscribers.add(callback)
      return () => subscribers.delete(callback)
    },
    async set(key, value) {
      setCalls.push({ key, value })
      if (setImpl !== undefined) return await setImpl({ key, value })
      if (snapshot.writable === false) return false
      snapshot = {
        ...snapshot,
        value: { ...(snapshot.value ?? {}), [key]: value },
      }
      notify()
      return true
    },
  }

  const themeService = {
    overrideTokens(source, tokens) {
      const copiedTokens = JSON.parse(JSON.stringify(tokens))
      const layer = {
        source,
        tokens: copiedTokens,
        disposed: false,
        dispose() {
          if (layer.disposed) return
          layer.disposed = true
          if (activeLayer === layer) activeLayer = null
        },
      }
      layers.push(layer)
      activeLayer = layer
      return layer.dispose
    },
  }

  function translate(namespace, key, language) {
    const values = dictionaries.get(namespace)
    const table = values?.[language] ?? values?.en ?? values?.zh
    return table?.[key] ?? values?.en?.[key] ?? key
  }

  const configForms = {
    get(namespace) {
      configureCalls.push(['get', namespace])
      return form
    },
    whileServed(namespaces, callback) {
      configureCalls.push(['whileServed', namespaces])
      return callback()
    },
  }

  const localeService = {
    register(namespace, values) {
      dictionaries.set(namespace, values)
      return () => {
        if (dictionaries.get(namespace) === values) dictionaries.delete(namespace)
      }
    },
    bind(namespace) {
      return (key) => translate(namespace, key, activeLocale)
    },
  }

  const slots = {
    inject(name, callback) {
      slotLookups.push(name)
      return callback()
    },
    register(options, component) {
      const entry = { options, component, disposed: false }
      slotEntries.push(entry)
      return () => {
        entry.disposed = true
      }
    },
  }

  const ctx = {
    theme: themeService,
    configForms,
    locale: localeService,
    slots,
    effect(callback, label) {
      const cleanup = callback()
      const record = {
        label,
        disposed: false,
        dispose() {
          if (record.disposed) return
          record.disposed = true
          if (typeof cleanup === 'function') cleanup()
        },
      }
      effects.push(record)
      return record.dispose
    },
  }

  plugin.apply(ctx)

  const pageEntry = slotEntries.find((entry) => entry.options.name === 'settings.section')
  const iconEntry = slotEntries.find((entry) => entry.options.name === 'settings.section.icon')
  if (pageEntry === undefined || iconEntry === undefined) {
    throw new Error('Theme settings slots were not registered')
  }

  return {
    snapshot: () => snapshot,
    layers,
    activeLayer: () => activeLayer,
    setCalls,
    subscriberCount: () => subscribers.size,
    dictionaries,
    slotEntries,
    pageEntry,
    iconEntry,
    configureCalls,
    slotLookups,
    setSnapshotTheme,
    chooseTheme: (id) => pageEntry.options.inject().chooseTheme(id),
    renderThemePage({ locale: renderLocale = activeLocale, ...overrides } = {}) {
      if (view !== null) {
        view.unmount()
        view = null
      }
      view = mount(pageEntry.component, {
        t: (key) => translate('theme-pack', key, renderLocale),
        ...pageEntry.options.inject(),
        ...overrides,
      })
      return view
    },
    dispose() {
      if (view !== null) {
        view.unmount()
        view = null
      }
      for (const record of [...effects].reverse()) record.dispose()
    },
  }
}

export function findAll(node, predicate, found = []) {
  if (node === null || node === undefined) return found
  if (Array.isArray(node)) {
    for (const child of node) findAll(child, predicate, found)
    return found
  }
  if (typeof node !== 'object') return found
  if (predicate(node)) found.push(node)
  for (const child of node.children ?? []) findAll(child, predicate, found)
  return found
}

export function textOf(node) {
  if (node === null || node === undefined) return ''
  if (Array.isArray(node)) return node.map(textOf).join('')
  if (typeof node !== 'object') return String(node)
  return (node.children ?? []).map(textOf).join('')
}
