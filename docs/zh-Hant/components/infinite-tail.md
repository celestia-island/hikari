---
title: InfiniteTail 無限列表尾
icon: infinity
component:
  layer: layer2
  group: tables-lists
  order: 70
  vue: HkInfiniteTail
  rust: InfiniteTail
---

# InfiniteTail 無限列表尾

`HkInfiniteTail` 是無限清單骨架的 DOM 一半：你直接掛在清單內容體之後的東西（放在頁面已經擁有的任何捲動視窗區裡——它永不建立自己的），好讓清單有個底部，要嘛說「下一個視窗正在路上」、要嘛說「還有更多，捲下去」、要嘛說「那就是全部了」。它渲染由狀態與模式選出的四種可負擔性之一：骨架佔位列、頁面可觀察的隱形哨兵、顯式的載入更多按鈕，或帶計數的結尾備註。

- 這個元件只是尾巴。頁面狀態機——哪一頁在飛、走訪是否耗盡、失敗怎麼重試——是你的。元件的契約是：你用下方所記載的確切規則從你的旗標推導 `state`。
- 它在手動模式與結尾狀態所委派的條是 [LoadMore](./load-more.md)：按鈕、轉圈形變、`shown / total` 計數與結尾句子都屬於那個元件。本頁描述它周圍的狀態機；那頁描述它裡面的外觀。
- 佔位列是 [SkeletonList](./skeleton-list.md)，由 [Skeleton](./skeleton.md) 原子建成。請讓 `skeletonItemHeight` 對上你真實的列高，否則真實列落下時清單會跳。
- 當資料是視窗化而不是附加時——一個固定捲動長度、把列換進換出的虛擬清單——項目包裝是 [WindowedItem](./windowed-item.md)，而完全沒有尾巴：決定畫什麼的是捲動位置，不是抓取。
- **快照是靜止幀。** 兩種形態都只渲染四個分支之一，別的沒有；哨兵的觀察器、自動填滿的重新檢查與 `loadMore` 發出都是執行期行為，靜態渲染不執行。見下方那一節。

## 匯入

```tsx
import { HkInfiniteTail } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // InfiniteTail, InfiniteTailState, infinite_tail_state
use hikari_components::prelude::*; // InfiniteTailProps, rsx!, VNode, EventHandler
```

Rust 形態是普通函式 `InfiniteTail(InfiniteTailProps { … })`；在 `rsx!` 裡元素形式是 `InfiniteTail { … }`，每個 prop 都可以省略。Vue 的 `state` 字串在那裡是 `InfiniteTailState` 列舉——`Idle`（預設）、`Loading`、`End`——而 Vue 的 `loadMore` emit 是 `on_load_more`。請用 `infinite_tail_state(exhausted, loading, loading_more)` 建狀態，而不是手工：那個函式就是已記載的推導，逐字移植。

## 推導狀態

就照這個、照這個順序綁：

```
state = exhausted ? "end" : (loading || loadingMore) ? "loading" : "idle"
```

`exhausted` 勝過任何進行中旗標。`loading` 是第一頁，`loadingMore` 是之後每一頁；兩者都必須落到 `loading`，因為回報 `idle` 的第一頁會在空清單上渲染哨兵，而短的的第一頁永不自動填滿。鏡像把同樣的規則匯出為 `infinite_tail_state`，所以自己組頁面機器的宿主不會偏離尾巴的分支。

鏡像也把狀態對可負擔性的矩陣匯出為 `infinite_tail_affordance(state, auto)`——與 Vue 渲染函式所取的同樣四個分支——以及 `infinite_tail_should_load(state, in_view)`，也就是 Vue 的 `maybeLoad` 守衛。

```hikari tsx
import { HkInfiniteTail } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "24px", width: "440px" };

export default () => (
  <div style={stack}>
    <HkInfiniteTail state="loading" auto skeletonCount={3} skeletonItemHeight="48px" />
    <HkInfiniteTail state="loading" auto={false} shown={3} total={19} />
    <HkInfiniteTail state="idle" auto={false} shown={3} total={19} onLoadMore={() => {}} />
    <HkInfiniteTail state="end" shown={19} total={19} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:440px",
        InfiniteTail { state: InfiniteTailState::Loading, auto: true, skeleton_count: 3, skeleton_item_height: "48px".to_string() }
        InfiniteTail { state: InfiniteTailState::Loading, auto: false, shown: Some(3), total: Some(19) }
        InfiniteTail { state: InfiniteTailState::Idle, auto: false, shown: Some(3), total: Some(19) }
        InfiniteTail { state: InfiniteTailState::End, shown: Some(19), total: Some(19) }
    }
}
```

四張卡片就是整個矩陣。第一張是自動加載入中：佔位列，沒有控制項、沒有文字。第二張是手動加載入中：載入更多按鈕已經戴著它的轉圈，所以可負擔性在請求中途永不消失。第三張是手動加閒置：按鈕。第四張是結尾備註，兩種模式相同。

