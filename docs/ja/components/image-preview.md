---
title: Image Preview イメージプレビュー
icon: images
component:
  layer: layer2
  group: fields
  order: 130
  vue: HkImagePreview
  rust: ImagePreview
---

# Image Preview

`HkImagePreview` は 3 つの状態を内蔵したサムネイルのタイルです。画像の読み込み中はシマーとスピナーのプレースホルダー、読み込めたら画像そのもの、失敗したら再試行ボタン付きの壊れた画像のパネルです。`zoomable`（デフォルトでオン）ではタイルがフルサイズの表示を開くボタンになり、拡大の手段はピクセルが実際に表示されて初めてタイル全体に付きます。

- サムネイルが失敗しうるあらゆる場所で使います。リモートの URL、ユーザーのアップロード、テーマの壁紙などです。壊れた画像が空の箱ではなく正直なパネルに劣化します。
- レイアウトの一部にすぎない画像（アバター、ロゴ）には [HkImage](./image.md) を、ギャラリーの上のウィンドウ全体のビューアには [HkImageLightbox](./image-lightbox.md) を使ってください。
- Vue はタイルの中に独自のライトボックスを同梱しますが、Rust のミラーは要求を報告するだけです。下の `[D]` の注記を参照してください。

## インポート

```tsx
import { HkImagePreview, type ImagePreviewObjectFit } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ImagePreview, ImagePreviewStatus, ImagePreviewObjectFit
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust の形式は通常の関数 `ImagePreview(ImagePreviewProps { … })` です。`rsx!` の中ではどのプロップも省略できます。ここでは `src` と `alt` のデフォルトが空文字列です。Rust のプロップは引数なしで構築できねばならないためです（Vue は `src` を必須と宣言しています）。

`[D]` Rust では状態が制御されます。Vue は `status` と再試行の `attempt` を ref に保ちますが、tairitsu 0.5.22 にはコンポーネントのインスタンスごとの状態がないので、ミラーは `status: ImagePreviewStatus` をプロップとして取り、画像自身の `load` / `error` イベントを `on_load` / `on_error` を通じて報告し、ホストがそれを切り替えます。

読み込み中、読み込み済み、エラー

初期状態は `loading` です。`<img>` はマウントされますが `.is-pending`（淡色）で印付けられ、オーバーレイはスタイルシートが描くスケルトンの上に小さなスピナーを表示します。`load` でタイルは `loaded` に移ります。pending のクラスが外れ、`zoomable` がオンならタイルは `role="button"` と `tabindex="0"` を持ちます。`error` では `<img>` がツリーから完全に取り除かれるので、再試行は壊れた要素の再生になりません。壊れた画像のグリフ、ローカライズされた「Couldn't load image」の文言、ghost の再試行ボタンがそれを置き換え、`error` の emit は失敗ごとに 1 度発火します。

`ratio` はタイルの形を決める CSS の `aspect-ratio` の値（デフォルトは `16 / 9`）で、`objectFit` は `cover`（デフォルト）か `contain` です。`src` が変わると状態は `loading` に戻り、`zoomable` が偽のタイルは決してボタンにならず、何も開きません。

```hikari tsx
import { HkImagePreview } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "12px", maxWidth: "560px" };

