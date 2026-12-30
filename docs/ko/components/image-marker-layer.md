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

`HkImageMarkerLayer` 는 이미지 주석의 탄막 쪽입니다. `note` 를 가진 각 도형에 배지 위치(내보내기가 번호를 매기는 바로 그 지점)에 마커가 생기고, 사용자가 호버하거나 탭하기 전까지 점으로 접힙니다. 열린 마커는 [Popover](./popover.md) 에 메모를 보여줍니다. 데스크톱에서는 점 옆에 고정되고, 휴대폰에서는 바텀시트로 올라오며, 메모 본문은 높이가 제한된 스크롤 컨테이너에 들어갑니다. `editor` 슬롯에 호스트가 자신의 입력을 마운트합니다. 레이어가 가지는 것은 열림 상태와 `update` 왕복뿐입니다.

- 마커는 뷰어 `overlay` 슬롯 안의 이미지 픽셀에 놓인 `<circle>` 입니다. 점 크기는 `zoom` 으로 환산되어 화면에서 일정하게 유지됩니다. note 가 없는 도형에는 마커가 없습니다. note 가 곧 마커입니다.
- 클릭·Enter·Space 로 마커를 전환하고, `openOnHover`(데스크톱 기본)에서는 짧은 지연 후 호버로 열리며, Escape·배경·바깥 클릭으로 닫힙니다. 열린 점은 18 화면 픽셀로 커지고(`dotSize` 가 더 크면 그 크기를 유지) 색이 바뀝니다.
- 팝오버 제목은 도형의 인쇄 번호(배열 순서)이며, 메모는 내보낸 비트맵과 같은 번호로 읽힙니다.
- 팝오버는 콘텐츠 안쪽 여백 — `popoverPadding`, 공유되는 컨테이너 여백 단계, 기본값은 `sm`(8px) — 을 가지며, 유리 크롬의 4px 메뉴 여백이 아닙니다. `editor` 슬롯은 대개 테두리 있는 입력 상자이고, 4px에서는 그 모서리가 패널의 모서리와 부딪혔지만, 12px에서는 주변에 느슨한 틈으로 읽혔습니다(사용자 보고 2026-12-30). 호스트는 인스턴스별로 이 단계를 다시 조정합니다.
- 메모 본문은 `HkScrollContainer` 안에서 스크롤됩니다(데스크톱은 `min(40vh, 14rem)` 로 제한, 시트 형태는 popover 자체의 max-height 로 제한). `maxNoteLength` 를 넘는 메모는 잘리고 말줄임표가 붙습니다.
- `editor` 슬롯은 `{ shape, note, commit, close }` 를 받습니다. `commit(text)` 를 호출하면 `update(id, text)` 가 발생하고, 빈 note 는 호스트에 비우기를 알리고, 호스트가 되돌려 쓴 뒤 마커가 닫힙니다. 도형 배열은 호스트 소유이며 호스트가 갱신을 적용합니다.
- 도형이 사라지거나 note 가 사라지면 마커는 저절로 닫히고(호버 지연 중에도 같습니다), 이미지 크기(`width` / `height`)가 바뀌면 레이어 전체가 닫힙니다. 줌이 바뀌면 열린 팝오버는 점의 새 위치에 다시 고정됩니다(호스트에는 닫힘/열림 쌍이 보이지 않습니다).
- 팝오버의 접근 가능한 이름(휴대폰 시트 제목)은 인쇄 번호 또는 `markerTitle(index, note)` 의 반환값입니다. 레이어는 자체 문구를 갖지 않습니다. 점의 접근 가능한 이름은 note 의 첫 줄을 `ariaExcerptLength` 로 줄인 것입니다.
- 같은 뷰어 overlay 안에서 형제 편집기와 나란히 마운트하면, 편집기가 선택을 가진 동안 마커가 포인터를 양보합니다(`.hk-image-viewer-overlay:has(.hk-image-annotator.is-selecting) .hk-image-marker { pointer-events: none }`). 점과 핸들을 겸하는 모서리도 드래그할 수 있고, 선택이 풀리면 마커는 다시 클릭할 수 있습니다. `:has()` 셀렉터는 에버그린 엔진(Chrome/Edge 105+, Firefox 121+, Safari 15.4+)이 필요하며, hikari의 다른 `:has()` 시트와 같은 하한입니다.
- 인스턴스는 `open(id)`(해당 도형의 점에 고정. note 없는 도형과 아직 점이 렌더링되지 않은 도형은 거부——렌더 후 호출), `close()`, `openId` 를 노출해 호스트가 자신의 도구 모음에서 레이어를 다룰 수 있게 합니다.
- `[D]` Vue 전용: 이 컴포넌트에는 Rust 미러가 없습니다.

## Import

```tsx
import { HkImageMarkerLayer } from "@celestia-island/hikari";
```

## 뷰어와 조합하기

overlay 슬롯이 레이어에 이미지 공간 프레임을 줍니다. 도형 목록을 보관하고 메모를 다시 쓰는 것은 호스트입니다.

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

## 호스트 입력으로 메모 편집하기

에디터 슬롯은 정해진 형태가 없습니다. 여기서는 텍스트 영역과 두 버튼, chest 에서는 대화 컴포저(음성 포함)입니다.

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

**속성**

| 이름 | 타입 | 기본값 | 필수 |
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

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update` | `string, string` |
| `open` | <code>string &#124; null</code> |

<!-- api:end -->
