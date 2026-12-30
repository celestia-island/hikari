---
title: ImageMarkerLayer
icon: message-square-dot
component:
  layer: layer3
  group: media-viewer
  order: 632
  vue: HkImageMarkerLayer
---

# ImageMarkerLayer

`HkImageMarkerLayer` は画像注釈の弾幕側です。`note` を持つ各形状に、バッジ位置（エクスポートが番号を振るのと同じ点）でマーカーが付き、ユーザーがホバーかタップするまで点に畳まれます。開いたマーカーは [Popover](./popover.md) に注釈を表示します。デスクトップでは点の横にアンカーし、スマホではボトムシートとして立ち上がり、本文は高さを制限したスクロールコンテナに入ります。`editor` スロットにホストが自分の入力をマウントします。レイヤーが持つのは開閉状態と `update` の往復だけです。

- マーカーはビューアーの `overlay` スロット内の画像ピクセルで配置された `<circle>` です。点の大きさは `zoom` で換算され、画面上で一定に保たれます。note のない形状にマーカーは付きません。note こそがマーカーです。
- クリック・Enter・Space でマーカーを切り替え、`openOnHover`（デスクトップ既定）では短い遅延のあとホバーで開き、Escape・背景・外側クリックで閉じます。開いた点は 18 画面ピクセルに大きくなり（`dotSize` がそれより大きい場合はその大きさを保ち）色が変わります。
- ポップオーバーのタイトルは形状の印刷番号（配列順）で、注釈はエクスポートされたビットマップと同じ番号で読めます。
- ポップオーバーは内容の内側余白——`popoverPadding`、共有されるコンテナ余白のステップ、既定は `sm`（8px）——を持ち、ガラス外装の 4px のメニュー余白ではありません。`editor` スロットはたいてい枠線付きの入力ボックスであり、4px ではその角がパネルの角とぶつかっていましたが、12px では周りにゆるい隙間として読めました（ユーザー報告 2026-12-30）。ホストはインスタンスごとにこのステップを調整し直せます。
- 注釈本文は `HkScrollContainer` 内でスクロールします（デスクトップは `min(40vh, 14rem)` に制限、シート形態は popover 自身の max-height で制限）。`maxNoteLength` を超える注釈は切り詰められ省略記号が付きます。
- `editor` スロットは `{ shape, note, commit, close }` を受け取ります。`commit(text)` を呼ぶと `update(id, text)` が発火し、空の note はホストにクリアを伝え、ホストが書き戻してからマーカーが閉じます。形状の配列はホストの所有で、ホストが更新を適用します。
- 形状が消えるか note が失われるとマーカーは自動的に閉じ（ホバー遅延の間でも同じ）、画像サイズ（`width` / `height`）が変わるとレイヤーごと閉じます。ズームが変わると開いているポップオーバーは点の新しい位置へ再アンカーされます（ホストには閉じ／開きのペアは見えません）。
- ポップオーバーのアクセシブル名（スマホのシート見出し）は印刷番号、または `markerTitle(index, note)` の戻り値です。レイヤーは文言を持ちません。点のアクセシブル名は note の最初の行を `ariaExcerptLength` に切り詰めたものです。
- 同じビューアーの overlay の中で兄弟エディターと並んでマウントすると、エディターが選択を持つ間マーカーはポインターを譲ります（`.hk-image-viewer-overlay:has(.hk-image-annotator.is-selecting) .hk-image-marker { pointer-events: none }`）。点とハンドルを兼ねる角もドラッグでき、選択が外れるとマーカーは再びクリックできます。 `:has()` セレクターはエバーグリーンエンジン（Chrome/Edge 105+、Firefox 121+、Safari 15.4+）が必要で、hikari の他の `:has()` シートと同じ下限です。
- インスタンスは `open(id)`（その形状の点にアンカー。note のない形状と、点がまだ描画されていない形状は拒否——描画後に呼んでください）、`close()`、`openId` を公開し、ホストが自分のツールバーからレイヤーを操作できます。
- `[D]` Vue のみ：このコンポーネントに Rust ミラーはありません。

## Import

```tsx
import { HkImageMarkerLayer } from "@celestia-island/hikari";
```

## ビューアーと組み合わせる

overlay スロットがレイヤーに画像空間の枠を渡します。形状リストを保持し注釈を書き戻すのはホストです。

```hikari tsx
import { ref } from "vue";
import {
  HkImageMarkerLayer,
  HkImageViewer,
  type HkImageAnnotationShape,
  type HkImageViewerOverlaySlotProps,
} from "@celestia-island/hikari";

const src = "https://example.com/screenshot.png";
const shapes = ref<HkImageAnnotationShape[]>([
  { id: "s1", kind: "rect", x: 120, y: 80, width: 300, height: 200, color: "#e11d48", strokeWidth: 3, note: "This total does not add up" },
]);

export default {
  setup() {
    return () => (
      <HkImageViewer src={src} alt="Screenshot">
        {{ overlay: ({ width, height, zoom }: HkImageViewerOverlaySlotProps) => (
          <HkImageMarkerLayer
            width={width}
            height={height}
            zoom={zoom}
            shapes={shapes.value}
            onUpdate={(id: string, note: string) => {
              shapes.value = shapes.value.map((shape) => (shape.id === id ? { ...shape, note } : shape));
            }}
          />
        ) }}
      </HkImageViewer>
    );
  },
};
```

## ホストの入力で注釈を編集する

エディタースロットは無指定です。ここではテキストエリアと 2 つのボタン、chest では会話コンポーザー（音声入り）です。

```hikari tsx
import { ref } from "vue";
import { HkButton, HkImageMarkerLayer, HkTextarea } from "@celestia-island/hikari";
import type { HkImageAnnotationShape } from "@celestia-island/hikari";

const shapes = ref<HkImageAnnotationShape[]>([]);
const draft = ref("");

export default {
  setup() {
    return () => (
      <div style={{ position: "relative", width: "800px", height: "600px" }}>
        <HkImageMarkerLayer
          width={800}
          height={600}
          shapes={shapes.value}
          onUpdate={(id: string, note: string) => {
            shapes.value = shapes.value.map((shape) => (shape.id === id ? { ...shape, note } : shape));
          }}
        >
          {{
            editor: ({ note, commit, close }: { note: string; commit: (next: string) => void; close: () => void }) => (
              <div>
                <HkTextarea modelValue={note} onUpdate:modelValue={(v: string) => (draft.value = v)} rows={3} />
                <HkButton size="sm" variant="primary" onClick={() => commit(draft.value)}>Save</HkButton>
                <HkButton size="sm" variant="ghost" onClick={close}>Cancel</HkButton>
              </div>
            ),
          }}
        </HkImageMarkerLayer>
      </div>
    );
  },
};
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `shapes` | `Array as PropType<HkImageAnnotationShape[]>` | `() => []` | — |
| `width` | `Number` | — | ✓ |
| `height` | `Number` | — | ✓ |
| `zoom` | `Number` | `1` | — |
| `dotSize` | `Number` | `14` | — |
| `maxNoteLength` | `Number` | `2000` | — |
| `label` | `String` | `undefined` | — |
| `openOnHover` | `Boolean` | `true` | — |
| `markerTitle` | `Function as PropType<(index: number, note: string) => string>` | `undefined` | — |
| `ariaExcerptLength` | `Number` | `80` | — |
| `popoverPadding` | `String as PropType<HkPad>` | `"sm"` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update` | `string, string` |
| `open` | <code>string &#124; null</code> |

<!-- api:end -->
