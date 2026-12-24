---
title: 터미널
icon: terminal
component:
  layer: layer3
  group: docs-code
  order: 510
  vue: HkTerminal
  rust: Terminal
---

# Terminal 터미널

`HkTerminal`은 라이브러리의 터미널 렌더링 표면입니다. xterm.js 생명주기 전체를 소유하며(생성, 맞춤, 이미지 프로토콜 디코딩, hikari 테마 채널에서의 테마 적용, 해제), **데이터**는 여러분에게 넘깁니다. 노출된 `write` 핸들로 바이트를 넣고(`Uint8Array` 패스스루라서 나뉜 UTF-8과 APC / SIXEL / kitty 페이로드가 온전히 유지됩니다) `data` / `resize`를 수신해 전송 계층을 구동합니다. 얇은 래퍼가 아니라 `HkMarkdownRenderer` 등급의 복잡한 컴포넌트입니다.

Rust 형태인 `Terminal`은 에뮬레이터가 아닙니다. wasm32-wasip2에는 xterm.js도, 캔버스도, `ResizeObserver`도 없으므로 미러는 **화면**을 확정된 행을 칠하고 실제 화면이 할 것과 같은 버퍼 파이프라인을 적용하는 행 지향 표면으로 렌더링합니다. 둘을 렌더링 모델만 다른 하나의 API로 취급하십시오. 어디서 갈리는지는 이 페이지에 정확히 적혀 있습니다.

- 탭과 일시정지/복사/지우기 컨트롤이 있는, 수집된 로그 행의 읽기 전용 뷰어는 [LogWindow](./log-window.md)입니다.
- 대화형 세션이 아닌 코드 샘플은 [MarkdownRenderer](./markdown-renderer.md)이고, 펜스 블록이 있는 마크다운 문서는 `MarkdownRenderer`입니다.
- 이 컴포넌트는 표면(테두리, 반경, 어두운 캔버스)을 소유합니다. 두 번째 액자 박스로 감싸지 마십시오. 이중 프레임은 보고된 결함이었습니다.

## 임포트

```tsx
import { HkTerminal } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Terminal, TERMINAL_DEFAULT_* constants
use hikari_components::prelude::*; // TerminalProps, rsx!, VNode
```

`HkTerminal`은 이 모듈의 배럴 기본 내보내기입니다(별칭 `HTerminal`). `Terminal`은 크레이트 루트의 일반 함수 `Terminal(TerminalProps { … })`이고 `TerminalProps`는 프렐류드에 있습니다. Vue 쪽은 추가로 xterm 자체 스타일시트(`@xterm/xterm/css/xterm.css`)에 의존하며, 모듈이 이를 직접 임포트하므로 호스트가 따로 불러오지 않습니다.

## Props, 노출된 핸들, 이벤트

Vue: `cols`(80)와 `rows`(24)는 초기 그리드이고, `autoFit`(true)은 `ResizeObserver`로 그리드를 호스트 박스에 계속 맞추며, `enableImages`(true)는 kitty 그래픽 / SIXEL / iTerm2 IIP를 인밴드로 디코딩합니다. `fontSize`(13)와 `fontFamily`(hikari 모노 스택)가 타이포그래피를 정하고, `scrollback`(2000)이 버퍼 크기를, `cursorBlink`(true)가 캐럿을 정합니다. `autoFit`과 `enableImages`는 **마운트 전용**입니다. 마운트 후에 토글해도 효과가 없으므로 렌더링 전에 설정하십시오.

