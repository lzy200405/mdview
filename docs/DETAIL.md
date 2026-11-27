# Markdown 阅读器（mdview）

适用于 DSH 右侧文档预览的进阶 Markdown 渲染插件，以 `extension` 优先级接管 `.md` / `.markdown`。

## 它解决什么

DSH 内置的 Markdown 预览只做基础渲染：没有目录大纲，文内 `#锚点` 在 SPA 里点了不动，公式与代码高亮也较弱。本插件用 mdview-pro 同款渲染栈（marked + KaTeX 0.16.9 + highlight.js）重建阅读界面，并补上目录、主题与排版。

## 功能

- **字号与字体**：工具栏 `A− / A+` 在 13–22px 之间调整；字体菜单提供系统默认、宋体衬线、楷体、黑体、等宽五种，默认系统字体。两项选择都独立记忆。
- **悬浮侧边目录**：工具栏「目录」在阅读区右侧浮出抽屉，按 H1–H3 生成；点击平滑定位。滚动时自动高亮当前章节并展开其父级；带子标题的条目可逐级折叠。
- **目录常驻**：抽屉头部「常驻」把目录固定住——不自动关闭、不加遮罩，长文对照时保持可见。
- **7 种主题**：跟随系统、明亮、纸张、护眼、淡蓝、夜间、高对比；通过工具栏「主题」切换，选择保存在 `localStorage`。
- **阅读排版**：正文限宽 780px，上下留白 26/96px，左右 `clamp(18px, 6%, 46px)`，行高 1.85，字号 15.5px；标题带分隔线，表格斑马纹，引用左侧色条。
- **公式**：`$…$`、`$$…$$`、`\(…\)`、`\[…\]` 全部走 KaTeX，20 个 woff2 字体已 base64 内联，离线可用。
- **代码**：highlight.js 自动识别语言，悬停显示「复制」。
- **锚点**：标题自动生成稳定 id；源码里的 `<a id>` / `<a name>` 原样保留，因此 `[文字](#chap-1)` 这类链接可用。
- **容错**：渲染抛错时回退为纯文本，不会连带影响预览的其它操作。

## 实现

Host 侧为空。浏览器侧注册文档实现与正文组件：

```js
ctx.documentPreviews.register({ id, extensions: ['md', 'markdown'], priority: 'extension', loading: 'text-pages' })
ctx.slots.inject('sidebar.right.tab.document', () => ctx.slots.register({ name: 'sidebar.right.tab.document', key: id }, Body))
```

渲染管线：

1. `extractMath` 先把 TeX 摘成占位符（跳过代码围栏与行内代码），避免被 Markdown 语法破坏；
2. `marked` 解析 GFM；
3. `DOMParser` 补标题 id、调用 highlight.js、插入复制按钮、收集大纲；
4. React 用 `dangerouslySetInnerHTML` 渲染，点击事件委托处理锚点与复制。

## 限制

- 不含 Mermaid 图（体积约 +3 MB，后续可加）。
- 不含 CodeMirror 实时编辑——那是编辑器能力，不属于阅读器。
- KaTeX 字体内联使 `client.js` 约 0.9 MB，首次加载后由浏览器缓存。
