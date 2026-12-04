---
title: AutoComplete 自動補全
icon: whole-word
component:
  layer: layer1
  group: text-inputs
  order: 170
  rust: AutoComplete
---

# AutoComplete 自動補全

`AutoComplete` 是一個舊版遷移表面：一個文字欄位，欄位聚焦時跳出建議下拉層。它在宿主把值餵回去時，以自己的選項做前綴過濾，並透過單一回呼回報每一次選取。這些是為既有頁面保留的舊版遷移表面；新程式碼應該偏好 [Input](./input.md) 搭配宿主自己渲染的建議清單——這個 crate 現在提供的是彈出層由宿主決定的欄位原語，而不是固定的下拉層。

- 遷移一個已經使用這種形狀的頁面時用它：一個受控值、一份純字串清單，以及一個「使用者選了某個東西」的回呼。
- 它的選取語意刻意簡單：回呼在按鍵時與選取時都會觸發，所以宿主可以把它當成「值變了」，並依需要在外部分析篩選。
- 選項是拿整個值的轉小寫形式做前綴比對，所以空的欄位會列出所有選項。

## 匯入

```rust
use hikari_components::*;          // AutoComplete
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust 形態是普通函式 `AutoComplete(AutoCompleteProps { … })`。在 `rsx!` 裡每個 prop 都可以省略——省略的 prop 取它的預設值。下面的範例省略了本頁剛才示範的匯入。

## 值、選項與佔位文字

`value` 是欄位的文字，`options` 是建議池；兩者都是必填 props，而欄位是受控的——宿主儲存 `on_select` 回報的內容並傳回去。可見的建議是目前值作為前綴（不分大小寫）的那些選項，值為空時列出所有選項。下拉層只在欄位開啟且有待選建議時存在。

快照無法開啟下拉層：欄位一開始是關閉的，只有焦點、按鍵或選取才會開啟它。因此範例顯示的是靜止狀態。

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px;max-width:28rem",
        AutoComplete {
            value: "".to_string(),
            options: vec!["Ruby".to_string(), "Rust".to_string(), "Python".to_string(), "Go".to_string()],
            placeholder: "Pick a language".to_string(),
        }
        AutoComplete {
            value: "Ru".to_string(),
            options: vec!["Ruby".to_string(), "Rust".to_string(), "Python".to_string(), "Go".to_string()],
            placeholder: "Pick a language".to_string(),
        }
        AutoComplete {
            value: "".to_string(),
            options: vec!["Ruby".to_string(), "Rust".to_string()],
            placeholder: "Disabled".to_string(),
            disabled: true,
        }
    }
}
```

## 清除

`allow_clear` 會在欄位有文字且啟用時，於欄位尾端渲染一個小的清除按鈕；按下它會透過同一個回呼回報空字串並關閉下拉層。它預設關閉。

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px;max-width:28rem",
        AutoComplete {
            value: "Rust".to_string(),
            options: vec!["Ruby".to_string(), "Rust".to_string(), "Python".to_string()],
            placeholder: "With a clear button".to_string(),
            allow_clear: true,
        }
        AutoComplete {
            value: "".to_string(),
            options: vec!["Ruby".to_string(), "Rust".to_string(), "Python".to_string()],
            placeholder: "No clear button".to_string(),
        }
    }
}
```

## 回報值

`on_select` 是唯一通道：它在每次按鍵時以欄位的整個值觸發，在點擊、對高亮項按 Enter，或按下清除按鈕（以空字串）時以被選的選項觸發。`class` 接在下拉層自己的類別之後，`style` 寫在包裝上、先於它的定位規則。

```hikari rust
rsx! {
    div { style: "max-width:28rem",
        AutoComplete {
            value: "Ru".to_string(),
            options: vec!["Ruby".to_string(), "Rust".to_string(), "Ruff".to_string()],
            placeholder: "Language".to_string(),
            allow_clear: true,
            on_select: EventHandler::new(|_value: String| {}),
            class: "host-dropdown".to_string(),
            style: "max-width:20rem;".to_string(),
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**屬性** — `AutoComplete`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `value` | `String` | `""` | — |
| `options` | `Vec<String>` | `[]` | — |
| `on_select` | `EventHandler<String>` | <code>EventHandler::new(&#124;_: String&#124; {})</code> | — |
| `placeholder` | `String` | `""` | — |
| `disabled` | `bool` | `false` | — |
| `allow_clear` | `bool` | `false` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

<!-- api:end -->

## 備註

- 欄位是受控的：它從不儲存自己顯示的值，宿主必須把每次回報都經由 `value` 餵回去。在它這麼做之前，輸入框會保留使用者打的任何東西——快照顯示的永遠是種下的 `value`。
- `on_select` 是「這個欄位現在該持有的值」，不是「使用者完成了一次選取」——按鍵也會回報。需要明確選取訊號的宿主，把回報值與選項清單比對，或觀察下拉層關閉。
- 鍵盤行為：Down 與 Up 在可見建議之間循環移動高亮，Enter 選取高亮的那個，Escape 關閉下拉層。除了 Enter，它們都不編輯值。
- 下拉層列出的是目前值過濾出來的那些選項；它由失焦、Escape 與任何選取關閉。
- 選項只過濾一次，用的是元件被渲染時的值，所以下拉層跟隨的是宿主傳回來的值——不是欄位裡當下的原始文字。
- `style` 會串接在包裝自己的 `position: relative` 規則之後，所以你在那裡也設定的屬性會被重複，而不是被取代。

## 無障礙

- 欄位只是帶 `placeholder` 的 `<input type="text">`：請給它你自己的可見或程式化標籤，placeholder 不是無障礙名稱。
- 下拉層沒有接成欄位的 combobox：沒有 `role="listbox"`、沒有 `aria-expanded`、也沒有 `aria-activedescendant`，所以鍵盤高亮對螢幕閱讀器是不可見的。請把鍵盤選取當成指標使用者的便利功能。
- 清除按鈕沒有自己的無障礙名稱；當它是清空欄位的唯一方式時，宿主應該提供另一條路。
- 選項是純文字：請保持簡短無歧義，因為沒有別的東西描述它們。

## 相關元件

- [Input](./input.md) —— 目前的文字欄位，帶說明、提示、錯誤行與前後附件插槽。
- [Search](./search.md) —— 帶建議下拉層與傳送門定位面板的搜尋欄位。
- [SearchInput](./search-input.md) —— 裸的搜尋欄位。
