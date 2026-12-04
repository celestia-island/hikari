---
title: RowActions 行操作
icon: ellipsis
component:
  layer: layer2
  group: tables-lists
  order: 50
  vue: HkRowActions
---

# RowActions 列動作

`HkRowActions` 是函式庫在資料列尾端的標準 `⋯`。它是名冊尺寸級的一顆 ghost 圖示按鈕，帶本地化無障礙名稱，而有兩種模式：只回報按壓的**觸發器**（`open`，攜帶按鈕本身，好讓視窗關閉時能把焦點還給它），以及在你給的項目上託管 `HkMenu` 彈出層並回報選擇的**選單**。這個元件存在，是因為同樣的 `HkIconButton` 加 `MoreHorizontal` 在一個又一個視圖裡被手造；它所標準化的是字形、尺寸級、標籤與點擊隔離。

- 當一列的選項選單應該在它所屬的列旁開啟時用它：表格列、面板列、任何不是卡片清單的清單。
- 它擁有可負擔性，永不擁有目的地。觸發器模式下由消費者決定開啟什麼；選單模式下彈出層是函式庫自己的，所以需要視窗而不是選單的列要用觸發器模式。
- 按壓被阻止到達祖先，所以放在可點擊格或列裡的觸發器只開啟它自己。那是 [CopyBadge](./copy-badge.md) 遵循的同樣契約，也是列層級下鑽永不觸發兩次的原因。
- **僅限 Vue。** 沒有 Rust 形態：`packages/components/src` 不附 `RowActions`，而鏡像的卡片清單列經由 [ListRow](./list-row.md) 自己的 `actions` 陣列表達逐列控制。Rust 頁面自己渲染 `⋯` 按鈕與選單。

## 匯入

```tsx
import { HkRowActions } from "@celestia-island/hikari";
import type { HkMenuItem } from "@celestia-island/hikari";
```

元件是 barrel 的單一預設匯出，所以一個匯入路徑同時涵蓋元件與它 `items` prop 所取的項目型別。

## 兩種模式

`label` 是觸發器的無障礙名稱，選單模式下也是彈出層的標題。省略時它回落到函式庫本地化的「Row actions」（`hikari::table.rowActions`），所以無名 kebab 永不到達頁面。

`size` 從 `HkIconButton` 的階梯挑一級——`16 | 24 | 28 | 32 | 36 | 40`，預設 `28`，那是以列管理樣式標準化的名冊級。字形跟隨盒子：`28` 以下 14 單位，`32` 起 16，所以大觸發器不是大環裡的小 kebab。`disabled` 讓觸發器變暗、吞掉按壓並阻止它把選單切成開啟。

```hikari tsx
import { HkRowActions } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const page: CSSProperties = { display: "grid", gap: "12px", width: "380px" };
const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px" };
const step: CSSProperties = { display: "flex", alignItems: "center", gap: "12px" };
const name: CSSProperties = { flex: "1 1 auto" };
const opened: string[] = [];

export default () => (
  <div style={page}>
    <div style={row}>
      <span style={name}>api-prod-01</span>
      <HkRowActions
        label="Actions for api-prod-01"
        onOpen={(opener: HTMLElement) => { opened.push(opener.tagName); }}
      />
    </div>
    <div style={step}>
      <HkRowActions size={24} label="Small" />
      <HkRowActions size={28} label="Default" />
      <HkRowActions size={32} label="Medium" />
      <HkRowActions size={40} label="Large" />
      <HkRowActions disabled label="Unavailable" />
    </div>
  </div>
);
```

那個範例裡的 `opened` 就是觸發器模式的重點：`open` 負載是觸發器自己的 `<button>` 元素，所以呼叫方可以把它交給管理視窗，作為視窗關閉時要還原焦點的目標。它永不為 `null`——元件在自己 ref 尚未到位時回落到被點的元素。

## 選單模式

傳 `items`，同一顆按鈕就變成選單的錨點：觸發器上出現 `aria-haspopup="menu"` 與 `aria-expanded`，按壓切換彈出層，而選中的列在彈出層自己關閉之後以整個 `HkMenuItem` 發出 `select`。每個 `HkMenuItem` 欄位都可用——`key`、`label`、`icon`、`danger`、`disabled`、`checked`、`badge`、嵌套 `children`——因為彈出層是真的 `HkMenu` 而不是它的縮減副本。