설정은 명령형 핸들을 노출합니다. `write(data: string | Uint8Array)`, `writeln(data)`, `clear()`, `reset()`, `fit()`, `focus()`, `hasSelection()`, `getSelection()`, `getSelectionPosition()`, `clearSelection()`, `paste(data)`와 `dimensions` 게터(`{ cols, rows } | null`, 마운트 전에는 null 입니다)입니다. 선택 메서드는 xterm의 실제 상태를 읽고(선택이 없으면 `hasSelection()` / `getSelection()` / `getSelectionPosition()`은 `false` / `""` / `undefined`), `clearSelection()`은 선택을 지우며, `paste(data)`는 xterm 자체의 붙여넣기 경로를 거쳐 텍스트를 `data(text)`로 돌려줍니다. 컴포넌트는 브라우저 클립보드를 건드리지 않습니다. 두 개의 이벤트가 돌아옵니다. 키 입력과 붙여넣기에 대한 `data(text)`(xterm이 내보내는 UTF-8)와 그리드가 바뀔 때의 `resize({ cols, rows })`(`autoFit` 또는 옵션 변경에서 비롯됩니다)입니다. `term.resize()`가 이미 xterm 자체 이벤트를 발생시키는데 컴포넌트가 `resize`를 또 발생시키는 일은 의도적으로 피했습니다. 변경마다 한 번씩 받습니다.

```hikari tsx
import { HkTerminal } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "200px" };

export default () => (
  <div style={frame}>
    <HkTerminal rows={6} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:200px",
        Terminal { lines: vec!["$ cargo test".to_string(), "test result: ok".to_string()], rows: 6, aria_label: Some("Terminal".to_string()) }
    }
}
```

TSX 카드는 **빈** 터미널을 마운트합니다. xterm 캔버스는 마운트 시 생성되고 호스트가 쓰기 전까지 비어 있으며, 이것이 "터미널이 여기 있습니다"를 정직하게 보여 주는 정지 화면입니다. Rust 카드는 확정된 두 행을 받아 각각 `div.hk-terminal-line` 하나로 칠하고 캐럿은 마지막 행에 둡니다. 둘이 같은 그림이 아닌 것은 같은 기계가 아니기 때문입니다. 하나는 아직 입력이 없는 살아 있는 에뮬레이터이고, 다른 하나는 화면이 보여 줄 것의 스냅샷입니다.

## 테마, 그리고 캔버스 색의 출처

캔버스는 터미널이며 **모든 앱 테마에서 어둡게 유지됩니다**. 배경과 전경은 기본적으로 고정된 터미널 팔레트(`#14161a` / `#d6dde6`)를 따르고, 선택 영역은 `88` 알파 접미사가 붙은 `#3b4356`, 커서 강조색은 hikari의 `--color-primary` 채널에서 도출됩니다. 밝은 터미널은 터미널이 아니라 웹 팬으로 취급합니다. 호스트는 `--color-terminal-bg` / `--color-terminal-fg` / `--color-terminal-selection`으로 세 표면 채널을 조정하며, 이 채널은 `r g b` 삼중항이나 완전한 색으로 쓸 수 있습니다. 컴포넌트는 문서 요소의 class나 style이 바뀔 때(앱이 라이트/다크를 뒤집는 방식) 팔레트를 다시 도출합니다.

미러는 계산된 스타일을 읽을 수 없으므로 같은 네 채널이 props로 도착합니다. `background`, `foreground`, `cursor`, `selection`이며 `terminal_channel_to_hex`(Vue의 `channelToHex`)로 해석합니다. `r g b` 삼중항은 `#rrggbb`이 되고, 이미 완전한 색은 그대로 통과하며, 그 밖의 값은 대체값으로 떨어집니다. 이들은 `.hk-terminal` 사용자 지정 속성으로 나가지만, xterm 캔버스가 더 이상 존재하지 않으므로 캐럿만 이 값으로 칠해집니다.

```hikari tsx
import { HkTerminal } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "180px", width: "480px" };

export default () => (
  <div style={frame}>
    <HkTerminal rows={8} cols={60} fontSize={12} scrollback={5000} cursorBlink={false} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:180px;width:480px",
        Terminal {
            lines: vec![
                "$ cargo build --release".to_string(),
                "   Compiling hikari v0.1.0".to_string(),
                "    Finished `release` in 12.4s".to_string(),
            ],
            cols: 60,
            rows: 8,
            scrollback: 5000,
            font_size: 12.0,
            cursor_blink: false,
            foreground: Some("214 221 230".to_string()),
            aria_label: Some("Build log".to_string()),
        }
    }
}
```

