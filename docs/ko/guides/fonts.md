# 폰트 스택

Hikari는 하나의 폰트 어휘만 소유합니다. 앱이 내리는 모든 서체 결정은 세 토큰 중 하나로
귀결되어야 하며, 손으로 만든 리터럴 스택을 써서는 안 됩니다.

## 토큰

| 토큰 | 상수(런타임) | 역할 |
|---|---|---|
| `--font-sans` | `HIKARI_FONT_SANS` | UI 크롬, 레이블, 모든 현지화 문구 |
| `--font-reading` | `HIKARI_FONT_READING` | 장문 리딩 화면 |
| `--font-mono` | `HIKARI_FONT_MONO` | 기계 데이터 전용(아래 규칙 참고) |

이 토큰들은 설계상 두 번 선언되며, 각 사본은 바이트 단위로 동일해야 합니다
(`src/theme/fontStacks.contract.test.ts`가 이를 고정합니다):

- **정적 시트** — `packages/vue/src/scale.scss`(npm 설치 시 `src/styles/theme/scale.scss`로
  벤더링됨): 부트 이전 페인트와 런타임 컨텍스트를 마운트하지 않는 모든 화면을 담당합니다.
- **런타임 컨텍스트** — `packages/vue/src/theme/fontContext.ts`: 모든 webui는 부트스트랩에서
  `initFontContext()`를 호출하며, 이는 `<html>`에 토큰을 인라인 CSS 변수로 다시 선언합니다
  (저장된 사용자 재정의도 존중합니다).

모든 라틴 모노 서체 뒤에는 범용 `monospace` 캐처 앞에 CJK **UI 산세리프** 서체
(`PingFang SC`, `Microsoft YaHei`, `Noto Sans CJK SC`)가 옵니다: 라틴 글리프는 모노로,
CJK 글리프는 UI 산세리프로 렌더링됩니다. 바로 그 순서가 CJK 안전성 계약입니다 —
범용 캐처는 플랫폼 fontconfig가 주사위를 굴리는 자리이며, 그 자리를 놓친 모노 스택의
CJK 서체는 임의의 시스템 모노로 떨어집니다. Kai/세리프 서체는 모든 스택에서 금지됩니다.

## 규칙: 모노는 기계 데이터용

`--font-mono`는 **기계 데이터**를 위한 것입니다: 식별자, 인스턴스 번호, 모델 이름, 코드,
타임스탬프, 와이어 리터럴 — 사용자가 데이터로 읽는 ASCII입니다.

현지화된 텍스트나 사람이 쓴 텍스트에는 **절대** 쓰지 않습니다. `t()`의 결과, 리포트 제목,
상태 이름 — CJK(또는 다른 비라틴 문자)를 담을 수 있는 것은 무엇이든 `--font-sans`로
렌더링됩니다. 모노 스택은 CJK 글리프를 담지 않으므로, 현지화 문구를 모노에 넣으면 모든
비라틴 글리프가 플랫폼 종속 폴백으로 떨어져 UI 나머지와 눈에 띄게 어긋납니다
(2026-11-07 토픽 맵 사고: 「创建中」이 Linux에서 임의의 시스템 모노로 렌더링됨).

필 하나가 두 서체를 모두 담을 수 있습니다 — 식별은 모노로, 현지화된 상태는 산세리프로
렌더링하세요(조건부 클래스 / 두 개의 span). 섞인 콘텐츠에 모노 서체를 일률적으로 적용하지
마세요.

## 유틸리티 레이어는 토큰을 별칭으로 가리켜야 합니다

호스트 앱이 유틸리티 클래스(UnoCSS / Tailwind 테마)를 제공한다면, 그 `font-mono` /
`font-sans` 항목은 토큰을 별칭으로 가리켜야 합니다:

```ts
fontFamily: {
  sans: "var(--font-sans)",
  mono: "var(--font-mono)",
}
```

유틸리티 안의 리터럴 스택은 위의 두 사본을 모두 우회합니다 — 런타임 컨텍스트를 보지
못하고, CJK 안전성 수정도 받지 못하며, 결국 표류합니다(`JetBrains Mono, Fira Code, …, mono`
유틸리티가 CJK 커버리지 0으로 하류에 출시된 것이 바로 이 경로입니다). 정식 리터럴 스택은
정확히 두 곳에만 존재합니다: `fontContext.ts`와 `scale.scss`. Sass 변수 폴백 사본 하나
(`src/components/_hikari-vars.scss`)가 컴포넌트 시트가 쓰는 `var(--font-*, …)` 폴백을 위해
두 스택을 그대로 미러링합니다 — 네 사본 모두 `fontStacks.contract.test.ts`로 서로 고정되어
있으므로, 다른 곳에 서체를 추가하면 모든 사본을 갱신하거나 스위트를 실패시켜야 합니다.
