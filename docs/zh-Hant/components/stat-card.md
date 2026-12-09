---
title: 統計卡
icon: chart-column
component:
  layer: layer3
  group: page-scaffold
  order: 420
  vue: HkStatCard
  rust: StatCard
---

# StatCard 統計卡

`HkStatCard` 是管理端統計網格的一個 KPI 格：一個標籤、一個頭條數字與選填的細節行，包在整個家族共用的卡片表面裡。它是儀表板列的最小單位，所以它保持安靜——`plain` 卡片以標籤旁的彩色圓點陳述健康狀況，永不為文字重新上色。

四種形狀共用那個表面，只差數字呈現方式：`plain`（預設，文字優先）、`chip`（值與標籤旁的語氣淡染圖示晶片）、`ring`（單一使用率環，值在裡面）與 `bar`（標籤 + 值列下方的語氣色進度條）。計數用 `plain`；數字是已知最大值的佔比時用 `ring` 或 `bar`；一排圖示必須一眼讀出時用 `chip`。

- 時序是圖表而不是統計格：`BarChart` / `TrendChart` 畫資料的形狀，而統計卡只陳述一個數字。
- 沒有數字的狀態燈是 `StatusPill`；帶標題、內容體與頁腳的卡片是 `SectionCard`。
- Rust 形態 `StatCard` 是同一個元件：同樣的類別、同樣的樣式表、同樣的語氣調色板。它記載的差異列在「兩種形態之間的差異」。

## 匯入

```tsx
import { HkStatCard, type StatTone, type StatVariant } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StatCard, StatTone, StatVariant
use hikari_components::prelude::*; // StatCardProps, MdiIcon, rsx!, VNode
```

`HkStatCard` 是 `defineComponent`，其模組也匯出 `statToneColor` 輔助項與 `StatTone` / `StatVariant` 別名；barrel 以 `HkStatCard` 與舊版別名 `HStatCard` 兩者再匯出元件，並以 `StatTone` / `StatVariant` 再匯出兩個型別別名。Rust 形態是普通函式 `StatCard(StatCardProps { … })`；`StatTone` 與 `StatVariant` 住在 crate 根且**不在** prelude，所以指名它們的宿主從 `hikari_components::*` 匯入（上面的區塊就是）。

## 四種形狀

`variant` 選形狀；卡片其他一切不變。`plain` 渲染一列 `.hk-stat-card-head`（標籤 + 圓點），然後值，然後提示。`chip` 渲染 `.hk-stat-card-chip-body`，持有選填圖示晶片、值 + 標籤堆疊與選填 `aside` 插槽。`ring` 渲染固定在 104px、7px 描邊的 `HkGaugeRing`，值（加 `unit`）置中在裡面，後面是一列標籤，可能帶 13px 圖示。`bar` 在 `xs` 尺寸、單一的 `HkProgressBar` 上方渲染標籤 + 值頭列。

`tone` 四者共用並預設 `muted`。調色板匯出為 `statToneColor(tone)`，好讓兄弟外觀精確配合卡片而不是重新宣告對映；Rust 的對等物是 `StatTone::color()`，而六個值相同。

```hikari tsx
import { HkStatCard } from "@celestia-island/hikari";
import { Cpu, Server } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "460px" };

export default () => (
  <div style={frame}>
    <HkStatCard label="Hub health" value="2/2" tone="success" hint="entelecheia / arona" />
    <HkStatCard variant="chip" icon={Server} tone="info" label="Running" value={3} />
    <HkStatCard variant="ring" tone="success" pct={37.5} value="38%" unit="cores" icon={Cpu} label="Cores" hint="12 / 32 · monthly" />
    <HkStatCard variant="bar" tone="warning" pct={72} label="Storage" value="72%" hint="47 / 65 GB" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:460px",
        StatCard { label: "Hub health".to_string(), value: "2/2".to_string(), tone: StatTone::Success, hint: Some("entelecheia / arona".to_string()) }
        StatCard { variant: StatVariant::Chip, icon: Some(MdiIcon::Check), tone: StatTone::Info, label: "Running".to_string(), value: "3".to_string() }
        StatCard { variant: StatVariant::Ring, tone: StatTone::Success, pct: Some(37.5), value: "38%".to_string(), unit: Some("cores".to_string()), icon: Some(MdiIcon::Check), label: "Cores".to_string(), hint: Some("12 / 32 · monthly".to_string()) }
        StatCard { variant: StatVariant::Bar, tone: StatTone::Warning, pct: Some(72.0), label: "Storage".to_string(), value: "72%".to_string(), hint: Some("47 / 65 GB".to_string()) }
    }
}
```

兩張卡片是同樣四種形狀，但**圖示是兩個執行期分道揚鑣的地方**：Vue 取元件參照（`icon={Server}`，`chip` 上以 16px、`ring` 上以 13px 渲染），鏡像取具型別的 `Option<MdiIcon>`。兩套圖示集重疊不多——打包的 lucide 集沒有 `server` 或 `hard-drive` 字形，所以上面的 Rust 卡片在 TSX 卡片戴 server 與 CPU 之處戴勾選標記。請從 `MdiIcon` 名字清單挑 Rust 圖示（每個名字都是畫出一個 lucide 字形的 Display 字串），而不是照抄你在 Vue 一側用的 lucide 名稱。

