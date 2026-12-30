---
title: 可編輯表格
icon: table-properties
component:
  layer: layer2
  group: tables-lists
  order: 20
  vue: HkEditableTable
---

# EditableTable 可編輯表格

`HkEditableTable` 是**組在** [HkTable](./table.md) **之上**的行內編輯外殼：網格、表頭節奏、列懸停、區段帶、捲動註冊，以及每一個結構／無障礙決定都留在那一個元件裡，而這個外殼在其上加上可編輯層——哪個插槽渲染一格、移除可負擔性放在哪裡、每個無效列一行驗證，以及網格下方的新增列帶。所以對 `HkTable` 內部的一次改動，會免費到達可編輯網格，而不是讓它們分叉。

它**僅限 Vue**——沒有 Rust 對應件，所以本頁沒有 `hikari rust` 圍欄；鏡像家族不帶網格的第二份實作，而要可編輯的 Rust 宿主，是把編輯器組進自己的格子，或以唯讀方式使用 [Table](./table.md)。

它完全**受控**：外殼從不改動 `rows`，也從不改動列物件。它發出意圖（`add`、`remove(row, index)`），由宿主套到自己的響應陣列；驗證是外殼在每次渲染時呼叫的純函式。那正是讓復原堆疊、伺服器草稿與未存變更防護得以可能的原因——也是為什麼編輯一格是*你的*編輯器發送到*你的*資料，外殼只提供位置與無障礙接線。

- 當列是唯讀、工作只是瀏覽或批次選取時，直接用 [HkTable](./table.md)——它也帶著這個外殼刻意不再暴露的特性（排序、拖曳、選取）。
- 當每筆記錄讀成標題／副標題／尾端控制項的一列比讀成欄位的網格更好時，用 [HkCardList](./card-list.md)。
- 這裡的新增／移除可負擔性是裸圖示按鈕；頁面層級的「建立」動作屬於頁面外觀裡的 [HkButton](./button.md)。

## 匯入

```tsx
import {
  HkEditableTable,
  type HkEditableColumn,
  type HkEditableCellSlotProps,
  type HkEditableRowErrorSlotProps,
} from "@celestia-island/hikari";
```

## 欄、列與插槽契約

欄的形狀是 `HkTable` 的精簡副本：`key`、`title`，以及選填的 `width`、`align` 與 `headerLabel`（字形欄的螢幕閱讀器專用名稱）。排序、拖曳與選取旗標不再暴露——外殼不轉發它們。

網格的格子來自**插槽配對**，每個欄 key 一對：

- `cell-<key>` —— 該欄的**顯示**。省略時，外殼讓 `HkTable` 把 `row[key]` 渲染成文字。
- `edit-<key>` —— **編輯器**：任何宿主擁有的元素（自己的 input、自己的 select、單純的 `contenteditable`）。編輯器在**表格啟用時**優先於顯示插槽；設了 `disabled` 時，外殼回落到顯示插槽，所以一個 `disabled` 旗標就把整個網格變成可讀的唯讀網格，宿主不必重新配置任何插槽。
- `row-error` —— 一個無效列的一行訊息。

兩個格子插槽收到同樣的負載 `{ row, value, index, error, errorId, disabled }`。`index` 是 0 起算的**顯示**位置（外殼自己查列用同一個索引），`error` 是該列的訊息或 `null`，而 `errorId` 是所渲染錯誤行的 id——該列乾淨時為 `null`，所以編輯器只在有東西可讀時把它綁到 `aria-describedby`。

`rowKey` 是必填的：它是列在網格 key 與錯誤行中的身分。`rowKey` 欄位缺值的列回落到它的顯示索引，與 `HkTable` 完全相同。

格子以插槽給出，而插槽函式以欄作為它的物件 key 收到，所以名稱要寫成帶引號的 key：`v-slots={{ "edit-name": … }}`。某一欄若沒有任何 `cell-<key>` 或 `edit-<key>`，該欄就維持 `HkTable` 自己的文字格。

```hikari tsx
import {
  HkEditableTable,
  HkInput,
  type HkEditableCellSlotProps,
  type HkEditableColumn,
} from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

interface Tier {
  id: string;
  name: string;
  price: string;
}

const frame: CSSProperties = { width: "560px" };

const columns: HkEditableColumn[] = [
  { key: "name", title: "Plan" },
  { key: "price", title: "Unit price", align: "right", width: "180px" },
];

const rows = ref<Tier[]>([
  { id: "t-1", name: "Standard", price: "49" },
  { id: "t-2", name: "", price: "12" },
]);

function update(id: string, key: "name" | "price", next: string) {
  rows.value = rows.value.map((row) => (row.id === id ? { ...row, [key]: next } : row));
}

const editor = (key: "name" | "price") =>
  ({ row, value, errorId, disabled }: HkEditableCellSlotProps) => (
    <HkInput
      modelValue={String(value ?? "")}
      disabled={disabled}
      aria-describedby={errorId ?? undefined}
      onUpdate:modelValue={(next: string) => update(String(row.id), key, next)}
    />
  );

const validate = (row: Record<string, unknown>) => {
  const name = String(row.name ?? "").trim();
  const price = String(row.price ?? "").trim();
  if (!name) return "A plan needs a name.";
  if (!price) return "The unit price is required.";
  return null;
};

export default () => (
  <div style={frame}>
    <HkEditableTable
      columns={columns}
      rows={rows.value}
      rowKey="id"
      validate={validate}
      canAdd
      canRemove={() => rows.value.length > 1}
      onAdd={() => {
        rows.value = [...rows.value, { id: `t-${rows.value.length + 1}`, name: "", price: "" }];
      }}
      onRemove={(row: Record<string, unknown>) => {
        rows.value = rows.value.filter((entry) => entry.id !== row.id);
      }}
      v-slots={{ "edit-name": editor("name"), "edit-price": editor("price") }}
    />
  </div>
);
```

