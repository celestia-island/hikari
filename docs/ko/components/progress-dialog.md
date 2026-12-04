---
title: ProgressDialog 진행 대화 상자
icon: loader-circle
component:
  layer: layer2
  group: dialogs
  order: 50
  vue: HkProgressDialog
  rust: ProgressDialog
---

# ProgressDialog 진행 대화 상자

`HkProgressDialog`는 **싱글턴** 작업 창입니다. prop이 아니라 서비스 호출로 열리는 전역 표면 하나로, 제목, 확정 진행 막대 또는 무기한 스피너 중 하나, 그리고 스크롤되는 로그 꼬리를 보여 줍니다. `closable: false`로 [HkModal](./modal.md) 위에 렌더링되므로, 사용자가 작업 도중 Escape를 눌러 닫을 수 없습니다.

- 긴 작업이 퍼센트만이 아니라 말로도 진행을 보고할 때 쓰십시오. 임포트, 빌드, 마이그레이션, 배치 업로드 등입니다.
- 애플리케이션에는 이것이 정확히 **하나** 있습니다. 그것이 요점입니다. 호출자는 컴포넌트를 렌더링하지 않고 `showProgressDialog({ title })`를 호출해 줄과 값을 밀어 넣을 핸들을 받습니다. 동시 작업 둘은 같은 표면을 다툴 것이므로, 줄을 세우거나 두 번째 작업에 자체 본문을 주십시오.
- 작은 인라인 표시기에는 막대 자체([ProgressBar](./progress-bar.md))나 [Spinner](./spinner.md)를 쓰십시오. 사용자가 *닫을 수 있는* 모달에는 [Modal](./modal.md)을 쓰십시오.

## 임포트

```tsx
import { HkProgressDialog } from "@celestia-island/hikari";
import { showProgressDialog, useProgressDialog } from "@celestia-island/hikari/composables/useProgressDialog";
```

```rust
use hikari_components::*;          // ProgressDialog, use_progress_dialog, show_progress_dialog,
                                   // ProgressDialogHandle, ProgressDialogState, MAX_LOG_LINES
use hikari_components::prelude::*; // rsx!, VNode
```

두 구현은 같은 방식으로 내보내지 않으며, 이 페이지를 바탕으로 코드를 쓰기 전에 알아야 할 가장 큰 사항입니다.

- **Vue**는 표면 컴포넌트(`HkProgressDialog`)를 패키지 배럴에서 내보내지만, 서비스(`showProgressDialog`, `useProgressDialog`, `ProgressDialogHandle` 타입)는 `@celestia-island/hikari`에서 **재내보내지지 않습니다**. 위 임포트처럼 패키지의 `./composables/*` 서브패스로만 도달할 수 있습니다.
- **Rust**는 컴포넌트(`ProgressDialog`)와 서비스 전체(`show_progress_dialog`, `use_progress_dialog`, `ProgressDialogHandle`, `ProgressDialogState`, `MAX_LOG_LINES`)를 크레이트 루트에서 내보내므로, 통상의 glob이 모두 집어 갑니다.

Rust `ProgressDialog`는 이 계열의 "모든 prop을 생략할 수 있다" 규칙의 예외입니다. **prop을 전혀 받지 않습니다.** 렌더링하는 모든 것이 싱글턴 저장소에서 오며, 그래서 Rust 펜스는 인자를 넘겨 열린 창을 칠할 수 없고, 아래 예제는 저장소를 먼저 열어야 합니다.

## 저장소 하나, 동사 셋

`showProgressDialog({ title })`(Rust: `show_progress_dialog(title)`)는 저장소를 만들거나 **초기화**하고(제목 설정, 로그 비움, `value`를 `null`로, `max`를 `100`으로, `open`을 true로) 핸들을 반환합니다. 핸들에는 양쪽 모두 정확히 세 동사가 있습니다.

- `log(line)`은 줄 하나를 덧붙입니다. 200줄을 넘으면 앞부분이 잘리므로(Vue의 `MAX_LOG_LINES`, Rust의 공개 `MAX_LOG_LINES`), 수다스러운 작업이 DOM을 끝없이 키우지 않습니다.
- `setProgress(done, total?)`은 값과, 총계가 주어지면 분모를 설정합니다. 총계가 없으면 이전 `max`를 유지하며, 양쪽이 같은 규칙입니다.
- `close()`는 `open`을 false로 뒤집습니다.

**`showProgressDialog` 호출은 모두 저장소 전체를 초기화합니다.** 제목만이 아니라 로그도 비워지고 진행은 무기한으로 돌아갑니다. 따라서 앞선 줄을 유지하려는 2단계 작업은 두 번째를 여는 대신 첫 핸들을 재사용해야 합니다. 애플리케이션마다 저장소가 하나이므로, 작업 도중 그것을 여는 두 번째 호출자는 첫 번째의 창을 조용히 가져갑니다.

`value`가 `null`인 동안 본문은 가운데 스피너를 보여 주고, `setProgress`가 실행되는 즉시 백분율 레이블이 붙은 작은 진행 막대를 보여 줍니다. 표시기 아래의 로그는 `.s-progress-dialog-log`라는 모노스페이스 창에 있고, 줄이 적어도 하나 있을 때만 렌더링됩니다.

