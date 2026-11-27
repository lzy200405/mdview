/**
 * DSH client half of the md-pro reader.
 *
 * Registers an external-priority document preview for `.md`/`.markdown`:
 * marked for Markdown, KaTeX 0.16.9 for math, highlight.js for code, a floating
 * side outline, per-document themes and an anchor-aware reading layout.
 *
 * The body owns its whole HTML string; the surrounding document preview only
 * supplies the text content and the shared scrollport.
 */
window.__ModuleLoader__.load({
  id: '@local/md-pro',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useMemo, useState, useEffect, useRef, useCallback } = React

    const NS = 'mdPro'
    const VIEW_ID = '@local/md-pro/markdown'
    const ANCHOR = 'mdp-h-'
    const THEME_KEY = 'mdp:theme'

    const marked = globalThis.marked
    const katex = globalThis.katex
    const hljs = globalThis.hljs

    const zh = {
      'viewer.label': 'Markdown 阅读器',
      'bar.toc': '目录',
      'bar.theme': '主题',
      'bar.top': '回到顶部',
      'toc.title': '目录',
      'toc.close': '关闭目录',
      'toc.empty': '本文档没有标题',
      'theme.label': '阅读主题',
      'theme.auto': '跟随系统',
      'theme.light': '明亮',
      'theme.paper': '纸张',
      'theme.green': '护眼',
      'theme.blue': '淡蓝',
      'theme.dark': '夜间',
      'theme.contrast': '高对比',
      'code.copy': '复制',
      'code.copied': '已复制',
      'body.loading': '加载中…',
      'body.streaming': '正在载入',
    }

    const en = {
      'viewer.label': 'Markdown reader',
      'bar.toc': 'Outline',
      'bar.theme': 'Theme',
      'bar.top': 'Back to top',
      'toc.title': 'Outline',
      'toc.close': 'Close outline',
      'toc.empty': 'No headings in this document',
      'theme.label': 'Reading theme',
      'theme.auto': 'System',
      'theme.light': 'Light',
      'theme.paper': 'Paper',
      'theme.green': 'Green',
      'theme.blue': 'Blue',
      'theme.dark': 'Dark',
      'theme.contrast': 'Contrast',
      'code.copy': 'Copy',
      'code.copied': 'Copied',
      'body.loading': 'Loading…',
      'body.streaming': 'Loading',
    }

    /** Reading themes; `auto` follows the system and is the default. */
    const THEMES = ['auto', 'light', 'paper', 'green', 'blue', 'dark', 'contrast']

    const STYLES = `
.mdp-root {
  --mdp-bg: #ffffff;
  --mdp-fg: #1f2329;
  --mdp-muted: rgba(31, 35, 41, .58);
  --mdp-line: rgba(31, 35, 41, .14);
  --mdp-soft: rgba(31, 35, 41, .055);
  --mdp-accent: #2f6feb;
  --mdp-quote: rgba(47, 111, 235, .5);
  --mdp-shadow: 0 18px 40px rgba(15, 23, 42, .18);
  position: relative;
  display: block;
  min-height: 100%;
  background: var(--mdp-bg);
  color: var(--mdp-fg);
  transition: background .18s ease, color .18s ease;
}
.mdp-root[data-mdp-theme="paper"] {
  --mdp-bg: #fbf6e8; --mdp-fg: #3a3327; --mdp-muted: rgba(58, 51, 39, .58);
  --mdp-line: rgba(58, 51, 39, .18); --mdp-soft: rgba(58, 51, 39, .06);
  --mdp-accent: #9a5b1f; --mdp-quote: rgba(154, 91, 31, .5);
  --mdp-shadow: 0 18px 40px rgba(94, 76, 46, .22);
}
.mdp-root[data-mdp-theme="green"] {
  --mdp-bg: #e9f4ea; --mdp-fg: #24352a; --mdp-muted: rgba(36, 53, 42, .58);
  --mdp-line: rgba(36, 53, 42, .16); --mdp-soft: rgba(36, 53, 42, .06);
  --mdp-accent: #2f7d4f; --mdp-quote: rgba(47, 125, 79, .5);
  --mdp-shadow: 0 18px 40px rgba(30, 70, 45, .2);
}
.mdp-root[data-mdp-theme="blue"] {
  --mdp-bg: #eef4fb; --mdp-fg: #1f2d3d; --mdp-muted: rgba(31, 45, 61, .58);
  --mdp-line: rgba(31, 45, 61, .16); --mdp-soft: rgba(31, 45, 61, .06);
  --mdp-accent: #2563eb; --mdp-quote: rgba(37, 99, 235, .5);
  --mdp-shadow: 0 18px 40px rgba(30, 58, 95, .2);
}
.mdp-root[data-mdp-theme="dark"] {
  --mdp-bg: #17191d; --mdp-fg: #e7e9ee; --mdp-muted: rgba(231, 233, 238, .56);
  --mdp-line: rgba(255, 255, 255, .14); --mdp-soft: rgba(255, 255, 255, .07);
  --mdp-accent: #7aa2ff; --mdp-quote: rgba(122, 162, 255, .55);
  --mdp-shadow: 0 18px 40px rgba(0, 0, 0, .5);
}
.mdp-root[data-mdp-theme="contrast"] {
  --mdp-bg: #ffffff; --mdp-fg: #000000; --mdp-muted: rgba(0, 0, 0, .7);
  --mdp-line: rgba(0, 0, 0, .55); --mdp-soft: rgba(0, 0, 0, .07);
  --mdp-accent: #0033cc; --mdp-quote: rgba(0, 51, 204, .75);
  --mdp-shadow: 0 18px 40px rgba(0, 0, 0, .25);
}
@media (prefers-color-scheme: dark) {
  .mdp-root[data-mdp-theme="auto"] {
    --mdp-bg: #17191d; --mdp-fg: #e7e9ee; --mdp-muted: rgba(231, 233, 238, .56);
    --mdp-line: rgba(255, 255, 255, .14); --mdp-soft: rgba(255, 255, 255, .07);
    --mdp-accent: #7aa2ff; --mdp-quote: rgba(122, 162, 255, .55);
    --mdp-shadow: 0 18px 40px rgba(0, 0, 0, .5);
  }
}

.mdp-bar {
  position: sticky; top: 0; z-index: 20;
  display: flex; gap: 8px; align-items: center;
  padding: 10px clamp(16px, 5%, 32px);
  background: color-mix(in srgb, var(--mdp-bg) 86%, transparent);
  border-bottom: 1px solid color-mix(in srgb, var(--mdp-line) 60%, transparent);
  backdrop-filter: blur(8px);
}
.mdp-btn {
  display: inline-flex; align-items: center; gap: 6px;
  height: 28px; padding: 0 11px;
  font: inherit; font-size: 12px; line-height: 1;
  color: inherit; cursor: pointer;
  border: 1px solid var(--mdp-line); border-radius: 14px;
  background: color-mix(in srgb, var(--mdp-bg) 70%, transparent);
}
.mdp-btn:hover { background: var(--mdp-soft); }
.mdp-btn[aria-expanded="true"] { border-color: var(--mdp-accent); color: var(--mdp-accent); }
.mdp-badge { font-size: 11px; opacity: .6; }
.mdp-streaming { font-size: 12px; opacity: .55; margin-left: auto; }

.mdp-anchor { position: relative; }
.mdp-pop {
  position: absolute; top: 34px; left: 0; z-index: 60;
  min-width: 168px; padding: 6px;
  border: 1px solid var(--mdp-line); border-radius: 12px;
  background: var(--mdp-bg); color: var(--mdp-fg);
  box-shadow: var(--mdp-shadow);
  animation: mdp-rise .14s ease-out;
}
.mdp-pop-title { font-size: 11px; opacity: .55; padding: 4px 8px 6px; }
.mdp-swatch {
  display: flex; align-items: center; gap: 9px; width: 100%;
  padding: 6px 8px; border: 0; border-radius: 8px;
  background: none; color: inherit; font: inherit; font-size: 13px;
  text-align: left; cursor: pointer;
}
.mdp-swatch:hover { background: var(--mdp-soft); }
.mdp-swatch[aria-checked="true"] { background: var(--mdp-soft); font-weight: 600; }
.mdp-dot { width: 16px; height: 16px; border-radius: 50%; border: 1px solid rgba(0, 0, 0, .18); flex: none; }

.mdp-layer { position: sticky; top: 0; height: 0; z-index: 50; }
.mdp-scrim { position: fixed; inset: 0; background: rgba(15, 23, 42, .16); }
.mdp-drawer {
  position: absolute; top: 52px; right: 10px;
  width: min(278px, 84vw); max-height: min(72vh, 640px);
  display: flex; flex-direction: column;
  padding: 10px; border: 1px solid var(--mdp-line); border-radius: 14px;
  background: var(--mdp-bg); color: var(--mdp-fg);
  box-shadow: var(--mdp-shadow);
  animation: mdp-rise .16s ease-out;
}
.mdp-drawer-head {
  display: flex; align-items: center; justify-content: space-between;
  padding: 2px 4px 8px; font-size: 12px; color: var(--mdp-muted);
}
.mdp-drawer-head button {
  border: 0; background: none; color: inherit; font: inherit; cursor: pointer;
  width: 22px; height: 22px; border-radius: 6px;
}
.mdp-drawer-head button:hover { background: var(--mdp-soft); }
.mdp-toc { overflow: auto; padding: 2px 0 4px; }
.mdp-toc-empty { font-size: 12px; opacity: .6; padding: 6px 8px; }
.mdp-toc-item {
  display: block; width: 100%; text-align: left;
  border: 0; border-radius: 7px; background: none; color: inherit;
  font: inherit; font-size: 13px; line-height: 1.5; padding: 5px 8px;
  cursor: pointer; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.mdp-toc-item:hover { background: var(--mdp-soft); color: var(--mdp-accent); }
.mdp-toc-h1 { font-weight: 650; }
.mdp-toc-h2 { padding-left: 20px; }
.mdp-toc-h3 { padding-left: 38px; font-size: 12px; opacity: .88; }

.mdp-body {
  max-width: 780px; margin: 0 auto;
  padding: 26px clamp(18px, 6%, 46px) 96px;
  font-size: 15.5px; line-height: 1.85; letter-spacing: .01em;
}
.mdp-body > :first-child { margin-top: 0; }
.mdp-body h1, .mdp-body h2, .mdp-body h3, .mdp-body h4 {
  line-height: 1.35; margin: 1.9em 0 .7em; scroll-margin-top: 64px;
}
.mdp-body h1 { font-size: 1.6em; padding-bottom: .35em; border-bottom: 2px solid var(--mdp-line); }
.mdp-body h2 { font-size: 1.32em; padding-bottom: .3em; border-bottom: 1px solid var(--mdp-line); }
.mdp-body h3 { font-size: 1.14em; }
.mdp-body h4 { font-size: 1em; }
.mdp-body p { margin: .85em 0; }
.mdp-body ul, .mdp-body ol { margin: .75em 0; padding-left: 1.6em; }
.mdp-body li { margin: .28em 0; }
.mdp-body li::marker { color: var(--mdp-accent); }
.mdp-body blockquote {
  margin: 1em 0; padding: .35em 0 .35em 14px;
  border-left: 3px solid var(--mdp-quote);
  color: var(--mdp-muted);
  background: color-mix(in srgb, var(--mdp-quote) 7%, transparent);
  border-radius: 0 8px 8px 0;
}
.mdp-body blockquote p { margin: .3em 0; }
.mdp-body code {
  font-family: ui-monospace, SFMono-Regular, "Cascadia Code", Consolas, monospace;
  font-size: .88em; padding: .12em .34em; border-radius: 5px;
  background: var(--mdp-soft); border: 1px solid color-mix(in srgb, var(--mdp-line) 55%, transparent);
}
.mdp-body pre {
  position: relative; margin: 1.05em 0; padding: 14px 16px;
  overflow: auto; border-radius: 10px;
  border: 1px solid var(--mdp-line);
  background: color-mix(in srgb, var(--mdp-soft) 70%, var(--mdp-bg));
}
.mdp-body pre code {
  padding: 0; background: none; border: 0;
  font-size: .86em; line-height: 1.65;
}
.mdp-copy {
  position: absolute; top: 8px; right: 8px; opacity: 0; transition: opacity .15s;
  height: 24px; padding: 0 9px; font-size: 11px; cursor: pointer; color: inherit;
  border: 1px solid var(--mdp-line); border-radius: 12px;
  background: color-mix(in srgb, var(--mdp-bg) 78%, transparent);
}
.mdp-body pre:hover .mdp-copy, .mdp-copy:focus-visible { opacity: 1; }
.mdp-body table {
  border-collapse: collapse; margin: 1.1em 0; font-size: .93em;
  display: block; overflow: auto;
}
.mdp-body th, .mdp-body td {
  border: 1px solid var(--mdp-line); padding: 7px 12px;
}
.mdp-body th { background: var(--mdp-soft); font-weight: 650; }
.mdp-body tr:nth-child(2n) td { background: color-mix(in srgb, var(--mdp-soft) 45%, transparent); }
.mdp-body img { max-width: 100%; border-radius: 8px; }
.mdp-body hr { border: 0; border-top: 1px solid var(--mdp-line); margin: 1.8em 0; }
.mdp-body a { color: var(--mdp-accent); text-decoration: none; }
.mdp-body a:hover { text-decoration: underline; }
.mdp-body .katex-display { overflow-x: auto; overflow-y: hidden; padding: 4px 0; }
.mdp-streaming-note { font-size: 12px; opacity: .55; }
.mdp-fallback { font-size: 13px; opacity: .8; padding: 16px; white-space: pre-wrap; }

@keyframes mdp-rise { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: none; } }
`

    // ------------------------------------------------------------- math scan

    /** Pull TeX out of the source so Markdown never mangles it; keep placeholders. */
    function extractMath(source) {
      const store = []
      let out = ''
      let index = 0
      let fence = null
      let atLineStart = true
      const text = String(source || '')

      while (index < text.length) {
        if (atLineStart) {
          const rest = text.slice(index)
          const open = /^( {0,3})(`{3,}|~{3,})/.exec(rest)
          if (fence) {
            if (open && open[2][0] === fence[0] && open[2].length >= fence.length) fence = null
          } else if (open) {
            fence = open[2]
          }
          atLineStart = false
        }

        const char = text[index]
        if (char === '\n') {
          out += char
          index += 1
          atLineStart = true
          continue
        }

        if (!fence) {
          let match = null
          if (char === '\\') {
            const next = text[index + 1]
            if (next === '$') {
              out += '\\$'
              index += 2
              continue
            }
            if (next === '[') {
              const end = text.indexOf('\\]', index + 2)
              if (end > index) match = { from: index + 2, to: end, display: true, after: 2 }
            } else if (next === '(') {
              const end = text.indexOf('\\)', index + 2)
              if (end > index) match = { from: index + 2, to: end, display: false, after: 2 }
            }
          } else if (text.startsWith('$$', index)) {
            const end = text.indexOf('$$', index + 2)
            if (end > index) match = { from: index + 2, to: end, display: true, after: 2 }
          } else if (char === '$') {
            const newline = text.indexOf('\n', index)
            const limit = newline === -1 ? text.length : newline
            const end = text.indexOf('$', index + 1)
            if (end > index + 1 && end < limit) match = { from: index + 1, to: end, display: false, after: 1 }
          }
          if (match) {
            store.push({ tex: text.slice(match.from, match.to), display: match.display })
            out += `@@MDP${store.length - 1}@@`
            index = match.to + match.after
            continue
          }
          if (char === '`') {
            const newline = text.indexOf('\n', index)
            const limit = newline === -1 ? text.length : newline
            const end = text.indexOf('`', index + 1)
            if (end > -1 && end < limit) {
              out += text.slice(index, end + 1)
              index = end + 1
              continue
            }
          }
        }

        out += char
        index += 1
      }

      return { source: out, store }
    }

    // -------------------------------------------------------- html pipeline

    /** Letters and digits only, so generated ids stay stable and valid. */
    function slugOf(text, used) {
      let base = ''
      for (const character of String(text || '').normalize('NFKC')) {
        if (/[\p{L}\p{N}]/u.test(character)) base += character.toLowerCase()
        else if (character === ' ' || character === '-' || character === '_') base += '-'
      }
      base = base.replace(/-+/g, '-').replace(/^-|-$/g, '')
      if (base === '') base = 'section'
      let id = base
      let suffix = 2
      while (used.has(id)) {
        id = `${base}-${suffix}`
        suffix += 1
      }
      used.add(id)
      return id
    }

    /**
     * Markdown -> HTML with ids on headings, highlighted code, copy buttons and
     * a heading list for the outline.
     * @param {string} source - raw document text.
     * @param {(key: string) => string} t - locale reader.
     * @returns {{html: string, toc: Array<{id: string, text: string, level: number}>}}
     */
    function renderDocument(source, t) {
      const { source: plain, store } = extractMath(source)
      const parser = marked || globalThis.marked
      let html = parser ? parser.parse(plain, { gfm: true, breaks: false }) : ''

      if (store.length > 0) {
        html = String(html).replace(/@@MDP(\d+)@@/g, (match, digits) => {
          const item = store[Number(digits)]
          if (!item) return ''
          if (!katex) return `<code>${escapeHtml(item.tex)}</code>`
          try {
            return katex.renderToString(item.tex, {
              displayMode: item.display,
              throwOnError: false,
              strict: 'ignore',
            })
          } catch (error) {
            return `<code>${escapeHtml(item.tex)}</code>`
          }
        })
      }

      const toc = []
      if (typeof DOMParser === 'undefined') return { html, toc }

      const parsed = new DOMParser().parseFromString(`<div id="mdp-root">${html}</div>`, 'text/html')
      const root = parsed.getElementById('mdp-root')
      if (!root) return { html, toc }

      const used = new Set()
      for (const heading of root.querySelectorAll('h1, h2, h3, h4, h5, h6')) {
        const id = slugOf(heading.textContent, used)
        heading.setAttribute('id', ANCHOR + id)
        const level = Number(heading.tagName.slice(1))
        if (level <= 3) toc.push({ id: ANCHOR + id, text: String(heading.textContent || '').trim(), level })
      }

      for (const code of root.querySelectorAll('pre > code')) {
        const language = /language-([\w+#-]+)/.exec(code.className || '')
        if (hljs && code.textContent) {
          try {
            if (language && hljs.getLanguage(language[1])) {
              code.innerHTML = hljs.highlight(code.textContent, { language: language[1] }).value
            } else {
              code.innerHTML = hljs.highlightAuto(code.textContent).value
            }
            code.classList.add('hljs')
          } catch (error) {
            // Keep the plain text when highlighting fails.
          }
        }
        const pre = code.parentElement
        if (pre && !pre.querySelector('.mdp-copy')) {
          const button = parsed.createElement('button')
          button.type = 'button'
          button.className = 'mdp-copy'
          button.setAttribute('data-copy', '1')
          button.textContent = t('code.copy')
          pre.appendChild(button)
        }
      }

      return { html: root.innerHTML, toc }
    }

    function escapeHtml(value) {
      return String(value).replace(/[&<>"]/g, (character) => (
        { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[character]
      ))
    }

    // ------------------------------------------------------------ components

    /** Render errors must not take the preview down: fall back to plain text. */
    class Boundary extends React.Component {
      constructor(props) {
        super(props)
        this.state = { failed: false }
      }

      static getDerivedStateFromError() {
        return { failed: true }
      }

      componentDidCatch(error) {
        console.warn('[md-pro] render failed', error)
      }

      render() {
        if (this.state.failed) return h('pre', { className: 'mdp-fallback' }, this.props.fallback || '')
        return this.props.children
      }
    }

    /** Floating outline drawer on the side of the reading column. */
    function OutlineDrawer({ items, t, onPick, onClose }) {
      return h('div', { className: 'mdp-layer' },
        h('div', { className: 'mdp-scrim', onClick: onClose }),
        h('aside', { className: 'mdp-drawer', role: 'dialog', 'aria-label': t('toc.title') },
          h('div', { className: 'mdp-drawer-head' },
            h('span', null, t('toc.title')),
            h('button', { type: 'button', title: t('toc.close'), 'aria-label': t('toc.close'), onClick: onClose }, '×'),
          ),
          items.length === 0
            ? h('div', { className: 'mdp-toc-empty' }, t('toc.empty'))
            : h('nav', { className: 'mdp-toc' }, items.map(item => h('button', {
              key: item.id,
              type: 'button',
              className: `mdp-toc-item mdp-toc-h${item.level}`,
              title: item.text,
              onClick: () => onPick(item.id),
            }, item.text))),
        ),
      )
    }

    /** Theme swatches, opened from the toolbar and persisted per browser. */
    function ThemeMenu({ theme, t, onPick }) {
      const dots = {
        auto: 'linear-gradient(135deg,#ffffff 50%,#17191d 50%)',
        light: '#ffffff',
        paper: '#fbf6e8',
        green: '#e9f4ea',
        blue: '#eef4fb',
        dark: '#17191d',
        contrast: 'linear-gradient(135deg,#ffffff 50%,#000000 50%)',
      }
      return h('div', { className: 'mdp-pop', role: 'menu', 'aria-label': t('theme.label') },
        h('div', { className: 'mdp-pop-title' }, t('theme.label')),
        THEMES.map(name => h('button', {
          key: name,
          type: 'button',
          role: 'menuitemradio',
          'aria-checked': theme === name ? 'true' : 'false',
          className: 'mdp-swatch',
          onClick: () => onPick(name),
        },
        h('span', { className: 'mdp-dot', style: { background: dots[name] } }),
        t(`theme.${name}`))),
      )
    }

    function Body(props) {
      const { content, scrollportRef } = props
      const text = content && content.kind === 'text' ? content.text : ''
      const streaming = !(content && content.eof)
      const [open, setOpen] = useState(false)
      const [themeOpen, setThemeOpen] = useState(false)
      const [theme, setTheme] = useState(() => {
        try {
          const saved = globalThis.localStorage && globalThis.localStorage.getItem(THEME_KEY)
          return saved && THEMES.includes(saved) ? saved : 'auto'
        } catch (error) {
          return 'auto'
        }
      })
      const bodyRef = useRef(null)
      const t = props.t || (key => key)

      const rendered = useMemo(() => renderDocument(text, t), [text])
      const toc = rendered.toc

      useEffect(() => {
        if (typeof scrollportRef === 'function') scrollportRef(bodyRef.current)
        return () => {
          if (typeof scrollportRef === 'function') scrollportRef(null)
        }
      }, [scrollportRef])

      useEffect(() => {
        if (!open) return undefined
        const onKey = (event) => {
          if (event && event.key === 'Escape') setOpen(false)
        }
        document.addEventListener('keydown', onKey)
        return () => document.removeEventListener('keydown', onKey)
      }, [open])

      const applyTheme = useCallback((name) => {
        setTheme(name)
        setThemeOpen(false)
        try {
          if (globalThis.localStorage) globalThis.localStorage.setItem(THEME_KEY, name)
        } catch (error) {
          // Storage may be unavailable; the theme still applies to this render.
        }
      }, [])

      const pick = useCallback((id) => {
        const root = bodyRef.current
        if (!root) return
        const target = root.querySelector(`#${cssEscape(id)}`)
        if (target && typeof target.scrollIntoView === 'function') {
          target.scrollIntoView({ block: 'start', behavior: 'smooth' })
          setOpen(false)
        }
      }, [])

      const onClick = useCallback((event) => {
        const target = event.target
        if (!target || typeof target.closest !== 'function') return
        const copy = target.closest('.mdp-copy')
        if (copy) {
          const pre = copy.closest('pre')
          const code = pre && pre.querySelector('code')
          const value = code ? code.textContent : ''
          const done = () => {
            copy.textContent = t('code.copied')
            setTimeout(() => { copy.textContent = t('code.copy') }, 1200)
          }
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(value).then(done, done)
          } else {
            done()
          }
          return
        }
        const anchor = target.closest('a[href^="#"]')
        if (!anchor) return
        const href = anchor.getAttribute('href') || ''
        if (href.length < 2) return
        let id = href.slice(1)
        try { id = decodeURIComponent(id) } catch (error) { /* keep raw */ }
        const root = bodyRef.current
        if (!root) return
        const found = root.querySelector(`#${cssEscape(id)}`)
        if (!found) return
        event.preventDefault()
        event.stopPropagation()
        found.scrollIntoView({ block: 'start', behavior: 'smooth' })
      }, [t])

      if (!text) return h('div', { className: 'mdp-fallback' }, t('body.loading'))

      return h('div', { className: 'mdp-root', 'data-mdp-theme': theme },
        h('div', { className: 'mdp-bar' },
          h('button', {
            type: 'button',
            className: 'mdp-btn',
            'aria-expanded': open ? 'true' : 'false',
            onClick: () => setOpen(value => !value),
          }, t('bar.toc'), h('span', { className: 'mdp-badge' }, String(toc.length))),
          h('div', { className: 'mdp-anchor' },
            h('button', {
              type: 'button',
              className: 'mdp-btn',
              'aria-expanded': themeOpen ? 'true' : 'false',
              onClick: () => setThemeOpen(value => !value),
            }, t('bar.theme')),
            themeOpen ? h(ThemeMenu, { theme, t, onPick: applyTheme }) : null,
          ),
          h('button', {
            type: 'button',
            className: 'mdp-btn',
            onClick: () => {
              const root = bodyRef.current
              if (root && typeof root.scrollIntoView === 'function') root.scrollIntoView({ block: 'start', behavior: 'smooth' })
            },
          }, t('bar.top')),
          streaming ? h('span', { className: 'mdp-streaming' }, t('body.streaming')) : null,
        ),
        open ? h(OutlineDrawer, { items: toc, t, onPick: pick, onClose: () => setOpen(false) }) : null,
        h('article', {
          ref: bodyRef,
          className: 'mdp-body',
          onClick,
          dangerouslySetInnerHTML: { __html: rendered.html },
        }),
      )
    }

    function cssEscape(value) {
      if (globalThis.CSS && typeof globalThis.CSS.escape === 'function') return globalThis.CSS.escape(value)
      return String(value).replace(/["\\]/g, '\\$&')
    }

    // ------------------------------------------------------------------ apply

    const tRef = { current: key => key }

    function registerUi(ctx) {
      const t = ctx.locale.bind(NS)
      tRef.current = t

      ctx.effect(() => {
        if (typeof document === 'undefined' || !document.head) return () => {}
        const style = document.createElement('style')
        style.setAttribute('data-md-pro-styles', '')
        style.textContent = `${globalThis.__MDP_VENDOR_CSS__ || ''}\n${STYLES}`
        document.head.appendChild(style)
        return () => {
          if (style.parentNode) style.parentNode.removeChild(style)
        }
      }, 'md-pro: styles')

      ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'md-pro: dictionaries')

      ctx.effect(() => ctx.documentPreviews.register({
        id: VIEW_ID,
        extensions: ['md', 'markdown'],
        priority: 'extension',
        title: () => t('viewer.label'),
        loading: 'text-pages',
        wrap: false,
      }), 'md-pro: definition')

      ctx.effect(() => ctx.slots.inject('sidebar.right.tab.document', () => ctx.slots.register({
        name: 'sidebar.right.tab.document',
        key: VIEW_ID,
        locale: NS,
      }, props => h(Boundary, { fallback: props && props.content && props.content.kind === 'text' ? props.content.text : '' },
        h(Body, { ...props, t: tRef.current })))), 'md-pro: body')
    }

    return {
      inject: ['slots', 'locale', 'documentPreviews'],
      apply(ctx) {
        registerUi(ctx)
      },
    }
  },
})
