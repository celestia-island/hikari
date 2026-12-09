---
title: 標籤（Rust 版）
icon: tag
component:
  layer: layer1
  group: data-display
  order: 50
  rust: Tag
---

# Tag 標籤（Rust 版）

`Tag` 是一個Rust crate 原生元件（鏡像之前的原件）：Rust crate 最初的晶片，一個 `<span>`，從調色板的 `TagClass` 工具取類別，並在設了 `closable` 時渲染帶 12px 關閉字形的裸 `<button>`。它讓既有 Rust 頁面繼續建得起來；新程式碼應該偏好 Vue 晶片 [HkTag](./tag.md)。

- 兩者儘管同名，**不是**彼此的鏡像。`HkTag` 是帶自己樣式表的僅限 Vue 元件，其 × 是標準 16px 圖示按鈕；`Tag` 是這個 Rust 元件，帶 `hi-*` 衍生的類別與訂製關閉按鈕。兩種語言裡同一個名字意味著兩個不同元件。
- 遷移已經渲染這種形狀的 Rust 頁面時用它，而當那頁長出 Vue 面時換到 Vue 晶片的文法。
- 從不被關閉的靜態標籤是 [Badge](./badge.md)——同一個語氣家族，沒有關閉可負擔性。

## 匯入

```rust
use hikari_components::*;          // Tag, TagVariant
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, MouseEvent, Icon, MdiIcon
```

Rust 形態是普通函式 `Tag(TagProps { … })`。在 `rsx!` 裡語氣、關閉旗標、類別與樣式都有預設值，而下面範例每個晶片都明確設語氣——元件自己的預設是 `TagVariant::Default`。

## 變體

六種語氣：`Default`、`Primary`、`Success`、`Warning`、`Danger` 與 `Info`，對映到調色板的 `TagClass` 變體。類別清單也帶版面子工具——inline-flex、置中、小間隙——所以晶片是單元素組合而宿主不必加類別。

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        Tag { variant: TagVariant::Default, "Default" }
        Tag { variant: TagVariant::Primary, "Primary" }
        Tag { variant: TagVariant::Success, "Success" }
        Tag { variant: TagVariant::Warning, "Warning" }
        Tag { variant: TagVariant::Danger, "Danger" }
        Tag { variant: TagVariant::Info, "Info" }
    }
}
```

## 前導字形與宿主類別

晶片的內容是預設插槽，所以字形只是另一個子節點——crate 自己的 `Icon` 以 12px 坐在文字之前。`class` 接在元件自己的類別之後，而 `style` 落在同一個 `<span>`；兩者都是宿主需要一次性淡染或間距而不必新元件時的逃生口。

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        Tag { variant: TagVariant::Primary,
            Icon { icon: MdiIcon::Star, size: 12, class: String::new(), color: String::new() }
            "Starred"
        }
        Tag {
            variant: TagVariant::Info,
            class: "host-tag".to_string(),
            style: "border-radius:9999px".to_string(),
            "Pill"
        }
    }
}
```

## 可關閉

`closable` 附加持 crate 的 `MdiIcon::Close` 字形的 `<button class="hk-tag-close hk-icon-button-16">`。字形本身不帶尺寸：這是標準 16px 圖示按鈕檔位，盒子與字形都來自該族的尺寸階梯（`--hi-icon-button-icon-size: var(--hi-icon-size-xs)`，目前 12px），並隨重設該變數的主題一起移動。那顆按鈕沒有文字也沒有無障礙名稱，而 `Tag` 沒有提供 prop 給它——它渲染的關閉是裸字形按鈕。按壓呼叫 `on_close`；晶片不自己移除，所以清單歸宿主。

處理器在移進閉包之前被複製，因為閉包是 `Fn` 而欄位在裡面被借用——快照不能按按鈕，所以樣本只展示接線。

```hikari rust
let on_close_sink = use_signal(|| 0_u32);
let on_close_handler = on_close_sink.clone();
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        Tag {
            variant: TagVariant::Danger,
            closable: true,
            on_close: Some(event_handler(move |_event: MouseEvent| on_close_sink.set(on_close_handler.read() + 1))),
            "project-atlas"
        }
        Tag { variant: TagVariant::Default, closable: true, "static" }
    }
}
```

<!-- api:start -->
## API

### Rust

**屬性** — `Tag`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `variant` | `TagVariant` | `TagVariant::Default` | — |
| `closable` | `bool` | `false` | — |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## 備註

- 關閉字形由 crate 的 `Icon` 畫出且沒有標 `aria-hidden`；它所坐的按鈕也沒有名稱。實務上請把 × 當成僅限指標，並給周圍那一列到同一動作的鍵盤路徑。
- 晶片的類別來自調色板的工具建構器而不是元件樣式表，所以覆寫 `.hk-tag*` 規則的主題可能到不了它，就像到得了 Vue 晶片那樣。
- `style` 逐字寫到 `<span>`，只在行內樣式自然勝出的地方勝過類別衍生規則——需要為晶片重新上色的宿主寫顏色屬性，不是整條規則。
- Vue 晶片 [HkTag](./tag.md) 是新表面偏好的拼法：它附標準圖示按鈕 ×、`closeLabel`，以及這個元件沒有的 `hk-tag-<size>` 級。

## 無障礙

- 晶片是 `<span>` 且不可聚焦；只有關閉按鈕可達，而它是真 `<button>`，所以 Enter 與 Space 啟動它。
- 關閉按鈕沒有無障礙名稱。它被播報為無名按鈕，所以螢幕閱讀器使用者無法分辨它屬於哪個晶片；若移除要緊，請在晶片之外呈現。
- 語氣只是視覺的——文字承載意義。

## 相關元件

- [HkTag](./tag.md) —— 同名的 Vue 晶片；偏好的拼法，而不是這個元件的鏡像。
- [Badge](./badge.md) —— 靜態語氣編碼標籤。
- [HkCornerBadge](./corner-badge.md) —— 錨在另一元素角落的標記。
