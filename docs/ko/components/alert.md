---
title: Alert 알림
icon: triangle-alert
component:
  layer: layer1
  group: feedback
  order: 10
  vue: HkAlert
  rust: Alert
---

# Alert 알림

`HkAlert`는 정적인 메시지 스트립입니다: 하나의 글리프, 선택적으로 굵게 표시되는 제목, 한 줄의 본문으로 이루어지며, 네 가지 의미 변형 중 하나의 잉크로 칠해집니다. 페이지, 카드, 폼의 흐름 안에 놓이며, 떠다니지 않고, 만료되지 않고, 포커스를 가져가지도 않습니다.

- 스스로 나타나고 모서리에서 밀려 들어왔다가 스스로 사라지는 것은 사용자에게 잠깐 보이는 일시적 알림이지, 여기서 말하는 알림이 아닙니다.
- 페이지를 계속 진행하기 전에 결정이 필요한 동작은 메시지 스트립이 아니라 [HkConfirmDialog](./confirm-dialog.md)나 [HkModal](./modal.md)에 속합니다.

## 임포트

```tsx
import { HkAlert, type AlertVariant, type AlertSize } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Alert, AlertVariant, AlertSize
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

## 변형

`variant`는 잉크이자 알림 톤입니다: `error`(기본값), `warning`, `info`, `success`. 각 변형은 글리프도 함께 고릅니다 — `error`와 `warning`에는 삼각형, `info`에는 정보 표시, `success`에는 체크 표시 — 그래서 색상이 인지되기 전에도 메시지가 올바르게 읽힙니다.

```hikari tsx
import { HkAlert } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px" };

export default () => (
  <div style={column}>
    <HkAlert variant="error" message="The card was declined by the bank." />
    <HkAlert variant="warning" message="Your session expires in 5 minutes." />
    <HkAlert variant="info" message="Nightly backups run at 02:00 UTC." />
    <HkAlert variant="success" message="Your changes have been saved." />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        Alert { variant: AlertVariant::Error, message: "The card was declined by the bank.".to_string() }
        Alert { variant: AlertVariant::Warning, message: "Your session expires in 5 minutes.".to_string() }
        Alert { variant: AlertVariant::Info, message: "Nightly backups run at 02:00 UTC.".to_string() }
        Alert { variant: AlertVariant::Success, message: "Your changes have been saved.".to_string() }
    }
}
```

## 제목, 크기, 배너

`title`은 본문 위에 굵은 제목을 붙입니다. `size`는 글자 크기를 `sm`에서 `md`(기본값)를 거쳐 `lg`까지 단계로 바꾸고, `banner`는 스트립을 페이지 헤더 바로 아래에 붙는 전체 폭 표시로 바꿉니다. `padding`은 공유 컨테이너 단계 — `none`, `xs`, `sm`, `md`, `lg` — 중 하나로 박스 자체의 간격을 재정의하며, 모든 컨테이너가 사용하는 동일한 `--hk-pad` 사용자 지정 속성에 기록되므로 스타일시트 하나가 두 렌더러를 모두 담당합니다. 아래 Rust 예제는 크기 단계만 보여 줍니다: `padding` 필드는 미러(`Option<HkPad>`)에 존재하지만, `HkPad` 타입은 문서에 나온 `use hikari_components::*`와 prelude 임포트로는 접근할 수 없어 예제에서 그 타입을 적을 수 없습니다 — 이 페이지가 아니라 업스트림에서 고칠 재노출 공백입니다.

```hikari tsx
import { HkAlert } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px" };