## 值、百分比與提示行

`value` 在 Vue 一側是 `String | Number`，在鏡像是純 `String`；卡片永不格式化它，所以想要千分位或單位的宿主把那些寫進字串。`pct` 只餵 `ring` 與 `bar`，並被 `clampPct`（鏡像是 `stat_clamp_pct`）**夾限進 0–100**——`null` / `undefined` 夾限到 0，所以沒有 `pct` 的 bar 渲染空軌道而不是消失。

`hint` 是值下方的細節行。它渲染成 `.hk-stat-card-hint` 並成為元素的 `title`，兩側都遵守一個例外：在 `chip` 上提示**不帶** `title` 屬性（好讓瀏覽器提示不重複可見行），而 `ring` 與 `bar` 加上自己的細節修飾類別（`hk-stat-card-ring-detail`、`hk-stat-card-bar-detail`）。缺席的 `hint` 完全不渲染提示節點。

```hikari tsx
import { HkStatCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "340px" };

export default () => (
  <div style={frame}>
    <HkStatCard variant="bar" label="Memory" value="84%" pct={84} tone="error" hint="13.4 / 16 GB" />
    <HkStatCard variant="bar" label="Queue" value="0" pct={0} tone="muted" hint="idle" />
    <HkStatCard variant="bar" label="Disk" value="over" pct={140} tone="warning" hint="clamped to 100%" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:340px",
        StatCard { variant: StatVariant::Bar, label: "Memory".to_string(), value: "84%".to_string(), pct: Some(84.0), tone: StatTone::Error, hint: Some("13.4 / 16 GB".to_string()) }
        StatCard { variant: StatVariant::Bar, label: "Queue".to_string(), value: "0".to_string(), pct: Some(0.0), tone: StatTone::Muted, hint: Some("idle".to_string()) }
        StatCard { variant: StatVariant::Bar, label: "Disk".to_string(), value: "over".to_string(), pct: Some(140.0), tone: StatTone::Warning, hint: Some("clamped to 100%".to_string()) }
    }
}
```

第三條 bar 是讓夾限看得見：`pct: 140` 畫出滿軌道，正如 `-5` 會畫出空的。注意這裡 `hint` 是*自由文字*——它不從 `pct` 推導，所以提示說「72%」而 `pct` 是 40 的卡片會畫 40% 的 bar。請在宿主一側讓兩者一致；卡片不會。

## 插槽、下鑽與可點擊卡片

三個 Vue 插槽裝飾卡片，而鏡像把同樣三個當 `Option<Element>` props 接收：`aside`（僅 chip——值堆疊旁的尾端元素，用於層級徽章或差異）、`footer`（提示下方的自由列，每個變體都有）與 `action`（釘在提示行尾端邊緣的角落可負擔性——卡片右下角，通常是圖示按鈕）。`action` 插槽包在 `.hk-stat-card-action` 裡，其點擊處理器呼叫 `stopPropagation`，所以動作按鈕永不重複觸發 `clickable` 卡片的點擊。

`clickable` 把整張卡片變成按鈕：根得到 `role="button"` 與 `tabindex="0"`，點擊發出 `click`，而卡片自己的 Enter / Space 在 `preventDefault` 之後發出同一個事件。從卡片**裡面**可聚焦元素冒泡上來的鍵事件被忽略（`e.target !== e.currentTarget`），所以 `aside` 按鈕可以被啟動而不必同時下鑽。

```hikari tsx
import { HkStatCard, HkIconButton } from "@celestia-island/hikari";
import { MoreHorizontal } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "300px" };

export default () => (
  <div style={frame}>
    <HkStatCard
      label="Deploys today"
      value={17}
      tone="info"
      hint="last 12:04"
      clickable
      onClick={() => { void 0; }}
    >
      {{
        action: () => (
          <HkIconButton size={24} variant="ghost" aria-label="Customize card">
            {{ icon: () => <MoreHorizontal size={14} /> }}
          </HkIconButton>
        ),
        footer: () => <span>+3 vs. yesterday</span>,
      }}
    </HkStatCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:300px",
        StatCard {
            label: "Deploys today".to_string(),
            value: "17".to_string(),
            tone: StatTone::Info,
            hint: Some("last 12:04".to_string()),
            clickable: true,
            action: Some(rsx! {
                button { "⋯" }
            }),
            footer: Some(rsx! {
                span { "+3 vs. yesterday" }
            }),
        }
    }
}
```

Rust 卡片**以 `role="button"`、`tabindex="0"` 且沒有 `aria-label` 渲染**，那是缺陷而不是設計選擇：那顆按鈕的無障礙名稱是卡片裡最後落到的一切文字，所以螢幕閱讀器把標籤、值與提示連著播報，而對卡片*做什麼*沒有任何陳述。Vue 有同樣缺口——它也不設 `aria-label` 也不設 `aria-labelledby`——所以請把「可點擊卡片」當成需要宿主提供名稱的控制項，並見「無障礙」一節。