那張卡片有兩個細節值得讀出來：第二列以空名稱開頭，所以它的訊息行在任何人碰它**之前**就在網格下方——既有列上的必填欄位從首次繪製就不合法，這就是為什麼預設行會命名該列（「Row 2: …」）。而 `canRemove` 在只剩一列時回傳 `false`，所以最後一列的垃圾桶按鈕渲染成停用而不是消失。

## 驗證行與唯讀開關

`validate(row, rows)` **每次渲染對每一列**都被呼叫，絕不跨變更快取：就地改動巢狀欄位的宿主（`row.email` 上的 `v-model`）仍得到新鮮訊息，因為陣列身分才是真相。`null`、空字串或非字串的回傳都算乾淨；其他都算無效。

外殼擁有訊息*去哪裡*與*帶什麼 id*，不擁有它們的措辭。每個無效列在網格下方的禮貌即時區域裡得到一個 `<li>`，以列身分為 key，並帶上傳給格子的 `errorId`；預設文字是本地化的「Row N: message」（1 起算，所以第一列是「Row 1」），而 `row-error` 插槽以宿主自己的文案取代它。該列的移除按鈕包裝也帶 `data-row-invalid`，好讓樣式表為尾端格上色——網格本身沒有無效列著色。

`disabled` 是整個網格的單一開關：每個編輯器插槽回落到它的顯示插槽，移除按鈕與新增帶無作用，而根帶 `data-disabled`。什麼都不需要重新配置插槽。

```hikari tsx
import {
  HkEditableTable,
  HkInput,
  type HkEditableCellSlotProps,
  type HkEditableColumn,
} from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "560px" };

const columns: HkEditableColumn[] = [
  { key: "key", title: "Environment variable" },
  { key: "value", title: "Value" },
];

const rows = [
  { id: "v-1", key: "DATABASE_URL", value: "" },
  { id: "v-2", key: "LOG_LEVEL", value: "debug" },
];

const validate = (row: Record<string, unknown>) =>
  String(row.value ?? "").trim() ? null : `${String(row.key)} has no value.`;

const readOnlyEditor = ({ value, errorId }: HkEditableCellSlotProps) => (
  <HkInput modelValue={String(value ?? "")} disabled aria-describedby={errorId ?? undefined} />
);

export default () => (
  <div style={frame}>
    <HkEditableTable
      columns={columns}
      rows={rows}
      rowKey="id"
      validate={validate}
      disabled
      canRemove={() => true}
      canAdd
      v-slots={{
        "edit-key": readOnlyEditor,
        "edit-value": readOnlyEditor,
        "row-error": ({ index, error }: { index: number; error: string }) => (
          <span>{`Line ${index + 1}: ${error}`}</span>
        ),
      }}
    />
  </div>
);
```

那個網格從頭到尾是停用的，而它仍顯示讀者需要的一切：編輯器以停用狀態渲染，`DATABASE_URL` 播報它自己的驗證行（由 `row-error` 插槽重寫），而新增帶與移除按鈕存在但無作用。注意這裡各列的形狀——`value` 是宿主通常會編輯的格子，所以請在編輯器旁邊保留一個顯示插槽：沒有 `cell-value` 的網格，在*任何*時候都回落到 `row[key]` 作為純 HkTable 文字，而那個回落會丟掉顯示插槽所加的格式。

## 新增、移除與尾端欄

`canAdd` 在網格下方渲染標準新增動詞——24px ghost 加號純圖示按鈕（可存取名來自 addLabel），按下時發出不帶負載的 `add`，由宿主附加自己的草稿列。`canRemove` 是**逐列閘門**：只要提供它，就渲染一個合成尾端欄（寬 48px、右對齊、以螢幕閱讀器專用的「Row actions」標籤作表頭），而每一列得到一顆 ghost 垃圾桶按鈕，除非閘門對它回傳 `false`。移除按鈕在整個表格停用時停用、停止傳播好讓 `HkTable` 的複製層與列處理器永看不到那次按壓，並以它所渲染的那一列發出 `remove(row, index)`——宿主可以依身分過濾，而不是信任索引。

`addLabel`、`emptyText`、`caption` 與預設字串都經由函式庫的 i18n 表（`hikari::editableTable.*`）本地化；傳 `emptyText` 是網格說出比「No rows yet」更具體內容的方式。

