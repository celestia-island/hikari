---
title: 알림 종
icon: bell-dot
component:
  layer: layer3
  group: status-feedback
  order: 110
  vue: HkNotificationBell
---

# NotificationBell 알림 종

`HkNotificationBell`은 종 트리거와 알림 센터 패널을 **하나의 조합**으로 묶은 것입니다. 읽지 않음 점을 단 크롬 단계 아이콘 버튼과, 알림 저널이 기록한 모든 것 — 닫을 수 있는 토스트, 정산된 차단 게이트, 긴급 경보 에피소드, 호스트가 기록한 영속 칩 — 을 나열하는 팝오버로 구성되며, 행마다 복사·닫기·복원 어포던스와 “Clear all” 푸터를 갖춥니다.

- 앱 셸마다 한 번, 오른쪽 위 버튼 행에 두십시오: “놓친 게 있나”에 답하는 표면입니다.
- 저널 자체는 `useNotificationCenter`로, 토스트 계열의 저장 절반입니다. 종은 그 위의 한 가지 뷰일 뿐, 기록의 출처가 아닙니다.
- 배치는 호스트의 몫입니다: 계열의 기준 위치는 오른쪽 위 액션 클러스터에서 설정 톱니 왼쪽에 놓이는 종이며, 페이지 본문 버튼은 아닙니다. 컴포넌트 자체의 역할은 트리거, 점, 패널 본문입니다.
- 이 컴포넌트는 **Vue 전용**입니다 — 컴포넌트 크레이트에는 종, 팝오버, 저널의 Rust 미러가 없습니다.

## 임포트

```tsx
import { HNotificationBell, recordNotification } from "@celestia-island/hikari";
```

`HNotificationBell`은 prop이 정확히 하나입니다: `aboveChrome`(기본값 `false`). 종이 호스트의 창 캡션 띠 **위에** 마운트될 때 `isNative()`를 넘기면, 패널이 매달린 행에 묻히지 않고 제목 표시줄 위 레이어(`#hk-top-root` / `--hk-z-top-layer`)에 그려집니다. 브라우저 형태에는 캡션 띠가 없으므로 기본값을 유지합니다.

## 읽음의 의미: 패널을 여는 것이 영수증입니다

점은 “놓친 게 있나”에 답하며 “화면에 무언가 있나”에 답하지 않습니다. 패널을 열면 저널 전체가 읽음으로 표시되고, 그것이 읽지 않음 플래그를 지우는 유일한 수단입니다 — 행별 “읽음 표시”도, 명시적 명령도 없습니다. 종은 그 표시를 트리거 자체에 합성합니다: `dot` 켜짐, `dotVariant="primary"`, 그리고 개수가 0보다 클 때만 존재하는 `dotLabel`(“Unread notifications”)이므로, 버튼의 접근 가능한 이름은 표시가 실제일 때 정확히 늘어납니다.

트리거는 `useChromeActionSize()`로 크기를 정한 크롬 단계 고스트 아이콘 버튼이므로, 검색·설정 버튼과 한 줄로 읽힙니다. 접근 가능한 이름은 “Notifications”이고, `aria-haspopup="dialog"`를 선언하며, `aria-expanded`를 패널과 동기화합니다.

기록은 **재생이 없습니다**: 저널 항목은 무엇이 표시되었는지에 대한 기록이며 실시간 재상향이 아닙니다. 토스트 동작은 호출 지점의 클로저이며 절대 재생되지 않습니다. 유일한 예외는 일시 중지된 긴급 경보로, 그 항목은 실제 `onResummon` 경로를 싣습니다 — `useEmergencyAlert`가 배선하고 긴급 계열 자체의 “Show again” 문구로 레이블이 붙습니다.

```hikari tsx
import { HNotificationBell, recordNotification } from "@celestia-island/hikari";

recordNotification({ id: "demo:sync", kind: "custom", tone: "success", title: "Workspace synced" });
recordNotification({ id: "demo:quota", kind: "custom", tone: "warning", title: "Quota almost spent", code: "QUOTA_80", detail: "82% of the monthly quota is used." });
recordNotification({ id: "demo:api", kind: "custom", tone: "error", title: "API request failed", code: "E_TIMEOUT", detail: "The member list answered after 30s." });

export default () => (
  <div style={{ display: "flex", justifyContent: "flex-end", padding: "12px" }}>
    <HNotificationBell />
  </div>
);
```

