---
title: 角標文字
icon: pilcrow-left
component:
  layer: layer3
  group: window-desktop
  order: 40
  vue: HkCornerText
---

# CornerText 角標文字

`HkCornerText` 是給頁首或頁腳帶某一個角落的一條文字通道：條目的行內流，自己對齊到角落，在條目**之間**換行而不是在條目裡面，並預設讀作安靜的外觀墨色。它存在，是因為這種帶的文字通道已經漂移成逐應用的 flex 包裝，把整行合規文字擠進一個 `nowrap` 列，或在固定高度的帶裡把第二行裁掉。

- 只要外觀帶著必須撐過窄視窗的文字就用它：備案號、版本字串、系統名、搭在同一條通道上的狀態晶片。
- 一個實例就是**一個角落的一條通道**。把兩個實例疊成一欄，就讓一個角落有兩列（身分在備案資訊之上），各自保持該角落的對齊。
- 這條通道只有內容：它不畫自己的背景、邊框或內距，所以它不是徽標（見 [Badge](./badge.md)），也不是狀態藥丸。

這個元件**僅限 Vue**——Rust crate 沒有 `CornerText` 鏡像。

## 匯入

```tsx
import { HkCornerText, type HkCornerTextEntry } from "@celestia-island/hikari";
```

每個 prop 都是選填的：`align` 是 `"start"`、`items` 是 `[]`、`as` 是 `"div"`、`muted` 是 `true`，而 `ariaLabel` 未設定。同一條通道可以用兩種方式建——結構化的 `items` 清單，或帶任意行內子節點的預設插槽——而兩者會結合，`items` 在前。

## 對齊與換行

`align` 是 `"start" | "center" | "end"`，涵蓋頁首／頁腳的全部六個角落（任一條帶的左、中、右）。它同時驅動 flex 的對齊**與**換行列的文字對齊，所以右角通道的條目溢到第二列時仍貼著右緣——那正是這個元件被寫出來要修的症狀。

每個條目是一個 `white-space: nowrap` 的原子。通道在原子**之間**換行，從不在原子裡面，所以備案號永遠不會在序列中間斷開；條目數量與可用寬度決定這條通道佔幾列。列間距與欄間距是分開的（`2px` 與 `var(--space-8, 0.5rem)`），而通道是 `max-width: 100%` 配 `min-width: 0`，所以它配合自己的角落，而不是把帶撐寬。

```hikari tsx
import { HkCornerText, type HkCornerTextEntry } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const filings: HkCornerTextEntry[] = [
  { key: "icp", text: "Example ICP 12345-1", href: "https://example.com/registry" },
  { key: "psb", text: "Example public-security 67890" },
  { key: "system", text: "Celestia console" },
];
const band: CSSProperties = { display: "grid", gap: "8px", width: "280px", padding: "8px", border: "1px dashed #ccc" };

export default () => (
  <div style={band}>
    <HkCornerText align="start" items={filings} />
    <HkCornerText align="center" items={filings.slice(0, 2)} />
    <HkCornerText align="end" items={filings.slice(2)} />
  </div>
);
```

三個實例共用刻意很窄的 `280px` 帶：那正是這個元件的重點——第一條通道流成兩三列，每一列仍從左緣開始，而 `end` 通道的各列保持貼右。

## 條目、連結與空的情形

一個條目是 `{ key, text, href? }`。有 `href` 時渲染成 `a.hk-corner-text-entry[data-link="true"]`，在新分頁開啟並帶 `rel="noopener noreferrer"`——與函式庫其他地方的合規備案資訊相同的契約。沒有 `href` 時就是單純的 `span`。

`key` 是清單 key，不被渲染。兩個條目可以共用 `text`，只要 key 不同。

這條通道**沒有東西可畫時就什麼都不畫**。判準在渲染後的節點上，不在插槽存不存在上：零條目的 `items` 清單加上回傳 `[]`、`null`、`false`、`""` 或純空白字串的插槽，完全不產生元素，所以角落不會留一個帶 flex 邊距的隱形盒。數字永遠算作內容（`0` 是真的），而任何元素或元件都算，即使它什麼都看不見地渲染。

