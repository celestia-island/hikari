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

`HkImageAnnotator` 是影像標註這一對元件裡的編輯器半邊。把它掛進 [ImageViewer](./image-viewer.md) 的 `overlay` 槽，傳入槽給的 `{ width, height, zoom }` 和 `v-model` 形狀清單：相機歸檢視器，標記歸標註器。它在影像像素裡作畫，所以形狀會跟著畫面穿過平移、縮放與已武裝的滑行。

- 形狀是 `rect`、`ellipse` 或 `arrow`，座標為影像像素；陣列順序就是列印的 1..N；形狀帶一個可選的 `note`，本元件只保留不顯示——標記層負責渲染與編輯備註。
- `tool` 由宿主驅動（`select`、`rect`、`ellipse`、`arrow`）；`select` 移動形狀、用控制點縮放、在空白處按下取消選取；其它工具拖曳即畫一個新形狀。
- 螢幕像素參考值經 `zoom` 換算：`strokeWidth` 是新畫的筆畫在螢幕上的寬度（按影像像素存進形狀），短於四個螢幕像素的草稿被丟棄，控制點在任何縮放下都保持十個螢幕像素。
- 畫布聚焦時：Delete/Backspace 刪除選取形狀，Escape 取消草稿或清空選取，Ctrl/Cmd+Z 復原，Shift+Ctrl/Cmd+Z（或 Ctrl+Y）重做。
- 工具列歸宿主：驅動 `tool`，呼叫暴露的 `undo()`、`redo()`、`deleteSelected()`、`setSelectedColor(color)`、`clearSelection()`，讀取暴露的 `canUndo` / `canRedo` 決定停用態。
- 取色器的版面歸宿主，資料供給歸 hikari：`ANNOTATION_COLOR_PRESETS` 是六塊色樣的調色盤（紅 / 綠 / 藍 / 黃 / 黑 / 白，以 `DEFAULT_ANNOTATION_COLOR` 領頭），`annotationColorSwatch(color)` 為圖示按鈕組的 `icon` 渲染一塊色樣，`setSelectedColor` 把選取的形狀重繪為一步復原——沒有選取任何東西時回傳 `false`，宿主於是只需把該顏色留存為新筆畫的預設值。
- 用 `exportAnnotatedImage(src, shapes, options)`（或同步的 `renderAnnotatedImageCanvas(image, shapes, options)`）匯出：先畫原圖，再按陣列順序畫形狀，最後在每個形狀的徽標點畫編號。原圖永不變動——把原圖和標註副本並排送出。一次傳送跨多張圖片時，傳 `numberOffset` 讓徽標從連續編號的某個值起步。
- `[D]` 僅 Vue：該元件沒有 Rust 鏡像。

## Import

```tsx
import { HkImageAnnotator } from "@celestia-island/hikari";
```

## 與 ImageViewer 組合

overlay 槽把影像空間座標系交給標註器；宿主持有形狀清單與目前工具。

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

在 `select` 工具下，空白圖片就是檢視器自己的抓取面：命中矩形帶 `data-hk-viewer-pan`（見 [ImageViewer](./image-viewer.md)），於是在空白處拖曳會用檢視器的手形游標平移圖片（縮放後 `grab`、平移中 `grabbing`），同時按下仍會取消選取，而形狀與控制點保留各自的手勢。繪圖工具則佔住整個表面（筆畫從不平移），`readonly` 的覆蓋層不提供任何抓取。

## 匯出標註圖

匯出器與即時覆蓋層共用同一套幾何輔助函式，所以螢幕與點陣圖一致。選項涵蓋兜底色/線寬、編號徽標半徑與顏色，以及遠端來源用的 `crossOrigin`。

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

## 選取顏色

調色盤、色樣與重繪都來自函式庫本身；宿主把它們接進 `HIconButtonGroup`，並用 hikari 自己的六個鍵為色樣命名。

```hikari tsx
import { ref } from "vue";
import {
  ANNOTATION_COLOR_PRESETS,
  annotationColorSwatch,
  HIconButtonGroup,
  useI18n,
} from "@celestia-island/hikari";

const color = ref<string>(ANNOTATION_COLOR_PRESETS[0]);
const annotator = ref<{ setSelectedColor: (color: string) => boolean } | null>(null);
const { t } = useI18n();

// The six names travel with every hikari bundle; the key order is the palette's.
const NAMES = ["red", "green", "blue", "yellow", "black", "white"];
const palette = ANNOTATION_COLOR_PRESETS.map((hex, index) => ({
  key: hex,
  label: t(`hikari::attachment.annotate.color.${NAMES[index]}`, hex),
  icon: annotationColorSwatch(hex),
}));

// A press recolours the selection when there is one; either way it becomes
// the colour of the next stroke.
function pick(next: string | string[]) {
  const hex = Array.isArray(next) ? next[0] : next;
  if (!hex) return;
  annotator.value?.setSelectedColor(hex);
  color.value = hex;
}

export default () => (
  <HIconButtonGroup mode="single" options={palette} modelValue={color.value} onUpdate:modelValue={pick} size="sm" />
);
```

想要其它顏色的宿主傳自己的清單即可——預設是一塊調色盤，不是約束。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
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

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:modelValue` | `HkImageAnnotationShape[]` |
| `select` | <code>string &#124; null</code> |

<!-- api:end -->