```hikari tsx
import { HkProgressDialog } from "@celestia-island/hikari";
import { showProgressDialog } from "@celestia-island/hikari/composables/useProgressDialog";

// The service is a module singleton: opening it here paints the surface on
// this very card, which keeps the preview self-contained.
const handle = showProgressDialog({ title: "Importing records" });
handle.log("Reading people.csv");
handle.log("12 columns detected");
handle.setProgress(42, 120);

export default () => <HkProgressDialog />;
```

```hikari rust
// The store is a thread-local singleton: `show_progress_dialog` resets it and
// returns the handle the fence below reads its state from.
let handle = show_progress_dialog("Importing records");
handle.log("Reading people.csv");
handle.log("12 columns detected");
handle.set_progress(42.0, Some(120.0));
rsx! {
    ProgressDialog {}
}
```

두 카드 모두 같은 창을 보여 줍니다. 제목, 레이블이 붙은 42/120 막대, 두 줄의 로그입니다. 넘길 prop이 없습니다. 표면이 싱글턴을 읽으므로 상태를 먼저 심어야 합니다.

## 로그, 스크롤, 두 가지 형태

로그 창은 **자체 스크롤 영역이 아닙니다.** 모달 본문 스크롤러 안에서 상한 없이 자라며, 그 스크롤러가 창의 유일한 스크롤바입니다(2026-09-08 감사에서 창이 지니던 중첩 레일을 제거했습니다). 이어서 Vue는 줄이 도착할 때마다 그 창을 바닥까지 스크롤해 최신 줄을 보이게 합니다. 그 꼬리 감시자는 DOM 측정이 필요하고, Rust 미러는 그것을 뺐으므로 로그는 그저 자라고 스크롤은 호스트의 일입니다.

`close()`가 창이 사라지는 유일한 방법입니다. 모달이 `closable: false`로 렌더링되고 컴포넌트의 `update:modelValue` 핸들러가 의도적인 무동작이기 때문입니다. 호출자가 계획해야 할 결과가 하나 있습니다. **✕는 결코 렌더링되지 않고, Escape나 오버레이 누름도 창을 닫지 않습니다.** 작업이 멈출 수 있다면 사용자에게 다른 출구를 주십시오. 둘레 페이지의 취소 버튼, `close()`를 호출하는 감시 타이머 등입니다.

**[D]** `use_progress_dialog()`(Rust) / `useProgressDialog()`(Vue)는 사본이 아니라 원시 저장소를 반환합니다(Rust에서는 `Signal<ProgressDialogState>`). 모든 호출이 같은 핸들의 복제를 반환하므로 읽는 두 컴포넌트가 같은 상태를 봅니다. Vue의 저장소는 `reactive` 객체라서 `state.logs`를 읽는 컴포넌트는 줄이 도착하면 다시 렌더링합니다. Rust의 읽기는 `ProgressDialog`가 렌더링할 때 찍은 스냅숏이고, 호스트는 시그널이 바뀌면 다시 렌더링합니다.

```hikari tsx
import { HkProgressDialog } from "@celestia-island/hikari";
import { showProgressDialog, useProgressDialog } from "@celestia-island/hikari/composables/useProgressDialog";

const handle = showProgressDialog({ title: "Rebuilding index" });
handle.log("Scanning 1 of 4 shards");

// Reading the store directly is the escape hatch for a page that wants to
// render its own status line beside the window.
const state = useProgressDialog();

export default () => (
  <div>
    <HkProgressDialog />
    <p>{`Open: ${String(state.open)} — ${state.logs.length} line(s) buffered`}</p>
  </div>
);
```

```hikari rust
let handle = show_progress_dialog("Rebuilding index");
handle.log("Scanning 1 of 4 shards");
// No `set_progress` call: `value` stays `None`, so the surface draws the
// indeterminate spinner instead of the bar.
let state = use_progress_dialog();
let buffered = state.read().logs.len();
rsx! {
    div { style: "display:grid;gap:8px",
        ProgressDialog {}
        p { {format!("{buffered} line(s) buffered")} }
    }
}
```

무기한 분기입니다. `setProgress` 호출이 없으면 창은 스피너와 로그를 보여 주며, 퍼센트를 보고할 수 없는 작업에 맞는 형태입니다.

## Vue 전용인 것, 미러가 빼는 것