예제는 패널이 열리는 순간 콘텐츠를 갖도록 모듈 스코프에서 세 항목을 기록합니다. `id`, `kind`, `tone`, `title`이 레코드의 유일한 필수 필드이며, 다른 모든 필드는 기본값을 취합니다.

## 행: 톤, 그룹화, 상태 칩

패널은 최신순으로 정렬하며, 본문은 레코드마다 한 행이 아니라 **구분되는 메시지**마다 한 행입니다. 행은 톤 + 제목 + 코드 + 세부로 묶이고, 가장 최신 구성원이 그룹의 얼굴입니다 — 그룹의 시간, 상태, 동작입니다. 레코드가 둘 이상인 그룹은 톤 글리프 위에 집계 배지를 답니다.

집계 배지는 두 관객을 모두 염두에 두고 작성되었으므로 한 번 더 볼 만합니다: 보이는 상한은 `99+`이고 `aria-hidden`이며, 스크린 리더 전용 두 번째 스팬이 전체 쌍(“3 msgs”)을 말합니다. 둘 다 글리프의 `aria-hidden` 박스 밖에 있습니다.

상태 단어는 제목 뒤에 형제 칩으로 나타납니다: 일시 중지된 항목에는 “Hidden”, 해제된 항목에는 “Resolved”입니다. 제목 span의 일부가 아니라 형제로 두는 것은 의도적입니다 — 긴 제목은 말줄임 처리되는데, 말줄임표가 상태 단어를 가장 먼저 먹어 버리기 때문입니다.

행 세부 줄은 `code`를 모노 `<code>`로 렌더링하고 그 뒤에 `detail`을 두며, 각각 선택 사항입니다. 타임스탬프는 `<time>` 엘리먼트로, 보이는 텍스트는 오늘이면 `HH:mm`, 그 밖에는 `MM-dd HH:mm`이며, 활성 로케일로 `Intl.DateTimeFormat`을 통해 서식화합니다.

```hikari tsx
import { HNotificationBell, recordNotification } from "@celestia-island/hikari";

recordNotification({ id: "demo:same", kind: "custom", tone: "error", title: "Backup failed", code: "E_IO", detail: "Connection reset." });
recordNotification({ id: "demo:same-2", kind: "custom", tone: "error", title: "Backup failed", code: "E_IO", detail: "Connection reset." });
recordNotification({ id: "demo:info", kind: "custom", tone: "info", title: "Policy updated" });

export default () => (
  <div style={{ display: "flex", justifyContent: "flex-end", padding: "12px" }}>
    <HNotificationBell />
  </div>
);
```

동일한 레코드 둘은 `2` 집계가 붙은 한 행으로 합쳐지고, 셋째는 다른 톤의 별도 행입니다.

## 행별 동작, 모션, 빈 패널

각 행은 최대 세 개의 컨트롤을 이 순서로 가질 수 있습니다:

- **copy** — 토스트 계열이 기본적으로 복사 가능하다고 보는 톤(error와 warning)에만 해당합니다. 행 자체가 잘리기 때문에 **전체** 레코드(제목, 코드, 세부를 줄마다 하나씩)를 클립보드에 씁니다.
- **dismiss** — X 하나가 그룹의 닫을 수 있는 모든 구성원을 잊습니다. 진행 중인 긴급 에피소드에서는 **꺼집니다**. 그 항목이 유일한 복원 핸들을 갖기 때문입니다.
- **restore** — 첫 번째만이 아니라 복원 가능한 구성원(state가 `snoozed`이고 `onResummon`이 있음)마다 버튼 하나입니다: 동일한 에피소드 둘은 각자 콜백을 가진 에피소드 둘입니다.

행은 라이브러리 자체의 리스트 연출(팝 페이드 앤드 세틀과 FLIP 이동)을 통해 들어오고 나가며, 이는 애니메이션 버스에 보고하고 감소된 모션, 버스 파크 플래그, 전역 CSS 애니메이션 스위치 아래에서 축약됩니다. 행이 나가는 동안 목록은 이탈 창(320ms) 동안 패치 전 높이를 유지하므로, 가장 아래의 잔상이 줄어드는 스크롤포트에 잘리지 않습니다. “No notifications yet” 캡션은 그 창이 지난 뒤에야 마운트되므로 희미해지고 있는 행 아래에 그려지는 일이 없습니다.

