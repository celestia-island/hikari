---
title: 添付ストリップ
icon: paperclip
component:
  layer: layer2
  group: fields
  order: 140
  vue: HkAttachmentStrip
  rust: AttachmentStrip
---

# 添付ストリップ

`HkAttachmentStrip` は、入力欄の添付行を表示するための表示専用コンポーネントです。画像と動画はメディアタイル、それ以外のファイルはコンパクトなチップとして描画し、アップロード中は進捗オーバーレイを重ね、中央寄せの暗いスクリム動作行（プレビューの目 + 削除の X）を持ちます。動作行はホバー、キーボードフォーカス、またはクリック固定で現れます。

項目とアップロード状態はすべてホストが所有します。ストリップは渡されたリストを描画し、イベントで二つだけを要求します。`preview` は目の押下（項目が準備完了のときだけ）、`remove` は X の押下（常に）を通知します。アップロードも変更も削除もしません。

- 入力欄がファイルを受け取り、アップロード状態をホストが持つ場所——チャット、メール、レポートフォーム——で使うと、タイル行と進捗、動作が一つの標準部品に揃い、製品ごとに手描きの行を作らずに済みます。
- 読み込み・エラー状態を持つ単体の静止画像には [HkImagePreview](./image-preview.md)、プレビューが開く全画面ビューアーには [HkImageViewer](./image-viewer.md) を使います。
- 動作のための部品は [HkIconButton](./icon-button.md)、進捗リングは [HkProgressRing](./progress-ring.md) をそのまま使います。

## インポート

```tsx
import { HkAttachmentStrip, type HkAttachmentStripItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AttachmentStrip, AttachmentStripItem
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust 側は通常の関数 `AttachmentStrip(AttachmentStripProps { ... })` です。`rsx!` 内ではどの prop も省略でき、`items` の既定値は空のストリップなので、何も設定しなくても描画できます。

## はじめに

ホストの状態からリストを渡します。目は通知するだけで、プレビューの意味はホストが決めます。X は項目の id を通知し、削除したいホストが自分のリストを絞り込みます。

```hikari tsx
import { HkAttachmentStrip, type HkAttachmentStripItem } from "@celestia-island/hikari";
import { ref } from "vue";

const previewed = ref("");

