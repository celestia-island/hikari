---
title: TransitionContainer 過渡容器
icon: replace
component:
  layer: layer2
  group: motion
  order: 160
  vue: HkTransitionContainer
  rust: TransitionContainer
---

# TransitionContainer 過渡容器

`HkTransitionContainer` 是帶 key 的**形變**容器：綁定的 key 改變時舊內容淡出、容器自己的寬度和／或高度動畫到進來內容的自然尺寸、然後新內容淡入。它裡面的溶解是 [Crossfade](./crossfade.md)——這個元件包住那個階段並加上量測到的尺寸變化與它周圍的排序。

- 當交換也改變**盒子**時用它：面板高度不同的標籤、在模式間切換的編輯器、狀態在一行與三行之間交替的卡片。保持同一個盒子的交換，單純溶解就夠而且更便宜。
- `swapKey` 是台上東西的身分，[Crossfade](./crossfade.md) 所擁有的同一契約：同樣的值什麼都不換。
- 它自己不碰捲動器。每次安定的交換以 `{ key, previous, durationMs }` 發出 `swap`，而宿主把它轉發給自己捲動容器的 `scrollTo`，好讓捲動條調整、而插入點或錨點滑行而不是瞬移。

## 匯入

```tsx
import { HkTransitionContainer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TransitionContainer, MorphAxis, CrossfadePhase
use hikari_components::prelude::*; // TransitionContainerProps, rsx!, VNode
```

`TransitionContainer` 是普通函式 `TransitionContainer(TransitionContainerProps { … })`；在 `rsx!` 裡每個 prop 都可以省略，而 Vue 形態的預設插槽是必填的 `children` 欄位。`swap_key` 在 Vue 一側寫成 `required` 而在 Rust 預設空字串——空 key 在那裡是合法的「台上什麼都沒有」狀態，所以鏡像不強制它。`MorphAxis` 與 `CrossfadePhase` 住在 `hikari_components`（不在 prelude），但寫在 `rsx!` 裡的列舉值不需要匯入。

## 形變與它的排序

內層舞台上的 ResizeObserver 餵給容器的行內寬／高；那些屬性上的 CSS 過渡做實際的形變——離開執行緒且可取消。觀察器不可用時（較舊 webview、SSR、測試 DOM）容器退化為純自動尺寸：沒有形變的溶解，永不是壞掉的版面。

排序是一個決定：進來內容需要與出去的不同盒子時，**進入**側被延後一次溶解拍，以一像素容差讓次像素噪音買不到拍。長大時，舊內容淡出的同時盒子長大，盒子到位後新內容淡入；縮小時，舊內容先在完整舊高度淡出，然後盒子收合；同一個盒子，單純的同時溶解保留。量測為 null（沒有版面：全都讀零）讀作「同一個盒子」，所以編舞退化為溶解而不是壞掉。實作的規則是 Vue 的 `resolveEnterDelay` 與 Rust 的 `transition_container_resolve_enter_delay`。

`axis` 選哪些軸形變——`height`（預設）、`width` 用於水平形變、`both` 用於自由漂浮卡片——而 `tag` 選宿主元素。

```hikari tsx
import { HkTransitionContainer } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "380px" };
const buttons: CSSProperties = { display: "flex", gap: "8px" };
const section = ref("identity");

export default () => (
  <div style={frame}>
    <div style={buttons}>
      <button type="button" onClick={() => { section.value = "identity"; }}>Identity</button>
      <button type="button" onClick={() => { section.value = "billing"; }}>Billing</button>
    </div>
    <HkTransitionContainer swapKey={section.value}>
      {section.value === "identity"
        ? <p>Identity: a name and a handle.</p>
        : (
          <div>
            <p>Billing address</p>
            <p>Payment method</p>
            <p>Tax identifier</p>
          </div>
        )}
    </HkTransitionContainer>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:380px",
        TransitionContainer {
            swap_key: "billing".to_string(),
            axis: MorphAxis::Height,
            pinned_height: Some(180.0),
            children: rsx! {
                div {
                    p { "Billing address" }
                    p { "Payment method" }
                    p { "Tax identifier" }
                }
            },
        }
    }
}
```

