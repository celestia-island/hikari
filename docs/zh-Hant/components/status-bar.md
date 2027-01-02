---
title: 狀態列
icon: activity
component:
  layer: layer3
  group: page-scaffold
  order: 703
  parent: admin-shell
  vue: HkStatusBar
  rust: StatusBar
---

# StatusBar 狀態列

`HkStatusBar` 是頁腳帶的狀態藥丸：一個紅綠燈圓點、所服務面板的版本與（選填的）引擎版本，加上按需開啟的細節卡，列出連線狀態與延遲，並在毫秒數下方那一列記下協定層級、網路區與 AS 號，另有重試進度與宿主加入的任何額外列。它是告訴主控台操作者，正在看的東西是否仍與它背後的東西對話的那條條。

- 把它當 [AdminShell](./admin-shell.md) / [FaceShell](./face-shell.md) 的 `footer` 插槽用——框架底部保留的固定帶——或當宿主已擁有的帶裡的裸藥丸（`standalone={false}`）。
- `compact` 為手機與窄頁腳把它收合到只剩圓點；狀態於是搭無障礙名稱，而細節列移進卡片。
- 陳述*連線*而沒有任何版本列的藥丸是 `StatusPill`；單一列鍵／值對是 `StatusRow`。

## 匯入

```tsx
import { HkStatusBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StatusBar, StatusBarProps, StatusBarConnection, StatusBarExtraDetail
use hikari_components::prelude::*; // rsx!, VNode, VElement, event_handler
```

`HkStatusBar` 在 Vue barrel 以它自己與 `HStatusBar` 存在；這條條直接讀頁面的資料新鮮度判定與狀態訊息 store，所以多數宿主除了版本與連線狀態什麼都不傳。Rust 一側 `StatusBar` 是 **crate 根**元件，props 在 prelude；`StatusBarConnection`（六個狀態）與額外細節形狀也在 crate 根。

## 藥丸、版本與連線狀態

`version` 是面板自己的版本行，預設 `0.1.0`。`engine_version` 加上第二個具名格，缺席時隱藏；`panel_build_hash` 與 `engine_build_hash` 經由家族的集合式規則併進它們的行——版本行的每個空白 token 然後戳記都被鍵住，重複的丟掉，所以沒有任何一對輸入能把同一個身分印兩次，而*不同*的提交永遠保持可見（那個漂移就是值得看見的過期嵌入訊號）。

`connection_status` 是 `connected`、`degraded`、`reconnecting`、`connecting`、`disconnected`（預設）或 `idle` 之一，而它是圓點所畫的：健康連線為綠、劣化連線為**黃**、重連或連線中為琥珀、斷線為紅、`idle` 為中性灰。`idle` 是外殼活著但沒有工作階段的靜止燈，登入頁所戴的。

`degraded` 是一等公民的「連線仍能工作，但品質很差」狀態：回退通道贏了競速，或往返延遲很差。紅色只留給「沒有任何通道可用」——過去一條緩慢但仍能工作的連線也被畫成紅色，讀起來像是操作者無法修復的故障。

```hikari tsx
import { HkStatusBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "8px" };

export default () => (
  <div style={column}>
    <HkStatusBar version="0.12.3+7c1e2a4" engineVersion="0.4.0+91ab7de" connectionStatus="connected" latencyMs={18} standalone={false} />
    <HkStatusBar version="0.12.3" connectionStatus="reconnecting" attemptNumber={2} countdown={4} standalone={false} />
  </div>
);
```

```hikari rust
fn band() -> VNode {
    let bar = StatusBar(StatusBarProps {
        version: "0.12.3+7c1e2a4".to_string(),
        engine_version: Some("0.4.0+91ab7de".to_string()),
        connection_status: StatusBarConnection::Connected,
        latency_ms: Some(18.0),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![bar])
}
rsx! { div { {band()} } }
```

第一張卡片是健康形狀——兩個版本格與綠圓點。第二張是重連中，卡片會顯示帶嘗試預算與滾動倒數的重試列。鏡像以 snake_case 拼同樣的欄位並直接接收已合併的值，因為 `connectionInfo` 在那裡被攤平。

## 劣化燈

劣化的連線會被說出來，而不是被藏起來。藥丸變成**黃**色，狀態詞讀作「連線劣化」，細節卡不再在該詞下方加任何說明行（斜體提示行已於 2026-12-29 退役：標題詞本身就承載裁決）。這盞燈故意**不**在點擊時重試（沒有什麼可重試的：通道已經應答了），它也不會長出重試階梯或「點擊重試」那一列，而恢復閃爍依然只屬於綠燈——從劣化回到健康是一次真實的恢復，會閃一下；元件生命期內的第一次連線仍然保持安靜。

