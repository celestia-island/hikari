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

`HkImageAnnotator` 是图像标注这一对组件里的编辑器半边。把它挂进 [ImageViewer](./image-viewer.md) 的 `overlay` 槽，传入槽给的 `{ width, height, zoom }` 和 `v-model` 形状列表：相机归查看器，标记归标注器。它在图像像素里作画，所以形状会跟着画面穿过平移、缩放与已武装的滑行。

- 形状是 `rect`、`ellipse` 或 `arrow`，坐标为图像像素；数组顺序就是打印的 1..N；形状带一个可选的 `note`，本组件只保留不显示——标记层负责渲染与编辑备注。
- `tool` 由宿主驱动（`select`、`rect`、`ellipse`、`arrow`）；`select` 移动形状、用控制点缩放、在空白处按下取消选择；其它工具拖动即画一个新形状。
- 屏幕像素参考值经 `zoom` 换算：`strokeWidth` 是新画的笔画在屏幕上的宽度（按图像像素存进形状），短于四个屏幕像素的草稿被丢弃，控制点在任何缩放下都保持十个屏幕像素。
- 画布聚焦时：Delete/Backspace 删除选中形状，Escape 取消草稿或清空选择，Ctrl/Cmd+Z 撤销，Shift+Ctrl/Cmd+Z（或 Ctrl+Y）重做。
- 工具栏归宿主：驱动 `tool`，调用暴露的 `undo()`、`redo()`、`deleteSelected()`、`setSelectedColor(color)`、`clearSelection()`，读取暴露的 `canUndo` / `canRedo` 决定禁用态。
- 取色器的布局归宿主，数据供给归 hikari：`ANNOTATION_COLOR_PRESETS` 是六块色样的调色板（红 / 绿 / 蓝 / 黄 / 黑 / 白，以 `DEFAULT_ANNOTATION_COLOR` 打头），`annotationColorSwatch(color)` 为图标按钮组的 `icon` 渲染一块色样，`setSelectedColor` 把选中的形状重绘为一步撤销——没有选中任何东西时返回 `false`，宿主于是只需把该颜色留存为新笔画的默认值。
- 用 `exportAnnotatedImage(src, shapes, options)`（或同步的 `renderAnnotatedImageCanvas(image, shapes, options)`）导出：先画原图，再按数组顺序画形状，最后在每个形状的徽标点画编号。原图永不被改——把原图和标注副本并排发出。一张发送跨多张图片时，传 `numberOffset` 让徽标从连续编号的某个值起步。
- `[D]` 仅 Vue：该组件没有 Rust 镜像。

## Import

```tsx
import { HkImageAnnotator } from "@celestia-island/hikari";
```

## 与 ImageViewer 组合

overlay 槽把图像空间坐标系交给标注器；宿主持有形状列表与当前工具。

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

在 `select` 工具下，空白图片就是查看器自己的抓取面：命中矩形带 `data-hk-viewer-pan`（见 [ImageViewer](./image-viewer.md)），于是在空白处拖动会用查看器的手形光标平移图片（缩放后 `grab`、平移中 `grabbing`），同时按下仍会取消选中，而形状与控制点保留各自的手势。绘图工具则占住整个表面（笔画从不平移），`readonly` 的覆盖层不提供任何抓取。

## 导出标注图

导出器与实时覆盖层共用同一套几何辅助函数，所以屏幕与位图一致。选项覆盖兜底色/线宽、编号徽标半径与颜色，以及远程源用的 `crossOrigin`。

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

## 选取颜色

调色板、色样和重绘都来自库本身；宿主把它们接进 `HIconButtonGroup`，并用 hikari 自己的六个键给色样命名。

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

想要其它颜色的宿主传自己的列表即可——预设是一块调色板，不是约束。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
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

| 事件 | 载荷 |
| --- | --- |
| `update:modelValue` | `HkImageAnnotationShape[]` |
| `select` | <code>string &#124; null</code> |

<!-- api:end -->
