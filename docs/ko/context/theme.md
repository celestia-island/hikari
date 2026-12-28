# 테마: 문서 컨텍스트와 그 폰트

브라우저 테마는 하나의 문서 수준 컨텍스트다: `initTheme`는 활성 팔레트를 `<html>` 요소에
적용하고, `useTheme`는 그 공유 상태를 읽고 쓰며, `initFontContext`는 세 폰트 스택을 그 옆에
인라인 변수로 쓴다. 모든 테마 표면, 배경화면 레이어, 폰트 소비자는 같은 모듈 싱글턴을
읽는다; 어느 것도 사설 사본을 소유하지 않는다.

## 컨텍스트

`initTheme()`는 부트스트랩 호출이다: 모듈 수준 래치가 표준 토큰 그룹과 데코 기본값을
등록하고, 저장된 모드와 테마를 읽고, 테마 변수를 적용하며, 가시성을 따르는 태양 시계를
시작한다. `useTheme()`는 공유 ref와 액션을 반환한다: `currentTheme`, `currentMode`,
`effectiveMode`(`system`은 태양 `period`를 통해 해석된다), `geo`, `period`, `setTheme`,
`setMode`, `toggleMode`, `presets`, `allThemeList`, `customThemes`, `addCustomTheme`,
`removeCustomTheme`. 상태는 `hikari-theme`와 `hikari-theme-mode`
(`THEME_MODE_STORAGE_KEY`) 아래에 지속된다; 적용된 값은 `<html data-theme>`와
`<html data-mode>`로, CSS 변수의 관리되는 스타일시트 블록과 함께 자리한다.

`initFontContext(options?)`는 폰트 쪽 절반이다: `useFontContext()`는 세터와 리셋을 갖춘 세
공유 ref(`sans`, `mono`, `reading`)를 반환하고, 기본값은 export된 `HIKARI_FONT_SANS`,
`HIKARI_FONT_MONO`, `HIKARI_FONT_READING` 스택이다. 재정의는 `hikari-font-context` 아래에
지속되며 `<html>`에 `data-font-context="on"`과 함께 인라인 `--font-sans`, `--font-mono`,
`--font-reading`으로 적용된다. 토큰 역할과 CJK 규칙은 [Font Stacks](../guides/fonts.md)의
것이다; 이 페이지는 런타임 모양만 소유한다.

배경화면 상태는 테마 패밀리의 세 번째 다리다: `initWallpaper(config)`가 모듈 ref들
(`useWallpaper`, `ensureWallpaperState`, `configureWallpaper`), 서버 테마 배경화면
레지스트리(`registerServerThemeWallpaper`), 셰이더 프리셋 레지스트리
(`registerShaderPresets`), 토큰 그룹과 데코 레지스트리(`registerTokenGroup`,
`registerThemeDecor`, `registerStandardThemeDecor`)를 부트스트랩한다. 컴포넌트 페이지가 각
표면을 소유한다; 컨텍스트는 그들이 읽는 공유 상태다.

## 동작하는 예제: 문서 테마 읽기

카드는 활성 테마 상태를 바꾸지 않고 읽는다: `currentTheme`, `currentMode`, `effectiveMode`,
`period`는 공유 ref에서 나오고, 프리셋 목록은 `setTheme`이 id를 받아들이는 바로 그 객체다.
테마 선택기의 낡은 `currentTheme`은 여기서 즉시 드러날 것이다. 카드는 로컬 사본을 두지
않기 때문이다.

```hikari tsx
import { useTheme } from "@celestia-island/hikari";

export default {
  setup() {
    const theme = useTheme();
    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <p>{`theme=${theme.currentTheme.value} mode=${theme.currentMode.value} effective=${theme.effectiveMode.value}`}</p>
        <p>{`solar period=${theme.period.value} at ${theme.geo.value.lat}, ${theme.geo.value.lng}`}</p>
        <p>{`presets: ${Object.keys(theme.presets).join(", ")}`}</p>
        <p>{`custom themes: ${theme.customThemes.value.length}`}</p>
      </div>
    );
  },
};
```

카드는 샘플이 아니라 문서 셸 자신의 테마를 보여 준다: 사이트 테마를 그 스위치에서 바꾸면
이 줄이 새 `currentTheme`와 `effectiveMode`로 다시 렌더링된다. 카드는 `setTheme`이나
`setMode`를 결코 호출하지 않는다; 그 쓰기들은 저장소에 지속되고 페이지의 모든 표면을
바꾼다.

## 동작하는 예제: 폰트 컨텍스트 읽기

폰트 카드는 `initFontContext`가 채워 둔 같은 공유 ref들과 세 내장 상수를 읽으므로, 호스트는
페이지가 아직 기본값 위에 있는지 재정의 위에 있는지 볼 수 있다. 스택을 바꾸는 일은 호스트
부트스트랩이나 명시적 설정 표면의 몫이다; 카드는 세터를 호출하지 않는다.

