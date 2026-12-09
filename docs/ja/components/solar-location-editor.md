---
title: 太陽位置エディター
icon: sunrise
component:
  layer: layer3
  group: window-desktop
  order: 655
  parent: theme-toggle
  vue: HkSolarLocationEditor
  rust: SolarLocationEditor
---

# SolarLocationEditor

`HkSolarLocationEditor` は日照位置の戦略のモーダルで、[SolarLocationSetting](./solar-location-setting.md) の本体から切り出され、任意のホストが自前のアフォーダンスから開けます。theme-toggle の複合に属します。パネルの自動の選択肢も設定のカードも、最終的にここに行き着きます。

モーダルは戦略をドラフトします。セグメント化された Clock / Globe / MapPin のストリップで、その戦略の原則をストリップの下の 1 行に述べ、手動以外の 2 つの段では続けて検出値の表示を出します。OK がドラフトを適用し、テーマの時計を更新し、閉じて `applied` を発火します。

両方の半分が出荷されます。Rust クレートの `SolarLocationEditor` は [SolarLocationSetting](./solar-location-setting.md) のミラーの隣に並ぶ独立した入口で、両者は**1 つ**のエディター本体を包みます。カードはそれを自分のモーダルに畳み込み、入口は同じ `sm` 幅のモーダルを自らマウントします。Rust の半分はここにあるどのミラーとも同じく制御されます。ドラフト（戦略、ゾーン、半球）、検出値の表示、解決済みの座標はプロップとして届き、Vue の 2 つの emit の瞬間は `on_close`（`update:modelValue(false)`）と `on_apply`（`applied`、ドラフトされた戦略を運びます）として出ていきます。表示は導出されるのではなくホストが与えるもので、IP の探査と zone→band の対応付けはこのクレートが持ち込まないエンジンの関心事です。

### 使うべきとき

- パネルの自動の選択肢（[ThemePanelContent](./theme-panel-content.md) の `solarEditor`）か、カードの Edit ボタン（[SolarLocationSetting](./solar-location-setting.md)）から開いてください。どちらの入口も合わないときは直接マウントします。
- カードとは違い、エディターは**自動モードのゲートを持ちません**。アフォーダンスのゲート（灰色にするか隠すか）はホストの判断です。このコンポーネントは編集サーフェスそのものだからです。

## インポート

```tsx
import { HkSolarLocationEditor } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;                        // SolarLocationEditor
use hikari_components::prelude::*;               // SolarLocationEditorProps, rsx!, VNode
use hikari_components::layout::SolarLocationEditor;
```

目に見えるエクスポート名は `HkSolarLocationEditor` で、バレルは `HSolarLocationEditor` とも綴ります。`modelValue` が開いた状態を駆動し、`update:modelValue` がどの経路からの閉じも報告し、`applied` が確定された戦略を運びます。

## 戦略のストリップと原則の行

ストリップはブロックモードのセグメント化された `HkTabs` で、3 つの選択肢があります。timezone（時計のグリフ）、ip（地球儀のグリフ）、manual（地図ピンのグリフ）です。選ぶと変わるのは**ドラフト**だけで、OK まで何も適用されません。ストリップの下の原則の行はドラフトと入れ替わるので、モーダルは常に、現在の戦略がすでにしていることではなく、選んだ戦略がすることについて述べます。

モーダル全体はタイトル「太陽時計の位置」の `sm` 幅のウィンドウで、Cancel / Apply のフッターを持ちます。Cancel は適用せずに閉じてドラフトを捨て、次に開くと再初期化されます。

```hikari tsx
import { HkSolarLocationEditor } from "@celestia-island/hikari";

export default () => (
  <HkSolarLocationEditor modelValue onUpdate:modelValue={() => {}} onApplied={() => {}} />
);
```

## 検出値の表示

**timezone** の段では、表示は端末のゾーン ID と、そのゾーンの正時の標準オフセットが 24 のホイールの区画の 1 つであるときに翻訳された帯の名前とその例の都市を示します。そのホイールの外のゾーン（`Asia/Kolkata` のような 30 分のゾーンや、+13 の `Pacific/Apia` のような正時のゾーン）は、最も近い帯としてラベル付けされるのではなく、正確な UTC オフセット（`UTC+05:30`、`UTC`）にフォールバックします。そのフォールバックは切り詰めではなく、意図された正確さのための選択です。

