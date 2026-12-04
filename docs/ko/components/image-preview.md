---
title: Image Preview 이미지 미리 보기
icon: images
component:
  layer: layer2
  group: fields
  order: 130
  vue: HkImagePreview
  rust: ImagePreview
---

# Image Preview 이미지 미리 보기

`HkImagePreview`는 세 가지 상태를 내장한 썸네일 타일입니다. 이미지가 로드되는 동안의 반짝임과 스피너 플레이스홀더, 로드된 뒤의 이미지 자체, 실패했을 때의 Retry 버튼이 달린 깨진 이미지 패널입니다. `zoomable`(기본으로 켜짐)이면 타일이 전체 크기 보기를 여는 버튼이 되고, 픽셀이 실제로 올라온 뒤에만 타일 전체가 확대 어포던스를 지닙니다.

- 썸네일이 실패할 수 있는 곳 어디에서나 사용하십시오. 원격 URL, 사용자 업로드, 테마 배경화면 같은 곳으로, 깨진 이미지가 빈 상자가 아니라 정직한 패널로 퇴화하게 합니다.
- 단순히 레이아웃의 일부인 이미지(아바타, 로고)에는 [HkImage](./image.md)를, 갤러리 위의 전체 창 뷰어에는 [HkImageLightbox](./image-lightbox.md)를 사용하십시오.
- Vue는 타일 안에 자체 라이트박스를 묶어 담고, Rust 미러는 대신 요청을 보고합니다. 아래의 `[D]` 노트를 참고하십시오.

## 임포트

```tsx
import { HkImagePreview, type ImagePreviewObjectFit } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ImagePreview, ImagePreviewStatus, ImagePreviewObjectFit
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust 형태는 평범한 함수 `ImagePreview(ImagePreviewProps { … })`입니다. `rsx!` 안에서 모든 prop을 생략할 수 있습니다. 여기서는 `src`와 `alt`가 빈 문자열이 기본값입니다. Rust prop은 인자 없이 구성 가능해야 하기 때문입니다(Vue는 `src`를 필수로 선언합니다).

`[D]` Rust에서는 상태가 제어됩니다. Vue는 `status`와 재시도 `attempt`를 ref에 두지만, tairitsu 0.5.22에는 인스턴스별 컴포넌트 상태가 없으므로, 미러는 `status: ImagePreviewStatus`를 prop으로 받고, 이미지 자체의 `load` / `error` 이벤트를 `on_load` / `on_error`로 보고하며, 호스트가 이를 뒤집게 합니다.

## 로딩, 로드됨 그리고 오류

초기 상태는 `loading`입니다. `<img>`는 마운트되어 있지만 `.is-pending`(흐리게)으로 표시되고, 오버레이는 시트가 그리는 스켈레톤 위에 작은 스피너를 보여 줍니다. `load`가 오면 타일은 `loaded`로 넘어가고, pending 클래스가 빠지며, `zoomable`이 켜져 있으면 타일이 `role="button"`과 `tabindex="0"`을 얻습니다. `error`에서는 `<img>`가 트리에서 완전히 제거되므로, 재시도가 깨진 요소를 재생하는 일은 될 수 없습니다. 깨진 이미지 글리프, 지역화된 "Couldn't load image" 문구, 고스트 Retry 버튼이 이를 대체하며, `error` 발생은 실패마다 한 번씩 일어납니다.

`ratio`는 타일 모양을 정하는 CSS `aspect-ratio` 값(기본값 `16 / 9`)이고, `objectFit`은 `cover`(기본값) 또는 `contain`입니다. `src`가 바뀌면 상태가 `loading`으로 초기화되고, `zoomable`이 꺼진 타일은 결코 버튼이 되지 않고 아무것도 열지 않습니다.

```hikari tsx
import { HkImagePreview } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "12px", maxWidth: "560px" };

