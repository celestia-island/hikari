---
title: 太陽位置エディター
icon: sunrise
component:
  layer: layer3
  group: window-desktop
  order: 655
  parent: theme-toggle
  vue: HkSolarLocationEditor
---

# SolarLocationEditor

`HkSolarLocationEditor` は日照位置の戦略のモーダルで、[SolarLocationSetting](./solar-location-setting.md) の本体から切り出され、任意のホストが自前のアフォーダンスから開けます。theme-toggle の複合に属します。パネルの自動の選択肢も設定のカードも、最終的にここに行き着きます。

モーダルは戦略をドラフトします。セグメント化された Clock / Globe / MapPin のストリップで、その戦略の原則をストリップの下の 1 行に述べ、手動以外の 2 つの段では続けて検出値の表示を出します。OK がドラフトを適用し、テーマの時計を更新し、閉じて `applied` を発火します。

このページは **Vue 専用**です。`packages/components/src` は `#[component] pub fn SolarLocationEditor` を宣言していないため、このサーフェスの Rust のスナップショットはありません。Rust クレートは同じモーダルを [SolarLocationSetting](./solar-location-setting.md) のミラーにそのカードの状態として畳み込み、表示を導出せず完成したプロップとして受け取ります。したがって以下の例はすべて TSX のフェンスです。

### 使うべきとき

- パネルの自動の選択肢（[ThemePanelContent](./theme-panel-content.md) の `solarEditor`）か、カードの Edit ボタン（[SolarLocationSetting](./solar-location-setting.md)）から開いてください。どちらの入口も合わないときは直接マウントします。
- カードとは違い、エディターは**自動モードのゲートを持ちません**。アフォーダンスのゲート（灰色にするか隠すか）はホストの判断です。このコンポーネントは編集サーフェスそのものだからです。

## インポート

```tsx
import { HkSolarLocationEditor } from "@celestia-island/hikari";
```

```rust
// No Rust counterpart: `packages/components/src` declares no
// `#[component] pub fn SolarLocationEditor`. See the crate's
// `theme::SolarLocationSetting` for the folded equivalent.
```

目に見えるエクスポート名は `HkSolarLocationEditor` で、バレルは `HSolarLocationEditor` とも綴ります。`modelValue` が開いた状態を駆動し、`update:modelValue` がどの経路からの閉じも報告し、`applied` が確定された戦略を運びます。

## 戦略のストリップと原則の行

ストリップはブロックモードのセグメント化された `HkTabs` で、3 つの選択肢があります。timezone（時計のグリフ）、ip（地球儀のグリフ）、manual（地図ピンのグリフ）です。選ぶと変わるのは**ドラフト**だけで、OK まで何も適用されません。ストリップの下の原則の行はドラフトと入れ替わるので、モーダルは常に、現在の戦略がすでにしていることではなく、選んだ戦略がすることについて述べます。

モーダル全体はタイトル「Daylight location」の `sm` 幅のウィンドウで、Cancel / Apply のフッターを持ちます。Cancel は適用せずに閉じてドラフトを捨て、次に開くと再初期化されます。

```hikari tsx
import { HkSolarLocationEditor } from "@celestia-island/hikari";

export default () => (
  <HkSolarLocationEditor modelValue onUpdate:modelValue={() => {}} onApplied={() => {}} />
);
```

## 検出値の表示

**timezone** の段では、表示は端末のゾーン ID と、そのゾーンの正時の標準オフセットが 24 のホイールの区画の 1 つであるときに翻訳された帯の名前とその例の都市を示します。そのホイールの外のゾーン（`Asia/Kolkata` のような 30 分のゾーンや、+13 の `Pacific/Apia` のような正時のゾーン）は、最も近い帯としてラベル付けされるのではなく、正確な UTC オフセット（`UTC+05:30`、`UTC`）にフォールバックします。そのフォールバックは切り詰めではなく、意図された正確さのための選択です。

**ip** の段では、モーダルはタブに入るときにエンジンを探査し、検索が実際に返したフィールドだけを報告します。IP、自律システム、組織、リージョンの連鎖、IP のタイムゾーンです。**最初の**探査が失敗したときは失敗の行を表示し、**再読み込み**が失敗したときは最後に分かっていた値を保ち、そう述べます。それらと矛盾することはありません。探査の進行中は行がコンパクトなスピナーを表示し、保留の文は視覚的に隠されたノードに乗るので、テキストがちらつき入って消えることなく、リージョンが何が起きているかを通知します。

すべての値はコピーのバッジです。クリックでコピーし、ホバーでそう述べます。技術的な ID（ゾーン ID、IP、ASN）は等幅の書体を使い、長い散文の値（都市の一覧、リージョンの連鎖）はピルではなく柔らかく折り返すチップとして描画されます。

```hikari tsx
import { HkSolarLocationEditor } from "@celestia-island/hikari";

export default () => (
  <HkSolarLocationEditor modelValue={false} onUpdate:modelValue={() => {}} />
);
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

- モーダルは名前付きのダイアログ（「Daylight location」）です。中の戦略のストリップは `ariaLabel` に同じタイトルを運ぶので、radiogroup が名前付きのポップオーバーの中で名前のないグループになることはありません。
- ストリップは `aria-checked` とロービング tabindex を持つ `radio` ボタンの `radiogroup` なので、3 つの戦略は矢印キーで到達できる 1 つの Tab 停止点です。ライブラリの他のすべてのセグメント化されたストリップと同じ契約です。
- 探査の進行中の行は `aria-live="polite"` 付きの `role="status"` です。スピナーは装飾で、それを説明する文は存在しないのではなく視覚的に隠されているので、スクリーンリーダーのユーザーは探査が走っていることを告げられ、次にその結果を告げられます。
- 失敗の行は本物の「Retry」ボタンの隣の目に見えるテキストなので、状態のリージョンを読まずとも復帰の経路に到達できます。
- コピーのバッジは自身のホバーのコピーでコピーの意図を通知し、本物のボタンです。等幅と折り返しのバリアントは書体を変えるだけで、意味論は変えません。
- 半球のグループはラベル付きのセグメント化されたストリップ（「Hemisphere」）で、解決済みの座標の行はプレーンな散文です。表示であってコントロールではなく、ロールを持ちません。
- 地球儀ピッカーはインタラクティブな 3D のサーフェスです。手動のペインの中のポインタの道具で、それが書き込むゾーンは国際化されたゾーンの一覧が書き込むのと同じ値なので、キーボード専用の経路が必要なホストは地球儀に頼らず独自の一覧を提供すべきです。

## 関連コンポーネント

- [SolarLocationSetting](./solar-location-setting.md) — Edit ボタンがこのモーダルを開く設定のカードで、テーマパネルを描画しないホストにとって唯一の入口です。
