---
title: Comment 評論
icon: message-square
component:
  layer: layer1
  group: data-display
  order: 180
  rust: Comment
---

# Comment 評論

`Comment` 是僅限 Rust 的評論區塊：頁首帶選填的頭像、選填的作者與選填的時間戳，一段文字內容體，選填的動作列與選填的巢狀區塊。它是討論串單一訊息所畫於其中的卡片。

本頁記載的是一個**舊版遷移表面**。`Comment` 是那些在元件頁存在之前就落腳在 Rust crate 裡的元件之一，而設計系統沒有它的 Vue 對應件——`packages/vue/src` 沒有 `HkComment`，所以 Vue barrel 裡沒有任何東西匯出它，其他頁所描述的共用樣式表鏡像在這裡也沒有對應。記載這個元件，是為了讓 Rust 宿主能繼續使用它，也為了讓最終的替代品有一個明確的契約可以遷移；請把它的形狀當成已凍結，而不是新評論介面的既定樣式。

- 這個區塊是靜止的：`content` 是文字，圍繞它的部分（`actions`、`nested`）是宿主建出的元素，所以折疊控制或「載入回覆」觸發器是宿主的標記，不是元件的。它的樣式表寫在 `--hi-*` 變數家族裡，而這裡沒有任何東西把它綁到主題提供者：只接 `--color-*` 家族的宿主上，卡片保留版面，但不會從周圍主題取任何墨色。
- 評論的作者代號通常是 `actions` 裡的 [HkCopyBadge](./copy-badge.md)，而內容體裡引用的數字可以是 [HkPrice](./price.md) 或 [HkShareBar](./share-bar.md)。
- 討論串旁的即時計數（比如滾動的回覆總數）是 [HkRollingNumber](./rolling-number.md)；這個區塊本身不帶數字。

## 匯入

```rust
use hikari_components::*;          // Comment, CommentProps
use hikari_components::prelude::*; // rsx!, VNode
```

`Comment` 是普通函式 `Comment(CommentProps { … })`；在 `rsx!` 裡元素形式是 `Comment { … }`，每個 prop 都可以省略。`content` 是唯一沒有預設值的欄位，而它自己的 `Default` 是空字串，所以省略內容體會渲染一條空的內容列，而不是什麼都沒有。

## 作者、頭像與時間戳

`avatar` 是圖片 URL，會變成 `<img>` 並帶固定 alt 文字「Avatar」；只在存在時渲染。`author` 與 `datetime` 是堆疊在 meta 欄裡的兩個文字 span——元件不解析時間戳，所以請傳已格式化、已本地化的值。沒有頭像時頁首只顯示 meta 欄；作者與時間戳都沒有時頁首是空的一列，所以兩者至少傳一個。

```hikari rust
rsx! {
    Comment {
        avatar: Some("https://example.com/avatars/ada.png".to_string()),
        author: Some("Ada".to_string()),
        datetime: Some("2 hours ago".to_string()),
        content: "The export finished — the totals match the ledger.".to_string(),
    }
}
```

## 內容、動作與巢狀

`content` 在自己的列裡以文字渲染，在詞邊界換行，行高維持 `1.6`。`actions` 是內容體下方渲染的元素插槽——一排按鈕、一個複製徽章、一個連結——而 `nested` 是再下方、在區塊內、內縮並在行首邊緣有線的元素插槽：想有一層回覆，就在那裡掛一個子 `Comment`。再往下的深度是宿主的標記，不是元件的。

`class` 接在容器的類別清單之後，`style` 寫在容器上，所以宿主可以為單一實例設定主題而不必分叉樣式表。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        Comment {
            avatar: Some("https://example.com/avatars/ada.png".to_string()),
            author: Some("Ada".to_string()),
            datetime: Some("2 hours ago".to_string()),
            content: "The export finished — the totals match the ledger.".to_string(),
            actions: Some(rsx! {
                button { "Reply" }
            }),
            nested: Some(rsx! {
                Comment {
                    author: Some("Grace".to_string()),
                    datetime: Some("1 hour ago".to_string()),
                    content: "Re-checked the third page, it agrees.".to_string(),
                }
            }),
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**屬性** — `Comment`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `author` | `Option<String>` | `None` | — |
| `avatar` | `Option<String>` | `None` | — |
| `content` | `String` | `""` | — |
| `datetime` | `Option<String>` | `None` | — |
| `actions` | `Option<Element>` | `None` | — |
| `nested` | `Option<Element>` | `None` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

<!-- api:end -->

## 無障礙

- 結構是沒有標題的：作者是 `<span>` 而不是標題，所以一串評論不會給頁面增加大綱條目。若一則訊息必須是地標，由宿主包住它。
- 頭像是帶固定 alt 文字「Avatar」的 `<img>`——它什麼都沒命名。當頭像是唯一辨識作者的東西時，請把名字也放進 `author`。
- `actions` 與 `nested` 是單純容器：焦點順序、名稱與角色全來自宿主放進去的元素。
- 時間戳是靜態文字；元件從不播報更新。要「有新回覆」的通知，請把即時區域放在宿主，不是這裡。
- 區塊裡沒有任何東西本身可互動，所以它不在 Tab 順序中增加停靠點。

## 相關元件

- [HkCopyBadge](./copy-badge.md) —— 可互動標籤，典型是 `actions` 裡的作者代號。
- [HkShareBar](./share-bar.md) —— 佔比列，當訊息引用了拆解時。
- [HkPrice](./price.md) —— 內容體裡引用的金額數字。
- [HkRollingNumber](./rolling-number.md) —— 討論串旁的即時數字。
- [HkQrCode](./qr-code.md) —— 在訊息裡分享的掃描目標。
