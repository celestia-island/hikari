---
title: 主題裝飾
icon: shapes
component:
  layer: layer3
  group: window-desktop
  order: 360
  vue: HkThemeDecor
  rust: ThemeDecor
---

# ThemeDecor 主題裝飾

`HkThemeDecor` 把一個裝飾**插槽**對著環境主題解析，並渲染那個主題——或 `"*"` 回落、或 hikari 內建地板——為它註冊的任何東西，別的沒有。它的整個契約是*內容，永不是放置*：它渲染**沒有包裝元素**（解析出的元件的根就是你版面看到的節點），也永不設定自己的 `position`。

- 當頁面有一個洞而它的內容是主題決定時用它——頁腳裡的狀態托盤、一個區段佔位、一個背景——好讓主題能填它而不必宿主匯入每個主題的小工具。
- `size` **只**轉發給宣告 `size` prop 的裝飾；級距是契約的（`xs` / `sm` / `md` / `lg`），而預設主題的托盤只實作 `sm` / `md` / `lg`。
- 未註冊的插槽完全不渲染——沒有佔位，沒有拋出。「這個主題沒有托盤」是合法狀態，而且是沉默的。 不過 hikari 的內建下限註冊了 `placeholder.screen`、`placeholder.section`、`empty`、`divider` 與 `emergency.icon`（緊急橫幅的圖形——見 [EmergencyAlert](./emergency-alert.md)）。 緊急橫幅還會把這個圖形作為回落繪製，所以即使沒有 `initTheme()` 它也在。
- 覆滿頁面的壁紙是 [WallpaperBackdrop](./wallpaper-backdrop.md)，它本身就是宿主註冊在 `backdrop` 插槽上的元件。

## 匯入

```tsx
import { HkThemeDecor, type HkThemeDecorSize } from "@celestia-island/hikari";
import { registerThemeDecor, registerStandardThemeDecor } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;
use hikari_components::prelude::*; // ThemeDecorProps, rsx!, VNode, Callback
use hikari_components::theme::{ThemeDecor, ThemeDecorRecord};
```

Rust 的 `ThemeDecor` 住在 **`theme::`**，不在 crate 根，所以裸名不在 prelude 的作用域裡——單獨 `rsx! { ThemeDecor { … } }` 以 ``cannot find function `ThemeDecor` in this scope``（E0425）失敗。四種拼法對著這棵樹編譯過：

| 拼法 | 結果 |
| --- | --- |
| 只帶 crate／prelude globs 的 `rsx! { ThemeDecor { … } }` | **失敗**——`E0425: cannot find function, tuple struct or tuple variant \`ThemeDecor\` in this scope` |
| `rsx! { theme::ThemeDecor { … } }` | **失敗**——`error: unexpected token`（`rsx!` 標籤是識別字，永不是路徑） |
| 先 `use hikari_components::theme::ThemeDecor;` 再 `rsx! { ThemeDecor { … } }` | **編譯得過** |
| 先 `use hikari_components::theme::theme_decor::{ThemeDecor, ThemeDecorRecord};` 再用裸標籤 | **編譯得過** |

兩個可行形式都是具名匯入，放在 `rsx!` 運算式**之前**、同一個區塊裡。子模組形式（`theme::theme_decor::…`）是下面範例所用的，因為那是兩個項目實際所在的模組，而且它也順帶帶上 `ThemeDecorRecord`。

## 記錄、解析順序與 `render` 收到什麼

Rust 一側的註冊是 `ThemeDecorRecord`——宿主擁有註冊表並把它當 prop 傳，所以元件自己是純的：

```text
ThemeDecorRecord { theme_id, slot, builtin, declares_size, render }
```

解析是三級階梯而各級保持區分：先**精確**主題 id，然後 `"*"` 萬用字元，然後 `builtin` 地板。槽裡什麼都沒有解析成空。`render` 是 `Callback<Option<String>, Element>`：它收到**生效的轉發尺寸**，而 props 組裝（註冊預設與宿主覆寫合併）發生在它裡面——那保住 Vue 的優先序規則：「明確 `size` 只在目標有宣告時落地」。

