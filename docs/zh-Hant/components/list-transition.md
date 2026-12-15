---
title: 列表過渡
icon: list-restart
component:
  layer: layer2
  group: motion
  order: 170
  vue: HkListTransition
  rust: ListTransition
---

# ListTransition 清單過渡

`HkListTransition` 是帶 key 清單的編舞：列淡入並縮放進來、移除時收合它們佔過的空間、並讓兄弟滑到新位置。它是函式庫裡「清單項目變了」的基礎容器——列、卡片、瀑布流都經由它跑新增／移除／重排而不是手搓補間，所以編舞、動畫回報與減少動態收合只寫一次。

- 圍住你渲染的任何帶 key 清單：給每列穩定 key、包住清單，新增／移除／移動就免費得到家族的動態。應該靜默出現的整批渲染清單保持 `appear` 關閉，那是預設。
- [Crossfade](./crossfade.md) 的清單手足：那個在就地交換**一代**內容，這個一次動畫**許多列**並也擁有它們騰出的空間。
- 必須讓實例活著的單一窗格用 [PaneHolder](./pane-holder.md)；盒子會變的一次內容交換用 [TransitionContainer](./transition-container.md)。

## 匯入

```tsx
import { HkListTransition } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ListTransition, ListTransitionVariant, ListTransitionPhase, ListTransitionItem
use hikari_components::prelude::*; // ListTransitionProps, rsx!, VNode
```

`ListTransition` 是普通函式 `ListTransition(ListTransitionProps { … })`；在 `rsx!` 裡每個 prop 都可以省略——空 `items` 與沒有 `leaving` 列是合法空清單，不渲染任何列也不 panic。Vue 形態把列當帶 key 的預設插槽子節點接收；鏡像把它們當 `ListTransitionItem { key, content }` 的 `items` 向量接收，加上一個 `leaving` 向量給宿主仍持有的列。

## 變體、時長與移動軌

五個進入／離開變體，在 DOM 裡都命名為 `hk-list-{variant}`：

- `pop`（預設）、`slide`、`fade` —— 標準進入／離開淡出；離開的列被抬出流（`position: absolute`）所以空間立刻收縮。
- `grow` —— 帶一拍錯開的縮放進入；離開就地收合而兄弟在它之後補上空隙。
- `reveal` —— 感知高度的擠壓：進來的列從自然高度的 80% 展開而離開的縮回，所以容器自己的高度會動畫。
- `surface` —— 視窗編舞：列升起 10px 同時從 97% 縮放安定並淡入，離開時沉回；兄弟滑進騰出的空間。

三個自訂屬性攜帶時鐘：移動（FLIP）軌跑 `--hk-list-duration`（0.3s），而進入與離開軌跑它的一半（0.15s）並與移動**同時**開始——舊列縮走而鄰居滑動，什麼都不等什麼。宿主以 `duration` / `enterDuration` / `leaveDuration` 逐實例覆寫（CSS 時間，以三個屬性發布在宿主元素上），或在任何祖先上設屬性，因為自訂屬性會繼承。

`move` 讓兄弟選擇啟用 FLIP 趟；關掉時宿主元素改帶 `hk-list-move-disabled`。僅限 Vue：Rust 鏡像仍寫那個類別（它的 `move_enabled` prop），但 tairitsu 修補時沒有 FLIP 趟，所以那裡兩種情況都不滑。

```hikari tsx
import { HkListTransition } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px", width: "340px" };
const rows = ref([{ key: "a", label: "Draft" }, { key: "b", label: "Review" }]);

const add = () => {
  const n = rows.value.length + 1;
  rows.value = [...rows.value, { key: `row-${n}`, label: `Task ${n}` }];
};

export default () => (
  <div style={frame}>
    <button type="button" onClick={add}>Add row</button>
    <HkListTransition move duration="200ms">
      {rows.value.map((row) => (
        <div key={row.key}>{row.label}</div>
      ))}
    </HkListTransition>
    <HkListTransition variant="reveal">
      {rows.value.slice(0, 2).map((row) => (
        <div key={row.key}>{row.label}</div>
      ))}
    </HkListTransition>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:340px",
        button { "data-action": "add-row", "Add row" }
        ListTransition {
            move_enabled: true,
            items: vec![
                ListTransitionItem { key: "a".to_string(), content: rsx! { div { "Draft" } } },
                ListTransitionItem { key: "b".to_string(), content: rsx! { div { "Review" } } },
                ListTransitionItem { key: "c".to_string(), content: rsx! { div { "Task 3" } } },
            ],
            leaving: vec![
                ListTransitionItem { key: "gone".to_string(), content: rsx! { div { "Archived" } } },
            ],
        }
        ListTransition {
            variant: ListTransitionVariant::Reveal,
            items: vec![
                ListTransitionItem { key: "a".to_string(), content: rsx! { div { "Draft" } } },
                ListTransitionItem { key: "b".to_string(), content: rsx! { div { "Review" } } },
            ],
        }
    }
}
```

