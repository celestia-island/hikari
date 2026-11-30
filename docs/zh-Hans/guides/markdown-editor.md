# Markdown 编辑器：视图契约

`HkMarkdownEditor` 是家族标准的双栏富文本编辑器：一侧是源文本编辑区，另一侧是
源文本经 `HkMarkdownRenderer` 的实时渲染。本页只讲两件宿主必须做对的事——显示
哪些面板（视图），以及让长文渲染不撑破宿主页面的几何契约。

## 视图：一个 prop，三种状态

编辑器右上角的控件是家族的分段按钮组（`HkPillToggleGroup`，单选宿主），绑定在
同一个 v-model 上：

```ts
const view = ref<HkMarkdownEditorView>("both"); // "text" | "both" | "preview"
```

```vue
<HkMarkdownEditor v-model="body" v-model:view="view" />
```

| 视图 | 面板 | 用途 |
| --- | --- | --- |
| `text` | 仅源文本 | 专注写作；格式工具条保持可用 |
| `both`（默认） | 源文本 + 渲染 | 日常工作视图——边写边看 |
| `preview` | 仅渲染 | 预览将要发出的内容；工具条置灰 |

- `text` 与 `preview` 不是**内容**的模式——它们是同一文档的不同**视图**。
  切换视图从不改动模型值。
- 重复点击当前视图不发出任何事件（单选语义）。
- 校验器不认识的绑定（例如已退役的 `view="split"`）会在 dev 下告警且不渲染
  任何激活项——过时的宿主在开发期就大声失败，而不是静默错下去。

## 没有内容方言

旧版本有一对 `markdown | plain` 模式（`v-model:mode`、`HkMarkdownEditorMode`），
决定**发出**的产物要不要渲染。它被有意去掉了：源文本就是文档本身，预览是它的
渲染——宿主想要纯文本，不渲染就是了。编辑器从不决定输出怎么发；那是宿主的事。
比如邮件撰写页永远按渲染发送（`multipart/alternative`：原文作纯文本部分、渲染
结果作 HTML 部分），不需要任何开关。

迁移对照：

| 已退役 | 替代 |
| --- | --- |
| `v-model:mode="mode"` | 直接删除——无替代 |
| `mode="plain"` / `HkMarkdownEditorMode` | 直接删除——视图关乎面板，不关乎内容 |
| `view="split"` | `view="both"`（或省略——默认即 `both`） |
| `view="edit"` | `view="text"` |
| `hikari::mdEditor.markdown` / `.plain` 键 | `hikari::mdEditor.viewText` / `.viewBoth` / `.viewPreview` / `.viewLabel` |

## 几何：有界的宿主内滚，无界的宿主长高

编辑器根元素是 `overflow: hidden`，每个面板 wrapper 都是 `min-height: 0` 的
flex 项。契约因此是单侧且严格的：

- **宿主给编辑器定界**（从有确定高度的祖先一路下来的 `flex: 1` +
  `min-height: 0` 链，或显式高度）：两个面板都在家族覆盖式滚动条下**内滚**。
  再长的渲染也不可能把编辑器撑出宿主。
- **宿主让它随内容生长**：编辑器在 `12rem` 下限之上随渲染长高，整页滚动。
  页面不许滚时，请给它定界。

经典的翻车点在**宿主**而不在编辑器：flex 项的自动最小尺寸是其内容高度，而
唯一无界增长的内容就是渲染预览。从定界祖先到编辑器之间的任何一级 column-flex
链接漏了 `min-height: 0`，渲染高度就会一路上溯，编辑器撑出 stage，`overflow:
hidden` 的祖先静默滚到光标处——没有滚动条，也滚不回来。把每一级都封死。

## 视图切换时什么会留下来

`preview` 视图下源文本面板是**隐藏**而非卸载（`hidden` 属性；样式表重述了
`display: none`，因为面板自身的 `display: flex` 优先级高于 UA 规则）。textarea
的撤销栈、光标与滚动位置跨越任何来回都保得住，它的覆盖式滚动条在编辑器一生
中只挂载一次。渲染是无状态的，所以预览面板和它的滚动条只在显示期间存在。
源面板隐藏时，格式工具条呈惰性（每一项都禁用）——没有可操作的源文本。

## 宿主快速核对清单

1. 绑定 `v-model`（文本）；宿主若要记住面板选择，再绑 `v-model:view`。
2. 有界宿主？封死 flex 链——从确定高度到编辑器之间的每级 column-flex 都带
   `min-height: 0`。
3. 要把内容发到别处？由宿主决定渲染与否——编辑器的视图只是界面，永远不是
   输出格式。
4. 测试里读状态：根元素与 body 上的 `data-view` 镜像该 prop；视图控件是
   `.hk-md-editor-views`，格式工具条是 `.hk-md-editor-actions`。
