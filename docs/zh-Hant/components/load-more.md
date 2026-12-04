---
title: LoadMore 載入更多
icon: chevrons-down
component:
  layer: layer2
  group: tables-lists
  order: 60
  vue: HkLoadMore
  rust: LoadMore
---

# LoadMore 載入更多

`HkLoadMore` 是動態載入清單統一的底部指示：一條帶規則線的條，中間只有一個控制項，三種狀態共用同一個高度。`idle` 是 ghost 的「Load more」按鈕；`loading` 是同一個按鈕戴著自己的轉圈；`end` 用它換成一句低調的文字（固定字串，裡面沒有計數），並把計數器留在旁邊。它存在，是為了讓巡航面板、表格與訊息流不再各自發明自己的「還有更多」行，也為了狀態在使用者指下改變時可負擔性不會跳。

- 這是**指示器**，不是載入器。它渲染一個控制項並發出 `loadMore`；頁面狀態、請求與項目清單都是你的。
- 把指示器變成整條無限列表尾的元件——頁面進行中顯示骨架列、【讓捲動決定】而不是一顆按鈕時顯示隱形哨兵——是 [InfiniteTail](./infinite-tail.md)。那條尾巴在手動模式與它的 `end` 狀態組合這個元件，所以兩頁從兩側描述同一條帶。
- 不是「同一份清單再來一些」的等待——還沒有任何列的第一載——請改用 [SkeletonList](./skeleton-list.md)；尾巴已經替你選好了。
- 按鈕旁的計數器讀作 `shown / total`。沒有權威總數時就留白：猜了分母的等寬計數器比沒有計數器更糟。

## 匯入

```tsx
import { HkLoadMore } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // LoadMore, LoadMoreState, load_more_label
use hikari_components::prelude::*; // LoadMoreProps, rsx!, VNode, EventHandler
```

Rust 形態是普通函式 `LoadMore(LoadMoreProps { … })`；在 `rsx!` 裡元素形式是 `LoadMore { … }`，每個 prop 都可以省略。Vue 的 `loadMore` emit 在那裡是 `on_load_more`，而 `state` 字串是 `LoadMoreState` 列舉——`Idle`（預設）、`Loading`、`End`。

## 三種狀態

狀態是 prop，不是內部的：元件從不決定離開 `idle`。`idle` 渲染一顆 ghost、`sm` 尺寸、帶雪佛龍向下字形的按鈕，並在按壓時發出 `loadMore`。`loading` 渲染**同一個**按鈕加上它的內建轉圈——不是換上第二個轉圈，可負擔性就地形變而條保持穩定高度。`end` 完全不渲染按鈕，只有結尾備註，而備註是 `role="status"` 區域，所以變更被播報而不搶焦點。

`shown` 與 `total` 是已交付與完整的項目數。兩者都必須存在計數器才渲染——只有一個會被忽略，而不是印成 `3 / undefined`。`end` 狀態下計數器仍在：鏡像的結尾句子是固定字串，所以 `19 / 19` 渲染在它旁邊。Vue 則把總數併進句子（`[D]`——見最後一節）。

```hikari tsx
import { HkLoadMore } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "20px", width: "440px" };
const note: CSSProperties = { margin: "0", color: "#8a929e", fontSize: "12px" };

export default () => (
  <div style={stack}>
    <HkLoadMore state="idle" shown={3} total={19} onLoadMore={() => {}} />
    <HkLoadMore state="loading" shown={3} total={19} onLoadMore={() => {}} />
    <HkLoadMore state="end" shown={19} total={19} />
    <p style={note}>Idle, in flight, and exhausted — the strip keeps one height through all three.</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:20px;width:440px",
        LoadMore { state: LoadMoreState::Idle, shown: Some(3), total: Some(19) }
        LoadMore { state: LoadMoreState::Loading, shown: Some(3), total: Some(19) }
        LoadMore { state: LoadMoreState::End, shown: Some(19), total: Some(19) }
        p { style: "margin:0;color:#8a929e;font-size:12px", "Idle, in flight, and exhausted — the strip keeps one height through all three." }
    }
}
```

鏡像裡面的 Rust `Button` 在 `loading` 設著時強制 `disabled`（Vue 的 `disabled || loading`），所以載入狀態不能被按兩次：請求已經在飛，第二次按壓會要同一個視窗。

## 結尾備註與計數器

結尾備註的文字取決於呼叫方知道什麼。計數大於零時它是本地化的「All {n} items listed」句子；完全沒有計數時它退化為樸素的「All items listed」。`total` 缺席時 Vue 回落到 `shown`，所以只計已交付的清單仍得到一個數字——而它把 `0` 當成「沒有計數」傳過去，因為「All 0 items listed」讀起來像錯誤而不是結束。

計數器刻意不是結尾備註的雙胞胎：它只在 `idle` 與 `loading` 渲染，那裡它是進度（「3 / 19」），而它是普通文字而不是第二個狀態區域，所以它被讀在按鈕名稱的位置，而不是取代它。

```hikari tsx
import { HkLoadMore } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "20px", width: "440px" };

export default () => (
  <div style={stack}>
    <HkLoadMore state="idle" onLoadMore={() => {}} />
    <HkLoadMore state="end" shown={0} total={0} />
    <HkLoadMore state="end" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:20px;width:440px",
        LoadMore { state: LoadMoreState::Idle }
        LoadMore { state: LoadMoreState::End, shown: Some(0), total: Some(0) }
        LoadMore { state: LoadMoreState::End }
    }
}
```