**ip** の段では、モーダルはタブに入るときにエンジンを探査し、検索が実際に返したフィールドだけを報告します。IP、source、自律システム、組織、リージョンの連鎖、IP のタイムゾーンです。source の行は**どの登録済みの検索ソースが答えたか**を示します。それはスキャンが打つレジストリ項目の id であって、レスポンス本文のベンダー文字列ではありません。スキャンが答えた項目の id を打つので、スキャンが生んだどの読み取りにもこの行が付きます。行が出ないのは、検索ソースをまったく**登録していない**ホストだけで、その場合の探査は未設定の状態へ直行し、読み取りを作りません。**最初の**探査が失敗したときは失敗の行を表示し、**再読み込み**が失敗したときは最後に分かっていた値を保ち、そう述べます。それらと矛盾することはありません。探査の進行中は行がコンパクトなスピナーを表示し、保留の文は視覚的に隠されたノードに乗るので、テキストがちらつき入って消えることなく、リージョンが何が起きているかを通知します。

すべての値はコピーのバッジです。クリックでコピーし、ホバーでそう述べます。技術的な ID（ゾーン ID、IP、ASN）は等幅の書体を使い、長い散文の値（都市の一覧、リージョンの連鎖）はピルではなく柔らかく折り返すチップとして描画されます。

```hikari tsx
import { HkSolarLocationEditor } from "@celestia-island/hikari";

export default () => (
  <HkSolarLocationEditor modelValue={false} onUpdate:modelValue={() => {}} />
);
```

## Rust の入口

Rust のミラーは同じ表面をプロップからマウントします。`open` が Vue の `modelValue`、`draft_strategy` / `draft_time_zone` / `draft_hemisphere` が種になる ref、`detected` / `resolved_geo` が表示を運びます。Cancel とモーダルの ✕ は `on_close` を発火し、Apply はまず `on_close` を、次にドラフトされた戦略を持つ `on_apply` を発火します。これは Vue 自身の順序（`update:modelValue(false)` の次に `applied`）と同じです。

```hikari rust
use hikari_components::layout::{
    SolarDetectedBadge, SolarDetectedReadout, SolarDetectedRow, SolarDetectedStatus,
    SolarHemisphere, SolarLocationStrategy, SolarProbeStatus, SOLAR_DEFAULT_GEO,
};

let on_strategy = EventHandler::new(|_strategy: SolarLocationStrategy| {});
let on_zone = EventHandler::new(|_zone: String| {});
let on_hemisphere = EventHandler::new(|_hemisphere: SolarHemisphere| {});
let on_applied = EventHandler::new(|_strategy: SolarLocationStrategy| {});
let on_close = EventHandler::new(|()| {});

let detected = SolarDetectedReadout {
    rows: vec![
        SolarDetectedRow {
            label: "Detected zone".to_string(),
            badges: vec![SolarDetectedBadge {
                text: "Asia/Shanghai".to_string(),
                mono: true,
                wrap: false,
            }],
        },
        SolarDetectedRow {
            label: "IP geo".to_string(),
            badges: vec![SolarDetectedBadge {
                text: "31.23, 121.47".to_string(),
                mono: true,
                wrap: false,
            }],
        },
    ],
    status: Some(SolarDetectedStatus {
        status: SolarProbeStatus::Probing,
        message: "IP lookup in flight".to_string(),
        retry_label: None,
    }),
};

rsx! {
    SolarLocationEditor {
        open: true,
        draft_strategy: SolarLocationStrategy::Timezone,
        draft_time_zone: "Asia/Shanghai".to_string(),
        draft_hemisphere: SolarHemisphere::North,
        detected: Some(detected),
        resolved_geo: Some(SOLAR_DEFAULT_GEO),
        on_retry_probe: None,
        on_strategy_change: Some(on_strategy),
        on_time_zone_change: Some(on_zone),
        on_hemisphere_change: Some(on_hemisphere),
        on_apply: Some(on_applied),
        on_close: Some(on_close),
    }
}
```

## 手動のペイン：地球儀と半球

手動の段は表示を IANA の地球儀ピッカーに置き換えます。回転する枠線のない世界のプレートの球の上の 24 の等しい時間区画のくさび形で、常時オンの上部中央の表示を伴い、さらに明示的な半球のセグメント化グループを伴います。地球儀は遅延して読み込まれます。Three.js の地球儀とそのボードは、ホストが実際に手動のペインを開いたときに初めてバンドルのグラフに入ります。

**半球はゾーンから決して推測されません。** ゾーンを選ぶとゾーンだけが動き、半球はユーザーの明示的な選択のままで、北の値がデフォルトです。その組の下には、エンジンが太陽時計に与えるのと同じリゾルバーで計算された解決済みの座標の行が座るので、ユーザーがここで読む緯度と経度はテーマを駆動する数値そのものです。

