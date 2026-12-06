---
title: 太陽位置設定
icon: sun
component:
  layer: layer3
  group: window-desktop
  order: 654
  parent: theme-toggle
  vue: HkSolarLocationSetting
  rust: SolarLocationSetting
---

# SolarLocationSetting

`HkSolarLocationSetting` は日照位置のカードです。太陽時計が現在従っている戦略を本文で示す標準のカード 1 枚で、ライブの要約と、[SolarLocationEditor](./solar-location-editor.md) を開くアイコンだけの Edit ボタンを持ちます。hikari の太陽駆動のテーミングは、ユーザーが見て変更できる戦略を通じて地理的な位置を解決するため、theme-toggle の複合に属します。

戦略のラダーには 3 つの段があり、カードはどれが有効かを示します。**timezone**（デフォルトで完全にオフライン。経度は端末の IANA ゾーンから導出され、リクエストも権限のプロンプトもありません）、**ip**（古典的なウェブのカスケード。すでに許可されたブラウザのジオロケーション → IP の検索 → タイムゾーンの推定）、そして**manual**（明示的に選んだ IANA ゾーンと半球）です。

### 使うべきとき

- ホストが太陽時計を見え、編集できるようにしたいときは設定ページの末尾に置いてください。カードとエディターのモーダルでインタラクション全体をカバーできます。
- その項目をモードのストリップに乗せたい場合（テーマパネルが使う形）、[ThemePanelContent](./theme-panel-content.md) に `solarEditor` を渡し、このカードを省きます。
- これは汎用のビジネス部品であり、フォームのコントロールではありません。Vue ではテーマの状態を自分で読むので、モードの切り替えの下に落としても配線は不要です。

## インポート

```tsx
import { HkSolarLocationSetting } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SolarLocationSetting, SolarLocationStrategy, SolarManualLocation, SolarHemisphere
use hikari_components::prelude::*; // SolarLocationSettingProps, rsx!, VNode, EventHandler
```

Rust のコンポーネントはその値の型とともにクレートのルートにあります。theme-toggle の複合で `theme::` のインポートを必要としない唯一のページです。`SolarLocationSetting` は `theme` ではなく `layout` にあるからです。`SolarLocationSettingProps` もプレリュードにあるので、上の 2 行は通常のもので足ります。

ホストが直接名付ける 4 つの列挙型は `SolarLocationStrategy`（`Timezone` / `Ip` / `Manual`）、`SolarHemisphere`（`North` / `South`）、`SolarManualLocation`、`SolarGeo` です。各戦略には `token()` もあり、Vue が保存する共用の文字列（`"timezone"`、`"ip"`、`"manual"`）を返します。これはカードが書き込む `data-strategy` 属性でもあります。

## 要約の行と戦略のアイコン

本文は 1 行です。グリフ、要約のテキスト、Edit のアクションです。グリフは戦略に従い（timezone は時計、IP は地球儀、manual は地図のピン）、要約のテキストが同じことを語っているので `aria-hidden` です。

要約は一貫して読めるように固定の形を持ちます。`Auto · By time zone`、`Auto · IP location`、または `Manual · {zone} · {hemisphere}` です。行に具体的なゾーンを固定するのは manual の段だけで、timezone の段の端末ゾーンは代わりにエディターの検出値の表示に住むので、カードはそれを繰り返しません。

`title` はカードのヘッダーを上書きし、**空文字列**はヘッダーを丸ごと隠します。カードの上に独自のセクションのラベルを置くホストのためのものです。

```hikari tsx
import { HkSolarLocationSetting } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const card: CSSProperties = { width: "360px" };

export default () => (
  <div style={card}>
    <HkSolarLocationSetting onApplied={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        SolarLocationSetting {
            strategy: SolarLocationStrategy::Timezone,
            system_time_zone: "Asia/Shanghai".to_string(),
        }
    }
}
```

## Edit のアフォーダンスと自動モードのゲート

