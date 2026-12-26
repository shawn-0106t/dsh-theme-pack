import test from 'node:test'
import assert from 'node:assert/strict'

import { Config, apply } from '../index.js'

const THEME_IDS = ['default', 'claude-code', 'kimi-app', 'github', 'quota-tray']

test('Config defaults to the DSH palette', () => {
  assert.equal(Config().theme.get(), 'default')
  assert.equal(Config({}).theme.get(), 'default')
})

test('Config accepts every persisted theme id', () => {
  for (const theme of THEME_IDS) {
    assert.equal(Config({ theme }).theme.get(), theme)
  }
})

test('Config rejects theme ids outside the persisted union', () => {
  for (const theme of ['solarized', 'kimi', 'DEFAULT', '', 1, false, {}, []]) {
    assert.throws(() => Config({ theme }), /expected/)
  }
})

test('apply claims the theme settings surface without replacing configuration', () => {
  const fiber = Symbol('plugin fiber')
  const cleanup = () => {}
  let injectedServices
  let effectLabel
  let effectResult
  let configureArgs

  const child = {
    effect(callback, label) {
      effectLabel = label
      effectResult = callback()
      return effectResult
    },
    settings: {
      configure(...args) {
        configureArgs = args
        return cleanup
      },
    },
  }

  apply({
    fiber,
    inject(services, callback) {
      injectedServices = services
      callback(child)
    },
  })

  assert.deepEqual(injectedServices, ['settings'])
  assert.deepEqual(configureArgs, [{ auto: false }, fiber])
  assert.equal(effectResult, cleanup)
  assert.match(effectLabel, /theme-pack/)
})
