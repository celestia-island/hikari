---
title: 模型卡片
icon: bot
component:
  layer: layer3
  group: onboarding-system
  order: 330
  vue: HkModelCard
---

# ModelCard 模型卡片

`HkModelCard` 是給分層模型網格用的密集模型卡片。它是帶四條通道的呈現外殼：前導身分通道（`title` 插槽）、選填的動作通道（`actions`）、選填的說明（`caption`，通常是合併卡片來自哪個提供者）與選填的頁腳（`footer`，用量與能力提示）。能力層級以三色之一的內嵌前導條紋搭在卡片上；那是卡片唯一詮釋的東西。

- 當模型名冊以網格顯示、而每個條目帶自己的控制項時用它——服務開關是典型的那一個。卡片讓路：它擁有框架、強調色與懸停，不擁有內容。
- `disabled` 讓卡片變暗並丟掉強調色，卻**刻意讓控制項保持可操作**，因為卡片裡的服務開關正是讓它不殘障的東西。它不是 `pointer-events: none`。
- 有自己的滿頁詳情的模型是 [PageHeader](./page-header.md) 加上那個頁面擁有的任何內容體；單一模型的用量佔比是 [GaugeRing](./gauge-ring.md)。

## 匯入

```tsx
import { HkModelCard, type ModelCardTier } from "@celestia-island/hikari";
```

`HkModelCard`**沒有 Rust 對應物**——在 crate 裡 grep 一個 `ModelCard` 函式，什麼都沒有——所以下面三節只有 TSX 圍欄。

## 層級條紋與四條通道

`tier` 是 `deep`、`normal`、`basic` 之一，且只驅動 `--hk-model-card-accent`，也就是前緣那條內嵌 2px 條紋：主色、成功，與 45% 的低調淡染。省略它時完全不畫條紋——未分層的卡片是合法狀態，不是缺值。名冊那一側的驗收標準歸宿主（例如 `HkUsageFlow` 的名冊完全是另一種形狀）。

四條通道全是插槽，而每一條在什麼都不渲染時消失：`actions` 在標題右側、`caption` 在頂列下方、`footer` 在底部。只有標題的卡片就是只有標題的卡片——沒有空帶。

```hikari tsx
import { HkModelCard, HkTag, type ModelCardTier } from "@celestia-island/hikari";

const tiers: { tier: ModelCardTier; name: string; caption: string; footer: string }[] = [
  { tier: "deep", name: "opus", caption: "edge-eu · merged", footer: "200k context · vision" },
  { tier: "normal", name: "sonnet", caption: "edge-us", footer: "200k context" },
  { tier: "basic", name: "haiku", caption: "edge-apac", footer: "32k context" },
];

export default () => (
  <div style={{ display: "grid", gap: "8px", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", width: "640px" }}>
    {tiers.map((entry) => (
      <HkModelCard
        key={entry.name}
        tier={entry.tier}
        v-slots={{
          title: () => <strong style={{ fontFamily: "var(--font-mono, monospace)" }}>{entry.name}</strong>,
          actions: () => <HkTag size="sm">{entry.tier}</HkTag>,
          caption: () => <span style={{ fontSize: "12px" }}>{entry.caption}</span>,
          footer: () => <span style={{ fontSize: "12px" }}>{entry.footer}</span>,
        }}
      />
    ))}
  </div>
);
```

## 停用、可懸停與可互動

三個旗標改變卡片的*外觀*，一個改變它*聲稱*什麼：

- `hoverable`（預設 `true`）只有懸停時的框線顏色。卡片從不變形，所以懸停永不擠開鄰居或重排網格——那是已記錄的產品決定，不是疏漏。
- `disabled` 讓卡片變暗（`opacity: 0.5`）、拿掉強調色，並清掉 `data-hoverable` 與 `data-interactive`——但把指標留著。
- `interactive` 加上可點擊呈現：`cursor: pointer`、`user-select: none` 與 `:focus-visible` 外框。它**不**加角色、tabindex 或鍵處理——卡片仍是 `div`，所以互動卡片只有在宿主接線之後才可達與可操作。

