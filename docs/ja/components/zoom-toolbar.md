---
title: ズームツールバー
icon: zoom-in
component:
  layer: layer3
  group: media-viewer
  order: 180
  vue: HkZoomToolbar
  rust: ZoomToolbar
---

# ZoomToolbar

`HkZoomToolbar` は画像やシーンのビューアーの上に載るフローティングのズームクラスタです。ズームアウトのボタン、パーセントの表示、ズームインのボタン、そしてビューが静止状態から離れているあいだだけリセットのボタンが付きます。ビューアーの状態はプロップを通して反映し、意図はイベントを通して転送します。自分でズームを行うことはありません。

- ビューアーがすでにズームレベルを所有していて、ユーザーがクリックするクロームだけが必要なときに使います。コンポーネントは両側とも状態を持たないので、カメラはあるべき場所にとどまります。
- Rust のミラー `ZoomToolbar` はこのコンポーネントの 1 対 1 のミラー（同じクラス、同じ 3 つの意図、同じ描画ゲート）で、自前のシグナル、自前の `--hi-*` トークンファミリー、別のクラスファミリーを持つ旧来の [ZoomControls](./zoom-controls.md)（両半分のミラー、`HkZoomControls` / `ZoomControls`）の意図された置き換えです。
- パンとズームを自前で備えたカメラのサーフェス全体は [NodeCanvas](./node-canvas.md) です。ツールバーはその上にマウントするクロームです。

## インポート

```tsx
import { HkZoomToolbar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ZoomToolbar
use hikari_components::prelude::*; // ZoomToolbarProps, rsx!, VNode
```

Vue ではコンポーネントは `Hk*` の名前でのみエクスポートされます。Rust ではミラーは通常の関数 `ZoomToolbar(ZoomToolbarProps { … })` で、`rsx!` の中では要素形式 `ZoomToolbar { … }` になり、どのプロップも省略できます。

## スケール、パーセント、描画ゲート

`zoom` はパーセントではなく **スケール** です。`1` が 100% で、ラベルは `Math.round(zoom * 100)` に `%` を続けたものです。ビューがズームされておらず、かつズームアウトもできないあいだは、コンポーネントは何も描画しません。

```text
if (!isZoomed && !canZoomOut) return null;
```

そのゲートこそが、ツールバーをビューアーの上に無条件でマウントできる理由のすべてです。静止時（フィット、またはズームアウトしきった状態）には元に戻すものが何もないので、クロームが消え、画像が全面を保ちます。

```hikari tsx
import { HkZoomToolbar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "96px", background: "#111418", borderRadius: "8px" };

export default () => (
  <div style={frame}>
    <HkZoomToolbar zoom={1.5} canZoomIn={true} canZoomOut={true} isZoomed={true} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:96px;background:#111418;border-radius:8px",
        ZoomToolbar {
            zoom: 1.5,
            can_zoom_in: true,
            can_zoom_out: true,
            is_zoomed: true,
        }
    }
}
```

クラスタはシートで `position: absolute`（右上、サーフェスの間隔トークンのインセット）なので、位置指定の祖先が必要です。`position: relative` の枠か、ビューアー自身のキャンバスのラッパーです。ページの body に対してマウントすると、代わりに文書の右上隅に固定されます。

## 3 つのボタン、そのガード、リセットのゲート

ボタンはシートの順に並びます。

| スロット | グリフ | クラス | `disabled` になる条件 |
| --- | --- | --- | --- |
| ズームアウト | lucide `zoom-out`（14px） | `hk-zoom-btn` | `!canZoomOut` |
| 表示 | — | `hk-zoom-label` | （コントロールではない） |
| ズームイン | lucide `zoom-in`（14px） | `hk-zoom-btn` | `!canZoomIn` |
| リセット | lucide `rotate-ccw`（14px） | `hk-zoom-btn hk-zoom-reset-btn` | なし（描画されるか存在しないか） |

`isZoomed` は二役です。上のコンポーネントのゲートの半分 **かつ** リセットボタン自身の描画ゲートです。2 つのステップボタンはクラスタがあるあいだ常に存在し、取り除かれるのではなく無効にされるので、クラスタは幅を保ち、ユーザーはボタンが消えるのを見るのではなく限界に達したことを知ります。リセットボタンはインライン開始側の境界線でステップボタンから区切られているので、順序は out → label → in → reset に固定され、スタイルの好みではありません。

```hikari tsx
import { HkZoomToolbar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = {
  position: "relative",
  height: "128px",
  background: "#111418",
  borderRadius: "8px",
  display: "grid",
  gap: "8px",
  alignContent: "start",
};

export default () => (
  <div style={frame}>
    <HkZoomToolbar zoom={4} canZoomIn={false} canZoomOut={true} isZoomed={true} />
    <HkZoomToolbar zoom={0.25} canZoomIn={true} canZoomOut={false} isZoomed={false} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:128px;background:#111418;border-radius:8px;display:grid;gap:8px;align-content:start",
        ZoomToolbar {
            zoom: 4.0,
            can_zoom_in: false,
            can_zoom_out: true,
            is_zoomed: true,
        }
        ZoomToolbar {
            zoom: 0.25,
            can_zoom_in: true,
            can_zoom_out: false,
            is_zoomed: false,
        }
    }
}
```

