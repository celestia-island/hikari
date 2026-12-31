---
title: 快速鍵列
icon: command
component:
  layer: layer3
  group: window-desktop
  order: 145
  vue: HkShortcutBar
---

# ShortcutBar

`HkShortcutBar` 是遠端工作階段中位於螢幕鍵盤上方的快速鍵按鈕列：一行可橫向捲動的動作按鈕，每個按鈕顯示標籤與可選的 `HkKbd` 組合鍵。它不持有鍵盤狀態，也不持有傳輸——按下按鈕會發出 `action(item)`，由宿主把該項目對應到按鍵序列或它指名的任何動作。

- 用於宿主在遠端鍵盤上方的常用組合鍵列（「空白鍵 / Ctrl+f / 方向鍵」列）：按一次，執行一個宿主動作。
- 按鈕是**動作**按鈕，不是篩選或切換 chip：沒有任何按鈕會保持選取。需要從一組值中挑選或切換篩選時，請用 [Tabs](./tabs.md) 或 [PillToggleGroup](./pill-toggle-group.md)。
- 這個元件**僅 Vue 版**——沒有 Rust 鏡像。

## 匯入

```tsx
import { HkShortcutBar, type HkShortcutBarItem } from "@celestia-island/hikari";
```

`HkShortcutBar` 接收 `items`（必填）、`ariaLabel`（必填）與 `disabled`（預設 `false`），並發出 `action(item)`。

## 實際範例

按鈕列會回報被按下的項目，快速鍵的含義留給宿主決定。這裡的處理器只記錄收到的標籤與組合鍵。

```hikari tsx
import { HkShortcutBar, type HkShortcutBarItem } from "@celestia-island/hikari";
import { ref } from "vue";

const items: HkShortcutBarItem[] = [
  { key: "copy", label: "Copy", chord: "Ctrl+C" },
  { key: "paste", label: "Paste", chord: "Ctrl+V" },
  { key: "save", label: "Save", chord: "Ctrl+S" },
  { key: "undo", label: "Undo", chord: "Ctrl+Z", disabled: true },
];
const last = ref("No shortcut pressed.");

export default () => (
  <div>
    <HkShortcutBar
      ariaLabel="Common shortcuts"
      items={items}
      onAction={(item: HkShortcutBarItem) => {
        last.value = `${item.label} (${item.chord ?? "no chord"})`;
      }}
    />
    <p>{last.value}</p>
  </div>
);
```

停用的項目或停用的按鈕列都不會發出事件；範例讓 **Undo** 保持停用，而其餘三個按鈕仍可使用。

## 版面與行為

按鈕列把按鈕排成一行不換行的橫向可捲動列；當整列比軌道更寬時橫向捲動，捲軸隱藏，橫向過度捲動被限制在內部。每個按鈕都是 `flex: none`，因此長列會捲動而不會擠壓標籤。每個項目渲染可選的裝飾性圖示、標籤，以及在設定 `chord` 時的 `HkKbd` 鍵帽序列。

按鈕列上的 `disabled` 會停用所有按鈕，而單一項目的 `disabled` 只停用該項目。兩種狀態都會透傳到原生 `disabled` 屬性，且都不會發出 `action`。`icon` 欄位接受元件或 Vue VNode，並始終以 `aria-hidden` 渲染。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `items` | `Array as PropType<HkShortcutBarItem[]>` | — | ✓ |
| `ariaLabel` | `String` | — | ✓ |
| `disabled` | `Boolean` | `false` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `action` | `HkShortcutBarItem` |

<!-- api:end -->

## 無障礙

- 根節點是 `role="group"`，由必填的 `ariaLabel` 命名；該字串由宿主本地化。
- 每個項目都是原生 `<button type="button">`，以標籤作為無障礙名稱，因此 Tab 順序、焦點與 Enter/空白鍵啟用都來自平台。
- 組合鍵透過 `HkKbd` 渲染，依契約其為 `aria-hidden`；需要被讀屏播報的快速鍵應放入項目標籤或宿主自己的描述。
- 按鈕列從不暴露 `aria-pressed` 或選取狀態：它的項目是動作而非開關。停用項目使用原生 `disabled` 屬性。

## 相關元件

- [VirtualKeyboard](./virtual-keyboard.md) — 此列通常位於其上的螢幕鍵盤。
- [RemoteInputDock](./remote-input-dock.md) — 承載鍵盤面板的 dock 列。
- [ActionTileGrid](./action-tile-grid.md) — 用於一次性遠端命令的動作磁貼網格。