```hikari tsx
import { HkThemeDecor } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "flex", gap: "16px", alignItems: "center", minHeight: "48px" }}>
    <HkThemeDecor slot="status.tray" size="sm" />
    <HkThemeDecor slot="status.tray" size="md" />
    <HkThemeDecor slot="placeholder.section" />
  </div>
);
```

```hikari rust
use hikari_components::theme::theme_decor::{ThemeDecor, ThemeDecorRecord};

// One registry, host-owned: an exact-theme tray and a wildcard placeholder.
let registry = vec![
    ThemeDecorRecord {
        theme_id: "night".to_string(),
        slot: "status.tray".to_string(),
        builtin: false,
        declares_size: true,
        render: Callback::new(|size: Option<String>| {
            let size = size.unwrap_or_else(|| "md".to_string());
            rsx! { div { class: "host-tray", {format!("status tray ({size})")} } }
        }),
    },
    ThemeDecorRecord {
        theme_id: "*".to_string(),
        slot: "placeholder.section".to_string(),
        builtin: false,
        declares_size: false,
        render: Callback::new(|_size: Option<String>| {
            rsx! { div { class: "host-placeholder", "Nothing here yet" } }
        }),
    },
];
rsx! {
    div { style: "display:flex;gap:16px;align-items:center;min-height:48px",
        ThemeDecor {
            slot: "status.tray".to_string(),
            theme_id: "night".to_string(),
            registry: registry.clone(),
            size: Some("sm".to_string()),
        }
        ThemeDecor {
            slot: "placeholder.section".to_string(),
            theme_id: "day".to_string(),
            registry,
            size: None,
        }
    }
}
```

第二個裝飾是萬用字元級在盡職：`theme_id: "day"` 不匹配任何精確記錄，所以改解析 `"*"` 佔位。它的 `declares_size` 是 `false`，那就是為什麼宿主被丟掉的 `size` 永不漏到 DOM 節點上。

## 尺寸、覆寫與兩個反應軸

Vue 的 `decorProps` 是勝過註冊預設的宿主覆寫。它們與 `size` 的互動取決於目標：裝飾**宣告** `size` prop 時明確 `size` 勝而 `decorProps.size` 被忽略；它**不**宣告時明確 `size` 被丟掉而 `decorProps` 原樣轉發——所以 `decorProps` 裡的 `size` key 經由 Vue 屬性穿透落到目標的 DOM 節點，不同於 prop。Rust 鏡像保持同樣的優先序，以記錄上的 `declares_size` 代替 Vue 的內省（`declaresSize`）。

解析在 Vue 兩個軸上都是反應式的：切換 `useTheme().currentTheme` 就地重新解析，而首繪之後落地的註冊也重新解析（`themeDecorVersion`）。只有新主題解析到不同元件時元素才重新掛載，那是 Vue 自己的 vnode 型別規則，不是這個元件加的。

**[D]** Rust 鏡像完全沒有反應性：主題切換或晚到的註冊重新解析，因為**宿主以新 props 重新渲染**。那是已記載的差異，也是註冊表在那裡是明確 prop 的原因。

```hikari tsx
import { HkThemeDecor } from "@celestia-island/hikari";
import { ref } from "vue";

const slots = ["status.tray", "status.tray", "placeholder.section"] as const;
const sizes = ["sm", "lg", undefined] as const;
const showTray = ref(true);

export default () => (
  <div style={{ display: "grid", gap: "12px", width: "360px" }}>
    {slots.map((slot, index) => (
      <div key={`${slot}-${index}`} style={{ minHeight: "40px", borderTop: "1px solid rgb(var(--color-text) / 10%)" }}>
        <HkThemeDecor slot={slot} size={sizes[index]} decorProps={{ "data-host": "demo" }} />
      </div>
    ))}
    <button type="button" onClick={() => { showTray.value = !showTray.value; }}>
      {showTray.value ? "Unmount the tray" : "Mount the tray"}
    </button>
    {showTray.value ? <HkThemeDecor slot="status.tray" size="md" /> : null}
  </div>
);
```

