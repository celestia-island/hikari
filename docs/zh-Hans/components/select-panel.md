---
title: SelectPanel 下拉面板
icon: panel-bottom-open
component:
  layer: layer2
  group: popovers
  order: 160
  vue: HkSelectPanel
  rust: SelectPanel
---

# SelectPanel 下拉面板

`HkSelectPanel` 是选择器打开的那块下拉**表面**，与选择器的触发器分离：给它一个锚点和行内容，它的行为就与 `HkSelect` 本来会打开的那块面板一模一样——桌面上是触发器一侧的弹窗，手机上是底部抽屉，含遮罩、抓手、标题与那些行。

- 当你想要下拉的*外观与行为*却不想是一个 `<select>` 时用它：锚定在图标按钮上的筛选气泡、复选列表气泡、行标记自定义的选择器。要一个已经自带走触发器的字段形控件，用 [PopupSelect](./popup-select.md)；要动词菜单，[ContextMenuProvider](./context-menu-provider.md) 借用这块画布；要没有选项模型的自由面板内容，用 [Popover](./popover.md)。
- 它是这条链的**结构**端：[PopupSelect](./popup-select.md) 是把触发器摆在类选择列表前面的那个组件，而在 Vue 一侧它组合的是 `HkPopover`，不是本面板。它们共享的是即插即用的 DOM 语法（`hk-select-popout*`、`hk-select-sheet*`、`.hk-select-option`）与几何辅助函数——这就是为什么右键菜单、选择弹窗与面板式气泡，相对各自锚点落的方式都一样。
- 两条内容带，而它们很重要：默认插槽**会滚动**，钉住的头部不会。把实时筛选的搜索框放进 `pinnedHeader`，它就在目录于其下滚动时原地不动。

## 导入

```tsx
import { HkSelectPanel } from "@celestia-island/hikari";
import type { PanelAnchor, SelectPanelPlacement } from "@celestia-island/hikari";
```
```rust
use hikari_components::*;          // SelectPanel, SelectPanelBranch, SelectPanelPlacement,
                                   // select_panel_branch, select_panel_popout_style, select_panel_cap_style,
                                   // select_panel_rows, select_panel_commit_row, select_panel_key_action,
                                   // select_panel_outside_click_closes, SelectOption, SelectAnchorRect,
                                   // select_popout_style, step_highlight
use hikari_components::prelude::*; // SelectPanelProps, rsx!, VNode, Element, EventHandler
```

Rust 形态是 `SelectPanel(SelectPanelProps { … })`。有两个 prop 名与 Vue 不同：锚点是一个**矩形**（`SelectAnchorRect`，与 `PopoverAnchorRect` 同形），而 Vue 的 `pinnedHeader` *插槽*是 `pinned_header: Option<Element>`。行是一个有类型的模型（`Vec<SelectOption>`），而不是任意标记。

## 位置、宽度对齐与封顶

`placement` 取 `bottom-start`（两边默认）、`bottom-center`、`bottom-end`、`top-start`、`top-center`、`top-end`。`offset` 是与锚点的间隙（两边 4px），而 `matchAnchorWidth` 把弹窗的最小宽度绑到触发器上，那是每个下拉都需要的那种选择器对齐。

`maxHeight` 封的是**桌面弹窗**，别的不封：它以 `--hk-select-panel-max-height` 发布在 `.hk-select-popout` 上，而手机抽屉刻意忽略它（抽屉紧包内容，最高到该族视口 80% 的天花板）。一个格式错误的值不会被消毒——它在计算值时刻变成非法，解析为 `max-height: none`，也就是不封顶。

