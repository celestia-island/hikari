---
title: 로그 창
icon: logs
component:
  layer: layer3
  group: window-desktop
  order: 460
  vue: HkLogWindow
  rust: LogWindow
---

# LogWindow 로그 창

`HkLogWindow`는 탭이 있는 서비스 로그 뷰어입니다: 독립적인 줄 버퍼들 위의 탭 스트립 하나, 일시 정지 토글, 자동 스크롤 토글, 복사 컨트롤, 지우기 컨트롤이 고정 높이 스크롤 본문 안에 있습니다. **줄은 prop입니다** — 호출자가 계속 덧붙입니다 — 컴포넌트는 버퍼를 소유하지 않습니다: 지우기는 `clearTab(key)`를 발생시켜 호스트가 해당 탭을 초기화하고, 복사는 현재 탭의 이어 붙인 줄들을 읽습니다.

Vue 쪽에서 뷰어는 *곧* 모달입니다: 본문 주위에 `HModal`을 렌더링하고 `modelValue` / `title` / `width`를 호스트에서 받습니다. Rust 형태는 본문만 렌더링하고 창 크롬은 호출자에게 맡깁니다 — 본문은 같고 프레임은 다릅니다.

- 탭도, 컨트롤도, 모달도 없는 단일 라이브 테일은 Rust의 `InfiniteTail` / [Terminal](./terminal.md)입니다; 로그 뷰어에는 탭과 컨트롤이 필요합니다.
- 표면 자체가 터미널인 것(xterm, 키보드 입력, 이미지 프로토콜)은 [HkTerminal](./terminal.md)입니다 — 이 컴포넌트는 이미 수집된 줄들을 보여 주는 읽기 전용 뷰어입니다.
- 스스로를 분류하는 색 있는 항목은 이 컴포넌트의 일이 아닙니다: 컴포넌트는 자기가 그리는 것만 분류합니다(아래 참조).

## 임포트

```tsx
import { HkLogWindow, type HLogTab } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // LogWindow, LogTab, LogLevel
use hikari_components::prelude::*; // LogWindowProps, rsx!, VNode
```

`HkLogWindow`는 배럴의 이름 내보내기입니다(레거시 별칭 `HLogWindow`와 `HLogTab` 타입도 마찬가지입니다). Rust 형태는 평범한 함수로 `LogWindow(LogWindowProps { … })`입니다; `LogTab`과 `LogLevel`은 프렐류드에 **없는** 크레이트 루트 이름이고, `LogWindowProps`는 있습니다.

## 탭, 활성 탭, 레벨 클래스

`tabs`는 `{ key, title, lines }`의 순서 있는 목록입니다 — Vue에서는 배열 prop, Rust에서는 `Vec<LogTab>`입니다. 활성 탭은 Vue에서 **클로저로 잡힌 로컬**(`ref<string>`)이며, 목록에 더 이상 존재하지 않으면 첫 탭으로, 목록이 비면 아무것도 아닌 것으로 되돌리는 감시자가 붙습니다. 그 감시자는 즉시 실행되므로 첫 렌더링부터 첫 탭이 활성입니다. 탭을 바꾸면 새 버퍼의 맨 아래로 테일 점프합니다. 로그 뷰어의 존재 이유가 바로 그것이기 때문입니다.

줄의 심각도는 공급되는 것이 아니라 도출됩니다: `levelOf`가 줄을 대문자로 바꾸고 첫 번째 일치를 고릅니다 — `ERROR` → `error`, `WARN` → `warn`, `DEBUG` 또는 `TRACE` → `debug`, 그 밖의 모든 것 → `info` — 그리고 항목에는 `s-log-entry s-log-entry-{level}`이 붙습니다. 미러는 같은 분류기를 같은 순서로 `log_level_of`로 포팅합니다.

**[D] 미러는 필터를 더합니다.** `levels: Option<Vec<LogLevel>>`는 나열된 레벨만 유지합니다; `None`이나 빈 목록은 모든 것을 유지합니다(비운 선택자가 창을 빈 채로 만들지 않습니다). Vue에는 그런 prop이 없습니다 — Vue는 줄을 분류할 뿐 결코 숨기지 않습니다. 따라서 Rust 쪽 필터된 뷰는 탭의 버퍼가 담고 있는 것보다 적은 `s-log-entry` 행을 그리는데, 복사 페이로드는 여전히 **필터되지 않은** 버퍼(`log_copy_text(active_lines)`)에서 오며, 이것은 "이 탭 복사"에 정직한 동작이지만 그 위에 로그 필터 UI를 만들기 전에 알아 둘 가치가 있습니다.

