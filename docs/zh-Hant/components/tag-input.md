---
title: TagInput 標籤輸入框
icon: tags
component:
  layer: layer1
  group: text-inputs
  order: 90
  vue: HkTagInput
  rust: TagInput
---

# TagInput 標籤輸入框

`HkTagInput` 是標籤編輯欄位：已選標籤以可關閉晶片住在欄位裡，而一個可搜尋的目錄面板切換成員資格。值是排序的 key 陣列——順序是宿主狀態，加入追加、移除就地拼接、重排寫回同樣的順序。

- 規範十進位文字的單一金額是 [HkMoneyInput](./money-input.md)；帶單位的 token 預算是 [HkTokenInput](./token-input.md)。
- `{{ token }}` 佔位的填充模板是 [HkTemplateField](./template-field.md)——那裡的晶片是字串的渲染，不是 key 陣列。

## 匯入

```tsx
import { HkTagInput, type HkTagOption } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TagInput, TagOption, TagInputSize
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

元件不擁有選取狀態：`add` / `remove` 以 key 觸發、`update:modelValue` 以完整下一個陣列觸發，而宿主把 prop 寫回。

## 目錄與面板

`options` 是面板所列的目錄——每個選項都維持列出，已選時帶勾選字形，所以「這個標籤用了嗎」一趟可讀。列是嚴守群組的：先已選選項，依宿主的 `modelValue` 順序，然後未選選項依目錄順序。切換永不關閉面板，而查詢在兩個群組內篩選而不重排它們。目錄沒有的 key 以原始 key 作為晶片標籤渲染，所以自訂標籤在目錄編輯後存活。

```hikari tsx
import { ref, type CSSProperties } from "vue";
import { HkTagInput, type HkTagOption } from "@celestia-island/hikari";

const catalog: HkTagOption[] = [
  { key: "eu-west", label: "Europe (West)", meta: "fra1", flag: "🇪🇺" },
  { key: "us-east", label: "United States (East)", meta: "iad1", flag: "🇺🇸" },
  { key: "ap-northeast", label: "Asia Pacific (North-East)", meta: "hnd1", flag: "🇯🇵" },
  { key: "legacy", label: "Legacy cluster", meta: "retired", disabled: true },
];
const column: CSSProperties = { maxWidth: "26rem" };
const regions = ref<readonly string[]>(["eu-west", "us-east"]);

export default () => (
  <div style={column}>
    <HkTagInput
      modelValue={regions.value}
      onUpdate:modelValue={(keys: string[]) => {
        regions.value = keys;
      }}
      options={catalog}
      label="Deployment regions"
      hint="The first region is the primary one."
    />
  </div>
);
```

```hikari rust
let catalog = vec![
    TagOption { key: "eu-west".to_string(), label: "Europe (West)".to_string(), meta: Some("fra1".to_string()), flag: Some("🇪🇺".to_string()), ..Default::default() },
    TagOption { key: "us-east".to_string(), label: "United States (East)".to_string(), meta: Some("iad1".to_string()), flag: Some("🇺🇸".to_string()), ..Default::default() },
    TagOption { key: "ap-northeast".to_string(), label: "Asia Pacific (North-East)".to_string(), meta: Some("hnd1".to_string()), flag: Some("🇯🇵".to_string()), ..Default::default() },
    TagOption { key: "legacy".to_string(), label: "Legacy cluster".to_string(), meta: Some("retired".to_string()), disabled: true, ..Default::default() },
];
rsx! {
    div { style: "max-width:26rem",
        TagInput {
            model_value: vec!["eu-west".to_string(), "us-east".to_string()],
            options: catalog,
            label: Some("Deployment regions".to_string()),
            hint: Some("The first region is the primary one.".to_string()),
            id: Some("regions".to_string()),
        }
    }
}
```

Rust 鏡像把面板就地渲染成欄位最後一個子節點；Vue 把它 teleport 到共用彈出表面（桌機是彈出層、手機是底部底板），而外部關閉與層疊歸宿主。

## 自由文字標籤與容量

`allowCustom` 時打的查詢提供尾端「Use …」列，所以欄位也能建立值。`maxTags` 是容量上限：到上限時每個加入可負擔性都變無作用，而晶片的 × 仍移除——滿了的欄位永遠可以清空。

```hikari tsx
import { ref, type CSSProperties } from "vue";
import { HkTagInput, type HkTagOption } from "@celestia-island/hikari";