## 自動模式：哨兵、它的預看與重新檢查

用 `auto`（預設）且 `idle` 時，尾巴渲染一個隱形 `aria-hidden` 哨兵——一條 1px 的版面細縫、矩形穩定——而 `IntersectionObserver` 在瀏覽器視窗區裡觀察它，不是在特定捲動元素裡。那就是它能在巢狀捲動器下運作、而不必知道哪個祖先在捲的原因。

`lookahead` 以像素設定哨兵抵達視窗區之前的跑道：觀察器的 `rootMargin` 變成 `lookahead px 0px lookahead px 0px`，所以區塊在視窗區上方**與**下方都延伸——往上一甩回到區塊裡也算。預設 480，約半個畫面。即時改變它會以新的邊距重新觀察。

單靠交集會漏掉一種情況：頁面落在尾巴仍在畫面上時——幾何沒變，觀察器不會再觸發。所以每一次**進入** `idle` 的轉換，都會在下一個動畫幀重新檢查哨兵的矩形，並持續詢問直到尾巴真的離開視窗區。那是短首屏的自動填滿契約，也是空清單上一個新尾巴會自己填滿、使用者不必捲動的原因。

```hikari tsx
import { HkInfiniteTail } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const viewport: CSSProperties = {
  width: "440px",
  height: "240px",
  overflow: "auto",
  border: "1px solid rgba(127,127,127,0.3)",
  borderRadius: "8px",
};
const filler: CSSProperties = { height: "220px", margin: "0 16px" };

export default () => (
  <div style={viewport}>
    <p style={filler}>Rows the page already delivered. Scroll inside this box; the sentinel sits under the text.</p>
    <HkInfiniteTail
      state="idle"
      lookahead={480}
      label="end of delivered rows"
      onLoadMore={() => {}}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:440px",
        InfiniteTail {
            state: InfiniteTailState::Idle,
            auto: true,
            lookahead: 480.0,
            label: Some("end of delivered rows".to_string()),
        }
    }
}
```

`label` 是診斷鉤子，不是無障礙名稱：它以 `data-label` 蓋在哨兵上，供測試與 DOM 檢視；而哨兵維持 `aria-hidden`，因為它是隱形幾何。鏡像加上第二個這類屬性 `data-lookahead`，好讓宿主或 DOM 測試讀到它該據以觀察的門檻——**[D]** 那個屬性在 Vue 沒有對應。

## 手動模式、結尾備註與發出的 `loadMore`

`auto={false}` 整個丟掉哨兵，改為渲染顯式按鈕——可負擔性*就是*控制項，捲動時什麼都不觸發。結尾備註在兩種模式都渲染。

`loadMore` 在 Vue 裡從兩個地方觸發：觀察器與重新檢查都呼叫同一個守衛，而手動按鈕也呼叫它。守衛是嚴格的——尾巴必須是 `idle`，而在幾何路徑上還必須在視野內——那給你一個已記載的非特性：**失敗頁之後沒有自動重試。** 失敗頁把機器的走訪終止；尾巴在哨兵重新進入視野時持續發出 `loadMore`，而每次發出都是空操作，直到宿主呼叫自己的重新載入動詞，已交付的列則留在畫面上、在頁面所畫的任何過期橫幅之下。從尾巴自動重試會在固定幾何上重複觸發、沒有退避、每次往返一個請求，那會鎖住共用的速率預算——所以它依設計被拒絕，而不是留成意外。

在 Rust 鏡像裡觀察器與重新檢查不存在（見下），所以 `on_load_more` 只從手動按鈕的點擊觸發，與 [LoadMore](./load-more.md) 自己的 emit 完全相同。

```hikari tsx
import { HkCardList, HkListRow, HkInfiniteTail } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "460px" };
const rows = ref(["api-prod-01", "api-prod-02"]);
const busy = ref(false);
const exhausted = ref(false);

function more() {
  if (busy.value || exhausted.value) return;
  busy.value = true;
  window.setTimeout(() => {
    rows.value = [...rows.value, `api-prod-${String(rows.value.length + 1).padStart(2, "0")}`];
    exhausted.value = rows.value.length >= 5;
    busy.value = false;
  }, 500);
}

export default () => (
  <div style={frame}>
    <HkCardList>
      {rows.value.map((name) => (
        <HkListRow key={name} title={name} subtitle="Delivered rows stay on screen while the next window loads." />
      ))}
    </HkCardList>
    <HkInfiniteTail
      state={exhausted.value ? "end" : busy.value ? "loading" : "idle"}
      auto={false}
      shown={rows.value.length}
      total={5}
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
        InfiniteTail {
            state: InfiniteTailState::Idle,
            auto: false,
            shown: Some(2),
            total: Some(5),
        }
    }
}
```

## 靜止幀，以及鏡像留給宿主的事