```hikari tsx
import { HkSelectPanel } from "@celestia-island/hikari";
import type { PanelAnchor } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "300px", paddingTop: "8px" };
const anchor = ref<HTMLElement | null>(null);
const open = ref(true);

export default () => (
  <div style={frame}>
    <button ref={anchor} type="button" onClick={() => { open.value = !open.value; }}>Mailbox</button>
    <HkSelectPanel
      open={open.value}
      anchorRef={anchor.value as unknown as PanelAnchor | null}
      placement="bottom-start"
      title="Mailbox"
      maxHeight="min(18rem, 45dvh)"
      onUpdate:open={(next: boolean) => { open.value = next; }}
    >
      <div class="hk-select-option">Inbox</div>
      <div class="hk-select-option">Archive</div>
    </HkSelectPanel>
  </div>
);
```
```hikari rust
rsx! {
    div { style: "position:relative;height:300px;padding-top:8px",
        SelectPanel {
            open: true,
            options: vec![
                SelectOption { value: "inbox".to_string(), label: "Inbox".to_string(), disabled: false },
                SelectOption { value: "archive".to_string(), label: "Archive".to_string(), disabled: false },
            ],
            model_value: "inbox".to_string(),
            highlighted_index: 0,
            title: "Mailbox".to_string(),
            max_height: Some("min(18rem, 45dvh)".to_string()),
            anchor: Some(SelectAnchorRect { x: 0.0, y: 8.0, width: 180.0, height: 32.0 }),
            active_branch: Some(SelectPanelBranch::Popout),
        }
    }
}
```

两张卡片都显示触发器下方的打开弹窗：`div.hk-select-popout-host[data-side="bottom"][data-align="start"]` 包着 `div.hk-select-popout[aria-label="Mailbox"]`，封顶落在内层面板上。Vue 的行是插槽渲染出的任何东西；Rust 的行由 `options` 生成，带那四个 `data-*` 标记。TSX 卡片是一块能用的面板——按触发器、点行区域、按 Escape 或点外面；Rust 卡片画出给定帧，`active_branch` 钉在 `Popout` 上，好让服务端渲染（它报告的是桌面宽度）永远不会漂进抽屉分支。

> **快照展示不了什么（Rust）。** 弹窗按 `SelectAnchorRect` 的行内 `position: fixed` 几何渲染，而镜像不传送它；因此它就画在宿主写下的那个盒子里。这就是本页每个示例都传显式 `anchor`、并把面板关在一个有界的包裹层里的原因。`data-hk-outside` 护盾属性在静态渲染里是**缺席**的——`outside_click::arm` 在浏览器之外报告「没有页面可监听」——它在这里缺席不是行为缺口。

## 两种形态，以及钉住的那条带

`sheetOnMobile`（两边默认 `true`）让面板在 768px 以下停靠成底部抽屉：遮罩（点击关闭）、`role="dialog"` + `aria-modal="true"` 的面板、抓手、一行带 ✕ 的标题，然后是列表。断点以上是锚定弹窗。Vue 只在打开边沿决定一次，并记住诞生时的形态（`activeBranch`），好让中途跨断点的视口以诞生时的形状关闭；Rust 镜像把它变成受控的 `active_branch` prop，或者每次渲染都从实时视口重新决定。

`pinned_header` / `pinnedHeader` 插槽是结构决定，不是样式决定：有它，弹窗就长出 `is-pinned-header` 修饰符、一个 `.hk-select-popout-pinned` 头，以及一个从 `.hk-select-popout-body-host` 到 `.hk-select-popout-body` 的滚动区域（抽屉则在标题行与内容区之间得到 `.hk-select-sheet-pinned`）。没有它，弹窗逐字节保持插槽之前的 DOM，整块一起滚动。