```hikari tsx
import { HkCornerText, type HkCornerTextEntry } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const links: HkCornerTextEntry[] = [
  { key: "icp", text: "Example ICP 12345-1", href: "https://example.com/registry" },
  { key: "plain", text: "Example filing 67890" },
];
const cell: CSSProperties = { display: "grid", gap: "8px", padding: "8px", border: "1px dashed #ccc" };

export default () => (
  <div style={{ display: "grid", gap: "8px" }}>
    <div style={cell}>
      <HkCornerText align="start" items={links} />
    </div>
    <div style={cell}>
      <HkCornerText align="start" items={[]} v-slots={{ default: () => "" }} />
    </div>
    <div style={cell}>
      <HkCornerText align="start" items={[]}>
        <span>Slot content keeps the lane alive</span>
      </HkCornerText>
    </div>
  </div>
);
```

中間那格刻意是空的：給了通道一個插槽，而插槽什麼都沒畫，所以盒子不存在。最下面那格展示同一個判準的另一面。

## 墨色、地標與 `nav` 標籤

預設通道是低調的——`data-muted="true"` 與 `opacity: 0.6`——所以外觀文字比頁面文字更安靜。`muted={false}` 去掉屬性，為必須承載強調的角落恢復完整墨色。

`as="nav"` 把通道渲染成 `<nav>` 而不是 `<div>`，那是一組合規連結該有的形狀。無障礙名稱取自 `ariaLabel`——但**只有在 `as` 是 `"nav"` 時**：在 `div` 上這個 prop 被忽略，而沒有它的 `nav` 元素就是一個無標籤地標。`as` 只接受 `"div"` 與 `"nav"` 這兩個值。

```hikari tsx
import { HkCornerText, type HkCornerTextEntry } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const filings: HkCornerTextEntry[] = [
  { key: "icp", text: "Example ICP 12345-1", href: "https://example.com/registry" },
];
const corner: CSSProperties = { display: "grid", gap: "4px", justifyItems: "end", width: "260px", padding: "8px", border: "1px dashed #ccc" };

export default () => (
  <div style={corner}>
    <HkCornerText align="end" items={[{ key: "build", text: "build 2026.12.04" }]} />
    <HkCornerText align="end" as="nav" ariaLabel="Filings" items={filings} />
    <HkCornerText align="end" muted={false} items={[{ key: "warn", text: "Read-only mode" }]} />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `align` | <code>String as PropType&lt;"start" &#124; "center" &#124; "end"&gt;</code> | `"start"` | — |
| `items` | `Array as PropType<HkCornerTextEntry[]>` | `() => []` | — |
| `as` | <code>String as PropType&lt;"div" &#124; "nav"&gt;</code> | `"div"` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `muted` | `Boolean` | `true` | — |

<!-- api:end -->

## 無障礙

- 通道的條目是行內文字與錨點。`nowrap` 原子規則意味著一個條目被播報成一個不中斷的字串，那正是備案號想要的。
- `ariaLabel` 只在 `as="nav"` 時到達 DOM。`div` 通道沒有名稱也沒有角色——對裝飾性外觀文字而言這是對的，也正是為什麼一組連結的通道應該是帶標籤的 `nav` 地標，好讓它能被跳過或跳轉。
- 連結條目是普通錨點：依序可用鍵盤到達，由樣式表設定 focus-visible 樣式（`underline`），而且它們會開新分頁卻不宣告這件事。若這件事要緊，請把「新分頁」提示放進條目文字裡。
- `muted` 是通道上的 `opacity: 0.6`，不是顏色：在淺色背景上那會把有效對比砍半。在把低調預設用在訪客必須讀的任何東西之前，請先檢查。
- 空通道判準讓通道在沒有東西可畫時完全從無障礙樹消失，所以角落永遠不會在閱讀順序裡留下一個匿名、無名的盒子。
- 疊起來的通道在閱讀順序裡是獨立的元素（先身分，再備案資訊）——順序就是 DOM 順序，而且沒有群組角色把它們綁在一起。

## 相關元件

- [Badge](./badge.md) —— 計數或狀態標記，當角落文字需要一個盒子時。
- [CopyBadge](./copy-badge.md) —— 使用者被預期要複製而不只是讀的值。
- [AuthScreen](./auth-screen.md) —— 頁面外殼，其頁腳帶著自己的合規行。