渲染出的範例是狀態機的一幀，而這個元件的全部工作就是換幀。上面的快照裡自動尾巴要嘛顯示三列佔位、要嘛顯示一條 1px 細縫；沒有東西觀察任何東西、沒有東西重新檢查、也沒有任何 `loadMore` 離開頁面——瀏覽器行為只在元件掛載於活文件時才到達。

Rust 鏡像也無法掛進那份文件，而且理由更強：vdom 沒有 DOM 生命週期鉤子。所以沒有 `IntersectionObserver`、沒有動畫幀重新檢查、沒有量測。鏡像改為匯出宿主執行自己的觀察器並得到同樣判決所需的純述詞：

- `infinite_tail_root_margin(lookahead)` —— `rootMargin` 字串，帶同樣的上下列跑道。
- `infinite_tail_sentinel_in_view(…)` —— 重新檢查背後的矩形算術，包括零面積的提早退出。
- `infinite_tail_should_load(state, in_view)` —— 守衛，也就是把「不自動重試」規則寫成程式碼。
- `infinite_tail_lookahead_px(lookahead)` —— 正規化：負的或非有限的跑道讀作 `0`，而不是把區塊倒過來。

字串沒有重複：鏡像的結尾備註與按鈕標籤來自同一個 `components.hk.loadMore.*` i18n 家族下的 `LoadMore` 鏡像，所以尾巴不增加自己的 key。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `state` | <code>String as PropType&lt;"idle" &#124; "loading" &#124; "end"&gt;</code> | `"idle" as const` | — |
| `auto` | `Boolean` | `true` | — |
| `shown` | `Number` | `undefined` | — |
| `total` | `Number` | `undefined` | — |
| `skeletonCount` | `Number` | `3` | — |
| `skeletonItemHeight` | `String` | `"40px"` | — |
| `lookahead` | `Number` | `480` | — |
| `label` | `String` | `undefined` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `loadMore` | — |

### Rust

**屬性** — `InfiniteTail`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `state` | `InfiniteTailState` | `InfiniteTailState::Idle` | The tail state (Vue `state`). |
| `auto` | `bool` | `true` | Auto-load on approach (default). |
| `shown` | `Option<u32>` | `None` | Delivered item count (with `total`, the progress counter). |
| `total` | `Option<u32>` | `None` | Match count behind the windowed list. |
| `skeleton_count` | `u32` | `3` | Skeleton placeholder rows while a later page is in flight. |
| `skeleton_item_height` | `String` | `"40px".to_string()` | Row height of the skeleton placeholders (match the host's row height so the tail does not jump when real rows land). |
| `lookahead` | `f64` | `480.0` | Viewport lookahead in px before the tail enters view (default 480). |
| `label` | `Option<String>` | `None` | Diagnostic hook rendered as `data-label` on the (aria-hidden) sentinel — for tests and DOM inspection, NOT an a11y name. |
| `on_load_more` | `Option<EventHandler<()>>` | `None` | The `loadMore` emit: fired by the manual affordance's click. |

<!-- api:end -->

## 無障礙

- 骨架尾巴是 `role="status"` 區域配 `aria-live="polite"`，包住一個 `aria-hidden` 的清單，所以螢幕閱讀器被告知清單仍在填滿，而不必走過一欄空佔位列。若訊息需要比「有東西在載入」更具體，請在頁面給該區域自己的忙碌文字（清單容器上的 `aria-busy`）。
- 哨兵是 `aria-hidden` 且對指標無作用：它不帶名稱、不帶角色、不帶停靠點。它的 `data-label` 是給測試與 DOM 檢視的，永不播報——不要用它向使用者傳達任何東西。
- 結尾備註與手動按鈕是 [LoadMore](./load-more.md) 的可及元素：前者是一句 `role="status"`，後者是具名且帶 `aria-busy` 的按鈕。尾巴改變的是兩者之中哪一個存在，而兩者出現時都會被播報。
- 從骨架列切換到結尾備註是取代即時區域的內容，而不是附加，所以播報是「exhausted」，不是清單的第二份副本。
- 自動模式下尾巴裡沒有東西是 Tab 停靠點，所以通往更多列的鍵盤路徑是頁面自己的捲動；手動模式下按鈕是唯一停靠點，那是兩種模式之間刻意的取捨。

## 相關元件

- [LoadMore](./load-more.md) —— 這個尾巴在手動模式與結尾狀態所委派的條，帶它的計數器與結尾句子。
- [SkeletonList](./skeleton-list.md) —— 自動尾巴在頁面進行中所畫的佔位列。
- [CardList](./card-list.md) —— 尾巴掛在其後的清單表面，也是空狀態的擁有者。
- [WindowedItem](./windowed-item.md) —— 另一種長清單策略：保留每個項目的高度並換內容，沒有尾巴。
- [Table](./table.md) —— 表格宿主，當視窗化的資料是欄而不是列時。
