---
title: ImageLightbox 이미지 라이트박스
icon: expand
component:
  layer: layer2
  group: dialogs
  order: 70
  vue: HkImageLightbox
  rust: ImageLightbox
---

# ImageLightbox 이미지 라이트박스

`HkImageLightbox`는 이미지 하나를 위한 몰입형 전체 화면 뷰어로, 썸네일을 클릭해 확대할 때 열리는 표면입니다. 표준 부품만으로 만든 "특별한 모달"입니다. `closable: false`로 연 [Modal](./modal.md) 프레임이 창을 채우는 무대 위에 이미지 뷰어와 떠 있는 닫기 칩을 담습니다.

- 사용자가 그림 자체를 보고 싶어 했을 때 사용하십시오. 레이아웃을 넘어 확대하고, 스크린숏을 이리저리 옮겨 보는 것입니다. 하나의 항목이 아니라 앱 전체에 걸친 그림이라면 [Modal](./modal.md)이 더 명시적인 호스트입니다. 그림이 왜 있는지를 말해 주기 때문입니다.
- 안의 뷰어가 카메라를 소유하며, 이 페이지는 프레임, 그 크롬, 해제 계약만 다룹니다.
- Rust `ImageLightbox`는 컴포넌트 형태의 같은 프레임이며, **제자리에서** 렌더링합니다. 스냅숏은 열린 상태를 정적으로 그리고, 카메라는 내부 상태가 아니라 제어 prop 구조체 `viewer`입니다.

## 임포트

```tsx
import { HkImageLightbox } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ImageLightbox
use hikari_components::prelude::*; // ImageLightboxProps, ImageViewerProps, rsx!, VNode, EventHandler
```

Rust 형태는 평범한 함수 `ImageLightbox(ImageLightboxProps { … })`입니다. `rsx!` 안에서 모든 prop을 생략할 수 있으며, `open`의 기본값은 `false`이고 닫힌 라이트박스는 아무것도 렌더링하지 않습니다.

## 열림 상태와 두 가지 해제 경로

`modelValue`는 Vue의 유일한 상태입니다(Rust에서는 `open`). ✕ 칩이 `false`와 함께 `update:modelValue`를 발생시키고, 다른 것은 그렇게 하지 않습니다. [Modal](./modal.md)과 달리 프레임이 `closable={false}`로 열리므로 마스크와 프레임 자체의 Escape 핸들러가 무효입니다. 그림 주변의 어두운 영역을 잘못 눌러도 뷰어가 사라지지 않습니다.

Vue는 그것에 더해 `window` 수준 `keydown` 리스너를 `modelValue`가 참인 동안 설치하고, 닫힐 때와 언마운트 시 제거합니다. 동작하기 전에 `event.defaultPrevented`를 읽으므로, 이미 Escape를 소비한 중첩 컨트롤이 그것을 계속 갖습니다. [Modal](./modal.md)이 문서화한 것과 같은 우선순위 규칙입니다.

**[D]** Rust 형태에는 페이지 전역 리스너가 전혀 없습니다. 플랫폼 레이어는 요소 범위 리스너만 노출하고, 창 수준 리스너를 철회할 언마운트 훅도 없습니다. 따라서 `on_close`는 ✕만 담당하며, Rust 호스트는 자기 표면에서 Escape로 닫습니다.

```hikari tsx
import { HkImageLightbox } from "@celestia-island/hikari";

export default () => (
  <HkImageLightbox
    modelValue
    src="/media/screenshot-wide.svg"
    alt="Settings panel with the theme picker open"
    onUpdate:modelValue={() => {}}
  />
);
```

```hikari rust
rsx! {
    ImageLightbox {
        open: true,
        src: "/media/screenshot-wide.svg".to_string(),
        alt: "Settings panel with the theme picker open".to_string(),
    }
}
```

두 카드 모두 열린 프레임을 정적으로 그립니다. 스냅숏은 닫기 경로를 결코 실행하지 않으므로 ✕ 칩이 거기서 그려지기만 합니다. TSX 카드에서는 스냅숏이 렌더링하는 동안 누름에 응답하는 것이 없습니다. `onUpdate:modelValue`를 `ref`에 배선하면(상호작용 예제 참고) 칩과 Escape가 모두 닫습니다.