“Clear all” 푸터는 행이 존재하는 동안에만 렌더링됩니다. 비어 있는 저널도 종은 계속 보여 주므로 호스트의 크롬이 첫 사용에서 재배치되는 일은 없습니다. 그 시점의 종은 평범한 고스트 아이콘 버튼입니다: 빈 상태에서 렌더링에 바뀌는 것은 점이 보고할 읽지 않음 개수가 없다는 것과 패널 본문이 행 대신 캡션을 보여 준다는 것뿐입니다.

```hikari tsx
import { HNotificationBell, recordNotification } from "@celestia-island/hikari";
import { ref } from "vue";

const added = ref(false);

export default () => (
  <div style={{ display: "grid", gap: "8px", justifyContent: "end", padding: "12px" }}>
    <button
      type="button"
      onClick={() => {
        if (added.value) return;
        added.value = true;
        recordNotification({ id: "demo:late", kind: "custom", tone: "warning", title: "Disk almost full", detail: "92% of the export volume." });
      }}
    >
      Record an entry
    </button>
    <HNotificationBell />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `aboveChrome` | `Boolean` | `false` | — |

<!-- api:end -->

## 접근성

- 트리거의 접근 가능한 이름은 번들에서 오는 “Notifications”이고, `dotLabel`은 읽지 않음 개수가 0보다 클 때만 존재하므로, 표시는 그것이 사실일 때 정확히 접근 가능한 사실로 존재합니다 — 그리고 호스트가 `dotLabel`을 배선한 경우에만 그렇습니다(`HkNotificationBell`은 배선합니다. `dot`만 붙인 수제 `HkIconButton`은 장식만 얻고 그 밖의 것은 얻지 못합니다).
- 트리거의 `aria-haspopup="dialog"`는 무엇이 열리는지 설명합니다. 표면은 `sheetOnMobile` 모드의 `HkPopover`입니다 — 넓은 화면에서는 앵커된 플라이아웃, 휴대폰에서는 하단 시트이며, 브레이크포인트를 실시간으로 넘나들어도 안전합니다 — 그리고 두 양식 모두에서 제목 “Notifications”를 가집니다.
- 목록은 `role="list"`를 가진 `ul`입니다. 빈 캡션이 메시지를 맡는 동안 행이 없는 목록은 `aria-hidden="true"`이므로, 스크린 리더는 그 옆의 빈 목록을 듣지 않습니다.
- 집계 배지는 둘로 나뉩니다: 보이는 `99+`는 `aria-hidden`이고, 시각적으로 숨겨진 스팬이 상한 없는 “N msgs” 텍스트를 담습니다. 상태 단어(“Hidden” / “Resolved”)는 행 안의 일반 텍스트입니다.
- 행별 컨트롤은 번들에서 가져온 `aria-label`(“Copy”, “Dismiss”, “Show again”)을 가진 아이콘 버튼입니다. 복사 버튼은 아이콘 혼자서 어포던스 전부이므로 네이티브 `title`을 추가로 가집니다.
- 행의 타임스탬프는 현지화된 보이는 텍스트를 가진 `<time datetime="…">`이므로, 기계가 읽을 수 있는 시각은 도구에 제공되면서 독자는 사람이 읽는 형태를 듣습니다.
- 패널은 펼침 요소이지 알림 스트림이 아닙니다: 기록된 것을 보여 주며, 그 안의 어떤 것도 라이브 영역으로 표시되지 않으므로 패널이 열린 동안 도착한 행은 안내되지 않습니다. 도착을 반드시 안내해야 하는 호스트는 자체 라이브 영역이 필요합니다.

## 관련 컴포넌트

- [BlockingToast](./blocking-toast.md) — 정산이 여기에 기록되는 게이트입니다.
- [EmergencyAlert](./emergency-alert.md) — 일시 중지된 에피소드가 복원 동작과 함께 이 패널에 나타나는 테이크오버입니다.
- [EmergencySnoozeTray](./emergency-snooze-tray.md) — 종 패널이 닫혀 있는 동안 일시 중지된 에피소드를 보관하는 크롬 바 트레이입니다.
