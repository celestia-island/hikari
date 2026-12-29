---
title: 아이콘
icon: sparkle
component:
  layer: layer1
  group: typography
  order: 10
  vue: HkIcon
  rust: HkIcon
---

# Icon 아이콘

`HkIcon`은 라이브러리 자체의 lucide 레지스트리에서 글리프 하나를 `span.hk-icon` 안에 그립니다. 존재 이유는 디자인 시스템의 나머지가 글리프를 **이름으로** — 호스트가 데이터나 i18n, 테마에 담아 둘 수 있는 문자열로 — 요청할 수 있게 하되, 아이콘마다 컴포넌트를 임포트하지 않게 하는 것입니다. 이것은 글리프 프리미티브이며, 버튼, 칩, 태그, 배지, 빈 상태가 모두 자체 `<svg>`를 그리는 대신 이것을 씁니다.

- 버튼 모양의 히트 영역 안의 글리프는 클릭 핸들러가 달린 아이콘이 아니라 [HkIconButton](./icon-button.md)입니다.
- 토큰처럼 읽히는 작은 색조 캡슐 속의 글리프는 [HkIconChip](./icon-chip.md)입니다.
- 브랜드 표식은 [Logo](./logo.md)입니다. `HkIcon`에는 브랜드 자산이 없습니다.
- 글리프는 그 자체로는 말로 이야기될 수 없습니다: 언제나 근처의 레이블이나 버튼, 또는 호스트 엘리먼트의 명시적인 `aria-label`이 필요합니다.

## 임포트

```tsx
import { HkIcon } from "@celestia-island/hikari";
```