## 프레임: 폭, 몰입형 레이아웃 그리고 닫기 칩

프레임은 `contentClass="hk-image-lightbox"`(Rust: `content_class`), `width="min(96vw, 80rem)"`, 제목 행 없음, `surfaceTitle`을 지역화된 "Image viewer"로 설정한 [Modal](./modal.md)입니다. 헤더 없는 표면에도 접근 가능한 이름은 필요합니다. 시트는 모달의 body 체인을 순수 플렉스로 평평하게 만들어 무대가 창을 채우게 하고, 무대 클래스 `hk-image-lightbox-stage`가 뷰어와 닫기 칩을 담습니다.

칩은 두 클래스 집합을 동시에 지닙니다. 공유 `.hk-window-close` 크롬과, 라이트박스 자체의 배치/잉크 클래스 `hk-image-lightbox-close`입니다. 그 잉크는 [IconButton](./icon-button.md)에서 옵니다(32px, 고스트). 글리프는 16px의 `close`입니다. (없는) 헤더에 ✕가 없는 것은 모달이 닫을 수 없기 때문입니다.

**[D]** Rust 형태는 `class` 이음새를 받지 않습니다. 몰입형 크롬 클래스는 모달 프레임을 타야 하고 Vue도 그것을 하드코딩하므로, 재스타일링은 시트 자체의 변수나 중첩된 `viewer` prop을 통해 이루어지며, 호스트 class를 통해서는 결코 이루어지지 않습니다.

```hikari tsx
import { HkImageLightbox } from "@celestia-island/hikari";

export default () => (
  <HkImageLightbox
    modelValue
    src="/media/chart-quarterly.svg"
    alt="Quarterly revenue by region"
    onUpdate:modelValue={() => {}}
  />
);
```

```hikari rust
rsx! {
    ImageLightbox {
        open: true,
        src: "/media/chart-quarterly.svg".to_string(),
        alt: "Quarterly revenue by region".to_string(),
    }
}
```

프레임은 두 카드에서 동일합니다. 사진이 맞춰지고 닫기 칩이 인라인 끝쪽 위 모서리 근처에 떠 있는 전체 화면 어두운 무대입니다. 그 안에서 카메라가 하는 일은 다음 절입니다.

## 프레임 아래의 뷰어, 그리고 카메라의 주인

Vue는 `<HImageViewer src alt />`를 하드코딩하고 뷰어가 자기 카메라를 소유하게 합니다. 확대, 이동, 로드 상태가 그 안에 있습니다. Rust 미러는 그렇게 할 수 없습니다. 이 릴리스의 컴포넌트에는 인스턴스별 상태가 없기 때문입니다. 그래서 `ImageViewerProps`가 **제어 prop**으로 이동합니다. `ImageLightboxProps.viewer`는 카메라(`scale`, 오프셋, 드래그 플래그), 로드 플래그, 제스처 통과를 담고, 라이트박스는 자체 `src` / `alt`를 위에 주입해 뷰어를 마운트합니다. 그래서 중첩 구조체에 낡은 경로가 남아 있어도 라이트박스가 유일한 이미지 원천으로 남습니다.

그 말은 미러가 스스로 이미지를 다시 로드할 수도 없다는 뜻입니다. `viewer.loading`의 기본값은 `true`(Vue의 로드 전 상태)이며, 스피너를 없애려는 호스트는 `viewer: ImageViewerProps { loading: false, ..Default::default() }`를 씁니다. 스냅숏은 prop이 기술하는 상태를 보여 줍니다. 위의 첫 카드는 로드 전이고, 아래 카드는 로드되어 확대된 그림입니다.

```hikari tsx
import { HkImageLightbox } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);

export default () => (
  <div>
    <button type="button" onClick={() => { open.value = true; }}>Open viewer</button>
    <HkImageLightbox
      modelValue={open.value}
      src="/media/floor-plan.svg"
      alt="Floor plan of the second storey"
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    ImageLightbox {
        open: true,
        src: "/media/floor-plan.svg".to_string(),
        alt: "Floor plan of the second storey".to_string(),
        viewer: ImageViewerProps {
            loading: false,
            ..Default::default()
        },
    }
}
```

