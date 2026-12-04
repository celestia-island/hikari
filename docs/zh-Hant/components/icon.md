---
title: Icon 圖示
icon: sparkle
component:
  layer: layer1
  group: typography
  order: 10
  vue: HkIcon
---

# Icon 圖示

`HkIcon` 在 `span.hk-icon` 裡從函式庫自己的 lucide 註冊表畫出一個字形。它存在，是為了讓設計系統其餘部分能**以名稱**要求字形——一個宿主可以帶在資料、i18n 或主題裡的的字串——而不必為每個圖示匯入一個元件。它是字形原語：按鈕、晶片、標籤、徽標與空狀態都找它，而不是自己畫 `<svg>`。

- 按鈕形狀命中區裡的字形是 [HkIconButton](./icon-button.md)，不是帶點擊處理器的圖示。
- 讀作 token 的小淡染膠囊裡的字形是 [HkIconChip](./icon-chip.md)。
- 品牌圖記是 [Logo](./logo.md)；`HkIcon` 沒有品牌資產。
- 字形無法單獨用文字談論：它總是需要旁邊的標籤、一顆按鈕，或它宿主上明確的 `aria-label`。

## 匯入

```tsx
import { HkIcon } from "@celestia-island/hikari";
```

Vue 名稱同時以 `HkIcon` 與簡短別名 `HIcon` 匯出；範例用 `HkIcon`。元件渲染包住 lucide 元件的 `<span>`，所以裝飾字形的無障礙名稱不歸任何人負責——見[無障礙](#accessibility)。

## 尺寸

`size` 是七階的封閉集合——`16`、`20`（預設）、`24`、`32`、`40`、`48`、`64`——而每一階是樣式表規則（`hk-icon-16` … `hk-icon-64`）而不是行內寬度。字形隨盒縮放；圖形本身用 `currentColor`，所以圖示從周圍文字繼承墨色，除非 `color` 另有指示。

```hikari tsx
import { HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkIcon name="Sparkles" size={16} />
    <HkIcon name="Sparkles" size={20} />
    <HkIcon name="Sparkles" size={24} />
    <HkIcon name="Sparkles" size={32} />
    <HkIcon name="Sparkles" size={40} />
    <HkIcon name="Sparkles" size={48} />
    <HkIcon name="Sparkles" size={64} />
  </div>
);
```

## 顏色語氣

`color` 指名七個主題語氣之一——`primary`、`secondary`、`accent`、`success`、`warning`、`danger`、`muted`——並加上 `hk-icon-{tone}`，它讀取調色板的顏色變數。不設定時字形保持 `currentColor`：那是騎在文字或著色按鈕裡的字形預設。

```hikari tsx
import { HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" };
const column: CSSProperties = { display: "grid", gap: "8px", justifyItems: "center" };

export default () => (
  <div style={row}>
    <div style={column}>
      <HkIcon name="CheckCircle2" size={24} color="success" />
      <HkIcon name="AlertCircle" size={24} color="warning" />
      <HkIcon name="AlertTriangle" size={24} color="danger" />
    </div>
    <div style={column}>
      <HkIcon name="Info" size={24} color="primary" />
      <HkIcon name="Star" size={24} color="accent" />
      <HkIcon name="Clock" size={24} color="muted" />
    </div>
    <div style={column}>
      <HkIcon name="Sparkles" size={24} />
      <HkIcon name="Settings" size={24} color="secondary" />
    </div>
  </div>
);
```

## 名稱、別名與圖示集

`name` 是字串，不是型別：註冊表外的名稱在函式庫任何地方都不是型別錯誤——`iconByName` 回答 `Info`，所以打錯字會畫出灰色「i」而不是失敗。三種拼法可解析：

1. 完全照拼的註冊表 key——註冊表所鍵的 PascalCase lucide 匯出名（`"Sparkles"`、`"Trash2"`、`"Settings"`，以及別名 `CheckCircle2` / `AlertTriangle` / `AlertCircle`）。
2. 由小寫／kebab／snake 字串大寫化後的同一個名稱：`iconByName` 把字串開頭以及每一段 `-` / `_` 的開頭轉大寫並丟掉分隔符，所以伺服器或主題字典可以出貨 `"chevron-left"` 或 `"trash-2"`。那是對註冊表 key 的再拼寫，不是第二個 key：`"chevronleft"` 得到 `Chevronleft`，那不在註冊表裡，因此畫出 `Info`。
3. 兩個語意 key `close` 與 `back`，它們先走功能管線：已註冊的 material 圖示集可以用它自己消毒過的 SVG 取代字形（一個替換視窗外觀家族的主題），而沒有圖示集時它們回落到內建別名——`close` 是 lucide 的 `X`，`back` 是 `ChevronLeft`。

```hikari tsx
import { HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkIcon name="Sparkles" size={24} />
    <HkIcon name="trash-2" size={24} />
    <HkIcon name="ChevronLeft" size={24} />
    <HkIcon name="close" size={24} />
    <HkIcon name="back" size={24} />
  </div>
);
```

前兩個透過兩種拼法畫出同一個字形——先是註冊表 key，然後是可由 kebab 字串大寫化得到的 key。後兩個是語意 key。這裡沒有任何東西在編譯期驗證：解析不到東西的名稱會默默渲染 `Info` 回落，所以出貨之前請把新名稱對註冊表（`packages/vue/src/composables/iconRegistry.ts`）檢查過。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `name` | `String` | — | ✓ |
| `size` | <code>Number as PropType&lt;16 &#124; 20 &#124; 24 &#124; 32 &#124; 40 &#124; 48 &#124; 64&gt;</code> | `20` | — |
| `color` | <code>String as PropType&lt;"primary" &#124; "secondary" &#124; "accent" &#124; "success" &#124; "warning" &#124; "danger" &#124; "muted"&gt;</code> | — | — |

<!-- api:end -->

## 無障礙

- 包裝是沒有角色、沒有無障礙名稱的 `<span class="hk-icon">`。坐在自己文字旁的裝飾字形正確地沉默；那是最常見的情況，不需要宿主做任何事。
- *就是*控制項內容的字形從控制項取得名稱。在 [HkIconButton](./icon-button.md) 裡按鈕的 `aria-label` 就是名稱；純 `<button>` 裡的 `HkIcon` 需要寫在該按鈕上。
- 當字形承載周圍文字沒有重複的意義時，請把 `role="img"` 與 `aria-label` 放在宿主擁有的宿主元素上——`HkIcon` 兩者都沒有宣告，而 Vue 的 JSX 型別只接受元件宣告過的 props，所以請包住圖示（或用按鈕），而不是把屬性穿透進去。
- 名稱不在編譯期驗證。拼錯的 `name` 通過型別檢查、渲染 `Info` 回落，而螢幕閱讀器使用者聽到宿主標籤所說的——那個標籤現在在說謊。寫下名稱時請對註冊表檢查過。
- 尺寸是類別，不是樣式：`16` 是行內配文字的標準階，`20` 是預設內容階；請把 32 及以上留給獨立標記，而不是文字列。

## 相關元件

- [HkIconButton](./icon-button.md) —— 一個字形作為真正的按鈕，帶圖示按鈕的焦點環與標籤接線。
- [HkIconButtonGroup](./icon-button-group.md) —— 一個分段軌道裡的幾個圖示按鈕。
- [HkIconChip](./icon-chip.md) —— 淡染膠囊裡的字形，用於 token 與狀態。
- [Badge](./badge.md) —— 常帶圖示的文字標籤。
- [Logo](./logo.md) —— 品牌圖記，一個圖片或語氣填充的佔位。
