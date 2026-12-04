---
title: Search 搜尋
icon: text-search
component:
  layer: layer1
  group: text-inputs
  order: 180
  rust: Search
---

# Search 搜尋

`Search` 是一個舊版遷移表面：帶框的搜尋欄位，左邊放大鏡、尾端動作，以及你交給它的查詢所用的建議下拉。它擁有自己的文字、以子字串篩選建議，並從傳送門開啟下拉，好讓面板不被欄位容器裁掉。它們是為既有頁面保留的舊版遷移表面；新程式碼應該偏好 [SearchInput](./search-input.md)，那個把建議面板留給宿主的裸搜尋欄位。

- 遷移已經使用這種形狀的頁面時用它：一個篩選自己建議清單、並在聚焦時開啟傳送門面板的搜尋框。
- 欄位不受控——它儲存被打的字——而每次按鍵都回報給 `on_search`，所以宿主也能外部篩選。
- 單純的搜尋框，[SearchInput](./search-input.md) 附同樣的前導字形與清除可負擔性，但沒有下拉。

## 匯入

```rust
use hikari_components::*;          // Search
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust 形態是普通函式 `Search(SearchProps { … })`。在 `rsx!` 裡除了三個必填的——`value`、`placeholder` 與 `suggestions`——每個 prop 都可以省略。下面的範例省略了頁面剛剛展示的匯入。

## 值、佔位與建議

`value` 種下欄位、`placeholder` 在空時標示它，而 `suggestions` 是查詢池。建議以子字串、不分大小寫地對著欄位當前持有的內容篩選；欄位為空時下拉保持關閉（而池完全不顯示）。快照不能開下拉——它靠聚焦開啟——所以範例展示靜止的欄位。

```hikari rust
let entries = use_signal(Vec::new);
provide_context(crate::portal::PortalContext {
    entries: entries.inner().clone(),
    add_entry: Callback::new(|_entry: crate::portal::PortalEntry| {}),
    remove_entry: Callback::new(|_id: String| {}),
    clear_all: Callback::new(|_unit: ()| {}),
});
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px;max-width:28rem",
        Search {
            value: "".to_string(),
            placeholder: "Search documents".to_string(),
            suggestions: vec!["Rust".to_string(), "Ruby".to_string(), "Python".to_string()],
        }
        Search {
            value: "ru".to_string(),
            placeholder: "Search documents".to_string(),
            suggestions: vec!["Rust".to_string(), "Ruby".to_string(), "Python".to_string()],
        }
        Search {
            value: "".to_string(),
            placeholder: "Disabled".to_string(),
            suggestions: vec!["Rust".to_string(), "Ruby".to_string()],
            disabled: true,
        }
    }
}
```

## 尾端動作：清除、提交、載入

尾端插槽永遠正好持有一個控制項。欄位有文字且啟用時它是清除按鈕（`allow_clear`，預設開）；欄位為空時它是提交箭頭，把值回報給 `on_search`；`loading` 設著時它是轉圈字形而兩個動作都退位；而 `allow_clear` 關掉時，非空欄位也保留提交箭頭。

```hikari rust
let entries = use_signal(Vec::new);
provide_context(crate::portal::PortalContext {
    entries: entries.inner().clone(),
    add_entry: Callback::new(|_entry: crate::portal::PortalEntry| {}),
    remove_entry: Callback::new(|_id: String| {}),
    clear_all: Callback::new(|_unit: ()| {}),
});
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px;max-width:28rem",
        Search {
            value: "rust".to_string(),
            placeholder: "Search documents".to_string(),
            suggestions: vec!["Rust".to_string()],
        }
        Search {
            value: "python".to_string(),
            placeholder: "Tap the arrow to submit".to_string(),
            suggestions: vec!["Rust".to_string()],
            allow_clear: false,
        }
        Search {
            value: "rust".to_string(),
            placeholder: "Loading".to_string(),
            suggestions: vec!["Rust".to_string()],
            loading: true,
        }
    }
}
```

## 回報查詢與選取

`on_search` 在每次按鍵、按提交箭頭、以及在下拉裡點建議時以整個欄位值（或該建議）觸發；`on_suggestion_click` 在它之前以同一個建議觸發，而 `on_clear` 在清除按鈕清空欄位時觸發。`glow` 切換欄位的高亮（預設開），而 `class` / `style` 落在外部包裝上。

本頁的範例在樹之前建出下拉所需的傳送門表面：`Search` 從祖先讀傳送門 context，所以沒有它的裸 `Search` 會 panic。真實宿主改在整頁周圍放一個傳送門提供者；下面的片段是快照所用的最小替代品。

```hikari rust
let entries = use_signal(Vec::new);
provide_context(crate::portal::PortalContext {
    entries: entries.inner().clone(),
    add_entry: Callback::new(|_entry: crate::portal::PortalEntry| {}),
    remove_entry: Callback::new(|_id: String| {}),
    clear_all: Callback::new(|_unit: ()| {}),
});
rsx! {
    div { style: "max-width:28rem",
        Search {
            value: "ru".to_string(),
            placeholder: "Search documents".to_string(),
            suggestions: vec!["Rust".to_string(), "Ruby".to_string(), "Python".to_string()],
            on_search: EventHandler::new(|_query: String| {}),
            on_clear: Some(EventHandler::new(|_unit: ()| {})),
            on_suggestion_click: Some(EventHandler::new(|_suggestion: String| {})),
            allow_clear: true,
            glow: false,
            class: "host-search".to_string(),
            style: "max-width:20rem".to_string(),
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**屬性** — `Search`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `value` | `String` | `""` | — |
| `placeholder` | `String` | `""` | — |
| `disabled` | `bool` | `false` | — |
| `loading` | `bool` | `false` | — |
| `allow_clear` | `bool` | `true` | — |
| `suggestions` | `Vec<String>` | `[]` | — |
| `on_search` | `EventHandler<String>` | <code>EventHandler::new(&#124;_&#124; {})</code> | — |
| `on_clear` | `Option<EventHandler<()>>` | `None` | — |
| `on_suggestion_click` | `Option<EventHandler<String>>` | `None` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `glow` | `bool` | `true` | — |

<!-- api:end -->

## 備註

- 欄位不受控：它從 `value` 種下並之後保有自己的文字。宿主改 `value` 不會把插入點移回去——請經由 `on_search` 讀欄位，並把 `value` 當初始值。
- 下拉是定位在欄位下方的傳送門條目，所以它逃出欄位自己的溢出；`Search` 要求樹中它之上有傳送門 context，沒有就 panic。下拉在 Escape（欄位持有焦點時）、選取建議、與清除按鈕時關閉。
- 選取建議把欄位設成那個建議，然後把它回報給 `on_suggestion_click`（若有給）與 `on_search`。
- 建議只在欄位有文字時提供，所以空欄位什麼都不開——空狀態的動作是提交箭頭。
- `glow` 切換欄位包裝所帶的高亮預設；那個預設的模糊、強度與顏色由這個元件固定，不是由 props。

## 無障礙

- 欄位是 `<input type="search">`：它帶平台自己的搜尋語意，而 `placeholder` 是唯一的標籤，所以請給頁面可見標籤或它自己的 `aria-label`。
- 尾端清除與提交控制是沒有 `aria-label` 的圖示按鈕；螢幕閱讀器使用者無法從字形分辨它們。動作要緊時，請在可見外觀裡鏡像它。
- 鍵盤：Escape 在欄位持有焦點時關閉建議下拉；Enter 是瀏覽器自己的——元件不攔截它。
- 下拉沒有 listbox 角色，所以它的建議實務上僅限指標；任何要緊的東西請提供等效的可見路徑。

## 相關元件

- [SearchInput](./search-input.md) —— 裸搜尋欄位：前導字形、清除可負擔性，沒有下拉。
- [AutoComplete](./auto-complete.md) —— 下拉是行內而不是在傳送門裡的建議欄位。
- [Input](./input.md) —— 一般文字欄位，帶說明、提示與錯誤行。
