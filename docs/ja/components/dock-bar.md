---
title: DockBar ドックバー
icon: dock
component:
  layer: layer2
  group: scroll-layout
  order: 80
  vue: HkDockBar
  rust: DockBar
---

# DockBar

`HkDockBar` は唯一のドックのコンテナです。ページの端や角に寄り添うすべての浮く面——下部中央のクルーズドック、角のステップページャー、浮くチャットバー、ネームプレートのピル——がその中身をこのコンテナの中にマウントし、ページはスロットを供給するだけです。1 つのクローム（面、ぼかし、縁、角丸）なので、どのドックも自前の背景、影、端の隙間を再宣言する必要がありません。

- スクロール領域の**内側**に住むドックは、このコンポーネントではなくスクロールコンテナのドックのスロット——[HkScrollContainer](./scroll-container.md) の `dockTop` / `dockBottom`——に属します。こちらが運ぶのはページやキャンバスの上に浮くドックです。
- 端の隙間は 1 つの CSS カスタムプロパティのファミリーなので、より大きい隙間が欲しいホストは `gap`（Vue）を渡すか、祖先に `--hk-dock-gap` / `--hk-dock-gap-<edge>` を設定します（どちらの形でも）。JS の中で CSS の長さを読むものは何もありません。
- ドックの中の内容は普通のマークアップです。[HkButton](./button.md) の行、[HkIconButton](./icon-button.md) の塊、アクションがドックするのではなく浮くべきときは [HkFab](./fab.md) です。

## インポート

```tsx
import { HkDockBar, type HkDockBarAnchor, type HkDockBarSurface } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DockBar, DockBarAnchor, DockBarSurface
use hikari_components::prelude::*; // rsx!, VNode
```

Rust の形は通常の関数 `DockBar(DockBarProps { … })` です。`rsx!` の中ではどのプロップも省略できます。省略された `anchor` は `Page`、省略された `surface` は `Glass` で、Vue のデフォルトとまったく同じです。Rust のミラーには文書化された差分が 1 つあります。`gap` プロップを受け取らないので、デフォルトでない隙間が必要なホストは代わりに祖先のラッパーにカスタムプロパティを設定します（後述）。

## アンカー

`anchor` はドックを運ぶ平面を選びます。コンパスはどちらの側でも同じです。`page`（デフォルト、南の端）と `bottom` は同一の幾何で、`top` は北の端、`left` / `right` は縦の端の中点、4 つの角は両方の端に取り付きます。そして `plane` だけが異色です。それは**フローの中**にあり、すでに配置を所有しているホスト（固定のフッターの帯）が、面を中央に寄せて下の隙間で持ち上げるだけを望むときのためです。

アンカーされた形は最も近い配置済みの祖先に対して `position: absolute` になり、アンカーのボックス自体はポインターのイベントに透明（`pointer-events: none`）なので、下のキャンバスは自分のジェスチャーを保てます。それを受け取るのは内側の `.hk-dock-bar-surface` です。ステージには配置されたサイズのあるボックスを与えてください。そうでないと絶対配置のドックがページへ逃げてビューポートの端に着地します。

```hikari tsx
import { HkDockBar, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { position: "relative", height: "240px", borderRadius: "12px", background: "#eef2f7" };
const corner: CSSProperties = { position: "relative", height: "220px", borderRadius: "12px", background: "#eef2f7" };

export default () => (
  <div style={{ display: "grid", gap: "16px", maxWidth: "520px" }}>
    <div style={stage}>
      <HkDockBar anchor="bottom">
        <HkButton size="sm">Board now</HkButton>
      </HkDockBar>
    </div>
    <div style={corner}>
      <HkDockBar anchor="top-left">
        <span style={{ fontSize: "12px" }}>HUD</span>
      </HkDockBar>
      <HkDockBar anchor="bottom-right">
        <span style={{ fontSize: "12px" }}>1 / 4</span>
      </HkDockBar>
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:520px",
        div { style: "position:relative;height:240px;border-radius:12px;background:#eef2f7",
            DockBar { anchor: DockBarAnchor::Bottom,
                Button { size: ButtonSize::Sm, "Board now" }
            }
        }
        div { style: "position:relative;height:220px;border-radius:12px;background:#eef2f7",
            DockBar { anchor: DockBarAnchor::TopLeft,
                span { style: "font-size:12px", "HUD" }
            }
            DockBar { anchor: DockBarAnchor::BottomRight,
                span { style: "font-size:12px", "1 / 4" }
            }
        }
    }
}
```

## 面

`surface` はパネルの仕上げです。`glass`（デフォルト）は背景のぼかしを持つ半透明の面、`solid` はぼかしのない不透明な面で、これは動くキャンバスのために存在します。ドックの下の WebGL のシーンが、さもなければ毎フレーム背景を再サンプリングするからです。トークンは `data-surface` としてルートに着地し、シートが両方の仕上げの唯一の真実の源です。