Edit は鉛筆のグリフを持つサイズ 28 の標準のゴーストアイコンボタンで、テキストのピルではありません。自動モードでゲートされます。太陽時計がテーマを駆動するのはモードが `system` のときだけなので、手動のライトやダークのモードではボタンは無効になり灰色になります。

そのゲートは意図的に 2 度説明されます。ラッパーがネイティブの `title` を所有するのは、無効なボタンはポインタのイベントを受け取らずツールチップを決して表示しないからです。同じ文（「Switch to Auto mode to change the daylight location」）が、ボタンが `aria-describedby` で参照する視覚的に隠されたスパンにも乗ります。ネイティブに無効なコントロールはフォーカスできず、そうでなければキーボードユーザーは理由を決して知れないからです。

`[D]` Vue は `useTheme().currentMode` からゲートを自分で導出するので、カードに配線は不要です。Rust のミラーにはテーマエンジンがなく、`editor_disabled` をプロップとして取ります。それに `current_mode != System` を流し込むホストは、Vue の挙動を正確に再現します。

`[D]` 理由のスパンの ID は Rust 側では静的（`hk-solar-edit-reason`）ですが、Vue はカードが 2 つあるページで衝突しないようインスタンスごとのカウンターの ID を割り当てます。複数のカードをマウントする Rust のホストは、独自の ID のスコープを自分で定めなければなりません。

```hikari tsx
import { HkSolarLocationSetting } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const card: CSSProperties = { width: "360px" };

export default () => (
  <div style={card}>
    <HkSolarLocationSetting title="Daylight location" onApplied={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        SolarLocationSetting {
            strategy: SolarLocationStrategy::Manual,
            manual_location: Some(SolarManualLocation {
                time_zone: "Europe/Berlin".to_string(),
                hemisphere: SolarHemisphere::North,
            }),
            editor_disabled: true,
        }
    }
}
```

## 開くエディターとエンジンの境界

Edit を押すと [SolarLocationEditor](./solar-location-editor.md) が小さなモーダルとして開きます。開くたびにエンジンからドラフトを再初期化するので、両方をマウントしたままにするホストも訪問のたびに新しいドラフトを得ます。適用するとエディターはエンジンの設定関数を呼び、テーマの時計を更新し、閉じて `applied` を発火し、このカードがそれを再 emit します。単体のエディターは自動モードのゲートを持ちません。*アフォーダンス*をゲートするのはホストの判断で、このカードがゲートするホストです。

`[D]` エンジンはまったくミラーされません。Rust のカードは戦略、保存された手動の位置、システムのゾーン ID をプロップとして取り、エディターの検出値の表示は完成したものとして `detected` プロップで届きます。IP の探査とそのリトライはホストが所有します。名前を挙げる価値のある帰結が 1 つあります。クレートは `detected` が `Some` のとき、**どんな**ドラフトの戦略でも表示のブロックを描画します。手動の場合も含み、そこでは Vue が常にそれを隠します。Vue をミラーするホストは手動のドラフトには `None` を渡すべきです。

`[D]` 適用時には Vue は `refreshThemeClock()` も呼びます。Rust 側には呼ぶべきそのようなものはありません。ホストはドラフトの戦略を `on_apply` を通じて適用し、独自の時計を更新します。

