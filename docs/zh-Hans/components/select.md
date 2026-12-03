---
title: Select 下拉选择
icon: square-chevron-down
component:
  layer: layer1
  group: choice-controls
  order: 50
  vue: HkSelect
  rust: Select
---

# Select 下拉选择

`HkSelect` 是下拉选择字段：一个标题、一个显示所选选项文案（未选择时显示占位文案）并带箭头的触发按钮，以及点开后的选项列表。桌面端列表是指向触发按钮的弹出面板；窗口窄于 768px 时改为底部弹出面板（sheet）。当一个值来自一段固定有序的列表、而整份列表又长到无法一次显示时，用它。

- 选项不多、能一次铺在页面上的场合，一处一个控件更好：单选用 [HkRadio](./radio.md)，多选用 [HkCheckbox](./checkbox.md)。
- 开 / 关的判断用 [HkSwitch](./switch.md)，连续轨道上的取值用 [HkSlider](./slider.md)——两者都不需要展开一层面板就能读出状态。
- 边输入边缩小列表的过滤字段用 [HkSearchInput](./search-input.md)。

## 导入

```tsx
import { HkSelect } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Select, SelectOption, SelectPanelPlacement
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon, EventHandler
```

Rust 一侧是普通函数 `Select(SelectProps { … })`。在 `rsx!` 里每个 prop 都可以省略——省略即取默认值。Vue 一侧是受控组件（`modelValue` + `update:modelValue`）；Rust 一侧是静态快照，所以示例直接传入字段当时持有的值。Vue 一侧自己持有展开状态；Rust 一侧连展开状态和高亮行都在组件之外，见[展开与高亮](#展开与高亮)。

## 选项与状态

`options` 就是选项列表：每一项带 `value`（真正发出的值）、`label`（行内与触发按钮上显示的文字）和可选的 `disabled`。触发按钮显示与 `modelValue` 匹配的那一项的文案；没有匹配时显示原始值，`modelValue` 为空时显示 `placeholder`。`label` 画标题，`required` 追加 `*` 标记，`error` 把触发按钮变红并在下方打一行信息，`disabled` 让整个字段变灰并把它移出 Tab 顺序。

面板不在快照里：截图只拍到下方每一阶段的触发按钮，且都是收起态。下一节的第一阶段才展示展开的弹出面板——静态快照没法按按钮，所以那个示例在字段挂载后自己按了一下触发按钮。

```hikari tsx
import { HkSelect } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "320px" };
const options = [
  { value: "ts", label: "TypeScript" },
  { value: "rust", label: "Rust" },
  { value: "go", label: "Go", disabled: true },
];

export default () => (
  <div style={column}>
    <HkSelect label="Language" required options={options} modelValue="rust" />
    <HkSelect label="Language" options={options} placeholder="Pick a language" />
    <HkSelect
      label="Language"
      options={options}
      modelValue="go"
      error="This language is not enabled for the project."
    />
    <HkSelect label="Language" options={options} modelValue="rust" disabled />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:320px",
        Select {
            label: Some("Language".to_string()),
            required: true,
            model_value: "rust".to_string(),
            options: vec![
                SelectOption {
                    value: "ts".to_string(),
                    label: "TypeScript".to_string(),
                    ..Default::default()
                },
                SelectOption {
                    value: "rust".to_string(),
                    label: "Rust".to_string(),
                    ..Default::default()
                },
                SelectOption {
                    value: "go".to_string(),
                    label: "Go".to_string(),
                    disabled: true,
                },
            ],
        }
        Select {
            label: Some("Language".to_string()),
            placeholder: "Pick a language".to_string(),
            options: vec![SelectOption {
                value: "ts".to_string(),
                label: "TypeScript".to_string(),
                ..Default::default()
            }],
        }
        Select {
            label: Some("Language".to_string()),
            model_value: "go".to_string(),
            error: Some("This language is not enabled for the project.".to_string()),
            options: vec![SelectOption {
                value: "go".to_string(),
                label: "Go".to_string(),
                disabled: true,
            }],
        }
        Select {
            label: Some("Language".to_string()),
            model_value: "rust".to_string(),
            disabled: true,
            options: vec![SelectOption {
                value: "rust".to_string(),
                label: "Rust".to_string(),
                ..Default::default()
            }],
        }
    }
}
```

## 展开的面板

按下触发按钮即切换面板。桌面端它是一块指向触发按钮的弹出面板，`placement` 决定它落在哪一侧、怎样对齐——`bottom-start`（默认）、`bottom-center`、`bottom-end`、`top-start`、`top-center`、`top-end`；`top-*` 系列向上生长，正是贴在视口底部的字段需要的。窗口窄于 768px 时同一份列表改为底部弹出面板，带抓取条、标题和 ✕，与 `placement` 无关。`panelTitle` 只给展开的面板起名，不在字段上再画一个标题，所以字段本身由周围带标题的行来命名时，面板仍然有名字。

上面的 Vue 示例在挂载后自己按了一下触发按钮，这是静态页唯一能展示展开面板的办法：弹出面板锚在字段下方，列出同样的选项并标出当前值，每一行都是普通 `div`——在实况页面上按触发按钮即可收起 / 展开。

```hikari tsx
import { defineComponent, type VNode } from "vue";
import { HkSelect } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "320px" };
const options = [
  { value: "active", label: "Active" },
  { value: "paused", label: "Paused" },
  { value: "archived", label: "Archived" },
];

export default defineComponent({
  setup() {
    // HkSelect keeps its disclosure state in a local ref and takes no `open`
    // prop, so a snapshot of the opened panel is taken by pressing the
    // trigger once, after the field mounts.
    const openOnMount = (vnode: VNode) => {
      const root = vnode.el as HTMLElement | null;
      const trigger = root?.querySelector(".hk-select-trigger");
      (trigger as HTMLButtonElement | null)?.click();
    };

    return () => (
      <div style={column}>
        <HkSelect
          label="Status"
          options={options}
          modelValue="paused"
          placement="bottom-start"
          onVnodeMounted={openOnMount}
        />
        <HkSelect
          label="Sort by"
          options={options}
          placeholder="Not sorted"
          panelTitle="Sort the result by"
          placement="top-start"
        />
      </div>
    );
  },
});
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:320px",
        Select {
            label: Some("Status".to_string()),
            model_value: "paused".to_string(),
            open: true,
            highlighted_index: 1,
            placement: SelectPanelPlacement::BottomStart,
            anchor: Some(PopoverAnchorRect {
                x: 16.0,
                y: 40.0,
                width: 288.0,
                height: 40.0,
            }),
            options: vec![
                SelectOption {
                    value: "active".to_string(),
                    label: "Active".to_string(),
                    ..Default::default()
                },
                SelectOption {
                    value: "paused".to_string(),
                    label: "Paused".to_string(),
                    ..Default::default()
                },
                SelectOption {
                    value: "archived".to_string(),
                    label: "Archived".to_string(),
                    ..Default::default()
                },
            ],
        }
        Select {
            label: Some("Sort by".to_string()),
            placeholder: "Not sorted".to_string(),
            panel_title: Some("Sort the result by".to_string()),
            placement: SelectPanelPlacement::TopStart,
            options: vec![SelectOption {
                value: "active".to_string(),
                label: "Active".to_string(),
                ..Default::default()
            }],
        }
    }
}
```

## 展开与高亮

展开状态在 Vue 里是组件自己的：组件持有 `isOpen`，按一下触发按钮就翻转。Rust 镜像没有可以存放逐实例状态的地方，所以那里的同一个开关变成了 prop 对——`open` + `on_open_change`，它报告请求的状态（按下触发按钮、提交某一行、按 Escape、或在字段外点击），由宿主写回 `open`。Vue 调用方从 `update:modelValue` 读选中的值，不需要绑 `open`。

高亮是第二对，也是两种形态之间真正的差异。Vue 把 `highlightedIndex` 放在局部 ref 里，面板打开时用当前选中项给它播种，之后由方向键与指针移动它。Rust 镜像没有逐实例状态可放，所以索引是 `highlighted_index` + `on_highlight_change`：宿主存下它再传回来，行上的 `data-highlighted` 画的永远是宿主最后记下的值。桌面弹出面板上，行的指针悬停也走同一条通道。

```hikari tsx
import { defineComponent, ref, watch, type VNode } from "vue";
import { HkSelect } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "320px" };
const options = [
  { value: "draft", label: "Draft" },
  { value: "review", label: "In review" },
  { value: "live", label: "Live" },
];

export default defineComponent({
  setup() {
    const stage = ref("live");
    const picked = ref<string[]>([]);
    watch(stage, (value) => picked.value.push(value));

    // The same one-press mount hook: the panel has to be open for the
    // controlled `update:modelValue` to be observable in a still.
    const openOnce = (vnode: VNode) => {
      const root = vnode.el as HTMLElement | null;
      const trigger = root?.querySelector(".hk-select-trigger");
      (trigger as HTMLButtonElement | null)?.click();
    };

    return () => (
      <div style={column}>
        <HkSelect
          label="Stage"
          options={options}
          modelValue={stage.value}
          onUpdate:modelValue={(value: string) => {
            stage.value = value;
          }}
          onVnodeMounted={openOnce}
        />
        <p>Picked so far: {picked.value.length === 0 ? "none" : picked.value.join(" → ")}</p>
      </div>
    );
  },
});
```

```hikari rust
// The three controlled values the field reports back: the open flag, the
// highlighted row and the chosen value. Each callback owns its own handle,
// so every one is cloned before it moves into the closure.
let stage_open = use_signal(|| false);
let stage_highlight = use_signal(|| 1_i32);
let stage_value = use_signal(|| "live".to_string());
let open_sink = stage_open.clone();
let open_close_sink = stage_open.clone();
let highlight_sink = stage_highlight.clone();
let value_sink = stage_value.clone();
rsx! {
    Select {
        label: Some("Stage".to_string()),
        model_value: stage_value.read(),
        open: stage_open.read(),
        highlighted_index: stage_highlight.read(),
        on_open_change: Some(event_handler(move |open: bool| open_sink.set(open))),
        on_highlight_change: Some(event_handler(move |index: i32| highlight_sink.set(index))),
        on_value_change: Some(event_handler(move |value: String| {
            value_sink.set(value);
            open_close_sink.set(false);
        })),
        options: vec![
            SelectOption {
                value: "draft".to_string(),
                label: "Draft".to_string(),
                ..Default::default()
            },
            SelectOption {
                value: "review".to_string(),
                label: "In review".to_string(),
                ..Default::default()
            },
            SelectOption {
                value: "live".to_string(),
                label: "Live".to_string(),
                ..Default::default()
            },
        ],
    }
}
```

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `label` | `String` | `undefined` | — |
| `panelTitle` | `String` | `undefined` | — |
| `placeholder` | `String` | `""` | — |
| `error` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `required` | `Boolean` | `false` | — |
| `options` | `Array as PropType<HkSelectOption[]>` | `() => [] as HkSelectOption[]` | — |
| `placement` | `String as PropType<SelectPanelPlacement>` | `"bottom-start"` | — |
| `aboveChrome` | `Boolean` | `false` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `update:modelValue` | `string` |

### Rust

**属性** — `Select`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | Vue: `modelValue`, default `""`. |
| `label` | `Option<String>` | `None` | Visible caption above the trigger (Vue: `label`). |
| `panel_title` | `Option<String>` | `None` | Title for the OPENED surface only (mobile sheet heading, popout a11y name). |
| `placeholder` | `String` | `""` | Shown while the model is empty (Vue default `""`). |
| `error` | `Option<String>` | `None` | Error ink + message line (`data-error` on the trigger). |
| `disabled` | `bool` | `false` | — |
| `required` | `bool` | `false` | Appends the `*` marker to the caption (Vue: `required`). |
| `options` | `Vec<SelectOption>` | `[]` | The option model. |
| `placement` | `SelectPanelPlacement` | `SelectPanelPlacement::BottomStart` | Desktop-popout placement (Vue default `"bottom-start"`). |
| `open` | `bool` | `false` | Panel visibility (Vue: the local `isOpen`). |
| `highlighted_index` | `i32` | `-1` | Keyboard/pointer highlight index; `-1` means "none" (Vue: the local `highlightedIndex`). |
| `sheet_on_mobile` | `bool` | `true` | Dock as a bottom sheet below 768px (Vue panel default: `true`). |
| `offset` | `f64` | `4.0` | Gap between the trigger and the popout, in px (Vue panel default 4). |
| `match_anchor_width` | `bool` | `true` | Tie the popout's minimum width to the trigger (Vue panel default true). |
| `anchor` | `Option<SelectAnchorRect>` | `None` | The trigger rect to anchor against. |
| `max_height` | `Option<String>` | `None` | Cap for the DESKTOP POPOUT, as any CSS length (Vue panel `maxHeight`, published through `--hk-select-panel-max-height` on the popout only). |
| `class` | `String` | `""` | — |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: `update:open`). |
| `on_value_change` | `Option<EventHandler<String>>` | `None` | Fires with the chosen option value (Vue: `update:modelValue`). |
| `on_highlight_change` | `Option<EventHandler<i32>>` | `None` | Fires with the desired highlight index (the Rust-side stand-in for Vue's local `highlightedIndex` writes). |
| `native` | `bool` | `false` | Render a native `<select>` instead of the mirrored trigger and popout: the platform's own menu, keyboard and mobile picker, one `<option>` per option, and none of the sheet's classes — `class` and `attrs` land on the element. |
| `attrs` | `Vec<(String, String)>` | `[]` | Attributes set on the native `<select>` by name — `name`, `title`, `data-*`, `aria-*`, test hooks. |

<!-- api:end -->

## 无障碍

- 触发按钮是真的 `<button type="button">`：Enter 与空格展开字段，方向键移动高亮，Enter 提交高亮行——`disabled` 的行会静静地拒绝提交。
- Escape 收起已展开的面板并阻止冒泡，因此一次按键不会同时关掉下拉与它所在的对话框。字段收起时 Escape 照常传给宿主。
- `required` 只是标题上的 `*` 标记，并不落到 `aria-required` 属性上；若读屏必须听到这个要求，请在周围的文案里也说一遍。
- 两种形态里标题都是不带 `for` 的普通 `<label>`，触发按钮也没有 `aria-labelledby`。字段名请写得短，并在字段标题位于行首时用 `panelTitle` 把同一个名字再说给面板。
- 展开的面板从 `panelTitle`（或 `label`）取得 `aria-label`；移动端底部面板是 `role="dialog"` + `aria-modal`，读屏念出的是列表而不是触发按钮的状态。
- 行不是原生控件：它是否被选中，请通过你传入的文案来表达，不要指望选择语义。

## 相关组件

- [HkRadio](./radio.md) — 短列表里选一个，所有选项都可见。
- [HkCheckbox](./checkbox.md) — 选多个，不必展开面板。
- [HkSwitch](./switch.md) — 不占地方的开 / 关状态。
- [HkSlider](./slider.md) — 沿连续轨道取值。
- [HkSearchInput](./search-input.md) — 边输入边筛选列表的字段。
- [HkFormField](./form-field.md) — 标题、控件与信息行共用的外壳。
