---
title: 連接狀態
icon: plug
component:
  layer: layer3
  group: status-feedback
  order: 480
  vue: HkConnectionStatus
  rust: ConnectionStatus
---

# ConnectionStatus 連接狀態

`HkConnectionStatus` 是開箱即用的連線頁腳：一顆陳述連線的狀態藥丸，選填給後端的第二顆交通燈，以及管理端狀態列的三條帶（左、中、右）。它組合 `useConnectionProbe` + `useEngineHealth` + `useConnectionInfo` + `HkStatusBar`，好讓宿主不必在每個面手拼同一個頁腳。

要緊的性質是它**不**做什麼：它從不碰網路。探針是注入的。父層提供 `HK_CONNECTION_PROBE` 時，那個探針——以及它的 `retryNow`——就原樣使用；沒有注入時，外殼渲染無作用的未知狀態，永不發出請求。引擎健康那一半同理：宿主經由 `HK_ENGINE_HEALTH` 提供 `/api/health` 封套的 ref。

- 沒有版本、沒有探針、沒有帶的狀態燈是 `StatusPill`；單一列鍵／值對是 `StatusRow`。
- 一列頁面動作是 [ActionBar](./action-bar.md)；這個元件是頁腳，不是工具列。
- Rust 形態 `ConnectionStatus` 是同一個外殼，只是把注入**攤平成 props**——那是它的頭條差異，記載於下。

## 匯入

```tsx
import {
  HkConnectionStatus,
  HK_CONNECTION_PROBE,
  HK_ENGINE_HEALTH,
  type HkBackendStatus,
  type HkConnectionProbeSource,
} from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ConnectionStatusProps, ConnectionBackendStatus
use hikari_components::prelude::*; // rsx!, VNode
use hikari_components::theme::{ConnectionStatus, ConnectionStateInput}; // the fn + the probe enum
```

Vue barrel 匯出元件（也作為 `HConnectionStatus`）與兩個注入 key，所以宿主可以提供探針來源。Rust 一側需要來自 `theme::` 的區塊層級 `use`，元件才能在 `rsx!` 裡寫出來：`ConnectionStatus` 不在 crate 根，而它的探針列舉 `ConnectionStateInput` 也不在 prelude——**兩者**都來自 `hikari_components::theme`。`ConnectionStatusProps` 與 `ConnectionBackendStatus` 倒來自 crate 根。

## 各條帶與後端指示燈

`standalone`（預設 `true`）把三條帶包進外殼自己的 `footer.s-status-bar`；`standalone={false}` 回傳裸片段，那正是要把頁腳組進宿主已經擁有的帶時想要的。裡面，左帶放來自 `HkStatusBar` 的狀態藥丸（傳 `standalone={false}`），然後是選填的 `backendStatus` 標籤，然後是 `left` 插槽。中央帶永遠存在、永遠是空的——它是樣式表網格所使用的間隔。右帶放 `right` 插槽。

`backendStatus` 是 `{ label, state }`，`state` 為 `ok` / `warn` / `error` / `unknown` 之一。它渲染一個 `.s-status-bar-tag`，帶一個顏色來自 state 的圓點、標籤與狀態字；狀態字來自 `hikari::statusBar.backend.<state>`（OK / Degraded / Error / Unknown），所以本地化的宿主不必自己傳。

```hikari tsx
import { HkConnectionStatus, type HkBackendStatus } from "@celestia-island/hikari";

const backend: HkBackendStatus = { label: "Backend", state: "warn" };

export default () => <HkConnectionStatus version="0.1.0" backendStatus={backend} />;
```

```hikari rust
use hikari_components::theme::{ConnectionStatus, ConnectionStateInput};
rsx! {
    ConnectionStatus {
        version: "0.1.0".to_string(),
        probe_state: ConnectionStateInput::Connected,
        latency_ms: Some(12.0),
    }
}
```

