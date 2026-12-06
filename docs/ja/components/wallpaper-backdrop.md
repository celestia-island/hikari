---
title: 壁紙バックドロップ
icon: wallpaper
component:
  layer: layer3
  group: window-desktop
  order: 370
  vue: HkWallpaperBackdrop
  rust: WallpaperBackdrop
---

# WallpaperBackdrop

`HkWallpaperBackdrop` は壁紙機能のうち**ページを覆う面**です。`z-index: -1` を持つ、ビューポートの大きさで固定された 1 枚の層と、その中に 1 枚のアート層（`<img>`、`<video>`、または `<canvas>`）を持ち、どれになるかは壁紙の状態で決まります。`HkThemeDecor` の `backdrop` スロットに登録される設計で、これによりホストはコンポーネントをすべてのレイアウトに配線しなくてもテーマ付きの壁紙を得られます。

- **ルートは無地の土台**です。`rgb(var(--color-background))` で塗り、「無地」がこれまでも意味してきたとおり、壁紙の色ではなくページの背景が透けて見えます。画像・動画・パイプラインのモードはその上に自分の層をマウントします。
- ページ全体に関わるものはすべてホスト側に残ります。`body { background-image }`、ページの色調スクリム、`html[data-wallpaper-art]` はこのコンポーネントが書きません。代わりに自分のルートに `data-hk-wallpaper-art="true"` を公開し、ホストはそれを見てスクリムの表示を切り替えます。
- 役割の異なる装飾的なテーマウィジェットは [ThemeDecor](./theme-decor.md)、ページ全体のブランドを掲げる状態は [Splash](./splash.md) です。

## インポート

```tsx
import {
  HkWallpaperBackdrop,
  HkThemeDecor,
  registerThemeDecor,
  type HkWallpaperBackdropMode,
} from "@celestia-island/hikari";
```

```rust
use hikari_components::*;
use hikari_components::prelude::*; // WallpaperBackdropProps, rsx!, VNode
use hikari_components::theme::{WallpaperBackdrop, WallpaperSourceKind};
```

Rust の `WallpaperBackdrop` は **`theme::`** の中にあり、クレートの glob には入りません。このツリーに対して 4 とおりの書き方をコンパイルしてみました。

| 書き方 | 結果 |
| --- | --- |
| クレート・プレリュードの glob だけを伴う `rsx! { WallpaperBackdrop { … } }` | **失敗** — `E0425: cannot find function, tuple struct or tuple variant \`WallpaperBackdrop\` in this scope`（`WallpaperSourceKind` については `E0433`） |
| `rsx! { theme::WallpaperBackdrop { … } }` | **失敗** — `error: unexpected token` |
| `use hikari_components::theme::WallpaperBackdrop;` の後に裸のタグ | **コンパイル成功** |
| `use hikari_components::theme::wallpaper_backdrop::{WallpaperBackdrop, WallpaperSourceKind};` の後に裸のタグ | **コンパイル成功** |

テーマのミラー用の `*Props` 構造体はプレリュードにあるので、名前付きインポートが覆うべきは関数と、それが取る列挙型だけです。

## モードのはしごと、その縮退の仕方

Vue 形式はすべてを `useWallpaper()` から導きます。Rust 形式は**制御型**で、同じ判断がプロップとして届くので、はしごは純粋で DOM なしにテストできます。要求されるモードは次の順です。

1. `isSolid` → **solid**。
2. パイプライン**かつ**プリセット id → **pipeline**。
3. 動画**かつ**空でないメディア URL → **video**。
4. 空でないメディア URL がある → **image**。
5. それ以外 → **solid**。

### 唯一の引き下がり

決まったモードにさらに 1 つの引き下がりが適用されます。**pipeline** の要求は、動きを減らす設定の下でも、アタッチに失敗した後でも、**solid** に縮退します。「空のキャンバス」になることはありません。Vue 側では動きを減らす設定はコンポーネント自身の `useMediaQuery` 購読であり（アタッチを引き下がらせることが実際に `onFrame` ループを止めます）、Rust 側ではどちらのゲートもプロップ（`reduce_motion`、`pipeline_stood_down`）です。

モードが決まっても、ルートは無地の土台を塗り続け、ゲート属性 `data-hk-wallpaper-art` は solid 以外のときに `"true"` になります。ホストのページスクリムはこれを見て切り替わります。

```hikari tsx
import { HkWallpaperBackdrop } from "@celestia-island/hikari";

const filler = { width: "320px", height: "180px" } as const;

export default () => (
  <div style={{ display: "grid", gap: "16px", width: "320px" }}>
    <div style={{ position: "relative", ...filler }}>
      <p style={{ margin: 0, fontSize: "12px" }}>Backdrop is a fixed layer, so this box only holds the label.</p>
    </div>
  </div>
);
```

