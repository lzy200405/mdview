// Builds the browser artifact: vendor UMD bundles (marked, KaTeX, highlight.js),
// their CSS (KaTeX fonts inlined as data URIs), then this plugin's own module.
// The loader serves exactly one file per package, so everything is concatenated.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '..')
const nm = path.join(root, 'node_modules')

const read = file => fs.readFileSync(file, 'utf8')
const pkg = JSON.parse(read(path.join(root, 'package.json')))

const marked = read(path.join(nm, 'marked/lib/marked.umd.js'))
const katex = read(path.join(nm, 'katex/dist/katex.min.js'))
const hljs = read(path.join(nm, '@highlightjs/cdn-assets/highlight.min.js'))
const githubLight = read(path.join(nm, '@highlightjs/cdn-assets/styles/github.min.css'))
const githubDark = read(path.join(nm, '@highlightjs/cdn-assets/styles/github-dark.min.css'))

// KaTeX CSS: inline every woff2 so math renders without a font server.
let katexCss = read(path.join(nm, 'katex/dist/katex.min.css'))
const fontDir = path.join(nm, 'katex/dist/fonts')
let inlined = 0
katexCss = katexCss.replace(/url\(fonts\/([A-Za-z0-9_.-]+\.woff2)\)/g, (match, name) => {
  const file = path.join(fontDir, name)
  if (!fs.existsSync(file)) return match
  inlined += 1
  return `url(data:font/woff2;base64,${fs.readFileSync(file).toString('base64')})`
})

const css = [
  katexCss,
  githubLight,
  `@media (prefers-color-scheme: dark) { ${githubDark} }`,
].join('\n')

const wrapUmd = (code, label) => `;(function (root) {
  var module = void 0, exports = void 0;
${code}
}).call(typeof window !== 'undefined' ? window : globalThis, typeof window !== 'undefined' ? window : globalThis);
`

const banner = [
  `/*! ${pkg.name} v${pkg.version} — browser half (built from client.src.js) */`,
  '/*! marked v12 | MIT | https://marked.js.org */',
  '/*! KaTeX 0.16.9 | MIT | https://katex.org */',
  '/*! highlight.js 11 | BSD-3-Clause | https://highlightjs.org */',
  '',
].join('\n')

const output = [
  banner,
  wrapUmd(marked, 'marked'),
  wrapUmd(katex, 'katex'),
  // highlight.js is a plain script declaring `var hljs`; export it explicitly
  // so the loader's scope cannot hide it.
  `;(function (root) {
  var module = void 0, exports = void 0;
${hljs}
  root.hljs = hljs;
}).call(typeof window !== 'undefined' ? window : globalThis, typeof window !== 'undefined' ? window : globalThis);
`,
  `window.__MDP_VENDOR_CSS__ = ${JSON.stringify(css)};`,
  '',
  read(path.join(root, 'client.src.js')),
].join('\n')

fs.writeFileSync(path.join(root, 'client.js'), output, 'utf8')
console.log(`built client.js: ${output.length} bytes (katex fonts inlined: ${inlined}, css ${css.length})`)