判定來自探測，兩個執行時用同一種方式摺疊它。Vue 在探測狀態為 `degraded`、已連線的探測標出 `degraded: true`（回退通道贏了競速）、或推導出的品質為 `poor` 時畫劣化；`useConnectionInfo` 對 `HkConnectionInfo.state` 做同樣的摺疊。鏡像帶著同樣的三個狀態（`StatusBarConnection::Degraded`、`ConnectionStateInput::Degraded`、`ConnectionInfoState::Degraded`）以及同樣的兩個探測判定作為 props（`degraded: bool`、`quality: Option<String>`）。只認識毫秒往返延遲的宿主不必自己分類：共用的延遲階梯會做——`<= 120ms` 極佳、`<= 350ms` 良好、`<= 900ms` 一般，再差就很差——它也正是指延遲小膠囊著色所乘的同一把階梯。

```hikari tsx
import { HkStatusBar } from "@celestia-island/hikari";

export default () => (
  <HkStatusBar version="0.12.3" connectionStatus="degraded" latencyMs={640} standalone={false} />
);
```

```hikari rust
fn degraded_pill() -> VNode {
    let bar = StatusBar(StatusBarProps {
        version: "0.12.3".to_string(),
        connection_status: StatusBarConnection::Degraded,
        latency_ms: Some(640.0),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![bar])
}
rsx! { div { {degraded_pill()} } }
```

上面這張卡片就是黃色的形狀：一顆藥丸、一次 640ms 的往返、任何地方都沒有重試。

## 細節卡：狀態、延遲註記與重試

卡片只在宿主要求時開：`popup_open` 在鏡像受控、在 Vue 內部擁有，而按藥丸在兩者都是同樣的「要求開啟，模式允許時重試」語意。裡面標題永遠是確定的狀態——永不是「fetching」佔位——版本列先出現，而依賴探測的部分（重試、延遲下方的傳輸列、額外細節）只在它們的事實存在時加入。

`transport_tier` 現在是延遲小膠囊下方摘要列裡的協定標籤，不再是獨立一列。哨兵值 `none`（以及 `unknown`）會壓下整條傳輸列，那是桌面外殼在「connected」只意味本地面起來、沒有傳輸可描述時所傳的。`region`、`asn` 與 `is_localhost` 的事實在第二列按 `region · AS<n> · Local` 保留；網路區仍由呼叫方依據自治域（ASN）資料源分析後傳入——本次只移動顯示位置，不改區域判定，也不改資料來源。`attempt_number` / `max_retries` / `countdown` 填重試列。`extra_details` 在版本列之後附加宿主列（一個閘道端點、一個 registry）。

中繼資料欄上限為 `min(200px, 45vw)` 並靠右對齊；協定標籤保持自身寬度，網路區儲存格以省略號截斷，完整句子仍可透過 `title` 讀取。連線中時協定標籤讀作 `Probing...`，並戴上警告色。來到 `none`/`unknown` 哨兵時整條傳輸列照舊被壓下；若有延遲小膠囊，它仍會單獨顯示。

延遲小膠囊的著色乘的是劣化判定所用的同一把階梯：`<= 120ms` 與 `<= 350ms` 讀作健康，`<= 900ms` 戴警告色，只有更慢的往返才轉紅——一條 100ms 的面板跑在慢上行鏈路上並不是故障。

```hikari tsx
import { HkStatusBar } from "@celestia-island/hikari";

export default () => (
  <HkStatusBar
    version="0.12.3"
    connectionStatus="connecting"
    transportTier="ws"
    latencyMs={42}
    attemptNumber={1}
    countdown={2}
    onRetry={() => {}}
    extraDetails={[{ key: "gateway", label: "Gateway", value: "gw-01.example" }]}
  />
);
```

```hikari rust
fn card_rows() -> VNode {
    let bar = StatusBar(StatusBarProps {
        version: "0.12.3".to_string(),
        connection_status: StatusBarConnection::Connecting,
        transport_tier: Some("ws".to_string()),
        latency_ms: Some(42.0),
        attempt_number: Some(1),
        max_retries: Some(3),
        countdown: Some(2.0),
        extra_details: vec![StatusBarExtraDetail {
            key: "gateway".to_string(),
            label: "Gateway".to_string(),
            value: "gw-01.example".to_string(),
            ..Default::default()
        }],
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![bar])
}
rsx! { div { {card_rows()} } }
```

上面的卡片是「事實正在到達」形狀：一個延遲及其下方的協定摘要、帶倒數的重試預算，以及一列宿主提供的。連線列永遠是標題；其他一切隨事實存在而出現。

## 獨立帶、壓縮與差異

