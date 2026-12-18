---
title: 代码编辑器
icon: code
component:
  layer: layer3
  group: docs-code
  order: 540
  vue: HkCodeEditor
---

# CodeEditor 代码编辑器

`HkCodeEditor` 是家族的可编辑代码面板：左侧是行号槽，旁边是一个普通 textarea，外观沿用 [CodeHighlight](./code-highlight.md) 的卡片框架，但内容*可编辑*。它服务于今天只能放一个裸 `<textarea>` 的原始文本位——JSON 选项弹窗、配置片段输入框——提供行号、受控 `v-model` 和一键美化排版。

它目前是纯 Vue 组件（还没有 Rust 孪生）：所服务的页面尚无 SSR 渲染器。**右缘缩略图（minimap）将在后续 PR 到来**——编辑器已经填好按行几何表（`HkCodeEditorLineGeometry`：每个逻辑行一条 `{line, top, height}` 记录），缩略图直接从这张表渲染，到时只需加一个面板，不用再做测量。

- 同一段文本的只读卡片是 [CodeHighlight](./code-highlight.md)；本组件是可编辑的那一半。
- 结构化的 JSON *树* 是 [JsonTree](./json-tree.md)——对已解析负载的结构化编辑，不是对源码文本的编辑。

## 引入

```tsx
import { HkCodeEditor, formatJsonSource, codeEditorIndent, codeEditorOutdent, type HkCodeEditorLineGeometry } from "@celestia-island/hikari";
```

纯函数是导出给宿主在组件之外复用同一语义的：`formatJsonSource` 是 `json` 格式化器（`JSON.parse` → `JSON.stringify(value, null, 2)`，解析失败返回 `null`）；`codeEditorIndent` / `codeEditorOutdent` 是 Tab / Shift+Tab 的字符串变换。格式化与缩进都是**纯字符串变换**——组件不持有文档模型，也不改动宿主不经 `update:modelValue` 看到的任何东西。

## 行号槽

行号槽按 [CodeHighlight](./code-highlight.md) 记载的同一规则给行编号 `1..N`：末尾换行**结束**最后一行，而不是新开一行——同一段文本，编辑器和高亮卡片逐行对得上。列宽按最大行号以 `ch` 单位定宽；它是装饰（`aria-hidden`），不是内容，横跨代码的选区不会把行号选进去。

行号槽跟随 textarea 滚动：`wrap` 关闭时，一个逻辑行**就是**一个视觉行，整列平移 `-scrollTop`——构造上即精确。`wrap` 打开时，一个逻辑行可能跨多个视觉行，编辑器改为测量一块隐藏镜像（`visibility: hidden` 的 div，与 textarea 完全相同的文本度量，每个逻辑行一个 div），经 `nextTick` + `ResizeObserver` 测量后把每个行号定位到所在行的实测偏移。

这块镜像就是 wrap 模式的天花板：它是**按行数线性增长的 DOM**。几万行的文档应保持 `wrap` 关闭——流式行号槽只花 N 个数字单元，没有镜像。

## 格式化

格式化由 `language` 把关。今天内置格式化器只有 `"json"`；未知或空语言会隐藏整套入口——不渲染停靠按钮，快捷键也保持惰性（宿主无法服务的格式化动作就不该出现）。

两个触发器走**同一条**路径：

- 框架右下角停靠区的图标按钮（`Sparkles`，`title`/`aria-label` 走本地化）；
- textarea 上的 `Alt+Shift+F`。

成功时文本被替换为美化后的形式，滚动按**比例**恢复（旧 `scrollTop` 乘以新内容高度与旧高度之比——美化后的 JSON 更高），光标停在末尾。失败时文本保持不动，`formatError` 携带本地化消息发出，停靠区闪现一个短暂的无效提示条（`role="status"`、`aria-live="polite"`），约 2.5 秒后自动隐藏。

`Tab` 在选区处插入两个空格；`Shift+Tab` 从所选每行移除最多两个行首空格。两者都是纯变换，都 `preventDefault`（浏览器 Tab 的焦点循环永不触发），且 IME 组合输入（`isComposing`）永不被劫持。

```hikari tsx
import { HkCodeEditor } from "@celestia-island/hikari";
import { ref } from "vue";

const source = ref('{"beta": true, "alpha": [1, 2, 3]}');
const invalid = ref("");

export default () => (
  <div>
    <HkCodeEditor
      modelValue={source.value}
      language="json"
      rows={8}
      ariaLabel="Options JSON"
      onUpdate:modelValue={(value: string) => { source.value = value; }}
      onFormatError={(detail: { message: string }) => { invalid.value = detail.message; }}
    />
    {invalid.value ? <p role="status">{invalid.value}</p> : null}
  </div>
);
```

## API

<!-- api:start -->

### Vue

**Props**

| 名称 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | 受控源码；每次输入发出 `update:modelValue`。 |
| `language` | `String` | `""` | 格式化器选择。今天只有 `"json"` 内置格式化器；未知/空语言隐藏格式化入口。 |
| `lineNumbers` | `Boolean` | `true` | 渲染行号槽。 |
| `wrap` | `Boolean` | `false` | 软换行（`wrap=soft`）而不是横向滚动（`wrap=off`）。wrap 模式付出 O(行数) 镜像的代价。 |
| `disabled` | `Boolean` | `false` | 禁用 textarea 并隐藏停靠区。 |
| `placeholder` | `String` | `""` | textarea 的占位文本。 |
| `rows` | `Number` | `12` | 以文本行数计的框架高度（走 CSS 变量的 min-height）；内容在框架内滚动。 |
| `framed` | `Boolean` | `true` | 独立编辑器自带边框/圆角/阴影；嵌入面板传 `false`，让外层卡片持有唯一的框架。 |
| `ariaLabel` | `String` | `""` | textarea 的可访问名称，非空时写入。 |

**Emits**

| 事件 | 载荷 |
| --- | --- |
| `update:modelValue` | `string` — 新源码。 |
| `formatError` | `{ message: string }` — 用户对无法解析的 JSON 触发了格式化。 |

<!-- api:end -->

## 可访问性

- 行号槽是 `aria-hidden` 装饰；textarea 是唯一的可编辑停靠点。
- textarea 的可访问名称来自 `ariaLabel`——渲染了可见标签的宿主从这里传入。
- 无效提示条是 live region（`role="status"`、`aria-live="polite"`）：格式化失败会被播报，且不移动焦点。
- 无焦点陷阱：Tab 序是 textarea，然后是停靠区按钮。

## 相关组件

- [CodeHighlight](./code-highlight.md) — 本编辑器在观感上对齐的只读代码卡片；同一条末尾换行计数规则。
- [JsonTree](./json-tree.md) — 已解析负载的结构化查看/编辑器。
- [MarkdownEditor](./markdown-editor.md) — 写作面板；其工具栏动作遵循同样的纯变换纪律。
- [Terminal](./terminal.md) — 交互式会话；本组件编辑的是静态文本。
