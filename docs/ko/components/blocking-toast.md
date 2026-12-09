---
title: 차단 토스트
icon: octagon-alert
component:
  layer: layer2
  group: popovers
  order: 190
  vue: HkBlockingToast
  rust: BlockingToast
  rust_parts: [BlockingToastCard]
---

# BlockingToast 차단 토스트

`HkBlockingToast`는 토스트 모양의 흐름 차단 동의 프롬프트를 렌더링합니다: 일시적 스택이 쓰는 것과 같은 고정된 상단 끝 칼럼에 있는 컴팩트 카드로, 톤 글리프, 선택적 굵은 제목, 메시지, Confirm 버튼, Cancel ✕를 담습니다. 자동으로 사라지지 않습니다 — 흐름은 사용자의 답을, 또는 선택적 타임아웃을 기다립니다. 게이트 `useBlockingToast` / `use_blocking_toast`의 렌더러이며, `BlockingToastCard`는 이 카드 하나( Vue: `HkBlockingToastCard`)로, 그것을 배치하는 호스트와 함께 문서화됩니다.

- 답이 호출 지점을 차단할 때( "Remove this device?", "Let this group's admins view your usage?" ) 그리고 가운데 모달이 너무 무거울 때 사용하십시오.
- 사용자가 무시할 수 있는 메시지는 [Toast](./toast.md)이고, 한동안 유지되는 조건은 [PersistentToast](./persistent-toast.md)입니다.
- 프롬프트는 **쌓입니다**: `showBlockingToast` 호출마다 즉시 자기 카드를 렌더링하고 독립적으로 정리됩니다. 두 번째 프롬프트가 첫 번째를 기다리는 일은 없습니다.

## 임포트

```tsx
import {
  HBlockingToast,
  useBlockingToast,
  showBlockingToast,
  resolveBlockingToast,
  clearBlockingToasts,
} from "@celestia-island/hikari";
import type { BlockingToastItem, BlockingToastOptions, BlockingToastVariant } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // BlockingToast, BlockingToastCard, BlockingToastItem,
                                   // BlockingToastOptions, BlockingToastVariant, BlockingToastOutcome,
                                   // BlockingToastStore, use_blocking_toast, show_blocking_toast,
                                   // resolve_blocking_toast, clear_blocking_toasts, blocking_toast_timeout_ms
use hikari_components::prelude::*; // BlockingToastProps, BlockingToastCardProps, rsx!, VNode, Callback
```

Vue 컴포넌트는 **`HBlockingToast`**로 내보내집니다(`HkBlockingToast`가 아닙니다). Rust 형태는 호스트용 `BlockingToast(BlockingToastProps { … })`와 카드 하나용 `BlockingToastCard(BlockingToastCardProps { … })`입니다.

## 질문하기: Vue는 promise, Rust는 콜백

`showBlockingToast(message, options)`는 Vue에서 `Promise<boolean>`을 반환합니다: Confirm이면 `true`, Cancel **또는** 타임아웃이면 `false`입니다. Rust 게이트에는 기다릴 것이 없으므로 결과가 콜백으로 옵니다 — `BlockingToastOptions`의 `on_confirm`, `on_cancel`, `on_timeout`입니다 — 그리고 Vue가 하나로 접는 두 결과가 분리되어 유지되는데, 타임아웃은 보통 다른 문구를 원하기 때문입니다. Vue의 형태를 되찾으려면 같은 핸들러를 `on_cancel`과 `on_timeout`에 넘기십시오. `resolveBlockingToast(id, true)`는 프롬프트를 프로그래밍 방식으로 정리하고, `clearBlockingToasts()`는 대기 중인 모든 프롬프트를 취소로 정리합니다.