```hikari tsx
import { HkSolarLocationSetting } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const card: CSSProperties = { width: "360px" };

export default () => (
  <div style={card}>
    <HkSolarLocationSetting title="" onApplied={(_strategy) => {}} />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `title` | `String` | `undefined` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `applied` | `SolarLocationStrategy` |

### Rust

**プロップ** — `SolarLocationSetting`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `strategy` | `SolarLocationStrategy` | `SolarLocationStrategy::Timezone` | The live strategy (Vue: `solarLocationStrategy`). |
| `manual_location` | `Option<SolarManualLocation>` | `None` | The stored manual fix (Vue: `solarManualLocation`). |
| `system_time_zone` | `String` | `"UTC".to_string()` | The device's IANA zone id (Vue: `systemTimeZoneId()` — `Intl` is the host's job here; the default matches Vue's fallback). |
| `card_title` | `Option<String>` | `None` | The settings card's header title (Vue: the `title` prop). |
| `detected` | `Option<SolarDetectedReadout>` | `None` | The editor's detected-value readout (Vue renders it for the timezone / ip drafts from its engine). |
| `on_retry_probe` | `Option<EventHandler<()>>` | `None` | The readout's retry affordance was pressed (Vue: `probeSolarIpInsight(true)` — the host owns the probe). |
| `open` | `bool` | `false` | Editor visibility (Vue: the `open` ref — the host seeds the draft on every open, like `seedDraft()`). |
| `draft_strategy` | `SolarLocationStrategy` | `SolarLocationStrategy::Timezone` | The drafted strategy (Vue: `draftStrategy`). |
| `draft_time_zone` | `String` | `""` | The drafted IANA zone id (Vue: `draftTimeZone`). |
| `draft_hemisphere` | `SolarHemisphere` | `SolarHemisphere::North` | The drafted hemisphere (Vue: `draftHemisphere`) — NEVER re-derived from the zone; picking it is the point of the manual knob. |
| `resolved_geo` | `Option<SolarGeo>` | `None` | The manual pane's resolved readout. |
| `editor_disabled` | `bool` | `false` | Locks the Edit control (native `disabled`) and switches the wrapper's tooltip to the `editAutoOnly` string. |
| `on_open` | `Option<EventHandler<()>>` | `None` | The Edit button was pressed; the host seeds the draft and opens. |
| `on_close` | `Option<EventHandler<()>>` | `None` | The modal asked to close (✕ / overlay / Cancel). |
| `on_strategy_change` | `Option<EventHandler<SolarLocationStrategy>>` | `None` | A strategy option was picked in the editor. |
| `on_time_zone_change` | `Option<EventHandler<String>>` | `None` | A globe band was picked (Vue: `onSelectTimeZone` — the zone only, never the hemisphere). |
| `on_hemisphere_change` | `Option<EventHandler<SolarHemisphere>>` | `None` | A hemisphere option was picked. |
| `on_apply` | `Option<EventHandler<SolarLocationStrategy>>` | `None` | OK was pressed; carries the drafted strategy. |

<!-- api:end -->

## アクセシビリティ

- Edit のコントロールはアクセシブル名「Edit」を持つ本物の `<button>` で、その無効状態はネイティブ（`disabled`）なので Tab 順からも外れます。だからこそ説明がどこか別の場所に存在しなければならないのです。
- その説明は 2 つのチャネルで利用できます。ポインタのユーザーにはラッパーのスパンの `title`、キーボードと支援技術のユーザーには `aria-describedby` で参照される視覚的に隠されたテキストノードです。重要なのは 2 つ目のチャネルで、カードのスタイルを変えるホストは参照されるノードを DOM に保たなければなりません。
- 要約のグリフは `aria-hidden` なので、行は戦略の語を一度だけ通知し、名前のない画像として追加で通知することもありません。
- カードのヘッダーは表示されるときは本物のカードのタイトル（カードのヘッダーの中の `h3`）です。`title=""` では見出しがまったくなくなり、周囲のセクション自身のラベルが唯一の見出しになります。それがそのプロップの意図された使い方です。
- それが開くモーダルは Cancel / Apply のフッターを持つ名前付きのダイアログです。そのアクセシビリティの事実（セグメント化された戦略のストリップ、コピー可能な検出のバッジ、探査の状態のリージョン）は [SolarLocationEditor](./solar-location-editor.md) に属します。そのページは Vue 専用の側を記述しており、このカードの Rust のミラーは、フォーカスの挙動がフレームのものでトラップのない、ミラーされたモーダルを埋め込みます。

## 関連コンポーネント

- [SolarLocationEditor](./solar-location-editor.md) — このカードが開く戦略のモーダルで、ホストが自前の入口を所有するときに直接マウントするサーフェスです。