```hikari tsx
import { HkSelectPanel } from "@celestia-island/hikari";
import type { PanelAnchor } from "@celestia-island/hikari";
import { h, ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "320px", paddingTop: "8px" };
const anchor = ref<HTMLElement | null>(null);
const open = ref(true);

export default () => (
  <div style={frame}>
    <button ref={anchor} type="button" onClick={() => { open.value = !open.value; }}>Channel</button>
    <HkSelectPanel
      open={open.value}
      anchorRef={anchor.value as unknown as PanelAnchor | null}
      title="Channel"
      maxHeight="min(16rem, 45dvh)"
      onUpdate:open={(next: boolean) => { open.value = next; }}
      v-slots={{
        pinnedHeader: () => h("input", { "aria-label": "Filter channels", placeholder: "Filter" }),
      }}
    >
      <div class="hk-select-option">General</div>
      <div class="hk-select-option">Random</div>
    </HkSelectPanel>
  </div>
);
```
```hikari rust
rsx! {
    div { style: "position:relative;height:320px;padding-top:8px",
        SelectPanel {
            open: true,
            options: vec![
                SelectOption { value: "general".to_string(), label: "General".to_string(), disabled: false },
                SelectOption { value: "random".to_string(), label: "Random".to_string(), disabled: false },
            ],
            highlighted_index: -1,
            title: "Channel".to_string(),
            max_height: Some("min(16rem, 45dvh)".to_string()),
            anchor: Some(SelectAnchorRect { x: 0.0, y: 8.0, width: 180.0, height: 32.0 }),
            active_branch: Some(SelectPanelBranch::Popout),
            pinned_header: Some(rsx! {
                input { "aria-label": "Filter channels", placeholder: "Filter" }
            }),
        }
    }
}
```

两张卡片都带着那条带：TSX 卡片通过 `pinnedHeader` 插槽（某插槽的*存在*正是 `hasPinnedHeader()` 每次渲染都读的东西），Rust 卡片通过 `pinned_header: Some(...)`。得到的列相同——钉住的头、内容宿主、内容、行——而行也是同样的 `.hk-select-option` 标记。`max_height` 仍然落在面板上，因为有钉住的头部时，面板就是界定内容区的那个闭合 flex 列。

> **Rust 缺口——没有过渡、没有尺寸形变、没有覆盖式滚动条。** crate 不发布进入 / 离开过渡（`hk-select-popout-*` / `hk-select-sheet-*` 是 Vue `<Transition>` 的名字），没有表面机、没有后退防护、没有 `scrollIntoView`、没有覆盖式滚动条。它渲染同样的盒子，把原生滚动条留给样式表——样式表在内容区和面板上一样把它藏起来。钉住的那条带改变的是滚动条*会*在哪，不是有没有滚动条。

## 按键、外部点击与状态的拆分

Vue 把 `open` 的写入者留在父级，把 `highlightedIndex` / `activeBranch` 放在本地 ref 里；面板从自己的表面转发 `keydown`，好让拥有选项模型的一方（比如 `HkSelect`）跑自己的方向键 / Enter 导航。Rust 镜像什么都不存：`open`、`highlighted_index` 与 `active_branch` 全是 prop，各有 `on_open_change` / `on_highlight_change` / `on_value_change` 写入者，而按键语法是纯函数 `select_panel_key_action(key)`：方向键环绕地移动光标，Enter 提交高亮行（除非它被禁用），Escape 关闭**并恰好消费一次这个键**，好让承载该面板的对话框不会在同一次按压里也关掉。

外部点击是 crate 全页面护盾，只作用于弹窗分支（抽屉靠遮罩关闭）。它需要触发器的选择器在 `anchor_selector` 里——否则点在触发器上的那一下会在触发器自己的切换跑之前先关掉面板。`select_panel_outside_click_closes(open, sheet_branch, in_anchor, in_panel_host)` 是宿主可以直接问的导出谓词。

```hikari tsx
import { HkSelectPanel } from "@celestia-island/hikari";
import type { PanelAnchor } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "300px", paddingTop: "8px" };
const anchor = ref<HTMLElement | null>(null);
const open = ref(true);

export default () => (
  <div style={frame}>
    <button ref={anchor} type="button" onClick={() => { open.value = !open.value; }}>Channel</button>
    <HkSelectPanel
      open={open.value}
      anchorRef={anchor.value as unknown as PanelAnchor | null}
      title="Channel"
      placement="top-start"
      sheetOnMobile={false}
      onUpdate:open={(next: boolean) => { open.value = next; }}
    >
      <div class="hk-select-option">General</div>
      <div class="hk-select-option">Random</div>
    </HkSelectPanel>
  </div>
);
```
```hikari rust
rsx! {
    div { style: "position:relative;height:300px;padding-top:120px",
        SelectPanel {
            open: true,
            options: vec![
                SelectOption { value: "general".to_string(), label: "General".to_string(), disabled: false },
                SelectOption { value: "random".to_string(), label: "Random".to_string(), disabled: false },
            ],
            highlighted_index: 1,
            title: "Channel".to_string(),
            placement: SelectPanelPlacement::TopStart,
            anchor: Some(SelectAnchorRect { x: 0.0, y: 120.0, width: 180.0, height: 32.0 }),
            anchor_selector: Some("#channel-trigger".to_string()),
            active_branch: Some(SelectPanelBranch::Popout),
            sheet_on_mobile: false,
        }
    }
}
```