```hikari tsx
import { HkModelCard } from "@celestia-island/hikari";

const cell = { display: "grid", gap: "8px", width: "220px" } as const;

export default () => (
  <div style={{ display: "flex", gap: "12px" }}>
    <div style={cell}>
      <HkModelCard
        tier="deep"
        v-slots={{ title: () => <strong>serving</strong> }}
      />
      <span style={{ fontSize: "12px" }}>default</span>
    </div>
    <div style={cell}>
      <HkModelCard tier="deep" disabled v-slots={{ title: () => <strong>paused</strong> }} />
      <span style={{ fontSize: "12px" }}>disabled</span>
    </div>
    <div style={cell}>
      <HkModelCard
        tier="normal"
        hoverable={false}
        v-slots={{ title: () => <strong>pinned</strong> }}
      />
      <span style={{ fontSize: "12px" }}>hoverable=false</span>
    </div>
  </div>
);
```

## 點擊事件，以及為什麼 `interactive` 只是呈現

`HkModelCard` 只宣告一個 emit，`click`，而它在**每一次**按壓時觸發，不論有沒有設 `interactive`——那個旗標只改游標、選取行為與焦點環。事件帶原始 `MouseEvent`，所以點擊時循環狀態的宿主，把語意（與無障礙接線）留在自己一側。

這一點寫在 prop 自己的文件裡，也值得照字面讀：沒有角色的 `interactive` 卡片不是按鈕。安全的形狀是 (a) 在 `actions` 插槽放真控制項並關掉 `interactive`，或 (b) 讓周圍的宿主給一顆真按鈕並讓卡片作為裝飾。不要用 `interactive` 當作任一個的替代品。

```hikari tsx
import { HkModelCard } from "@celestia-island/hikari";
import { ref } from "vue";

const order = ["serving", "draining", "paused"];
const state = ref(0);

export default () => (
  <div style={{ display: "flex", alignItems: "center", gap: "12px", width: "420px" }}>
    <div style={{ flex: "1 1 auto" }}>
      <HkModelCard
        tier="normal"
        interactive
        onClick={() => { state.value = ((state.value ?? 0) + 1) % order.length; }}
        v-slots={{
          title: () => <strong>sonnet</strong>,
          caption: () => <span style={{ fontSize: "12px" }}>{order[state.value]}</span>,
        }}
      />
    </div>
    <button
      type="button"
      onClick={() => { state.value = ((state.value ?? 0) + 1) % order.length; }}
    >
      Cycle state
    </button>
  </div>
);
```

被按的卡片與上方按鈕設同一個 `ref`；只有按鈕可用鍵盤操作。那是對這個旗標的誠實展示：`interactive` 給你游標與焦點環，真控制項給你互動。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `tier` | `String as PropType<ModelCardTier>` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `hoverable` | `Boolean` | `true` | — |
| `interactive` | `Boolean` | `false` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `click` | `MouseEvent` |

<!-- api:end -->

## 無障礙

- 卡片在每個模式下——包括 `interactive`——都渲染沒有角色、沒有名稱、沒有 tabindex 的 `div`。除了插槽裡的文字，它什麼都不被播報。
- `data-interactive` 附 `:focus-visible` 外框，但沒有任何程式路徑會把焦點放到卡片上——只有宿主自己讓元素可聚焦時外框才會出現。
- `disabled` 是視覺狀態（`data-disabled`、不透明度、沒有強調色）；它不把 `aria-disabled` 放到任何東西上，所以輔助技術不知道模型被關掉。可見的說明也該用文字說出（「paused」），理由相同。
- 層級條紋是 `deep`、`normal` 與 `basic` 之間唯一的差別——只有顏色通道。當這個區別承重時，請在插槽裡以文字揭露層級。
- 卡片的點擊處理器在整個表面觸發，所以在 `actions` 插槽放真 `<button>` 的宿主得到兩個重疊的命中目標；請在按鈕裡停止傳播，或省略 `interactive`。

## 相關元件

- [GaugeRing](./gauge-ring.md) —— 屬於這些卡片名冊旁的逐模型數字，當問題是「配額用了多少」、也就是卡片頁腳所暗示的事時。