把兩張卡片合起來讀，本頁的中央差異立刻可見。TSX 卡片**沒有探針**——預覽裡沒有任何東西提供 `HK_CONNECTION_PROBE`——所以藥丸是無作用的，顯示中性／未知的靜止狀態；旁邊的後端標籤仍會渲染，因為那一半是單純的 prop。Rust 卡片被告知探針原本會說什麼（`probe_state: ConnectionStateInput::Connected`、`latency_ms: Some(12.0)`），因此畫出已連線的燈與延遲行。**同一個元件，相反的作者**：Vue 從注入的探針讀狀態，Rust 把它當成十三個明確的 props 接收。

## 狀態推導與 idle 覆寫

兩側都把同樣六種原始探針狀態（`connected`、`degraded`、`disconnected`、`connecting`、`reconnecting`、`failed`）收合成藥丸的四種（`connected`、`degraded`、`reconnecting`、`disconnected`），而兩側都讓 `idle` 說了算。`degraded` 是自成一類的判決，而不是 `disconnected` 的一個變種：連線仍在應答，所以藥丸是黃色（「連線劣化」）而不是紅色——紅色只留給「沒有任何通道可用」。`idle` 把燈與狀態行釘在中性灰色的靜止狀態——「外殼活著，還沒有工作階段」——**不論探針報告什麼**，因為那是有關外殼的陳述，而不是對連線的判決。無工作階段的認證表面會設它；已登入的表面從不設。其餘一切——版本、資訊列、動作——維持同一套接線。

連線*資訊*（層級、品質、延遲、區域、重試計數）在 Vue 一側是推導的，不是傳入的：`useConnectionInfo` 收合狀態、回落到感知 localhost 的傳輸層級（`?? (isLocalhostUrl() ? "local" : "ws")`）、推導品質（探針自己的判決優先，然後是共用的延遲階梯，最後是層級表）與劣化判決（探針的旗標、狀態本身，或一個很差的品質）、以 `?? 0` / `?? 3` / `?? null` 預設計數，並永遠回報 null 的 `asn`。鏡像把那些步驟移植成純函式——`connection_info`、`connection_tier`、`connection_quality`、`connection_quality_from_latency`、`connection_quality_derived`、`connection_is_degraded`、`connection_info_state`、`connection_status` / `connection_status_with_probe`、`connection_is_localhost`、`connection_detect_region`——所以 Rust 宿主能精確重現其中任何一個。

劣化判決值得多這一句，因為它是操作者最常看到的狀態，也是探針本不該自己分類的那一個：探針狀態為 `degraded`、已連線的探針標出 `degraded: true`（回退通道贏了競速）、或推導出的品質為 `poor` 時，外殼就畫劣化。只認識往返延遲的探針把兩個判決都留空，共用的階梯會回答——`<= 120ms` 極佳、`<= 350ms` 良好、`<= 900ms` 一般，再差就很差——與狀態列延遲小膠囊所乘的階梯相同。

```tsx
const probe: HkConnectionProbeSource = {
  result: ref<ProbeResult>({
    connected: true,
    state: "degraded",      // 輪詢通道應答了；推送通道沒有
    transportTier: "poll",
    tier: "poll",
    latencyMs: 640,         // 被共用階梯判為 "fair"
    quality: "fair",        // 選用：探針自己的判決直接勝出
    degraded: true,         // 選用：回退通道贏了競速
    attemptNumber: 1,
    retryCount: 0,
    retryTotal: 3,
    countdown: 0,
  }),
  retryNow: () => {},
};
app.provide(HK_CONNECTION_PROBE, probe);
```

鏡像把同樣的三個事實當 prop 收下——`probe_state: ConnectionStateInput::Degraded`、`degraded: bool`、`quality: Option<String>`——並用 `connection_status_with_probe` 收合它們，所以 Rust 宿主不需要自己的探針物件就能重現那盞黃燈。
引擎健康覆蓋層是伺服器贏過本地猜測的唯一地方：非空且不是後端 `"XX"` 未知哨兵的 `region` 取代偵測到的區域，而非 nullish 的 `asn` 取代本地的。那在鏡像裡是 `merge_engine_network`，在 Vue 裡是 `mergedInfo` computed。

```hikari tsx
import { HkConnectionStatus } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkConnectionStatus idle version="0.1.0" />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ConnectionStatus, ConnectionStateInput};
rsx! {
    ConnectionStatus {
        idle: true,
        version: "0.1.0".to_string(),
        probe_state: ConnectionStateInput::Reconnecting,
        attempt_number: 2,
        retry_total: 3,
        countdown: 4,
    }
}
```