const catalog: HkTagOption[] = [
  { key: "cors", label: "CORS origin", keywords: "http tls" },
  { key: "admin", label: "Admin keyword" },
  { key: "beta", label: "Beta flag" },
];
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "26rem" };
const keywords = ref<readonly string[]>(["cors", "beta"]);

export default () => (
  <div style={column}>
    <HkTagInput
      modelValue={keywords.value}
      onUpdate:modelValue={(keys: string[]) => {
        keywords.value = keys;
      }}
      options={catalog}
      allowCustom
      maxTags={3}
      label="Request filters"
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:26rem",
        TagInput {
            model_value: vec!["cors".to_string(), "beta".to_string()],
            options: vec![
                TagOption { key: "cors".to_string(), label: "CORS origin".to_string(), keywords: Some("http tls".to_string()), ..Default::default() },
                TagOption { key: "admin".to_string(), label: "Admin keyword".to_string(), ..Default::default() },
                TagOption { key: "beta".to_string(), label: "Beta flag".to_string(), ..Default::default() },
            ],
            allow_custom: true,
            max_tags: 3,
            label: Some("Request filters".to_string()),
            id: Some("filters".to_string()),
        }
    }
}
```

## 尺寸

`size` 選欄位高度——`sm`、`md`（預設）、`lg`——而晶片隨它縮放：`sm` 保持小晶片，其他每級用中晶片。`disabled` 完全移除行內 input，因為停用控制項不得可聚焦，並把佔位渲染成靜態文字；盒子於是自己帶說明，以 `role="group"`。

```hikari tsx
import { type CSSProperties } from "vue";
import { HkTagInput, type HkTagOption } from "@celestia-island/hikari";

const catalog: HkTagOption[] = [
  { key: "ops", label: "Ops" },
  { key: "billing", label: "Billing" },
];
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "24rem" };

