---
title: Logo 標誌
icon: gem
component:
  layer: layer1
  group: typography
  order: 20
  vue: HkLogo
  rust: Logo
---

# Logo 標誌

`HkLogo` 是品牌標記：一個方形、圓角的槽，顯示圖片（`src`）或佔位面容——`alt` 的首字，或（`alt` 為空時）帶 crate 的分層字形的語氣填充方塊。它的尺寸是具名級距（`xs` … `xl`），從不是像素數字，所以頁首、啟動屏與頁腳可以共用一個標記於三種尺度，而不必三份圖片資產。

- 工具列或選單裡的第五個字形是 [HkIcon](./icon.md)；標誌是代表產品本身的那一個標記。
- 導覽回首頁的標誌是 `href`：根變成 `<a>` 並保留同樣的盒子。
- Rust 頁面有**兩個**叫 `Logo` 的元件。本頁是 Vue 標記的鏡像，可經由 `theme::logo::Logo` 到達——下面的樣本以具名匯入寫明。crate 根的 `Logo` 是較舊、不相關的圖片元件，記載於 [Logo (legacy)](./logo-legacy.md)；兩者**不是**彼此的鏡像。

## 匯入

```tsx
import { HkLogo } from "@celestia-island/hikari";
```

```rust
use hikari_components::theme::logo::{Logo, LogoProps, LogoSize};
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, MouseEvent
```

Rust 鏡像是 `theme::logo::Logo`，而從文件包裝到達它需要一條具名匯入。理由：包裝 glob 匯入 crate 根*與* prelude，而兩者都帶 `LogoProps`——crate 根的那個屬於 [Logo (legacy)](./logo-legacy.md)（`basic::image`），prelude 的屬於鏡像。所以那些 glob 之上的裸 `Logo { … }` 會報 `` error[E0659]: `LogoProps` is ambiguous ``；rsx 裡的 `theme::Logo { … }` 以不同方式失敗，因為巨集只接受裸識別字。

解法是具名匯入，它解決歧義並滿足巨集（它從標籤的拼法組出 `<Tag>Props`——`Logo` → `LogoProps`——並找到具名的那個）：

```rust
use hikari_components::theme::logo::{Logo, LogoProps, LogoSize};
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, MouseEvent
```

下面每個 Rust 範例都以那一行開頭。以具名匯入而不是 glob 的應用，永遠不會遇到這個衝突。

不以 glob 匯入 crate 根的應用，元件是：

```rust
use hikari_components::theme::logo::{Logo, LogoProps, LogoSize};
```

Rust 形態是普通函式 `Logo(LogoProps { … })`；`LogoSize` 承載五個級距，不在 prelude。

## 尺寸

五個級距對映到 `sizeMap` 記錄：`xs` = 1.25rem、`sm` = 1.625rem、`md` = 2rem（預設）、`lg` = 3.5rem 與 `xl` = 5rem。級距設定內盒的寬*與*高；佔位保持同樣的方形，所以把圖片換成首字面容的模板永不重排。

Vue 的解析步驟是 `sizeMap[size] ?? sizeMap.md`，所以未知 token（包括空字串）解析成 `md` 而不是缺失的長度。Rust 鏡像以 `LOGO_SIZE_MAP` 帶同樣的記錄，並在 `logo_size_from_str` 裡帶同樣的 `??` 守衛，外加具型別的 `LogoSize` 列舉（`Xs`、`Sm`、`Md`、`Lg`、`Xl`），給偏好編譯期形式的呼叫方。

```hikari tsx
import { HkLogo } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "20px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkLogo size="xs" alt="Celestia" />
    <HkLogo size="sm" alt="Celestia" />
    <HkLogo size="md" alt="Celestia" />
    <HkLogo size="lg" alt="Celestia" />
    <HkLogo size="xl" alt="Celestia" />
  </div>
);
```

```hikari rust
use hikari_components::theme::logo::{Logo, LogoProps, LogoSize};

rsx! {
    div { style: "display:flex;gap:20px;align-items:center;flex-wrap:wrap",
        Logo { alt: "Celestia".to_string(), size: LogoSize::Xs }
        Logo { alt: "Celestia".to_string(), size: LogoSize::Sm }
        Logo { alt: "Celestia".to_string(), size: LogoSize::Md }
        Logo { alt: "Celestia".to_string(), size: LogoSize::Lg }
        Logo { alt: "Celestia".to_string(), size: LogoSize::Xl }
    }
}
```