Rust 카드에서는 버퍼 파이프라인이 드러납니다. `lines`가 ANSI 제거, `scrollback` 상한, `cols`에서의 강제 줄바꿈을 차례로 거치고, 마지막으로 `rows` 행의 팔로우 윈도가 칠해집니다. `scrollback: 5000`에 행이 세 개면 잘리는 것이 없고, `rows: 8`이면 모든 행이 윈도 안에 들어옵니다. `foreground: "214 221 230"` 삼중항은 `#d6dde6`으로 해석되며, 이는 Vue의 `#d6dde6` 대체값이 만들어 내는 것과 같은 값입니다.

## 미러의 모델: VT 대신 행

Rust의 `Terminal`은 **행을 넘겨주는 화면**이며, 그 델타 목록이 차이를 정직하게 설명합니다.

- **`lines`가 명령형 `write`를 대체합니다.** 호출자가 확정된 행을 넣으면 미러가 그것을 칠합니다. `terminal_split_chunk`는 원시 PTY 청크를 가진 호스트를 위한 `write`의 순수 등가물이고(CR 덮어쓰기, 백스페이스, 탭, 라인 피드, ANSI 제거), `terminal_trim_scrollback`은 `scrollback` 옵션, `terminal_wrap_line`은 `cols`에서의 자동 줄바꿈, `terminal_tail_window`는 `autoFit`과 팔로우를 합친 뷰포트입니다. 네 가지 모두 순수 함수입니다.
- **`autoFit`과 `enableImages`는 prop이 아닙니다.** 이들은 마운트 전용 DOM 동작이며 미러에 대응물이 없고, 아무것도 바꾸지 않는 prop은 없는 것보다 나쁩니다. 팔로우 고정은 대신 `follow: bool`(기본값 true)이며, `autoFit`은 "호스트가 렌더링되는 박스를 넘기라"는 의미가 됩니다.
- **`data` 이벤트도 `resize` 이벤트도 없습니다.** 키보드가 없습니다. 미러는 텍스트를 칠하고 키 입력을 절대 수집하지 않으므로, 입력이 필요한 Rust 호스트는 입력 필드를 직접 소유하고 그 결과 행을 덧붙입니다. 대신 `data-cols` / `data-rows` / `data-follow` / `data-cursor-blink`가 호스트 CSS를 위해 속성으로 노출됩니다.
- **선택과 붙여넣기는 Vue 전용입니다.** `hasSelection()`, `getSelection()`, `getSelectionPosition()`, `clearSelection()`, `paste(data)`는 Vue 핸들에만 있습니다. 행 지향 Rust 미러는 선택 상태가 없고 입력을 수집하지 않으므로 대응 항목이 없습니다.
- **`aria_label`은 미러 쪽 추가입니다.** Vue에는 그런 prop이 없습니다(xterm의 화면은 레이블이 붙은 영역이 아닙니다). 그래서 미러의 `role="log"`와 `aria_label`은 Rust 호스트에게 Vue 쪽에는 없던 이름을 줍니다(접근성 절을 참조하십시오).
- **아이콘과 글리프:** 캐럿은 해석된 테마로 칠한 `span.hk-terminal-cursor`이며 그 밖에는 아무것도 그리지 않습니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `cols` | `Number` | `80` | — |
| `rows` | `Number` | `24` | — |
| `autoFit` | `Boolean` | `true` | — |
| `enableImages` | `Boolean` | `true` | — |
| `fontSize` | `Number` | `13` | — |
| `fontFamily` | `String` | `FAMILY_FALLBACK` | — |
| `scrollback` | `Number` | `2000` | — |
| `cursorBlink` | `Boolean` | `true` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `data` | `string` |
| `resize` | `{ cols: number; rows: number }` |

### Rust