**快照是靜止帧；編舞不在其中。** Rust 卡片畫一個批次：三個依 `items` 順序的作用中列，以及一個尾隨的保留鬼影。相位是預設 `Idle`，所以沒有列帶過渡類別而鬼影只是尾端多一列——一個已安定批次的圖。每個會讓它動的步驟（列停在 `-enter-from`、兄弟 FLIP、鬼影縮走）都由宿主執行期驅動，而快照渲染標記不跑其中任何一個。

## 受控批次（Rust）對 TransitionGroup（Vue）

Vue 的 `TransitionGroup` 經逐子鉤子跑批次：`beforeEnter` / `afterEnter` / `beforeLeave` / `afterLeave` 為一個回報過渡視窗計數，而 `beforeLeave` 是離開的列被釘在它的補丁前幾何的地方，好讓絕對定位的鬼影正好留在使用者最後看到的位置。tairitsu 沒有過渡鉤子，所以鏡像把批次變成**受控 `phase`**：

- `enter` —— 批次剛上膛：進來的列在 `*-enter-from`，離開的列在 `*-leave-from`。
- `entering` —— 執行中：進來的列在 `*-enter-to`，離開的列在 `*-leave-to`。
- `leaving` —— 尾部：作用中列已安定，只有出去的列仍在動畫。
- `idle` —— 沒有東西在飛；完全沒有類別。

`list_transition_row_classes` 是完整的表；`list_transition_name` 在 `disabled` 時給 `hk-list-none`（而相位的對映不變，只有前綴移動），`list_transition_ghost_keys` 是保留規則——回到 `items` 的 key 永不變鬼影、重複收合、空 key 永不鍵住一列——而 `list_transition_uses_absolute_leave` 是離開規則需要宿主幾何釘住的變體集合，`list_transition_enter_ms` 是變體所需的預算，那就是為什麼每個變體都留在 320 ms 回報視窗內。

兩個連靜止帧都看得見的結構差異：鏡像**把每列包進一個普通的 `div`，它的類別表就是 `list_transition_row_classes()` 回傳的相位類**——`hk-list-{variant}-enter-active` 配 `hk-list-{variant}-enter-from` / `hk-list-{variant}-enter-to`，或 `hk-list-{variant}-leave-active` 配 `hk-list-{variant}-leave-from` / `hk-list-{variant}-leave-to`，`disabled` 時前綴換成 `hk-list-none`——並攜帶補丁 key 與 `data-list-key`，因為 tairitsu 無法把類別注入呼叫方提供的元素；版面對額外盒子敏感的宿主可以透過 `[data-list-key]` 選中自己的列，或為列內容自行上樣式。已經落定的（`Idle`）列不帶任何類別，也沒有第二個固定包裝類別：`.hk-list-item` 那個盒子曾由已退役的 markdown 樣式表繪製，如今這棵樹裡既無發射者也無規則。而鏡像有五個變體，不是六個：Vue 的 `surface` 變體（視窗編舞）沒有對應件，所以 `ListTransitionVariant` 提供 `pop` / `slide` / `fade` / `grow` / `reveal`，想要 surface 動態的 Rust 宿主得自己建，或用 Vue 元件。

列時長在 Rust 是樣式表的自訂屬性而不是 props，所以回報預算是常數 `LIST_TRANSITION_REPORT_MS`（320 ms）而不是 Vue 的逐實例加寬。

```hikari tsx
import { HkListTransition } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "340px" };
const rows = ref([
  { key: "one", label: "One" },
  { key: "two", label: "Two" },
  { key: "three", label: "Three" },
]);

export default () => (
  <div style={frame}>
    <button type="button" onClick={() => { rows.value = rows.value.slice(1); }}>Remove first</button>
    <HkListTransition variant="grow" move appear>
      {rows.value.map((row) => (
        <div key={row.key}>{row.label}</div>
      ))}
    </HkListTransition>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:340px",
        button { "data-action": "remove-first", "Remove first" }
        ListTransition {
            variant: ListTransitionVariant::Slide,
            phase: ListTransitionPhase::Entering,
            move_enabled: true,
            items: vec![
                ListTransitionItem { key: "two".to_string(), content: rsx! { div { "Two" } } },
                ListTransitionItem { key: "three".to_string(), content: rsx! { div { "Three" } } },
            ],
            leaving: vec![
                ListTransitionItem { key: "one".to_string(), content: rsx! { div { "One" } } },
            ],
        }
    }
}
```