```hikari rust
use hikari_components::theme::theme_decor::{ThemeDecor, ThemeDecorRecord};

// A decor that does NOT declare `size`: the forwarded size is dropped, so
// no stray `size` attribute reaches its DOM node.
let plain = ThemeDecorRecord {
    theme_id: "*".to_string(),
    slot: "placeholder.section".to_string(),
    builtin: false,
    declares_size: false,
    render: Callback::new(|size: Option<String>| {
        let marker = size.unwrap_or_else(|| "none".to_string());
        rsx! { div { class: "host-placeholder", {format!("forwarded size: {marker}")} } }
    }),
};
let registry = vec![plain];
rsx! {
    div { style: "display:grid;gap:12px;width:360px",
        // Asks for lg, but `declares_size` is false — nothing is forwarded.
        ThemeDecor {
            slot: "placeholder.section".to_string(),
            theme_id: "day".to_string(),
            registry: registry.clone(),
            size: Some("lg".to_string()),
        }
        // An unregistered slot renders nothing at all: no wrapper, no gap.
        ThemeDecor {
            slot: "status.tray".to_string(),
            theme_id: "day".to_string(),
            registry,
            size: None,
        }
    }
}
```

第二張卡片一行就是空插槽契約：槽解析成空而元件回傳空 vnode，所以網格列收合而不是留下一個洞。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `slot` | `String as PropType<ThemeDecorSlot>` | — | ✓ |
| `size` | <code>String as PropType&lt;HkThemeDecorSize &#124; undefined&gt;</code> | `undefined` | — |
| `decorProps` | <code>Object as PropType&lt;Record&lt;string, unknown&gt; &#124; undefined&gt;</code> | `undefined` | — |
| `fallback` | <code>Object as PropType&lt;Component &#124; undefined&gt;</code> | `undefined` | — |

### Rust

**屬性** — `ThemeDecor`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `slot` | `String` | `""` | The decor slot to resolve (Vue: required, e.g. `status.tray`). |
| `theme_id` | `String` | `""` | The ambient theme id (Vue: `useTheme().currentTheme`). |
| `registry` | `Vec<ThemeDecorRecord>` | `Vec::new()` | The registry snapshot (Vue: the module-level reactive table; the host re-renders on registration or theme change). |
| `size` | `Option<String>` | `None` | Forwarded to the decor when its record declares a `size` prop (Vue: string-only ladder <code>xs&#124;sm&#124;md&#124;lg</code>, default undefined). |

<!-- api:end -->

## 無障礙

- 元件不渲染自己的元素，所以它不貢獻角色、名稱或地標——解析出的裝飾是什麼，就是輔助技術所看到的。需要無障礙名稱的裝飾必須自己攜帶它。
- 未註冊的插槽什麼都不渲染：沒有「空托盤」佔位可播報，也沒有錯誤可捕捉。必須顯示其他內容的宿主，給 HkThemeDecor 傳一個 `fallback` 元件，未註冊任何東西時它就在插槽裡渲染（緊急橫幅用它的地板圖形這麼做）。
- `size` 只轉發給宣告該 prop 的裝飾，所以被誤設尺寸的裝飾不會在 DOM 節點上得到游離的 `size="md"` 屬性——那是轉發規則所買到的、與無障礙相鄰的那一件事。
- `backdrop` 插槽是 [WallpaperBackdrop](./wallpaper-backdrop.md) 註冊的地方，而那個元件把它的根標為 `aria-hidden="true"`；註冊在任何其他插槽上的裝飾由宿主自己負責隱藏或命名。
- 註冊在 `backdrop` 插槽上的裝飾不得掛在經過 transform 或 filter 的祖先裡，因為它是固定於視窗區的層。

## 相關元件

- [WallpaperBackdrop](./wallpaper-backdrop.md) —— `backdrop` 插槽上附帶的安裝者，也是 hikari 期待宿主明確註冊的那個裝飾。
