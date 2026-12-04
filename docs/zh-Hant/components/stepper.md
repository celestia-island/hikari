---
title: Stepper 步驟條
icon: footprints
component:
  layer: layer2
  group: navigation
  order: 100
  rust: Stepper
  rust_parts: [Steps]
---

# Stepper 步驟條

`Stepper` 是僅限 Rust 的步驟條：`total` 個以連接線串起的編號圓圈，每個步驟的狀態從 `current` 推導——之前的步驟讀作完成，在 `current` 的那個讀作作用中，其餘尚待到來。它是計數，不是清單：這條條不渲染標籤、描述，也不渲染自己的按鈕。

本頁記載一個**舊版遷移表面**。`Stepper` 在元件頁存在之前就落腳在 Rust crate 裡，而 `packages/vue/src` 不附 `HkStepper`——最接近的 Vue 元件是 `HkStepFlow`，它擁有整個精靈（步驟清單加動畫內容體交換）而不是裸條。請把 `Stepper` 的形狀當成已凍結；只需要進度指示的新表面應該自己畫編號列，或需要精靈時用 Vue 的步驟流程。

- 它已棄用的手足 `Steps` 也在此記載：它是一個薄別名，把 `current`、其 `steps` 清單的長度與方向轉發給 `Stepper`，丟掉其他一切；記載於下方「Steps，已棄用的別名」。
- `Stepper` 是進度讀數；每步驟的內容是宿主自己的標記，通常是條旁的 `Section` 或卡片。
- 帶填充軌道的比例是 `ProgressBar`；不是序列位置的單一步驟狀態屬於 `Badge`。

## 匯入

```rust
use hikari_components::*;          // Stepper, StepperDirection
use hikari_components::prelude::*; // StepperProps, rsx!, VNode
```

`Stepper` 是普通函式 `Stepper(StepperProps { … })`。在 `rsx!` 裡每個 prop 都可以省略：`current` 預設 `0`、`total` 預設 `5`、`direction` 預設 `StepperDirection::Horizontal`、`class` 預設 `""`。`StepperProps` 在 prelude 裡；`StepperDirection` 不在，所以指名該列舉的宿主從 `hikari_components` 取——雖然寫在 `rsx!` 裡的列舉值完全不需要匯入。別名也一樣：`StepsProps` 在 prelude 裡，`StepData` / `StepStatus` / `StepsDirection` 不在。

## 水平條

預設方向以 flex 列排開步驟；每個步驟帶一個持其 1 起算索引的 `div.hk-step-number`，而每個步驟（除最後一個）之後畫一條連接線。`current: 0` 與預設 `total` 時，第一個圓是作用中，其他四個是待處理。

```hikari rust
rsx! {
    Stepper { current: 0, total: 5 }
}
```

## 當前步驟與狀態名

`current` 是 `total` 個步驟的零起算索引。元件的類別名從螢幕往回讀：`current` 之前的步驟得到 `hk-step-pending`，在 `current` 的得到 `hk-step-active`，之後的得到 `hk-step-finished`。作用中圓在 builder bundle（`stepper.scss`，帶框主色圓）與編譯好的樣式註冊表（`stepper.rs`，填充主色圓）裡都是被強調的那個；另外兩個色調較安靜，所以類別名是唯一說出圓坐在當前步驟哪一側的東西。

等於或超過 `total` 的索引不匹配任何步驟，所以五步而 `current: 9` 的條看起來與 `current: 5` 的一樣——沒有東西作用中，每個圓都在之後狀態；請在傳之前夾限這個值。

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:480px",
        Stepper { current: 2, total: 5 }
        Stepper { current: 4, total: 5 }
    }
}
```

## 垂直條與宿主類別

`direction: StepperDirection::Vertical` 把條切成直欄，給每個步驟滿寬一列，並把連接線從前一個圓往下畫成位置規線而不是它們之間的線。`class` 接在元件自己的類別之後，所以宿主能重新瞄準一個實例而不必分叉樣式表；沒有 `style` prop。

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        Stepper { current: 1, total: 4 }
        Stepper {
            current: 1,
            total: 4,
            direction: StepperDirection::Vertical,
            class: "host-stepper".to_string(),
        }
    }
}
```

