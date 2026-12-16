# 테마 시스템

테마 컨텍스트, CSS 변수 및 테마 전환 기능을 제공하는 테마 관리 시스템입니다.

## 목차

- [개요](#개요)
- [ThemeProvider](#themeprovider)
- [ThemeContext](#themecontext)
- [생성된 리소스](#생성된-리소스)
- [CSS 변수 시스템](#css-변수-시스템)
- [테마 전환](#테마-전환)
- [스타일 커스터마이징](#스타일-커스터마이징)
- [API 레퍼런스](#api-레퍼런스)

## 개요

`hikari-theme`은 완전한 테마 관리 솔루션을 제공합니다:

- **ThemeProvider** - 테마 컨텍스트 프로바이더 컴포넌트
- **ThemeContext** - 테마 구성 및 색상 정의
- **Generated** - 자동 생성된 CSS 변수 및 리소스
- **CSS Variables** - 동적 테마 변수 시스템
- **Theme Switching** - 런타임 테마 전환 지원

모든 테마 컴포넌트의 특징:

- **타입 안전** - 컴파일 시간 테마 식별자 검증
- **반응형** - 다양한 테마에 자동 적응
- **확장 가능** - 커스텀 테마 지원

## ThemeProvider

전체 애플리케이션에 테마 컨텍스트를 제공합니다.

### 기본 사용법

```rust
use hikari_theme::ThemeProvider;

rsx! {
    ThemeProvider { initial_palette: "hikari".to_string() }
        // 애플리케이션 콘텐츠
        App {}
    }
}
```

### 테마 전환

```rust
#[component]
fn App() -> Element {
    let mut theme = use_signal(|| "hikari".to_string());

    rsx! {
        ThemeProvider { initial_palette: theme() }
            div {
                button {
                    onclick: move |_| {
                        theme.set(if theme() == "hikari" {
                            "tairitsu".to_string()
                        } else {
                            "hikari".to_string()
                        });
                    },
                    "테마 전환"
                }
                // 애플리케이션 콘텐츠
            }
        }
    }
}
```

### Props

| 속성 | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `initial_palette` | `String` | `"hikari"` | 테마 식별자 |
| `language` | `String` | `"en-US"` | 언어 코드 (`data-language`) |
| `direction` | `String` | `"ltr"` | 레이아웃 방향 (`"ltr"` 또는 `"rtl"`) |
| `children` | `Vec<VNode>` | - | 자식 요소 |

### 지원 테마

- **hikari** - 라이트 테마
- **tairitsu** - 다크 테마

## ThemeContext

테마 구성 및 색상 정의를 포함하는 데이터 구조입니다.

### 구조 정의

```rust
pub struct ThemeContext {
    pub palette: String,
    pub colors: Palette,
    pub direction: LayoutDirection,
    pub set_theme: Callback<String>,
}
```

### 필드 설명

- **palette** - 테마 식별자 문자열
- **colors** - 테마 팔레트 구성 (`hikari-palette`에서 가져옴)
- **direction** - 레이아웃 방향 (`LayoutDirection::Ltr` 또는 `Rtl`)
- **set_theme** - 다른 테마로 전환하는 콜백

### 기본값

```rust
impl Default for ThemeContext {
    fn default() -> Self {
        ThemeContext {
            palette: "hikari".to_string(),
            colors: themes::Hikari::palette(),
            direction: LayoutDirection::Ltr,
            set_theme: Callback::new(|_| {}),
        }
    }
}
```

## 생성된 리소스

자동 생성된 정적 리소스 및 CSS 변수입니다.

### Tailwind CSS

```rust
use hikari_theme::assets::tailwind;

// 생성된 Tailwind CSS 클래스 접근
let tailwind_css = tailwind::TAILWIND_CSS;
```

### 생성된 콘텐츠

`assets/mod.rs` 모듈에 포함된 내용:

- `tailwind` - `TAILWIND_CSS`: Tailwind의 `base` / `components` / `utilities` 지시어를 담은 문자열 상수
- `components` - 이 모듈에는 없음: 컴포넌트 클래스 이름 열거형은 `hikari_palette::classes::components`에 있음

### 파일 위치

```mermaid
graph LR
  root["assets/"] --> mod["mod.rs"]
  root --> tw["tailwind.rs"]
```

## CSS 변수 시스템

테마 시스템은 동적 테마 전환을 위해 CSS 변수를 사용합니다.

### 루트 변수

`:root` 또는 `[data-theme]` 아래에 정의:

```css
[data-theme="hikari"] {
    --hi-color-primary: #EEA2A4;
    --hi-color-secondary: #519A73;
    --hi-color-accent: #FFC773;
    --hi-color-background: #D6ECF0;
    --hi-color-surface: #E0F0E9;
    --hi-color-border: #E0F0E9;
    --hi-color-text-primary: #262626;
    --hi-color-text-secondary: #666666;
}

[data-theme="tairitsu"] {
    --hi-color-primary: #144A74;
    --hi-color-secondary: #FFC773;
    --hi-color-accent: #FFC773;
    --hi-color-background: #50616D;
    --hi-color-surface: #4A4266;
    --hi-color-border: #4A4266;
    --hi-color-text-primary: #F2F2F2;
    --hi-color-text-secondary: #D9D9D9;
}
```

### CSS 변수 사용

컴포넌트 스타일에서 사용:

```rust
rsx! {
    div {
        style: "color: var(--hi-color-primary); background: var(--hi-color-surface);",
        "테마 변수 사용"
    }
}
```

또는 SCSS에서:

```scss
.my-component {
    color: var(--hi-color-primary);
    background-color: var(--hi-color-surface);
    border: 1px solid var(--hi-color-border);
}
```

### 전체 변수 목록

#### 색상 변수

```css
--hi-color-primary          /* 주요 색상 */
--hi-color-secondary        /* 보조 색상 */
--hi-color-accent           /* 강조 색상 */
--hi-color-success          /* 성공 색상 */
--hi-color-warning          /* 경고 색상 */
--hi-color-danger           /* 위험 색상 */
--hi-color-info             /* 정보 색상 */
--hi-color-background       /* 배경 색상 */
--hi-color-surface          /* 표면 색상 */
--hi-color-border           /* 테두리 색상 */
--hi-color-text-primary     /* 주요 텍스트 색상 */
--hi-color-text-secondary   /* 보조 텍스트 색상 */
```

#### 타이포그래피 변수

```css
--font-sans                 /* 본문 폰트 스택(Apple 스타일 + CJK 꼬리) */
--font-mono                 /* 모노스페이스 스택(버전 / 숫자) */
--font-reading              /* 읽기용 폰트 스택 */
--text-2xs                  /* 10px */
--text-xs                   /* 12px */
--text-sm                   /* 13px */
--text-base                 /* 14px */
--text-md                   /* 16px */
--text-lg                   /* 18px */
--text-xl                   /* 20px */
--text-2xl                  /* 24px */
```

#### 간격 변수

```css
--hi-spacing-xs            /* 4px */
--hi-spacing-sm            /* 8px */
--hi-spacing-md            /* 16px */
--hi-spacing-lg            /* 24px */
--hi-spacing-xl            /* 32px */
--hi-spacing-2xl           /* 48px */
```

#### 라디우스 변수

```css
--hi-radius-sm             /* 4px */
--hi-radius-md             /* 8px */
--hi-radius-lg             /* 12px */
--hi-radius-xl             /* 16px */
--hi-radius-full           /* 9999px */
```

**fine radius 교리:** `$hikari-radius-fine-*` SCSS 상수(4/6/8px)는 마이크로 장식(눈금, 인라인 글리프 컨테이너 등) 전용입니다. 교리상 실행 시 반경 티어를 따르지 **않습니다**: `data-radius` 재매핑은 구조면(카드, 모달, 컨트롤, 칩 포함)을 규율하며, 미세 반경은 모든 모드에서 일정하게 유지됩니다. fine 상수의 기존 구조적 용도는 2026-11 마이그레이션 부채 웨이브에서 티어로 재분류되었으며, 미러 관할 HkTerminal 면이 현존하는 유일한 교리 내 소비자입니다.

#### 그림자 변수

```css
--hi-shadow-sm             /* 작은 그림자 */
--hi-shadow-md             /* 중간 그림자 */
--hi-shadow-lg             /* 큰 그림자 */
--hi-shadow-xl             /* 매우 큰 그림자 */
```

#### 전환 변수

```css
--hi-duration-instant       /* 0ms */
--hi-duration-fast          /* 150ms */
--hi-duration-normal        /* 300ms */
--hi-duration-slow          /* 500ms */
--hi-ease-default           /* cubic-bezier(0.4, 0, 0.2, 1) */
--hi-ease-in-out            /* cubic-bezier(0.4, 0, 0.2, 1) */
```

## 테마 전환

### 런타임 전환

```rust
#[component]
fn ThemeSwitcher() -> Element {
    let mut theme = use_signal(|| "hikari".to_string());

    rsx! {
        ThemeProvider { initial_palette: theme() }
            div {
                button {
                    onclick: move |_| theme.set("hikari".to_string()),
                    class: if theme() == "hikari" { "active" } else { "" },
                    "라이트"
                }
                button {
                    onclick: move |_| theme.set("tairitsu".to_string()),
                    class: if theme() == "tairitsu" { "active" } else { "" },
                    "다크"
                }
            }
        }
    }
}
```

### 테마 저장

```rust
use gloo::storage::LocalStorage;

#[component]
fn PersistentTheme() -> Element {
    // LocalStorage에서 테마 불러오기
    let mut theme = use_signal(|| {
        LocalStorage::get("theme")
            .unwrap_or_else(|_| Ok("hikari".to_string()))
            .unwrap_or("hikari".to_string())
    });

    // 테마 변경 시 LocalStorage에 저장
    use_effect(move || {
        let theme = theme();
        async move {
            if let Err(e) = LocalStorage::set("theme", &theme) {
                eprintln!("테마 저장 실패: {}", e);
            }
        }
    });

    rsx! {
        ThemeProvider { initial_palette: theme() }
            // 애플리케이션 콘텐츠
        }
    }
}
```

### 시스템 테마 감지

```rust
use web_sys::window;

#[component]
fn SystemTheme() -> Element {
    let mut theme = use_signal(|| "hikari".to_string());

    // 시스템 테마 설정 감지
    use_effect(|| {
        let win = window()?;
        let media_query = win.match_media("(prefers-color-scheme: dark)")?;

        let listener = Closure::wrap(Box::new(move |e: Event| {
            let matches = e
                .dyn_ref::<MediaQueryListEvent>()
                .unwrap()
                .matches();
            theme.set(if matches {
                "tairitsu".to_string()
            } else {
                "hikari".to_string()
            });
        }) as Box<dyn Fn(_)>);

        media_query
            .add_listener_with_opt_callback(Some(listener.as_ref().unchecked_ref()))
            .unwrap();
        listener.forget();

        async move {}
    });

    rsx! {
        ThemeProvider { initial_palette: theme() }
            // 애플리케이션 콘텐츠
        }
    }
}
```

## 스타일 커스터마이징

### 테마 변수 오버라이드

```css
/* 전역 스타일에서 테마 변수 오버라이드 */
[data-theme="hikari"] {
    --hi-color-primary: #0066CC;
    --hi-color-secondary: #FF6600;
}
```

### 컴포넌트 레벨 테마

```rust
rsx! {
    // 특정 컴포넌트에 다른 테마 사용
    div {
        "data-theme": "tairitsu",
        style: "background: var(--hi-color-surface);",
        "이 컴포넌트는 다크 테마를 사용합니다"
    }
}
```

### 커스텀 테마 변수

```css
[data-theme="custom"] {
    --hi-color-primary: #FF0066;
    --hi-color-secondary: #00FF99;
    --hi-color-accent: #FFFF00;
    /* ... 기타 변수 */
}
```

## 모범 사례

### 1. 테마 프로바이더 배치

```rust
// 좋음: 애플리케이션 루트에 ThemeProvider 배치
#[component]
fn App() -> Element {
    rsx! {
        ThemeProvider { initial_palette: "hikari".to_string() }
            Router {}
        }
    }
}

// 피해야 함: 여러 ThemeProvider 중첩
#[component]
fn BadExample() -> Element {
    rsx! {
        ThemeProvider { initial_palette: "hikari".to_string() }
            ThemeProvider { initial_palette: "tairitsu".to_string() }
                // 내부 테마가 외부 테마를 오버라이드
            }
        }
    }
}
```

### 2. 테마 전환 애니메이션

```css
/* 부드러운 테마 전환 트랜지션 추가 */
* {
    transition: background-color 0.3s ease,
                color 0.3s ease,
                border-color 0.3s ease;
}
```

### 3. 조건부 스타일링

```rust
rsx! {
    div {
        class: if theme() == "hikari" {
            "light-theme"
        } else {
            "dark-theme"
        },
        "테마에 따라 다른 스타일 적용"
    }
}
```

### 4. CSS 변수 폴백

```css
/* CSS 변수를 지원하지 않는 브라우저를 위한 폴백 */
.my-component {
    background-color: #EEA2A4; /* 폴백 값 */
    background-color: var(--hi-color-primary, #EEA2A4);
}
```

## API 레퍼런스

### ThemeProvider

```rust
pub struct ThemeProviderProps {
    pub initial_palette: String,   // default "hikari"
    pub language: String,          // default "en-US"
    pub direction: String,         // default "ltr"
    pub children: Vec<VNode>,
}

pub fn ThemeProvider(props: ThemeProviderProps) -> VNode;
```

### ThemeContext

```rust
pub struct ThemeContext {
    pub palette: String,
    pub colors: Palette,
    pub direction: LayoutDirection,
    pub set_theme: Callback<String>,
}

impl Default for ThemeContext {
    fn default() -> Self { ... }
}
```

## 다른 시스템과의 통합

### 팔레트와의 통합

```rust
use hikari_palette::{Color, themes};

let hikari_palette = themes::Hikari::palette();
println!("주요 색상: {}", hikari_palette.primary.hex());
```

### 애니메이션과의 통합

```rust
use hikari_animation::AnimationBuilder;
use hikari_theme::ThemeProvider;

// 애니메이션에서 테마 변수 사용
AnimationBuilder::new(&elements)
    .add_style("button", "background-color", "var(--hi-color-primary)")
    .apply_with_transition("300ms", "ease-in-out");
```

### 컴포넌트와의 통합

모든 컴포넌트는 ThemeProvider가 제공한 테마를 자동으로 상속받습니다:

```rust
rsx! {
    ThemeProvider { initial_palette: "hikari".to_string() }
        // 모든 컴포넌트가 자동으로 hikari 테마 사용
        Button { label: "버튼" }
        Card { "카드" }
        Input { placeholder: "입력" }
    }
}
```

## 디자인 철학

### 플랫 디자인

- **라이트 테마 (hikari)**:
  - 주요: 모란 분홍 (#EEA2A4)
  - 배경: 흰색
  - 텍스트: 어두운색

- **다크 테마 (tairitsu)**:
  - 주요: 연합청 (#144A74)
  - 배경: 어두운색
  - 텍스트: 밝은색

### 글로우 요소

- 은은한 글로우 효과
- 동적 인디케이터 (브레딩 라이트)
- 섬세한 테두리

### 반응형

- 모바일 퍼스트
- 적응형 레이아웃
- 브레이크포인트 시스템

## 관련 시스템

- [팔레트 시스템](./palette.md) - 색상 정의 및 테마 팔레트
- [애니메이션 시스템](./animation.md) - 애니메이션 및 테마 통합
- [컴포넌트](../components/) - 테마를 사용하는 컴포넌트 라이브러리
