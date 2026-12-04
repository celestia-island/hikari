---
title: ImageLightbox イメージライトボックス
icon: expand
component:
  layer: layer2
  group: dialogs
  order: 70
  vue: HkImageLightbox
  rust: ImageLightbox
---

# ImageLightbox

`HkImageLightbox` は 1 枚の画像のための没入型フルスクリーンビューアです。サムネイルのクリックで拡大した先の面にあたります。標準的な部品だけで組まれた「特殊なモーダル」で、[Modal](./modal.md) の枠を `closable: false` で開き、ウィンドウを満たすステージの上に画像ビューアとフローティングの閉じるチップを載せています。

- ユーザーが画像そのものを見たいと求めたときに使います。レイアウトを超えてズームする、スクリーンショットの周りをパンする、といった操作です。1 つの項目ではなくアプリ全体に共通する画像なら、[Modal](./modal.md) のほうが明示的な置き場所です。なぜ画像がそこにあるのかを語ってくれます。
- 中のビューアがカメラを所有し、このページが扱うのは枠、その飾り、そして取り消しの契約だけです。
- Rust の `ImageLightbox` は同じ枠のコンポーネント版で、**その場で**描画します。スナップショットは開いた状態を静的に描き、カメラは内部状態ではなく制御された `viewer` プロップの構造体です。

## インポート

```tsx
import { HkImageLightbox } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ImageLightbox
use hikari_components::prelude::*; // ImageLightboxProps, ImageViewerProps, rsx!, VNode, EventHandler
```

Rust の形式は通常の関数 `ImageLightbox(ImageLightboxProps { … })` です。`rsx!` の中ではどのプロップも省略でき、`open` はデフォルトで `false` になり、閉じたライトボックスは何も描画しません。

開いた状態と、2 つの取り消し経路

Vue での状態は `modelValue` だけです（Rust では `open`）。✕ のチップが `update:modelValue` を `false` で emit し、他のものは emit しません。[Modal](./modal.md) と違い枠は `closable={false}` で開かれるので、マスクと枠自身の Escape ハンドラーは不活性です。画像の周りの暗い領域を誤って叩いても、ビューアが閉じられることはありません。

Vue はそれに、`modelValue` が真のあいだ設置され、閉じるときとアンマウント時に取り除かれる `window` レベルの `keydown` リスナーを組み合わせます。動作の前に `event.defaultPrevented` を読むので、すでに Escape を消費した入れ子のコントロールはそのまま優先されます。[Modal](./modal.md) が説明しているのと同じ優先規則です。

**[D]** Rust の形式にはページ全体に掛かるリスナーがまったくありません。プラットフォーム層が公開するのは要素スコープのリスナーだけで、ウィンドウレベルのものを撤回するアンマウントのフックもないためです。したがって `on_close` が運ぶのは ✕ だけであり、Rust のホストは自身の面で Escape からの閉じる処理を行います。

```hikari tsx
import { HkImageLightbox } from "@celestia-island/hikari";

export default () => (
  <HkImageLightbox
    modelValue
    src="/media/screenshot-wide.svg"
    alt="Settings panel with the theme picker open"
    onUpdate:modelValue={() => {}}
  />
);
```

```hikari rust
rsx! {
    ImageLightbox {
        open: true,
        src: "/media/screenshot-wide.svg".to_string(),
        alt: "Settings panel with the theme picker open".to_string(),
    }
}
```

どちらのカードも開いた枠を静的に描きます。スナップショットは閉じる経路を決して実行しないので、✕ のチップはそこに描かれるだけです。TSX のカードではスナップショットの描画中は押下に何も応答しませんが、`onUpdate:modelValue` を `ref` に配線すれば（インタラクションの例を参照）、チップも Escape も閉じるようになります。

枠: 幅、没入レイアウト、閉じるチップ

枠は [Modal](./modal.md) で、`contentClass="hk-image-lightbox"`（Rust では `content_class`）、`width="min(96vw, 80rem)"`、タイトル行なし、`surfaceTitle` にローカライズされた「Image viewer」を設定します。ヘッダーのない面でもアクセシブル名は必要だからです。スタイルシートはモーダルの本文の連なりを純粋な flex に平坦化してステージがウィンドウを満たすようにし、ステージのクラス `hk-image-lightbox-stage` がビューアと閉じるチップを載せます。

チップは同時に 2 組のクラスを持ちます。共有の `.hk-window-close` の飾りと、ライトボックス独自の配置と色のクラス `hk-image-lightbox-close` です。その色は [IconButton](./icon-button.md)（32px、ghost）から来ており、グリフは 16px の `close` です。（存在しない）ヘッダーには ✕ がありません。モーダルが閉じられない形だからです。

**[D]** Rust の形式は `class` の継ぎ目を受け付けません。没入用の飾りのクラスはモーダルの枠に載せる必要があり、Vue もそれをハードコードしているので、スタイルの変更はスタイルシート自身の変数か、入れ子の `viewer` プロップを通じてのみ行い、ホストのクラスを通じては行いません。

```hikari tsx
import { HkImageLightbox } from "@celestia-island/hikari";

export default () => (
  <HkImageLightbox
    modelValue
    src="/media/chart-quarterly.svg"
    alt="Quarterly revenue by region"
    onUpdate:modelValue={() => {}}
  />
);
```

```hikari rust
rsx! {
    ImageLightbox {
        open: true,
        src: "/media/chart-quarterly.svg".to_string(),
        alt: "Quarterly revenue by region".to_string(),
    }
}
```

