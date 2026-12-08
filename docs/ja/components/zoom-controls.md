---
title: ズームコントロール
icon: maximize-2
component:
  layer: layer3
  group: media-viewer
  order: 190
  vue: HkZoomControls
  rust: ZoomControls
---

# ZoomControls

`HkZoomControls`（Vue）と `ZoomControls`（Rust）は crate の境界をまたぐ同じコンポーネントです。旧世代のズームクラスタ——ズームアウトのボタン、任意のパーセント読み取り、ズームインのボタン、リセットのボタンを 1 つのインライン行に並べたものです。現在の [ZoomToolbar](./zoom-toolbar.md) と違って、ズームレベルを**それ自身で**持ち、`zoom` prop から一度播種します。これは旧式とのパリティを保つミラーです。Rust のページと Vue のページが同じクラスタを描けるようにするために存在し、新しいサーフェスがこれを選ぶべきだからではありません。

- 2 つは**皮を変えただけの同じコンポーネントではありません**。`ZoomToolbar` はステートレスです。すべての意図がイベントで、カメラはホストの所有物です。`ZoomControls` はステートフルです。自分のシグナルを書き換え、結果を自分でクランプし、新しいレベルを `on_zoom_change` / `onZoomChange` で報告します。`ZoomControls` とカメラも所有するビューアーを同時にマウントすると、競合する 2 つの真実の源を得ます。
- トークンの族も違います。このクラスタのシートは `--hi-*`（`--hi-color-bg-elevated`、`--hi-text-secondary`、`--hi-surface`）で書かれ、ツールバーは Vue のシートの `--color-*` / `--space-*` 族を写します。片方の族だけをテーマ化するホストは、もう片方をスタイルなしで受け取ります。
- 自前のカメラを載せたパン・ズームのサーフェスは [ImagePreview](./image-preview.md) か [NodeCanvas](./node-canvas.md) です。

## インポート

```tsx
import { HkZoomControls } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ZoomControls
use hikari_components::prelude::*; // ZoomControlsProps, rsx!, VNode
```

両半分とも同じ 8 フィールドの面を受け取ります。Vue の形は `zoom`、`minZoom`、`maxZoom`、`step`、`showPercentage`、`showSlider`、`class`、`onZoomChange` と綴り、すべての prop に既定値があるので、ホストは全部省略してもかまいません。

## レベル、ステップ、クランプ

`zoom` は**整数のパーセント**です（`100` が静止レベルで既定）。`step`（`25`）はズームインで加算され、ズームアウトで減算され、結果はクランプされます。ズームインは `max_zoom` の天井を取り、ズームアウトは `min_zoom` を床にします。どちらの方向も帯の中に留まります。`min_zoom` の既定は `25`、`max_zoom` の既定は `400` です。

ボタンの無効状態は **prop ではなく現在のシグナル値**から導かれます。レベルが `max_zoom` 未満のあいだズームインが有効で、`min_zoom` 超過のあいだズームアウトが有効です——帯の外に播種されたクラスタでも、正しい無効の半分を描きます。リセットのボタンは決して無効になりません——常に描画され、押せば帯を問わず `100` を書きます。`min_zoom` を `100` 以上に設定したホストは、自分の床より下に着地するリセットを受け取ります。

```hikari tsx
import { HkZoomControls } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", justifyItems: "start" };

export default () => (
  <div style={column}>
    <HkZoomControls />
    <HkZoomControls zoom={400} maxZoom={400} />
    <HkZoomControls zoom={25} minZoom={25} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;justify-items:start",
        ZoomControls {}
        ZoomControls { zoom: 400, max_zoom: 400 }
        ZoomControls { zoom: 25, min_zoom: 25 }
    }
}
```

最初のクラスタは 100% で両方のステップボタンが生きています。2 つ目は `max_zoom` の天井に釘付けなので、ズームインのボタンが無効で描画されます。3 つ目は床にいてズームアウトを無効にします。無効状態は `disabled` 属性でもあり `hk-zoom-controls-button-disabled` クラスでもあります。

## 読み取りとスライダーフラグ

`show_percentage`（`true`）は `div.hk-zoom-controls-percentage` を描き、中身は現在の値の生の整数と `%` です。表形式数字で、中央揃え、50px の最小幅を与えられ、桁数が変わってもクラスタが揺れません。

`show_slider` は両半分とも**宣言されるだけで描画されません**。シートは `.hk-zoom-controls-slider` の規則を運び、prop の面はフラグを露出しますが、描画関数はスライダー要素をまったく出力しないので、`true` にしても DOM は何も変わりません。死に重みとして扱ってください。スライダーが欲しいホストはクラスタの隣に自前で描きます。

