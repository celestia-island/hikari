---
title: 接続ステータス
icon: plug
component:
  layer: layer3
  group: status-feedback
  order: 480
  vue: HkConnectionStatus
  rust: ConnectionStatus
---

# ConnectionStatus

`HkConnectionStatus` は、必要なものが揃った接続フッターです。リンクの状態を述べるステータスピル、任意でバックエンド用の 2 つ目の信号灯、そして管理ステータスバーの 3 つのバンド（左・中央・右）からなります。`useConnectionProbe` + `useEngineHealth` + `useConnectionInfo` + `HkStatusBar` を組み合わせるので、ホストはすべての画面で同じフッターを手作業で組み立てる必要がありません。

重要な性質は、それが**しない**ことです。ネットワークに一切触れません。プローブは注入されます。親が `HK_CONNECTION_PROBE` を提供すると、そのプローブとその `retryNow` がそのまま使われます。注入がなければシェルは不活性の不明状態を描画し、リクエストを一切発行しません。エンジンヘルスの半分も同じ形で、ホストが `/api/health` エンベロープの ref を `HK_ENGINE_HEALTH` を通じて提供します。

バージョンもプローブもバンドも持たないステータスライトは `StatusPill`、キーと値の単一行は `StatusRow` です。
ページアクションの行は [ActionBar](./action-bar.md) です。このコンポーネントはフッターであり、ツールバーではありません。
Rust 版の `ConnectionStatus` は同じシェルで、注入が**プロップに平坦化**されています。それが最大の差分であり、下で説明します。

## インポート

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

Vue のバレルはコンポーネント（`HConnectionStatus` としても）と 2 つの注入キーをエクスポートするので、ホストはプローブの供給元を提供できます。Rust 側ではコンポーネントを `rsx!` で書く前に `theme::` からブロックレベルの `use` が必要です。`ConnectionStatus` はクレートルートになく、そのプローブ列挙 `ConnectionStateInput` もプレリュードにないので、**両方とも** `hikari_components::theme` から来ます。`ConnectionStatusProps` と `ConnectionBackendStatus` はクレートルートから来ます。

## バンドとバックエンドのライト

`standalone`（デフォルト `true`）は 3 つのバンドをシェル自身の `footer.s-status-bar` で包みます。`standalone={false}` は素のフラグメントを返し、フッターをホストがすでに所有するバンドに組み込むときに使います。内部では左バンドに `HkStatusBar` からのステータスピル（`standalone={false}` が渡されます）が入り、続いて任意の `backendStatus` タグ、最後に `left` スロットが入ります。中央バンドは常に存在し、常に空で、シートのグリッドが使うスペーサーです。右バンドには `right` スロットが入ります。

`backendStatus` は `{ label, state }` で、`state` は `ok` / `warn` / `error` / `unknown` のいずれかです。状態から色が決まる色付きドットを持つ `.s-status-bar-tag`、ラベル、そして状態の語を描画します。語は `hikari::statusBar.backend.<state>`（OK / Degraded / Error / Unknown）から来るので、ローカライズされたホストが渡す必要はありません。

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

2 つのカードを並べて読むと、このページの中心的な差分がたちどころに見えます。TSX のカードは**プローブを持ちません**。プレビューでは何も `HK_CONNECTION_PROBE` を提供しないので、ピルは不活性で中立/不明の静止状態を示します。隣のバックエンドタグは描画されたままで、こちらは単なるプロップだからです。Rust のカードはプローブが言ったであろうことを告げられます（`probe_state: ConnectionStateInput::Connected`、`latency_ms: Some(12.0)`）。そのため接続済みのライトとレイテンシの行を描画します。**同じコンポーネント、正反対の作者**です。Vue は注入されたプローブから状態を読み、Rust は 13 個の明示的なプロップとして受け取ります。

## 状態の導出と idle による上書き

両側とも同じ 6 つの生のプローブ状態（`connected`、`degraded`、`disconnected`、`connecting`、`reconnecting`、`failed`）をピルの 4 つ（`connected`、`degraded`、`reconnecting`、`disconnected`）に畳み、どちらも `idle` に最後の決定権を与えます。`degraded` は `disconnected` の変種ではなく、それ自体が 1 つの判定です。リンクはまだ応答しているので、ピルは黄色（「接続品質の低下」）であり、決して赤ではありません。赤は「どのレーンもまったく動かない」ために取っておかれます。`idle` は、プローブが何を報告していようと、ライトとステータス行を中立のグレーの静止状態（「シェルは生きている、まだセッションがない」）に固定します。これはリンクへの判定ではなく、シェルについての言明だからです。セッションのない認証サーフェスがこれを設定し、ログイン済みのサーフェスが設定することはありません。それ以外はバージョン、情報行、アクションもすべて同じ配線のままです。

