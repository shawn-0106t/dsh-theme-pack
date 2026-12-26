import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (path) => readFileSync(join(ROOT, path), 'utf8')
const manifest = JSON.parse(read('package.json'))

test('manifest keeps the local bundle identity and DSH declarations', () => {
  assert.equal(manifest.name, '@local/dsh-theme-pack')
  assert.equal(manifest.version, '0.3.0')
  assert.equal(manifest.private, true)
  assert.equal(manifest.type, 'module')
  assert.equal(manifest.dsh.bundle.patch, './cordis.patch.yml')
  assert.equal(manifest.dsh.client.platform, 'web')
  assert.equal(manifest.dsh.client.immediately, true)
  assert.deepEqual(manifest.dsh.client.inject, [
    '@deepseek-ai/dsh-client-ui-theme',
    '@deepseek-ai/dsh-client-ui-settings',
  ])
  assert.equal(typeof manifest.engines.dsh, 'string')
  assert.ok(manifest.engines.dsh.length > 0)
})

test('repository and package declare the MIT license', () => {
  assert.equal(manifest.license, 'MIT')
  assert.equal(manifest.repository.type, 'git')
  assert.equal(manifest.repository.url, 'git+https://github.com/shawn-0106t/dsh-theme-pack.git')
  assert.equal(manifest.homepage, 'https://github.com/shawn-0106t/dsh-theme-pack#readme')
  assert.equal(manifest.bugs.url, 'https://github.com/shawn-0106t/dsh-theme-pack/issues')

  const license = read('LICENSE')
  assert.match(license, /^MIT License\n\nCopyright \(c\) 2026 shawn-0106t\n/)
  for (const phrase of [
    'Permission is hereby granted, free of charge, to any person obtaining a copy',
    'The above copyright notice and this permission notice shall be included in all',
    'THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND',
  ]) {
    assert.ok(license.includes(phrase), `LICENSE should include: ${phrase}`)
  }
})

test('manifest keeps the minimal dependency set and valid test scripts', () => {
  assert.deepEqual(Object.keys(manifest.dependencies), ['@deepseek-ai/schemastery'])
  assert.match(manifest.dependencies['@deepseek-ai/schemastery'], /^(?:~|\^)?3\.\d+\.\d+$/)
  const testFiles = 'test/host.test.js test/client.test.js test/package.test.js'
  assert.equal(manifest.scripts.test, `node --test ${testFiles}`)
  assert.equal(
    manifest.scripts.check,
    `node --check index.js && node --check client.js && node --test ${testFiles}`,
  )
})

test('all exported entry points resolve to package files', () => {
  const expected = {
    '.': './index.js',
    './client': './client.js',
    './locale/*.json': './locale/*.json',
    './icon': './icon.svg',
  }
  assert.deepEqual(manifest.exports, expected)

  for (const target of Object.values(manifest.exports)) {
    if (target.includes('*')) continue
    const file = resolve(ROOT, target)
    assert.ok(existsSync(file), `${target} should exist`)
    assert.ok(statSync(file).isFile(), `${target} should be a file`)
  }
  for (const language of ['en', 'zh']) {
    assert.ok(existsSync(resolve(ROOT, `locale/${language}.json`)))
  }
})

test('package files list covers every runtime and display resource', () => {
  for (const entry of [
    'index.js',
    'client.js',
    'cordis.patch.yml',
    'locale/*.json',
    'docs',
    'icon.svg',
  ]) {
    assert.ok(manifest.files.includes(entry), `files should include ${entry}`)
  }
  for (const entry of manifest.files) {
    if (entry.endsWith('/*.json')) {
      assert.ok(existsSync(resolve(ROOT, dirname(entry))))
    } else {
      assert.ok(existsSync(resolve(ROOT, entry)), `${entry} should exist`)
    }
  }
  assert.ok(!manifest.files.some((entry) => entry.startsWith('test')))
})

test('bundle patch mounts exactly the theme-pack row', () => {
  const patch = read('cordis.patch.yml')
  assert.match(patch, /^- insert:/m)
  assert.match(patch, /^\s+- id: theme-pack$/m)
  assert.match(patch, /^\s+name: ['"]?@local\/dsh-theme-pack['"]?$/m)
  assert.equal((patch.match(/^\s+- id:/gm) ?? []).length, 1)
})

test('locale metadata points at existing, contained detail documents', () => {
  for (const language of ['en', 'zh']) {
    const locale = JSON.parse(read(`locale/${language}.json`))
    assert.equal(typeof locale.meta.title, 'string')
    assert.ok(locale.meta.title.length > 0)
    assert.equal(typeof locale.meta.description, 'string')
    assert.ok(locale.meta.description.length > 0)
    assert.equal(locale.meta.detail, language === 'en' ? 'docs/DETAIL.en.md' : 'docs/DETAIL.md')

    const detail = resolve(ROOT, locale.meta.detail)
    const relativeDetail = relative(ROOT, detail)
    assert.ok(!relativeDetail.startsWith('..'))
    assert.ok(!relativeDetail.includes(':'))
    assert.ok(statSync(detail).isFile())
    assert.ok(read(locale.meta.detail).trim().length > 0)
  }
})

test('icon is a non-empty SVG below the DSH display limit', () => {
  const iconPath = resolve(ROOT, manifest.exports['./icon'])
  const icon = readFileSync(iconPath, 'utf8')
  assert.ok(statSync(iconPath).size > 0)
  assert.ok(statSync(iconPath).size <= 256 * 1024)
  assert.match(icon.trimStart(), /^<svg\b[^>]*\bxmlns="http:\/\/www\.w3\.org\/2000\/svg"/)
  assert.match(icon, /<title|aria-label=/)
  assert.match(icon.trimEnd(), /<\/svg>$/)
  assert.doesNotMatch(icon, /<script\b/i)
})
