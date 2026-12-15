# Palette 시스템

660개 이상의 엄선된 색상을 포함한 컬러 카탈로그 및 테마 팔레트 시스템입니다.

## 목차

- [개요](#개요)
- [색상](#색상)
- [ClassesBuilder](#classesbuilder)
- [테마](#테마)
- [불투명도 및 혼합](#불투명도-및-혼합)
- [API 참조](#api-참조)

## 개요

`hikari-palette`가 제공하는 기능:

- **660개 이상의 색상** - 엄선된 컬렉션의 색상 정의
- **타입 안전** - 컴파일 타임 색상 값 검사
- **유틸리티 클래스** - 타입 안전한 Tailwind 스타일 유틸리티 클래스 빌더
- **테마 팔레트** - 사전 구성된 테마 색상 스킴
- **불투명도 지원** - 색상 투명도 및 혼합

모든 색상 정의의 특징:

- **명명된 색상** - 역사적·현대적 이름과 메타데이터
- **타입 안전** - Enum 기반 색상 정의
- **Hex 값** - 표준 hex 색상 코드
- **카테고리** - 색상 계열별로 구성

## 색상

### 기본 사용법

```rust
use hikari_palette::Color;

// Enum 변형을 사용하여 색상 접근
let red = Color::苍翠;
let blue = Color::粉红;
let yellow = Color::姜黄;

println!("빨강: {}", red.hex());  // #519A73
println!("파랑: {}", blue.hex()); // #FFB3A7
println!("노랑: {}", yellow.hex()); // #FFC773
```

### 사용 가능한 색상 카테고리

#### 빨간색 계열 (红色系)

```rust
// 전통 빨간색
Color::苍翠      // 苍翠 #519A73
Color::Vermilion     // 주홍 #FF4C00 - 밝은 빨강-주황
Color::Crimson       // 비홍 #FF3030 - 진홍색
Color::PeachBlossom  // 도홍 #F6BEC8 - 복숭아 분홍
Color::RoseRed       // 매홍 #C21F30 - 장미 빨강
```

#### 파란색 계열 (蓝色系)

```rust
// 전통 파란색
Color::粉红       // 粉红 #FFB3A7
Color::鷃蓝        // 鷃蓝 #144A74
Color::Cyan          // 청색 #00CED1 - 시안
Color::SkyBlue       // 청록 #87CEEB - 하늘색
Color::Turquoise     // 녹송석 #40E0D0 - 터콰이즈
```

#### 노란색 계열 (黄色系)

```rust
// 전통 노란색
Color::姜黄    // 姜黄 #FFC773
Color::姜黄   // 姜黄 #FFC773
Color::Golden        // 금색 #FFD700 - 금색
Color::Amber         // 호박 #FFBF00 - 호박색
```

#### 녹색 계열 (绿色系)

```rust
// 전통 녹색
Color::ScallionGreen // 총천 #4CAF50 - 파 녹색
Color::BambooGreen  // 죽청 #789262 - 대나무 녹색
Color::Jade          // 옥색 #A0E6DA - 비취 녹색
Color::Emerald       // 비취 #50C878 - 에메랄드 녹색
```

#### 중성색 계열 (中性色系)

```rust
// 전통 중성색
Color::InkBlack      // 묵색 #1A1A2E - 먹 검정
Color::MoonWhite     // 월백 #F5F5F5 - 달 흰색
Color::LightGray     // 고색 #E0E0E0 - 밝은 회색
Color::AshGray       // 회색 #808080 - 잿회색
```

### 색상 속성

각 색상이 제공하는 것:

```rust
let color = Color::粉红;

// Hex 값 얻기
let hex = color.hex();  // "#FFB3A7"

// RGB 값 얻기
let rgb = color.rgb();  // (0, 160, 233)

// 색상 이름 얻기
let name = color.name();  // "석청"

// 영어 이름 얻기
let english_name = color.english_name();  // "Azurite"
```

## ClassesBuilder

Tailwind CSS 스타일 클래스를 위한 타입 안전 유틸리티 클래스 생성기입니다.

### 기본 사용법

```rust
use hikari_palette::{ClassesBuilder, classes::*};

let classes = ClassesBuilder::new()
    .add(Display::Flex)
    .add(FlexDirection::Row)
    .add(Gap::Gap4)
    .build();

// 출력: "hk-flex hk-flex-row hk-gap-4"
```

### 사용 가능한 유틸리티 클래스

#### Display 클래스

```rust
use hikari_palette::classes::Display;

Display::Block      // "hk-block"
Display::Flex       // "hk-flex"
Display::Grid       // "hk-grid"
Display::Hidden     // "hk-hidden"
```

#### Flexbox 클래스

```rust
use hikari_palette::classes::{FlexDirection, AlignItems, JustifyContent};

FlexDirection::Row        // "hk-flex-row"
FlexDirection::Column     // "hk-flex-col"
AlignItems::Center        // "hk-items-center"
AlignItems::Stretch       // "hk-items-stretch"
JustifyContent::Center    // "hk-justify-center"
JustifyContent::Between   // "hk-justify-between"
```

#### Spacing 클래스

```rust
use hikari_palette::classes::{Padding, PaddingX, Margin, MarginY, Gap};

Padding::P4        // "hk-p-4"
PaddingX::Px4      // "hk-px-4"
Margin::M4         // "hk-m-4"
MarginY::MyAuto    // "hk-my-auto"
Gap::Gap4          // "hk-gap-4"
```

#### Color 클래스

```rust
use hikari_palette::classes::{TextColor, BgColor};

TextColor::Primary    // "hk-text-primary"
TextColor::Secondary  // "hk-text-secondary"
BgColor::Primary      // "hk-bg-primary"
BgColor::Surface      // "hk-bg-surface"
```

#### Typography 클래스

```rust
use hikari_palette::classes::{FontSize, FontWeight};

FontSize::Base       // "hk-text-base"
FontSize::Xl         // "hk-text-xl"
FontSize::X2xl       // "hk-text-2xl"
FontWeight::Normal   // "hk-font-normal"
FontWeight::Bold     // "hk-font-bold"
```

#### Border 클래스

```rust
use hikari_palette::classes::{BorderColor, BorderRadius};

BorderColor::Transparent // "hk-border-transparent"
BorderRadius::Rounded    // "hk-rounded"
BorderRadius::Full       // "hk-rounded-full"
```

### 클래스 조합

```rust
use hikari_palette::{ClassesBuilder, classes::*};

// 복잡한 컴포넌트 스타일링
let button_classes = ClassesBuilder::new()
    .add(Display::Flex)
    .add(AlignItems::Center)
    .add(JustifyContent::Center)
    .add(PaddingX::Px4)
    .add(PaddingY::Py2)
    .add(BorderRadius::Rounded)
    .add(BgColor::Primary)
    .add(TextColor::White)
    .build();

// 출력: "hk-flex hk-items-center hk-justify-center hk-px-4 hk-py-2 hk-rounded hk-bg-primary hk-text-white"
```

### 타입 안전의 이점

```rust
// yes 타입 안전 - 컴파일 타임 검사
let classes = ClassesBuilder::new()
    .add(Display::Flex)
    .add(FlexDirection::Row)
    .build();

// no 컴파일되지 않음 - 오타 보호
let classes = ClassesBuilder::new()
    .add(Display::Flx)  // 컴파일 에러!
    .build();
```

## 테마

사전 구성된 테마 팔레트입니다.

### Hikari 테마 (라이트)

```rust
use hikari_palette::themes;

let hikari = themes::Hikari::palette();

println!("Primary: {}", hikari.primary.hex());   // #FFB3A7
println!("Secondary: {}", hikari.secondary.hex()); // #519A73
println!("Accent: {}", hikari.accent.hex());     // #FFC773
println!("Background: {}", hikari.background.hex()); // #FFFFFF
println!("Surface: {}", hikari.surface.hex());   // #F5F5F5
```

**색상 스킴**:
- Primary: Azurite (석청) - 신선한 청록색-파랑
- Secondary: Cinnabar (주사) - 활기찬 빨강-주황
- Accent: Vine Yellow (등황) - 따뜻한 금빛 노랑
- Background: Moon White (월백) - 깨끗한 흰색
- Surface: 미세한 색조가 있는 밝은 회색

### Tairitsu 테마 (다크)

```rust
use hikari_palette::themes;

let tairitsu = themes::Tairitsu::palette();

println!("Primary: {}", tairitsu.primary.hex());   // #144A74
println!("Secondary: {}", tairitsu.secondary.hex()); // #519A73
println!("Accent: {}", tairitsu.accent.hex());     // #FFC773
println!("Background: {}", tairitsu.background.hex()); // #161823
println!("Surface: {}", tairitsu.surface.hex());   // rgb(32,35,54)
```

**색상 스킴**:
- Primary: Indigo (남색) - 깊은 인디고 파랑
- Secondary: Cinnabar (주사) - 활기찬 빨강-주황
- Accent: Goose Yellow (아황) - 밝은 연노랑
- Background: 깊은 짙은 회색
- Surface: 약간 밝은 짙은 회색

### 커스텀 테마

```rust
use hikari_palette::{Palette, ThemeMode, Color};

let custom = Palette {
    mode: ThemeMode::Light,
    primary: Color::from_rgb_hex(0xEE, 0xA2, 0xA4),   // 牡丹粉红
    secondary: Color::from_rgb_hex(0x51, 0x9A, 0x73), // 苍翠
    accent: Color::from_rgb_hex(0xF5, 0x9E, 0x0B),    // 姜黄
    // The semantic trio shares the canonical perceptual family.
    success: Color::from_rgb_hex(0x1f, 0x65, 0x30),
    warning: Color::from_rgb_hex(0x89, 0x48, 0x00),
    danger: Color::from_rgb_hex(0xa6, 0x29, 0x37),
    info: Color::from_rgb_hex(0x00, 0x62, 0x74),
    background: Color::from_rgb_hex(0xd6, 0xec, 0xf0), // 月白
    surface: Color::from_rgb_hex(0xe0, 0xf0, 0xe9),    // 素
    border: Color::from_rgb_hex(0xc4, 0xd8, 0xda),
    text_primary: Color::from_rgb_hex(0x2d, 0x2d, 0x2d),
    text_secondary: Color::from_rgb_hex(0x6b, 0x72, 0x80),
};
```

### 테마 구조

```rust
pub struct Palette {
    pub mode: ThemeMode,
    pub primary: Color,
    pub secondary: Color,
    pub accent: Color,
    pub success: Color,
    pub warning: Color,
    pub danger: Color,
    pub info: Color,
    pub background: Color,
    pub surface: Color,
    pub border: Color,
    pub text_primary: Color,
    pub text_secondary: Color,
}
```

## 불투명도 및 혼합

색상 투명도 및 혼합 유틸리티입니다.

### 불투명도 함수

```rust
use hikari_palette::{Color, opacity};

let color = Color::粉红;
let semi_blue = opacity(color, 0.5);

// 출력: "rgba(0, 160, 233, 0.5)"
```

### 혼합 함수

```rust
use hikari_palette::{Color, blend};

let color1 = Color::粉红;
let color2 = Color::苍翠;
let blended = blend(color1, color2, 0.5);

// 각 색상의 50%를 혼합
```

### 색상 밝게 하기

```rust
use hikari_palette::{Color, lighten};

let color = Color::InkBlack;
let lighter = lighten(color, 0.2);

// 20% 밝게 함
```

### 색상 어둡게 하기

```rust
use hikari_palette::{Color, darken};

let color = Color::MoonWhite;
let darker = darken(color, 0.3);

// 30% 어둡게 함
```

## 통합 예제

### ThemeProvider와 함께 사용

```rust
use hikari_theme::ThemeProvider;
use hikari_palette::themes;

#[component]
fn App() -> Element {
    let hikari = themes::Hikari::palette();

    rsx! {
        ThemeProvider { initial_palette: "hikari".to_string() }
            div {
                style: "color: {hikari.primary.hex()}",
                "테마가 적용된 텍스트"
            }
        }
    }
}
```

### 컴포넌트와 함께 사용

```rust
use hikari_components::Button;
use hikari_palette::Color;

rsx! {
    Button {
        variant: "primary",
        style: format!("background: {}", Color::粉红.hex()),
        "커스텀 버튼"
    }
}
```

### 유틸리티 클래스와 함께 사용

```rust
use hikari_palette::{ClassesBuilder, classes::*};

let card_classes = ClassesBuilder::new()
    .add(BgColor::Surface)
    .add(BorderRadius::Lg)
    .add(Padding::P6)
    .add(Shadow::Lg)
    .build();

rsx! {
    div {
        class: "{card_classes}",
        "카드 콘텐츠"
    }
}
```

## API 참조

### Color

```rust
pub enum Color {
    // 빨간색 계열
    Cinnabar,      // 주사
    Vermilion,     // 주홍
    Crimson,       // 비홍

    // 파란색 계열
    Azurite,       // 석청
    Indigo,        // 남색
    Cyan,          // 청색

    // 노란색 계열
    VineYellow,    // 등황
    GooseYellow,   // 아황

    // 녹색 계열
    ScallionGreen, // 총천
    BambooGreen,   // 죽청
    Jade,          // 옥색

    // 중성색 계열
    InkBlack,      // 묵색
    MoonWhite,     // 월백
    LightGray,     // 고색

    // ... 660개 이상의 색상
}

impl Color {
    pub fn hex(&self) -> String;
    pub fn rgb(&self) -> (u8, u8, u8);
    pub fn name(&self) -> &'static str;
    pub fn english_name(&self) -> &'static str;
}
```

### ClassesBuilder

```rust
pub struct ClassesBuilder {
    classes: Vec<String>,
}

impl ClassesBuilder {
    pub fn new() -> Self;
    pub fn add(mut self, class: impl UtilityClass) -> Self;
    pub fn add_all(mut self, classes: &[impl UtilityClass]) -> Self;
    pub fn add_raw(mut self, class: &str) -> Self;
    pub fn add_if<T: UtilityClass>(mut self, class: T, condition: impl Fn() -> bool) -> Self;
    pub fn add_if_raw(mut self, class: &str, condition: impl Fn() -> bool) -> Self;
    pub fn build(self) -> String;
    pub fn as_slice(&self) -> &[String];
}

pub trait UtilityClass {
    fn as_suffix(&self) -> &'static str;
    fn as_class(&self) -> String;
    fn as_classes(&self) -> Vec<String>;
}
```

### Palette

```rust
pub struct Palette {
    pub mode: ThemeMode,
    pub primary: Color,
    pub secondary: Color,
    pub accent: Color,
    pub success: Color,
    pub warning: Color,
    pub danger: Color,
    pub info: Color,
    pub background: Color,
    pub surface: Color,
    pub border: Color,
    pub text_primary: Color,
    pub text_secondary: Color,
}
```

### 색상 유틸리티

```rust
pub fn opacity(color: Color, alpha: f64) -> String;
pub fn blend(color1: Color, color2: Color, factor: f64) -> String;
pub fn lighten(color: Color, amount: f64) -> String;
pub fn darken(color: Color, amount: f64) -> String;
```

## 디자인 철학

### 역사적 배경

역사적 컬렉션의 각 색상은 문화적, 역사적 의미를 담고 있습니다:

- **Cinnabar (주사)**: 제국의 인장에 사용, 권력과 권위를 상징
- **Azurite (석청)**: 전통 회화에 사용, 우아함을 상징
- **Vine Yellow (등황)**: 전통 회화 안료, 온기와 활력
- **Ink Black (묵색)**: 서예 먹, 지식과 깊이를 상징
- **Moon White (월백)**: 창백한 파랑-흰색, 순수함을 상징

### 색상 조화

고전 색상 조합은 특정 조화 규칙을 따릅니다:

- **보색**: 빨강 + 녹색 (주사 + 죽청)
- **유사색**: 파랑 + 시안 (석청 + 청색)
- **삼색**: 빨강 + 노랑 + 파랑 (주사 + 등황 + 석청)

## 모범 사례

### 1. 타입 안전을 위해 Enum 사용

```rust
// yes 좋음 - 타입 안전
let color = Color::粉红;

// no 피하세요 - 문자열 기반
let color = "#FFB3A7";
```

### 2. 테마 팔레트 활용

```rust
// yes 좋음 - 테마 팔레트 사용
let palette = themes::Hikari::palette();
let primary = palette.primary;

// no 피하세요 - 하드코딩된 색상
let primary = "#FFB3A7";
```

### 3. 유틸리티 클래스 사용

```rust
// yes 좋음 - 타입 안전 유틸리티
let classes = ClassesBuilder::new()
    .add(Display::Flex)
    .add(Gap::Gap4)
    .build();

// yes 허용됨 - 문자열 기반 (덜 타입 안전)
let classes = "hk-flex hk-gap-4";
```

### 4. 의미적 색상 명명

```rust
// yes 좋음 - 의미적 사용
let button_color = theme.palette.primary;
let error_color = theme.palette.danger;

// no 피하세요 - 직접 색상 참조
let button_color = Color::粉红;
let error_color = Color::苍翠;
```

## 관련 시스템

- [테마 시스템](./theme.md) - 테마 컨텍스트 및 CSS 변수
- [컴포넌트](../components/) - 팔레트를 사용하는 컴포넌트 라이브러리

## 리소스

- [전통 중국 색상](https://zh.wikipedia.org/wiki/%E4%B8%AD%E5%9B%BD%E4%BC%A0%E7%BB%9F%E9%A2%9C%E8%89%B2)
- [오색 이론](https://zh.wikipedia.org/wiki/%E4%BA%94%E8%A1%8C%E8%89%B2%E7%90%86%E8%AE%BA)
- [중국 문화의 색상](https://zh.wikipedia.org/wiki/%E4%B8%AD%E5%9B%BD%E6%96%87%E5%8C%96%E4%B8%AD%E7%9A%84%E9%A2%9C%E8%89%B2)
