---
title: QrCode QR 코드
icon: qr-code
component:
  layer: layer1
  group: data-display
  order: 170
  vue: HkQrCode
  rust: QrCode
---

# QrCode QR 코드

`HkQrCode`는 임의의 페이로드 — 보통 2단계 인증 등록용 `otpauth://` URI — 에서 스캔 가능한 QR 코드를 렌더링됩니다. 코드는 항상 흰 카드 위의 어두운 모듈이고 앱 테마와 무관하므로 다크 모드에서도 스캔될 수 있습니다. 비어 있거나 공백만 있는 페이로드는 코드를 전혀 렌더링됩니다.

- 페이로드는 바이트 모드로 인코딩되고 버전은 자동 선택(1–40)되며 오류 정정 레벨은 전달한 값입니다. 따라서 문자열이 길어지면 그만큼 코드가 빽빽해집니다.
- 사용자가 입력하는 일회용 코드는 [HkOtpInput](./otp-input.md)의 역할입니다. QR 코드는 비밀값을 다른 기기로 넘기는 용도입니다.
- 복사 가능한 설정 링크는 [HkCopyBadge](./copy-badge.md)입니다. QR 코드는 그 문자열의 스캔해 달라는 쌍입니다.

## 임포트

```tsx
import { HkQrCode } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // QrCode, QrErrorCorrectionLevel
use hikari_components::prelude::*; // rsx!, VNode
```

두 형태 모두 같은 번들 인코더로 같은 행렬을 인코딩하므로 한 bd에서 렌더링됩니다 코드는 다른 쪽이 렌더링됩니다 코드와 모듈 수준에서 바이트 단위로 동일합니다. Vue 형태는 `watch`에서 다시 인코딩하고 Rust 형태는 매 렌더링됩니다마다 다시 인코딩하는데, 값을 전달하는 호스트에게는 같은 관촉 계약입니다.

## 페이로드와 크기

`value`는 페이로드이고, `size`는 CSS 픽셀로 렌더링됩니다 정사각형(기본 168)이며 `margin`은 모듈 단위의 조용한 영역(기본 2)입니다. 카드가 하양이 아니라면 조용한 영역을 최소 2 모듈 이상으로 유지하십시오 — 스캐너는 밝은 테두리로 코드를 찾습니다.

아래 Vue 펜스는 행렬을 그리고 Rust 펜스는 같은 페이로드를 SVG 그리드로 렌더링됩니다.

```hikari tsx
import { HkQrCode } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "24px", alignItems: "flex-start" };

export default () => (
  <div style={row}>
    <HkQrCode value="otpauth://totp/hikari:ada@example.com?secret=JBSWY3DPEHPK3PXQ&issuer=hikari" size={168} />
    <HkQrCode value="https://example.com/enrol?token=4f9a" size={120} margin={4} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        QrCode {
            value: "otpauth://totp/hikari:ada@example.com?secret=JBSWY3DPEHPK3PXQ&issuer=hikari".to_string(),
            size: 168.0,
        }
        QrCode {
            value: "https://example.com/enrol?token=4f9a".to_string(),
            size: 120.0,
            margin: 4.0,
        }
    }
}
```

## 오류 정정

`level`은 밀도와 복원력을 맞바꿀니다: `L`(약 7% 복원), `M`(기본값, 약 15%), `Q`(약 25%), `H`(약 30%). 급힌 위나 비스듬게 촬영될 표면에 인쇄하는 코드는 `Q`나 `H`가 맞고, 화면에서 깔끔하게 쓰는 코드는 `M`으로 좋습니다. 버전은 페이로드가 결정하므로 같은 문자열에 높은 레벨을 쓰면 같은 정사각형이 더 빽빽해집니다.

```hikari tsx
import { HkQrCode } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "flex-start" };

export default () => (
  <div style={row}>
    <HkQrCode value="https://example.com/enrol?token=4f9a" level="L" size={112} />
    <HkQrCode value="https://example.com/enrol?token=4f9a" level="M" size={112} />
    <HkQrCode value="https://example.com/enrol?token=4f9a" level="Q" size={112} />
    <HkQrCode value="https://example.com/enrol?token=4f9a" level="H" size={112} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:flex-start",
        QrCode {
            value: "https://example.com/enrol?token=4f9a".to_string(),
            level: QrErrorCorrectionLevel::L,
            size: 112.0,
        }
        QrCode {
            value: "https://example.com/enrol?token=4f9a".to_string(),
            level: QrErrorCorrectionLevel::M,
            size: 112.0,
        }
        QrCode {
            value: "https://example.com/enrol?token=4f9a".to_string(),
            level: QrErrorCorrectionLevel::Q,
            size: 112.0,
        }
        QrCode {
            value: "https://example.com/enrol?token=4f9a".to_string(),
            level: QrErrorCorrectionLevel::H,
            size: 112.0,
        }
    }
}
```