本頁兩個較小的差異：

- `padding` 把一個 `--hk-pad` 自訂屬性寫到卡片上，好讓共用內縮能逐卡覆寫（Vue：`none` / `xs` / `sm` / `md` / `lg`；未設維持歷來內縮）。鏡像有同樣的 prop，但它的型別是 `HkPad`——`hikari_components::utils` 裡的列舉，**不**被 crate 根或 prelude 再匯出，所以鏡像的 `padding` 只能從寫 `let` 級匯入或依賴自己那份型別副本的宿主到達。
- **[D]** Vue 的 `action` 插槽只在宿主傳時存在；沒有 `action` 時提示裸渲染。鏡像只在 `action` 是 `Some` 時把提示包進 `.hk-stat-card-foot[data-has-action]`，而且——與 Vue 不同——`action` 存在但 `hint` 缺席時仍發出那個 foot 包裝。所以兩個 DOM 在兩個插槽都有料或都空時相符，而在那個邊界情形不同。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `variant` | `String as PropType<StatVariant>` | `"plain"` | — |
| `padding` | `String as PropType<HkPad>` | `undefined` | — |
| `label` | `String` | — | ✓ |
| `value` | `[String, Number]` | — | ✓ |
| `tone` | `String as PropType<StatTone>` | `"muted"` | — |
| `hint` | `String` | `undefined` | — |
| `clickable` | `Boolean` | `false` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `pct` | `Number` | `undefined` | — |
| `unit` | `String` | `undefined` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `click` | <code>MouseEvent &#124; KeyboardEvent</code> |

### Rust

**屬性** — `StatCard`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `variant` | `StatVariant` | `StatVariant::Plain` | — |
| `padding` | `Option<HkPad>` | `None` | Shared container-padding override (`--hk-pad`). |
| `label` | `String` | `""` | — |
| `value` | `String` | `""` | The headline value (Vue: <code>string &#124; number</code>). |
| `tone` | `StatTone` | `StatTone::Muted` | — |
| `hint` | `Option<String>` | `None` | — |
| `clickable` | `bool` | `false` | Whole-card click (drill-through). |
| `icon` | `Option<MdiIcon>` | `None` | chip/ring: the leading glyph (Vue passes a component). |
| `pct` | `Option<f64>` | `None` | ring/bar: gauge percentage (clamped to 0–100). |
| `unit` | `Option<String>` | `None` | ring: the unit rendered inside the ring under the value. |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | Fired on a clickable card (click or Enter/Space). |
| `action` | `Option<Element>` | `None` | The `action` slot: a corner affordance in the hint row. |
| `footer` | `Option<Element>` | `None` | The `footer` slot: free-form row under the hint. |
| `aside` | `Option<Element>` | `None` | The `aside` slot (chip variant only). |

<!-- api:end -->

## 無障礙

- 每張卡片是**文字群組**，不是地標：標籤是 `<span>`、值是 `<div>`，而任何地方都沒有標題層級。所以十張卡的網格不加任何大綱條目；網格需要作為區域導覽時，宿主把它包進具名 `section`。
- 健康訊號是帶 `aria-hidden="true"` 的顏色圓點——語氣（`success` / `warning` / `error` …）**哪裡都不播報**。語氣有意義的卡片需要那個意義在標籤或提示裡（「Hub health — degraded」），否則螢幕閱讀器使用者讀到中性的「2/2」。
- 圖示兩側都是裝飾（包裝 span 上是 `aria-hidden="true"`），所以圖示永不是任何東西的無障礙名稱。
- `clickable` 讓根成為帶 `tabindex="0"` 的 `role="button"`。Enter 與 Space 啟動它，而巢狀可聚焦元素裡按下的鍵留給那個元素。**兩個實作都不命名按鈕**：根上沒有 `aria-label`、沒有 `aria-labelledby`、沒有 `aria-describedby`，所以算出的名稱是卡片全部文字串接。若卡片的標籤與值讀起來不像動作（「Deploys today 17 last 12:04」），請傳完成句子的 `footer` 或 `hint`——函式庫從內部修不了這件事。
- `action` 插槽的包裝停止點擊傳播，但它自己不是焦點目標；宿主放進去的按鈕自帶名稱，而那顆按鈕是可點擊卡片裡唯一不是卡片啟動的東西。
- `hint` 同時當 `title`，所以它可由指標懸停到達但不由鍵盤聚焦到達——在 `plain` / `ring` / `bar` 上同樣的文字也可見，那讓它對所有人可得。在 `chip` 上提示不帶 `title`；那是刻意的且不花代價，因為文字在畫面上。

## 相關元件

- [Tabs](./tabs.md) —— 統計網格通常所被篩選的條；與這些格在儀表板頁首配對的藥丸外觀。
