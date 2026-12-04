---
title: NumberSteppers 數字步進器
icon: chevrons-up-down
component:
  layer: layer1
  group: text-inputs
  order: 140
  rust: NumberSteppers
---

# NumberSteppers 數字步進器

`NumberSteppers` 是 hikari 數字欄位在尾端渲染的共用兩鍵步進欄：一疊上、下兩個雪佛龍，隨欄位定尺寸。它是無狀態的——值歸宿主——而它唯一的輸出是一個步進意圖。

- 當你自己建數字欄位、又想要與 crate 自己的數字欄位相同的可負擔性時，掛載它。
- 兩顆按鈕都留在 Tab 順序之外（`tabindex="-1"`）：鍵盤使用者用欄位自己的方向鍵步進，這一欄是指標可負擔性。
- 這個元件的 Vue 原始碼未從套件 barrel 匯出，所以本頁只記載 Rust 形態。

## 匯入

```rust
use hikari_components::*;          // NumberSteppers, NumberInputSize, NumberStepperDirection
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust 形態是普通函式 `NumberSteppers(NumberSteppersProps { … })`。在 `rsx!` 裡每個 prop 都可以省略——省略的 prop 取預設值。

## 尺寸

`size` 以修飾類搭在疊層根上，並與數字欄位自己的級距相符：`NumberInputSize::Small`、`Medium`（預設）與 `Large`。雪佛龍永遠以 14px 繪出；樣式表的逐尺寸規則設定按鈕的盒子。

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { size: NumberInputSize::Small }
            span { "Small" }
        }
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { size: NumberInputSize::Medium }
            span { "Medium" }
        }
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { size: NumberInputSize::Large }
            span { "Large" }
        }
    }
}
```

## 邊界

`can_up` 與 `can_down`（都預設 `true`）說明某個方向是否還有空間。界線關掉的方向把它的按鈕渲染成停用，按它什麼都不發出；欄上的 `disabled` 兩個都變灰。每個方向只讀自己的界線。

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { can_up: false }
            span { "At the maximum" }
        }
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { can_down: false }
            span { "At the minimum" }
        }
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { disabled: true }
            span { "Disabled" }
        }
    }
}
```

## 步進與長按節奏

`on_step` 以 `NumberStepperDirection`——`Up` 或 `Down`——每次點擊觸發一次。按著超過 300 ms 上膛延遲，這一欄每 50 ms 重複；進入重複階段的那次長按會吞掉自己的釋放點擊，所以一次長按送出的步數正好是它 tick 的數量，不多一步。長按也會在某個方向的界線在長按中途失效的那一刻死掉。只有主按鈕會上膛長按，離開按鈕就取消它。

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { on_step: Some(EventHandler::new(|_direction: NumberStepperDirection| {})) }
            span { "Emits up / down" }
        }
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers {
                size: NumberInputSize::Large,
                on_step: Some(EventHandler::new(|_direction: NumberStepperDirection| {})),
            }
            span { "Large, emits up / down" }
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**屬性** — `NumberSteppers`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `can_up` | `bool` | `true` | Vue: `canUp`, default `true`. |
| `can_down` | `bool` | `true` | Vue: `canDown`, default `true`. |
| `disabled` | `bool` | `false` | — |
| `size` | `NumberInputSize` | `NumberInputSize::Medium` | Size step (`hk-number-input-steppers-{size}`), Vue default `md`. |
| `on_step` | `Option<EventHandler<NumberStepperDirection>>` | `None` | Vue: the `step` emit — once per click, once per repeat tick. |
| `class` | `String` | `""` | Vue attribute fallthrough, appended after the fixed class family. |

<!-- api:end -->

## 備註

- 這一欄是受控的：它從不持值，也從不夾限。宿主為值編號、決定某個方向是否還有空間（那就是 `can_up` / `can_down` 的用途），然後重新渲染。
- 兩顆按鈕在 Rust 鏡像裡自己命名（`aria-label="Increase"` / `"Decrease"`）；字形仍是 `aria-hidden`。這是相對 Vue 形態的已記載改進：Vue 的兩顆按鈕沒有標籤（lucide svg 是 `aria-hidden`），所以螢幕閱讀器在那裡播報兩顆無名按鈕。
- 一次只有一個長按活著，因為一個指標只握一顆按鈕。重複步進旗標由兩個方向共用，就像 Vue 形態的逐實例旗標那樣。
- 沒有計時器操作的宿主就單純沒有節奏——點擊仍步進一次，所以可負擔性退化為只能點擊而不是卡住。
- 這個元件的 Vue 原始碼未從套件 barrel 匯出，所以本頁沒有 Vue 標籤。

## 無障礙

- 按鈕是帶明確無障礙名稱的 `<button type="button">`，所以螢幕閱讀器播報一個用途，而不是兩顆無名按鈕。
- 兩顆按鈕都帶 `tabindex="-1"`：鍵盤路徑是欄位自己的上下方向鍵，那是每個宿主都保留的真數字語意。
- 在邊界上的方向渲染原生 `disabled` 屬性，所以輔助技術讀到死路，而不是按壓被默默丟掉。

## 相關元件

- [NumberInput](./number-input.md) —— 裝框的數字欄位，步進欄已經掛好。
- [Input](./input.md) —— 一般文字欄位與數字模式。
- [PasswordSurface](./password-surface.md) —— 另一個帶尾端可負擔性的欄位表面。
