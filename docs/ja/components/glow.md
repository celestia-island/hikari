---
title: Glow グロー
icon: sun-dim
component:
  layer: layer2
  group: motion
  order: 200
  rust: Glow
---

# Glow

`Glow` は Rust クレートのスポットライトラッパーです。`div.hk-glow-wrapper` が子要素の背後と周囲に放射状のスポットライトを描き、自身の内側でポインターを追従させ、ホバー・押下・フォーカスで強度を上げます。ブラウザーでは対象ごとのインタラクション状態機械がこれを動かし、ブラウザー外ではラッパーだけを描画してそれ以外は何もしません。

このページは**旧式の移行用サーフェス**を扱います。`Glow` はコンポーネントページができる前に Rust クレートへ定着したコンポーネントで、デザインシステムに Vue の双子はありません。`packages/vue/src` は `HkGlow` を出荷しておらず、Vue のバレルからエクスポートされることもないので、この棚の他のページが説明している共有スタイルシートのミラーにもここには対応物がありません。すでにボタンや入力をこれで包んでいる Rust ホストが動き続けられるように、また将来の置き換えが移行元として明確な契約を持てるように、ここで文書化しています。その形は凍結されたものとして扱い、新しい強調表現の標準パターンとは見なさないでください。

- 新しい作業では、状態と色を直接持つコンポーネントで強調を表現してください。`Button` のバリアント、`Badge`、`Card` の枠線などです。ポインターを追従するグローは、それなしでもすでに判読できなければならないコントロールの**上に重ねる**装飾です。
- ラッパーはボタンではありません。ボタンを包むものです。キーボードとポインターのセマンティクスは依然として完全に子要素に属し、このコンポーネントがホバー時に加える視覚的フィードバックには、下のフォーカス状態以外にキーボード相当のものはありません。
- 自ら動き続けるグロー（「ライブ」や「注意」の印）は `preset` のためのものです。決してアニメーションしない静的な強調には、そもそもこのコンポーネントは必要ありません。

## インポート

```rust
use hikari_components::*;          // Glow, GlowBlur, GlowColor, GlowIntensity, GlowPreset
use hikari_components::prelude::*; // GlowProps, rsx!, VNode
```

`Glow` は通常の関数 `Glow(GlowProps { … })` で、`rsx!` の中ではどのプロップも省略できます。`blur` の既定は `GlowBlur::Medium`、`color` は `GlowColor::Ghost`、`intensity` は `GlowIntensity::Soft`、`preset` は `GlowPreset::None`、`transition_duration` は `"100"`、`class` は `""` です。`GlowProps` はプレリュードにありますが、4 つの enum はありません。ただし `rsx!` の中に書く enum 値にはインポートがまったく要りません。

このクレートは、古いコードのためにこのコンポーネントを 3 つの別名でも再エクスポートしています。`Acrylic`（コンポーネント本体）、`AcrylicBlur`（`GlowBlur`）、`AcrylicMode`（`GlowColor`）です。同じ項目なので、ページによってどちらの綴りを見ることもあります。

## ぼかし、色、強度

クラスの 3 軸とインラインの色 1 つです。

- `blur` — `None` / `Light` / `Medium` / `Heavy` で、`hk-glow-blur-none` … `hk-glow-blur-heavy` として書かれます。
- `intensity` — `Dim` / `Soft` / `Bright` で、`hk-glow-dim` / `-soft` / `-bright` として書かれます。これらはスポットライトの基準不透明度と広がりを設定します（`0.15` / `0.30` / `0.50` に対し、広がりは `2.4` / `1.6` / `1.3`）。
- `color` — スポットライトの色で、カスタムプロパティに解決されます。CSS 変数参照（`--hi-glow-button-primary`, …）で、`Ghost` は `--hi-ghost-glow` にフォールバックします。値は `--hi-glow-color` としてスタイルシートに読まれ、**ブラウザービルドにのみ**存在します。

