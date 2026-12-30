---
title: 速率標籤
icon: activity
component:
  layer: layer1
  group: data-display
  order: 115
  vue: HkRateTag
  rust: RateTag
---

# RateTag

`HkRateTag` 是一個傳輸速率讀數：一條橫線承載明亮的 `formatBytes` 數值（IEC 位元組刻度——B / KiB / MiB / GiB，等寬數字），後接弱化的「/s」單位片段——例如 `1.2 MiB/s`。它是通用的業務部件，而不是表單欄位：宿主在表格、底欄和狀態列裡渲染緊湊的逐列速率，數值跟隨 prop 即時變化。

- 數值就是該量級的純 `formatBytes` 結果——「每秒」由弱化的 `/s` 單位片段承載。
- 非有限或負數輸入渲染確定的 `0 B` 值；完整的 `0 B/s` 三段仍會渲染——空狀態由呼叫方負責。
- 該讀數是無殼的：外層晶片負責內邊距、背景與圓角——在載入底欄裡就是 `HkTag size="sm"`。

## 匯入

```tsx
import { HkRateTag } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // RateTag
use hikari_components::prelude::*; // rsx!, VNode
```

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `bytesPerSecond` | `Number as PropType<number>` | — | ✓ |

### Rust

**屬性** — `RateTag`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `bytes_per_second` | `f64` | `0.0` | Bytes per second; non-finite / negative renders the deterministic "0 B" value. |

<!-- api:end -->

## 用法——載入底欄的速度晶片

第一個消費者是工作區載入底欄：下載列把讀數停在本列右端的 `HkTag size="sm"` 晶片裡，標籤句子省略號收縮時，每一列的速度都讀在同一個視覺地址上。

```hikari tsx
import { HkRateTag, HkTag } from "@celestia-island/hikari";

export default () => (
  <HkTag size="sm" class="s-loading-dock__speed" aria-hidden="true">
    <HkRateTag bytesPerSecond={1258291.2} />
  </HkTag>
);
```