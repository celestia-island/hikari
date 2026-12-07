---
title: 連結
icon: link
component:
  layer: layer1
  group: typography
  order: 90
  rust: Link
---

# Link 連結

`Link` 是僅限 Rust 的錨點原子：一個帶 `hk-link` 類別、宿主的 `href`、選填 `target` 與子節點作為文字的 `<a>`——出貨的狀態文法加上懸停底線與偏移、焦點環、按壓狀態與已訪問墨色。它是 crate 命名連結的唯一地方，所以想要屋規格錨點的 Rust 宿主會找它，而不是手寫 `<a>`。

本頁記載的是一個**舊版遷移表面**。`Link` 是那些在元件頁存在之前就落腳在 Rust crate 裡的元件之一，而設計系統沒有它的 Vue 對應件——`packages/vue/src` 沒有 `HkLink`，所以 Vue barrel 裡沒有任何東西匯出它，其他頁所描述的共用樣式表鏡像在這裡也沒有對應。記載這個元件，是為了讓 Rust 宿主能繼續使用它，也為了讓最終的替代品有一個明確的契約可以遷移；請把它的形狀當成已凍結，而不是新連結的既定樣式。

- 最接近的替代品是原生 `<a>` 元素：`a { href: "https://example.com", class: "hk-link", "Read the handbook" }` 以標準元素語意得到這個元件的外觀，而文字旁的 `Icon` 代替前導標記。
- 只有 `href` 與 `target` 從 props 設定；連結常用的其他一切——`rel`、`hreflang`、`download`、`aria-*`——元件都不暴露，所以那些連結是宿主自己的 `<a>`。
- 樣式表的尺寸（`hk-link-xs`…`hk-link-lg`）、顏色（`hk-link-secondary`、`-danger`）、`-underlined`、`-ghost` 與 `-external` 類別背後都沒有 prop：它們只能經由 `class` 傳類別字串到達。

## 匯入

```rust
use hikari_components::*;          // Link, LinkProps
use hikari_components::prelude::*; // rsx!, VNode
```

`Link` 是普通函式 `Link(LinkProps { … })`；在 `rsx!` 裡元素形式是 `Link { … }`，每個 prop 都可以省略——省略的 `href` 渲染 `href="#"`，即指向當前頁面。props DSL 只讀得懂帶括號的 `#[default(expr)]`；等號寫法 `#[default = "#"]` 會被解析成鍵值對並被靜默丟棄——這條連結因此長期對外是 `""`，而原始碼寫著 `"#"`；現在原始碼用巨集讀得懂的形式宣告了這個預設值。請傳你在意的 `String`，並傳子節點——那些就是文字，而樣式表不畫佔位。

<!-- MUT:P1 — 若 props DSL 改為接受 `#[default = expr]`，本句與它宣告的預設值同時失真——渲染出的 `href` 變回 `""`，且 `props_default_form_tests.rs::the_link_renders_its_documented_default_href` 轉紅。MUT:P2 — 上游巨集改為對等號形直接報錯後，MUT:P1 的前提失效，請改寫本句而非刪掉錨點。 -->

## href 與 target

`href` 原樣寫到錨點上；元件既不正規化也不驗證它，所以空字串是指向當前頁面的連結。`target` 為空時省略——空 `target` 等於沒有 `target`，不是 `target="_blank"`。

```hikari rust
rsx! {
    div { style: "display:grid;gap:6px",
        Link { href: "https://example.com/handbook".to_string(), "Read the handbook" }
        Link { href: "https://example.com/changelog".to_string(), target: "_blank".to_string(), "Open the changelog" }
    }
}
```

## 類別鉤子

`class` 接在 `hk-link` 之後，`style` 寫到錨點上。樣式表提供元件自己從不設定的修飾類別，所以想要加底線連結、安靜連結或破壞性連結的宿主，傳類別名而不是 prop。

```hikari rust
rsx! {
    div { style: "display:grid;gap:6px",
        Link { href: "https://example.com/a".to_string(), class: "hk-link-underlined".to_string(), "Always underlined" }
        Link { href: "https://example.com/b".to_string(), class: "hk-link-ghost".to_string(), "Underlines on hover" }
        Link { href: "https://example.com/c".to_string(), class: "hk-link-danger".to_string(), "Destructive action" }
    }
}
```

## 行內位置

錨點是 `display: inline-flex`，所以它在散文裡像行內盒——而像行內 flex 盒一樣，它保有自己的基線與校準，引導句可能把一條多餘的線推到它上面。周圍版面緊湊時，請讓 `Link` 獨立成行，或放在短的 flex 列裡。

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;gap:8px",
        span { "Documentation" }
        Link { href: "https://example.com/docs".to_string(), "Open" }
        span { "Changelog" }
        Link { href: "https://example.com/changelog".to_string(), "Open" }
    }
}
```

<!-- api:start -->
## API

### Rust

**屬性** — `Link`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `href` | `String` | `"#".to_string()` | — |
| `target` | `String` | `""` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## 無障礙

- 名稱來自子節點，而且沒有 `aria-label`；文字在一列裡重複「Open」的連結讀起來是好幾個一模一樣的連結，所以請讓文字說出它去哪裡。
- `target="_blank"` 在沒有 `rel` 的情況下套用：新分頁得不到 `noopener`。元件不暴露 `rel`，所以需要它的外部連結是宿主自己的 `<a>`。
- 樣式表畫 `focus-visible` 外框（`2px`、偏移 `2px`），所以錨點可用鍵盤到達並看得見；按壓狀態也會縮放錨點，而樣式表的 reduced-motion 區塊會關掉它。
- 已訪問狀態有自己的墨色（`--hi-secondary`）——在散文裡有用，對按鈕形狀的連結會誤導。沒有東西向螢幕閱讀器宣告已訪問狀態；顏色是唯一線索。
- `hk-link-underlined` 存在，是因為預設連結懸停前沒有底線：在一段文字裡承重的連結應該傳它，而不是只靠顏色。

## 相關元件

- [Typography](./typography.md) —— 文字原子，用於連結所在的散文。
- [Arrow](./arrow.md) —— 方向指示器，當連結需要在文字後加標記時。
- [HkQuote](./quote.md) —— 引用文區塊，當連結是離開一段陳述訊息的出路時。
