---
title: AddTile 虛線新增磚
icon: square-dashed
component:
  layer: layer1
  group: buttons
  order: 50
  vue: HkAddTile
---

# AddTile 虛線新增磚

`HkAddTile` 是那個邀請動作的虛線方塊——清單或面板的空狀態、清單末端「再加一個」的那一列、檔案的拖放區。它是同一個元素的三種形狀：置中區塊（預設）、細長的 `compact` 列，以及同時接受檔案拖曳的 `droppable` 區。

- 頁面的主要動作是 [Button](./button.md) 或 [HkFab](./fab.md)；新增磚是用來長大畫面上已有的內容。
- 要新增的東西有好幾個、需要一個選單時，用帶選單的按鈕；這個方塊只承載一個動作。

## 匯入

```tsx
import { HkAddTile } from "@celestia-island/hikari";
```

這個元件只在 Vue 函式庫中提供，沒有 Rust 鏡像。

## 空狀態

預設的方塊是置中的區塊——字形在說明文字上方——整個方塊都是點擊目標。`disabled` 會把它整個關掉。

```hikari tsx
import { HkAddTile } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" };

export default () => (
  <div style={row}>
    <HkAddTile>Add your first source</HkAddTile>
    <HkAddTile disabled>Unavailable in read-only mode</HkAddTile>
  </div>
);
```

## 清單末端

`compact` 把方塊變成細長、靠起點對齊的一列，讀起來像清單的最後一個成員，而不是浮在清單底下的一個按鈕。

```hikari tsx
import { HkAddTile } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const item: CSSProperties = { padding: "8px 12px", border: "1px solid #e4e4e7", borderRadius: "6px" };
const list: CSSProperties = { display: "flex", flexDirection: "column", gap: "8px", maxWidth: "360px" };

export default () => (
  <div style={list}>
    <div style={item}>Field: Title</div>
    <div style={item}>Field: Owner</div>
    <HkAddTile compact>Add another field</HkAddTile>
  </div>
);
```

## 互動

`click` 由整個方塊發出。範例每次按壓就在尾端附加一列。

```hikari tsx
import { ref } from "vue";
import { HkAddTile } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const item: CSSProperties = { padding: "8px 12px", border: "1px solid #e4e4e7", borderRadius: "6px" };
const list: CSSProperties = { display: "flex", flexDirection: "column", gap: "8px", maxWidth: "360px" };

export default () => {
  const fields = ref(["Title", "Owner"]);
  return (
    <div style={list}>
      {fields.value.map((field, index) => (
        <div key={index} style={item}>
          Field: {field}
        </div>
      ))}
      <HkAddTile
        compact
        onClick={() => {
          fields.value.push(`Field ${fields.value.length + 1}`);
        }}
      >
        Add another field
      </HkAddTile>
    </div>
  );
};
```

## 拖放區

`droppable` 接受檔案拖曳：檔案在上方時，方塊會罩上拖曳中的底色；放開時若至少有一個檔案，就以 `File[]` 與原生事件發出 `drop-files`。非檔案的放置會被忽略，所以事件永遠帶著至少一個檔案。檔案意味著什麼由宿主決定。注意處理器的名字：事件宣告為 `drop-files`，所以在 TSX 裡它的 prop 是 `onDrop-files`。

```hikari tsx
import { ref } from "vue";
import { HkAddTile } from "@celestia-island/hikari";

export default () => {
  const names = ref<string[]>([]);
  return (
    <div>
      <HkAddTile
        droppable
        onDrop-files={(files) => {
          names.value = files.map((file) => file.name);
        }}
      >
        Drop files here, or click to browse
      </HkAddTile>
      <p>{names.value.length === 0 ? "No files yet." : `Dropped: ${names.value.join(", ")}`}</p>
    </div>
  );
};
```

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `disabled` | `Boolean` | `false` | — |
| `droppable` | `Boolean` | `false` | — |
| `compact` | `Boolean` | `false` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `click` | `MouseEvent` |
| `drop-files` | `File[], DragEvent` |

<!-- api:end -->

## 無障礙

- 這個方塊是真的 `<button type="button">`：可聚焦，並對 Enter 與 Space 有反應；說明文字就是它的無障礙名稱。
- 停用的方塊同時拒絕拖曳與點擊——它從不取消 `dragover`，所以瀏覽器不允許放下。
- `icon` 接受一個元件（lucide 風格）；`icon` 插槽用任何可渲染節點取代預設字形。

## 相關元件

- [Button](./button.md) —— 不綁在清單上的動作。
- [HkFab](./fab.md) —— 頁面層級的「建立」動作。