最初のクラスタは上限にあります。ズームインは灰色になり、リセットがあります。2 つ目は下限で、ズームされていませんがさらにズームアウトはできるので、クラスタはズームアウトが灰色で **リセットボタンがまったくない** 状態で描画されます。両方のクラスタは同じ枠に絶対配置されているので、プレビューでは重なります。これはシートの配置であって、スタッキングの不具合ではありません。

## ラベルの丸めと非有限のケース

Vue は `Math.round(zoom * 100)` で丸めます。これは半分を +∞ 方向へ上げるので、`1.005` は `101%`、`0.995` は `100%`、`-0.004` は `0%` になります（JavaScript は `-0` を表示しません）。Rust のミラーはそれを `f64::round`（引き分けをゼロから遠ざけ、ちょうど `x.5` で食い違う）ではなく独自の `js_round` で再現し、Vue に答えのないケースを 1 つ加えます。非有限の `zoom`（失敗したカメラ計算による `NaN`）はミラーで `0` に解決されますが、JavaScript なら `NaN%` を表示します。それ以外の値はバイト単位で同じように描画されます。

ミラーは 3 つの `aria-label` にも同じ i18n キー（`components.hk.zoomToolbar.zoomOut` / `.zoomIn` / `.reset`、フォールバックは英語のリテラル）を持ちます。Vue は `hikari::zoomToolbar.*` を同じフォールバックで読むので、英語の DOM は両側で同一です。

```hikari rust
rsx! {
    div { style: "position:relative;height:120px;background:#111418;border-radius:8px",
        ZoomToolbar {
            zoom: 1.005,
            can_zoom_in: true,
            can_zoom_out: true,
            is_zoomed: true,
        }
    }
}
```

```hikari tsx
import { HkZoomToolbar } from "@celestia-island/hikari";

export default () => (
  <div style={{ position: "relative", height: "120px", background: "#111418", borderRadius: "8px" }}>
    <HkZoomToolbar zoom={1.005} canZoomIn canZoomOut isZoomed />
  </div>
);
```

## インタラクション

どちらの形式も無状態です。押下はすべて意図を発行し、何も書き戻しません。`update:zoom` はなく、イベントを無視するホストはカメラが動く一方でラベルが止まったままに見えます。したがって意図の配線は任意ではなく必須です。

Vue のイベントは `zoomIn`、`zoomOut`、`reset` で、どれもペイロードを持ちません。ホストは自分のスケールを動かし、そこから `canZoomIn` / `canZoomOut` / `isZoomed` を再計算して下へ渡し直すことが期待されます。ガードはプロップなので、再計算を忘れたホストは、何もしないのに生きているボタンや、動くべきなのに死んでいるボタンを残します。コンポーネントはガードを自分で導出することは決してありません。

```hikari tsx
import { HkZoomToolbar } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "96px", background: "#111418", borderRadius: "8px" };
const step = 1.25;
const zoom = ref(1);

export default () => {
  const apply = (next: number) => {
    zoom.value = Math.min(4, Math.max(0.25, Math.round(next * 100) / 100));
  };
  return (
    <div style={frame}>
      <HkZoomToolbar
        zoom={zoom.value}
        canZoomIn={zoom.value < 4}
        canZoomOut={zoom.value > 0.25}
        isZoomed={zoom.value !== 1}
        onZoomIn={() => apply(zoom.value * step)}
        onZoomOut={() => apply(zoom.value / step)}
        onReset={() => apply(1)}
      />
    </div>
  );
};
```

このページに Rust のフェンスがないのは意図的です。ミラーの状態はプロップだけなので、インタラクティブなサンプルのスナップショットは最初の節と同じ静止フレームになります。Rust のホストは意図を自分で書きます。イベントから新しいスケールを読み、3 つのガードを再導出し、`zoom` / `can_zoom_in` / `can_zoom_out` / `is_zoomed` として渡し直します。

タッチの経路も同じ 3 つのボタンです。ツールバー自体にはジェスチャがなく、ダブルタップも長押しもありません。ホイールとピンチは下のビューアーに属します。ツールバーがジェスチャハンドラーをまったく持たないのはそのためです。

## Rust — 制御されたカメラと、ミラーが省くもの

ミラーはプロップの純粋な関数です。`zoom` の既定は `1.0`（Vue は必須にしていますが、Rust のプロップは `Default` で構築できる必要があります）、3 つのガードの既定は `false`、3 つの意図は `Option<EventHandler<MouseEvent>>` 型の `on_zoom_in` / `on_zoom_out` / `on_reset` です。ボタンは `variant: ghost, size: sm` のミラーされた `Button` で、Vue が `HButton` を描画するのとまったく同じです。シートの `.hk-zoom-btn.hk-btn` 規則は 2 つのクラスファミリーが同じ要素に載ったときだけ一致するので、手組みのボタン要素は 24×24 のサイズを失います。

ソースのヘッダーが記録している差分は次のとおりです。

