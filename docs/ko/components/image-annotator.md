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

`HkImageAnnotator` 는 이미지 주석 쌍의 편집기 쪽입니다. [ImageViewer](./image-viewer.md) 의 `overlay` 슬롯에 슬롯이 주는 `{ width, height, zoom }` 과 도형 목록의 `v-model` 을 넘겨 마운트하세요. 카메라는 뷰어가, 표시는 어노테이터가 갖습니다. 이미지 픽셀에서 그리므로 도형은 팬·줌·무장된 글라이드를 지나며 그림을 따라갑니다.

- 도형은 `rect`·`ellipse`·`arrow` 이고 좌표는 이미지 픽셀입니다. 배열 순서가 인쇄되는 1..N 입니다. 도형은 선택적 `note` 를 가지며 이 컴포넌트는 보존만 하고 표시하지 않습니다 — 마커 레이어가 메모를 표시·편집합니다.
- `tool` 은 호스트가 주도합니다(`select`·`rect`·`ellipse`·`arrow`). `select` 는 도형 이동, 핸들로 크기 조절, 빈 곳 누름 시 선택 해제를 하고, 다른 도구는 드래그로 새 도형을 그립니다.
- 화면 픽셀 기준은 `zoom` 으로 환산됩니다. `strokeWidth` 는 새로 그리는 획의 화면 두께(도형에는 이미지 픽셀로 저장), 4 화면 픽셀보다 짧은 초안은 버려지고, 핸들은 줌이 변해도 10 화면 픽셀을 유지합니다.
- 캔버스에 포커스가 있는 동안: Delete/Backspace 는 선택 도형 삭제, Escape 는 초안 취소 또는 선택 해제, Ctrl/Cmd+Z 는 실행 취소, Shift+Ctrl/Cmd+Z(또는 Ctrl+Y)는 다시 실행.
- 도구 모음은 호스트 소유입니다. `tool` 을 주도하고, 노출된 `undo()`·`redo()`·`deleteSelected()`·`setSelectedColor(color)`·`clearSelection()` 를 호출하며, 노출된 `canUndo` / `canRedo` 로 비활성 상태를 읽습니다.
- 색상 선택기는 배치는 호스트 몫이고 공급은 hikari 몫입니다: `ANNOTATION_COLOR_PRESETS` 는 6견본 팔레트(빨강 / 초록 / 파랑 / 노랑 / 검정 / 흰색, `DEFAULT_ANNOTATION_COLOR` 가 선두)이고, `annotationColorSwatch(color)` 는 아이콘 버튼 그룹의 `icon` 용 견본 하나를 렌더링하며, `setSelectedColor` 는 선택된 도형을 한 번의 실행 취소 단계로 다시 칠합니다 — 아무것도 선택되어 있지 않으면 `false` 를 돌려주므로, 호스트는 그 후로는 그 색을 새 획의 기본값으로만 유지하면 됩니다.
- `exportAnnotatedImage(src, shapes, options)`(또는 동기 `renderAnnotatedImageCanvas(image, shapes, options)`)로 내보냅니다: 원본 비트맵을 먼저 그리고, 도형을 배열 순서대로 그리고, 마지막에 각 도형의 배지 위치에 번호를 그립니다. 원본 이미지는 절대 바뀌지 않습니다 — 원본과 주석 사본을 나란히 보냅니다. 한 번의 전송이 여러 이미지에 걸칠 때 `numberOffset` 을 넘겨 배지를 연번 중간에서 시작합니다.
- `[D]` Vue 전용: 이 컴포넌트에는 Rust 미러가 없습니다.

## Import

```tsx
import { HkImageAnnotator } from "@celestia-island/hikari";
```

## ImageViewer 와 조합하기

overlay 슬롯이 어노테이터에 이미지 공간 프레임을 줍니다. 도형 목록과 도구는 호스트가 보관합니다.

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

`select` 도구 아래에서 빈 그림은 뷰어 자신의 잡기 표면입니다. 히트 사각형이 `data-hk-viewer-pan`을 가지므로([ImageViewer](./image-viewer.md) 참고), 빈 공간을 드래그하면 뷰어의 손 커서로 그림이 팬되고(줌 상태에서는 `grab`, 팬 중에는 `grabbing`) 누름에서 여전히 선택이 풀리며, 도형과 핸들은 자기 제스처를 유지합니다. 대신 그리기 도구는 표면 전체를 소유하고(획은 절대 팬하지 않음), `readonly` 오버레이는 잡을 것을 제공하지 않습니다.

## 주석 이미지 내보내기

내보내기는 라이브 오버레이와 같은 기하 헬퍼를 쓰므로 화면과 비트맵이 일치합니다. 옵션은 대체 색/선 두께, 번호 배지 반지름과 색, 원격 소스용 `crossOrigin` 을 다룹니다.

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

## 색 선택하기

팔레트도 견본도 다시 칠하기도 모두 라이브러리에서 옵니다. 호스트는 이것들을 `HIconButtonGroup` 에 연결하고 견본 이름은 hikari 자체의 여섯 키로 붙입니다.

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

다른 색을 원하는 호스트는 자체 목록을 넘기면 됩니다 — 프리셋은 팔레트이지 제약이 아닙니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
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

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:modelValue` | `HkImageAnnotationShape[]` |
| `select` | <code>string &#124; null</code> |

<!-- api:end -->