export default () => (
  <div style={row}>
    <HkImagePreview
      src="https://picsum.photos/seed/atlas/640/360"
      alt="Atlas cover"
      ratio="16 / 9"
      onError={() => {}}
      onOpen={() => {}}
    />
    <HkImagePreview
      src="https://picsum.photos/seed/atlas/640/360"
      alt="Contained, not zoomable"
      ratio="1 / 1"
      objectFit="contain"
      zoomable={false}
    />
    <HkImagePreview src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" alt="One transparent pixel" ratio="4 / 3" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;grid-template-columns:repeat(3,1fr);gap:12px;max-width:560px",
        ImagePreview {
            src: "https://picsum.photos/seed/atlas/640/360".to_string(),
            alt: "Atlas cover".to_string(),
            status: ImagePreviewStatus::Loaded,
        }
        ImagePreview {
            src: "https://picsum.photos/seed/atlas/640/360".to_string(),
            alt: "Contained, not zoomable".to_string(),
            ratio: "1 / 1".to_string(),
            object_fit: ImagePreviewObjectFit::Contain,
            zoomable: false,
            status: ImagePreviewStatus::Loaded,
        }
        ImagePreview {
            src: String::new(),
            alt: "Broken source".to_string(),
            ratio: "4 / 3".to_string(),
            status: ImagePreviewStatus::Error,
        }
    }
}
```

Rust 카드는 넘긴 prop으로 그려집니다. 처음 둘은 `Loaded`이고(첫 번째는 버튼이기도 하고, 두 번째는 아닙니다), 세 번째는 `Error`로 `<img>` 없이 재시도 패널을 보여 줍니다. 렌더링 중에 아무것도 가져오지 않고 어떤 핸들러도 실행되지 않으며, 바로 그것이 스냅숏을 결정론적으로 만듭니다.

## 재시도와 다시 로드 채널

Vue에서 Retry는 상태를 `loading`으로 초기화하고 내부 `attempt` 카운터를 올립니다. `<img>`는 `src`와 그 카운터로 키가 지정되므로 파괴되고 다시 만들어지고, 그래서 브라우저는 캐시된 실패를 재생하는 대신 URL을 다시 요청합니다. 이 세부 사항이 중요합니다. 일시적 네트워크 실패 후의 재시도는 요소가 새것이기 때문에만 동작합니다.

`[D]` tairitsu에는 그 재생성을 강제할 키 기반 자식 디핑이 없으므로, 미러는 `attempt`를 prop으로 받아 URL에 `hk-retry` 쿼리 매개변수를 덧붙입니다. 같은 "실제로 다시 가져온다"는 의도이고, DOM에서도 보입니다. 불투명 URL(`data:`, `blob:`, 맨 `#` 조각)은 쿼리를 실을 수 없어 그대로 두므로, data URL은 이 채널로 재시도할 수 없습니다. `on_retry`는 누름을 보고하고, 호스트는 `attempt`를 올리고 `status`를 다시 `loading`으로 설정합니다.

```hikari rust
rsx! {
    div { style: "display:grid;grid-template-columns:repeat(2,1fr);gap:12px;max-width:420px",
        ImagePreview {
            src: "https://picsum.photos/seed/atlas/640/360".to_string(),
            alt: "First attempt".to_string(),
            status: ImagePreviewStatus::Loaded,
            attempt: 0,
        }
        ImagePreview {
            src: "https://picsum.photos/seed/atlas/640/360".to_string(),
            alt: "Retried".to_string(),
            status: ImagePreviewStatus::Error,
            attempt: 2,
        }
    }
}
```

두 번째 타일은 오류 패널을 보여 주고, 그것이 *요청하게 될* URL은 `src`에 `&hk-retry=2`를 더한 것입니다. 오류 상태는 `<img>`를 숨기므로, 그 매개변수는 호스트가 `status`를 다시 뒤집은 뒤에야 보입니다. `ratio`는 원시 CSS 값으로 넘기며, 빈 값은 style 속성 자체를 생략합니다(Vue는 `aspect-ratio: ""`에 대해 아무 선언도 렌더링하지 않습니다).

## 상호작용

로드되어 확대 가능한 타일을 클릭하면 Vue의 내장 라이트박스가 열리고 `open`을 발생시킵니다. Enter와 Space도 키보드에서 같은 일을 하며, 둘 다 먼저 `preventDefault`를 호출합니다. 아래 카드는 발생을 볼 수 있도록 확대 상태를 부모에 둡니다. 타일 자체는 요청만 합니다.

```hikari tsx
import { HkImagePreview } from "@celestia-island/hikari";
import { ref } from "vue";

const opened = ref(0);

export default () => (
  <div style={{ display: "grid", gap: "12px", maxWidth: "420px" }}>
    <HkImagePreview
      src="https://picsum.photos/seed/atlas/640/360"
      alt="Atlas cover"
      ratio="16 / 9"
      onOpen={() => { opened.value += 1; }}
      onError={() => {}}
    />
    <p style={{ margin: 0, fontSize: "12px" }}>Opened {opened.value} time(s) — click the tile, or focus it and press Enter.</p>
  </div>
);
```

`[D]` Rust 타일은 라이트박스를 마운트하지 않습니다. 미러는 Vue가 타일 곁에 두는 `lightboxOpen` 상태를 소유할 수 없기 때문입니다. 두 보호 경로(클릭과 Enter/Space, 각각 `zoomable && status == Loaded`로 게이트됨)는 `on_open`으로 보고하고, 호스트가 자체 `open`으로 [HkImageLightbox](./image-lightbox.md)를 마운트합니다. 타일 자체의 크롬(커서, `role`, `tabindex`, `aria-label`, 포커스 링)은 바뀌지 않습니다.