```hikari rust
use hikari_components::theme::wallpaper_backdrop::{
    WallpaperBackdrop, WallpaperDisplaySettings, WallpaperEffect, WallpaperPosition,
    WallpaperPowerPreference, WallpaperScale, WallpaperSourceKind,
};

let display = WallpaperDisplaySettings {
    position: WallpaperPosition::Center,
    scale: WallpaperScale::Cover,
    effect: WallpaperEffect::Frosted,
    brightness: -8,
};
rsx! {
    div { style: "display:grid;gap:16px;width:480px",
        // Image: the renderer takes the img branch.
        WallpaperBackdrop {
            kind: WallpaperSourceKind::Image,
            media_url: Some("/wallpapers/island.webp".to_string()),
            display,
        }
        // Pipeline requested but stood down by the host: the solid floor
        // paints, and no canvas is left behind pretending to draw.
        WallpaperBackdrop {
            kind: WallpaperSourceKind::Pipeline,
            media_url: None,
            pipeline_preset: Some("aurora".to_string()),
            reduce_motion: false,
            pipeline_stood_down: true,
            display: WallpaperDisplaySettings::default(),
            power_preference: WallpaperPowerPreference::HighPerformance,
        }
        // Solid: the root is the whole surface.
        WallpaperBackdrop {
            kind: WallpaperSourceKind::Solid,
            media_url: None,
            pipeline_preset: None,
            reduce_motion: false,
            pipeline_stood_down: false,
            display: WallpaperDisplaySettings::default(),
            power_preference: WallpaperPowerPreference::HighPerformance,
        }
    }
}
```

上の TSX カードのプレビューがわざと空なのは、Vue のルートが `position: fixed; inset: 0; z-index: -1` で、ドキュメントのサンプルの中では箱の中ではなくページの背後に置かれるからです。これは契約であり、描画の不具合ではありません。下の「マウント」を参照してください。

## 表示設定、明るさ、パイプラインのキャンバス

`display` は `{ position, scale, effect, brightness }` です。`position` は `left` / `center` / `right`（出力されるスタイルでは `left center` などになります）、`scale` は `cover` / `stretch` / `contain`（`stretch` は `object-fit: fill` になります）、`effect` は `none` / `frosted` / `acrylic`、`brightness` は整数で `[-50, 50]` に丸められます。メディア層もキャンバスも同じ 1 つのフィルタービルダーを読むので、どの分岐でも見た目が揃います。

パイプラインのキャンバスはフィルターに加えて transform も受け取り、どちらの文字列も純粋な移植（JS の `toFixed` の整形も含む）なので、Vue と Rust の方向はバイト単位で同一のスタイル文字列を生成します。

**[D]** Rust のパイプライン分岐は**効力のないキャンバス**を描画します。ドライバーのアタッチには生きた canvas の ref と WebGL2 コンテキストが必要で、Rust の描画層はそれを公開していないため、`createSurface` のハンドシェイクはありません。ホストはドライバーを別経路でアタッチし、結果を `pipeline_stood_down` で報告します。`power_preference` はホスト自身のコンテキスト生成のために一緒に渡ります。Vue 側ではその役目を `createSurface` プロップが担い、ファクトリーがないこと自体も引き下がりの理由になります。

```hikari tsx
import { HkWallpaperBackdrop, HkThemeDecor, registerThemeDecor } from "@celestia-island/hikari";

// Registering on the wildcard theme is what a host does to get the shared
// wallpaper stack; hikari does NOT put this component on the built-in floor
// (the floor cannot be configured away, and a page-covering layer must be
// the host's own decision).
registerThemeDecor({ themeId: "*", slot: "backdrop", component: HkWallpaperBackdrop });

export default () => (
  <div style={{ display: "grid", gap: "12px", width: "360px" }}>
    <p style={{ margin: 0, fontSize: "12px" }}>
      Registered on the backdrop slot. The resolved layer is fixed to the viewport.
    </p>
    <div style={{ minHeight: "40px", borderTop: "1px solid rgb(var(--color-text) / 10%)" }}>
      <HkThemeDecor slot="backdrop" />
    </div>
  </div>
);
```

```hikari rust
use hikari_components::theme::wallpaper_backdrop::{
    WallpaperBackdrop, WallpaperDisplaySettings, WallpaperPowerPreference, WallpaperSourceKind,
};
use hikari_components::theme::theme_decor::{ThemeDecor, ThemeDecorRecord};

// The registry is the host's, on the Rust side: the same "*" / "backdrop"
// registration, as a record whose render builds the surface.
let registry = vec![ThemeDecorRecord {
    theme_id: "*".to_string(),
    slot: "backdrop".to_string(),
    builtin: false,
    declares_size: false,
    render: Callback::new(|_size: Option<String>| {
        rsx! {
            WallpaperBackdrop {
                kind: WallpaperSourceKind::Video,
                media_url: Some("/wallpapers/aurora.mp4".to_string()),
                pipeline_preset: None,
                reduce_motion: false,
                pipeline_stood_down: false,
                display: WallpaperDisplaySettings::default(),
                power_preference: WallpaperPowerPreference::LowPower,
            }
        }
    }),
}];
rsx! {
    div { style: "display:grid;gap:12px;width:360px",
        ThemeDecor {
            slot: "backdrop".to_string(),
            theme_id: "night".to_string(),
            registry,
            size: None,
        }
    }
}
```