**快照是靜止帧：形變不在其中。** Rust 圍欄把容器釘在形變中途——`transition-property:height`、`transition-duration:300ms` 與行內攜帶的釘住高度——而那個釘住的盒子正是 ResizeObserver 在從舊尺寸到新尺寸的路上會寫的東西。快照裡什麼都不動畫；補間在宿主執行期對活版面套用樣式變更時發生。

## 量測跨度歸宿主（Rust）

Vue 自己量測並排程：它在 `watch(swapKey)` 裡釘住出走的尺寸、在沖刷之後量進來那一代、上膛安定計時器並釋放釘住。tairitsu 沒有 DOM 生命週期鉤子，所以鏡像把量測當 **props**、把決定當宿主可呼叫的**純函式**接收：

- `pinned_width` / `pinned_height` —— 要釘住的盒子，只在 `axis` 正在形變的軸上套用（另一軸維持 auto），並在形變安定時清除。
- `enter_delay` —— 這次交換的**解析後**保持，即 `transition_container_resolve_enter_delay` 回傳的任何值；它寫成 `--hk-crossfade-enter-delay` 並轉發給內層舞台。
- `reduced_motion` / `animations_off` —— 宿主的事實。形變跑在行內 `transition-duration` 上，任何樣式表媒體查詢都覆寫不了它，所以閘門必須住在元件裡：任一事實都讓時長歸零。Vue 每次交換自己讀同樣兩個事實。
- `phase` —— 內層 crossfade 的受控狀態，所以溶解類別依宿主的時鐘精確跟隨 [Crossfade](./crossfade.md) 所記載的。
- `previous` / `previous_key` —— 凍結的出走那一代，理由同溶解裡。

安定的算術也被釘住：`transition_container_settle_delay_ms` 是 Vue 的 `max(choreoEndsAt - now, 0) + 40`（40 ms 誤差），`transition_container_choreo_ms` 是形變加延後的進入，而 `transition_container_swap_payload` 建出 Vue `swap` 事件所攜帶的 `TransitionContainerSwap`。鏡像什麼都不發出——沒有計時器就沒有事件；宿主自己的安定是觸發器，它自己建負載。

```hikari tsx
import { HkTransitionContainer } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "420px" };
const mode = ref("compact");
const notices = ref<string[]>([]);

export default () => (
  <div style={frame}>
    <button type="button" onClick={() => { mode.value = mode.value === "compact" ? "full" : "compact"; }}>
      Switch mode
    </button>
    <HkTransitionContainer
      swapKey={mode.value}
      axis="both"
      duration={300}
      onSwap={(payload: { key: string | number; previous: string | number; durationMs: number }) => {
        notices.value = [...notices.value, `${payload.previous} to ${payload.key} in ${payload.durationMs}ms`];
      }}
    >
      <div>
        <p>Mode: {mode.value}</p>
        <p>Width and height both morph when the content asks for a different box.</p>
      </div>
    </HkTransitionContainer>
    <p>{notices.value.at(-1) ?? "No swap has settled yet."}</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;width:420px",
        TransitionContainer {
            swap_key: "full".to_string(),
            axis: MorphAxis::Both,
            duration: 300.0,
            enter_delay: 300.0,
            pinned_width: Some(420.0),
            pinned_height: Some(120.0),
            phase: CrossfadePhase::Entering,
            previous_key: Some("compact".to_string()),
            previous: Some(rsx! {
                div {
                    p { "Mode: compact" }
                    p { "Two lines leave; the box grows to three." }
                }
            }),
            children: rsx! {
                div {
                    p { "Mode: full" }
                    p { "Width and height both morph when the content asks for a different box." }
                }
            },
        }
    }
}
```

`axis: MorphAxis::Both` 寫出 `transition-property:width, height`，而 `enter_delay: 300.0` 是宿主從決定函式對改變盒子會得到的解析後保持——靜止帧就是盒子被釘住、兩代都在舞台的格裡、而進來那一代被壓在 opacity 0 一拍的那一帧。`phase: CrossfadePhase::Entering` 就是把溶解類別放進釘住盒子裡的東西，所以同一帧也顯示每一代正被帶往哪個方向。Vue 事件裡的 `durationMs` 是**整個**編舞，含延後的進入，那是捲動滑行應該跨的。

## 減少動態，以及鏡像留給樣式表的東西

