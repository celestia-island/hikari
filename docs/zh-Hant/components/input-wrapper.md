---
title: InputWrapper 輸入包裝器
icon: text-wrap
component:
  layer: layer1
  group: text-inputs
  order: 150
  rust: InputWrapper
---

# InputWrapper 輸入包裝器

`InputWrapper` 是一個舊版遷移表面：一個帶框線的欄位外殼，把呼叫方自己的 input 元素排在左、右兩簇圖示可負擔性之間。它不擁有值、標籤或驗證狀態——它只畫盒子、兩個側簇，以及跟隨 bus 狀態的高亮。這些是為既有頁面保留的舊版遷移表面；新程式碼應該偏好 [Input](./input.md)，它的盒子、說明、提示、錯誤行與附件插槽以當前的樣式表涵蓋同樣範圍。

- 遷移一個已經這樣組欄位的頁面時用它：包裝取一個任意的 `input` 元素，以及兩側任意混合的圖示按鈕與純字形。
- 今天會新做的欄位，請用 [Input](./input.md)；數字欄位請用 [NumberInput](./number-input.md)，它帶同樣的尾端步進欄。
- 高亮是預設捆綁，不是狀態機：`glow`、`glow_blur`、`glow_intensity` 與 `glow_color` 在渲染時固定。

## 匯入

```rust
use hikari_components::*;          // InputWrapper, InputWrapperItem, InputWrapperSize, GlowBlur, GlowColor, GlowIntensity
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, Icon, MdiIcon
```

Rust 形態是普通函式 `InputWrapper(InputWrapperProps { … })`。在 `rsx!` 裡每個 prop 都可以省略——省略的 prop 取預設值。下面的範例省略了本頁剛才示範的匯入。

## 尺寸與狀態

`size` 設定盒階（`InputWrapperSize::Small`、`Medium`——預設——與 `Large`），並連帶設定字形按鈕的盒：24、32 與 40 像素。`disabled` 加上包裝的停用標記、讓它變暗，並停用裡面每個字形按鈕。

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:12px;max-width:28rem",
        InputWrapper {
            left: vec![InputWrapperItem::icon(MdiIcon::Account)],
            input: Some(rsx! { input { placeholder: "Small", style: "border:none;background:transparent;outline:none;width:100%" } }),
            size: InputWrapperSize::Small,
        }
        InputWrapper {
            left: vec![InputWrapperItem::icon(MdiIcon::Account)],
            input: Some(rsx! { input { placeholder: "Medium", style: "border:none;background:transparent;outline:none;width:100%" } }),
        }
        InputWrapper {
            left: vec![InputWrapperItem::icon(MdiIcon::Account)],
            input: Some(rsx! { input { placeholder: "Large", style: "border:none;background:transparent;outline:none;width:100%" } }),
            size: InputWrapperSize::Large,
        }
        InputWrapper {
            left: vec![InputWrapperItem::icon(MdiIcon::Account)],
            input: Some(rsx! { input { placeholder: "Disabled", disabled: true, style: "border:none;background:transparent;outline:none;width:100%" } }),
            disabled: true,
        }
    }
}
```

## 側簇

`left` 與 `right` 是 `InputWrapperItem` 的清單。每個條目是以下之一：

- `InputWrapperItem::icon(icon)` —— 純字形顯示，永遠渲染成帶預設高亮的停用圖示按鈕。
- `InputWrapperItem::button(icon, on_click)` —— 活的圖示按鈕；`button_with_color` 加上墨色，`button_disabled` 把它渲染成死的。
- `InputWrapperItem::custom(element)` —— 你自己的任何節點，例如文字前綴或徽標。

條目保持它們的順序，而一簇只在它有東西時渲染。

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:12px;max-width:28rem",
        InputWrapper {
            left: vec![InputWrapperItem::icon(MdiIcon::Magnify)],
            right: vec![
                InputWrapperItem::button(MdiIcon::Close, EventHandler::new(|_event: MouseEvent| {})),
                InputWrapperItem::custom(rsx! { span { class: "host-badge", "3" } }),
            ],
            input: Some(rsx! { input { placeholder: "With affordances", style: "border:none;background:transparent;outline:none;width:100%" } }),
        }
        InputWrapper {
            left: vec![InputWrapperItem::custom(rsx! { span { class: "host-prefix", "$" } })],
            right: vec![
                InputWrapperItem::button_with_color(MdiIcon::Check, EventHandler::new(|_event: MouseEvent| {}), "var(--hi-color-success-fg)".to_string()),
                InputWrapperItem::button_disabled(MdiIcon::ArrowRight),
            ],
            input: Some(rsx! { input { placeholder: "Amount", style: "border:none;background:transparent;outline:none;width:100%" } }),
        }
    }
}
```

