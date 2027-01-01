---
title: ステータスバー
icon: activity
component:
  layer: layer3
  group: page-scaffold
  order: 703
  parent: admin-shell
  vue: HkStatusBar
  rust: StatusBar
---

# StatusBar

`HkStatusBar` はフッターバンドのステータスピルです。信号機のようなドット、配信されているパネルのバージョン、そして（任意で）エンジンのバージョンを表示し、要求に応じて詳細カードを開いてリンクの状態とレイテンシを並べ、そのミリ秒のすぐ下の行にプロトコル層・ネットワークリージョン・AS 番号を記します。さらに再試行の進捗とホストが加える追加行も並べます。コンソールのオペレーターに、見ているものが背後のものとまだ通信できているかを伝えるバーです。

- [AdminShell](./admin-shell.md) / [FaceShell](./face-shell.md) の `footer` スロット（フレームの下部に確保された固定バンド）として使うか、ホストがすでに持つバンドの中の素のピル（`standalone={false}`）として使います。
- `compact` はスマートフォンや狭いフッター向けにドットだけへ折りたたみます。状態はアクセシブル名が担い、詳細行はカードへ移ります。
- バージョン行を一切持たずに*リンク*を述べるピルは `StatusPill`、キーと値の組を 1 行並べるものは `StatusRow` です。

## インポート

```tsx
import { HkStatusBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StatusBar, StatusBarProps, StatusBarConnection, StatusBarExtraDetail
use hikari_components::prelude::*; // rsx!, VNode, VElement, event_handler
```

`HkStatusBar` は自分自身として、また `HStatusBar` として Vue のバレルにあります。バーはページのデータ鮮度の判定とステータスメッセージストアを直接読むので、ほとんどのホストはバージョンと接続状態以外に何も渡しません。Rust 側では `StatusBar` がプロップをプレリュードした**クレートルート**のコンポーネントです。`StatusBarConnection`（6 つの状態）と追加詳細の型もクレートルートにあります。

## ピル、バージョン、接続状態

`version` はパネル自身のバージョン行で、デフォルトは `0.1.0` です。`engine_version` は 2 つ目のラベル付きセルを加え、なければ非表示になります。`panel_build_hash` と `engine_build_hash` は、ファミリーの集合ベースのルールでそれぞれの行に統合されます。バージョン行の空白区切りのトークンとその後にスタンプをすべてキー化し、重複は捨てるので、どの入力の組でも 1 つの同一性が 2 回表示されることはなく、*異なる*コミットは常に見えたままになります（このずれこそ、見る価値のある古い埋め込みの signal です）。

`connection_status` は `connected`、`degraded`、`reconnecting`、`connecting`、`disconnected`（デフォルト）、`idle` のいずれかで、ドットが塗る色を決めます。健康なリンクは緑、劣化したリンクは**黄**、再接続中または接続中は琥珀、切断は赤、`idle` は中立のグレーです。`idle` はシェルは生きているがセッションがないときの休止灯で、ログインページが灯す色です。

`degraded` は「リンクはまだ動くが、調子が悪い」を表す第一級の状態です。フォールバックのレーンが競争に勝ったか、往復が遅いかです。赤は「どのレーンもまったく動かない」ために取っておかれます。以前は、遅いながら動いているリンクも赤く塗られ、オペレーターが直せない故障のように読めていました。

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

最初のカードは健全な形で、2 つのバージョンセルと緑のドットです。2 つ目は再接続の途中で、カードは試行予算とローリングカウントダウン付きの再試行行を表示します。ミラーは同じフィールドを snake_case で綴り、統合済みの値を直接受け取ります。`connectionInfo` がそこではフラット化されているからです。

## 劣化のライト