## 접근성

- 타일은 실제로 확대될 수 있을 때에만 버튼이 됩니다. `role="button"`, `tabindex="0"`, i18n 키 `hikari::imagePreview.enlarge`("View larger")의 접근 가능한 이름이 `loaded` 상태이고 `zoomable`이 켜져 있을 때 존재하며, 그 밖에는 없습니다. Rust 미러는 같은 가드에서 이를 출력하므로, `zoomable: false` 타일은 역할도, 탭 정지점도, 이름도 남기지 않습니다.
- Enter와 Space는 타일에서 명시적으로 처리되고 둘 다 열기 전에 `preventDefault`하므로, 브라우저가 Space로 추가 스크롤을 하지 않습니다.
- `alt`는 이미지의 텍스트 대안이고 의미가 있어야 합니다. 타일의 이름은 "View larger" 레이블이지만, 안의 `<img>`는 여전히 보조 기술을 위해 `alt`를 지닙니다. 빈 `alt`는 이미지를 장식으로 만들고 버튼 이름만 남깁니다.
- 상태 변화는 보이지만 말해지지 않습니다. 스피너와 오류 패널에는 `aria-live`가 없으므로, 실패한 로드는 사용자가 이미 타일을 탐색하고 있을 때만 알려집니다. 실패가 중요하다면 직접 알리십시오(토스트나 상태 줄).
- Retry는 타일 안의 실제 버튼입니다. 타일이 오류 상태를 보여 줄 때 Tab으로 닿을 수 있으며, 그 시점에 타일 자체는 더 이상 버튼이 아닙니다.

## 관련 컴포넌트

- [HkImage](./image.md) — 로딩이나 오류 크롬을 소유할 필요가 없는 평범한 이미지 요소입니다.
- [HkImageLightbox](./image-lightbox.md) — Rust 타일이 `on_open`을 넘기는 전체 크기 뷰어입니다.
- [HkFileField](./file-field.md) — 이미지 미리 보기가 보여 줄 파일을 고르는 필드입니다.
- [HkSkeleton](./skeleton.md) — 로딩 상태 뒤의 플레이스홀더 프리미티브입니다.
- [HkSpinner](./spinner.md) — 로딩 오버레이가 그리는 작은 표시기입니다.
- [HkSliderField](./slider-field.md) — 미리 보기가 편집 가능한 값 옆에 있을 때 쓰는, 필드 패밀리의 라이브 행입니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `src` | `String` | — | ✓ |
| `alt` | `String` | `""` | — |
| `ratio` | `String` | `"16 / 9"` | — |
| `zoomable` | `Boolean` | `true` | — |
| `objectFit` | `String as PropType<ImagePreviewObjectFit>` | `"cover"` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `open` | — |
| `error` | — |

### Rust

**속성** — `ImagePreview`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `src` | `String` | `""` | Image URL (Vue: `src`, required there; empty string = unset). |
| `alt` | `String` | `""` | Alternate text (Vue default `""`). |
| `ratio` | `String` | `IMAGE_PREVIEW_DEFAULT_RATIO.to_string()` | CSS aspect-ratio value shaping the tile (Vue default `"16 / 9"`). |
| `zoomable` | `bool` | `true` | Click / Enter / Space open the enlarge affordance (Vue default true). |
| `object_fit` | `ImagePreviewObjectFit` | `ImagePreviewObjectFit::Cover` | `object-fit` for the thumbnail (Vue default `cover`). |
| `status` | `ImagePreviewStatus` | `ImagePreviewStatus::Loading` | Load state (Vue's internal `status` ref; controlled here). |
| `attempt` | `u32` | `0` | Retry counter (&#91;D&#93; reload channel): 0 requests `src` verbatim, later values append a `hk-retry` query parameter. |
| `class` | `String` | `""` | Host class appended after the `.hk-image-preview*` family. |
| `on_load` | `Option<EventHandler<()>>` | `None` | The image finished loading (the host flips `status` to loaded). |
| `on_error` | `Option<EventHandler<()>>` | `None` | The image failed (the host flips `status` to error). |
| `on_retry` | `Option<EventHandler<()>>` | `None` | Retry pressed (the host resets `status` and bumps `attempt`). |
| `on_open` | `Option<EventHandler<()>>` | `None` | The tile asked to enlarge (Vue's `open` emit; the host mounts the lightbox — see the header's &#91;D&#93;). |

<!-- api:end -->
- [HkFilePickerField](./file-picker-field.md) — 같은 양면 표면을 가진 필드 패밀리의 형제 페이지입니다.
- [HkFileBrowserDialog](./file-browser-dialog.md) — 같은 양면 표면을 가진 필드 패밀리의 형제 페이지입니다.