- **제목, 폭, 닫을 수 있음.** 두 형태 모두 같은 크롬을 고정합니다. `closable: false`와 `30rem` 폭입니다. 둘 다 구성할 수 없으므로, 제목이 긴 작업은 창을 넓히는 대신 잘립니다.
- **꼬리 따라가기.** Vue는 추가할 때마다 창을 최신 줄로 스크롤합니다. Rust 미러에는 측정 단계가 없어 로그가 그저 자라고 호스트가 스크롤합니다.
- **런타임 등록.** Vue의 서비스는 처음 쓸 때 스스로 런타임 레지스트리(`readHkRuntime("progressDialog")`)에 보고하므로 살아 있는 대화 상자 트리를 조사할 수 있습니다. Rust 저장소에는 대응물이 없습니다.
- **`afterLeave` 없음, 뒤로 가기 가드 없음.** 표면은 양쪽 모두 이탈 이벤트를 노출하지 않습니다. Vue의 모달은 뒤로 가기 제스처를 위해 히스토리 항목을 밀어 넣겠지만, 가드는 `closable`에 걸려 있고 여기서는 `false`이므로 창이 뒤로 가기를 결코 소비하지 않으며, Rust 프레임에는 둘 다 없습니다.

```hikari tsx
import { HkProgressDialog } from "@celestia-island/hikari";
import { showProgressDialog } from "@celestia-island/hikari/composables/useProgressDialog";

const handle = showProgressDialog({ title: "Exporting archive" });
handle.setProgress(0, 3);
handle.log("Packing documents");
handle.log("Packing images");

export default () => <HkProgressDialog />;
```

```hikari rust
let handle = show_progress_dialog("Exporting archive");
handle.set_progress(0.0, Some(3.0));
handle.log("Packing documents");
handle.log("Packing images");
rsx! {
    ProgressDialog {}
}
```

단계 수만 있는 작업: `setProgress(0, 3)`이 처음에 분모를 고정하므로, 이후 총계 없이 호출하는 모든 `setProgress(n)`이 막대를 세 칸에 두고 채움만 움직입니다.

<!-- api:start -->
## API

### Vue

### Rust

**속성** — `ProgressDialog`

<!-- api:end -->

위의 두 표가 의도적으로 비어 있는 이유는, 두 형태 모두 여기서는 prop이 없는 것으로 읽히고 생성
블록이 제목만 찍어 그렇게 말하기 때문입니다. **`ProgressDialog`는 prop을 전혀 선언하지 않으며**
(빈 구조체조차 아님) Vue 표면도 선언하지 않습니다. 두 컴포넌트의 계약 전체는 싱글턴 서비스와
그 핸들이고, "저장소 하나, 동사 셋"에서 문서화됩니다. 마지막의
`setProgress` / `close` 동작이 이 두 컴포넌트가 가진 유일한 API입니다.

## 접근성

- 창은 `aria-modal="true"`를 가진 모달의 `role="dialog"`이고, **이름이 있습니다**. 저장소의 제목이 보이는 제목과 마찬가지로 프레임의 `aria-label`에 닿으므로, 렌더링된 마크업은 `aria-label="<title>"`을 지닙니다(빌드된 스냅숏으로 검증). 제목이 있는 유일한 이름이며, 더 많은 맥락이 필요한 작업은 로그 줄에 넣어야 합니다.
- 여기 어디에도 라이브 영역이 없습니다. `log()`도 `setProgress()`도 보조 기술에 아무것도 알리지 않으므로, 시각 장애 사용자는 대화 상자로 이동해야만 진행을 압니다. 음성 진행이 필요한 페이지는 핸들의 상태를 자체 `aria-live="polite"` 상태 줄로 비춰야 하며, 저장소는 바로 그 목적으로 읽을 수 있습니다.
- **닫기 수단이 없습니다.** ✕도, Escape도, 오버레이 누름도 없습니다. 반드시 끝나야 하는 작업에는 올바른 선택이지만, 호출자가 탈출구를 소유한다는 뜻입니다. 진행 창에는 항상 취소 경로(둘레 페이지의 버튼, `close()`를 호출하는 타임아웃)를 짝지으십시오. 그렇지 않으면 멈춘 작업이 사용자를 떠날 수 없는 창에 가둡니다.
- 로그 창은 모노스페이스 평문입니다. 각 항목은 역할도 자체 스타일도 없는 맨 `<li>`이므로, "failed"나 "skipped"라고 말하는 줄은 대화 상자 안의 평범한 텍스트로 읽힙니다. 사용자가 찾을 수 있는 것이 아니라 *듣도록* 해야 하는 것은 색이나 꼬리의 위치가 아니라 아래 상태 줄을 통해 전달해야 합니다.
- Rust 표면은 prop을 받지 않고 저장소가 닫혀 있는 동안 아무것도 렌더링하지 않으므로, 앱 루트에 한 번 마운트하고 `show_progress_dialog`로만 구동하는 호스트는 Vue 계약과 정확히 일치합니다.

## 관련 컴포넌트

- [Modal](./modal.md) — 이 창이 앉는 프레임이자, 사용자가 닫을 수 있어야 할 때의 선택입니다.
- [ProgressBar](./progress-bar.md) — 이 창 안의 트랙이자, 그보다 작은 모든 것의 인라인 표시기입니다.
- [Spinner](./spinner.md) — 작업이 첫 측정 전에 보여 주는 무기한 상태입니다.
- [ConfirmDialog](./confirm-dialog.md) — 이런 작업을 보통 *시작시키는* 결정입니다.
- [Toast](./toast.md) — 사용자가 다른 곳에 있는 동안 끝난 작업을 위한 짧은 알림입니다.