export default () => (
  <div style={column}>
    <HkTagInput modelValue={["ops"]} options={catalog} size="sm" label="Small" />
    <HkTagInput modelValue={["ops", "billing"]} options={catalog} size="md" label="Medium" />
    <HkTagInput modelValue={["ops"]} options={catalog} size="lg" label="Large" />
    <HkTagInput modelValue={["ops"]} options={catalog} disabled label="Disabled" placeholder="No tags" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:24rem",
        TagInput {
            model_value: vec!["ops".to_string()],
            options: vec![
                TagOption { key: "ops".to_string(), label: "Ops".to_string(), ..Default::default() },
                TagOption { key: "billing".to_string(), label: "Billing".to_string(), ..Default::default() },
            ],
            size: TagInputSize::Sm,
            label: Some("Small".to_string()),
            id: Some("tags-sm".to_string()),
        }
        TagInput {
            model_value: vec!["ops".to_string(), "billing".to_string()],
            options: vec![
                TagOption { key: "ops".to_string(), label: "Ops".to_string(), ..Default::default() },
                TagOption { key: "billing".to_string(), label: "Billing".to_string(), ..Default::default() },
            ],
            size: TagInputSize::Md,
            label: Some("Medium".to_string()),
            id: Some("tags-md".to_string()),
        }
        TagInput {
            model_value: vec!["ops".to_string()],
            options: vec![
                TagOption { key: "ops".to_string(), label: "Ops".to_string(), ..Default::default() },
                TagOption { key: "billing".to_string(), label: "Billing".to_string(), ..Default::default() },
            ],
            size: TagInputSize::Lg,
            label: Some("Large".to_string()),
            id: Some("tags-lg".to_string()),
        }
        TagInput {
            model_value: vec!["ops".to_string()],
            options: vec![
                TagOption { key: "ops".to_string(), label: "Ops".to_string(), ..Default::default() },
                TagOption { key: "billing".to_string(), label: "Billing".to_string(), ..Default::default() },
            ],
            disabled: true,
            label: Some("Disabled".to_string()),
            placeholder: Some("No tags".to_string()),
            id: Some("tags-off".to_string()),
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `modelValue` | `Array as PropType<readonly string[]>` | `() => [] as readonly string[]` | — |
| `options` | `Array as PropType<readonly HkTagOption[]>` | `() => [] as readonly HkTagOption[]` | — |
| `allowCustom` | `Boolean` | `false` | — |
| `label` | `String` | `undefined` | — |
| `placeholder` | `String` | `undefined` | — |
| `hint` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `maxTags` | `Number` | `undefined` | — |
| `searchPlaceholder` | `String` | `undefined` | — |
| `emptyText` | `String` | `undefined` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:modelValue` | `string[]` |
| `add` | `string` |
| `remove` | `string` |
| `update:open` | `boolean` |

### Rust

**屬性** — `TagInput`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `model_value` | `Vec<String>` | `[]` | Selected keys, IN HOST ORDER (order is meaningful to hosts; add appends, remove splices). |
| `options` | `Vec<TagOption>` | `[]` | The catalog the panel lists. |
| `allow_custom` | `bool` | `false` | Offer the trailing "Use “&lt;query&gt;”" row (free-text tags). |
| `label` | `Option<String>` | `None` | Field caption; also names the panel and the control. |
| `placeholder` | `Option<String>` | `None` | Shown inside the field while no tag &amp; query — the inline input's placeholder. |
| `hint` | `Option<String>` | `None` | Muted helper line under the field. |
| `disabled` | `bool` | `false` | — |
| `size` | `TagInputSize` | `TagInputSize::Md` | — |
| `max_tags` | `u32` | `0` | Capacity cap; 0 means unlimited. |
| `search_placeholder` | `Option<String>` | `None` | Search field placeholder; falls back to `t("hikari::tagInput.search", "Search")`. |
| `empty_text` | `Option<String>` | `None` | "No matches" row text; falls back to `t("hikari::tagInput.empty", "No matches")`. |
| `id` | `Option<String>` | `None` | Element id the caption's `for` points at, and the seed of the listbox / row / custom stop ids (Vue generates one with `useId`; tairitsu has no analogue, so nothing is emitted when this is `None`). |
| `listbox_id` | `Option<String>` | `None` | Explicit listbox id; derived as `{id}-listbox` when omitted. |
| `open` | `bool` | `false` | Panel visibility (Vue: the local `open`). |
| `query` | `String` | `""` | The inline query (Vue: the local `query`). |
| `active_index` | `i32` | `-1` | The keyboard cursor: an index into the stops, `-1` = nothing active (Vue: the local `activeIndex`). |
| `onupdate_model_value` | `Option<EventHandler<Vec<String>>>` | `None` | Vue: `update:modelValue` — the full next array. |
| `onadd` | `Option<EventHandler<String>>` | `None` | Vue: the `add` emit (fires before `update:modelValue`). |
| `onremove` | `Option<EventHandler<String>>` | `None` | Vue: the `remove` emit (fires before `update:modelValue`). |
| `onupdate_open` | `Option<EventHandler<bool>>` | `None` | Vue: the `open` emit (every open/close edge). |
| `onquery` | `Option<EventHandler<String>>` | `None` | The inline query's writer — the Rust-side stand-in for Vue's local `query` ref writes (row filtering, "Use …" consumption). |
| `onactive` | `Option<EventHandler<i32>>` | `None` | The cursor's writer — the Rust-side stand-in for Vue's local `activeIndex` writes. |

<!-- api:end -->

## 無障礙

- 行內 input 是 combobox：`role="combobox"`、`aria-expanded`、`aria-controls`（listbox id）與 `aria-autocomplete="list"`；列是帶 `aria-selected` 的 `role="option"`，而作用中列以 `aria-activedescendant` 發布，所以焦點永不離開欄位。
- ArrowDown / ArrowUp 走過可見列與自訂列（永遠是最後停靠點），兩端繞回；Enter 啟動作用中列，而沒有作用中時它加入查詢還加得了的第一列——已選列永不是盲目 Enter 的目標，所以 Enter 無法移除使用者正在看的標籤。
- 空查詢上按 Backspace 移除最後一個標籤；Escape 折疊面板一次，永不丟棄已提交的標籤。
- Alt+ArrowUp / Alt+ArrowDown 把作用中已選列在已選群組內移一格——重排的鍵盤那一半，在群組邊緣硬停。
- 雪佛龍是由欄位標題命名的真按鈕（`label`，否則本地化「Tags」），而每個晶片的 × 命名它所移除的標籤。

## 相關元件

- [HkMoneyInput](./money-input.md) —— 規範十進位文字上的貨幣金額。
- [HkTokenInput](./token-input.md) —— 帶單位選擇器的 token 預算。
- [HkTemplateField](./template-field.md) —— `{{ token }}` 填充模板的編輯器。
- [HkPlaceholderMarquee](./placeholder-marquee.md) —— 放不下的佔位所用的溢出策略。
