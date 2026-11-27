# mdview — DSH 进阶 Markdown 阅读器

适用于 DeepSeek Harness（DSH）右侧文档预览的 Markdown 渲染插件。以 `extension` 优先级接管 `.md` / `.markdown`，替换内置的简易预览。

![preview](docs/preview.svg)

## 功能

| 能力 | 说明 |
| --- | --- |
| 字号可调 | 工具栏 `A− / A+` 在 13–22px 之间调整，选择写入 `localStorage` |
| 字体可切换 | 系统默认（默认值）/ 宋体衬线 / 楷体 / 黑体 / 等宽，实时预览、独立记忆 |
| 右侧常驻操作栏 | 目录、字号、字体、主题、回到顶部收在阅读区右侧的竖排悬浮栏，滚动时始终可见 |
| 目录默认常驻 | 打开文档即展开目录并固定（不自动关闭、不加遮罩）；可点「常驻」取消，改为点击后收起 |
| 滚动高亮 | 阅读时自动高亮当前章节，并自动展开它的父级目录 |
| 章节折叠 | 有子标题的条目带展开/收起箭头，目录树可逐级收起 |
| 目录常驻 | 抽屉头部「常驻」把目录固定住：不自动关闭、不加遮罩，适合长文对照 |
| 7 种阅读主题 | 跟随系统 / 明亮 / 纸张 / 护眼 / 淡蓝 / 夜间 / 高对比，选择保存在 `localStorage` |
| 阅读排版 | 正文限宽 780px、上下留白 26/96px、左右 `clamp(18px,6%,46px)`，行高 1.85，标题带分隔线 |
| 公式 | KaTeX 0.16.9 渲染 `$…$`、`$$…$$`、`\(…\)`、`\[…\]`，20 个字体已内联，离线可用 |
| 代码 | highlight.js 11 自动高亮，悬停出现「复制」按钮 |
| 锚点 | 标题自动生成稳定 id；文档里的 `<a id>` / `<a name>` 原样保留，`[文字](#锚点)` 可跳转 |
| 防崩溃 | 渲染异常时回退为纯文本，不影响预览本身的其它操作 |

## 安装

在 DSH 里用 **插件 → 添加插件（本地目录）** 选择本仓库目录；或调用 `plugin_manager` 的 `install_bundle`，目标填本仓库路径。

安装后**刷新页面**（`Ctrl+Shift+R`），打开任意 `.md` 文件即可看到新的工具条与排版。

## 开发

```sh
pnpm install                 # marked / katex / @highlightjs/cdn-assets
node scripts/build-client.mjs   # 生成 client.js（合并 vendor + 内联 KaTeX 字体 + client.src.js）
node test/client-smoke.mjs      # 注册接线冒烟测试
```

- `client.src.js` 是可编辑源码；`client.js` 是构建产物，两者都要提交。
- 渲染管线：`extractMath`（先摘出 TeX，避免被 Markdown 破坏）→ `marked` → `DOMParser`（补标题 id、代码高亮、复制按钮、收集大纲）→ `dangerouslySetInnerHTML`。

## 结构

```
index.js               Host 半：空实现（渲染全部在浏览器）
client.src.js          浏览器半：注册文档预览、渲染组件、主题与目录
scripts/build-client.mjs  构建
locale/*.json          插件管理器的元数据
docs/DETAIL.md         插件详情页
docs/preview.svg       预览图
test/client-smoke.mjs  冒烟测试
```

## 说明

- mdview-pro 的 Markdown 解析在 Rust 端完成，无法作为 JS 库搬运；本插件按同一渲染栈（marked + KaTeX 0.16.9 + highlight.js）等价重建。
- 暂未包含 Mermaid 图与实时编辑（后者属于 CodeMirror 编辑器能力，不属于阅读器）。

## License

MIT © 2026 lzy200405
