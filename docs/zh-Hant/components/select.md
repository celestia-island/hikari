---
title: Select 下拉選擇
icon: square-chevron-down
component:
  layer: layer1
  group: choice-controls
  order: 50
  vue: HkSelect
  rust: Select
---

# Select 下拉選擇

`HkSelect` 是下拉選擇欄位：一個說明、一顆顯示所選選項標籤（什麼都沒選時顯示佔位）的觸發按鈕與一個雪佛龍，以及——開啟之後——選項清單。桌機上清單是錨定彈出層；768px 以下改為底部底板。當一個值要從固定有序清單中取出、而完整集合長到無法一次顯示時用它。

- 幾個都放得進頁面的選項，每個一個控制項更好：[HkRadio](./radio.md) 用於單選，[HkCheckbox](./checkbox.md) 用於多選。
- 開關決定是 [HkSwitch](./switch.md)，而連續軌道上的值是 [HkSlider](./slider.md)——兩者都不開表面就說出自己的狀態。
- 邊打字邊縮小清單的篩選欄位是 [HkSearchInput](./search-input.md)。

## 匯入

```tsx
import { HkSelect } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Select, SelectOption, SelectPanelPlacement
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon, EventHandler
```

Rust 形態是普通函式 `Select(SelectProps { … })`。在 `rsx!` 裡每個 prop 都可以省略，而省略的 prop 取預設值。Vue 形態是受控的（`modelValue` + `update:modelValue`）；Rust 形態是靜止的，所以它的範例傳欄位所持有的值。兩種形態都把揭露狀態——以及 Rust 裡的高亮列——留在元件外；見[開啟與高亮](#opening-and-highlighting)。

## 選項與狀態

`options` 是清單：每個條目帶 `value`（被發出的東西）、`label`（列與觸發器所讀的）與選填的 `disabled`。觸發器顯示匹配 `modelValue` 之選項的標籤；沒東西匹配時顯示原始值，而 `modelValue` 為空時 `placeholder` 頂替。`label` 繪出說明，`required` 附加 `*` 標記，`error` 把觸發器變紅並在它下方印一行，而 `disabled` 把整個欄位變灰並移出 Tab 順序。

面板不在快照裡：本頁的螢幕截圖只展示下面每個舞台的觸發器，關閉的。下一節的第一個舞台改為展示開啟的彈出層——靜止圖不能按按鈕，所以那個範例在欄位掛載後自己按一次觸發器。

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

## 開啟的表面

按觸發器切換表面。桌機上是錨在觸發器上的彈出層，`placement` 決定側與對齊——`bottom-start`（預設）、`bottom-center`、`bottom-end`、`top-start`、`top-center`、`top-end`——而 `top-*` 值向上長，那是釘在視窗區底部的欄位所需要的。768px 以下同一清單停靠成帶抓取條、標題與 ✕ 的底部底板，不論 `placement` 說什麼。`panelTitle` 為開啟的表面命名而不在欄位自身上畫說明，所以由標題列命名的欄位仍以名稱註冊表面。

Vue 範例在掛載後自按觸發器，那是靜止圖展示開啟面板的唯一方式：彈出層錨在欄位上，列出同樣的選項並標記當前那個，而每一列是純 `div`——在活頁面上按觸發器切換表面。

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

## 開啟與高亮

在 Vue 揭露是內部的：元件擁有 `isOpen`，按觸發器翻轉它。Rust 鏡像沒有逐實例狀態可持有，所以那裡同一個旗標是一對 prop——`open` + `on_open_change`，它回報觸發器按壓、列提交、Escape 或欄位外點擊所請求的狀態，而宿主寫回。Vue 呼叫方從 `update:modelValue` 讀所選值；它不需要綁 `open`。

高亮是第二對，也是兩種形態唯一的真實差異。Vue 把 `highlightedIndex` 留在本機 ref，面板開啟時以當前選取種下它，並用方向鍵與指標移動它。Rust 鏡像沒有逐實例狀態可持有，所以索引是 `highlighted_index` + `on_highlight_change`：宿主儲存它並傳回，而列從宿主最後記錄的東西繪出 `data-highlighted`。桌機彈出層上，列也經由同一通道回報指標懸停。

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

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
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

| 事件 | 負載 |
| --- | --- |
| `update:modelValue` | `string` |

### Rust

**屬性** — `Select`

| 屬性 | 類型 | 預設值 | 說明 |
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

## 無障礙

- 觸發器是真的 `<button type="button">`：Enter 與 Space 開啟欄位，方向鍵步進高亮，Enter 提交高亮列——停用的列默默拒絕提交。
- Escape 關閉開著的面板並停止傳播，所以一次按壓永不把下拉與它所在的對話框一起關掉。關閉的欄位讓 Escape 通過給它的宿主。
- `required` 繪成說明上的 `*` 標記，而不是 `aria-required` 屬性；若輔助技術必須聽到那個要求，請在周圍文案裡也說一次。
- 說明是沒有 `for` 的純 `<label>`（兩種形態皆是），而觸發器不帶 `aria-labelledby`。請讓欄位名稱簡短，並在欄位自己的說明住在列頁首時於表面標題（`panelTitle`）重複它。
- 開啟的表面從 `panelTitle`（或 `label`）取 `aria-label`；手機底板是帶 `aria-modal` 的 `role="dialog"`，所以螢幕閱讀器播報清單而不是觸發器的狀態。
- 列不是原生控制項：請從你傳的標籤讀出它的狀態，而不是從選取可負擔性。

## 相關元件

- [HkRadio](./radio.md) —— 從短清單挑一個，全部選項可見。
- [HkCheckbox](./checkbox.md) —— 好幾個不需表面的選取。
- [HkSwitch](./switch.md) —— 不佔空間的開關狀態。
- [HkSlider](./slider.md) —— 沿連續軌道的值。
- [HkSearchInput](./search-input.md) —— 邊打字邊篩選清單的欄位。
- [HkFormField](./form-field.md) —— 說明、控制項與其訊息行的共用包裝。
