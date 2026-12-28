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

`HkImageAnnotator` — редакторная половина пары для аннотирования изображений. Вмонтируйте его в слот `overlay` у [ImageViewer](./image-viewer.md) с переданными слотом `{ width, height, zoom }` и `v-model` форм: камера принадлежит просмотрщику, метки — аннотатору. Он рисует в пикселях изображения, поэтому формы следуют за картинкой через пан, зум и взведённое скольжение.

- Формы — `rect`, `ellipse` или `arrow` в координатах пикселей изображения. Их порядок в массиве — печатаемый 1..N; форма несёт необязательный `note`, который компонент сохраняет, но не показывает — слой маркеров отображает и редактирует заметки.
- `tool` задаёт хост (`select`, `rect`, `ellipse`, `arrow`); `select` двигает формы, меняет их размер за рукоятки и снимает выбор по нажатию на пустом месте. Остальные инструменты рисуют новую форму перетаскиванием.
- Экранные пиксели переводятся через `zoom`: `strokeWidth` — экранная ширина нового штриха (хранится в форме в пикселях изображения), черновик короче четырёх экранных пикселей отбрасывается, а рукоятки остаются десятью экранными пикселями при любом зуме.
- Пока холст в фокусе: Delete/Backspace удаляет выбранную форму, Escape отменяет черновик или сбрасывает выбор, Ctrl/Cmd+Z отменяет, Shift+Ctrl/Cmd+Z (или Ctrl+Y) повторяет.
- Панель инструментов принадлежит хосту: управляйте `tool`, вызывайте открытые `undo()`, `redo()`, `deleteSelected()` и `clearSelection()`, читайте открытые `canUndo` / `canRedo` для отключённых состояний.
- Экспорт через `exportAnnotatedImage(src, shapes, options)` (или синхронный `renderAnnotatedImageCanvas(image, shapes, options)`): сначала рисуется исходное изображение, затем формы в порядке массива, затем номера в точке значка каждой формы. Исходное изображение никогда не меняется — отправляйте оригинал и аннотированную копию рядом. Передайте `numberOffset`, чтобы начать нумерацию меток с нужного числа, когда одна отправка охватывает несколько изображений.
- `[D]` Только Vue: у этого компонента нет Rust-зеркала.

## Import

```tsx
import { HkImageAnnotator } from "@celestia-island/hikari";
```

## Композиция с ImageViewer

Слот overlay передаёт аннотатору его систему координат изображения; хост хранит список форм и инструмент.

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

Под инструментом `select` пустая картинка — собственная поверхность захвата просмотрщика: прямоугольник попадания несёт `data-hk-viewer-pan` (см. [ImageViewer](./image-viewer.md)), поэтому перетаскивание по пустому месту панорамирует картинку курсором-рукой просмотрщика (`grab` с зумом, `grabbing` во время пана) и всё равно снимает выделение при нажатии, тогда как формы и рукоятки сохраняют собственные жесты. Инструменты рисования вместо этого владеют всей поверхностью (штрих никогда не панорамирует), а оверлей `readonly` не даёт захвата.

## Экспорт аннотированного изображения

Экспортёр использует те же геометрические функции, что и живой оверлей, поэтому экран и растр совпадают. Опции покрывают цвет и ширину по умолчанию, радиус и цвета значка номера и `crossOrigin` для удалённых источников.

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

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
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

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:modelValue` | `HkImageAnnotationShape[]` |
| `select` | <code>string &#124; null</code> |

<!-- api:end -->