Vue 이름은 `HkIcon`으로도, 짧은 별칭 `HIcon`으로도 내보내지며 예제는 `HkIcon`을 씁니다. 컴포넌트는 lucide 컴포넌트를 감싼 `<span>`을 렌더링하므로, 장식 글리프의 접근 가능한 이름은 누구의 일도 아닙니다 — [접근성](#접근성)을 참고하세요.

## 크기

`size`는 일곱 단계의 닫힌 집합 — `16`, `20`(기본값), `24`, `32`, `40`, `48`, `64` — 이고, 각 단계는 인라인 너비가 아니라 스타일시트 규칙(`hk-icon-16` … `hk-icon-64`)입니다. 글리프는 박스에 맞춰 크기가 바뀌며, 그림 자체가 `currentColor`를 쓰므로 `color`가 달리 말하지 않는 한 아이콘은 주변 텍스트에서 잉크를 물려받습니다.

```hikari tsx
import { HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkIcon name="Sparkles" size={16} />
    <HkIcon name="Sparkles" size={20} />
    <HkIcon name="Sparkles" size={24} />
    <HkIcon name="Sparkles" size={32} />
    <HkIcon name="Sparkles" size={40} />
    <HkIcon name="Sparkles" size={48} />
    <HkIcon name="Sparkles" size={64} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center;flex-wrap:wrap",
        HkIcon { icon: MdiIcon::AutoFix, size: GlyphSize::Rung(IconSize::S16) }
        HkIcon { icon: MdiIcon::AutoFix, size: GlyphSize::Rung(IconSize::S20) }
        HkIcon { icon: MdiIcon::AutoFix, size: GlyphSize::Rung(IconSize::S24) }
        HkIcon { icon: MdiIcon::AutoFix, size: GlyphSize::Rung(IconSize::S32) }
        HkIcon { icon: MdiIcon::AutoFix, size: GlyphSize::Rung(IconSize::S40) }
        HkIcon { icon: MdiIcon::AutoFix, size: GlyphSize::Rung(IconSize::S48) }
        HkIcon { icon: MdiIcon::AutoFix, size: GlyphSize::Rung(IconSize::S64) }
    }
}
```

## 색상 톤

`color`는 일곱 가지 테마 톤 중 하나 — `primary`, `secondary`, `accent`, `success`, `warning`, `danger`, `muted` — 를 지정하고 `hk-icon-{tone}`을 추가하며, 이 클래스가 팔레트의 색상 변수를 읽습니다. 설정하지 않으면 글리프는 `currentColor`를 유지합니다: 텍스트나 색상 버튼 안에 들어가는 글리프의 기본값입니다.

```hikari tsx
import { HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" };
const column: CSSProperties = { display: "grid", gap: "8px", justifyItems: "center" };

export default () => (
  <div style={row}>
    <div style={column}>
      <HkIcon name="CheckCircle2" size={24} color="success" />
      <HkIcon name="AlertCircle" size={24} color="warning" />
      <HkIcon name="AlertTriangle" size={24} color="danger" />
    </div>
    <div style={column}>
      <HkIcon name="Info" size={24} color="primary" />
      <HkIcon name="Star" size={24} color="accent" />
      <HkIcon name="Clock" size={24} color="muted" />
    </div>
    <div style={column}>
      <HkIcon name="Sparkles" size={24} />
      <HkIcon name="Settings" size={24} color="secondary" />
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center;flex-wrap:wrap",
        HkIcon { icon: MdiIcon::CheckboxMarkedCircle, size: GlyphSize::Rung(IconSize::S24), tone: Some(IconTone::Success) }
        HkIcon { icon: MdiIcon::Alert, size: GlyphSize::Rung(IconSize::S24), tone: Some(IconTone::Warning) }
        HkIcon { icon: MdiIcon::AlertTriangle, size: GlyphSize::Rung(IconSize::S24), tone: Some(IconTone::Danger) }
        HkIcon { icon: MdiIcon::Information, size: GlyphSize::Rung(IconSize::S24), tone: Some(IconTone::Primary) }
        HkIcon { icon: MdiIcon::Star, size: GlyphSize::Rung(IconSize::S24), tone: Some(IconTone::Accent) }
        HkIcon { icon: MdiIcon::ClockOutline, size: GlyphSize::Rung(IconSize::S24), tone: Some(IconTone::Muted) }
        HkIcon { icon: MdiIcon::AutoFix, size: GlyphSize::Rung(IconSize::S24) }
        HkIcon { icon: MdiIcon::Cog, size: GlyphSize::Rung(IconSize::S24), tone: Some(IconTone::Secondary) }
    }
}
```

## 이름, 별칭, 팩

`name`은 타입이 아니라 문자열입니다: 레지스트리에 없는 이름은 라이브러리 어디에서도 타입 오류가 되지 않으며 — `iconByName`이 `Info`를 응답하므로 오타는 실패 대신 회색 “i”를 그립니다. 세 가지 표기가 해석됩니다:

1. 정확히 적힌 레지스트리 키 — 레지스트리가 키로 잡는 PascalCase lucide 내보내기 이름(`"Sparkles"`, `"Trash2"`, `"Settings"`, 그리고 별칭 `CheckCircle2` / `AlertTriangle` / `AlertCircle`).
2. 소문자 / 케밥 / 스네이크 문자열에서 같은 이름을 대문자화한 것: `iconByName`은 문자열의 시작과 모든 `-` / `_` 연속 뒤의 시작을 대문자로 바꾸고 구분자를 없애므로, 서버나 테마 딕셔너리가 `"chevron-left"`나 `"trash-2"`를 넘길 수 있습니다. 이것은 레지스트리 키의 다시 쓰기이지 두 번째 키가 아닙니다: `"chevronleft"`는 `Chevronleft`가 되며, 레지스트리에 없으므로 `Info`를 그립니다.
3. 함수형 파이프라인을 먼저 거치는 두 가지 의미 키 `close`와 `back`: 등록된 material 팩이 글리프를 자체 정제된 SVG로 바꿀 수 있고(창 크롬 계열을 교체하는 테마 같은 경우), 팩이 없으면 내장 별칭으로 폴백합니다 — `close`는 lucide의 `X`, `back`은 `ChevronLeft`입니다.

```hikari tsx
import { HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkIcon name="Sparkles" size={24} />
    <HkIcon name="trash-2" size={24} />
    <HkIcon name="ChevronLeft" size={24} />
    <HkIcon name="close" size={24} />
    <HkIcon name="back" size={24} />
  </div>
);
```

앞의 둘은 서로 다른 두 표기를 통해 같은 글리프를 그립니다 — 레지스트리 키, 그리고 그것으로 대문자화되는 케밥 문자열. 마지막 둘은 의미 키입니다. 여기서 컴파일 시점에 검증되는 것은 없습니다: 아무것으로도 해석되지 않는 이름은 조용히 `Info` 폴백을 렌더링하므로, 새 이름은 출시 전에 레지스트리(`packages/vue/src/composables/iconRegistry.ts`)와 대조해 확인하세요.

## Rust 미러

크레이트는 이 컴포넌트 자신의 미러를 `HkIcon`으로 실어 나릅니다(`packages/components/src/utils/icon.rs`). 같은 `span.hk-icon` 래퍼, 같은 일곱 단계의 크기와 일곱 색조 톤 — Vue 빌드가 제공하는 한 장의 스타일시트에서 컴파일된 것 — 그리고 글리프 주위의 같은 lucide svg 프레임입니다. 차이는 정확히 Vue의 계약이 타입 있는 Rust 아이콘 집합이 가지지 못한 런타임 능력을 요구하는 자리에 모여 있습니다:

- 글리프는 문자열이 아니라 타입 있는 `MdiIcon` 열거형입니다. Vue의 `name`은 런타임 레지스트리(위에서 말한 kebab 재철자와 조용한 `Info` 폴백 포함)를 거치지만, Rust 집합에는 런타임 레지스트리가 없습니다. 모르는 이름은 애초에 적을 수 없고, 폴백 글리프는 명시적인 `MdiIcon::Information`입니다.
- 기능 키 `close` / `back`는 미러되지 않습니다. 그 페이로드는 런타임에 호스트 설정에서 도착하는 날것의 SVG 문자열인데, 닫힌 열거형은 그것을 나를 수 없습니다. `MdiIcon::Close`는 내장 별칭이 해석되는 바로 그 글리프를 그립니다.
- `color`는 `tone: Option<IconTone>`이 됩니다. 같은 일곱 톤이며 `None`이 `color` 미설정을 대신합니다; 글리프는 `currentColor`를 유지합니다.
- `size`는 `GlyphSize`가 됩니다. `GlyphSize::Rung(IconSize::…)`는 두 쪽이 공유하는 단계 채널이고, `GlyphSize::Exact(px)`는 날것 lucide 채널 — svg의 `width`/`height` 속성, 단계 클래스 없음 — 을 미러합니다. Vue 쪽에서 날것의 lucide 아이콘을 놓는 사이트를 위한 것입니다.
- Rust 쪽은 Vue 사이트가 호스트 CSS와 아이콘을 감싸는 요소에 맡기는 것에 이름을 붙여 명시적으로 들고 있습니다: `svg_class`(svg 자신의 class 속성), `mechanism`(`Intrinsic`은 크기 속성을 유지하고 `ParentCss`는 그것을 떼어 호스트 규칙 혼자 상자를 소유하게 합니다), `glyph_box`와 `svg_attr_host`(마크업이 `span.hk-icon`과 그림에 끼어들지 않는 `display:contents` 호스트에 타는지 여부), 그리고 `stroke_width`(글리프별 stroke-width 속성).

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `name` | `String` | — | ✓ |
| `size` | <code>Number as PropType&lt;16 &#124; 20 &#124; 24 &#124; 32 &#124; 40 &#124; 48 &#124; 64&gt;</code> | `20` | — |
| `color` | <code>String as PropType&lt;"primary" &#124; "secondary" &#124; "accent" &#124; "success" &#124; "warning" &#124; "danger" &#124; "muted"&gt;</code> | — | — |

### Rust

**속성** — `HkIcon`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `icon` | `MdiIcon` | `MdiIcon::Help` | The glyph (Vue: the `name` string resolved through the lucide registry; here the typed member — see the file header delta). |
| `size` | `GlyphSize` | `GlyphSize::Rung(IconSize::S20)` | The size: a rung (`GlyphSize::Rung`, Vue's `HkIcon size`) or an exact pixel number (`GlyphSize::Exact`, a raw lucide icon's `size`). |
| `tone` | `Option<IconTone>` | `None` | The ink tone (Vue: `color`; unset keeps `currentColor`). |
| `svg_class` | `String` | `String::new()` | Extra classes for the glyph's `<svg>` — Vue's `class` ATTRIBUTE on the lucide component, which lands on the svg and nowhere else (`<ChevronRight size={14} class="hk-dtp-trigger-chev" />`). |
| `mechanism` | `GlyphMechanism` | `GlyphMechanism::Intrinsic` | WHO sizes the glyph — Vue's four mechanisms (see `GlyphMechanism`). |
| `glyph_box` | `GlyphBox` | `GlyphBox::Span` | Vue's `slot` prop: wrap the svg in `span.hk-icon` (see `GlyphBox`). |
| `svg_attr_host` | `bool` | `true` | Whether the `<svg>` is wrapped in the paint-inert `display:contents` host. |
| `stroke_width` | `Option<String>` | `None` | The svg's own `stroke-width` (Vue: a per-glyph `stroke-width` prop). |

<!-- api:end -->

## 접근성

- 래퍼는 role도 접근 가능한 이름도 없는 `<span class="hk-icon">`입니다. 자기 옆에 텍스트가 있는 장식 글리프는 정확히 침묵하는 것이 맞으며, 그것이 흔한 경우이고 호스트가 해 줄 것은 없습니다.
- 글리프가 *바로* 컨트롤의 콘텐츠일 때는 컨트롤이 그 이름을 줍니다. [HkIconButton](./icon-button.md)에서는 버튼의 `aria-label`이 이름이고, 평범한 `<button>` 안의 `HkIcon`은 그 버튼에 이름을 적어야 합니다.
- 글리프가 주변 텍스트에서 반복되지 않는 의미를 담을 때는 호스트가 소유한 호스트 엘리먼트에 `role="img"`와 `aria-label`을 두세요 — `HkIcon`은 둘 다 선언하지 않고, Vue의 JSX 타이핑은 컴포넌트가 선언한 프로퍼티만 받으므로 이들을 넘겨 주는 대신 아이콘을 감싸거나 버튼을 쓰세요.
- 이름은 컴파일 시점에 검증되지 않습니다. 오타 난 `name`은 타입 검사를 통과하고, `Info` 폴백을 렌더링하며, 스크린 리더 사용자는 호스트 레이블이 말하는 것을 듣게 됩니다 — 그 레이블은 이제 거짓입니다. 작성할 때 레지스트리와 이름을 대조해 확인하세요.
- 크기는 스타일이 아니라 클래스입니다: `16`은 텍스트와 나란히 놓는 표준 단계이고 `20`은 기본 본문 단계이며, 32 이상은 텍스트 행보다 독립형 표식을 위해 남겨 두세요.

## 관련 컴포넌트

- [HkIconButton](./icon-button.md) — 아이콘 버튼의 포커스 링과 레이블 배선을 갖춘, 실제 버튼으로서의 글리프 하나입니다.
- [HkIconButtonGroup](./icon-button-group.md) — 하나의 분할 트랙에 담긴 여러 아이콘 버튼입니다.
- [HkIconChip](./icon-chip.md) — 토큰과 상태를 위한, 색조 캡슐 속의 글리프입니다.
- [Badge](./badge.md) — 흔히 아이콘을 함께 담는 텍스트 레이블입니다.
- [Logo](./logo.md) — 브랜드 표식으로, 이미지나 톤으로 채운 플레이스홀더입니다.