**[D]** Rust 鏡像沒有 `useI18n` 回落鏈：`load_more_label` 讀同樣的 `components.hk.loadMore.*` key 與 Vue 出貨的同樣英文回落，但它沒有結尾備註的 `{n}` 替換——鏡像的 `end` 標籤是固定的，所以 Rust 的 `end` 狀態分開播報「到達結尾」句子與它的計數器文字（`19 / 19`），而不是把總數併進句子。想要 Vue 句子的 Rust 宿主，用 `load_more_count_text` 組它並渲染在自己的節點裡。

## 接到頁面上

手動模式下按鈕*就是*觸發器：頁面沒有捲動哨兵，而使用者明確要求下一個視窗。清單短、請求昂貴，或周圍頁面已經有不得被劫持的捲動擁有者時，那是對的形狀。

兩個機制是替代方案，不是層——清單下掛 `HkLoadMore`**或**自動尾巴，不要兩者都掛，否則捲到底的頁面會同時觸發哨兵又為同一個下一頁顯示按鈕。這裡一對旗標就夠：下面的範例在全部到達時讀 `end`、計時器代替請求時讀 `loading`、其餘讀 `idle`——與 [InfiniteTail](./infinite-tail.md) 所記載的同樣推導，`exhausted` 勝過 `busy`，而一個忙碌旗標同時涵蓋第一頁與之後每一頁。

```hikari tsx
import { HkCardList, HkListRow, HkLoadMore } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "460px" };
const servers = [
  "api-prod-01",
  "api-prod-02",
  "api-prod-03",
  "api-prod-04",
  "api-prod-05",
];
const delivered = ref(2);
const busy = ref(false);
const exhausted = () => delivered.value >= servers.length;

function more() {
  if (busy.value || exhausted()) return;
  busy.value = true;
  window.setTimeout(() => {
    delivered.value = Math.min(delivered.value + 2, servers.length);
    busy.value = false;
  }, 500);
}

export default () => (
  <div style={frame}>
    <HkCardList>
      {servers.slice(0, delivered.value).map((name) => (
        <HkListRow key={name} title={name} subtitle="Delivered rows stay on screen while the next window loads." />
      ))}
    </HkCardList>
    <HkLoadMore
      state={exhausted() ? "end" : busy.value ? "loading" : "idle"}
      shown={delivered.value}
      total={servers.length}
      onLoadMore={more}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:460px",
        CardList {
            has_rows: true,
            ListRow {
                title: Some("api-prod-01".to_string()),
                subtitle: Some("Delivered rows stay on screen while the next window loads.".to_string()),
            }
            ListRow {
                title: Some("api-prod-02".to_string()),
                subtitle: Some("Delivered rows stay on screen while the next window loads.".to_string()),
            }
        }
        LoadMore {
            state: LoadMoreState::Idle,
            shown: Some(2),
            total: Some(5),
        }
    }
}
```

Rust 範例帶同樣的兩列已交付資料，條讀作 `2 / 5`；按鈕的按壓歸宿主，所以快照顯示 Vue 範例起始的狀態。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `state` | <code>String as PropType&lt;"idle" &#124; "loading" &#124; "end"&gt;</code> | `"idle"` | — |
| `shown` | `Number` | `undefined` | — |
| `total` | `Number` | `undefined` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `loadMore` | — |

### Rust

**屬性** — `LoadMore`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `state` | `LoadMoreState` | `LoadMoreState::Idle` | The indicator state (Vue default `idle`). |
| `shown` | `Option<u32>` | `None` | Delivered item count — with `total`, renders the progress counter. |
| `total` | `Option<u32>` | `None` | Full item count behind the windowed list. |
| `on_load_more` | `Option<EventHandler<()>>` | `None` | Vue's `loadMore` emit. |

<!-- api:end -->

## 無障礙

- idle 與 loading 控制項是同一顆真 `<button>`，`aria-label` 跟隨它的狀態——「Load more」或「Loading…」——所以取代標籤的轉圈仍被描述。載入期間按鈕也 `disabled` 且 `aria-busy`，所以不能被按兩次，而忙碌狀態被播報。
- 結尾備註是 `role="status"` 元素：它出現時被播報、不移動焦點，那對「清單已結束」正好。其餘時間它是普通低調文字——沒有按鈕，沒有 Tab 停靠點。
- 條兩側的兩條規則線是 `aria-hidden`，所以條的無障礙內容是控制項與計數器，別的沒有。
- 計數器是普通文字（「3 / 19」）；螢幕閱讀器在按鈕之後讀它。不要把唯一的數字放在那裡——看不見這條帶的使用者需要結尾備註承載總數，而它確實如此。
- 元件在 idle 狀態不加自己的即時區域，所以在 `loadMore` 之後附加列的頁面，應該在清單區域（擁有它的容器上的 `aria-busy`）播報到達，而不是在這裡。

## 相關元件

- [InfiniteTail](./infinite-tail.md) —— 在手動模式與結尾狀態渲染這個元件的無限列表尾。
- [SkeletonList](./skeleton-list.md) —— 尾巴在頁面進行中所畫的佔位列。
- [CardList](./card-list.md) —— 這些條通常所在其下的清單表面。
- [Table](./table.md) —— 另一個常見宿主：視窗化資料的表格把這條帶放在最後一列之下。
- [Spinner](./spinner.md) —— 裸忙碌指示，用於不是「更多列」的等待。