게이트는 큐에서 렌더링하므로 호스트를 셸 수준에서, 토스트 호스트 옆에 **한 번** 마운트하십시오. 모든 카드는 `role="alertdialog"`와 `aria-label` = `title ?? message`를 지니며, Confirm 버튼은 danger 카드에서 `danger`, 나머지 둘에서 `primary`이고 항상 small입니다. Cancel은 크기 24의 하우스 ghost ✕로, 접근 가능한 이름이 해석된 취소 레이블이며, 버튼 순서는 **주요 동작이 먼저(왼쪽), 닫기가 두 번째(오른쪽)** 입니다 — 다른 확인 표면들과 같은 순서입니다.

```hikari tsx
import { ref } from "vue";
import { HBlockingToast, showBlockingToast } from "@celestia-island/hikari";

const answer = ref<string | null>(null);

async function removeDevice() {
  const confirmed = await showBlockingToast("Disconnect `laptop-14` from your account?", {
    title: "Remove device",
    confirmLabel: "Remove",
    cancelLabel: "Keep device",
    variant: "danger",
    timeoutMs: 30000,
  });
  answer.value = confirmed ? "removed" : "kept";
}

removeDevice();

export default () => (
  <div>
    <HBlockingToast />
    <p>{`Decision: ${answer.value ?? "pending"}`}</p>
  </div>
);
```

```hikari rust
rsx! {
    div {
        BlockingToastCard {
            item: BlockingToastItem {
                id: 4002,
                title: Some("Remove device".to_string()),
                message: "Disconnect `laptop-14` from your account?".to_string(),
                confirm_label: Some("Remove".to_string()),
                cancel_label: Some("Keep device".to_string()),
                variant: BlockingToastVariant::Danger,
                timeout_ms: blocking_toast_timeout_ms(Some(30000)),
                ..Default::default()
            },
        }
    }
}
```

두 카드 모두 같은 질문을 합니다. TSX 쪽은 살아 있습니다: Remove나 Keep device를 누르면 그 아래 줄이 `removed`나 `kept`로 바뀌고, 30초 그대로 두면 `kept`로 바뀝니다 — 타임아웃은 취소와 같은 값인 `false`로 정리됩니다. Rust 카드는 정지 화면입니다: danger 톤, `Alert` 글리프, danger 버튼의 Remove, ✕의 이름인 Keep device입니다. 샘플에서 눌러도 아무것도 정리되지 않습니다. 문서 페이지가 어떤 스토어도 마운트하지 않기 때문입니다.

## 톤, 레이블, Rust 이음새

톤은 세 가지입니다: `info`(기본값, "Confirm"), `warning`(`AlertTriangle` 글리프), `danger`(파괴적 동작)입니다. 모든 레이블은 i18n으로 대체됩니다 — `hikari::blockingToast.confirm` / `hikari::blockingToast.cancel` — 따라서 `confirmLabel` / `cancelLabel`이 없는 카드도 사용자의 언어로 읽히며, 취소 텍스트는 **오직** ✕의 접근 가능한 이름(`aria-label` + `title`)에만 존재하고 보이는 텍스트로는 절대 나오지 않습니다.

> **소스에 선언된 Rust 차이들.** Rust 확인 버튼은 Rust `Button`(이제는 `HButton`의 미러이며 같은 `hk-btn*` 클래스를 출력함)을 조립하지 않고 `hk-btn*` 계약(`hk-btn hk-btn-primary hk-btn-sm`)을 직접 출력합니다 — 차이는 코드 형태이지 마크업이 아닙니다. 컨테이너는 카드별 인라인 z-index 없이(시트의 밴드가 카드 순서를 정하고, 최신 것이 마지막입니다) 제자리에 렌더링됩니다. 전환과 떠나기 형상 고정은 재현되지 않으며, lucide의 `XCircle` / `CheckCircle`은 그 이름들이 그리는 글리프가 아니어서(패키지에는 `circle-alert`와 `check`가 있습니다) danger 글리프는 `MdiIcon::Alert`입니다.