`placement` 定位桌機彈出層：預設 `bottom-end`，因為列坐在表格尾端，而 `bottom-start` 面板會掛到畫面外。函式庫全域 768px 斷點以下，同一彈出層在共用面板表面上停靠成手機底部底板，而定位不再適用。

再按同一個 `⋯` 會關閉選單。那是刻意的：這個元件所取代的手造 kebab 加選單對，在再點擊時切換，而彈出層內的錨點命中限制否則會吞掉那次按壓。

```hikari tsx
import { HkCardList, HkListRow, HkRowActions } from "@celestia-island/hikari";
import type { HkMenuItem } from "@celestia-island/hikari";
import { ExternalLink, KeyRound, Trash2 } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "560px" };
const picked = ref("nothing yet");

const servers = [
  { name: "api-prod-01", address: "10.0.0.11", state: "Running" },
  { name: "api-prod-02", address: "10.0.0.12", state: "Degraded" },
];

const itemsFor = (name: string): HkMenuItem[] => [
  { key: "open", label: `Open ${name}`, icon: ExternalLink },
  { key: "rotate", label: "Rotate key", icon: KeyRound },
  { key: "delete", label: "Delete", icon: Trash2, danger: true },
];

export default () => (
  <div style={frame}>
    <HkCardList>
      {servers.map((server) => (
        <HkListRow
          key={server.name}
          title={server.name}
          subtitle={`${server.address} · ${server.state}`}
          v-slots={{
            trailing: () => (
              <HkRowActions
                label={`Actions for ${server.name}`}
                items={itemsFor(server.name)}
                onSelect={(item: HkMenuItem) => { picked.value = `${server.name}: ${item.label}`; }}
              />
            ),
          }}
        />
      ))}
    </HkCardList>
    <p>Picked: {picked.value}</p>
  </div>
);
```

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `label` | `String` | `undefined` | — |
| `size` | <code>Number as PropType&lt;16 &#124; 24 &#124; 28 &#124; 32 &#124; 36 &#124; 40&gt;</code> | `28` | — |
| `disabled` | `Boolean` | `false` | — |
| `items` | `Array as PropType<HkMenuItem[]>` | `undefined` | — |
| `placement` | <code>String as PropType&lt; "bottom-start" &#124; "bottom-end" &#124; "top-start" &#124; "top-end" &#124; "right-start" &#124; "left-start" &gt;</code> | `"bottom-end"` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `open` | `HTMLElement` |
| `select` | `HkMenuItem` |

<!-- api:end -->

## 無障礙

- 觸發器是 `HkIconButton` 的真 `<button type="button">`，`aria-label` 取 `label`（或本地化的「Row actions」），所以沒有可見文字的 `⋯` 仍有名稱。好幾列在畫面上時，請給它逐列的標籤（「Actions for api-prod-01」）：重複二十次的「Row actions」什麼都沒命名。
- 選單模式下觸發器帶 `aria-haspopup="menu"` 與即時 `aria-expanded`，所以開啟狀態被播報，彈出層在開啟之前就被識別。彈出層自己由 `label` 命名（手機上是樣式表的標題，桌機上是彈出層標籤），而它的列是用 Tab 到達的普通按鈕，而不是 `role="menu"` 結構——完整契約在 [Menu](./menu.md)。
- `disabled` 把原生 `disabled` 屬性放在觸發器的 `<button>` 上（經由 `HkIconButton`），所以它被播報為不可用並跳過啟動，而不是默默吞掉按壓。當觸發器應該保持可達、只有某些條目不可用時，請用選單自己的逐項 `disabled`。
- 觸發器阻止它的點擊傳播，那讓列層級動作不會同時觸發列層級導覽。它不阻止鍵盤事件：在自己 keydown 處理器上聽 Enter 的列仍會看到那個鍵——請給這樣的列 [ListRow](./list-row.md) 所記載的目標檢查。
- 字形是具名按鈕裡的裝飾；它什麼都不被播報，也沒有狀態騎在字形形狀上。

## 相關元件

- [ListRow](./list-row.md) —— 卡片清單列，其自己的 `actions` 陣列是這個可負擔性的清單形狀版本。
- [Table](./table.md) —— `RowActions` 觸發器慣例上是尾端格的容器。
- [Menu](./menu.md) —— 選單模式所掛載的彈出層，帶它的項目、定位與鍵盤契約。
- [IconButton](./icon-button.md) —— 這個元件所組合的按鈕；當列控制不是 `⋯` 時直接用它。
- [CopyBadge](./copy-badge.md) —— 格內遵循同樣「停止按壓」規則的另一個互動元素。