**속성** — `Terminal`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `lines` | `Vec<String>` | `[]` | Committed screen lines (the counterpart of Vue's `write`; feed raw chunks through `terminal_split_chunk` first when needed). |
| `cols` | `usize` | `TERMINAL_DEFAULT_COLS (80)` | Grid columns; hard-wraps the painted lines (Vue default 80). |
| `rows` | `usize` | `TERMINAL_DEFAULT_ROWS (24)` | Grid rows; sizes the follow window (Vue default 24). |
| `scrollback` | `usize` | `TERMINAL_DEFAULT_SCROLLBACK (2000)` | Scrollback cap in lines; `0` lifts the cap (Vue default 2000). |
| `follow` | `bool` | `true` | Pin the viewport to the newest lines (Vue: the fitted grid). |
| `cursor_blink` | `bool` | `true` | Blinking caret (Vue default true). |
| `font_size` | `f64` | `TERMINAL_DEFAULT_FONT_SIZE (13.0)` | Terminal font size in px (Vue default 13). |
| `font_family` | `Option<String>` | `None` | Terminal font family (defaults to the hikari mono stack). |
| `background` | `Option<String>` | `None` | `--color-background` channel (`r g b` triplet or a full color). |
| `foreground` | `Option<String>` | `None` | `--color-text` channel. |
| `cursor` | `Option<String>` | `None` | `--color-primary` channel. |
| `selection` | `Option<String>` | `None` | `--color-selected-bg` channel. |
| `aria_label` | `Option<String>` | `None` | Accessible name for the log region (Vue has no prop; xterm's screen is a labelled region). |
| `class` | `String` | `""` | — |

<!-- api:end -->

## 접근성

- **Vue:** xterm은 자체 DOM을 렌더링하며, 포커스와 키 입력을 받는 숨은 헬퍼 `<textarea>`도 포함합니다. 터미널을 키보드로 조작할 수 있는 근거가 바로 이것입니다. 화면 내용은 xterm 자체의 접근성 레이어가 노출하며 컴포넌트는 이를 재정의하지 않습니다. 컴포넌트는 자체 레이블도 추가하지 않으므로, Vue 쪽에서 터미널은 주변 마크업이 이름을 주지 않는 한 **이름이 없습니다**.
- **Rust:** 루트는 `role="log"`, 즉 "새 정보가 의미 있는 순서로 추가되는 라이브 영역"이며 `aria_label`을 이름으로 받습니다. `log` 영역은 갱신 시 낭독되며, 이는 빌드 로그에는 맞지만 사용자가 한 행씩 읽는 화면에는 맞지 않습니다. 내용이 덧붙여지는 방식이 아니라면 `aria_label`과 비라이브 래퍼를 고려하십시오.
- 캐럿 `span.hk-terminal-cursor`는 비어 있고 숨기지 않았습니다. 텍스트를 기여하지 않으므로 무엇도 명명하거나 오염시키지 않지만, 접근성 트리에 역할 없는 요소로 존재합니다. 장식이며 호스트 CSS에서 `aria-hidden`으로 처리해도 됩니다.
- Rust 쪽에서 칠해지는 윈도는 **꼬리뿐**입니다. `follow: true`이고 행이 `rows`보다 많으면 앞쪽 행은 DOM에 아예 없습니다. 그래서 스크린 리더는 Vue의 xterm 뷰포트에서 눈 있는 사용자가 스크롤해 볼 수 있는 스크롤백에 도달할 수 없습니다. 전체 이력을 이용 가능하게 해야 한다면 컴포넌트 밖에서 렌더링하거나 `rows`를 그만큼 키우십시오.
- ANSI 시퀀스는 해석되지 않고 제거되므로, PTY 스트림의 색으로 구분된 심각도는 Rust 사용자에게 평문으로 도달합니다. 정보가 사라지지는 않지만 강조도 남지 않습니다.
- 포커스: Vue 터미널은 실제 포커스 대상(xterm의 헬퍼 textarea)이고 `focus()`가 캐럿을 그곳에 둡니다. Rust 미러에는 **포커스 가능한 요소가 전혀 없으므로** Tab 순서에 나타나지 않고 키 입력을 가로채지도 않습니다.

## 관련 컴포넌트

- [LogWindow](./log-window.md) — 입력하는 대신 읽기만 하면 되는 표면에서, 수집된 행을 위한 탭 로그 뷰어입니다.
