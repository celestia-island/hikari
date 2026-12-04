---
title: ZoomControls (legacy) ズームコントロール（旧）
icon: maximize-2
component:
  layer: layer3
  order: 190
  rust: ZoomControls
---

# ZoomControls（旧）

`ZoomControls` は Rust クレートの旧来のズームクラスタです。ズームアウトのボタン、任意のパーセント表示、ズームインのボタン、リセットのボタンが 1 つのインライン行に並びます。現在の [ZoomToolbar](./zoom-toolbar.md) と違い、ズームレベルを **自身で** 保持し、`zoom` プロップから初期化したシグナルに入れます。

このページは **旧来の移行用サーフェス** を扱います。`ZoomControls` はコンポーネントページができる前に Rust クレートへ定着したもので、**Vue の双子はありません**。`packages/vue/src` は `HkZoomControls` を出荷しておらず、Vue のバレルからエクスポートされることもありません。Rust ホストが使い続けられるように、また置き換えが意図的であるように、ここで文書化しています。新しいサーフェスは [ZoomToolbar](./zoom-toolbar.md) を使うべきです。それは標準の Vue コンポーネントの 1 対 1 のミラーで、現在のトークンファミリーとクラス名を使っています。

- 両者は見た目を変えただけの同じコンポーネントでは **ありません**。`ZoomToolbar` は無状態で、意図はすべてイベントであり、カメラはホストが所有します。`ZoomControls` は状態を持ち、自身の `use_signal` を変更し、結果を自分で制限し、新しいレベルを `on_zoom_change` で報告します。`ZoomControls` と、カメラも所有するビューアーを同時にマウントすると、真実の源が 2 つ競合します。
- トークンファミリーも異なります。このコンポーネントのシートは `--hi-*`（`--hi-color-bg-elevated`、`--hi-text-secondary`、`--hi-surface`）で書かれ、ツールバーは Vue のシートの `--color-*` / `--space-*` ファミリーをミラーします。片方のファミリーだけをテーマ付けするホストは、どちらかがスタイルなしになります。
- 自前のカメラを備えたパンとズームのサーフェスは [ImagePreview](./image-preview.md) か [NodeCanvas](./node-canvas.md) です。

## インポート

```rust
use hikari_components::*;          // ZoomControls
use hikari_components::prelude::*; // ZoomControlsProps, rsx!, VNode
```

`ZoomControls` は通常の関数 `ZoomControls(ZoomControlsProps { … })` で、`rsx!` の中では要素形式 `ZoomControls { … }` になり、どのプロップも省略できます。

## レベル、ステップ、クランプ

`zoom` は **整数のパーセント** です（`100` が静止レベルで既定値）。ズームインで `step`（`25`）が加算され、ズームアウトで減算され、結果は制限されます。ズームインは `min(max_zoom)`、ズームアウトは `saturating_sub(step)` のあとに `max(min_zoom)` を取るので、どちらの方向もアンダーフローに対して安全です。`min_zoom` の既定は `25`、`max_zoom` は `400` です。

ボタンの無効状態はプロップではなく **現在のシグナルの値** から導かれます。`can_zoom_in` は `zoom.get() < max_zoom`、`can_zoom_out` は `zoom.get() > min_zoom` です。リセットボタンは決して無効にならず、常に描画され、押すと帯に関係なく `100` を書き込むので、`min_zoom` を `100` より上に設定したホストは、自分の下限より下に着地するリセットを得ます。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;justify-items:start",
        ZoomControls {}
        ZoomControls { zoom: 400, max_zoom: 400 }
        ZoomControls { zoom: 25, min_zoom: 25 }
    }
}
```

最初のクラスタは 100% で、両方のステップボタンが生きています。2 つ目は `max_zoom` の上限に固定され、ズームインのボタンが無効で描画されます。3 つ目は下限にあり、ズームアウトが無効です。無効状態は `disabled` 属性と `hk-zoom-controls-button-disabled` クラスの両方です。

## 表示とスライダーのフラグ

`show_percentage`（`true`）は `div.hk-zoom-controls-percentage` を、現在の値を裸の整数と `%` で描画します。等幅数字で中央寄せ、最小幅 50px なので、桁が変わってもクラスタが揺れません。

`show_slider` は **宣言されているが描画されません**。シートは `.hk-zoom-controls-slider` の規則を持ち、`ZoomControlsProps` はフラグを公開していますが、レンダー関数はスライダーの要素をまったく出力しないので、`true` にしても DOM で何も変わりません。死んだ重りとして扱ってください。スライダーが必要なホストはクラスタの脇に自分で描きます。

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

`on_zoom_change` は `Option<EventHandler<u32>>` で、シグナルが書き込まれた **あとに**、制限済みの新しい値で発火します。3 つのハンドラーすべてから呼ばれるので、ホストはそれを自分のモデルにミラーできます。コンポーネントはなお自前のコピーを保持します（プロップは種であり、制御された値ではありません）。したがって `zoom` に書き戻すホストは、コンポーネントが再マウントされるまで内部のシグナルが勝つと期待すべきです。

`class` はコンテナのクラス一覧の `hk-zoom-controls` のあとに追加されます。`style` プロップはありません。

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

## ソースの注記 — 移行が引き継いではいけないもの

- **書き戻しの経路のない種プロップ。** `zoom` は `use_signal` を一度初期化するだけで、プロップが変わっても何も再同期しません。カメラを所有するホストはこのコンポーネントを追従させられません。置き換えが無状態で書かれた構造的な理由がこれです。
- **リセットは帯を無視します。** `handle_reset` は `min_zoom > 100` や `max_zoom < 100` でも無条件に `100` を書き込むので、リセットが 2 つのステップボタンが強制する範囲の外に着地し得ます。
- **`show_slider` は何もしません**（上記のとおり）。

これらはいずれも新しいコードで回避すべきバグではなく、[ZoomToolbar](./zoom-toolbar.md) を優先する理由です。

<!-- api:start -->
## API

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

- 3 つのボタンはネイティブの button 要素です。ズームアウトとズームインのボタンには **アクセシブルな名前がありません**。中身はアイコンだけで、リセットボタンの唯一のテキストは `title="Reset to 100%"` で、ブラウザーがそれをフォールバックの名前として使います。スクリーンリーダーの利用者は「button, button, Reset to 100%」と聞くので、クラスタのラッパーに `aria-label` を付けるか、各ボタンを自前のラベル付きコントロールで包んでください。
- アイコンは 18px の `Icon { icon: MdiIcon::Minus | MagnifyPlus | Magnify }` です。`aria-hidden` は付いていないので、スクリーンリーダーはインライン SVG の上で止まるかもしれません。アイコンセットは自前のタイトルテキストを加えません。
- 表示は黙って変わります。`role="status"` もライブ領域もないので、ズームインを 2 回押したキーボード利用者は何も聞こえません。新しいレベルは見えるだけです。
- `disabled` はネイティブなので、限界はボタンをその場で灰色にするのではなく、タブ順から外します。

## 関連コンポーネント

- [ZoomToolbar](./zoom-toolbar.md) — 標準の Vue クラスタの無状態のミラー。新しいサーフェスでこのコンポーネントの置き換えになります。
