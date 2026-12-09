---
title: 箭頭
icon: arrow-right
component:
  layer: layer1
  group: typography
  order: 80
  rust: Arrow
---

# Arrow 箭頭

`Arrow` 是僅限 Rust 的方向指示器：一個字形——lucide 的雪佛龍標記——放在被方向類別旋轉的 span 裡，所以收合的插入符、展開的插入符與「前往」標記，都是同一個元件在四種 `transform` 值下的樣子。它不帶狀態、不帶事件；它是字形，不是展開控制。

本頁記載的是一個 **Rust crate 原生元件（鏡像之前的原件）**。`Arrow` 在元件頁存在之前就落腳在 Rust crate 裡，今天仍被活元件內部組合：活的 `Menu` 把它畫成子選單標題上的箭頭，`TreeNodeArrow`——樹節點的展開/收合箭頭——只是它外面的一層薄殼。設計系統沒有它的 Vue 對應件——`packages/vue/src` 沒有 `HkArrow`，所以 Vue barrel 裡沒有任何東西匯出它，其他頁所描述的共用樣式表鏡像在這裡也沒有對應。記載這個元件，是為了讓這些呼叫方與 Rust 宿主能繼續使用它；請把它的形狀當成已凍結，新表面也不要把它當成新指示器的既定樣式。

- 最接近的替代品是宿主自己旋轉的圖示字形：經由 `Icon` 使用 `MdiIcon::ArrowRight`（或 `MdiIcon::ChevronRight`），外面套一個 `style` 帶旋轉的包裝。
- 每個方向都是同一個雪佛龍：`Direction` 從不改變畫哪個標記，只改變套在包裝上的旋轉——`Right` 是 `0deg`、`Down` 是 `90deg`、`Up` 是 `-90deg`、`Left` 是 `180deg`。所以在這裡雪佛龍與箭頭不是兩種外觀。
- 用來切換樹節點子節點的雪佛龍是那棵樹的事，不是這個原子的事：這個原子沒有展開狀態，也沒有點擊處理器。

## 匯入

```rust
use hikari_components::*;          // Arrow, ArrowDirection
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

`Arrow` 是普通函式 `Arrow(ArrowProps { … })`；在 `rsx!` 裡元素形式是 `Arrow { … }`，每個 prop 都可以省略。它沒有子節點：當成子節點傳進去的東西不會被渲染。

## 方向

`direction` 是 `Right`（預設）、`Down`、`Up` 與 `Left` 之一，由包裝 span 上的旋轉類別承載。因為基礎標記朝右，`Right` 是不旋轉的情形，其餘三個是同一字形分別轉四分之一、負四分之一與一半。

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;gap:8px",
        span { "Collapsed" }
        Arrow { direction: ArrowDirection::Right, size: 16 }
        span { "Expanded" }
        Arrow { direction: ArrowDirection::Down, size: 16 }
        Arrow { direction: ArrowDirection::Up, size: 16 }
        Arrow { direction: ArrowDirection::Left, size: 16 }
    }
}
```

## 尺寸

`size` 是 `u32`，預設 `16`。只有 `14`、`16` 與 `20` 有自己的尺寸類別；**任何其他數字仍會給字形定尺寸**（圖示就以那麼多像素畫出），但包裝 span 拿不到寬度或高度類別，於是他佔的盒子就不再與標記相符。請傳三個級距之一，而不是任意數字；若做不到，請檢查版面。

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;gap:12px",
        Arrow { direction: ArrowDirection::Right, size: 14 }
        Arrow { direction: ArrowDirection::Right, size: 16 }
        Arrow { direction: ArrowDirection::Right, size: 20 }
    }
}
```

## 裝飾與逃生口

這個標記是裝飾，而樣式表正好有為此準備的工具：`hk-hidden` 設定 `display: none`，宿主就是這樣丟掉箭頭而不卸載區塊。`class` 接在元件自己的方向與尺寸類別之後，所以同特異度的宿主規則可以覆寫旋轉。

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;gap:12px",
        Arrow { direction: ArrowDirection::Right, size: 16 }
        Arrow { direction: ArrowDirection::Right, size: 16, class: "hk-hidden".to_string() }
    }
}
```

<!-- api:start -->
## API

### Rust

**屬性** — `Arrow`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `direction` | `ArrowDirection` | `ArrowDirection::Right` | — |
| `size` | `u32` | `16` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## 無障礙

- 這個標記是裝飾：字形是 span 裡的圖示，而元件不設 `aria-hidden`、不設 `role`，也沒有標籤。當箭頭是唯一告訴讀者接下來會發生什麼的東西時（展開插入符、「下一項」提示），請把意義放進旁邊的文字，或隱藏箭頭並為控制項命名。
- 這個 span 不可互動、不可聚焦，所以它不在 Tab 順序裡增加停靠點，也不是點擊目標；切換東西的控制項是宿主的按鈕，而箭頭是它的裝飾。
- 旋轉是 CSS `transform`。樣式表沒有為它附過渡（曾有的那個是刻意註解掉的，好讓標記周圍的光暈不會讓它動起來），所以方向變更是瞬間完成的——在 `prefers-reduced-motion` 下沒有東西要尊重。
- 尺寸直接傳給字形，所以遠低於 `14` 的 `size` 會把標記縮到低於任何舒適的目標；若箭頭承擔任務，請讓它維持在三個具名級距之一。

## 相關元件

- [HkQuote](./quote.md) —— 引用文區塊；它的強調條是系統另一個行內方向標記。
- [HkKbd](./kbd.md) —— 鍵帽原子，給與箭頭搭配的快捷鍵。