## Steps，已棄用的別名

`Steps` 以前是第二個獨立的步驟條實作，帶自己的逐步驟資料（`StepData`）、自己的方向列舉（`StepsDirection`）與自己的 `StepStatus`。現在它是薄別名：它建一個 `Stepper` 並把 `current`、`total: steps.len()`、方向與 `class` 傳過去，而**忽略計數式條表達不了的一切**——每個條目的 `title`、`description`、`icon` 與 `status`，加上 `StepsProps` 自己的 `style` 與 `on_change`。所以用 `Steps` 畫的條與用該清單長度的 `Stepper` 是同一個畫；頁面想要的標籤屬於條旁。

別名與它的兩個型別都帶 `#[deprecated]` 註記。`#[component]` 巨集只重發函式簽章，所以 `Steps` 自己的註記永不到達 rustc——消費者看到的警告來自已棄用的 `StepsProps` / `StepData` / `StepsDirection` 型別，而每個呼叫都必須建它們。寫進原始碼的移除條件是：一旦沒有東西參照這四項就移除。

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:480px",
        Stepper { current: 1, total: 3 }
        Steps {
            current: 1,
            steps: vec![
                StepData {
                    title: "Draft".to_string(),
                    description: None,
                    icon: None,
                    status: StepStatus::default(),
                    class: String::new(),
                },
                StepData {
                    title: "Review".to_string(),
                    description: None,
                    icon: None,
                    status: StepStatus::default(),
                    class: String::new(),
                },
                StepData {
                    title: "Publish".to_string(),
                    description: None,
                    icon: None,
                    status: StepStatus::default(),
                    class: String::new(),
                },
            ],
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**屬性** — `Stepper`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `current` | `usize` | `0` | — |
| `total` | `usize` | `5` | — |
| `direction` | `StepperDirection` | `StepperDirection::Horizontal` | — |
| `class` | `String` | `""` | — |


**屬性** — `Steps`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `current` | `usize` | `0` | — |
| `direction` | `StepsDirection` | `StepsDirection::Horizontal` | — |
| `steps` | `Vec<StepData>` | `[]` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `on_change` | `Option<Callback<usize, ()>>` | `None` | — |

<!-- api:end -->

## 無障礙

- 條是一串純 `div`：沒有清單、沒有群組角色、沒有名稱。螢幕閱讀器把步驟號讀成散落的文字（「1」、「2」、…），沒有任何提示哪個是當前，所以位置必須在宿主自己的文字裡陳述——條旁一行「Step 2 of 5: Review」是可移植的修法。
- 條裡沒有東西可聚焦，也沒有東西可點擊，所以它不加 Tab 順序停靠點，也不給步驟任何鍵盤路徑。步驟之間的移動是宿主的內容與宿主的關注。
- 狀態只由 `hk-step-*` 類別名與圓的色調承載；沒有圖示也沒有視覺隱藏標籤區分完成與待來，所以顏色是唯一通道——請讓伴隨的散文明確，而不是依賴淡染。
- `Steps` 渲染的正是 `Stepper` 所渲染的條，所以它繼承上面每一點；它接受的逐步驟 `title` / `status` 永不顯示，因此也無法承載意義。

## 相關元件

- `HkStepFlow` —— Vue 精靈：步驟清單加上步驟之間交換的內容體。
- `ProgressBar` —— 單一填充軌道比編號列說得更多時的比例讀數。
- `Section` —— 通常把步驟內容放在條旁的區塊。
- [Layout](./layout.md) —— 舊版頁面框架，當步驟條領著表單頁時。