劣化したリンクは隠さずに明示します。ピルは**黄色**に変わり、ステータス語は「接続品質の低下」と表示され、詳細カードはその語の下に説明行を加えません（イタリックのヒント行は 2026-12-29 に廃止：見出し語だけで判断は伝わります）。このライトは押しても意図的に**再試行しません**（再試行すべきものは何もありません。レーンは応答済みです）。再試行のラダーも「クリックして再試行」の行も生えず、復帰の点滅は依然として緑のライトだけのものです。劣化から健全へ戻るのは本物の復帰なので点滅し、コンポーネントの生涯で最初の接続は今も静かなままです。

判定はプローブのもので、両方のランタイムがそれを同じように畳みます。Vue は、プローブの状態が `degraded` のとき、接続済みのプローブが `degraded: true`（フォールバックのレーンが競争に勝った）を立てたとき、または導出された品質が `poor` のときに劣化を描きます。`useConnectionInfo` は `HkConnectionInfo.state` に対して同じ畳み込みを行います。ミラーは同じ 3 つの状態（`StatusBarConnection::Degraded`、`ConnectionStateInput::Degraded`、`ConnectionInfoState::Degraded`）と同じ 2 つのプローブ判定をプロップとして持ちます（`degraded: bool`、`quality: Option<String>`）。ミリ秒の往復だけを知るホストは、それを分類する必要はありません。共有のレイテンシラダーが分類します。`<= 120ms` は優秀、`<= 350ms` は良好、`<= 900ms` はまずまず、それより遅ければ不良です。そしてこれは、レイテンシチップのインクが乗るのと同じラダーです。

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

上のカードは黄色の形です。1 つのピル、1 回の 640ms の往復、どこにも再試行はありません。

## 詳細カード：状態、レイテンシー注記、再試行

カードはホストが求めたときにだけ開きます。`popup_open` はミラーでは制御され、Vue では内部で所有され、ピルの押下はどちらでも同じ「開くよう求め、モードが許せば再試行する」意味です。内側の見出しは常に確定した状態で、決して「取得中」のプレースホルダーではなく、バージョン行は先頭に表示され、プローブに依存する要素（再試行、レイテンシ下の転送行、追加詳細）は事実が揃ってから加わります。

`transport_tier` は独立した行ではなく、レイテンシのピルの下にある要約行のプロトコルラベルになりました。センチネル値 `none`（および `unknown`）は転送行全体を抑止し、デスクトップシェルが「接続済み」をローカルのフェイスが起動しているだけで記述すべき転送がない意味として渡すときに使います。`region`、`asn`、`is_localhost` は事実をその 2 行目に `region · AS<n> · Local` として保ちます。リージョンは呼び出し側による ASN 由来の分析のままで、今回の変更は表示位置だけを動かし、判定もデータ源も変えません。`attempt_number` / `max_retries` / `countdown` が再試行行を埋めます。`extra_details` はバージョン行の後にホストの行（ゲートウェイのエンドポイント、レジストリなど）を追加します。

メタデータ列は `min(200px, 45vw)` に制限して右寄せにします。プロトコルラベルは幅を保ち、ネットワークのセルが省略記号で切り詰められ、全文は `title` から読めます。接続中はラベルが `Probing...` となり警告色を帯びます。`none`/`unknown` のセンチネルでは転送行全体を従来どおり抑止し、レイテンシのピルだけが残ります（存在する場合）。

レイテンシチップのインクも、劣化の判定が使うのと同じラダーに乗ります。`<= 120ms` と `<= 350ms` は健全として読まれ、`<= 900ms` は警告の色味をまとい、それより遅い往復だけが赤くなります。遅い上り回線上の 100ms のパネルは故障ではありません。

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

上のカードは「事実が届きつつある」ときの形です。レイテンシとその下のプロトコル要約、カウントダウン付きの再試行予算、そしてホストが供給する 1 行。接続の行は常に見出しで、それ以外は事実が存在するにつれて現れます。

## スタンドアロンのバンド、圧縮、差分

`standalone`（デフォルト `true`）はピルをシェル自身の `footer.s-status-bar` バンドで包み、ツールバーの z-index でビューポート下部に固定します。これがシェルの `footer` スロットが求める形です。`standalone={false}` はピルだけを返すので、自前のフッターを持つホストは自分のバーに収められます。