```hikari tsx
import { HkZoomControls } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", justifyItems: "start" };

export default () => (
  <div style={column}>
    <HkZoomControls zoom={150} showPercentage={false} />
    <HkZoomControls zoom={150} />
    <HkZoomControls zoom={175} step={25} minZoom={50} maxZoom={200} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;justify-items:start",
        ZoomControls { zoom: 150, show_percentage: false }
        ZoomControls { zoom: 150 }
        ZoomControls { zoom: 175, step: 25, min_zoom: 50, max_zoom: 200 }
    }
}
```

## 変更の報告と `class`

`on_zoom_change` は Rust では `Option<EventHandler<u32>>`、Vue では `onZoomChange` で、内部値が書かれた**後**に発火し、クランプ済みの新しい値を渡します。3 つのハンドラーすべてから呼ばれ、それによってホストはレベルを自分のモデルへ写せます。コンポーネントはそれでも自分のコピーを保持します——prop は種子であって制御値ではありません——`zoom` に書き戻すホストは、コンポーネントが再マウントするまで内部のシグナルが勝つと心得るべきです。

ローカリゼーションのsplitがひとつ：リセットボタンのツールチップは Vue ではカタログキー `hikari::zoomControls.reset` を読み、ページの言語に従います。Rust はリテラルの `title="Reset to 100%"` を書きます。`class` はコンテナのクラスリストに `hk-zoom-controls` の後ろへ足されます（Vue の半分は空文字列を足す代わりに落とし、Rust の半分は後続の空白ごと足しますが、どちらの違いも見えません）。`style` の prop はありません。

```hikari tsx
import { HkZoomControls } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", justifyItems: "start" };

export default () => (
  <div style={column}>
    <HkZoomControls
      zoom={100}
      class="host-zoom-cluster"
      step={10}
      minZoom={50}
      maxZoom={150}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;justify-items:start",
        ZoomControls {
            zoom: 100,
            class: "host-zoom-cluster".to_string(),
            step: 10,
            min_zoom: 50,
            max_zoom: 150,
        }
    }
}
```

## ソース注記：移行が引き継いではいけないもの

- **書き戻し経路のない種子 prop。** `zoom` は内部シグナルを一度播種するだけで、prop が変わっても再同期するものはありません。カメラを所有するホストはこのコンポーネントを追従させられません——それが代替品がステートレスで書かれた構造的な理由です。
- **リセットは帯を無視する。** リセットのハンドラーは `100` を無条件に書きます。`min_zoom > 100` や `max_zoom < 100` でもそうなので、リセットは 2 つのステップボタンが守る範囲の外に着地しえます。
- **`show_slider` は何もしない**、上のとおりです。

これらは新しいコードで回避すべきバグではありません。[ZoomToolbar](./zoom-toolbar.md) を選ぶべき理由です。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `zoom` | `Number` | `100` | — |
| `minZoom` | `Number` | `25` | — |
| `maxZoom` | `Number` | `400` | — |
| `step` | `Number` | `25` | — |
| `showPercentage` | `Boolean` | `true` | — |
| `showSlider` | `Boolean` | `false` | — |
| `class` | `String` | `""` | — |
| `onZoomChange` | `Function as PropType<(zoom: number) => void>` | `undefined` | — |

### Rust

**プロップ** — `ZoomControls`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `zoom` | `u32` | `100` | — |
| `min_zoom` | `u32` | `25` | — |
| `max_zoom` | `u32` | `400` | — |
| `step` | `u32` | `25` | — |
| `show_percentage` | `bool` | `true` | — |
| `show_slider` | `bool` | `false` | — |
| `class` | `String` | `""` | — |
| `on_zoom_change` | `Option<EventHandler<u32>>` | `None` | — |

<!-- api:end -->

## アクセシビリティ

- 3 つのボタンはネイティブの button 要素です。ズームアウトとズームインのボタンには**アクセス可能な名前がありません**——中身はアイコンだけで、リセットのボタンにテキストとしてあるのは `title="Reset to 100%"`（Vue ではカタログキー、Rust ではリテラル）だけで、ブラウザはそれをフォールバック名として使います。スクリーンリーダーのユーザーは「ボタン、ボタン、Reset to 100%」を聞きます。ですからクラスタのラッパーに `aria-label` を置くか、各自のラベル付きコントロールで各ボタンを包んでください。
- アイコンは 18px の記号です——マイナス、拡大プラス、虫眼鏡。Rust はクレートの MDI セットを、Vue は lucide を運びます。それらは `aria-hidden` を付けられていないので、スクリーンリーダーはインライン SVG の上で止まりえます。アイコンセット自身はタイトルテキストを足しません。
- 読み取りは静かに変わります。`role="status"` もライブリージョンもないので、ズームインを 2 回押したキーボードのユーザーは何も聞きません——新しいレベルは見えるだけです。
- `disabled` はネイティブなので、限界はタブ順からボタンを外します。その場で灰色にするのではありません。

## 関連コンポーネント

- [ZoomToolbar](./zoom-toolbar.md) — 正典 Vue クラスタのステートレスなミラー。新しいサーフェスでのこのコンポーネントの代替。