第三個樣本也展示外殼自己的生命週期：空網格保留它的表頭，所以空狀態是一格而不是空白表面。

```hikari tsx
import {
  HkEditableTable,
  HkInput,
  type HkEditableCellSlotProps,
  type HkEditableColumn,
} from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

interface CustomField {
  id: string;
  label: string;
  hint: string;
}

const frame: CSSProperties = { width: "520px" };

const columns: HkEditableColumn[] = [
  { key: "label", title: "Field" },
  { key: "hint", title: "Hint" },
];

const rows = ref<CustomField[]>([]);

function update(id: string, key: "label" | "hint", next: string) {
  rows.value = rows.value.map((row) => (row.id === id ? { ...row, [key]: next } : row));
}

const editor = (key: "label" | "hint") =>
  ({ row, value, errorId, disabled }: HkEditableCellSlotProps) => (
    <HkInput
      modelValue={String(value ?? "")}
      disabled={disabled}
      aria-describedby={errorId ?? undefined}
      onUpdate:modelValue={(next: string) => update(String(row.id), key, next)}
    />
  );

const validate = (row: Record<string, unknown>) =>
  String(row.label ?? "").trim() ? null : "Give the field a label.";

export default () => (
  <div style={frame}>
    <HkEditableTable
      columns={columns}
      rows={rows.value}
      rowKey="id"
      caption="Custom form fields"
      emptyText="No custom field yet"
      canAdd
      validate={validate}
      onAdd={() => {
        rows.value = [...rows.value, { id: `f-${rows.value.length + 1}`, label: "", hint: "" }];
      }}
      onRemove={(row: Record<string, unknown>) => {
        rows.value = rows.value.filter((entry) => entry.id !== row.id);
      }}
      v-slots={{ "edit-label": editor("label"), "edit-hint": editor("hint") }}
    />
  </div>
);
```

空卡片仍保有它的表頭與它的說明；按新增帶會落下一列草稿，其空的標籤立刻升起驗證行，而沒有 `canRemove` 閘門時網格完全沒有尾端欄——移除可負擔性是選擇啟用的，不是預設。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `columns` | `Array as PropType<HkEditableColumn[]>` | — | ✓ |
| `rows` | `Array as PropType<Record<string, unknown>[]>` | `() => [] as Record<string, unknown>[]` | — |
| `rowKey` | `String` | — | ✓ |
| `validate` | <code>Function as PropType&lt; (row: Record&lt;string, unknown&gt;, rows: Record&lt;string, unknown&gt;[]) =&gt; string &#124; null &gt;</code> | `undefined` | — |
| `canAdd` | `Boolean` | `false` | — |
| `canRemove` | `Function as PropType<(row: Record<string, unknown>) => boolean>` | `undefined` | — |
| `addLabel` | `String` | `undefined` | — |
| `emptyText` | `String` | `undefined` | — |
| `caption` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `add` | — |
| `remove` | `Record<string, unknown>, number` |

<!-- api:end -->

## 無障礙

- 網格就是 `HkTable`，所以它的語意是表格的：真正的 `<table>` 配一個 `<thead>`、每欄的欄標題，以及作為表格名稱的螢幕閱讀器專用 `caption`。空網格仍渲染它的表頭列加上「no rows」格，而那一格由外殼以 `emptyText` 填入，而不是 HkTable 自己的預設。
- 每個無效列的訊息是網格下方 `aria-live="polite"` 區域裡的一個 `<li>`，而每一個都帶上傳給格子插槽的生成 id 作為 `errorId`。把該 id 綁到編輯器的 `aria-describedby`，螢幕閱讀器使用者就會連著欄位聽到訊息，而不是只在離開欄位之後。乾淨列的 id 是 `null`，所以要條件性綁定。
- 尾端移除按鈕的無障礙名稱是「`Remove row` + 1 起算的列號」，而尾端欄的表頭格以「Row actions」作為它的 `aria-label`（沒有可見文字）——移除可負擔性在兩個方向都被命名。
- 新增動詞是標準的 24px ghost 加號純圖示按鈕，由 `addLabel` 標示（預設本地化為「Add row」），所以它在網格之後的自然 Tab 順序中可達，並播報自己新增的是什麼。
- `disabled` 不是純視覺狀態：編輯器不見了（顯示插槽接管）、移除按鈕帶原生 `disabled` 屬性並離開 Tab 順序，新增按鈕也一樣。不要用停用一個網格來表達某一列「還不能編輯」——請改用該列自己的編輯器狀態。

## 相關元件

- [HkTable](./table.md) —— 這個外殼所組成的網格；排序、拖曳、選取與列動作住在那裡。
- [HkInput](./input.md) —— 多數格子所用的編輯器，帶自己的標籤／提示／錯誤接線。
- [HkButton](./button.md) —— 頁面層級的建立動作，而新增帶不是它。
- [HkCardList](./card-list.md) —— 列形狀的替代方案，用於讀成行比讀成欄更好的記錄。
