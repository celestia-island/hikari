---
title: StatusPill 狀態藥丸
icon: activity
component:
  layer: layer1
  group: data-display
  order: 90
  vue: HkStatusPill
  rust: StatusPill
---

# StatusPill 狀態藥丸

`HkStatusPill` 是任何有生命跡象之物的緊湊健康指示：一個中樞連線、一個邊緣節點、一個站點。一顆藥丸帶一個彩色圓點、旁邊選填的詞、選填的來回延遲與選填的版本——別的沒有，所以它能行內坐在頁首、表格格或節點清單裡。

- 藥丸回答「它活著嗎、多遠」；健康需要標題、狀態行與尾端動作時，那一列是 [HkStatusRow](./status-row.md)。
- 必須被禮貌播報的狀態屬於藥丸的 `role="status"`；其實是計數或徽章的狀態屬於標籤，不是這裡。
- 圓點自己對螢幕閱讀器什麼都不說：狀態要緊時請給藥丸 `label`。

## 匯入

```tsx
import { HkStatusPill } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StatusPill, StatusPillState
use hikari_components::prelude::*; // rsx!, VNode
```

## 狀態

四個狀態，預設 `unknown`：`ok`（活圓點脈動）、`warn`、`error` 與 `unknown`。狀態是根上的純 CSS 修飾類——藥丸不持有自己的狀態——所以圓點的顏色、脈動與它的減少動態退出全都從類別而來。

```hikari tsx
import { HkStatusPill } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkStatusPill state="ok" label="hub" />
    <HkStatusPill state="warn" label="edge-2" />
    <HkStatusPill state="error" label="edge-3" />
    <HkStatusPill state="unknown" label="station-7" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;flex-wrap:wrap;gap:12px;align-items:center",
        StatusPill { state: StatusPillState::Ok, label: "hub".to_string() }
        StatusPill { state: StatusPillState::Warn, label: "edge-2".to_string() }
        StatusPill { state: StatusPillState::Error, label: "edge-3".to_string() }
        StatusPill { state: StatusPillState::Unknown, label: "station-7".to_string() }
    }
}
```

## 延遲與版本讀數

`latencyMs` 附加帶 `ms` 單位的來回數字；`version` 附加服務版本。兩者都以存在為閘：延遲 `0` 是真讀數並會渲染，而缺席的延遲完全不渲染。空的 `label` 或 `version` 也不渲染 span。

單位來自 i18n 表（Vue key `hikari::statusPill.ms`、Rust key `components.hk.statusPill.ms`），兩者都預設前置空白，好讓數字與單位共用一個 span。

```hikari tsx
import { HkStatusPill } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkStatusPill state="ok" label="online" latencyMs={34} version="0.2.0" />
    <HkStatusPill state="warn" label="degraded" latencyMs={180} />
    <HkStatusPill state="error" label="offline" />
    <HkStatusPill state="unknown" latencyMs={0} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;flex-wrap:wrap;gap:12px;align-items:center",
        StatusPill {
            state: StatusPillState::Ok,
            label: "online".to_string(),
            latency_ms: Some(34.0),
            version: "0.2.0".to_string(),
        }
        StatusPill {
            state: StatusPillState::Warn,
            label: "degraded".to_string(),
            latency_ms: Some(180.0),
        }
        StatusPill { state: StatusPillState::Error, label: "offline".to_string() }
        StatusPill { latency_ms: Some(0.0) }
    }
}
```

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `state` | `String as PropType<PillState>` | `"unknown"` | — |
| `label` | `String` | `""` | — |
| `latencyMs` | `Number` | `undefined` | — |
| `version` | `String` | `undefined` | — |

### Rust

**屬性** — `StatusPill`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `state` | `StatusPillState` | `StatusPillState::Unknown` | The health state (Vue default `unknown`). |
| `label` | `String` | `""` | Text beside the dot (Vue default `""`; empty renders no label span). |
| `latency_ms` | `Option<f64>` | `None` | Round-trip latency in milliseconds; `None` = unknown (Vue: `undefined`). |
| `version` | `String` | `""` | Service version string; empty = unknown (Vue: `undefined`). |

<!-- api:end -->

## 無障礙

- 根是帶 `role="status"` 的 `span`，所以狀態變更作為即時區域更新被播報而不是作為裝飾。
- 圓點是 `aria-hidden="true"`；無障礙內容是標籤、延遲與版本文字，依那個順序。
- 無標籤的藥丸只經由那些讀數播報東西。狀態本身對螢幕閱讀器使用者要緊時，請傳 `label`——圓點的顏色他們拿不到。
- `ok` 脈動只是動畫：減少動態媒體查詢停止它，而狀態仍可讀為靜態圓點與標籤。

## 相關元件

- [HkStatusRow](./status-row.md) —— 完整狀態卡列：軌條、晶片、標題加狀態行與選填動作。
- [HkIconChip](./icon-chip.md) —— 列與卡片裡所用的裝飾性前導字形。
- [HkTagDotRow](./tag-dot-row.md) —— 同樣的緊湊行內形狀，用於標籤集合而不是連線。