那個圍欄釘住有趣的靜止圖：`phase: Entering` 把 `hk-list-slide-enter-to` 放在兩個存活列上、把 `hk-list-slide-leave-to` 放在尾隨批次的保留 `one` 上——鬼影正在離去、而存活者已經落地的那一帧。`appear` 僅限 Vue：受控宿主以從 `Enter` 開始來表達掛載時進入，而鏡像根本沒有那種 prop。

## 減少動態，以及宿主欠的幾何

樣式表在 `prefers-reduced-motion: reduce` 與宿主的 `html[data-css-animations="0"]` 開關下停用動態——清單正是折疊或篩選能一次移除十列的地方，而收合不得變成要求它停下來的讀者的幻燈片。因為退出寫在樣式表裡（不是行內時長），媒體查詢在兩種形態都到達它。

Rust 宿主欠鏡像的一件事是那個釘：對離開規則把列抬出流的變體（`pop` / `slide` / `fade` / `grow`），鬼影對宿主的內距盒定位，而收縮貼合的宿主在鬼影離開流的那一刻重設它的原點。Vue 在 `beforeLeave` 把列釘在補丁前幾何並在同一補丁趟補償；鏡像把那個量測留給宿主——`list_transition_uses_absolute_leave` 命名需要它的那類變體，而宿主自己定尺寸並定位保留的列。

動畫回報在兩種形態都跨批次計數：N 列的批次在共享軌上上膛 N 份主張，而軌保持上膛直到最後一列安定——所以必須活得比 CSS 工作久的 JS 編舞（列消失後重新定位的樣式表）不被截短。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `tag` | `String` | `"div"` | — |
| `variant` | `String as PropType<ListAnimVariant>` | `"pop"` | — |
| `move` | `Boolean` | `false` | — |
| `appear` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `duration` | `String` | `undefined` | — |
| `enterDuration` | `String` | `undefined` | — |
| `leaveDuration` | `String` | `undefined` | — |

### Rust

**屬性** — `ListTransition`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `tag` | `String` | `"div".to_string()` | Host element tag (Vue `tag`, default `div`). |
| `variant` | `ListTransitionVariant` | `ListTransitionVariant::Pop` | Enter/leave choreography variant (Vue `variant`). |
| `move_enabled` | `bool` | `false` | FLIP the siblings into their new places (Vue `move`; renamed because `move` is a Rust keyword — same treatment as `Button`'s `type`). |
| `disabled` | `bool` | `false` | No choreography at all: rows render under `hk-list-none` (Vue `disabled`). |
| `phase` | `ListTransitionPhase` | `ListTransitionPhase::Idle` | The controlled batch phase (see the header delta). |
| `items` | `Vec<ListTransitionItem>` | `[]` | The active, keyed rows in render order (Vue: the keyed children). |
| `leaving` | `Vec<ListTransitionItem>` | `[]` | The outgoing rows the host still holds for the leave (Vue: the children TransitionGroup cannot unmount yet). |
| `class` | `String` | `""` | Extra class appended to the group host. |

<!-- api:end -->

## 無障礙

- 將死的列在 Vue 是死內容：離開的列在被釘出流之前設 `inert`，所以它不接點擊、而且——更要緊——不接 Tab 焦點。單靠 `pointer-events: none` 做不到；落在離開中途的 Tab 會聚焦一個注定消失的控制項，並在它卸載時把焦點丟到 `body`。鏡像無法為宿主把列標為無作用（它的列是純盒子）；保留鬼影的宿主應該做同樣的事。
- 請播報批次而不是列：`TransitionGroup` 不加即時區域也不加清單角色，鏡像也一樣。若列在使用者沒有動作之下出現或消失（篩選、刷新），計數屬於宿主自己的狀態行。
- key 是身分而不是標籤：列的 `data-list-key` 是動態所跟隨的東西。用同一個 key 給不同內容，會讓移動的列看起來像編輯；給同一列換 key，會讓它看起來像移除加插入。
- 減少動態下列只是出現與消失——樣式表自己的收合，沒有行內時長可覆寫——所以內容永不半途停在過渡裡。
- 宿主元素是沒有角色的純容器：清單語意（`ul` / `li`，或 ARIA 清單）由宿主提供，而這個元件既不新增也不移除它們。清單在文件意義上是清單時，請傳 `tag="ul"` 與帶 key 的 `<li>` 列。

## 相關元件

- [Crossfade](./crossfade.md) —— 一代內容就地交換；這個元件的多列手足。
- [TransitionContainer](./transition-container.md) —— 盒子形變的一次內容交換，當「清單」其實是單一面板時。
- [DirectionalSwap](./directional-swap.md) —— 方向感知的窗格交換；僅限 Vue，正如本頁其餘 Vue 側差異。
- [PaneHolder](./pane-holder.md) —— 列不得重建時的保持掛載替代品。