`standalone`（預設 `true`）把藥丸包進外殼自己的 `footer.s-status-bar` 帶，固定在視窗區底部、用工具列的 z-index——那是外殼 `footer` 插槽所要的形狀。`standalone={false}` 只回傳藥丸，好讓擁有自己頁腳的宿主把它安在自己的條裡。

`compact` 把藥丸收合到圓點：沒有行內狀態文字（一個既定的方向——狀態改搭無障礙名稱）而版本列移進卡片。`inline_versions` 即使壓縮也重新顯示版本列，用於與置中切換器共用帶的寬頁腳；樣式表在 1024px 以下再把它們折起來，那裡切換器的寬度勝出。

**[D]** 鏡像的差異，如它自己的檔頭所陳述：`connectionInfo` 被攤平進宿主所合併的 props；**沒有懸停開關計時器，也沒有觸控引擎**——鏡像在 `click` 上保留輕觸語意，讓宿主從自己的指標事件驅動 `popup_open`；復原閃爍是由 `status_bar_recover_flash` 算出的受控 `recovered` 旗標而不是內部 1200ms 計時器；重試倒數用鏡像的數字元件，但版本格沒有跑馬燈鏡像，所以長分支身分是裁切而不是捲動；區名先經 i18n key 再經原始代碼解析；而 Vue 的 lucide 字形對映到 `MdiIcon` 名字所畫、打包進來的 lucide 成員。Vue 也自己讀狀態訊息 store，而鏡像把 `actions` 當元素插槽接收。

```hikari tsx
import { HkStatusBar } from "@celestia-island/hikari";

export default () => (
  <HkStatusBar
    version="0.12.3"
    engineVersion="0.4.0"
    connectionStatus="connected"
    standalone={false}
    compact
    inlineVersions
    dataStatus="stale"
    dataLanes={[{ key: 1, label: "Providers list", lastOkAt: 1_700_000_000 }]}
    onRefreshData={() => {}}
  />
);
```

```hikari rust
fn compact_pill() -> VNode {
    let bar = StatusBar(StatusBarProps {
        version: "0.12.3".to_string(),
        engine_version: Some("0.4.0".to_string()),
        connection_status: StatusBarConnection::Connected,
        standalone: false,
        compact: true,
        inline_versions: true,
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![bar])
}
rsx! { div { {compact_pill()} } }
```

Vue 卡片是壓縮但行內的形狀，配資料過期的判定——黃燈與重跑動作屬於 Vue 的新鮮度通道，鏡像不帶它（它沒有泳道 props）。Rust 卡片是同樣的藥丸沒有那條帶，顯示保持行內的兩列。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `version` | `String` | `"0.1.0"` | — |
| `engineVersion` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `panelBuildHash` | <code>String as PropType&lt;string &#124; undefined&gt;</code> | `undefined` | — |
| `engineBuildHash` | <code>String as PropType&lt;string &#124; undefined&gt;</code> | `undefined` | — |
| `connectionStatus` | <code>String as PropType&lt; "connected" &#124; "degraded" &#124; "reconnecting" &#124; "disconnected" &#124; "connecting" &#124; "idle" &gt;</code> | `"disconnected"` | — |
| `connectionInfo` | <code>Object as PropType&lt;HkConnectionInfo &#124; null&gt;</code> | `null` | — |
| `standalone` | `Boolean` | `true` | — |
| `compact` | `Boolean` | `false` | — |
| `inlineVersions` | `Boolean` | `false` | — |
| `onRetry` | `Function as PropType<() => void>` | `undefined` | — |
| `latencyMs` | `Number` | `null` | — |
| `transportTier` | `String as PropType<string>` | `undefined` | — |
| `attemptNumber` | `Number` | `undefined` | — |
| `countdown` | `Number` | `undefined` | — |
| `extraDetails` | `Array as PropType< Array<{ key: string; icon?: unknown; label: string; value: string }> >` | `undefined` | — |
| `dataStatus` | <code>String as PropType&lt;"idle" &#124; "fresh" &#124; "stale"&gt;</code> | `undefined` | — |
| `dataLanes` | `Array as PropType<Array<{ key: number; label: string; lastOkAt: number }>>` | `undefined` | — |
| `onRefreshData` | `Function as PropType<() => void>` | `undefined` | — |
| `statusMessages` | <code>Array as PropType&lt;readonly HkStatusMessageRow[] &#124; undefined&gt;</code> | `undefined` | — |

### Rust