## 圖片或佔位

有 `src` 時標記是 `<img class="hk-logo-img">`，由 `size` 定尺寸，`alt` 原樣寫入。沒有它時——空的 `src` 算缺席，與 Vue 的真值檢查完全相同——標記是 `<div class="hk-logo-placeholder">`，填以調色板的主色：它顯示 `alt` 首字（轉大寫），或沒有 `alt` 時顯示分層字形。

Rust 鏡像逐位元重現那個分支（`has_src` 是 `src` 非空，所以 `None` 與 `Some("")` 都走佔位面容），包括行內 JSX 字形，它經由 `display:contents` 宿主上的 `dangerous_inner_html` 發出，好讓 SVG 沒有額外盒子。

```hikari tsx
import { HkLogo } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "20px", alignItems: "center", flexWrap: "wrap" };
const mark: CSSProperties = { width: "3.5rem", height: "3.5rem" };

export default () => (
  <div style={row}>
    <HkLogo size="lg" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E" alt="Celestia" />
    <HkLogo size="lg" alt="Celestia" />
    <HkLogo size="lg" />
    <HkLogo size="lg" alt="celestia" />
  </div>
);
```

```hikari rust
use hikari_components::theme::logo::{Logo, LogoProps, LogoSize};

rsx! {
    div { style: "display:flex;gap:20px;align-items:center;flex-wrap:wrap",
        Logo {
            size: LogoSize::Lg,
            src: Some("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E".to_string()),
            alt: "Celestia".to_string(),
        }
        Logo { size: LogoSize::Lg, alt: "Celestia".to_string() }
        Logo { size: LogoSize::Lg }
        Logo { size: LogoSize::Lg, alt: "celestia".to_string() }
    }
}
```

樣本使用行內 `data:` 圖片，所以頁面不需要外部資產。最後兩個展示承載名稱的分支：首字是轉大寫的第一個字元（`"celestia"` → `C`），而完全沒有 `alt` 時佔位回落到本地化的「Logo」字作為無障礙名稱。

## 連結

`href` 讓外層元素成為 `<a class="hk-logo">` 而不是 `<div class="hk-logo">`；盒子、標記與點擊事件兩種方式都相同，那讓「連結回首頁的頁首標誌」成為一行改動。`href` 走與函式庫其餘部分相同的 scheme 允許清單（`safeHref`）：`http(s)`、`mailto`、`tel`、根相對路徑、片段與 `./` / `../` 原樣通過，其他任何東西——尤其是 `javascript:`——被中和成 `#`，所以錨點仍可點擊但無作用。Rust 鏡像重用同一份允許清單的稽核過移植（`layout::nav_item::safe_href`），而不是第二份規則副本。

```hikari tsx
import { HkLogo } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "20px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkLogo size="md" alt="Celestia" href="https://celestia.world" />
    <HkLogo size="md" alt="Celestia" href="/" onClick={() => {}} />
    <HkLogo size="md" alt="Celestia" />
  </div>
);
```

```hikari rust
use hikari_components::theme::logo::{Logo, LogoProps, LogoSize};

rsx! {
    div { style: "display:flex;gap:20px;align-items:center;flex-wrap:wrap",
        Logo { size: LogoSize::Md, alt: "Celestia".to_string(), href: Some("https://celestia.world".to_string()) }
        Logo { size: LogoSize::Md, alt: "Celestia".to_string(), href: Some("/".to_string()) }
        Logo { size: LogoSize::Md, alt: "Celestia".to_string() }
    }
}
```

## 互動

盒子任何地方的按壓都會讓標記發出 `click`，不論它是否連結。有 `href` 時按壓也會跟隨錨點，所以攔截它的宿主必須在它發出的事件上呼叫 `preventDefault`。Rust 鏡像經由 `onclick` 回報同樣的按壓，自己不保留狀態。

