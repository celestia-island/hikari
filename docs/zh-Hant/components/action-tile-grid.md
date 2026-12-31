---
title: 動作磁貼網格
icon: layout-grid
component:
  layer: layer3
  group: window-desktop
  order: 155
  vue: HkActionTileGrid
---

# ActionTileGrid

`HkActionTileGrid` 是動作磁貼網格：可按下的按鈕，圖示在上、標籤在下，並帶可選描述，用於「切換橫屏」「顯示所有視窗」「顯示桌面」等一次性遠端動作。它不持有選取狀態——每次按下都會發出 `action(item)`，由宿主執行具體動作。

- 用於遠端表面上的一組一次性命令，以固定或自適應的 CSS 網格排列。
- 它不是選擇網格：沒有磁貼會保持選取，也不繪製勾選格。要從一組值中挑選請使用 `HkSelectionGrid`；新增或拖放項目請用 [AddTile](./add-tile.md)。
- 這個元件**僅 Vue 版**——沒有 Rust 鏡像。

## 匯入

```tsx
import { HkActionTileGrid, type HkActionTileItem } from "@celestia-island/hikari";
```

`HkActionTileGrid` 接收 `items`（必填）、`label`（必填）、`columns`（`2`、`3` 或 `4`，預設 `2`）、`minItemWidth` 與 `dense`（預設 `false`），並發出 `action(item)`。

## 實際範例

每個磁貼在被按下時回報自己的項目；宿主決定它代表方向鎖定、節點動作還是其他任何事。

```hikari tsx
import { HkActionTileGrid, type HkActionTileItem } from "@celestia-island/hikari";
import { ref } from "vue";

const items: HkActionTileItem[] = [
  { key: "rotate", label: "Switch orientation", description: "Lock landscape" },
  { key: "windows", label: "Show all windows" },
  { key: "desktop", label: "Show desktop", tone: "danger" },
  { key: "lock", label: "Lock screen", disabled: true },
];
const log = ref<string[]>([]);

export default () => (
  <div>
    <HkActionTileGrid
      label="Remote actions"
      items={items}
      columns={2}
      onAction={(item: HkActionTileItem) => {
        log.value = [...log.value, item.label].slice(-4);
      }}
    />
    <p>{log.value.join(" · ") || "No action yet."}</p>
  </div>
);
```

停用的 **Lock screen** 磁貼可見但無法按下，而 danger 色調的 **Show desktop** 磁貼仍像其他磁貼一樣發出事件。

## 版面與行為

每個磁貼都是全寬的 `button.hk-action-tile`，圖示在標籤上方，可選描述在下方。`columns` 設定 `2`、`3` 或 `4` 條等寬軌道的固定 CSS 網格；設定 `minItemWidth` 會切換為自適應軌道，每條軌道至少這麼寬（上限為容器寬度），並優先於 `columns`。`dense` 收緊內距與間距。在 640px 以下，固定的 3 列與 4 列網格折疊為兩列；在 420px 以下，每個固定網格都折疊為單列。

項目的 `disabled` 透傳到原生按鈕屬性並抑制 `action`。`tone: "danger"` 以現有 danger token 繪製磁貼，不新增顏色；`icon` 欄位接受元件或 Vue VNode，並以 `aria-hidden` 渲染。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `items` | `Array as PropType<HkActionTileItem[]>` | — | ✓ |
| `columns` | `Number as PropType<ActionTileGridColumns>` | `2` | — |
| `minItemWidth` | `Number` | `undefined` | — |
| `label` | `String` | — | ✓ |
| `dense` | `Boolean` | `false` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `action` | `HkActionTileItem` |

<!-- api:end -->

## 無障礙

- 根節點是 `role="group"`，由必填的 `label` 命名；該字串由宿主本地化。
- 每個磁貼都是原生 `<button type="button">`，其無障礙名稱為標籤，因此焦點、Tab 順序與 Enter/空白鍵啟用都來自平台。
- 圖示包裝是 `aria-hidden`，因此輔助技術只讀一次標籤，不會重複讀出圖示名稱。
- 網格不暴露 `aria-pressed` 或選取狀態：這些是動作而非開關。停用磁貼使用原生 `disabled` 屬性且不發出 `action`。

## 相關元件

- [ShortcutBar](./shortcut-bar.md) — 遠端鍵盤上方的快速鍵 chip 條。
- [AddTile](./add-tile.md) — 用於增長清單的虛線新增/拖放磁貼。
- [SectionCard](./section-card.md) — 通常用來包住一排動作磁貼的卡片容器。
