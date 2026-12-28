---
title: 첨부 스트립
icon: paperclip
component:
  layer: layer2
  group: fields
  order: 140
  vue: HkAttachmentStrip
  rust: AttachmentStrip
---

# 첨부 스트립

`HkAttachmentStrip`은 입력창의 첨부 행을 표현하는 표시 전용 컴포넌트입니다. 이미지와 동영상은 미디어 타일로, 나머지 파일은 간결한 칩으로 그리며, 업로드 중에는 진행률 오버레이를 덮고 중앙 정렬된 어두운 스크림 동작 행(미리보기 눈 + 제거 X)을 함께 표시합니다. 동작 행은 호버, 키보드 포커스, 또는 클릭 고정으로 나타납니다.

항목과 업로드 상태는 모두 호스트가 소유합니다. 스트립은 전달받은 목록을 그리고 이벤트로 두 가지만 요청합니다. `preview`는 눈 누름(항목이 준비된 경우에만), `remove`는 X 누름(항상)을 알립니다. 스트립은 업로드하지도, 항목을 바꾸지도, 삭제하지도 않습니다.

- 입력창이 파일을 받고 업로드 상태가 호스트에 있는 곳——채팅, 메일, 보고서 폼——에서 쓰면 타일 행과 진행률, 동작이 하나의 표준 부품으로 정리되어 제품마다 손으로 그린 행을 만들 필요가 없습니다.
- 로딩과 오류 상태를 가진 단일 이미지는 [HkImagePreview](./image-preview.md), 미리보기가 여는 전체 창 뷰어는 [HkImageViewer](./image-viewer.md)를 사용하세요.
- 동작 행 자체는 [HkIconButton](./icon-button.md), 진행률 링은 [HkProgressRing](./progress-ring.md)을 그대로 사용합니다.

## 가져오기

