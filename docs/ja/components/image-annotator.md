---
title: ImageAnnotator
icon: brush
component:
  layer: layer3
  group: media-viewer
  order: 631
  vue: HkImageAnnotator
---

# ImageAnnotator

`HkImageAnnotator` は画像注釈ペアのエディター側です。[ImageViewer](./image-viewer.md) の `overlay` スロットに、スロットが渡す `{ width, height, zoom }` と形状リストの `v-model` を添えてマウントします。カメラはビューアーが、マークはアノテーターが持ちます。画像ピクセルで描くので、形状はパン・ズーム・武装済みグライドを越えて画像に追従します。

- 形状は `rect`・`ellipse`・`arrow` で、座標は画像ピクセル。配列順が印刷される 1..N です。形状は任意の `note` を持ち、このコンポーネントは保存するだけで表示しません——マーカー層が備考を表示・編集します。
- `tool` はホストが駆動します（`select`・`rect`・`ellipse`・`arrow`）。`select` は形状の移動、ハンドルからのリサイズ、空白押下での選択解除を行い、他のツールはドラッグで新しい形状を描きます。
- 画面ピクセルの基準は `zoom` で換算されます。`strokeWidth` は新しく描く線の画面上の幅（形状には画像ピクセルで保存）、4 画面ピクセル未満の下書きは破棄され、ハンドルはズームが変わっても 10 画面ピクセルを保ちます。
- キャンバスにフォーカスがある間：Delete/Backspace は選択形状を削除、Escape は下書き取消しか選択解除、Ctrl/Cmd+Z は取り消し、Shift+Ctrl/Cmd+Z（または Ctrl+Y）はやり直し。
- ツールバーはホストの持ち物です。`tool` を駆動し、公開された `undo()`・`redo()`・`deleteSelected()`・`clearSelection()` を呼び、公開された `canUndo` / `canRedo` で無効状態を出します。
- `exportAnnotatedImage(src, shapes, options)`（または同期の `renderAnnotatedImageCanvas(image, shapes, options)`）で書き出します：元画像を先に描き、形状を配列順に描き、最後に各形状のバッジ位置へ番号を描きます。元画像は決して変更されません——元画像と注釈付きコピーを並べて送ります。1 回の送信が複数枚にまたがるときは `numberOffset` を渡し、バッジを連番の途中から始めます。
- `[D]` Vue のみ：このコンポーネントに Rust ミラーはありません。

## Import

```tsx
import { HkImageAnnotator } from "@celestia-island/hikari";
```

## ImageViewer と組み合わせる

overlay スロットが画像空間の枠をアノテーターに渡します。形状リストとツールはホストが保持します。

```hikari tsx
import { ref } from "vue";
import {
  HkImageAnnotator,
  HkImageViewer,
  type HkImageAnnotationShape,
  type HkImageAnnotationTool,
  type HkImageViewerOverlaySlotProps,
} from "@celestia-island/hikari";

const src = "https://example.com/screenshot.png";
const shapes = ref<HkImageAnnotationShape[]>([]);
const tool = ref<HkImageAnnotationTool>("rect");

export default {
  setup() {
    return () => (
      <HkImageViewer src={src} alt="Screenshot">
        {{ overlay: ({ width, height, zoom }: HkImageViewerOverlaySlotProps) => (
          <HkImageAnnotator
            width={width}
            height={height}
            zoom={zoom}
            tool={tool.value}
            modelValue={shapes.value}
            onUpdate:modelValue={(next: HkImageAnnotationShape[]) => {
              shapes.value = next;
            }}
          />
        ) }}
      </HkImageViewer>
    );
  },
};
```

`select` ツールの下では、空の画像はビューアー自身のつかみ面です。ヒット矩形は `data-hk-viewer-pan` を持ち（[ImageViewer](./image-viewer.md) を参照）、空き領域をドラッグするとビューアーの手カーソルで画像がパンされ（ズーム時は `grab`、パン中は `grabbing`）、それでも押下時に選択は解除されます。一方、形状とハンドルは独自のジェスチャーを保ちます。描画ツールは代わりに面全体を所有し（ストロークがパンすることはありません）、`readonly` のオーバーレイは何もつかませません。

## 注釈付き画像の書き出し

書き出しはライブのオーバーレイと同じ幾何ヘルパーを使うため、画面とビットマップが一致します。オプションはフォールバックの色と線幅、番号バッジの半径と色、リモートソース用の `crossOrigin` をカバーします。

```hikari tsx
import { ref } from "vue";
import { exportAnnotatedImage, type HkImageAnnotationShape } from "@celestia-island/hikari";

const src = "https://example.com/screenshot.png";
const shapes = ref<HkImageAnnotationShape[]>([]);
const annotatedUrl = ref("");

async function exportAnnotatedCopy() {
  const blob = await exportAnnotatedImage(src, shapes.value, { type: "image/png" });
  annotatedUrl.value = URL.createObjectURL(blob);
}

export default {
  setup() {
    return () => (
      <div>
        <button onClick={() => void exportAnnotatedCopy()}>Export annotated copy</button>
        {annotatedUrl.value && <img src={annotatedUrl.value} alt="Annotated copy" />}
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
| `modelValue` | `Array as PropType<HkImageAnnotationShape[]>` | `() => []` | — |
| `width` | `Number` | — | ✓ |
| `height` | `Number` | — | ✓ |
| `zoom` | `Number` | `1` | — |
| `tool` | `String as PropType<HkImageAnnotationTool>` | `"select"` | — |
| `color` | `String` | `DEFAULT_ANNOTATION_COLOR` | — |
| `strokeWidth` | `Number` | `DEFAULT_ANNOTATION_STROKE_WIDTH` | — |
| `readonly` | `Boolean` | `false` | — |
| `label` | `String` | `undefined` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:modelValue` | `HkImageAnnotationShape[]` |
| `select` | <code>string &#124; null</code> |

<!-- api:end -->
