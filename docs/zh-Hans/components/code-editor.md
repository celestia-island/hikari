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

它目前是纯 Vue 组件（还没有 Rust 孪生）：所服务的页面尚无 SSR 渲染器。inline-end 一侧内置**内容小地图**（见[小地图](#minimap)一节），数据直接来自按行几何表（`HkCodeEditorLineGeometry`：每个逻辑行一条 `{line, top, height}` 记录）。这张表同时仍是组件唯一的公开成员（`ref.lineGeometry`），宿主可以从同样的行渲染自己的概览。

- 同一段文本的只读卡片是 [CodeHighlight](./code-highlight.md)；本组件是可编辑的那一半。
- 结构化的 JSON *树* 是 [JsonTree](./json-tree.md)——对已解析负载的结构化编辑，不是对源码文本的编辑。

## 引入

```tsx
import { HkCodeEditor, formatJsonSource, codeEditorIndent, codeEditorOutdent, type HkCodeEditorLineGeometry } from "@celestia-island/hikari";
```

纯函数是导出给宿主在组件之外复用同一语义的：`formatJsonSource` 是 `json` 格式化器（`JSON.parse` → `JSON.stringify(value, null, 2)`，解析失败返回 `null`）；`codeEditorIndent` / `codeEditorOutdent` 是 Tab / Shift+Tab 的字符串变换。格式化与缩进都是**纯字符串变换**——组件不持有文档模型，也不改动宿主不经 `update:modelValue` 看到的任何东西。

## 框架

框架是组件唯一的外壳：以 `rows` 行数作为高度下限（走 CSS 变量 `--hk-code-editor-rows` 的 `min-height`），内容在框架**内部**滚动——textarea 自身的行高永远不会撑大框架，更高的文档只是在框架内滚动。`framed=false` 把框架整个交出去：嵌入面板去掉边框/圆角/阴影，由外层卡片持有唯一的框架（[CodeHighlight](./code-highlight.md) 的语义）。`placeholder` 直接写到 textarea 上，为空时显示。

## 行号槽

行号槽按 [CodeHighlight](./code-highlight.md) 记载的同一规则给行编号 `1..N`：末尾换行**结束**最后一行，而不是新开一行——同一段文本，编辑器和高亮卡片逐行对得上。列宽按最大行号以 `ch` 单位定宽；它是装饰（`aria-hidden`），不是内容，横跨代码的选区不会把行号选进去。

行号槽跟随 textarea 滚动：`wrap` 关闭时，一个逻辑行**就是**一个视觉行，整列平移 `-scrollTop`——构造上即精确。`wrap` 打开时，一个逻辑行可能跨多个视觉行，编辑器改为测量一块隐藏镜像（`visibility: hidden` 的 div，与 textarea 完全相同的文本度量，每个逻辑行一个 div），经 `nextTick` + `ResizeObserver` 测量后把每个行号定位到所在行的实测偏移。

这块镜像就是 wrap 模式的天花板：它是**按行数线性增长的 DOM**。几万行的文档应保持 `wrap` 关闭——流式行号槽只花 N 个数字单元，没有镜像。

## 小地图

编辑器在 inline-end 一侧内置**内容小地图**：源码的等比缩略图，画在 `<canvas>` 上，数据直接来自行号槽消费的同一张按行几何表（`HkCodeEditorLineGeometry`——不做二次测量）。默认开启，且**只在内容纵向溢出框架时渲染**——装得下的内容不需要地图（与 VS Code 同一规则）。`lineNumbers=false` 会清空几何表，列随之隐藏；`:minimap="false"` 显式关闭。

地图按几何表逐行画等比条：稀疏区每条 2 px 高，表行数超出画布行数时下限 1 px 并**采样**（像素槽已被占用即跳过该行）。条按字符类别着色——空白跳过、单词字符一色、标点一色、字符串/数字一色——颜色全部来自家族的 CSS 自定义属性，配色跟随宿主主题，不携带固定色板。超过 4,000 行后放弃逐字符走查、每行只画一个色块：这就是重绘天花板，地图本身仍保持等比。

交互沿用 overview-ruler 原语的「按下跳转、随后拖动」形态（`composables/useOverviewRuler.ts`），带一处编辑器自己的差异：按下**跳转**时点击点成为视口**中心**（原语本身是行程等比），随后拖动持续转向（拖动期间 pointer capture；只点不拖就是一次跳转）。整列是装饰——`aria-hidden`、无 tabindex，textarea 仍是唯一的可访问面；`disabled` 的编辑器仍显示它，只是惰性。

重绘成本分摊在两块叠放的画布上：**地图层**只在几何节奏上重绘（与重新测量同一张表共用的 `nextTick` 队列——绝不逐键同步重绘），**光标层**只在滚动和 resize 时重绘。`minimap` 开启时，格式化停靠区左移一列宽，两者互不遮挡。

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

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `language` | `String` | `""` | — |
| `lineNumbers` | `Boolean` | `true` | — |
| `wrap` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `placeholder` | `String` | `""` | — |
| `rows` | `Number` | `12` | — |
| `framed` | `Boolean` | `true` | — |
| `minimap` | `Boolean` | `true` | — |
| `ariaLabel` | `String` | `""` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `update:modelValue` | `string` |
| `formatError` | `{ message: string }` |

<!-- api:end -->

## 可访问性

- 行号槽是 `aria-hidden` 装饰；textarea 是唯一的可编辑停靠点。
- 小地图列同样是装饰（`aria-hidden`、无 tabindex）：textarea 仍是唯一的可访问面，地图转向仅限指针操作。
- textarea 的可访问名称来自 `ariaLabel`——渲染了可见标签的宿主从这里传入。
- 无效提示条是 live region（`role="status"`、`aria-live="polite"`）：格式化失败会被播报，且不移动焦点。
- 无焦点陷阱：Tab 序是 textarea，然后是停靠区按钮。

## 相关组件

- [CodeHighlight](./code-highlight.md) — 本编辑器在观感上对齐的只读代码卡片；同一条末尾换行计数规则。
- [JsonTree](./json-tree.md) — 已解析负载的结构化查看/编辑器。
- [MarkdownEditor](./markdown-editor.md) — 写作面板；其工具栏动作遵循同样的纯变换纪律。
- [Terminal](./terminal.md) — 交互式会话；本组件编辑的是静态文本。