**屬性** — `StatusBar`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `has_connection_info` | `Option<bool>` | `None` | Whether Vue's `connectionInfo` object exists (`None` derives it from the flattened fields; see the header's flattening delta). |
| `version` | `String` | `"0.1.0".to_string()` | The served panel version line (Vue default `"0.1.0"`). |
| `engine_version` | `Option<String>` | `None` | The engine's version line; `None` hides the engine row. |
| `panel_build_hash` | `Option<String>` | `None` | The panel's build stamp (merged once with `version`). |
| `engine_build_hash` | `Option<String>` | `None` | The engine's build stamp. |
| `connection_status` | `StatusBarConnection` | `StatusBarConnection::Disconnected` | Connection state. |
| `quality` | `Option<String>` | `None` | Probe quality (<code>excellent &#124; good &#124; fair &#124; unknown &#124; …</code>). |
| `latency_ms` | `Option<f64>` | `None` | Round-trip latency in ms. |
| `transport_tier` | `Option<String>` | `None` | Transport tier (`ws` / `http` / `none` / `unknown` …); `None` reads as `ws`, like Vue's `props.transportTier ?? info.tier ?? "ws"`. |
| `attempt_number` | `Option<u32>` | `None` | Retry attempt number (the retry row renders while connecting). |
| `max_retries` | `Option<u32>` | `None` | The retry budget (defaults to 3, like Vue). |
| `countdown` | `Option<f64>` | `None` | Countdown seconds until the next retry. |
| `region` | `Option<String>` | `None` | The probed network region code. |
| `asn` | `Option<u32>` | `None` | The probed AS number. |
| `is_localhost` | `bool` | `false` | The panel is a local one (no transport/region facts). |
| `standalone` | `bool` | `true` | Render the shell's own `footer.s-status-bar` band (Vue default true); `false` renders the tag alone for a host that owns its footer. |
| `compact` | `bool` | `false` | Collapse the pill to the bare dot (the version rows move into the details card via the sheet's `[data-compact]` rule). |
| `inline_versions` | `bool` | `false` | Keep the version rows inline even when `compact` — the sheet's `[data-compact][data-inline-versions]` rule shows what `[data-compact]` alone hides, and folds them back below 1024px (the mirrored sheet carries the fold). |
| `extra_details` | `Vec<StatusBarExtraDetail>` | `[]` | Extra rows appended after the version rows. |
| `popup_open` | `bool` | `false` | CONTROLLED details-card visibility (Vue: `popupOpen`). |
| `popup_touch_opened` | `bool` | `false` | Whether the open card was opened by a TAP — Vue uses it to close on an outside tap instead of the mouseleave timer (touch has no hover model). |
| `popup_anchor` | `Option<PopoverAnchorRect>` | `None` | The trigger rect to anchor the card against (`feedback::popover::anchor_rect_from_element_id` measures one by id). |
| `recovered` | `bool` | `false` | CONTROLLED recovery-flash flag (Vue: the `recovering` ref); see `status_bar_recover_flash`. |
| `actions` | `Option<Element>` | `None` | The host's action cluster for the card's header row (Vue: the `actions` slot). |
| `on_retry` | `Option<EventHandler<()>>` | `None` | Retry requested (Vue: `props.onRetry`). |
| `on_popup_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired card state (Vue: the popover's `update:modelValue`, plus the hover/tap engines the mirror leaves to the host). |

<!-- api:end -->

## 無障礙

- 藥丸是 `role="button"` 元素，帶 `tabindex="0"` 與描述連線狀態的 `aria-label`；壓縮模式裡那個標籤也是狀態文字所在，所以圓點永不是意義的唯一承載者。那個名字也會說出劣化詞（「連線劣化 · 0.12.3」）：只有黃點會讓螢幕閱讀器使用者拿到一個顏色而沒有判定。
- 版本格帶全文 `title` 屬性，所以被裁切的分支身分仍可懸停讀，也可由讀 title 的螢幕閱讀器讀，即使在跑馬燈否則會捲動它的地方。
- 重試列裡的倒數是共用滾動數字，而它以螢幕識別倒數同樣的方式是裝飾——重試預算在它旁邊以文字陳述。
- 細節卡是錨在藥丸上的彈出表面，不是模態：它不鎖焦點也不阻擋頁面。輕觸開啟它的宿主也應該讓外部輕觸關閉有效，因為鏡像不帶自己的懸停關閉計時器。
- 帶是 `position: fixed` 在底部、用工具列 z-index；經由外殼保留它的高度（填了 `footer` 插槽或 `footer_height`）才是讓最後幾列內容不壓在它底下的東西。
- 頁面的資料判定——宿主提供時——不壓過任何東西：斷線的連線是紅色、連線中是琥珀，不論如何，而過期判定只在其他方面健康的燈上出現，所以燈永不為回報過期資料而對連線撒謊。劣化連線出於同樣的理由保留劣化判定：頁面的資料通道不能把一條能工作但緩慢的連線重新變綠。

## 相關元件

- [AdminShell](./admin-shell.md) —— 其 `footer` 插槽安置這條帶的框架，也是保留帶高度在捲動內容體下方的元件。
