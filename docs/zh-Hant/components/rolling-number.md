---
title: RollingNumber 滾動數字
icon: binary
component:
  layer: layer1
  group: data-display
  order: 130
  vue: HkRollingNumber
  rust: RollingNumber
---

# RollingNumber 滾動數字

`HkRollingNumber` 把值渲染成每字一格的儲存格，而當某個數字改變時，舊數字向上滑出、新數字滑入——一個純 CSS keyframe，沒有計數器，沒有相依。它是使用者看著時會變動的數字所用的讀數：即時 token 計數、計時器、額度餘額。所有不是變動中 ASCII 數字的東西都留在原處作為普通字元，所以 `1,234.56` 保留它的分隔符，只有真正動了的數字會滾。

- 值被切成字元而不是數字：長度改變會重建儲存格清單而什麼都不動畫，而改變的 `,`、`.` 或 `-` 就地交換。只有 `/^[0-9]$/` 會滾。
- 從不變動的數字是純文字；必須在欄裡逐位對齊的數字是 [HkPrice](./price.md) 的 `tabular-nums`。
- 動畫是裝飾：`prefers-reduced-motion` 下滾動關閉，新數字靜止出現，那是同樣的終態。

## 匯入

```tsx
import { HkRollingNumber } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // RollingNumber
use hikari_components::prelude::*; // rsx!, VNode
```

Vue 形態是受控的：傳 `value`（`number | string`，必填）並在數字改變時重新渲染。Rust 形態是同一個逐字元狀態機的靜止版——它渲染交給它的值，所以下面的範例顯示靜態讀數。

## 字元與儲存格

每個字元是自己的格，所以元件永不猜數字在哪裡。金額數字把分組逗號與小數點保留為普通格；時鐘保留它的冒號；百分比保留它的符號。數字是唯一能滾的格。

```hikari tsx
import { HkRollingNumber } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", fontSize: "28px", fontWeight: "600" };

export default () => (
  <div style={column}>
    <HkRollingNumber value="1,234.56" />
    <HkRollingNumber value="99.9%" />
    <HkRollingNumber value="04:59" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;font-size:28px;font-weight:600",
        RollingNumber { value: "1,234.56".to_string() }
        RollingNumber { value: "99.9%".to_string() }
        RollingNumber { value: "04:59".to_string() }
    }
}
```

## 什麼會滾

兩條規則決定動畫，而兩者都來自字元切分。若字元數改變——`9` 到 `10`、`99` 到 `100`——儲存格清單被重建而什麼都不動畫，因為沒有任何位置能被稱為持有「同一個」數字。若數目不變，每個字元改變的位置變成攜帶舊與新數字的滾動槽，而未動的位置保持靜止。

接著滾動提交：keyframe 宣告為 `forwards`，所以靜止的 DOM 已經在提交格會放的位置顯示新數字，而下一次渲染發出普通字元格。350 ms 的保底會提交 `animationend` 永不觸發的滾動——全域動畫開關把 keyframe 停在 0%，沒有它舊數字會永遠可見。

動畫到不了靜止快照，所以下面 Rust 範例渲染已提交的讀數；在瀏覽器裡同樣兩個數字會在不同之處滾動。

```hikari tsx
import { HkRollingNumber } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "32px", alignItems: "baseline", fontSize: "24px" };

export default () => (
  <div style={row}>
    <HkRollingNumber value="128" />
    <HkRollingNumber value="129" />
    <HkRollingNumber value="1,000" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:32px;align-items:baseline;font-size:24px",
        RollingNumber { value: "128".to_string() }
        RollingNumber { value: "129".to_string() }
        RollingNumber { value: "1,000".to_string() }
    }
}
```

## 實例 key

Rust 鏡像在渲染之外追蹤每個儲存格的前一個字元，以 `instance_key` 為 key；沒有 key 時每個未給 key 的實例共用一個槽，所以渲染不同值的兩個滾動數字可能在滾動播放時短暫顯示彼此的前一個數字。可能發生時請為每個數字傳不同的 key。那個 key 僅限鏡像：Vue 的狀態是按元件實例的，不需要 prop。

```hikari tsx
import { HkRollingNumber } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", fontSize: "20px" };

export default () => (
  <div style={column}>
    <HkRollingNumber value="8,231" />
    <HkRollingNumber value="16,462" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;font-size:20px",
        RollingNumber {
            value: "8,231".to_string(),
            instance_key: Some("tokens-in".to_string()),
        }
        RollingNumber {
            value: "16,462".to_string(),
            instance_key: Some("tokens-out".to_string()),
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
| `value` | <code>[Number, String] as PropType&lt;number &#124; string&gt;</code> | — | ✓ |

### Rust

**屬性** — `RollingNumber`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `value` | `String` | `""` | The rendered text (Vue: `value`, <code>number &#124; string</code>, required there; `""` here because Rust props need a `Default`). |
| `instance_key` | `Option<String>` | `None` | Registry slot for the previous-character tracking (mirror-only; see the header's state note). |
| `class` | `String` | `""` | Host class appended last (Vue attribute fallthrough). |

<!-- api:end -->

## 無障礙

- 根是數字作為文字的純 `<span>`，所以輔助技術把值讀成一個字串（`1,234.56`），不是每個字元一次播報。DOM 裡沒有東西可聚焦，元件也不發出事件。
- 滾動只是裝飾：DOM 裡沒有動畫揭露的狀態，而提交格攜帶滾動結束時的同一個字元。
- `prefers-reduced-motion: reduce` 關掉 keyframe；同樣的提交路徑適用，所以新數字兩種情況都在畫面上。
- 請在周圍文字裡為數字取標籤（一個說明、一個表格標頭）——元件自己不命名任何東西。

## 相關元件

- [HkPrice](./price.md) —— 金額顯示原子，帶表格化數字與選填的參考換算。
- [HkShareBar](./share-bar.md) —— 「X of Y」拆解的佔比條。
- [Comment](./comment.md) —— 數字周圍文字所用的討論串評論區塊。
- [HkProgressBar](./progress-bar.md) —— 有界比例畫成條而不是數字。
- [HkSpinner](./spinner.md) —— 不定的「還在跑」指示，當數字還無可顯示時。