export default () => (
  <div style={row}>
    <HkImagePreview
      src="https://picsum.photos/seed/atlas/640/360"
      alt="Atlas cover"
      ratio="16 / 9"
      onError={() => {}}
      onOpen={() => {}}
    />
    <HkImagePreview
      src="https://picsum.photos/seed/atlas/640/360"
      alt="Contained, not zoomable"
      ratio="1 / 1"
      objectFit="contain"
      zoomable={false}
    />
    <HkImagePreview src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" alt="One transparent pixel" ratio="4 / 3" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;grid-template-columns:repeat(3,1fr);gap:12px;max-width:560px",
        ImagePreview {
            src: "https://picsum.photos/seed/atlas/640/360".to_string(),
            alt: "Atlas cover".to_string(),
            status: ImagePreviewStatus::Loaded,
        }
        ImagePreview {
            src: "https://picsum.photos/seed/atlas/640/360".to_string(),
            alt: "Contained, not zoomable".to_string(),
            ratio: "1 / 1".to_string(),
            object_fit: ImagePreviewObjectFit::Contain,
            zoomable: false,
            status: ImagePreviewStatus::Loaded,
        }
        ImagePreview {
            src: String::new(),
            alt: "Broken source".to_string(),
            ratio: "4 / 3".to_string(),
            status: ImagePreviewStatus::Error,
        }
    }
}
```

Rust のカードは渡されたプロップから描かれます。最初の 2 つは `Loaded`（1 つ目はボタンでもあり、2 つ目はそうではありません）、3 つ目は `Error` で `<img>` をまったく伴わない再試行のパネルを示します。描画中は何も取得されず、ハンドラーも実行されません。まさにそれがスナップショットを決定論的にしています。

再試行と再読み込みの経路

Vue では再試行が状態を `loading` に戻し、内部の `attempt` カウンターを進めます。`<img>` のキーは `src` とそのカウンターなので、破棄されて作り直され、ブラウザはキャッシュされた失敗を再生するのではなく URL を再要求します。この点は重要です。一時的なネットワーク障害の後の再試行が動くのは、要素が新しいからです。

`[D]` tairitsu にはその再生成を強制するキー付きの子の差分がないので、ミラーは `attempt` をプロップとして受け取り、URL に `hk-retry` のクエリパラメーターを付加します。同じ「実際にもう一度取得する」意図で、DOM 上で見えます。不透明な URL（`data:`、`blob:`、裸の `#` のフラグメント）はクエリを運べずそのままなので、データ URL はこの経路では再試行できません。`on_retry` が押下を報告し、ホストが `attempt` を進めて `status` を `loading` に戻します。

```hikari rust
rsx! {
    div { style: "display:grid;grid-template-columns:repeat(2,1fr);gap:12px;max-width:420px",
        ImagePreview {
            src: "https://picsum.photos/seed/atlas/640/360".to_string(),
            alt: "First attempt".to_string(),
            status: ImagePreviewStatus::Loaded,
            attempt: 0,
        }
        ImagePreview {
            src: "https://picsum.photos/seed/atlas/640/360".to_string(),
            alt: "Retried".to_string(),
            status: ImagePreviewStatus::Error,
            attempt: 2,
        }
    }
}
```

2 つ目のタイルはエラーのパネルを示し、*要求するはず* の URL は `src` に `&hk-retry=2` を加えたものです。エラーの状態は `<img>` を隠すので、このパラメーターはホストが `status` を戻して初めて見えます。`ratio` は素の CSS の値として渡され、空ならスタイル属性ごと省かれます（Vue は `aspect-ratio: ""` に対する宣言を描画しません）。

インタラクション

読み込み済みでズーム可能なタイルをクリックすると、Vue が同梱のライトボックスを開き `open` を emit します。Enter と Space もキーボードから同じことを行い、どちらも先に `preventDefault` を呼びます。下のカードはズームの状態を親に保つので、emit が見えます。タイル自身は問い合わせるだけです。

```hikari tsx
import { HkImagePreview } from "@celestia-island/hikari";
import { ref } from "vue";

const opened = ref(0);

export default () => (
  <div style={{ display: "grid", gap: "12px", maxWidth: "420px" }}>
    <HkImagePreview
      src="https://picsum.photos/seed/atlas/640/360"
      alt="Atlas cover"
      ratio="16 / 9"
      onOpen={() => { opened.value += 1; }}
      onError={() => {}}
    />
    <p style={{ margin: 0, fontSize: "12px" }}>Opened {opened.value} time(s) — click the tile, or focus it and press Enter.</p>
  </div>
);
```

`[D]` Rust のタイルはライトボックスをマウントしません。ミラーは Vue がタイルの隣に保つ `lightboxOpen` の状態を所有できないからです。ガードされた 2 つの経路（クリックと Enter/Space、それぞれ `zoomable && status == Loaded` で条件付けられます）は `on_open` を通じて報告し、あなたのホストが独自の `open` で [HkImageLightbox](./image-lightbox.md) をマウントします。タイル自身の飾り（カーソル、`role`、`tabindex`、`aria-label`、フォーカスリング）は変わりません。

## アクセシビリティ