- **フィットのコントロールはありません。** 標準のソースにはちょうど 3 つの意図（out / in / reset）があります。ここに「fit」ボタンもラダーもありません。ズームレベルは `zoom` を給餌するビューアーに属し、コンポーネントの中の唯一のレベル計算はパーセントのラベルです。±5% / ±15% のラダーはミニマップファミリーにあり、ここにはありません。
- **グリフは信頼された静的マークアップです。** ミラーは lucide のパスデータを、自前の `display:contents` のホストに `dangerous_inner_html` でマウントします（`rsx!` の `svg {}` の子は HTML 名前空間で生成され、決して描画されません）。各ラッパーは lucide 自身の `class="lucide lucide-{name}-icon lucide-{name}"` と `aria-hidden="true"` を帯びるので、ボタンの `aria-label` はどちらの形式でもアクセシブルな名前であり続けます。
- **ラベルは i18n キーから来ます。** ミラーは `components.hk.zoomToolbar.*` を読み、Vue はレンダー関数に英語のリテラルをハードコードしています。フォールバックは同じ語なので英語の DOM は同一で、違うのはローカライズしたビルドだけです。
- **`zoom` には既定値があります。** Vue の `required` の印は `Default` で構築できるプロップ構造体には Rust の対応物がないので、省略した `zoom` はビルドに失敗する代わりに `100%` を描画します。

最後の点の帰結の 1 つは、スナップショット自体に現れます。`zoom` は呼び出し側で 2 つの形式の間で違い、**省略したときに** ピクセルを変える唯一のプロップであり、ボタンをゲートするのはガードです。だから 4 つすべてを明示的に渡せば、2 つのプレビューは一致します。

スナップショットはイベントハンドラーを決して実行しないので、上のすべての例の Rust 側は静止フレームです。ボタンは `disabled` 属性を帯びるか、リセットボタンが存在しないかのどちらかで、何も押せません。

*Rust スナップショットの注記:* カードはミラーが出力する静的 HTML を示します。すなわち、インタラクティブになる前に Vue が描画するものと属性単位で同じで、生きたウィジェットではありません。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `zoom` | `Number` | — | ✓ |
| `canZoomIn` | `Boolean` | — | ✓ |
| `canZoomOut` | `Boolean` | — | ✓ |
| `isZoomed` | `Boolean` | — | ✓ |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `zoomIn` | — |
| `zoomOut` | — |
| `reset` | — |

### Rust

**プロップ** — `ZoomToolbar`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `zoom` | `f64` | `1.0` | The viewer's zoom SCALE (Vue: `zoom`, required there; `1.0` here because Rust props need a `Default`). |
| `can_zoom_in` | `bool` | `false` | Gate for the zoom-in button (Vue: `canZoomIn`, required). |
| `can_zoom_out` | `bool` | `false` | Gate for the zoom-out button AND half of the component gate (Vue: `canZoomOut`, required). |
| `is_zoomed` | `bool` | `false` | Half of the component gate and the reset button's render gate (Vue: `isZoomed`, required). |
| `on_zoom_in` | `Option<EventHandler<MouseEvent>>` | `None` | Zoom-in intent (Vue: `emit("zoomIn")`). |
| `on_zoom_out` | `Option<EventHandler<MouseEvent>>` | `None` | Zoom-out intent (Vue: `emit("zoomOut")`). |
| `on_reset` | `Option<EventHandler<MouseEvent>>` | `None` | Reset intent (Vue: `emit("reset")`). |

<!-- api:end -->

## アクセシビリティ

- 各ボタンのアクセシブルな名前はその `aria-label`（「Zoom out」「Zoom in」「Reset zoom」）で、グリフは `aria-hidden` の装飾です。グリフから読み上げられるものは何もないので、ラベルが契約のすべてです。
- パーセントの表示は `user-select: none` の素の span です。`role="status"` ではなく、自分をアナウンスしません。新しいレベルを読み上げたいホストは自分でアナウンスする必要があります。黙って変わる表示はスクリーンリーダーには見えないからです。
- `disabled` は限界のあいだだけステップボタンをタブ順から外します。ネイティブの無効化されたボタンなので、フォーカスの喪失はブラウザーが扱います。リセットボタンは決して無効化されず、単に存在しません。これは「リセットするものがない」の正しい形です。
- クラスタは `position: absolute` で自前のロールを持たず、ツールバーのランドマークでもないので、ランドマークの一覧には現れません。ビューアーをグループとして移動可能にする必要があるときは、ビューアー自身の名前付けの中に入れてください。
- コントラスト: 表示は 85% の不透明度のサーフェスと背景ブラーの上で控えめなインクのトークンを使います。ごちゃごちゃした写真の上では、ブラーが可読性を保つ役割を担います。背景のフィルターを取り除くホスト（対応しないブラウザー）は、半透明のパネル上に素の控えめなインクを得ます。

## 関連コンポーネント

- [ZoomControls](./zoom-controls.md) — 自前のシグナルとトークンファミリーを持つ旧来のズームクラスタ。両半分のミラー（`HkZoomControls` / `ZoomControls`）。新しいサーフェスにはこのコンポーネントを優先してください。