```hikari tsx
import { HkLogWindow, type HLogTab } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const paused = ref(false);
const tabs = ref<HLogTab[]>([
  { key: "api", title: "api", lines: ["INFO ready", "WARN slow"] },
]);

export default () => (
  <HkLogWindow
    v-model={open.value}
    v-model:paused={paused.value}
    tabs={tabs.value}
    height="180px"
    onClearTab={(key: string) => {
      tabs.value = tabs.value.map((tab) => (tab.key === key ? { ...tab, lines: [] } : tab));
    }}
  />
);
```

```hikari rust
let tabs = vec![
    LogTab { key: "api".to_string(), title: "api".to_string(), lines: vec!["INFO ready".to_string(), "WARN slow".to_string()] },
];
rsx! {
    LogWindow { model_value: true, tabs, height: "180px".to_string() }
}
```

이 카드가 정직하게 보여 줄 수 없는 유일한 것은 Vue 모달입니다: 미리보기에서는 TSX 형태가 `HModal` 안에 렌더링되므로 카드가 타이틀바와 폭을 갖춘 완전한 로그 *창*으로 열리는 반면, Rust 카드는 180px의 맨 `div.s-log-viewer`입니다. 같은 본문, 다른 프레임 — 이것이 이 페이지의 첫 번째 차이입니다.

## 자동 스크롤, 따라가기, 일시 정지 토글

`autoscroll`은 Vue에서 로컬 `ref(true)`이고 미러에서는 제어된 `bool`(기본값 `true`)입니다. 두 가지는 같은 배선이 아닙니다: Vue의 `autoFollow` prop은 `autoscroll && !paused`이고, 고정을 구현하는 것은 `HScrollContainer`입니다 — 사용자가 아래 가까이 있는 동안 뷰포트는 최신 줄을 따라가고, 일시 정지가 고정을 풉니다. 미러에는 스크롤 엔진이 없으므로 같은 활성화 규칙(`log_follow_active`)을 계산해 스크롤 영역에 `data-follow="true" | "false"`로 노출합니다; `max_lines`가 목록을 제한하면 테일 창만 그리고, 따라서 따라가는 뷰어도 어떤 스크롤 효과 없이 최신 줄을 보여 줍니다.

`paused`는 Vue 쪽에서 **선택적으로 제어**됩니다: prop이 로컬 ref를 씨앗으로 삼고, 감시자가 그로부터 다시 동기화하며, 토글이 다음 값을 담아 `update:paused`를 발생시키고 ref를 직접 씁니다. 미러에서는 `paused: bool`이 곧 상태입니다 — 토글이 다음 값을 `on_pause_toggle`로 보고하고 뒤집는 것은 호출자가 소유합니다. 일시 정지 상태이면 일시 정지 컨트롤이 `data-active="true"`를 지니고 제목이 "Pause"에서 "Resume"으로 바뀝니다; 자동 스크롤은 자체 `data-active`를 유지합니다.

```hikari tsx
import { HkLogWindow, type HLogTab } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const paused = ref(true);
const tabs: HLogTab[] = [
  {
    key: "engine",
    title: "engine",
    lines: [
      "INFO boot: 12 modules",
      "DEBUG loading uuid=8c1a",
      "WARN retry 2/3 in 400ms",
      "ERROR upstream 503",
    ],
  },
];

export default () => (
  <HkLogWindow
    v-model={open.value}
    v-model:paused={paused.value}
    tabs={tabs}
    height="150px"
    title="Service logs"
    width="34rem"
  />
);
```

```hikari rust
let tabs = vec![LogTab {
    key: "engine".to_string(),
    title: "engine".to_string(),
    lines: vec![
        "INFO boot: 12 modules".to_string(),
        "DEBUG loading uuid=8c1a".to_string(),
        "WARN retry 2/3 in 400ms".to_string(),
        "ERROR upstream 503".to_string(),
    ],
}];
rsx! {
    LogWindow {
        model_value: true,
        tabs,
        paused: true,
        autoscroll: true,
        height: "150px".to_string(),
    }
}
```