- タイルは実際に拡大できるときに初めてボタンになります。`role="button"`、`tabindex="0"`、i18n キー `hikari::imagePreview.enlarge`（「View larger」）からのアクセシブル名は、`loaded` かつ `zoomable` がオンの状態で存在し、それ以外ではありません。Rust のミラーも同じガードからそれらを emit するので、`zoomable: false` のタイルはロールもタブ停止点も名前も残しません。
- Enter と Space はタイルで明示的に扱われ、どちらも開く前に `preventDefault` を呼ぶので、ブラウザが Space でスクロールすることもありません。
- `alt` は画像のテキストの代替で、意味のあるものである必要があります。タイルの名前は「View larger」のラベルですが、中の `<img>` は支援技術のために依然として `alt` を運びます。空の `alt` は画像を装飾扱いにし、ボタンの名前だけを残します。
- 状態の変化は目に見えますが、読み上げられません。スピナーとエラーのパネルは `aria-live` を持たないので、読み込みの失敗はユーザーがすでにタイルを探っているときしか通知されません。失敗が重要なら自分で通知してください（トーストやステータス行）。
- 再試行はタイルの中の本物のボタンです。タイルがエラーの状態を示した時点で Tab から到達でき、その時点でタイル自体はもうボタンではありません。

## 関連コンポーネント

- [HkImage](./image.md) — 所有すべき読み込み中やエラーの飾りがないときの、素の画像要素です。
- [HkImageLightbox](./image-lightbox.md) — Rust のタイルが `on_open` を渡すフルサイズのビューアです。
- [HkFileField](./file-field.md) — イメージプレビューが示すファイルを選ぶフィールドです。
- [HkSkeleton](./skeleton.md) — 読み込み中の状態の背後にあるプレースホルダーのプリミティブです。
- [HkSpinner](./spinner.md) — 読み込み中のオーバーレイが描く小さなインジケーターです。
- [HkSliderField](./slider-field.md) — プレビューが編集可能な値の隣にあるときの、フィールドファミリーの生きた行です。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `src` | `String` | — | ✓ |
| `alt` | `String` | `""` | — |
| `ratio` | `String` | `"16 / 9"` | — |
| `zoomable` | `Boolean` | `true` | — |
| `objectFit` | `String as PropType<ImagePreviewObjectFit>` | `"cover"` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `open` | — |
| `error` | — |

### Rust

**プロップ** — `ImagePreview`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `src` | `String` | `""` | Image URL (Vue: `src`, required there; empty string = unset). |
| `alt` | `String` | `""` | Alternate text (Vue default `""`). |
| `ratio` | `String` | `IMAGE_PREVIEW_DEFAULT_RATIO.to_string()` | CSS aspect-ratio value shaping the tile (Vue default `"16 / 9"`). |
| `zoomable` | `bool` | `true` | Click / Enter / Space open the enlarge affordance (Vue default true). |
| `object_fit` | `ImagePreviewObjectFit` | `ImagePreviewObjectFit::Cover` | `object-fit` for the thumbnail (Vue default `cover`). |
| `status` | `ImagePreviewStatus` | `ImagePreviewStatus::Loading` | Load state (Vue's internal `status` ref; controlled here). |
| `attempt` | `u32` | `0` | Retry counter (&#91;D&#93; reload channel): 0 requests `src` verbatim, later values append a `hk-retry` query parameter. |
| `class` | `String` | `""` | Host class appended after the `.hk-image-preview*` family. |
| `on_load` | `Option<EventHandler<()>>` | `None` | The image finished loading (the host flips `status` to loaded). |
| `on_error` | `Option<EventHandler<()>>` | `None` | The image failed (the host flips `status` to error). |
| `on_retry` | `Option<EventHandler<()>>` | `None` | Retry pressed (the host resets `status` and bumps `attempt`). |
| `on_open` | `Option<EventHandler<()>>` | `None` | The tile asked to enlarge (Vue's `open` emit; the host mounts the lightbox — see the header's &#91;D&#93;). |

<!-- api:end -->
- [HkFilePickerField](./file-picker-field.md) — 同じ両面の面を持つ、フィールドファミリーの兄弟ページです。
- [HkFileBrowserDialog](./file-browser-dialog.md) — 同じ両面の面を持つ、フィールドファミリーの兄弟ページです。