## マウントと、ホストが持ちうる 2 つのインスタンス

Vue コンポーネントはすべての層を**自身のルートの中**に描画します。`document.body` への書き込みも、固定のグローバル id も、モジュールレベルの後片付けもありません。そのため 2 つのインスタンスは 2 つの独立した面になります。これは置き換え元の実装の意図的な修正で、そこでは 2 つのレイアウトが同じレンダラーをマウントし、グローバル id の一式と 1 つのシングルトンのパイプライン後片付けを共有していました。

`body` に追加しないことの代償は、ホストが**`position: fixed` の包含ブロックを作る祖先がない場所**に置かなければならないことです。その上に `transform`、`filter`、`will-change` のどれかがあると、層の基準が黙って変わります。アプリのツリーの最上位に置いてください。

```hikari tsx
import { HkWallpaperBackdrop } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "grid", gap: "8px", width: "360px" }}>
    <p style={{ margin: 0, fontSize: "12px" }}>
      Two surfaces side by side: each instance owns its own root. Because the
      root is fixed with z-index -1, both render behind this example rather
      than in it.
    </p>
    <HkWallpaperBackdrop />
    <HkWallpaperBackdrop />
  </div>
);
```

```hikari rust
use hikari_components::theme::wallpaper_backdrop::{
    WallpaperBackdrop, WallpaperDisplaySettings, WallpaperPowerPreference, WallpaperSourceKind,
};

rsx! {
    div { style: "display:grid;gap:8px;width:360px",
        WallpaperBackdrop {
            kind: WallpaperSourceKind::Solid,
            media_url: None,
            pipeline_preset: None,
            reduce_motion: false,
            pipeline_stood_down: false,
            display: WallpaperDisplaySettings::default(),
            power_preference: WallpaperPowerPreference::HighPerformance,
        }
        WallpaperBackdrop {
            kind: WallpaperSourceKind::Image,
            media_url: Some("/wallpapers/paper.webp".to_string()),
            pipeline_preset: None,
            reduce_motion: false,
            pipeline_stood_down: false,
            display: WallpaperDisplaySettings::default(),
            power_preference: WallpaperPowerPreference::HighPerformance,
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
| `powerPreference` | `String as PropType<WebGLPowerPreference>` | `"high-performance"` | — |
| `createSurface` | <code>Function as PropType&lt;HkWallpaperSurfaceFactory &#124; undefined&gt;</code> | `undefined` | — |

### Rust

**プロップ** — `WallpaperBackdrop`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `kind` | `WallpaperSourceKind` | `WallpaperSourceKind::Solid` | What the wallpaper state's source is (Vue: `isSolid` / `isPipeline` / `isVideo` from `useWallpaper()`). |
| `media_url` | `Option<String>` | `None` | The active media url (Vue: `mediaUrl`); empty = no media. |
| `pipeline_preset` | `Option<String>` | `None` | The resolved pipeline preset id (Vue: `pipelinePreset`). |
| `reduce_motion` | `bool` | `false` | The reduced-motion verdict (Vue: its own `useMediaQuery` subscription — see the header delta). |
| `pipeline_stood_down` | `bool` | `false` | The pipeline branch could not start (no WebGL2 / no driver / driver declined — the host reports the failed attach). |
| `display` | `WallpaperDisplaySettings` | `Default::default()` | The active wallpaper's display settings (Vue: `displaySettings`). |
| `power_preference` | `WallpaperPowerPreference` | `WallpaperPowerPreference::HighPerformance` | WebGL context attribute for the pipeline canvas (Vue default `"high-performance"`; consumed by the host's driver attach). |

<!-- api:end -->

## アクセシビリティ

- ルートは両側ともすべてのモードで `aria-hidden="true"` を持ち、`<img>` の層は `alt=""` も備えます。バックドロップは装飾であり、読み上げられることはありません。
- バックドロップの中にフォーカス可能なものも操作可能なものもないので、タブの停止点もポインターの対象も増やしません。動画の層は `muted`、`autoplay`、`playsinline`、`disablepictureinpicture` を備え、これがブラウザに自動再生を許させる条件です。
- 動きを減らす設定のゲートは実際に効いており、プロップを書くときにホストがそれを尊重しなければなりません。`prefers-reduced-motion` の利用者の下で `reduce_motion` を既定の `false` のままにする Rust ホストは、契約上決して存在してはならないアニメーション層を作ってしまいます。
- 層がページの背後にあるので、メディアのソースが壊れていても失敗していても、壊れて見えるのではなく見えません。無地の土台が常に後ろに控えているからです。

## 関連コンポーネント

- [ThemeDecor](./theme-decor.md) — このコンポーネントを登録する先となるスロットの解決役であり、テーマが背景とは何かを決める唯一の場所です。