`compact` はピルをドットへ折りたたみます。インラインのステータステキストはなくなり（これは定まった方針で、状態は代わりにアクセシブル名が担います）、バージョン行はカードへ移ります。`inline_versions` はコンパクトなままでもバージョン行を再表示するもので、中央の切り替えコントロールと同じバンドを共有する広いフッター向けです。シートは 1024px 未満では再び折りたたみます。そこでは切り替えコントロールの幅が優先するからです。

**[D]** ミラーの差分は、そのヘッダーが述べるとおりです。`connectionInfo` はホストが統合するプロップへフラット化されます。**ホバーで開閉するタイマーもタッチエンジンもありません**。ミラーはタップの意味論を `click` に残し、ホストが自分のポインターイベントから `popup_open` を駆動します。復帰の点滅は 1200ms の内部タイマーではなく、`status_bar_recover_flash` が計算する制御された `recovered` フラグです。再試行のカウントダウンはミラー側の数字コンポーネントを使いますが、バージョンセルにはマーキーのミラーがないため、長いブランチの識別子はスクロールせずに切れます。リージョン名は i18n キーを経てから生のコードで解決されます。Vue の lucide のグリフは、`MdiIcon` の名前が描く、詰めた lucide のメンバーに対応付けられます。また Vue はステータスメッセージストアを自分で読みますが、ミラーは `actions` を要素スロットとして受け取ります。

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

Vue のカードはコンパクトでありながらインラインの形で、データが古いという判定を伴います。黄色いライトと再実行アクションは Vue の鮮度チャネルに属し、ミラーはそれを持ちません（レーンのプロップがないからです）。Rust のカードはバンドなしの同じピルで、2 行をインラインに保ったまま表示します。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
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

**プロップ** — `StatusBar`

| プロップ | 型 | デフォルト | 説明 |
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

## アクセシビリティ

- ピルは `role="button"` の要素で、`tabindex="0"` とリンク状態を説明する `aria-label` を持ちます。コンパクトモードではそのラベルが状態テキストの置き場所でもあるので、ドットだけが意味を運ぶことはありません。その名前は劣化の語も発します（「接続品質の低下 · 0.12.3」）。黄色いドットだけでは、スクリーンリーダーのユーザーには色だけが残り、判定は伝わりません。
- バージョンセルは完全なテキストを持つ `title` 属性を伴うので、切り詰められたブランチの識別子もホバー時に、また title を読むスクリーンリーダーからも読めます。そうでなければマーキーがスクロールさせていた場合でもです。
- 再試行行の中のカウントダウンは共有のローリング数字で、画面識別のカウントダウンと同じく装飾的です。再試行の予算はその隣に言葉で示されています。
- 詳細カードはピルにアンカーされたポップアップサーフェスで、モーダルではありません。フォーカスをトラップせず、ページをブロックしません。タップで開くホストは外側タップでの閉じ方も機能させてください。ミラーは自前のホバー閉じタイマーを持たないからです。
- バンドはツールバーの z-index で下部に `position: fixed` されます。最後のコンテンツ行をその下から出しておくのは、シェルを通じて（`footer` スロットを埋めるか `footer_height` で）高さを確保することです。
- ページのデータ判定は、ホストが供給した場合でも何よりも優先されません。リンクが切断されていれば赤、接続中なら琥珀であり、古い判定は健全なライトのときにしか現れないので、古いデータを報告するためにリンクについてライトが嘘をつくことはありません。劣化したリンクが劣化の判定を保つのは同じ理由です。ページのデータレーンは、動いているが遅いリンクを緑に戻すことはできません。

## 関連コンポーネント

- [AdminShell](./admin-shell.md) — `footer` スロットにこのバンドを収めるフレームで、スクロール本体の下にバンドの高さを確保するコンポーネントです。
