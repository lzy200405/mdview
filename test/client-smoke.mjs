/**
 * Headless smoke test for the browser half: stubs the module loader, React and
 * the Cordis services, then runs the real `apply` and checks the registration
 * wiring (definition priority, slot key, locale keys).
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const clientPath = path.join(here, '..', 'client.js')

const React = {
  Fragment: 'Fragment',
  createElement(type, props, ...children) {
    const merged = { ...(props || {}) }
    if (children.length > 0) merged.children = children.length === 1 ? children[0] : children
    return { type, props: merged }
  },
  useRef: value => ({ current: value }),
  useState(initial) {
    return [typeof initial === 'function' ? initial() : initial, () => {}]
  },
  useEffect: () => undefined,
  useMemo: factory => factory(),
  useCallback: fn => fn,
  Component: class Component {
    constructor(props) {
      this.props = props
      this.state = {}
    }

    setState() {}
  },
}

globalThis.window = { addEventListener() {}, removeEventListener() {} }
globalThis.document = {
  head: { appendChild() {} },
  createElement: () => ({ setAttribute() {}, textContent: '' }),
  querySelector: () => null,
}

let plugin = null

globalThis.window.__ModuleLoader__ = {
  load({ id, factory }) {
    assert.equal(id, '@local/md-pro')
    plugin = factory(request => {
      if (request === 'react') return React
      throw new Error(`unexpected require ${request}`)
    })
  },
}

await import(pathToFileURL(clientPath).href)
assert.ok(plugin, 'the client module registered its plugin')

test('apply registers the extension-priority markdown definition and body', () => {
  const record = { definitions: [], slots: [], dictionaries: null }
  const t = key => key
  const ctx = {
    effect(effect) {
      return effect()
    },
    locale: {
      bind: () => t,
      register: (namespace, dicts) => {
        record.dictionaries = dicts
        return () => {}
      },
    },
    documentPreviews: {
      register: definition => {
        record.definitions.push(definition)
        return () => {}
      },
    },
    slots: {
      inject(name, callback) {
        record.slots.push({ name, entry: callback() })
        return () => {}
      },
      register: (options, component) => ({ options, component }),
    },
  }

  plugin.apply(ctx)

  assert.equal(record.definitions.length, 1)
  const definition = record.definitions[0]
  assert.equal(definition.priority, 'extension')
  assert.deepEqual([...definition.extensions], ['md', 'markdown'])
  assert.equal(definition.loading, 'text-pages')

  assert.equal(record.slots.length, 1)
  const slot = record.slots[0]
  assert.equal(slot.name, 'sidebar.right.tab.document')
  assert.equal(slot.entry.options.key, definition.id)
  assert.equal(typeof slot.entry.component, 'function')

  assert.ok(record.dictionaries, 'dictionaries registered')
  assert.deepEqual(Object.keys(record.dictionaries.zh).sort(), Object.keys(record.dictionaries.en).sort())
})

test('the outline tree nests headings and knows each parent', () => {
  const { buildTree, parentMap } = plugin.__test__
  const tree = buildTree([
    { id: 'a', text: 'A', level: 1 },
    { id: 'b', text: 'B', level: 2 },
    { id: 'c', text: 'C', level: 3 },
    { id: 'd', text: 'D', level: 2 },
    { id: 'e', text: 'E', level: 1 },
  ])
  assert.equal(tree.length, 2)
  assert.deepEqual(tree.map(node => node.id), ['a', 'e'])
  assert.deepEqual(tree[0].children.map(node => node.id), ['b', 'd'])
  assert.deepEqual(tree[0].children[0].children.map(node => node.id), ['c'])

  const parents = parentMap(tree)
  assert.equal(parents.get('c'), 'b')
  assert.equal(parents.get('b'), 'a')
  assert.equal(parents.get('e'), undefined)
})

test('math extraction keeps TeX out of the Markdown parser and respects code fences', () => {
  const { extractMath } = plugin.__test__
  const { source, store } = extractMath([
    'inline $a+b$ and display:',
    '',
    '$$',
    'c^2',
    '$$',
    '',
    '```js',
    'const s = "$not math$"',
    '```',
  ].join('\n'))
  assert.equal(store.length, 2)
  assert.equal(store[0].tex, 'a+b')
  assert.equal(store[1].tex, '\nc^2\n')
  const fenceAt = source.indexOf('```js')
  assert.ok(fenceAt > 0)
  assert.ok(source.slice(fenceAt).includes('$not math$'), 'fenced code is untouched')
})