```hikari tsx
import {
  HIKARI_FONT_MONO,
  HIKARI_FONT_READING,
  HIKARI_FONT_SANS,
  useFontContext,
} from "@celestia-island/hikari";

export default {
  setup() {
    const fonts = useFontContext();
    const onDefaults = () =>
      fonts.sans.value === HIKARI_FONT_SANS &&
      fonts.mono.value === HIKARI_FONT_MONO &&
      fonts.reading.value === HIKARI_FONT_READING;
    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <p style={{ fontFamily: fonts.sans.value }}>{`sans: ${fonts.sans.value.slice(0, 48)}…`}</p>
        <p style={{ fontFamily: fonts.mono.value }}>{`mono: ${fonts.mono.value.slice(0, 48)}…`}</p>
        <p style={{ fontFamily: fonts.reading.value }}>{`reading: ${fonts.reading.value.slice(0, 48)}…`}</p>
        <p>{`Built-in stacks: ${String(onDefaults())}`}</p>
      </div>
    );
  },
};
```

각 줄은 공유 ref로 자기 폰트 패밀리를 그리므로, 폰트 설정 표면을 통해 적용된 재정의는
새로 고침 없이 렌더링된 샘플에 나타난다.

## Rust 측: ThemeProvider와 use_theme의 빈틈

Rust 미러는 `hikari_components::theme::{ThemeProvider, use_theme, use_layout_direction}`이며,
crate 루트에서 재export된다. `ThemeProviderProps`는 `hikari_components::theme`에서만
export되므로 펜스가 구조체 리터럴을 쓰려면 그것을 import해야 한다: `palette` prop(기본
`"hikari"`)에 선택적 토큰별 재정의(`primary`부터 `text_secondary`까지),
`component_overrides`, `direction`이 더해진다. 제공자는 자기 하위 트리 둘레에 `data-theme`와
`dir`을 지닌 `div.hk-theme-provider` 래퍼를 렌더링한다. 두 번째 crate인 `hikari-theme`는
`ThemeProvider { initial_palette }`를 제공하는데 — 그것은 [테마 시스템](../system/theme.md)에
문서화된 더 오래된 독립 제공자이며, 여기 보이는 컴포넌트 crate의 제공자가 아니다.

```hikari rust
use hikari_components::theme::{ThemeProvider, ThemeProviderProps};

rsx! {
    ThemeProvider { palette: "tairitsu".to_string(),
        div { style: "display:grid;gap:8px;padding:12px",
            span { "ThemeProvider subtree" }
            span { "data-theme=tairitsu, dir=ltr" }
        }
    }
}
```

> **Rust 빈틈.** 이 crate 빌드에서 `use_theme()`는 `ThemeContext not found`로
> 패닉한다: `ThemeProvider`는 `use_context_provider(move || ThemeContext { ... })`를
> 통해 컨텍스트를 등록하는데, 프렐루드가 `provide_context as use_context_provider`로
> 별칭을 만들면서 클로저를 `ThemeContext`가 아니라 자기 자신의 타입 id 아래에 저장한다.
> `use_layout_direction()`은 `try_consume_context`로 읽고 `None`일 때 기본값으로
> 폴백하므로 패닉하는 대신 기본 `ltr`로 저하된다. 그래서 펜스는 제공자 하위 트리를
> 렌더링하고 읽기는 비워 둔다; 읽기를 연결하려면 제공자를 먼저 고쳐야 한다.

## 여기에 속하지 않는 것

이 페이지는 Vue 런타임 문서 컨텍스트다. Rust `hikari-theme` crate 튜토리얼(더 오래된
`ThemeProvider { initial_palette }`), 그 CSS 변수 표, `ThemeContext` 모양은
[테마 시스템](../system/theme.md)에 있고, 거기서 `initial_palette` 예제는 컴포넌트 crate의
`palette` prop보다 앞선다; 폰트 토큰 규칙, CJK 꼬리, 유틸리티 별칭은
[Font Stacks](../guides/fonts.md)에 있다; 각 팔레트와 선택기 컴포넌트 페이지는 각자 props와 slots를
소유한다. 컴포넌트는 `initTheme`을 호출하지 않고(부트스트랩 호출이다), `data-theme`를 손으로
쓰지 않으며, 저장소에서 `hikari-theme`를 직접 읽지도 않는다 — 하나의 컨텍스트, 하나의 적용
경로.

## 관련 페이지

- [테마 시스템](../system/theme.md) — Rust `hikari-theme` crate의 제공자와 토큰.
- [Font Stacks](../guides/fonts.md) — 세 폰트 토큰의 역할과 CJK 규칙.
- [테마 데코](../components/theme-decor.md) — 데코 레지스트리 표면.
- [색 구성표 편집기](../components/color-scheme-editor.md) — 테마 편집 표면.
- [배경화면 백드롭](../components/wallpaper-backdrop.md) — 배경화면 상태 표면.
- [테마 토글](../components/theme-toggle.md) — `setTheme`을 호출하는 스위치.
