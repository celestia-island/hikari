---
title: DateTag 日期標籤
icon: calendar
component:
  layer: layer1
  group: data-display
  order: 110
  vue: HkDateTag
  rust: DateTag
---

# DateTag 日期標籤

`HkDateTag` 是感知語言的日期藥丸：一行水平文字，其曆法數字依*當前*語言寫日期的順序排列——中文是年先 `2024/10/06`，英文是年後 `10/06/2024`，德文與俄文是日先 `06.10.2024`——並以該語言自己的字面分隔符連接。這顆藥丸是通用業務零件而不是表單欄位：宿主在表格與卡片裡渲染逐列的緊湊日期，而切換語言會即時重排這一行。

- 有 `time` 時，第四段低調的段落在一個空分隔符之後承載時鐘。
- 空的或無法解析的 `value` 渲染沒有子節點的藥丸外殼——空狀態歸呼叫方。
- 當使用者必須*挑選*日期時，這不是那個控制項；日期輸入擁有那個流程，而這顆藥丸只顯示它存下來的東西。

## 匯入

```tsx
import { HkDateTag } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DateTag
use hikari_components::prelude::*; // rsx!, VNode
```

## 語言順序與分隔符

段的順序與兩個分隔符，就是 `Intl.DateTimeFormat(locale, { year: "numeric", month: "2-digit", day: "2-digit" })` 產生的那些。Vue 每次渲染都問平台格式化器，所以宿主的 `setLocale` 會重排這一行；Rust 鏡像把同樣的九語言版面當成表格攜帶，並在每次渲染時從 i18n context 讀取當前語言。

月與日補零，年份從不補零。年份段與選填的時間段讀作低調的 context 墨色；月與日的數字承載內容體墨色。

```hikari tsx
import { HkDateTag } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkDateTag value="2024-10-06" />
    <HkDateTag value={1728172800000} />
    <HkDateTag value={new Date(2024, 9, 6)} />
    <HkDateTag value="not-a-date" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;flex-wrap:wrap",
        DateTag { value: Some("2024-10-06".to_string()) }
        DateTag { value: Some("1728172800000".to_string()) }
        DateTag { value: Some("2024-1-6".to_string()) }
        DateTag { value: Some("not-a-date".to_string()) }
    }
}
```

Rust 的 `value` 只取字串形式：單純的 `YYYY-M-D`、選填的 `THH:MM[:SS]`（或用空格代替 `T`），或十進位 epoch **毫**秒字串——從不是秒。epoch 值以 UTC 讀取，因為這個 crate 不帶時區資料庫；Vue 在同一個時刻以宿主的本地時區渲染。鏡像也容忍未補零的 `2024-1-6`，而 Vue 的 `Date` 解析器會把它拒絕成空藥丸。超出範圍的日期（`2026-02-31`）在兩種形態裡都解析不出東西——鏡像驗證曆法，而不是讓一個正規化建構子滾到三月。

## 時間段

`time` 附加低調的時鐘段：時與分，兩位數。在 Vue 裡，`seconds` 把同一段加寬成 `hour:minute:second`，而在 `time` 關閉時什麼都不做；Rust 鏡像只有 `HH:mm` 形狀。

```hikari tsx
import { HkDateTag } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkDateTag value="2024-10-06T09:05:00" time />
    <HkDateTag value="2024-10-06T09:05:59" time seconds />
    <HkDateTag value="2024-10-06" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;flex-wrap:wrap",
        DateTag { value: Some("2024-10-06T09:05:00".to_string()), time: true }
        DateTag { value: Some("2024-10-06T09:05:59".to_string()), time: true }
        DateTag { value: Some("2024-10-06".to_string()) }
    }
}
```

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `value` | <code>[String, Number, Date] as PropType&lt;string &#124; number &#124; Date&gt;</code> | — | ✓ |
| `time` | `Boolean` | `false` | — |
| `seconds` | `Boolean` | `false` | — |

### Rust

**屬性** — `DateTag`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `value` | `Option<String>` | `None` | The date to render — `YYYY-M-D`, `YYYY-M-DTHH:MM[:SS]` or a decimal epoch-MILLISECONDS string (Vue: <code>Date &#124; number &#124; string</code>, required). |
| `time` | `bool` | `false` | Append the muted time segment (Vue default `false`). |
| `class` | `String` | `""` | Appended to the root span, after `hk-date-tag`. |

<!-- api:end -->

## 無障礙

- 藥丸是單一行內文字元素，所以螢幕閱讀器依出現順序讀數字與分隔符——與明眼讀者看到的順序相同。
- 分隔符是低調墨色，不是隱藏字形：它們留在文字裡，仍讀作該語言的標點。
- 時間段刻意低調，好讓掃列時先落在日期上；它仍是文字，所以仍會被播報。
- 空的藥丸完全不渲染文字。若缺少日期要緊，請渲染呼叫方自己的佔位（一行 [HkEmptyState](./empty-state.md) 或一個「—」），而不是留下一顆沒有任何播報的空白藥丸。

## 相關元件

- [HkStatusPill](./status-pill.md) —— 另一個緊湊行內讀數：健康狀態而不是日期。
- [HkCountdownDigit](./countdown-digit.md) —— 會動的時鐘，用於剩餘秒數而不是某個時刻。
- [HkEmptyState](./empty-state.md) —— 呼叫方擁有的空處理，用於缺少的日期。