適用するとエンジンを固定の順序で呼びます。手動の位置は手動の段のためにだけ保存され、次に戦略が設定され、次に `refreshThemeClock()` が再解決し、次にモーダルが閉じて `applied` が発火します。設定関数はエンジンのメモを落としますが、自力で再解決はしません。明示的な更新がホストの仕事ではなくコンポーネントの一部であるのはそのためです。

```hikari tsx
import { HkSolarLocationEditor } from "@celestia-island/hikari";

export default () => (
  <HkSolarLocationEditor modelValue onUpdate:modelValue={() => {}} onApplied={() => {}} />
);
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `false` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:modelValue` | `boolean` |
| `applied` | `SolarLocationStrategy` |

### Rust

**プロップ** — `SolarLocationEditor`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Editor visibility (Vue: `modelValue`; the setting passes `true` because its own modal already gates it). |
| `draft_strategy` | `SolarLocationStrategy` | `SolarLocationStrategy::Timezone` | The drafted strategy (Vue: `draftStrategy`). |
| `draft_time_zone` | `String` | `""` | The drafted IANA zone id (Vue: `draftTimeZone`). |
| `draft_hemisphere` | `SolarHemisphere` | `SolarHemisphere::North` | The drafted hemisphere (Vue: `draftHemisphere`) — NEVER re-derived from the zone; picking it is the point of the manual knob. |
| `detected` | `Option<SolarDetectedReadout>` | `None` | The detected-value readout (Vue derives it; see `SolarLocationSettingProps::detected`). |
| `resolved_geo` | `Option<SolarGeo>` | `None` | The manual pane's resolved readout. |
| `on_retry_probe` | `Option<EventHandler<()>>` | `None` | The readout's retry affordance was pressed. |
| `on_strategy_change` | `Option<EventHandler<SolarLocationStrategy>>` | `None` | A strategy option was picked in the editor. |
| `on_time_zone_change` | `Option<EventHandler<String>>` | `None` | A globe band was picked (the zone only, never the hemisphere). |
| `on_hemisphere_change` | `Option<EventHandler<SolarHemisphere>>` | `None` | A hemisphere option was picked. |
| `on_apply` | `Option<EventHandler<SolarLocationStrategy>>` | `None` | OK was pressed; carries the drafted strategy (Vue's `applied`). |
| `on_close` | `Option<EventHandler<()>>` | `None` | The modal asked to close (Vue emits `update:modelValue(false)` on ✕ / Cancel / after an apply; the standalone entry calls this). |

<!-- api:end -->

## アクセシビリティ

- モーダルは名前付きのダイアログ（「太陽時計の位置」）です。中の戦略のストリップは `ariaLabel` に同じタイトルを運ぶので、radiogroup が名前付きのポップオーバーの中で名前のないグループになることはありません。
- ストリップは `aria-checked` とロービング tabindex を持つ `radio` ボタンの `radiogroup` なので、3 つの戦略は矢印キーで到達できる 1 つの Tab 停止点です。ライブラリの他のすべてのセグメント化されたストリップと同じ契約です。
- 探査の進行中の行は `aria-live="polite"` 付きの `role="status"` です。スピナーは装飾で、それを説明する文は存在しないのではなく視覚的に隠されているので、スクリーンリーダーのユーザーは探査が走っていることを告げられ、次にその結果を告げられます。
- 失敗の行は本物の「Retry」ボタンの隣の目に見えるテキストなので、状態のリージョンを読まずとも復帰の経路に到達できます。
- コピーのバッジは自身のホバーのコピーでコピーの意図を通知し、本物のボタンです。等幅と折り返しのバリアントは書体を変えるだけで、意味論は変えません。
- 半球のグループはラベル付きのセグメント化されたストリップ（「Hemisphere」）で、解決済みの座標の行はプレーンな散文です。表示であってコントロールではなく、ロールを持ちません。
- 地球儀ピッカーはインタラクティブな 3D のサーフェスです。手動のペインの中のポインタの道具で、それが書き込むゾーンは国際化されたゾーンの一覧が書き込むのと同じ値なので、キーボード専用の経路が必要なホストは地球儀に頼らず独自の一覧を提供すべきです。

## 関連コンポーネント

- [SolarLocationSetting](./solar-location-setting.md) — Edit ボタンがこのモーダルを開く設定のカードで、テーマパネルを描画しないホストにとって唯一の入口です。
