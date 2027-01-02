---
title: 日期時間欄位
icon: calendar-clock
component:
  layer: layer2
  group: fields
  order: 150
  vue: HkDateTimeField
---

# DateTimeField

`HkDateTimeField` 把 `HkDatePicker` 與 `HkTimePicker` 組合在一行帶標籤的欄位裡，儲存一個本地時間字串。`modelValue` 為 `YYYY-MM-DDTHH:mm`；尚未選擇或清除值時為 `""`。

此欄位與要求必填 `Date` 的 `HkDateTimePicker` 並存而不改動其 API：需要儲存字串的宿主在這裡取得字串契約。

- 只選擇日期或只選擇時間時會保留本地草稿，不觸發任何值。
- 日期與時間都齊全後才觸發一個完整字串，之後改動任一半都會保留另一半。
- 純函式 `parseLocalDateTime` 與 `formatLocalDateTime` 在不碰觸 DOM 的情況下拆分與拼回同一字串。

## 匯入

```tsx
import {
  HkDateTimeField,
  HDateTimeField,
  formatLocalDateTime,
  parseLocalDateTime,
  type LocalDateTimeParts,
} from "@celestia-island/hikari";
```

此元件僅提供 Vue 版本（沒有 Rust 對應元件），同一套件入口還匯出 `HDateTimeField` 別名、兩個純函式與 `LocalDateTimeParts` 類型。

## 用法

```hikari tsx
import { HkDateTimeField } from "@celestia-island/hikari";

const value = "2026-05-06T14:07";

export default () => (
  <HkDateTimeField
    label="Start time"
    modelValue={value}
  />
);
```

傳入 `""` 會顯示空欄位，設定 `clearable={false}` 可隱藏欄位層級的清除按鈕，`disabled` 會同時停用兩半。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `label` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `clearable` | `Boolean` | `true` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:modelValue` | `string` |

<!-- api:end -->

## 無障礙

- 根元素是一個帶標籤的分組：有 `label` 時由可見標題透過 `aria-labelledby` 命名，沒有 `label` 時分組使用本地化的 `aria-label`。
- 兩個選擇器分別把自己的觸發器命名為欄位的日期或時間部分，清除按鈕使用 `hikari::dateTimeField.clear` 的本地化名稱。
- 兩個內部選擇器都隱藏自己的清除按鈕，因此欄位只提供一個可預期的清除動作，停用狀態也會傳到兩個觸發器。

## 相關元件

- [File Field](./file-field.md) 採用相同的欄位模式：標題在上，下面是帶邊框的控制項。
- [Input](./input.md) 用於非本地日期時間值的普通文字輸入。