export default () => (
  <div style={column}>
    <HkAlert
      variant="error"
      title="We could not reach the server"
      message="Your draft is kept locally. Retry once the network is back."
    />
    <HkAlert variant="info" message="Compact step" size="sm" padding="xs" />
    <HkAlert variant="warning" message="The database is read-only for maintenance." banner />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        Alert {
            variant: AlertVariant::Error,
            title: Some("We could not reach the server".to_string()),
            message: "Your draft is kept locally. Retry once the network is back.".to_string(),
        }
        Alert {
            variant: AlertVariant::Info,
            message: "Compact step".to_string(),
            size: AlertSize::Sm,
        }
        Alert {
            variant: AlertVariant::Warning,
            message: "The database is read-only for maintenance.".to_string(),
            banner: true,
        }
    }
}
```

## 닫기와 사용자 지정 콘텐츠

`closable`이 있으면 스트립 끝쪽에 ✕가 붙고, 이를 누르면 `close`가 발생합니다. Vue는 누르는 순간 인스턴스 자체를 닫으므로 — `v-model`이 없어 다시 보여주려면 호출 지점에서 다시 마운트해야 합니다. Rust 미러에는 숨을 로컬 상태가 없습니다: `visible`이 `true`인 동안 계속 렌더링하고, `on_close`를 발생시키며, 호스트가 `visible`을 뒤집거나 알림을 언마운트합니다 — 아래 두 번째 단계가 보여주는 형태가 바로 그것입니다.

`icon` 슬롯(Rust: `icon` 엘리먼트 프로퍼티)은 변형의 글리프를 대체하고, 기본 슬롯(Rust: `body`)은 `message` 텍스트를 대체합니다.

```hikari tsx
import { HkAlert } from "@celestia-island/hikari";
import { HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px" };

export default () => (
  <div style={column}>
    <HkAlert
      variant="info"
      closable
      message="A new version is available."
      onClose={() => {}}
      v-slots={{ icon: () => <HkIcon name="Package" size={20} /> }}
    />
    <HkAlert variant="success" title="Import finished" message="312 rows added, 4 skipped." />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        Alert {
            variant: AlertVariant::Info,
            message: "A new version is available.".to_string(),
            closable: true,
            icon: Some(rsx! { Icon { icon: MdiIcon::Package, size: 18 } }),
        }
        Alert {
            variant: AlertVariant::Success,
            title: Some("Import finished".to_string()),
            message: String::new(),
            body: Some(rsx! { span { "312 rows added, 4 skipped." } }),
        }
    }
}
```

## 접근성

- 따로 끄지 않는 한 루트에 라이브 영역이 붙습니다: `error`와 `warning`은 `role="alert"`와 `aria-live="assertive"`를, `info`와 `success`는 `role="status"`와 `aria-live="polite"`를 게시합니다. 스트립 전체가 하나의 영역이므로 제목과 본문이 함께 알려집니다.
- 라이브 영역은 등록된 뒤에 삽입되거나 변경된 콘텐츠만 알립니다. 마운트 시점에 이미 존재하던 알림은 정적 텍스트처럼 문서 순서대로 읽힙니다. 조건이 나타날 때 알림을 마운트하세요. 저장소 내 사용처들도 바로 그렇게 사용합니다.
- `ownsLiveRegion={false}`는 시각적 표현은 유지하면서 `role` / `aria-live` 쌍을 제거합니다 — 이미 그 영역을 소유한 컨테이너 안에 중첩된 알림을 위한 것입니다. 이 옵트아웃이 없으면 중첩된 알림이 두 번 알려지게 됩니다.
- 색상에만 의존하지 마세요: 변형 글리프가 잉크와 같은 의미를 전달합니다.
- ✕는 접근 가능한 이름(`hikari::alert.close`, 없으면 "Close")을 가진 표준 아이콘 버튼이며, 스트립에서 포커스를 받을 수 있는 유일한 부분입니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `variant` | `String as PropType<AlertVariant>` | `"error"` | — |
| `message` | `String` | — | ✓ |
| `title` | `String` | `undefined` | — |
| `closable` | `Boolean` | `false` | — |
| `banner` | `Boolean` | `false` | — |
| `size` | `String as PropType<AlertSize>` | `"md"` | — |
| `padding` | `String as PropType<HkPad>` | `undefined` | — |
| `ownsLiveRegion` | `Boolean` | `true` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `close` | — |

### Rust

**속성** — `Alert`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `variant` | `AlertVariant` | `AlertVariant::Error` | Semantic variant; also picks the default icon and the ink color. |
| `message` | `String` | `""` | Body text (Vue: `message`, required). |
| `title` | `Option<String>` | `None` | Optional bold heading above the body (`hk-alert-title`). |
| `closable` | `bool` | `false` | Render the ✕ button; clicking hides this instance and fires `AlertProps::on_close`. |
| `banner` | `bool` | `false` | Full-width banner presentation (`hk-alert-banner`). |
| `size` | `AlertSize` | `AlertSize::Md` | Size step (`hk-alert-{size}`). |
| `padding` | `Option<HkPad>` | `None` | Shared container-padding override (`--hk-pad`; see `utils::pad`). |
| `owns_live_region` | `bool` | `true` | Mirror of the Vue `ownsLiveRegion` prop (default `true`): `false` drops the root's `role`/`aria-live` pair while keeping the visuals, for an alert nested inside a container that already owns the live region (the failed `HkAuthHandoff` card). |
| `icon` | `Option<Element>` | `None` | Icon slot: replaces the per-variant default icon. |
| `body` | `Option<Element>` | `None` | Body slot (Vue: the default slot). |
| `visible` | `bool` | `true` | Keep rendering the alert (Vue: the uncontrolled local dismissal flag; see the file-header delta — the host owns this on the Rust side). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the ✕ button is clicked; the host flips `visible`. |
| `class` | `String` | `""` | — |

<!-- api:end -->

## 관련 컴포넌트

- [HkSpinner](./spinner.md) — 메시지 없이 인라인으로 바쁨을 표시하는 지표입니다.
- [HkEmptyState](./empty-state.md) — 아직 콘텐츠가 없는 영역을 위한 플레이스홀더이며, 로딩 변형도 포함합니다.
- [HkLoadingVeil](./loading-veil.md) — 탐색이 끝날 때까지 기다리는 동안 띄우는 차단형 오버레이입니다.
- [Button](./button.md) — 알림이 자주 가리키는 텍스트 동작입니다.
- [HkConfirmDialog](./confirm-dialog.md) — 되돌릴 수 없는 단계 전에 확인을 받습니다.