`block` はラッパーをインラインフレックスの形から `hk-glow-wrapper-block` に切り替えます（カードやパネル向けの全幅カラムです）。`class` はパレットのクラスの後ろにそのまま追加され、`transition_duration` は文字列としてそのまま描画されます。

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center",
        Glow {
            blur: GlowBlur::Medium,
            intensity: GlowIntensity::Soft,
            children: rsx! { button { "Save" } },
        }
        Glow {
            blur: GlowBlur::Heavy,
            color: GlowColor::Primary,
            intensity: GlowIntensity::Bright,
            children: rsx! { button { "Publish" } },
        }
        Glow {
            blur: GlowBlur::None,
            color: GlowColor::Danger,
            intensity: GlowIntensity::Dim,
            children: rsx! { button { "Delete" } },
        }
    }
}
```

上の 3 つのスナップショットはクラスリストだけが異なり、スポットライト自体はいずれにも見えていません。ラッパーは `::before` 疑似要素でグローを描き、その不透明度は `calc(var(--glow-base-opacity, 1) * var(--glow-intensity-scale))` です。そして**スタイルシートには `--glow-intensity-scale` にゼロ以外の既定値を与えるルールがありません**。ラッパーが `0` を宣言しており、それを上げるのはインタラクションのコード（または独自のキーフレームを持つプリセットのクラス）だけです。色・ぼかし・強度のクラスは静止画にもすべて含まれていますが、何かがアニメーションするまで光ることはありません。インタラクションのないヘッドレス Chrome で描画すると、上の 3 つのラッパーはいずれも素の `Save` ボタンだけを示し、スポットライトはまったく現れません。

## ブラウザー専用の半分：ポインター追従とプリセット

ラッパーの描画はビルドによって異なります。ブラウザー（`wasm32`）では初期のインラインスタイル（`--glow-x: 50%`、`--glow-y: 50%`、色、`--glow-intensity-scale: 0`、`--glow-spread-scale: 1.0`）を書き、5 つのマウスハンドラーを付けて、スポットライトをポインター位置へ動かし強度を駆動します。入場時 `0.5`、押下時 `1.0`、退出時 `0`、そして解放時にはインタラクション状態からの復元です。その他のあらゆるターゲット（サーバー描画、ネイティブシェル、ドキュメントのスナップショット）では、インラインスタイルもハンドラーもない素の `div.hk-glow-wrapper` を描画します。

`active_intensity` はプロップの構造体に宣言されていますが、**コンポーネントからは決して読まれません**。状態機械の状態ごとの目標値はブラウザービルドで直書きされています。別のアクティブ強度を必要とするホストに、今日それを渡すプロップはありません。

`preset` はラッパーのクラスとして連続アニメーションを追加します。

- `Pulse` — 強度 `0.5` と `1.0` の間を行き来する 2 秒の鼓動です。
- `Breathe` — `0.3` と `1.0` の間でゆっくり変化する 4 秒の呼吸です。
- `Shimmer` — 要素の周囲を光点が巡る 3 秒のアニメーションです。

3 つとも**ポインターが要素の上にある間は停止します**（ラッパーの `:has(:hover)` / `:has(:active)`）。そのためプリセットがポインター駆動の強度と衝突することはありません。`GlowPreset::None` が既定で、クラスを一切書きません。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:360px",
        Glow {
            preset: GlowPreset::Pulse,
            color: GlowColor::Success,
            children: rsx! { button { "Sync now" } },
        }
        Glow {
            preset: GlowPreset::Shimmer,
            blur: GlowBlur::Light,
            children: rsx! { span { "Rendering…" } },
        }
    }
}
```

プリセットのクラスはクラスリストに入っており（`pulse` / `shimmer` をコンポーネントがそのまま書きます）、キーフレームはスタイルシートにあります。したがって静止画はアニメーションの最初のフレームで止めたもので、`0%` キーフレーム、つまり `pulse` が半分の強度、`breathe` が 3 分の 1 未満の位置です。これがスナップショットの正直な姿です。クラスとキーフレームはすべてそこにあり、キーフレーム間の移ろいはありません。

## なぜ旧式なのか、代わりに何を使うか

移行の契約を 1 つのリストにまとめます。