向上的位置是重点：靠近页面底部的控件把它的面板开在触发器**上方**，两张卡片都用 `top-start` 这么说（Rust 几何写的是 `bottom` 而不是 `top`，所以不需要面板高度）。Rust 卡片补了 `anchor_selector`，因为一个矩形回答不了「这一按是不是落在触发器上？」——而 `sheet_on_mobile: false` 在 Rust 一侧把弹窗钉住，这正是 TSX 卡片在预览里从不离开桌面断点而白得的东西。

`[D]` **没有自动翻转，没有夹紧。** 这两个功能都需要*实测的*面板盒子（`offsetWidth` / `offsetHeight`、弹窗视口、留白夹紧），而 crate 没有 ref + 测量的配对。Rust 镜像原样使用给定的侧 / 对齐——正是 Vue 的 `autoFlip: false` 路径——所以 `data-side` / `data-align` 携带的是**给定**的取向，而 Vue 写的是**解析后**的取向。

`[D]` **没有断点自动关闭。** Vue 在视口跨过 768px 时关闭一个打开的面板。Rust 分支每次渲染都重新决定（或被 `active_branch` 钉住）；宿主在 resize 时通过导出的 `select_panel_branch(sheet_on_mobile, viewport_width)` 重新判断。

> **源码缺陷（Rust）。** `SelectPanelProps::open` 的文档写着「Vue: `open`，必填——CONTROLLED（父级拥有该标志）」，但它**没有 `#[default]`**——上面生成出来的 API 表在 Default 列显示 `false`，只是因为那个工具退回到了类型自己的默认值。所以 Rust 调用点*必须*写出 `open:`，而 `..Default::default()` 会悄悄给出 `open: false`。什么都不会坏；风险在于宿主用 `..Default::default()` 造 props、然后静默地什么都不渲染，因为关闭的面板按设计就是空 vnode（「关闭的面板不挂载任何表面」）。请显式传 `open: true`（或宿主真正的标志）。

> **源码缺陷（Rust）。** 抽屉分支的 ✕ 字形按 `IconButtonSize::glyph_px` 绘制（size 32 时是 20px），而不是 Vue 字面的 16，这是 `IconButton` 镜像为每个调用方都记录过的行级偏差。它只是观感问题，但意味着 Rust 一侧抽屉的关闭按钮明显比 Vue 一侧大。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `open` | `Boolean` | — | ✓ |
| `anchorRef` | <code>Object as PropType&lt;PanelAnchor &#124; null&gt;</code> | `null` | — |
| `title` | `String` | `""` | — |
| `placement` | `String as PropType<SelectPanelPlacement>` | `"bottom-start"` | — |
| `autoFlip` | `Boolean` | `true` | — |
| `offset` | `Number` | `4` | — |
| `matchAnchorWidth` | `Boolean` | `true` | — |
| `maxHeight` | `String` | `undefined` | — |
| `sheetOnMobile` | `Boolean` | `true` | — |
| `aboveChrome` | `Boolean` | `false` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `update:open` | `boolean` |
| `keydown` | `KeyboardEvent` |

### Rust