接続の*情報*（tier、品質、レイテンシ、リージョン、リトライカウンター）は、Vue 側では渡されるのではなく導出されます。`useConnectionInfo` が状態を畳み、localhost を考慮したトランスポート tier（`?? (isLocalhostUrl() ? "local" : "ws")`）にフォールバックし、品質（まずプローブ自身の判定、次に共有のレイテンシラダー、最後に tier の表）と劣化の判定（プローブのフラグ、状態そのもの、または poor な品質）を導出し、カウンターを `?? 0` / `?? 3` / `?? null` でデフォルトし、`asn` は常に null として報告します。ミラーはこれらの手順を純粋関数として移植しています。`connection_info`、`connection_tier`、`connection_quality`、`connection_quality_from_latency`、`connection_quality_derived`、`connection_is_degraded`、`connection_info_state`、`connection_status` / `connection_status_with_probe`、`connection_is_localhost`、`connection_detect_region` で、Rust ホストはどれも正確に再現できます。

劣化の判定は追加の一文に値します。それはオペレーターが最もよく目にする状態であり、プローブが自分で分類すべきではない状態だからです。シェルは、プローブの状態が `degraded` のとき、接続済みのプローブが `degraded: true`（フォールバックのレーンが競争に勝った）を立てたとき、または導出された品質が `poor` のときに劣化を描きます。往復だけを知るプローブは両方の判定を空のままにし、共有のラダーが答えます。`<= 120ms` は優秀、`<= 350ms` は良好、`<= 900ms` はまずまず、それより遅ければ不良です。これはステータスバーのレイテンシチップが乗るのと同じラダーです。

```tsx
const probe: HkConnectionProbeSource = {
  result: ref<ProbeResult>({
    connected: true,
    state: "degraded",      // the poll lane answered; the push lanes did not
    transportTier: "poll",
    tier: "poll",
    latencyMs: 640,         // classified as "fair" by the shared ladder
    quality: "fair",        // OPTIONAL: the probe's own verdict wins outright
    degraded: true,         // OPTIONAL: a fallback lane won the race
    attemptNumber: 1,
    retryCount: 0,
    retryTotal: 3,
    countdown: 0,
  }),
  retryNow: () => {},
};
app.provide(HK_CONNECTION_PROBE, probe);
```

ミラーは同じ 3 つの事実をプロップとして受け取り（`probe_state: ConnectionStateInput::Degraded`、`degraded: bool`、`quality: Option<String>`）、`connection_status_with_probe` で畳むので、Rust ホストはプローブオブジェクトを持たずに黄色のライトを再現できます。
サーバーがローカルの推測に勝つ唯一の場所がエンジンヘルスのオーバーレイです。バックエンドの不明を表す `"XX"` 以外の空でない `region` は検出されたリージョンを置き換え、null でない `asn` はローカルのものを置き換えます。ミラーでは `merge_engine_network`、Vue では `mergedInfo` コンピューテッドです。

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

このペアが上書きを証明します。Rust のカードは*再接続中*のプローブとライブのリトライカウントダウンを与えられていますが、TSX のカードが示すのと同じ中立の idle ライトを描画します。両側とも `idle` がプローブに勝つからです。ミラーで `idle: false` にすれば、それらのリトライカウンターが表に出ます。その 1 つの真偽値が「サインイン可能」と「再試行中」の違いなのです。

## 差分