- **見た目が wasm 専用のコード経路に分断されています。** スポットライトの色（インラインの `--hi-glow-color`）、ポインター位置、強度はいずれも `wasm32` ビルドが書き込みます。その他のターゲットはラッパーのクラスリストだけを描画するので、サーバー描画のページ、ネイティブの埋め込み、ドキュメントのスナップショットが得るのは効果の外枠であって効果そのものではありません。置き換えでは強調を CSS に留める必要があります。
- **状態は子要素のもので、ラッパーのものではありません。** 強度はラッパー上のマウスイベントで駆動され、スタイルシートは意図的に子要素を迂回します。グローラッパーの内側では、ボタンのホバー時の `translateY` と、`focus-visible` / `active` のボックスシャドウを取り除くのです。子要素自身のフィードバックを打ち消すことで実現する強調は、子要素のバリアントに入れるべきです。
- **`transition_duration` には CSS 側の対応物がありません。** プロップの構造体に載っていますが、スタイルシートのどこからも使われず、遷移は `100ms` に固定されています。より長い値を渡したホストも `100ms` のままです。
- **恒久的な強調**には `Button` のバリアントかカード自身の面を使ってください。**ライブな印**（進行中の同期、接続済みのソケット）には、コントロールの周りのグローではなくステータスコンポーネント自身の点滅ドットを使ってください。そうすれば状態は支援技術に向けても DOM に載ります。

<!-- api:start -->
## API

### Rust

**プロップ** — `Glow`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `children` | `Element` | `(empty)` | — |
| `blur` | `GlowBlur` | `GlowBlur::Medium` | — |
| `color` | `GlowColor` | `GlowColor::Ghost` | — |
| `intensity` | `GlowIntensity` | `GlowIntensity::Soft` | — |
| `active_intensity` | `Option<GlowIntensity>` | `None` | — |
| `preset` | `GlowPreset` | `GlowPreset::None` | — |
| `class` | `String` | `""` | — |
| `block` | `bool` | `false` | — |
| `transition_duration` | `String` | `"100".to_string()` | — |

<!-- api:end -->

## アクセシビリティ

- グローは**装飾以外の何ものでもありません**。`pointer-events: none` の `::before` で、テキストもロールも状態属性も `aria-*` もありません。何もアナウンスされず、何もこれに依存しません。スポットライトが見えない読み手も情報を失いません。
- フォーカスを扱うのはラッパーではなく**子要素**です。スタイルシートはグローラッパーの内側で子ボタンの `focus-visible` ボックスシャドウを抑止するので、唯一のフォーカス表示は子要素がなお描くものだけになります。包むコントロールではフォーカスの可視性を必ず確認してください。グロー自身の `overflow: visible` がたまたま覆い隠す `focus-visible` のアウトラインは、実際の回帰です。
- ホバーと押下は強度を上げますが、どちらにもキーボード相当はありません。このインタラクションは構造上ポインター専用です。「グローにホバーする」ことを情報を明かす唯一の手段にしないでください。
- プリセットは連続的にアニメーションし、停止するのはホバー / 押下のときだけです。**スタイルシートにはプリセット用の `prefers-reduced-motion` ルールがありません**。モーション低減環境で `Pulse` / `Breathe` / `Shimmer` を出荷するホストは、自分でクラスを抑止しなければなりません。
- 3 つのプリセットはいずれもコントロール周りのラッパー上で続くアニメーションです。スクリーンリーダーの利用者には影響しませんが、前庭感覚の敏感な読み手には影響します。だからこそ上のオプトアウトが重要です。

## 関連コンポーネント

- [Background](./background.md) — もう 1 つの Rust 専用のアンビエント効果。1 つの子要素の周りのスポットライトではなく、ビューポート全体のグラデーションです。
- [Crossfade](./crossfade.md) — Rust にミラーされた不透明度の入れ替え。グローのようなフェードが実際にはコンテンツの差し替えを意味する場合に。
- [PaneHolder](./pane-holder.md) — インスタンスが残り続けるコンテナ上の、ミラーされた表示アニメーション。
- [ListTransition](./list-transition.md) — ミラーされたリストの振り付け。強調された 1 つのコントロールではなく行向けです。