這是證明覆寫的那一對。Rust 卡片被給了*重連中*的探針與活的重試倒數——卻畫出與 TSX 卡片相同的中性 idle 燈，因為 `idle` 在兩側都贏過探針。在鏡像裡設 `idle: false`，那些重試計數就會浮現；那單一布林就是「可以登入了」與「我們正在再試」之間的差別。

## 差異

- **注入 → props。** `HK_CONNECTION_PROBE` / `HK_ENGINE_HEALTH` 在鏡像上變成明確 props（`probe_state`、`transport_tier`、`latency_ms`、`degraded`、`quality`、`attempt_number`、`retry_total`、`countdown`、`engine_version`、`engine_build_hash`、`engine_region`、`engine_asn`、`locale`、`localhost`、`on_retry`），預設值就是原樣無作用的探針。沒有 context 查找，永遠沒有 fetch。
- **一個原樣保留的怪癖。** Vue 外殼把 `attemptNumber` 也當成 info 鉤子的 `retryCount` 傳入（`ProbeResult.retryCount` 是已棄用的別名）。鏡像重現那套接線——`retry_count: Some(props.attempt_number)`——所以讀重試計數器的宿主在兩側看到同一個數字。
- **兩個宿主事實變成 props。** `detectRegion()` 在 Vue 讀 `navigator.language`，`isLocalhostUrl()` 讀 `window.location.hostname`；wasip2 宿主兩者都沒有，所以鏡像取 `locale`（預設 `"en"`）與 `localhost`（預設 `false`）。
- **網路覆蓋的形狀。** Vue 在健康封套帶有 `network` 物件時合併它；鏡像取 `engine_region` / `engine_asn` 作為兩個選填 props，任一存在就表示網路物件存在過。兩個欄位都沒有的網路物件本來就合併不了什麼，所以結果一致。
- **[D] `inlineVersions` 僅限 Vue。** `HkStatusBar` 有緊湊模式選項，在 1024px 以下讓版本列維持行內；`HkConnectionStatus` 轉發它，但鏡像的 `ConnectionStatusProps` 沒有這個欄位，它的 `StatusBar` 呼叫也不傳。所以緊湊模式下的 Rust 頁腳會像預設一樣收合版本，不論宿主想要什麼。
- **[D] i18n key。** 後端字在 Rust 讀 `components.hk.statusBar.backend.{ok,warn,error,unknown}`，對上 Vue 的 `hikari::statusBar.backend.*`，英文回落相同（OK / Degraded / Error / Unknown）。
- **陳舊度。** Vue 外殼讀頁面的資料新鮮度 store（`useDataFreshness`）並轉發 `dataStatus` 與各陳舊車道，所以某條輪詢車道落後時藥丸可以變黃。鏡像沒有 store，也不建模任何這些——Rust 頁腳回報的是連線，不是頁面的資料。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `version` | `String` | `"0.1.0"` | — |
| `panelBuildHash` | <code>String as PropType&lt;string &#124; undefined&gt;</code> | `undefined` | — |
| `backendStatus` | <code>Object as PropType&lt;HkBackendStatus &#124; undefined&gt;</code> | `undefined` | — |
| `standalone` | `Boolean` | `true` | — |
| `compact` | `Boolean` | `false` | — |
| `inlineVersions` | `Boolean` | `false` | — |
| `idle` | `Boolean` | `false` | — |

### Rust