枠はどちらのカードでも同一です。フルスクリーンの暗いステージに画像が収まり、閉じるチップが上端のインライン方向の終端付近に浮いています。その中でカメラが何をするかは次の節で扱います。

枠の下のビューアと、カメラの所有者

Vue は `<HImageViewer src alt />` をハードコードし、カメラはビューアに任せます。ズーム、パン、読み込みの状態はその内部にあります。Rust のミラーにはそれができません。このリリースのコンポーネントはインスタンスごとの状態を持たないためです。そこで `ImageViewerProps` は**制御されたプロップ**として受け渡されます。`ImageLightboxProps.viewer` がカメラ（`scale`、オフセット、ドラッグ中フラグ）、読み込みのフラグ、ジェスチャーの受け渡しを担い、ライトボックスは独自の `src` / `alt` を上から注入してビューアをマウントします。入れ子の構造体に古いパスが残っていても、ライトボックスが唯一の画像源であり続けるためです。

これはミラーが自分で画像を再読み込みできないことも意味します。`viewer.loading` はデフォルトで `true`（Vue の読み込み前の状態）なので、スピナーを消したいホストは `viewer: ImageViewerProps { loading: false, ..Default::default() }` と書きます。スナップショットはプロップが記述する状態をそのまま示します。上の最初のカードは読み込み前、下のカードは読み込み済みでズームされた画像です。

```hikari tsx
import { HkImageLightbox } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);

export default () => (
  <div>
    <button type="button" onClick={() => { open.value = true; }}>Open viewer</button>
    <HkImageLightbox
      modelValue={open.value}
      src="/media/floor-plan.svg"
      alt="Floor plan of the second storey"
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    ImageLightbox {
        open: true,
        src: "/media/floor-plan.svg".to_string(),
        alt: "Floor plan of the second storey".to_string(),
        viewer: ImageViewerProps {
            loading: false,
            ..Default::default()
        },
    }
}
```

TSX のカードは本物のビューアを開きます（「Open viewer」を押すと開き、✕ か Escape で閉じます）。そのビューアは画像を自分で読み込み、ズームを所有します。Rust のカードは同じ枠を読み込み済みの状態で宣言し、カメラは静止時のフィットに置いたままです。ビューア自身のプロップの面（カメラ、オフセット、読み込みフラグ）は `packages/components/src/display/image_viewer.rs` で文書化されています。

インタラクション

インタラクティブな例は開閉フラグを `ref` に保ちます。`update:modelValue` がコンポーネントから出る唯一の経路なので、画像を画面に出すかどうかは常にホストが決めます。このカードの Rust 側は上記の宣言的な形です。スナップショットはハンドラーを実行しません。

```hikari tsx
import { HkImageLightbox } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const open = ref(false);
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <button type="button" onClick={() => { open.value = true; }}>Enlarge</button>
    <span>Click the ✕ or press Escape to return.</span>
    <HkImageLightbox
      modelValue={open.value}
      src="/media/poster.svg"
      alt="Launch poster"
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `src` | `String` | — | ✓ |
| `alt` | `String` | `""` | — |
| `modelValue` | `Boolean` | — | ✓ |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:modelValue` | `boolean` |

### Rust

**プロップ** — `ImageLightbox`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `src` | `String` | `""` | Image URL (Vue: `src`, required there; empty string = unset). |
| `alt` | `String` | `""` | Alternate text (Vue default `""`). |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `viewer` | `ImageViewerProps` | `Default::default()` | The bundled viewer's props (camera, load flags, gesture pass-throughs). |
| `on_close` | `Option<EventHandler<()>>` | `None` | The user asked to close (✕). |

<!-- api:end -->

## アクセシビリティ

- 枠は `role="dialog"` と `aria-modal="true"` を持ち、その `aria-label` はローカライズされた「Image viewer」です（Vue では `surfaceTitle`、Rust でも同じ文字列）。ライトボックスには表示されるタイトルがないので、このラベルが唯一の名前です。
- 閉じるチップは `aria-label` が「Close」（ローカライズ済み）の本物のボタンです。枠の中でキーボードから到達できる唯一の動詞で、フォーカスリングは [IconButton](./icon-button.md) が与えます。
- マスクは作り上不活性です。`closable={false}` なので取り消しの経路ではなく、画像の周りのポインターのタップはキーボードのユーザーにもポインターのユーザーにも何もしません。
- Tab のフォーカスは開くと枠の中へ移り、閉じると開いた要素へ戻ります。これは [Modal](./modal.md) のフォーカストラップであり、このコンポーネント自身のコードではありません。Rust にはトラップもフォーカス管理もなく、ホストがフォーカスを置き、復元します。
- `alt` は Vue では必須で、Rust ではデフォルトが `""` です。目で見る読者が画像から受け取るはずの一文を渡してください。空の `alt` が正しいのは純粋に装飾的な画像だけであり、サムネイルから直接開くライトボックスには通常、そのサムネイル自身の alt テキストを再利用するものがあります。

## 関連コンポーネント

- [Modal](./modal.md) — この面が乗る枠で、フォーカストラップと z 帯を備えます。
- [Image](./image.md) — インラインの画像で、ビューア自身のプロップへの入口です。
- [IconButton](./icon-button.md) — 閉じるチップの飾りと色です。
- [Drawer](./drawer.md) — ビューアがページを覆うべきでないときの、端に固定する代替手段です。