## 잉크, 반전, 캡션

`colorDark`와 `colorLight`가 모듈을 칠하고, `inverse`는 고급 다크 카드용으로 그들을 바꿉니다. 그러나 어두운 바탕에 밝은 코드는 많은 휴대폰 카메라가 초점을 잡기 어려워서 기본 밝은 카드가 대비가 높은 선택입니다. `label`은 코드 아래에 캡션을 렌더링하고 동시에 그 접근 가능한 이름이 됩니다. 레이블이 없으면 이름은 현지화된 "QR 코드"로 돌아갑니다.

Rust 미러는 canvas를 칠하는 대신 SVG를 내보냅니다(canvas 연산이 없습니다): 같은 모듈 그리드, 같은 `hk-qr-canvas` 클래스, 같은 카드입니다. 넘치는 페이로드는 두 형태 모두에서 모듈 없는 밝은 카드로 렌더링됩니다.

```hikari tsx
import { HkQrCode } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "24px", alignItems: "flex-start" };

export default () => (
  <div style={row}>
    <HkQrCode value="https://example.com/enrol?token=4f9a" label="Enrolment link" size={132} />
    <HkQrCode value="https://example.com/enrol?token=4f9a" label="Inverse" size={132} inverse />
    <HkQrCode value="  " label="Nothing to encode" size={132} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        QrCode {
            value: "https://example.com/enrol?token=4f9a".to_string(),
            label: "Enrolment link".to_string(),
            size: 132.0,
        }
        QrCode {
            value: "https://example.com/enrol?token=4f9a".to_string(),
            label: "Inverse".to_string(),
            size: 132.0,
            inverse: true,
        }
        QrCode {
            value: "  ".to_string(),
            label: "Nothing to encode".to_string(),
            size: 132.0,
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `value` | `String` | `""` | — |
| `size` | `Number` | `168` | — |
| `margin` | `Number` | `2` | — |
| `level` | `String as PropType<QrErrorCorrectionLevel>` | `"M"` | — |
| `colorDark` | `String` | `"#000000"` | — |
| `colorLight` | `String` | `"#ffffff"` | — |
| `inverse` | `Boolean` | `false` | — |
| `label` | `String` | `""` | — |
| `disabled` | `Boolean` | `false` | — |

### Rust

**속성** — `QrCode`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `value` | `String` | `""` | Payload to encode (Vue default `""`); whitespace-only renders nothing. |
| `size` | `f64` | `168.0` | Rendered square size in CSS px (Vue default 168). |
| `margin` | `f64` | `2.0` | Quiet-zone width in modules (Vue default 2). |
| `level` | `QrErrorCorrectionLevel` | `QrErrorCorrectionLevel::M` | Error-correction level (Vue default `"M"`). |
| `color_dark` | `String` | `"#000000".to_string()` | Dark module ink (Vue default `"#000000"`). |
| `color_light` | `String` | `"#ffffff".to_string()` | Light module ink (Vue default `"#ffffff"`). |
| `inverse` | `bool` | `false` | Swap dark/light (advanced use with a dark card; Vue default false). |
| `label` | `String` | `""` | Optional caption under the QR (also the accessible name when set). |
| `disabled` | `bool` | `false` | Declared in Vue and never read there — kept inert for prop parity (see the header delta). |

<!-- api:end -->

## 접근성

- 코드는 이름이 있는 이미지입니다: `role="img"`와 `aria-label`이고, 두 번째는 `label`이 있으면 그 값, 없으면 현지화된 "QR 코드"입니다. 맨 "QR 코드"라는 이름은 스크린 리더 사용자에게 무엇을 스캔하는지 말하지 않습니다 — 페이로드에 사람이 필요로 하는 목적이 있으면 항상 `label`을 전달하십시오.
- 캡션은 이름을 대체하는 것이 아니라 보이는 텍스트입니다: 보조 기술은 이름을, 눈으로 보는 사용자는 캡션을 읽습니다.
- 카드 내부에 포커스를 받는 것은 없고 이벤트도 발생하지 않습니다. QR 코드는 정적 표면입니다.
- 밝은 카드는 장식이 아니라 의도적입니다: 다크 모드가 모듈의 색을 바꿔서는 안 되는데, 대비가 낮거나 반전된 코드는 스캔되지 않기 때문입니다. 사용자 정의 `colorDark` / `colorLight` 쌍은 배포 전에 대비를 확인하십시오.

## 관련 컴포넌트

- [HkCopyBadge](./copy-badge.md) — 같은 등록 토큰의 복사 가능한 문자열 버전입니다.
- [HkOtpInput](./otp-input.md) — 입력하는 일회용 코드 필드로, 2단계 인증 흐름의 다른 절반입니다.
- [Comment](./comment.md) — 스캔 대상이 스레드 노트에서 공유될 때 쓰는 댓글 블록입니다.