export default {
  setup() {
    const items = ref<HkAttachmentStripItem[]>([
      { id: "photo", name: "photo.png", mediaType: "image/png", size: 1536, preview: "/photo.png" },
      { id: "clip", name: "clip.mp4", mediaType: "video/mp4", size: 2621440, preview: "/clip.mp4" },
      { id: "draft", name: "draft.png", mediaType: "image/png", size: 4096, preview: "/draft.png", progress: 40 },
      { id: "report", name: "report.pdf", mediaType: "application/pdf", size: 3221225472 },
    ]);

    return () => (
      <div style={{ display: "grid", gap: "12px", maxWidth: "560px" }}>
        <HkAttachmentStrip
          items={items.value}
          onPreview={(item: HkAttachmentStripItem) => { previewed.value = item.name; }}
          onRemove={(id: string) => { items.value = items.value.filter((entry) => entry.id !== id); }}
        />
        <p style={{ margin: 0, fontSize: "12px" }}>
          {previewed.value ? "Previewing " + previewed.value : "Click a tile to pin its actions, then press the eye."}
        </p>
      </div>
    );
  },
};
```

リストの並びに関係なく、動作行はメディアタイルを先に、ファイルチップを後ろに描画します。画像の帯が安定し、ファイルが後ろに詰まります。

## メディアタイルとファイルチップ

項目の `mediaType` が `image/` または `video/` で始まり、`preview` URL を持つ場合にメディアタイルになります。それ以外——プレビューのまだないメディア MIME を含む——はコンパクトなファイルチップになります。

- メディアタイルは 72×48 ピクセルの角丸枠で、はみ出しを切り取ります。画像は `<img>`、動画は `<video muted playsinline preload="metadata">` として描画し、中央に 25% の黒い暗幕と 16px の再生グリフを重ねます。
- ファイルチップはインラインの行で、ファイル名（最大 140px で省略）と等幅フォントの整形済みサイズを並べます。24px の最小高さは、16px のアイコン段階のフォーカスリングが収まる高さです。
- サイズは共有の `formatBytes` を使うため、チップには `1.5 KiB`、`2.5 MiB`、`3.0 GiB` とチャットキットの他の場所と同じ表記で出ます。

## 進捗と準備完了

`progress` は 0 から 100 で、省略または 100 が準備完了です。項目がアップロード中のとき：

- メディアタイルは 30% の黒い覆いと中央の 20px 進捗リング（線幅 2）を重ねます。
- ファイルチップはファイル名の前に 14px のインライン進捗リングを表示します。
- 目は無効になり、`preview` を一切通知しません。
- 削除の X は有効のままで、`remove` を通知し続けます。

準備完了は状態機械ではなく単純なしきい値です：`(item.progress ?? 100) >= 100`。エラー状態が必要なホストは自前のエラー表示を描き、動作行の表示規約に混ぜないでください。

## 動作行

各タイルは一つの動作行を持ちます。タイル全体を覆うオーバーレイ（`position: absolute` と `inset: 0`）に 55% の黒いスクリムを敷き、二つのボタンを縦横とも中央に半 rem の間隔で並べます。組み合わせは常に同じです：

1. プレビューの目（ゴーストのアイコンボタン）、次に
2. 削除の X（ゴーストのアイコンボタン）。

段階は hikari のラダーから取り、座席が発明しません。48px のメディアタイルは 24、ファイルチップは 16 です。座席のシートが上書きできるのは INK と WASH のみ（`--hi-icon-button-icon-color`、`--hi-icon-button-icon-color-active`、`--hi-icon-button-bg-hover`、`--hi-icon-button-bg-active`）で、行が暗いスクリムだからです。枠、グリフ、フォーカスリングは標準アイコンボタンのままで、タイルの中で大きさが変わることはありません。

## 表示と固定

静止時、動作行は `opacity: 0` かつ `pointer-events: none` です。次のいずれかで見えるようになり操作可能になります：

- タイルのホバー（ポインター機器）
- `:focus-within`（動作行が透明でも、キーボードフォーカスは削除ボタンに届きます）
- `.is-revealed` のクリック固定（タッチ機器にはホバーがありません）

タイルをクリックすると固定され、もう一度クリックすると解除され、別のタイルをクリックすると固定が切り替わります。コンポーネントの外側をクリックすると解除され、固定中の項目がリストから消えても解除されます。動作行そのものをクリックした場合はタイルの固定に跳ね返ってはいけません。無効なボタンは `pointer-events: none` なので押した先は行になり、タイルの処理は `.hk-attachment-strip-actions` の内側を無視します。

## Rust ミラー

`AttachmentStrip` は静的なミラーです。同じタイル、メディア優先の同じ順序、同じ動作対と進捗オーバーレイを持ちますが、アップロードも状態もありません。既定では静止スナップショットを描画し、`force_revealed` を渡すと全タイルに `.is-revealed` を付けた表示スナップショットになります。ドキュメント、スクリーンショット、タッチ専用の面で使えます。

```hikari rust
let items = vec![
    AttachmentStripItem::new("photo", "photo.png", "image/png", 1536).preview("/photo.png"),
    AttachmentStripItem::new("clip", "clip.mp4", "video/mp4", 2621440).preview("/clip.mp4"),
    AttachmentStripItem::new("draft", "draft.png", "image/png", 4096)
        .preview("/draft.png")
        .progress(40.0),
    AttachmentStripItem::new("report", "report.pdf", "application/pdf", 3221225472),
];
rsx! {
    div { style: "display:grid;gap:12px;max-width:560px",
        AttachmentStrip {
            items: items.clone(),
            force_revealed: false,
            class: String::new(),
        }
        AttachmentStrip {
            items: items,
            force_revealed: true,
            class: String::new(),
        }
    }
}
```

Vue との差分（記録済み、意図的なもの）：

- `[D]` タイルの固定やホバーの状態機械はありません。Vue は `revealedId`、document のクリックリスナー、クリックと外部クリックの手順を持ち、CSS でホバーとフォーカス時に表示します。ミラーはインスタンス状態を持たないため、静止または `force_revealed` のどちらかを描画します。操作行の状態が必要なホストは自前で駆動します。
- `[D]` 目のグリフは内部マークアップです。hikari-icons に Eye メンバーはないため、ミラーはアイコンボタンのスロットで `dangerous_inner_html` を使って同じ lucide の目を載せます（HkPasswordSurface の先例）。
- `[D]` ファイルサイズは Vue `formatBytes` の文字列に従います。十進のちょうど半分も含みます。ミラーは JavaScript の `toFixed` と同じくゼロから遠い側へ丸めます（Rust 自身の `{:.1}` なら偶数丸めになります）。
- `[D]` メディア要素は駆動しません。ミラーは `<img>` と `<video>` のマークアップだけを書き、読み込みやメタデータのイベントを購読しません。ソースとアップロードはホストが持ちます。

## アクセシビリティ

- 二つのボタンはローカライズされた名前を持ちます：`hikari::attachmentStrip.preview`（"プレビュー"）と `hikari::attachmentStrip.remove`（"削除"）。アップロード中の目は本当に `disabled` なボタンなので、支援技術は利用不可と報告します。削除ボタンは有効のままです。
- キーボードの利用者は `:focus-within` でボタン対に届き、ホバーなしで動作行を見せられます。ボタンは標準のアイコンボタンのフォーカスリングを保ちます。
- 画像の代替テキストは項目の名前です。動画のフレームは装飾的なプレビュー枠で、名前は動作対が担い、表示される時間や状態の文言はホストが持ちます。
- 進捗リングは `role="progressbar"` と `HkProgressRing` 由来の `aria-valuenow` を持ち、アップロード中の項目は黙った暗幕ではなくパーセンテージとして読み上げられます。

## 関連コンポーネント

- [HkImagePreview](./image-preview.md) —— 読み込みとエラー状態を持つ単体の画像タイル。
- [HkImageViewer](./image-viewer.md) —— プレビューが開く全画面の面。
- [HkIconButton](./icon-button.md) —— 動作対が使う標準のアイコンボタン。
- [HkProgressRing](./progress-ring.md) —— 進捗オーバーレイの裏にあるリング。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `items` | `Array as PropType<HkAttachmentStripItem[]>` | `() => []` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `preview` | `HkAttachmentStripItem` |
| `remove` | `string` |

### Rust

**プロップ** — `AttachmentStrip`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `items` | `Vec<AttachmentStripItem>` | `[]` | Attachment rows — parent-owned upload state (Vue: `items`). |
| `force_revealed` | `bool` | `false` | Pin every tile action row open (Vue: hover / focus / the click pin; the mirror has no state, so this is the revealed snapshot). |
| `class` | `String` | `""` | Host class appended after `.hk-attachment-strip`. |
| `on_preview` | `Option<EventHandler<AttachmentStripItem>>` | `None` | The eye was pressed on a READY item (Vue: `preview` emit). |
| `on_remove` | `Option<EventHandler<String>>` | `None` | The X was pressed (Vue: `remove` emit; fires regardless of readiness). |

<!-- api:end -->