減少動態閘門住在元件而不是樣式表裡，因為行內時長會勝過媒體查詢。`prefers-reduced-motion: reduce` 或宿主的 `html[data-css-animations="0"]` 開關下形變時長是零——盒子瞬間改變——而溶解那一側仍由 [Crossfade](./crossfade.md) 自己的媒體查詢處理。`duration` 預設家族的正常 300 ms，與家族的 `--duration-normal` token 相符。

移植宿主時要記住一個不對稱：**保持屬性住在哪裡**。Vue 在自己的宿主上設 `--hk-crossfade-enter-delay`，而且每次交換後必須重設為 `0ms`，否則插槽裡的巢狀 crossfade 會繼承過期的一拍。鏡像也把屬性放在自己的宿主上，但把**同一個解析值**傳進內層 crossfade 的 `enter_delay`，那會在內層根上重新宣告它——所以繼承的屬性與 prop 永不歧異。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `swapKey` | <code>[String, Number] as PropType&lt;string &#124; number&gt;</code> | — | ✓ |
| `axis` | <code>String as PropType&lt;"height" &#124; "width" &#124; "both"&gt;</code> | `"height"` | — |
| `duration` | `Number` | `DEFAULT_ANIMATION_DURATION_MS` | — |
| `tag` | `String` | `"div"` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `swap` | <code>{ key: string &#124; number; previous: string &#124; number; durationMs: number }</code> |

### Rust

**屬性** — `TransitionContainer`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `swap_key` | `String` | `""` | Identity of the content on stage; changing it starts the morph. |
| `previous_key` | `Option<String>` | `None` | The generation still dissolving out (forwarded to the stage). |
| `previous` | `Option<Element>` | `None` | The frozen outgoing content (forwarded to the stage). |
| `phase` | `CrossfadePhase` | `CrossfadePhase::Idle` | The controlled swap phase of the inner crossfade. |
| `axis` | `MorphAxis` | `MorphAxis::Height` | Which axes morph (Vue `axis`). |
| `duration` | `f64` | `300.0` | Morph + dissolve duration, ms (Vue `duration`). |
| `enter_delay` | `f64` | `0.0` | The RESOLVED enter hold for this swap (the value `transition_container_resolve_enter_delay` returned); it is applied as `--hk-crossfade-enter-delay` and reported in the swap payload. |
| `pinned_width` | `Option<f64>` | `None` | Pinned inline width while a morph is in flight (Vue: the measured `{ w }`). |
| `pinned_height` | `Option<f64>` | `None` | Pinned inline height while a morph is in flight. |
| `reduced_motion` | `bool` | `false` | The OS's `prefers-reduced-motion: reduce` fact (the mirror cannot read it). |
| `animations_off` | `bool` | `false` | The host's global animation switch (`html[data-css-animations="0"]`). |
| `tag` | `String` | `"div".to_string()` | Host element tag (Vue `tag`, default `div`). |
| `class` | `String` | `""` | Extra class appended to `hk-tc`. |
| `children` | `Element` | `(empty)` | The content on stage (Vue: the default slot, rendered through the stage's crossfade). |

<!-- api:end -->

## 無障礙

- 出走那一代是無作用的（`inert` + `aria-hidden`），正如它所包住的溶解：螢幕閱讀器永不走過面板的過期副本，Tab 也永不落進去。
- 出走副本裡的焦點在那個標記落地時丟失。請在改變 `swapKey` **之前**把焦點移進進來內容，並把 `swap` 事件當成「新盒子就是最終盒子」，而不是「現在播報」。
- 容器自己不播報任何東西：沒有即時區域，沒有讀者會發聲的狀態屬性。尺寸變化純粹是視覺的。
- 減少動態下盒子在一帧內改變，而 crossfade 被縮短而不是移除——內容永不因為等動畫而看不見。
- 宿主元素預設是沒有角色也沒有名稱的純 `<div>`；Tab 停靠點是插槽自己的控制項。

## 相關元件

- [Crossfade](./crossfade.md) —— 這個容器所包的階段；溶解與停滯看門狗屬於那個元件，不是這一個。
- [DirectionalSwap](./directional-swap.md) —— 同樣的單格堆疊但有方向性位移，當變化的方向比尺寸更要緊時。
- [ListTransition](./list-transition.md) —— 帶 key 清單的手足：許多列進出而不是一個盒子形變。
- [PaneHolder](./pane-holder.md) —— 當面板必須保持掛載而不是被交換並重新量測時。