```hikari tsx
import { ref } from "vue";
import { HkLogo } from "@celestia-island/hikari";

export default () => {
  const presses = ref(0);
  return (
    <HkLogo
      size="lg"
      alt="Celestia"
      href="/"
      onClick={(event: MouseEvent) => {
        event.preventDefault();
        presses.value += 1;
      }}
    />
  );
};
```

樣本壓下導覽，好讓計數留在頁面上：按標記會遞增它而不是離開文件。本節刻意沒有 Rust 圍欄——計數器是互動，而靜態快照無法執行它。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `src` | `String` | `undefined` | — |
| `alt` | `String` | `""` | — |
| `size` | <code>String as PropType&lt;"xs" &#124; "sm" &#124; "md" &#124; "lg" &#124; "xl"&gt;</code> | `"md"` | — |
| `href` | `String` | `undefined` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `click` | `MouseEvent` |

### Rust

**屬性** — `Logo`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `src` | `String` | — | — |
| `alt` | `String` | `"Logo".to_string()` | — |
| `height` | `u32` | `40` | — |
| `max_width` | `u32` | `160` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

**兩種形態之間的差異。** 信任上面 Rust 表之前請先讀這一段。`Logo` 是 crate 裡被共用的那個名字，而 `component_api` 把頁面的 `component.rust: Logo` 解析到 `basic/image.rs` 裡那個 crate 根元件——較舊的 [Logo (legacy)](./logo-legacy.md)。所以表格列的是那個元件的欄位（`src: String`、`alt`、`height`、`max_width`、`class`），不是鏡像的。

本頁所記載的 `theme::logo` 鏡像取不同的結構：

| Prop | 型別 | 預設值 |
| --- | --- | --- |
| `src` | `Option<String>` | `None` —— `None` 或空字串渲染佔位面容 |
| `alt` | `String` | `""` —— 圖片 `alt`、佔位標籤與首字來源 |
| `size` | `LogoSize` | `LogoSize::Md` —— `Xs`、`Sm`、`Md`、`Lg`、`Xl` |
| `href` | `Option<String>` | `None` —— 走 `safeHref` |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` —— 再發出宿主的按壓 |

那五個欄位是鏡像自己的檔頭所記載、也是它單元測試所建的那些；本頁的圍欄無法實際操作它們（見[匯入](#import)），所以表格是從 `packages/components/src/theme/logo.rs` 引用的，不是產生的。[Logo (legacy)](./logo-legacy.md) 才是擁有上方那份產生欄位清單的頁面。

## 無障礙

- 有圖片時，標記的名稱是它的 `alt`。請保持簡短——產品或站點名稱，不是一個句子——因為包住它的錨點會繼承那段文字作為連結名稱。
- 沒有圖片時，佔位帶 `role="img"` 與 `aria-label`——給了 `alt` 時是它，否則為本地化的「Logo」回落。所以空 `alt` 仍會命名標記；它不會讓標記變成裝飾。要把模板標記從無障礙樹隱藏，請完全不要渲染標誌。
- 首字面容顯示一個轉大寫的字元，而名稱仍是完整的 `alt`——螢幕閱讀器讀「Celestia」，永不讀「C」。
- 連結形態是 `<a>`，所以它在 Tab 順序裡，而樣式表給它雙環的 `:focus-visible` 外框。`<div>` 形態不可聚焦；不連結的標誌不該是可點的擺設，所以不要像按鈕一樣給它放 `click` 處理器。若標記必須是按鈕，請把它包進真 `<button>` 並為那顆按鈕命名。
- `href` 值會安全地失敗成 `#`——敵意或打錯的 scheme 把標記變成無作用的錨點，哪裡都去不了，那對元件無法信任的值是預期的失敗。

## 相關元件

- [Logo (legacy)](./logo-legacy.md) —— crate 根的 `Logo`：一個較舊的圖片元件，與本頁共用 Rust 名字，也不是它的鏡像。
- [HkIcon](./icon.md) —— 每個不是品牌的標記所用的字形原語。
- [HkAvatar](./avatar.md) —— 同樣佔位想法的身分圖片，為人調整尺寸。
- [EmptyState](./empty-state.md) —— 標記通常坐在邀請上方的位置。
