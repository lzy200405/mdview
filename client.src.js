/**
 * DSH client half of the md-pro reader.
 *
 * Registers an external-priority document preview for `.md`/`.markdown`:
 * marked for Markdown, KaTeX 0.16.9 for math, highlight.js for code, a floating
 * side outline (scroll-spy, collapsible, pinnable), reading themes, adjustable
 * type size and font family.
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
    const FONT_KEY = 'mdp:font'
    const SIZE_KEY = 'mdp:size'
    const PIN_KEY = 'mdp:toc-pinned'
    const SIZE_MIN = 13
    const SIZE_MAX = 22
    const SIZE_DEFAULT = 16

    const marked = globalThis.marked
    const katex = globalThis.katex
    const hljs = globalThis.hljs

    const FONTS = {
      system: { stack: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif' },
      serif: { stack: 'Georgia, "Times New Roman", "Songti SC", SimSun, "Noto Serif SC", serif' },
      kai: { stack: '"Kaiti SC", KaiTi, STKaiti, "AR PL UKai CN", "Noto Serif SC", serif' },
      hei: { stack: '"Microsoft YaHei", "PingFang SC", "Noto Sans SC", "Source Han Sans SC", sans-serif' },
      mono: { stack: 'ui-monospace, "Cascadia Code", Consolas, "Noto Sans Mono", monospace' },
    }

    const THEMES = ['auto', 'light', 'paper', 'green', 'blue', 'dark', 'contrast']

    const zh = {
      'viewer.label': 'Markdown 阅读器',
      'bar.toc': '目录',
      'bar.theme': '主题',
      'bar.font': '字体',
      'bar.top': '回到顶部',
      'size.smaller': '减小字号',
      'size.larger': '放大字号',
      'toc.title': '目录',
      'toc.close': '关闭目录',
      'toc.empty': '本文档没有标题',
      'toc.expand': '展开',
      'toc.collapse': '收起',
      'toc.pin': '常驻目录',
      'toc.unpin': '取消常驻',
      'theme.label': '阅读主题',
      'theme.auto': '跟随系统',
      'theme.light': '明亮',
      'theme.paper': '纸张',
      'theme.green': '护眼',
      'theme.blue': '淡蓝',
      'theme.dark': '夜间',
      'theme.contrast': '高对比',
      'font.label': '字体',
      'font.system': '系统默认',
      'font.serif': '宋体 / 衬线',
      'font.kai': '楷体',
      'font.hei': '黑体',
      'font.mono': '等宽',
      'code.copy': '复制',
      'code.copied': '已复制',
      'body.loading': '加载中…',
      'body.streaming': '正在载入',
    }

    const en = {
      'viewer.label': 'Markdown reader',
      'bar.toc': 'Outline',
      'bar.theme': 'Theme',
      'bar.font': 'Font',
      'bar.top': 'Back to top',
      'size.smaller': 'Smaller text',
      'size.larger': 'Larger text',
      'toc.title': 'Outline',
      'toc.close': 'Close outline',
      'toc.empty': 'No headings in this document',
      'toc.expand': 'Expand',
      'toc.collapse': 'Collapse',
      'toc.pin': 'Pin outline',
      'toc.unpin': 'Unpin outline',
      'theme.label': 'Reading theme',
      'theme.auto': 'System',
      'theme.light': 'Light',
      'theme.paper': 'Paper',
      'theme.green': 'Green',
      'theme.blue': 'Blue',
      'theme.dark': 'Dark',
      'theme.contrast': 'Contrast',
      'font.label': 'Font',
      'font.system': 'System',
      'font.serif': 'Serif',
      'font.kai': 'Kai',
      'font.hei': 'Hei',
      'font.mono': 'Monospace',
      'code.copy': 'Copy',
      'code.copied': 'Copied',
      'body.loading': 'Loading…',
      'body.streaming': 'Loading',
    }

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

.mdp-shell { display: flex; align-items: flex-start; gap: 4px; }
.mdp-rail {
  position: sticky; top: 10px; z-index: 20;
  display: flex; flex-direction: column; gap: 6px; align-items: center;
  flex: none; padding: 6px 3px; margin: 10px 6px 0 0;
  border: 1px solid color-mix(in srgb, var(--mdp-line) 70%, transparent);
  border-radius: 16px;
  background: color-mix(in srgb, var(--mdp-bg) 88%, transparent);
  backdrop-filter: blur(8px);
}
.mdp-rail .mdp-btn { width: 100%; justify-content: center; padding: 0 6px; }
.mdp-rail .mdp-badge { font-size: 10px; }
.mdp-size { display: inline-flex; flex-direction: column; align-items: center; border: 1px solid var(--mdp-line); border-radius: 14px; overflow: hidden; width: 100%; }
.mdp-size button {
  width: 100%; height: 26px; border: 0; background: none; color: inherit;
  font: inherit; font-size: 11px; cursor: pointer;
}
.mdp-size button:hover { background: var(--mdp-soft); }
.mdp-size-value { text-align: center; font-size: 10px; opacity: .7; padding: 1px 0; }
.mdp-btn {
  display: inline-flex; align-items: center; gap: 6px;
  height: 28px; padding: 0 10px;
  font: inherit; font-size: 12px; line-height: 1;
  color: inherit; cursor: pointer;
  border: 1px solid var(--mdp-line); border-radius: 14px;
  background: color-mix(in srgb, var(--mdp-bg) 70%, transparent);
}
.mdp-btn:hover { background: var(--mdp-soft); }
.mdp-btn[aria-expanded="true"] { border-color: var(--mdp-accent); color: var(--mdp-accent); }
.mdp-badge { font-size: 11px; opacity: .6; }
.mdp-size { display: inline-flex; align-items: center; border: 1px solid var(--mdp-line); border-radius: 14px; overflow: hidden; }
.mdp-size button {
  width: 26px; height: 28px; border: 0; background: none; color: inherit;
  font: inherit; font-size: 12px; cursor: pointer;
}
.mdp-size button:hover { background: var(--mdp-soft); }
.mdp-size-value { min-width: 26px; text-align: center; font-size: 11px; opacity: .75; }
.mdp-streaming { font-size: 12px; opacity: .55; margin-left: auto; }

.mdp-anchor { position: relative; width: 100%; }
.mdp-pop {
  position: absolute; top: 34px; left: 0; z-index: 60;
  min-width: 172px; padding: 6px;
  border: 1px solid var(--mdp-line); border-radius: 12px;
  background: var(--mdp-bg); color: var(--mdp-fg);
  box-shadow: var(--mdp-shadow);
  animation: mdp-rise .14s ease-out;
}
.mdp-rail .mdp-pop { left: auto; right: 48px; top: 0; }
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
.mdp-font-sample { width: 18px; text-align: center; flex: none; font-size: 13px; }

.mdp-layer { position: sticky; top: 0; height: 0; z-index: 50; }
.mdp-scrim { position: fixed; inset: 0; background: rgba(15, 23, 42, .16); }
.mdp-drawer {
  position: absolute; top: 54px; right: 10px;
  width: min(292px, 86vw); max-height: min(74vh, 660px);
  display: flex; flex-direction: column;
  padding: 8px; border: 1px solid var(--mdp-line); border-radius: 14px;
  background: var(--mdp-bg); color: var(--mdp-fg);
  box-shadow: var(--mdp-shadow);
  animation: mdp-rise .16s ease-out;
}
.mdp-drawer[data-pinned="1"] { top: 10px; right: 56px; max-height: min(86vh, 760px); }
.mdp-drawer-pinned { box-shadow: var(--mdp-shadow); }
.mdp-drawer-head {
  display: flex; align-items: center; gap: 4px; justify-content: space-between;
  padding: 2px 2px 8px; font-size: 12px; color: var(--mdp-muted);
}
.mdp-drawer-head .mdp-drawer-title { flex: 1; padding-left: 4px; }
.mdp-drawer-head button {
  border: 0; background: none; color: inherit; font: inherit; cursor: pointer;
  height: 24px; min-width: 24px; padding: 0 6px; border-radius: 7px; font-size: 12px;
}
.mdp-drawer-head button:hover { background: var(--mdp-soft); }
.mdp-drawer-head button[aria-pressed="true"] { color: var(--mdp-accent); background: var(--mdp-soft); }
.mdp-toc { overflow: auto; padding: 2px 0 4px; }
.mdp-toc-empty { font-size: 12px; opacity: .6; padding: 6px 8px; }
.mdp-toc-row { display: flex; align-items: center; gap: 2px; border-radius: 7px; }
.mdp-toc-row:hover { background: var(--mdp-soft); }
.mdp-toc-row.mdp-toc-active { background: color-mix(in srgb, var(--mdp-accent) 13%, transparent); }
.mdp-toc-row.mdp-toc-active .mdp-toc-item { color: var(--mdp-accent); font-weight: 650; }
.mdp-caret {
  width: 18px; height: 22px; flex: none; border: 0; background: none;
  color: var(--mdp-muted); font-size: 10px; cursor: pointer; border-radius: 5px;
}
.mdp-caret:hover { background: var(--mdp-soft); }
.mdp-caret-space { width: 18px; flex: none; }
.mdp-toc-item {
  flex: 1; min-width: 0; text-align: left;
  border: 0; background: none; color: inherit;
  font: inherit; font-size: 13px; line-height: 1.5; padding: 4px 6px 4px 0;
  cursor: pointer; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.mdp-toc-h1 { font-weight: 650; }
.mdp-toc-h2 { padding-left: 10px; }
.mdp-toc-h3 { padding-left: 22px; font-size: 12px; opacity: .9; }
.mdp-toc-children { margin-left: 12px; border-left: 1px dashed color-mix(in srgb, var(--mdp-line) 80%, transparent); }

.mdp-body {
  max-width: 780px; margin: 0 auto;
  padding: 26px clamp(18px, 6%, 46px) 96px;
  line-height: 1.85; letter-spacing: .01em;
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
.mdp-fallback { font-size: 13px; opacity: .8; padding: 16px; white-space: pre-wrap; }

@keyframes mdp-rise { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: none; } }
`

    // ------------------------------------------------------------- storage

    function readStored(key, fallback) {
      try {
        const value = globalThis.localStorage && globalThis.localStorage.getItem(key)
        return value === null || value === undefined ? fallback : value
      } catch (error) {
        return fallback
      }
    }

    function writeStored(key, value) {
      try {
        if (globalThis.localStorage) globalThis.localStorage.setItem(key, value)
      } catch (error) {
        // Storage may be unavailable; the change still applies to this render.
      }
    }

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

    // ------------------------------------------------------------- outline

    /** Flat heading list -> nested nodes, tolerating skipped levels. */
    function buildTree(items) {
      const roots = []
      const stack = []
      for (const item of items) {
        const node = { id: item.id, text: item.text, level: item.level, children: [] }
        while (stack.length > 0 && stack[stack.length - 1].level >= node.level) stack.pop()
        if (stack.length > 0) stack[stack.length - 1].children.push(node)
        else roots.push(node)
        stack.push(node)
      }
      return roots
    }

    /** id -> parent id, used to auto-expand the active section. */
    function parentMap(roots, map = new Map()) {
      for (const node of roots) {
        for (const child of node.children) {
          map.set(child.id, node.id)
          parentMap([child], map)
        }
      }
      return map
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

    function TocNode({ node, collapsed, activeId, t, onToggle, onPick }) {
      const hasChildren = node.children.length > 0
      const isCollapsed = collapsed.has(node.id)
      return h('div', { className: 'mdp-toc-node' },
        h('div', { className: `mdp-toc-row${activeId === node.id ? ' mdp-toc-active' : ''}` },
          hasChildren
            ? h('button', {
              type: 'button',
              className: 'mdp-caret',
              title: isCollapsed ? t('toc.expand') : t('toc.collapse'),
              'aria-expanded': isCollapsed ? 'false' : 'true',
              onClick: () => onToggle(node.id),
            }, isCollapsed ? '▸' : '▾')
            : h('span', { className: 'mdp-caret-space' }),
          h('button', {
            type: 'button',
            className: `mdp-toc-item mdp-toc-h${node.level}`,
            title: node.text,
            'data-active': activeId === node.id ? '1' : '0',
            onClick: () => onPick(node.id),
          }, node.text),
        ),
        hasChildren && !isCollapsed
          ? h('div', { className: 'mdp-toc-children' }, node.children.map(child => h(TocNode, {
            key: child.id,
            node: child,
            collapsed,
            activeId,
            t,
            onToggle,
            onPick,
          })))
          : null,
      )
    }

    /** Floating outline: scroll-spy highlight, collapsible sections, optional pin. */
    function OutlineDrawer({ roots, collapsed, activeId, pinned, t, onToggle, onPick, onClose, onPin }) {
      return h('div', { className: 'mdp-layer' },
        pinned ? null : h('div', { className: 'mdp-scrim', onClick: onClose }),
        h('aside', {
          className: 'mdp-drawer',
          role: 'dialog',
          'aria-label': t('toc.title'),
          'data-pinned': pinned ? '1' : '0',
        },
        h('div', { className: 'mdp-drawer-head' },
          h('span', { className: 'mdp-drawer-title' }, t('toc.title')),
          h('button', {
            type: 'button',
            title: pinned ? t('toc.unpin') : t('toc.pin'),
            'aria-pressed': pinned ? 'true' : 'false',
            onClick: onPin,
          }, '常驻'),
          h('button', {
            type: 'button',
            title: t('toc.close'),
            'aria-label': t('toc.close'),
            onClick: onClose,
          }, '×'),
        ),
        roots.length === 0
          ? h('div', { className: 'mdp-toc-empty' }, t('toc.empty'))
          : h('nav', { className: 'mdp-toc' }, roots.map(node => h(TocNode, {
            key: node.id,
            node,
            collapsed,
            activeId,
            t,
            onToggle,
            onPick,
          }))),
      ))
    }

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

    function FontMenu({ font, t, onPick }) {
      return h('div', { className: 'mdp-pop', role: 'menu', 'aria-label': t('font.label') },
        h('div', { className: 'mdp-pop-title' }, t('font.label')),
        Object.keys(FONTS).map(name => h('button', {
          key: name,
          type: 'button',
          role: 'menuitemradio',
          'aria-checked': font === name ? 'true' : 'false',
          className: 'mdp-swatch',
          style: { fontFamily: FONTS[name].stack },
          onClick: () => onPick(name),
        },
        h('span', { className: 'mdp-font-sample' }, '字'),
        t(`font.${name}`))),
      )
    }

    function Body(props) {
      const { content, scrollportRef } = props
      const text = content && content.kind === 'text' ? content.text : ''
      const streaming = !(content && content.eof)
      const t = props.t || (key => key)

      const [open, setOpen] = useState(true)
      const [themeOpen, setThemeOpen] = useState(false)
      const [fontOpen, setFontOpen] = useState(false)
      const [theme, setTheme] = useState(() => {
        const saved = readStored(THEME_KEY, 'auto')
        return THEMES.includes(saved) ? saved : 'auto'
      })
      const [font, setFont] = useState(() => {
        const saved = readStored(FONT_KEY, 'system')
        return FONTS[saved] ? saved : 'system'
      })
      const [fontSize, setFontSize] = useState(() => {
        const saved = Number(readStored(SIZE_KEY, String(SIZE_DEFAULT)))
        return Number.isFinite(saved) ? Math.min(SIZE_MAX, Math.max(SIZE_MIN, saved)) : SIZE_DEFAULT
      })
      const [pinned, setPinned] = useState(() => readStored(PIN_KEY, '1') !== '0')
      const [collapsed, setCollapsed] = useState(() => new Set())
      const [activeId, setActiveId] = useState('')

      const bodyRef = useRef(null)
      const tRef = useRef(t)
      tRef.current = t

      const rendered = useMemo(() => renderDocument(text, t), [text])
      const toc = rendered.toc
      const roots = useMemo(() => buildTree(toc), [toc])
      const parents = useMemo(() => parentMap(roots), [roots])

      useEffect(() => {
        if (pinned) setOpen(true)
      }, [pinned])

      useEffect(() => {
        if (typeof scrollportRef === 'function') scrollportRef(bodyRef.current)
        return () => {
          if (typeof scrollportRef === 'function') scrollportRef(null)
        }
      }, [scrollportRef])

      useEffect(() => {
        if (!open) return undefined
        const onKey = (event) => {
          if (event && event.key === 'Escape' && !pinned) setOpen(false)
        }
        document.addEventListener('keydown', onKey)
        return () => document.removeEventListener('keydown', onKey)
      }, [open, pinned])

      // Scroll-spy: highlight the heading the reader is currently inside.
      useEffect(() => {
        if (!text) return undefined
        let raf = 0
        const findScroller = (node) => {
          let element = node && node.parentElement
          while (element && element !== document.body) {
            const style = globalThis.getComputedStyle ? globalThis.getComputedStyle(element) : null
            if (style && (style.overflowY === 'auto' || style.overflowY === 'scroll')
              && element.scrollHeight > element.clientHeight + 8) return element
            element = element.parentElement
          }
          return null
        }
        const root = bodyRef.current
        const scroller = findScroller(root)
        const target = scroller || document.scrollingElement || document.documentElement
        const compute = () => {
          raf = 0
          const host = bodyRef.current
          if (!host) return
          const base = scroller ? scroller.getBoundingClientRect().top : 0
          let current = ''
          for (const heading of host.querySelectorAll('h1, h2, h3')) {
            if (heading.getBoundingClientRect().top - base <= 76) current = heading.id
            else break
          }
          setActiveId(previous => (previous === current ? previous : current))
        }
        const onScroll = () => {
          if (raf === 0) raf = globalThis.requestAnimationFrame ? globalThis.requestAnimationFrame(compute) : setTimeout(compute, 16)
        }
        compute()
        target.addEventListener('scroll', onScroll, { passive: true })
        return () => {
          target.removeEventListener('scroll', onScroll)
          if (raf) {
            if (globalThis.cancelAnimationFrame) globalThis.cancelAnimationFrame(raf)
            else clearTimeout(raf)
          }
        }
      }, [text, rendered])

      // Expanding a collapsed ancestor keeps the highlight visible.
      useEffect(() => {
        if (!activeId) return
        setCollapsed((previous) => {
          let changed = false
          const next = new Set(previous)
          let cursor = parents.get(activeId)
          while (cursor) {
            if (next.delete(cursor)) changed = true
            cursor = parents.get(cursor)
          }
          return changed ? next : previous
        })
      }, [activeId, parents])

      const toggleSection = useCallback((id) => {
        setCollapsed((previous) => {
          const next = new Set(previous)
          if (next.has(id)) next.delete(id)
          else next.add(id)
          return next
        })
      }, [])

      const pick = useCallback((id) => {
        const root = bodyRef.current
        if (!root) return
        const target = root.querySelector(`#${cssEscape(id)}`)
        if (target && typeof target.scrollIntoView === 'function') {
          target.scrollIntoView({ block: 'start', behavior: 'smooth' })
          if (!pinned) setOpen(false)
        }
      }, [pinned])

      const applyTheme = useCallback((name) => {
        setTheme(name)
        setThemeOpen(false)
        writeStored(THEME_KEY, name)
      }, [])

      const applyFont = useCallback((name) => {
        setFont(name)
        setFontOpen(false)
        writeStored(FONT_KEY, name)
      }, [])

      const changeSize = useCallback((delta) => {
        setFontSize((previous) => {
          const next = Math.min(SIZE_MAX, Math.max(SIZE_MIN, previous + delta))
          writeStored(SIZE_KEY, String(next))
          return next
        })
      }, [])

      const togglePin = useCallback(() => {
        setPinned((previous) => {
          const next = !previous
          writeStored(PIN_KEY, next ? '1' : '0')
          return next
        })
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
        open ? h(OutlineDrawer, {
          roots,
          collapsed,
          activeId,
          pinned,
          t,
          onToggle: toggleSection,
          onPick: pick,
          onPin: togglePin,
          onClose: () => {
            setOpen(false)
            if (pinned) {
              setPinned(false)
              writeStored(PIN_KEY, '0')
            }
          },
        }) : null,
        h('div', { className: 'mdp-shell' },
          h('article', {
            ref: bodyRef,
            className: 'mdp-body',
            style: { fontSize: `${fontSize}px`, fontFamily: FONTS[font].stack },
            onClick,
            dangerouslySetInnerHTML: { __html: rendered.html },
          }),
          h('nav', { className: 'mdp-rail', 'aria-label': t('bar.toc') },
            h('button', {
              type: 'button',
              className: 'mdp-btn',
              'aria-expanded': open ? 'true' : 'false',
              title: t('bar.toc'),
              onClick: () => setOpen(value => !value),
            }, t('bar.toc'), h('span', { className: 'mdp-badge' }, String(toc.length))),
            h('div', { className: 'mdp-size' },
              h('button', { type: 'button', title: t('size.smaller'), onClick: () => changeSize(-1) }, 'A−'),
              h('span', { className: 'mdp-size-value' }, String(fontSize)),
              h('button', { type: 'button', title: t('size.larger'), onClick: () => changeSize(1) }, 'A+'),
            ),
            h('div', { className: 'mdp-anchor' },
              h('button', {
                type: 'button',
                className: 'mdp-btn',
                'aria-expanded': fontOpen ? 'true' : 'false',
                title: t('bar.font'),
                onClick: () => { setFontOpen(value => !value); setThemeOpen(false) },
              }, t('bar.font')),
              fontOpen ? h(FontMenu, { font, t, onPick: applyFont }) : null,
            ),
            h('div', { className: 'mdp-anchor' },
              h('button', {
                type: 'button',
                className: 'mdp-btn',
                'aria-expanded': themeOpen ? 'true' : 'false',
                title: t('bar.theme'),
                onClick: () => { setThemeOpen(value => !value); setFontOpen(false) },
              }, t('bar.theme')),
              themeOpen ? h(ThemeMenu, { theme, t, onPick: applyTheme }) : null,
            ),
            h('button', {
              type: 'button',
              className: 'mdp-btn',
              title: t('bar.top'),
              'aria-label': t('bar.top'),
              onClick: () => {
                const root = bodyRef.current
                if (root && typeof root.scrollIntoView === 'function') root.scrollIntoView({ block: 'start', behavior: 'smooth' })
              },
            }, '↑'),
            streaming ? h('span', { className: 'mdp-streaming' }, '…') : null,
          ),
        ),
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
      // Pure helpers exposed for the headless tests (no runtime use).
      __test__: { extractMath, renderDocument, buildTree, parentMap, slugOf },
    }
  },
})