TSX 카드는 실제 뷰어를 엽니다("Open viewer"를 누르고, ✕나 Escape로 닫습니다). 그 뷰어는 이미지를 스스로 로드하고 확대를 소유합니다. Rust 카드는 같은 프레임을 로드된 상태로 선언하고 카메라는 쉬는 맞춤에 둡니다. 뷰어 자체의 prop 표면(카메라, 오프셋, 로드 플래그)은 `packages/components/src/display/image_viewer.rs`에 문서화되어 있습니다.

## 상호작용

상호작용 예제는 열림 플래그를 `ref`에 둡니다. `update:modelValue`가 컴포넌트에서 나가는 유일한 채널이므로, 그림이 화면에 있는지는 항상 호스트가 결정합니다. 이 카드의 Rust 쪽은 위의 선언적 형태이며, 스냅숏은 어떤 핸들러도 실행하지 않습니다.

```hikari tsx
import { HkImageLightbox } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const open = ref(false);
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <button type="button" onClick={() => { open.value = true; }}>Enlarge</button>
    <span>Click the ✕ or press Escape to return.</span>
    <HkImageLightbox
      modelValue={open.value}
      src="/media/poster.svg"
      alt="Launch poster"
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `src` | `String` | — | ✓ |
| `alt` | `String` | `""` | — |
| `modelValue` | `Boolean` | — | ✓ |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:modelValue` | `boolean` |

### Rust

**속성** — `ImageLightbox`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `src` | `String` | `""` | Image URL (Vue: `src`, required there; empty string = unset). |
| `alt` | `String` | `""` | Alternate text (Vue default `""`). |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `viewer` | `ImageViewerProps` | `Default::default()` | The bundled viewer's props (camera, load flags, gesture pass-throughs). |
| `on_close` | `Option<EventHandler<()>>` | `None` | The user asked to close (✕). |

<!-- api:end -->

## 접근성

- 프레임은 `role="dialog"`에 `aria-modal="true"`이고, `aria-label`은 지역화된 "Image viewer"입니다(Vue에서는 `surfaceTitle`, Rust에서는 같은 문자열). 라이트박스에는 보이는 제목이 없으므로 그 레이블이 유일한 이름입니다.
- 닫기 칩은 `aria-label` "Close"(지역화됨)를 가진 실제 버튼입니다. 프레임 안에서 키보드로 닿을 수 있는 유일한 동사이며, [IconButton](./icon-button.md)이 포커스 링을 줍니다.
- 마스크는 구조적으로 무효입니다. `closable={false}`이므로 해제 경로가 아니며, 그림 주변의 포인터 누름은 키보드 사용자에게나 포인터 사용자에게나 무효입니다.
- Tab 포커스는 열릴 때 프레임 안으로 옮겨지고 닫힐 때 연 쪽으로 돌아갑니다. 그것은 이 컴포넌트의 코드가 아니라 [Modal](./modal.md)의 포커스 트랩입니다. Rust에는 트랩도 포커스 관리도 없습니다. 호스트가 포커스를 배치하고 복원합니다.
- `alt`는 Vue에서 필수이고 Rust에서는 `""`가 기본값입니다. 눈 있는 독자가 그림에서 얻을 문장을 넘기십시오. 빈 `alt`는 순수 장식 이미지에만 맞으며, 썸네일에서 바로 열린 라이트박스는 보통 썸네일 자체의 alt 텍스트를 재사용할 수 있습니다.

## 관련 컴포넌트

- [Modal](./modal.md) — 이 표면이 만들어지는 기반 프레임으로, 포커스 트랩과 z 띠를 갖습니다.
- [Image](./image.md) — 인라인 그림이자, 뷰어 자체의 prop으로 들어가는 진입점입니다.
- [IconButton](./icon-button.md) — 닫기 칩의 크롬과 잉크입니다.
- [Drawer](./drawer.md) — 뷰어가 페이지를 덮어서는 안 될 때의 옆면 고정 대안입니다.