- **注入 → プロップ。** `HK_CONNECTION_PROBE` / `HK_ENGINE_HEALTH` はミラーでは明示的なプロップ（`probe_state`、`transport_tier`、`latency_ms`、`degraded`、`quality`、`attempt_number`、`retry_total`、`countdown`、`engine_version`、`engine_build_hash`、`engine_region`、`engine_asn`、`locale`、`localhost`、`on_retry`）になり、そのデフォルトは不活性プローブそのものです。コンテキスト参照も fetch も、決してありません。
- **そのまま残された癖。** Vue のシェルは `attemptNumber` を info フックの `retryCount` としても渡します（`ProbeResult.retryCount` は非推奨の別名です）。ミラーはその配線を再現します（`retry_count: Some(props.attempt_number)`）。リトライカウンターを読むホストは両側で同じ数を見ます。
- **2 つのホスト上の事実がプロップになります。** Vue では `detectRegion()` が `navigator.language` を、`isLocalhostUrl()` が `window.location.hostname` を読みます。wasip2 ホストにはどちらもないので、ミラーは `locale`（デフォルト `"en"`）と `localhost`（デフォルト `false`）を受け取ります。
- **ネットワークオーバーレイの形。** Vue はヘルスエンベロープが `network` オブジェクトを運んでいる場合にそれをマージします。ミラーは `engine_region` / `engine_asn` を 2 つの任意プロップとして受け取り、どちらかが存在すればネットワークオブジェクトが存在したことになります。どちらのフィールドも持たないネットワークオブジェクトはそもそも何もマージしないので、結果は一致します。
- **[D] `inlineVersions` は Vue 専用です。** `HkStatusBar` には 1024px 未満でバージョン行をインラインに保つコンパクトモードのオプションがあります。`HkConnectionStatus` はそれを転送しますが、ミラーの `ConnectionStatusProps` にはそのフィールドがなく、`StatusBar` の呼び出しでも渡していません。したがってコンパクトモードの Rust フッターは、ホストが何を望もうとデフォルトと同じようにバージョンを畳みます。
- **[D] i18n キー。** バックエンドの語は、Rust では `components.hk.statusBar.backend.{ok,warn,error,unknown}`、Vue では `hikari::statusBar.backend.*` を読み、英語のフォールバックは同じです（OK / Degraded / Error / Unknown）。
- **陳腐化。** Vue のシェルはページのデータ鮮度ストア（`useDataFreshness`）を読み、`dataStatus` と停滞したレーンを転送するので、ポーリングのレーンが遅れるとピルが黄色くなることがあります。ミラーにはストアがなく、そのどれもモデル化しません。Rust のフッターが報告するのはリンクであり、ページのデータではありません。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `version` | `String` | `"0.1.0"` | — |
| `panelBuildHash` | <code>String as PropType&lt;string &#124; undefined&gt;</code> | `undefined` | — |
| `backendStatus` | <code>Object as PropType&lt;HkBackendStatus &#124; undefined&gt;</code> | `undefined` | — |
| `standalone` | `Boolean` | `true` | — |
| `compact` | `Boolean` | `false` | — |
| `inlineVersions` | `Boolean` | `false` | — |
| `idle` | `Boolean` | `false` | — |

### Rust

**プロップ** — `ConnectionStatus`

| プロップ | 型 | デフォルト | 説明 |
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

## アクセシビリティ

- ステータスピルは装飾ではなく本物のコントロールです。タグは詳細ポップオーバーを開く `<span role="button" tabindex="0">` で、Enter と Space を自分で処理します（`preventDefault` 付き）。ピル全体がキーボードから到達でき、操作できます。
- `compact` モードではピルがドットに折りたたまれ、状態と両方のバージョンを明示する `aria-label` が付きます。フルモードではラベルが可視テキストなので `aria-label` は追加されず、名前は内容から来ます。この分岐によって、折りたたまれた形が名前のないボタンにならずに済んでいます。その名前は可視のステータス行が使うのと同じ語なので、劣化したリンクは「接続品質の低下」としてアナウンスされ、決して接続済みとしても、決して切断としても読まれません。
- バックエンドのドットは状態を**色だけで**示します。ドットのスパンは `aria-hidden` ではありませんがテキストも持たず、状態の語はその隣の `.s-status-bar-tag-value` にあります。したがってアナウンスは色相に頼らず「Backend, Degraded」と読まれます。`label` は短く保ち、状態の語に仕事をさせてください。
- 中央バンドはロールも内容もない空の `<div>` で、純粋にグリッドのスペーサーであり、アクセシビリティツリーに何も寄与しません。
- `left`、`right`、`actions` スロットはそのまま転送されます。名前、ロール、フォーカス順はすべてホストが中に置くものから決まります。`actions` スロットはステータス行の右端に載り、ラベル付きのリトライが廃止された後にポップオーバーにある唯一の回復アフォーダンスです。
- ポーリングが切断されていてホストがアクションを配線していない場合、ポップオーバーは Enter と Space を処理する `role="button" tabindex="0"` の「Click to retry」行を描画するので、ホストのスロットがなくてもリトライ経路は存在します。
- idle による上書きは見た目だけでなくアナウンスも変えます。idle のシェルは、プローブが再接続中であっても idle だと言い、それがこのプロップの要点であり、スクリーンリーダーのユーザーにも正しく読まれます。

## 関連コンポーネント

- [ActionBar](./action-bar.md) — この層にあるもう 1 つの `theme::` コンテナです。状態のフッターではなく、アクションの行です。