이 쌍은 양쪽 모두에서 의도적으로 **일시 정지**되어 있으므로 스냅샷이 움직이는 테일이 아니라 안정적입니다: Rust 카드는 `data-active="true"`인 일시 정지 컨트롤, 활성인 자동 스크롤 컨트롤, 그리고 `data-follow="false"`(`follow`는 `autoscroll && !paused`입니다)를 지닌 영역을 보여 줍니다. 네 가지 항목 종류가 양쪽에서 모두 보입니다: 네 줄에서 같은 첫 일치 규칙으로 분류된 `s-log-entry-info`, `-debug`, `-warn`, `-error`입니다.

## 복사, 지우기, 정직한 피드백

복사와 지우기는 모두 **활성 탭에 줄이 없으면 비활성화**됩니다(두 형태 모두 버튼에 `disabled=""`). 복사는 줄들을 `"\n"`으로 이어 붙여 클립보드로 넘기고, 지우기는 활성 탭의 키를 발생시킬 뿐 그 밖에는 아무것도 하지 않습니다. 줄 수가 바뀌면 두 버튼이 다시 평가되므로, 버퍼를 비우는 호스트는 별도 배선 없이 두 버튼이 비활성화되는 것을 봅니다.

복사 피드백은 두 형태가 실제로 갈리는 지점이며, 스타일 선택이 아니라 런타임 사실입니다: Vue는 `useClipboardWithToast(useToast())`를 통해 복사하므로 복사 컨트롤의 툴팁은 결코 "Copied"로 바뀌지 않습니다 — 토스트가 유일한 신호입니다(두 신호를 내는 복사 컨트롤은 의도적으로 폐기되었습니다). 미러에는 클립보드 API가 없으므로 `on_copy`가 이어 붙인 텍스트를 호스트에 넘기고 표면은 일정하게 유지됩니다. 피드백을 원하는 Rust 호스트는 패밀리의 `ToastComponent`를 렌더링해 결과를 직접 보여 주십시오.

```hikari tsx
import { HkLogWindow, type HLogTab } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const tabs = ref<HLogTab[]>([
  { key: "worker", title: "worker", lines: [] },
  { key: "cron", title: "cron", lines: ["INFO tick 12:04", "INFO tick 12:05"] },
]);

export default () => (
  <HkLogWindow v-model={open.value} tabs={tabs.value} height="140px" width="32rem" />
);
```

```hikari rust
let tabs = vec![
    LogTab { key: "worker".to_string(), title: "worker".to_string(), lines: Vec::new() },
    LogTab { key: "cron".to_string(), title: "cron".to_string(), lines: vec!["INFO tick 12:04".to_string(), "INFO tick 12:05".to_string()] },
];
rsx! {
    LogWindow { model_value: true, tabs, height: "140px".to_string(), max_lines: 200 }
}
```

첫 탭이 비어 있는 것은 의도적입니다. Rust 카드에서 활성 탭은 첫 번째이므로 복사와 지우기가 `disabled=""`로 나오고 스크롤 영역은 "No log lines yet"을 담은 `div.s-log-empty`를 렌더링합니다; TSX 카드에서는 "worker" 탭을 눌러 같은 상태에 도달할 수 있습니다. 두 번째 탭을 선택하면 두 컨트롤이 다시 활성화되고 두 개의 `s-log-entry-info` 행이 그려집니다.

덧붙여 언급할 만한 차이가 둘 더 있습니다:

- **`model_value`가 컴포넌트 전체를 게이트합니다.** 미러는 `model_value`가 false이면 빈 노드를 반환하며, 이는 "창이 화면에 없다"에 맞춥니다. Vue에서 게이트는 `HModal`의 `modelValue`이므로 모달이 닫혀 있는 동안에도 *본문*은 트리에 여전히 존재합니다; 미러의 조기 반환이 더 엄격한 해석입니다.
- **아이콘.** Vue는 Lucide의 Pause / Play / ScrollText / Copy / Eraser를 씁니다; 미러는 최소 세트에 scroll-text나 eraser 글리프가 없으므로 이를 `MdiIcon::{Pause, Play, List, ContentCopy, Close}`로 매핑합니다. 따라서 자동 스크롤 버튼은 목록 글리프를, 지우기 버튼은 ✕를 입습니다 — 위치와 제목은 같고 그림은 다릅니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `false` | — |
| `tabs` | `Array as PropType<HLogTab[]>` | — | ✓ |
| `paused` | `Boolean` | `false` | — |
| `height` | `String` | `"55vh"` | — |
| `title` | `String` | `undefined` | — |
| `width` | `String as PropType<ModalWidth>` | `"60rem"` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:modelValue` | `boolean` |
| `update:paused` | `boolean` |
| `clearTab` | `string` |

### Rust

**속성** — `LogWindow`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `model_value` | `bool` | `false` | Window open state (Vue `modelValue`); closed renders nothing. |
| `tabs` | `Vec<LogTab>` | `[]` | The tabs, each an ordered list of log lines (Vue: required). |
| `active_tab` | `Option<String>` | `None` | Controlled active tab key; unknown keys fall back to the first tab. |
| `paused` | `bool` | `false` | Controlled pause state (suppresses follow while armed). |
| `autoscroll` | `bool` | `true` | Autoscroll toggle (Vue's internal `autoscroll` ref, default true). |
| `levels` | `Option<Vec<LogLevel>>` | `None` | Level allow-list; `None` (or an empty list) keeps every line. |
| `max_lines` | `usize` | `0` | Tail-window bound while following; `0` paints every line. |
| `height` | `String` | `String::from(LOG_WINDOW_DEFAULT_HEIGHT)` | Body height as a CSS length (Vue default `55vh`). |
| `on_tab_select` | `Option<EventHandler<String>>` | `None` | A tab was clicked (next active key). |
| `on_pause_toggle` | `Option<EventHandler<bool>>` | `None` | The pause control was toggled (next `paused` value). |
| `on_autoscroll_toggle` | `Option<EventHandler<bool>>` | `None` | The autoscroll control was toggled (next `autoscroll` value). |
| `on_clear` | `Option<EventHandler<String>>` | `None` | The clear control was pressed (the active tab key). |
| `on_copy` | `Option<EventHandler<String>>` | `None` | The copy control was pressed (the joined lines). |
| `class` | `String` | `""` | — |

<!-- api:end -->

## 접근성

- 스크롤 영역은 Vue 쪽에서 이름이 있는 `region`입니다: `HScrollContainer`가 `scrollRole="region"`과 기본값이 창 제목("Logs")인 `scrollLabel`을 받으므로, 로그 본문은 랜드마크 탐색으로 도달할 수 있고 이름으로 알려집니다. 미러의 `div.s-log-viewer-scroll`은 따라가기 상태를 `data-follow`로 지니지만 **역할도 이름도 없습니다** — 키보드나 스크린 리더 사용자는 그곳에서 이름 없는 오버플로 상자를 만납니다. 대등함이 필요한 호스트는 미러의 출력을 레이블이 붙은 영역으로 감싸십시오.
- 네 개의 탭 트리거는 보이는 제목만을 텍스트로 가진 평범한 `<button>` 요소입니다 — `role="tablist"`도, `role="tab"`도, `aria-selected`도, `aria-controls`도 없습니다. 활성 탭은 `data-active="true"`로만 표시되며 보조 기술은 이를 보지 못합니다. 스크린 리더 사용자는 각 탭을 누를 수 있지만 어느 것이 현재인지는 들을 수 없습니다; 그 구분이 중요하다면 주변 제목에 활성 탭 이름을 넣거나 호스트의 CSS 구동 마크업에 `aria-pressed`를 추가하십시오.
- 일시 정지 / 자동 스크롤 복사 지우기는 아이콘 전용 버튼입니다: 각각 `title`("Pause" / "Resume", "Autoscroll", "Copy", "Clear")을 지니고 안의 글리프는 렌더링 세부 사항입니다. `title`은 이름이 아니라 설명으로 알려지며 터치에서는 노출되지 않습니다 — 이 넷이 컴포넌트에서 가장 약한 이름입니다. 이들의 i18n 키는 Vue에서 `hikari::log.*`, 미러에서 `components.hk.log_window.*`이며 영어 폴백은 같습니다.
- 비활성 복사 / 지우기 상태는 실제 `disabled` 속성이므로, 둘 다 Tab 순서에서 건너뛰어지고 조용히 아무것도 하지 않는 대신 사용 불가로 알려집니다.
- 탭을 바꿔도 포커스는 어디로도 움직이지 않고 아무것도 알려지지 않습니다: 새 버퍼의 행들이 그저 나타납니다. 변경을 알려야 하는 호스트라면 라이브 영역 갱신은 호스트 몫입니다.
- 빈 상태는 스크롤 영역 안의 텍스트("No log lines yet")이므로, 빈 탭은 고장 난 위젯이 아니라 비어 있는 것으로 읽힙니다.

## 관련 컴포넌트

- [Terminal](./terminal.md) — 수집된 줄들의 목록이 아니라 키보드 입력과 이스케이프 시퀀스 처리가 필요한 스트림을 위한 상호작용형 xterm 표면입니다.