**属性** — `SelectPanel`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Vue: `open`, required — CONTROLLED (the parent owns the flag). |
| `options` | `Vec<SelectOption>` | `[]` | The rows the surface carries. |
| `model_value` | `String` | `""` | The row that reads as selected (`data-checked`). |
| `highlighted_index` | `i32` | `-1` | Keyboard/pointer highlight; `-1` means "none" (Vue: the local `highlightedIndex` ref). |
| `title` | `String` | `""` | Sheet heading and the popout's `aria-label` (Vue: `title`, published as <code>title &#124;&#124; undefined</code>). |
| `placement` | `SelectPanelPlacement` | `SelectPanelPlacement::BottomStart` | Desktop-popout placement (Vue default `"bottom-start"`). |
| `offset` | `f64` | `4.0` | Gap between the trigger and the popout, in px (Vue default 4). |
| `match_anchor_width` | `bool` | `true` | Tie the popout's minimum width to the trigger (Vue default true). |
| `max_height` | `Option<String>` | `None` | Cap for the DESKTOP POPOUT, as any CSS length (Vue: `maxHeight`). |
| `pinned_header` | `Option<Element>` | `None` | Vue's `pinnedHeader` SLOT: chrome that must stay reachable while the content scrolls — a live-filter search field above a long catalog, first of all. |
| `sheet_on_mobile` | `bool` | `true` | Dock as a bottom sheet on phone-width viewports (Vue default true). |
| `active_branch` | `Option<SelectPanelBranch>` | `None` | The form factor the surface opened in (Vue's local `activeBranch` ref, promoted like the other refs). |
| `anchor` | `Option<SelectAnchorRect>` | `None` | The trigger rect to anchor against (`feedback::popover:: anchor_rect_from_element_id` measures one by id). |
| `anchor_selector` | `Option<String>` | `None` | A CSS selector for the trigger the host anchors against (Vue: `anchorRef`). |
| `class` | `String` | `""` | Extra class on the surface root (the popout host / the sheet panel). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: `update:open`). |
| `on_value_change` | `Option<EventHandler<String>>` | `None` | Fires with the chosen row's value. |
| `on_highlight_change` | `Option<EventHandler<i32>>` | `None` | Fires with the desired highlight index. |

<!-- api:end -->

## 无障碍

- 用 `title` 给表面命名：它成为弹窗的 `aria-label`，在抽屉上它既是标题也是无障碍名称。没有标题的面板就是无名的层。
- 抽屉分支是一个真对话框：`role="dialog"`、`aria-modal="true"`、`tabindex="-1"`、一个抓手，以及一个由本地化「Close」命名的 ✕。弹窗分支自己没有 `role`——行被期望携带语义。Vue 把 `keydown` 转发给所有者，好让它的选项模型提供 `aria-selected` / listbox 角色；Rust 镜像渲染 `div.hk-select-option` 标记，把角色留给宿主自己的包裹层。
- Escape 关闭一层并消费这个键（`select_panel_key_action` → `CloseAndConsume`），所以承载该面板的对话框保住自己的 Escape。方向键环绕；Enter 只提交可提交的行；其他所有键都被转发。
- 面板必须持有焦点，它的键才到得了，而 Vue 的抽屉在打开时自己聚焦。Rust 镜像不这样——宿主把焦点移进去，并在关闭时还回去。
- 行用**仅存在**的属性标记状态：`data-highlighted`、`data-checked`、`data-disabled` 要么存在（`="true"`）要么缺席，永远不会是 `="false"`，因为一个序列化出来的 `"false"` 仍然会匹配 `[data-*]` 选择器。把它们当布尔值读，不要当字符串。
- 把搜索框放进 `pinnedHeader`，别放进滚动内容里：否则第一次滑动就会把筛选器（连同它的焦点环）从抽屉上滚走。
- `[D]` Vue 在手机抽屉上跑一个重复标题过滤器（`.hk-sheet-dup-title` 会藏起那些一开场就复读面板标题的内容）。Rust 镜像只渲染行、从不扫描；那个类名作为钩子留给自己放标记的宿主。

## 相关组件

- [PopupSelect](./popup-select.md)——与本面板并列搭建的、触发器加列表的控件。
- [Popover](./popover.md)——通用的锚定表面，当内容没有选项模型时。
- [ContextMenuProvider](./context-menu-provider.md)——这块画布上以指针锚定的菜单。
- [Select](./select.md)——本表面当初从中提取出来的那个标准字段。