```hikari tsx
import { HkDockBar, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { position: "relative", height: "240px", borderRadius: "12px", background: "#eef2f7" };

export default () => (
  <div style={{ display: "grid", gap: "16px", maxWidth: "480px" }}>
    <div style={stage}>
      <HkDockBar anchor="bottom" surface="glass">
        <HkButton size="sm" variant="secondary">Glass over a canvas</HkButton>
      </HkDockBar>
    </div>
    <div style={stage}>
      <HkDockBar anchor="bottom" surface="solid">
        <HkButton size="sm" variant="secondary">Solid over a video</HkButton>
      </HkDockBar>
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:480px",
        div { style: "position:relative;height:240px;border-radius:12px;background:#eef2f7",
            DockBar { anchor: DockBarAnchor::Bottom, surface: DockBarSurface::Glass,
                Button { size: ButtonSize::Sm, variant: ButtonVariant::Secondary, "Glass over a canvas" }
            }
        }
        div { style: "position:relative;height:240px;border-radius:12px;background:#eef2f7",
            DockBar { anchor: DockBarAnchor::Bottom, surface: DockBarSurface::Solid,
                Button { size: ButtonSize::Sm, variant: ButtonVariant::Secondary, "Solid over a video" }
            }
        }
    }
}
```

## サイズと端の隙間

`width`、`maxWidth`、`maxHeight`、`padding` は CSS の値の文字列で、`--dock-width`、`--dock-max-width`、`--dock-max-height`、`--dock-padding` のカスタムプロパティとして面に書き込まれます。どれも設定しなければ面は中身に合わせて縮みます。`gap` はドックが寄り添う端からの静止した内側の余白で、`--hk-dock-gap` としてインラインで書かれます。端ごとに `--hk-dock-gap-<edge>` → `--hk-dock-inset` → 基盤のデフォルト 16px の順で解決されるので、設定しなければホストのリズムをそのまま継承します。

`plane` のアンカーはサイズのプロップを見るのに自然な場所です。コンテナが配置するのは面だけだからです。Rust のミラーも同じ 4 つのサイズのプロップを運び `gap` はないので、下のサンプルは隙間を包む要素に与えています。

```hikari tsx
import { HkDockBar, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const plane: CSSProperties = { display: "grid", gap: "16px", maxWidth: "440px" };

export default () => (
  <div style={plane}>
    <HkDockBar anchor="plane" width="320px" padding="6px 12px">
      <HkButton size="sm">Sized surface</HkButton>
    </HkDockBar>
    <HkDockBar anchor="plane" gap="2rem" maxWidth="320px">
      <HkButton size="sm" variant="secondary">Wider gap</HkButton>
    </HkDockBar>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:440px",
        DockBar {
            anchor: DockBarAnchor::Plane,
            width: Some("320px".to_string()),
            padding: Some("6px 12px".to_string()),
            Button { size: ButtonSize::Sm, "Sized surface" }
        }
        div { style: "--hk-dock-gap: 2rem",
            DockBar {
                anchor: DockBarAnchor::Plane,
                max_width: Some("320px".to_string()),
                Button { size: ButtonSize::Sm, variant: ButtonVariant::Secondary, "Wider gap" }
            }
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `anchor` | `String as PropType<HkDockBarAnchor>` | `"page"` | — |
| `surface` | `String as PropType<HkDockBarSurface>` | `"glass"` | — |
| `width` | `String` | `undefined` | — |
| `maxWidth` | `String` | `undefined` | — |
| `maxHeight` | `String` | `undefined` | — |
| `padding` | `String` | `undefined` | — |
| `gap` | `String` | `undefined` | — |

### Rust

**プロップ** — `DockBar`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `anchor` | `DockBarAnchor` | `DockBarAnchor::Page` | Which plane carries the dock (Vue default `page`). |
| `surface` | `DockBarSurface` | `DockBarSurface::Glass` | Surface finish: glass (blur) or solid (moving canvas). |
| `width` | `Option<String>` | `None` | CSS width of the surface (`--dock-width`); unset = shrink-wrap content. |
| `max_width` | `Option<String>` | `None` | CSS max-width of the surface (`--dock-max-width`). |
| `max_height` | `Option<String>` | `None` | CSS max-height of the surface (`--dock-max-height`; the vertical side anchors add their own viewport-aware default in the sheet). |
| `padding` | `Option<String>` | `None` | CSS padding override (`--dock-padding`; the sheet's shared chrome rhythm applies when unset). |
| `class` | `String` | `""` | Extra class appended to the root. |
| `children` | `Element` | `(empty)` | The dock's content (Vue: the default slot). |

<!-- api:end -->

## アクセシビリティ

- ドックはどちらの側でも素の `<section>` です。独自のランドマークのロールも `role` も `aria-*` もありません。`<section>` が `region` のランドマークになるのはホストが名付けたときだけなので、ランドマークの一覧から到達できるべきならドックに `aria-label` を与えてください（Vue はコンポーネントのルートの素の属性、Rust はホストがその周りを包む要素の `aria-label`）。タイトルを発明すると、もう一方の形にはない名前をツリーに入れることになります。
- インタラクティブな部分はドックではなく中身です。スロットの中のボタンは自前の名前とフォーカスの順序を保ち、ステータスの行だけを収めるドックはフォーカスの停止点を足しません。
- アンカーのボックスは面が auto の間 `pointer-events: none` なので、ポインターのユーザーがドックを「クリックで突き抜ける」ことはできません。キーボードのユーザーは文書の順で中身へ直接届きます。
- どちらの形も静止した距離にセーフエリアの内側の余白を足すので、ノッチのあるデバイスでもドックはシステムのバーの下に潜るのではなく隙間を保ちます。

## 関連コンポーネント

- [HkScrollContainer](./scroll-container.md) — スクロール領域の内側に住むドックを、その `dockTop` / `dockBottom` のスロットを通して所有します。
- [Fab](./fab.md) — 面がバーではなくボタンであるときの、単一のアンカーされたアクション。
- [Button](./button.md) — ドックのスロットの通常の中身。
- [IconButton](./icon-button.md) — ドックの末尾の塊を組み立てる、コンパクトな行。