## 高亮

預設盒子帶宿主的預設高亮（`glow: true`）。設 `glow: false` 丟掉它並留下純帶框盒子；否則 `glow_blur`、`glow_intensity` 與 `glow_color` 選預設。`class` 與 `style` 落在盒子上，接在固定類別家族之後。

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:12px;max-width:28rem",
        InputWrapper {
            input: Some(rsx! { input { placeholder: "No highlight", style: "border:none;background:transparent;outline:none;width:100%" } }),
            glow: false,
        }
        InputWrapper {
            input: Some(rsx! { input { placeholder: "Primary, heavy", style: "border:none;background:transparent;outline:none;width:100%" } }),
            glow_blur: GlowBlur::Heavy,
            glow_color: GlowColor::Primary,
            glow_intensity: GlowIntensity::Bright,
        }
        InputWrapper {
            input: Some(rsx! { input { placeholder: "Ghost, light", style: "border:none;background:transparent;outline:none;width:100%" } }),
            glow_blur: GlowBlur::Light,
            glow_color: GlowColor::Ghost,
            glow_intensity: GlowIntensity::Soft,
            style: "max-width:24rem".to_string(),
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**屬性** — `InputWrapper`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `left` | `Vec<InputWrapperItem>` | `[]` | — |
| `right` | `Vec<InputWrapperItem>` | `[]` | — |
| `input` | `Option<Element>` | `None` | — |
| `size` | `InputWrapperSize` | `InputWrapperSize::Medium` | — |
| `disabled` | `bool` | `false` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `glow` | `bool` | `true` | — |
| `glow_blur` | `GlowBlur` | `GlowBlur::Medium` | — |
| `glow_intensity` | `GlowIntensity` | `GlowIntensity::Soft` | — |
| `glow_color` | `GlowColor` | `GlowColor::Ghost` | — |

<!-- api:end -->

## 備註

- 包裝是外殼，不是欄位：它不持有值、不發出變更、也不驗證任何東西。你的欄位顯示的任何狀態都必須住在你作為 `input` 傳入的元素裡。
- 每個條目都渲染成圖示按鈕，包括 `icon` 條目，那些永遠停用，好讓它們讀成只顯示的字形。
- `disabled` 會傳遞：包裝標記自己並停用它所渲染的每個字形按鈕；你傳入的 `input` 元素由你停用。
- `custom` 條目原樣插入，不參與包裝的按鈕語意或尺寸。
- 範例傳他們自己沒有樣式的 `<input>`：包裝不為你交給它的元素設定樣式。

## 無障礙

- 包裝不加自己的語意；欄位的無障礙名稱必須來自你傳入的元素，或包裝外面的說明。
- 圖示按鈕需要名稱：這個表面渲染它的字形按鈕時不帶 `aria-label`，所以依賴螢幕閱讀器的宿主，應該把它的動作包進帶明確標籤的 `custom` 條目，或改用 [Input](./input.md) 的附件插槽。
- `icon` 條目是停用按鈕——它們是帶按鈕角色的裝飾，所以請讓它們遠離意義：真正非互動的字形請偏好 `custom` 元素。
- 包裝上的 `disabled` 讓盒子變暗，但只到達字形按鈕；傳入的 `input` 保持自己的啟用狀態，除非你停用它。

## 相關元件

- [Input](./input.md) —— 當前文字欄位：盒子、說明、提示、錯誤行與附件插槽。
- [NumberInput](./number-input.md) —— 帶尾端步進欄的數字欄位。
- [SearchInput](./search-input.md) —— 裸搜尋欄位。