**屬性** — `ConnectionStatus`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `version` | `String` | `"0.1.0".to_string()` | The served panel version line (Vue default `"0.1.0"`). |
| `panel_build_hash` | `Option<String>` | `None` | — |
| `backend_status` | `Option<ConnectionBackendStatus>` | `None` | The secondary backend traffic light (Vue: `backendStatus`). |
| `standalone` | `bool` | `true` | Render the shell's own `footer.s-status-bar` band (Vue default true). |
| `compact` | `bool` | `false` | Forwarded to the StatusBar — collapse the pill to the bare dot. |
| `idle` | `bool` | `false` | Resting override: pins the light to the neutral idle state whatever the probe reports (sessionless surfaces set it). |
| `probe_state` | `ConnectionStateInput` | `ConnectionStateInput::Disconnected` | — |
| `transport_tier` | `Option<String>` | `Some("unknown".to_string())` | Canonical transport tier (INERT sentinel: `"unknown"`). |
| `latency_ms` | `Option<f64>` | `None` | — |
| `quality` | `Option<String>` | `None` | The probe's own quality verdict (Vue: `ProbeResult.quality`), when the transport measured one — it wins over the latency ladder. |
| `degraded` | `bool` | `false` | The probe's degraded verdict (Vue: `ProbeResult.degraded`): the link still answers, but only through a fallback lane or with a poor round-trip. |
| `attempt_number` | `u32` | `0` | 1-based connect-attempt counter (also wired as the hook's `retryCount` — the deprecated-alias quirk, kept verbatim). |
| `retry_total` | `u32` | `0` | — |
| `countdown` | `u32` | `0` | Seconds until the next automatic probe attempt. |
| `engine_version` | `Option<String>` | `None` | — |
| `engine_build_hash` | `Option<String>` | `None` | — |
| `engine_region` | `Option<String>` | `None` | Server-reported region (`XX` is the unknown sentinel, ignored). |
| `engine_asn` | `Option<u32>` | `None` | — |
| `locale` | `String` | `"en".to_string()` | `detectRegion`'s input (Vue: `navigator.language`; wasip2 default `en`). |
| `localhost` | `bool` | `false` | `isLocalhostUrl()`'s verdict (Vue: `window.location.hostname`). |
| `on_retry` | `Option<EventHandler<()>>` | `None` | `retryNow` (Vue's inert default is a no-op). |
| `left` | `Option<Element>` | `None` | Extras after the status tags (Vue: the `left` slot). |
| `right` | `Option<Element>` | `None` | Extras on the far right (Vue: the `right` slot). |
| `actions` | `Option<Element>` | `None` | Forwarded to the StatusBar's status-row cluster (Vue: the `actions` slot). |

<!-- api:end -->

## 無障礙

- 狀態藥丸是真的控制項，不是裝飾：標籤是 `<span role="button" tabindex="0">`，開啟細節彈出層。它自己處理 Enter 與 Space（帶 `preventDefault`），所以整個藥丸都能用鍵盤到達與操作。
- `compact` 模式下藥丸收合成圓點，並得到一個把狀態與兩個版本都說出來的 `aria-label`；完整模式下標籤是可見文字，所以不加 `aria-label`，名稱來自內容。這個分割正是讓收合形態不會變成無名按鈕的東西。那個名稱與可見狀態列用的是同一個詞，所以劣化連線被播報為「連線劣化」——既不會被說成已連線，也不會被說成已斷線。
- 後端圓點把狀態放在**只有顏色**上——圓點 span 沒有 `aria-hidden`，但它也沒有文字，而狀態字坐在它旁邊的 `.s-status-bar-tag-value` 裡，所以播報讀作「Backend, Degraded」而不是靠色相。請讓 `label` 保持簡短，讓狀態字做這件事。
- 中央帶是沒有角色、沒有內容的空 `<div>`；它純粹是網格間隔，對無障礙樹沒有任何貢獻。
- `left`、`right` 與 `actions` 插槽原樣轉發——名稱、角色與焦點順序全來自宿主放進去的東西。`actions` 插槽搭在狀態列的右緣，那是具名重試退役之後彈出層裡唯一的復原可負擔性。
- 當輪詢斷線、而宿主沒有接任何動作時，彈出層渲染一行 `role="button" tabindex="0"` 的「Click to retry」，處理 Enter 與 Space——所以即使沒有宿主插槽，重試路徑仍存在。
- idle 覆寫改變的是播報，不只是繪製：idle 的外殼說自己是 idle，即使探針正在重連，那正是這個 prop 的重點，而對螢幕閱讀器使用者讀起來是正確的。

## 相關元件

- [ActionBar](./action-bar.md) —— 這一層另一個 `theme::` 容器：一列動作，而不是一頁狀態的頁腳。
