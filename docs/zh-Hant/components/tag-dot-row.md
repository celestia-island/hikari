---
title: TagDotRow 標籤點列
icon: rainbow
component:
  layer: layer1
  group: data-display
  order: 80
  vue: HkTagDotRow
  rust: TagDotRow
---

# TagDotRow 標籤點列

`HkTagDotRow` 是可切換彩色圓點的水平條：每個標籤一個圓點、下方是它的說明、按一次就切換——Finder 的標籤挑選器作為控制項。標籤是與領域無關的 `{ key, color, label }` 三元組：宿主擁有詞彙與它的翻譯，這一列只擁有幾何與狀態。它說統一的選單項目規格，所以在 `HkMenu` 頁首／頁腳插槽、`HkMenuPanel` 或彈出層裡，這一條保持選單節奏，並在手機底板裡隨那個樣式表的 token 長大。

- 按壓只以標籤 key 發出 `toggle`——它永不關閉周圍的選單，所以一次造訪能翻好幾個標籤。宿主決定切換意味著什麼。
- *已套用*的標籤帶 `data-active`、`aria-pressed="true"` 與自己顏色的柔和環；未套用的退到 40% 不透明度而不是消失。
- 當標籤清單很長、可搜尋、或必須就地建立時，一排圓點是錯誤的控制項——請用帶自己搜尋欄位的標籤挑選器。內容上單一、唯讀的標籤是 [Tag](./tag.md)。

## 匯入

```tsx
import { HkTagDotRow, type HkTagDot } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TagDotRow, HkTagDot, EventHandler
use hikari_components::prelude::*; // rsx!, VNode
```

## 標籤與它們的狀態

`tags` 的每個條目帶穩定 `key`（`toggle` 交回的值）、`color`（任何 CSS 顏色——十六進位、`rgb()`、`var()` 引用；它逐字寫進圓點的 `--hk-tag-color`）、選填 `label` 與兩個旗標 `active` / `disabled`。沒有標籤的圓點只渲染圓盤；停用圓點經由原生 `disabled` 屬性變暗且永不切換。

```hikari tsx
import { HkTagDotRow, type HkTagDot } from "@celestia-island/hikari";

const tags: HkTagDot[] = [
  { key: "red", color: "#ef4444", label: "Red", active: true },
  { key: "amber", color: "#f59e0b", label: "Amber" },
  { key: "green", color: "#22c55e", label: "Green" },
  { key: "blue", color: "#3b82f6", label: "Blue", disabled: true },
  { key: "violet", color: "var(--hk-color-primary, #8b5cf6)" },
];

export default () => <HkTagDotRow tags={tags} label="Tags" />;
```

```hikari rust
rsx! {
    TagDotRow {
        label: Some("Tags".to_string()),
        tags: vec![
            HkTagDot { key: "red".to_string(), color: "#ef4444".to_string(), label: Some("Red".to_string()), active: true, ..Default::default() },
            HkTagDot { key: "amber".to_string(), color: "#f59e0b".to_string(), label: Some("Amber".to_string()), ..Default::default() },
            HkTagDot { key: "green".to_string(), color: "#22c55e".to_string(), label: Some("Green".to_string()), ..Default::default() },
            HkTagDot { key: "blue".to_string(), color: "#3b82f6".to_string(), label: Some("Blue".to_string()), disabled: true, ..Default::default() },
            HkTagDot::new("violet", "var(--hk-color-primary, #8b5cf6)"),
        ],
    }
}
```

下面的 Vue 條是活的：按一個圓點會在局部狀態翻轉它的 `active` 旗標，所以已套用環與退後的圓盤隨你的按壓移動。上面的 Rust 圍欄是同一條條的靜止圖——快照顯示一個已套用標籤、兩個活的與一個停用的，而它裡面什麼都不動，直到宿主以新的 `active` 旗標重新渲染。

## 切換

`toggle` 以標籤的 `key` 觸發——每次按壓一次，只有活的圓點。這一列不保持自己的狀態：它從你傳回的 `tags` 重新渲染，所以丟掉事件的宿主渲染一條永不改變的條。Vue 範例裡被按的 key 在局部陣列裡翻轉；Rust 鏡像取處理器並渲染同樣的靜止條，因為閘門沒有瀏覽器跑。

```hikari tsx
import { ref } from "vue";
import { HkTagDotRow, type HkTagDot } from "@celestia-island/hikari";

const palette: HkTagDot[] = [
  { key: "urgent", color: "#ef4444", label: "Urgent" },
  { key: "review", color: "#f59e0b", label: "Review" },
  { key: "shipped", color: "#22c55e", label: "Shipped" },
];
const applied = ref<string[]>([]);

const onToggle = (key: string) => {
  applied.value = applied.value.includes(key)
    ? applied.value.filter((entry) => entry !== key)
    : [...applied.value, key];
};

export default () => (
  <HkTagDotRow
    label="Tags"
    tags={palette.map((tag) => ({ ...tag, active: applied.value.includes(tag.key) }))}
    onToggle={onToggle}
  />
);
```

```hikari rust
rsx! {
    TagDotRow {
        label: Some("Tags".to_string()),
        tags: vec![
            HkTagDot { key: "urgent".to_string(), color: "#ef4444".to_string(), label: Some("Urgent".to_string()), active: true, ..Default::default() },
            HkTagDot { key: "review".to_string(), color: "#f59e0b".to_string(), label: Some("Review".to_string()), ..Default::default() },
            HkTagDot { key: "shipped".to_string(), color: "#22c55e".to_string(), label: Some("Shipped".to_string()), ..Default::default() },
        ],
        on_toggle: Some(EventHandler::new(|_key: String| {})),
    }
}
```

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `tags` | `Array as PropType<HkTagDot[]>` | — | ✓ |
| `label` | `String` | `undefined` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `toggle` | — |

### Rust

**屬性** — `TagDotRow`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `tags` | `Vec<HkTagDot>` | `[]` | The tags in render order (Vue: `tags`, required there; the Rust default is the empty strip, which renders the group shell only). |
| `label` | `Option<String>` | `None` | Accessible name for the whole group (Vue: `label`; absent → no `aria-label` attribute, exactly like Vue's undefined). |
| `on_toggle` | `Option<EventHandler<String>>` | `None` | A dot was pressed; carries the tag `key` (Vue: the `toggle` emit). |

<!-- api:end -->

## 無障礙

- 根是帶 `role="group"` 的 `div`；`label` 成為它的 `aria-label`。沒有它時這一組沒有自己的名稱——個別按鈕仍有。
- 每個圓點都是真 `<button type="button">`，其無障礙名稱是它的 `label`，標籤沒有說明時是它的 `key`。顏色永不是唯一通道：已套用圓點也是 `aria-pressed="true"`。
- `aria-pressed` 永遠存在（永不省略），所以螢幕閱讀器播報開與關兩種狀態，不同於樣式表為環所用的「只在存在」的 `data-active` 標記。
- 停用標籤帶原生 `disabled` 屬性，所以它被 Tab 順序跳過並被播報為不可用，而不是默默忽略按壓。
- 原生 `title` 是刻意的分割：Vue 刻意省略它（說明 span 已顯示標籤，而 `aria-label` 涵蓋純圓點情形），而 Rust 鏡像在說明存在時發出 `title={label}`——所以指標提示只存在於那裡。

## 相關元件

- [Tag](./tag.md) —— 內容上單一唯讀的標籤。
- [HkIconChip](./icon-chip.md) —— 裝飾性前導字形，當標記是圖示而不是顏色時。
- [HkStatusPill](./status-pill.md) —— 不是控制項的緊湊狀態讀數。