> **Rust 공백.** `BlockingToast`는 prop을 `items`(`Option<Vec<BlockingToastItem>>`, `None`이면 공유 큐를 렌더링합니다)로 받습니다 — 문서 페이지가 큐에 넣지 않은 카드를 보여 줄 prop이 없고, 펜스 안의 `BlockingToast { items: … }`는 빌드되지 않습니다: `error[E0422]: cannot find struct, variant or union type 'BlockingToastProps' in this scope`. `BlockingToastOptions`는 Vue 옵션이 데이터만 담는 것과 달리 `on_confirm` / `on_cancel` / `on_timeout`도 지니므로, 카드는 `BlockingToastItem`으로 직접 만드십시오. `timeout_ms: blocking_toast_timeout_ms(Some(n))`은 스토어가 적용하는 것과 같은 정규화입니다(`Some(0)`은 "타임아웃 없음"을 뜻합니다).

```hikari rust
rsx! {
    div {
        BlockingToastCard {
            item: BlockingToastItem {
                id: 4001,
                title: Some("Attack blocked".to_string()),
                message: "snowfox tried to take 14 damage; 6 absorbed by the ward.".to_string(),
                confirm_label: Some("Retaliate".to_string()),
                variant: BlockingToastVariant::Warning,
                ..Default::default()
            },
        }
    }
}
```

같은 표면의 경고 카드입니다: 삼각형 글리프, 제목 줄, 메시지, 그리고 확인 레이블로 Retaliate가 있습니다. `cancel_label`이 비어 있으므로 ✕의 이름은 i18n 기본값 "Cancel"로 정해집니다 — 이름이 빠진 것이 아니라 대체 경로가 동작한 것입니다.

<!-- api:start -->
## API

### Vue

### Rust

**속성** — `BlockingToast`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `items` | `Option<Vec<BlockingToastItem>>` | `None` | Render exactly these cards instead of the shared queue (keeps the card layer usable standalone / in tests). |
| `class` | `String` | `""` | — |


**속성** — `BlockingToastCard`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `item` | `BlockingToastItem` | `Default::default()` | — |
| `on_resolve` | `Option<Callback<bool>>` | `None` | Fired with `true` on confirm and `false` on cancel (Vue: the `confirm` / `cancel` emits). |

<!-- api:end -->

## 접근성

- 카드는 `aria-label` = `title ?? message`인 `role="alertdialog"`이므로, 알림은 본문을 그대로 읽지 않고 질문의 이름을 댑니다.
- 모달과는 다릅니다: 포커스 트랩도, 스크롤 잠금도, 초기 포커스도 없습니다 — 프롬프트가 기다리는 동안 사용자는 다른 곳에서 계속 작업합니다. 카드는 일반 Tab 순서로 도달하며 **라이브 영역이 아니므로**, 대기 중인 프롬프트가 무관한 갱신마다 다시 알려지지 않습니다.
- Confirm 버튼의 보이는 텍스트가 곧 그 이름입니다. Cancel 컨트롤은 아이콘 버튼으로 `aria-label`과 `title`이 해석된 취소 레이블이므로, 버튼이 ✕만 보여 줘도 "Keep device"가 들립니다.
- 순서는 의미를 두 번 부호화합니다: 글리프가 톤의 이름을 대고, primary/dismiss 순서(확인은 왼쪽, 취소는 오른쪽)는 확인 표면 전반의 하우스 관례입니다.
- 타임아웃은 보조 기술에 조용합니다: 프롬프트가 만료된다고 알리는 것이 없습니다. 마감이 중요하다면 메시지에 적으십시오.

## 관련 컴포넌트

- [Toast](./toast.md) — 이 카드들이 옆에 놓이는 일시적 스택입니다.
- [IconButton](./icon-button.md) — 취소가 타는 ghost ✕ 자리입니다.
- [Button](./button.md) — 확인 버튼이 간격과 레이블 span을 복제해 오는 버튼 계열입니다.
- [PersistentToast](./persistent-toast.md) — 한 번 묻는 대신 조건이 유지되는 동안 머무는 칩입니다.