```tsx
import { HkAttachmentStrip, type HkAttachmentStripItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AttachmentStrip, AttachmentStripItem
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust 형태는 일반 함수 `AttachmentStrip(AttachmentStripProps { ... })`입니다. `rsx!` 안에서는 모든 prop을 생략할 수 있고, `items`의 기본값은 빈 스트립이라 아무것도 설정하지 않아도 렌더링됩니다.

## 시작하기

호스트 상태에서 목록을 넘깁니다. 눈은 알리기만 하고 미리보기의 의미는 호스트가 정합니다. X는 항목 id를 알리며, 삭제를 원하는 호스트가 자기 목록을 필터링합니다.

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

목록이 어떤 순서로 들어오든 동작 행은 미디어 타일을 먼저, 파일 칩을 뒤에 그립니다. 이미지 띠가 안정적으로 유지되고 파일이 뒤를 채웁니다.

## 미디어 타일과 파일 칩

항목의 `mediaType`이 `image/` 또는 `video/`로 시작하고 `preview` URL을 가지면 미디어 타일로 그립니다. 그 외——아직 미리보기가 없는 미디어 MIME 포함——는 간결한 파일 칩으로 그립니다.

- 미디어 타일은 72×48 픽셀의 둥근 테두리 프레임이며 넘치는 내용을 잘라냅니다. 이미지는 `<img>`로, 동영상은 `<video muted playsinline preload="metadata">`로 그리며 중앙에 25% 검은 흐림과 16px 재생 글리프를 올립니다.
- 파일 칩은 인라인 행으로, 파일 이름(최대 140px에서 생략)과 고정폭 글꼴의 포맷된 크기를 나란히 둡니다. 24px 최소 높이는 16px 아이콘 단계의 포커스 링이 들어갈 높이입니다.
- 크기는 공용 `formatBytes`를 사용하므로 칩에 `1.5 KiB`, `2.5 MiB`, `3.0 GiB`가 채팅 키트의 다른 곳과 같은 표기로 나옵니다.

## 진행률과 준비 상태

`progress`는 0에서 100이며, 생략되거나 100이면 준비된 상태입니다. 항목이 업로드 중일 때:

- 미디어 타일은 30% 검은 오버레이와 중앙의 20px 진행률 링(선 두께 2)을 덮습니다.
- 파일 칩은 파일 이름 앞에 14px 인라인 진행률 링을 보여 줍니다.
- 눈은 비활성화되고 `preview`를 절대 알리지 않습니다.
- 제거 X는 살아 있고 계속 `remove`를 알립니다.

준비 상태는 상태 기계가 아니라 단순한 임계값입니다: `(item.progress ?? 100) >= 100`. 오류 상태가 필요한 호스트는 자체 오류 표시를 그리고, 동작 행의 표시 규칙에 섞지 마세요.

## 동작 행

각 타일은 하나의 동작 행을 가집니다. 타일 전체를 덮는 오버레이(`position: absolute`와 `inset: 0`)에 55% 검은 스크림을 깔고, 두 버튼을 가로·세로 모두 중앙에 반 rem 간격으로 배치합니다. 버튼 쌍은 항상 같습니다:

1. 미리보기 눈(고스트 아이콘 버튼), 다음으로
2. 제거 X(고스트 아이콘 버튼).

단계는 hikari의 사다리에서 오며 자리에서 새로 만들지 않습니다. 48px 미디어 타일은 24, 파일 칩은 16입니다. 자리 시트가 덮어쓸 수 있는 채널은 INK와 WASH뿐(`--hi-icon-button-icon-color`, `--hi-icon-button-icon-color-active`, `--hi-icon-button-bg-hover`, `--hi-icon-button-bg-active`)이며, 행이 어두운 스크림이기 때문입니다. 박스, 글리프, 포커스 링은 표준 아이콘 버튼의 것이며 타일 안에서 크기가 바뀌지 않습니다.

## 표시와 고정

정지 상태에서 동작 행은 `opacity: 0`과 `pointer-events: none`입니다. 다음 중 하나로 보이고 상호작용할 수 있습니다:

- 타일 호버(포인터 기기),
- `:focus-within`(동작 행이 투명해도 키보드 포커스가 제거 버튼에 닿습니다),
- `.is-revealed` 클릭 고정(터치 기기에는 호버가 없습니다).

타일을 클릭하면 고정되고, 다시 클릭하면 해제되며, 다른 타일을 클릭하면 고정이 옮겨집니다. 컴포넌트 바깥 어디를 클릭해도 해제되며, 고정된 항목이 목록에서 사라져도 해제됩니다. 동작 행 자체를 클릭한 경우 타일 고정으로 튀어 오르면 안 됩니다. 비활성 버튼은 `pointer-events: none`이라 누름이 행에 닿고, 타일 핸들러는 `.hk-attachment-strip-actions` 안쪽 대상을 무시합니다.

## Rust 미러

`AttachmentStrip`은 정적 미러입니다. 같은 타일, 미디어 우선의 같은 순서, 같은 동작 쌍과 진행률 오버레이를 가지지만 업로드도 상태도 없습니다. 기본으로 정지 스냅숏을 그리고, `force_revealed`를 넘기면 모든 타일에 `.is-revealed`가 붙은 표시 스냅숏이 됩니다. 문서, 스크린숏, 터치 전용 표면에 사용하세요.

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

Vue와의 차이(기록됨, 의도된 것):

- `[D]` 타일 고정이나 호버 상태 기계가 없습니다. Vue는 `revealedId`, document 클릭 리스너, 클릭/바깥 클릭 절차를 가지고 CSS로 호버와 포커스에 동작 행을 보여 줍니다. 미러는 인스턴스 상태가 없으므로 정지 또는 `force_revealed`만 그립니다. 상호작용 행이 필요한 호스트가 직접 상태를 구동합니다.
- `[D]` 눈 글리프는 내부 마크업입니다. hikari-icons에는 Eye 멤버가 없어, 미러는 아이콘 버튼 슬롯에서 `dangerous_inner_html`로 같은 lucide 눈 마크업을 올립니다(HkPasswordSurface 선례).
- `[D]` 파일 크기는 Vue `formatBytes` 문자열을 따릅니다. 십진 정확히 반인 경우도 포함입니다. 미러는 JavaScript `toFixed`처럼 0에서 먼 쪽으로 반올림합니다(Rust 자체의 `{:.1}`이라면 짝수 반올림이 됩니다).
- `[D]` 미디어 요소를 구동하지 않습니다. 미러는 `<img>`와 `<video>` 마크업만 쓰고 로드나 메타데이터 이벤트를 구독하지 않습니다. 소스와 업로드는 호스트가 가집니다.

## 접근성

- 두 버튼은 현지화된 이름을 가집니다: `hikari::attachmentStrip.preview`("미리보기")와 `hikari::attachmentStrip.remove`("제거"). 업로드 중 눈은 실제 `disabled` 버튼이라 보조 기술이 사용할 수 없음으로 알립니다. 제거 버튼은 계속 활성입니다.
- 키보드 사용자는 `:focus-within`으로 버튼 쌍에 닿아 호버 없이 동작 행을 보여 줄 수 있습니다. 버튼은 표준 아이콘 버튼 포커스 링을 유지합니다.
- 이미지 대체 텍스트는 항목 이름입니다. 동영상 프레임은 장식적 미리보기 틀이며, 이름은 동작 쌍이 담당하고 보이는 시간이나 상태 문구는 호스트가 제공합니다.
- 진행률 링은 `role="progressbar"`와 `HkProgressRing`의 `aria-valuenow`를 가져, 업로드 중인 항목이 조용한 흐림이 아니라 백분율로 읽힙니다.

## 관련 컴포넌트

- [HkImagePreview](./image-preview.md) —— 로딩과 오류 상태를 가진 단일 이미지 타일.
- [HkImageViewer](./image-viewer.md) —— 미리보기가 열리는 전체 창 표면.
- [HkIconButton](./icon-button.md) —— 동작 쌍이 사용하는 표준 아이콘 버튼.
- [HkProgressRing](./progress-ring.md) —— 진행률 오버레이 뒤의 링.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `items` | `Array as PropType<HkAttachmentStripItem[]>` | `() => []` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `preview` | `HkAttachmentStripItem` |
| `remove` | `string` |

### Rust

**속성** — `AttachmentStrip`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `items` | `Vec<AttachmentStripItem>` | `[]` | Attachment rows — parent-owned upload state (Vue: `items`). |
| `force_revealed` | `bool` | `false` | Pin every tile action row open (Vue: hover / focus / the click pin; the mirror has no state, so this is the revealed snapshot). |
| `class` | `String` | `""` | Host class appended after `.hk-attachment-strip`. |
| `on_preview` | `Option<EventHandler<AttachmentStripItem>>` | `None` | The eye was pressed on a READY item (Vue: `preview` emit). |
| `on_remove` | `Option<EventHandler<String>>` | `None` | The X was pressed (Vue: `remove` emit; fires regardless of readiness). |

<!-- api:end -->
