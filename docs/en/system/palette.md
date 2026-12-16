# Palette System

Color catalog and themed-palette system with 660+ curated colors.

## Table of Contents

- [Overview](#overview)
- [Colors](#colors)
- [ClassesBuilder](#classesbuilder)
- [Themes](#themes)
- [Opacity & Blending](#opacity--blending)
- [API Reference](#api-reference)

## Overview

`hikari-palette` provides:

- **660+ Colors** - Curated collections of color definitions
- **Type-Safe** - Compile-time color value checking
- **Utility Classes** - Type-safe Tailwind-style utility class builder
- **Theme Palettes** - Pre-configured theme color schemes
- **Opacity Support** - Color transparency and blending

All color definitions feature:

- **Named Colors** - Historical and modern names with metadata
- **Type Safety** - Generated `pub const` color definitions, resolved at compile time by the `color!` macro
- **Hex Values** - Standard hex color codes
- **Categories** - Organized by color families

## Colors

### Basic Usage

```rust
use hikari_palette::collections::chinese::{苍翠, 粉红, 姜黄};

// Collection colors are generated `pub const` values; enable the collection
// under [workspace.metadata.hikari.palette].collections.
let green = 苍翠;
let pink = 粉红;
let yellow = 姜黄;

println!("Green (苍翠): {}", green.hex());  // #519A73
println!("Pink (粉红): {}", pink.hex()); // #FFB3A7
println!("Yellow (姜黄): {}", yellow.hex()); // #FFC773
```

### Available Color Categories

#### Red Series (红色系)

```rust
// Traditional red colors
牡丹粉红                // 牡丹粉红 #EEA2A4 - Peony pink
朱红                    // 朱红 #FF4C00 - Bright red-orange
绯红                    // 绯红 #C83C23 - Deep crimson
桃红                    // 桃红 #F47983 - Peach pink
玫瑰红                  // 玫瑰红 #D2357D - Rose red
```

#### Blue Series (蓝色系)

```rust
// Traditional blue colors
靛蓝                    // 靛蓝 #065279 - Indigo blue
鷃蓝                    // 鷃蓝 #144A74 - Indigo blue
青色                    // 青色 #00E09E - Cyan
天蓝                    // 天蓝 #1677B3 - Sky blue
群青                    // 群青 #4C8DAE - Ultramarine
```

#### Yellow Series (黄色系)

```rust
// Traditional yellow colors
姜黄                    // 姜黄 #FFC773 - Gamboge yellow
鹅黄                    // 鹅黄 #FFF143 - Light yellow
金色                    // 金色 #EACD76 - Gold
琥珀                    // 琥珀 #CA6924 - Amber
```

#### Green Series (绿色系)

```rust
// Traditional green colors
葱倩                    // 葱倩 #0EB840 - Scallion green
竹青                    // 竹青 #789262 - Bamboo green
玉色                    // 玉色 #2EDFA3 - Jade green
翠绿                    // 翠绿 #20A162 - Emerald green
```

#### Neutral Series (中性色系)

```rust
// Traditional neutral colors
墨色                    // 墨色 #50616D - Ink black
月白                    // 月白 #D6ECF0 - Moon white
缟                      // 缟 #F2ECDE - Light gray
灰色                    // 灰色 #808080 - Ash gray
```

### Color Properties

Each color provides:

```rust
let color = 粉红;  // collections::chinese::粉红

// Get hex value
let hex = color.hex();  // "#FFB3A7"

// Get RGB values
let rgb = color.rgb;  // (255, 179, 167)

// Get color name
let name = color.name();  // Some("粉红")

// Get the inferred category
let category = color.category;  // ColorCategory::Red
```

## ClassesBuilder

Type-safe utility class generator for Tailwind CSS-like classes.

Every utility class implements the `UtilityClass` trait. `as_suffix()` returns the bare
class name, `as_class()` prepends `hk-` (`format!("hk-{}", self.as_suffix())`), and
`as_classes()` returns one or more full class names for compound utilities.
`ClassesBuilder::add` collects `as_classes()`; `add_raw` and `add_if_raw` push a
caller-supplied string unchanged (no `hk-` prefix is added).

### Basic Usage

```rust
use hikari_palette::{ClassesBuilder, classes::*};

let classes = ClassesBuilder::new()
    .add(Display::Flex)
    .add(FlexDirection::Row)
    .add(Gap::Gap4)
    .build();

// Output: "hk-flex hk-flex-row hk-gap-4"
```

### Available Utility Classes

#### Display Classes

```rust
use hikari_palette::classes::Display;

Display::Block      // "hk-block"
Display::Flex       // "hk-flex"
Display::Grid       // "hk-grid"
Display::Hidden     // "hk-hidden"
```

#### Flexbox Classes

```rust
use hikari_palette::classes::{FlexDirection, AlignItems, JustifyContent};

FlexDirection::Row        // "hk-flex-row"
FlexDirection::Column     // "hk-flex-col"
AlignItems::Center        // "hk-items-center"
AlignItems::Stretch       // "hk-items-stretch"
JustifyContent::Center    // "hk-justify-center"
JustifyContent::Between   // "hk-justify-between"
```

#### Spacing Classes

```rust
use hikari_palette::classes::{Padding, PaddingX, Margin, MarginY, Gap};

Padding::P4        // "hk-p-4"
PaddingX::Px4      // "hk-px-4"
Margin::M4         // "hk-m-4"
MarginY::MyAuto    // "hk-my-auto"
Gap::Gap4          // "hk-gap-4"
```

#### Color Classes

```rust
use hikari_palette::classes::{TextColor, BgColor};

TextColor::Primary    // "hk-text-primary"
TextColor::Secondary  // "hk-text-secondary"
BgColor::Primary      // "hk-bg-primary"
BgColor::Surface      // "hk-bg-surface"
```

#### Typography Classes

```rust
use hikari_palette::classes::{FontSize, FontWeight};

FontSize::Base       // "hk-text-base"
FontSize::Xl         // "hk-text-xl"
FontSize::X2xl       // "hk-text-2xl"
FontWeight::Normal   // "hk-font-normal"
FontWeight::Bold     // "hk-font-bold"
```

#### Border Classes

```rust
use hikari_palette::classes::{BorderColor, BorderRadius};

BorderColor::Transparent // "hk-border-transparent"
BorderRadius::Rounded    // "hk-rounded"
BorderRadius::Full       // "hk-rounded-full"
```

### Combining Classes

```rust
use hikari_palette::{ClassesBuilder, classes::*};

// Complex component styling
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

// Output: "hk-flex hk-items-center hk-justify-center hk-px-4 hk-py-2 hk-rounded hk-bg-primary hk-text-white"
```

### Type Safety Benefits

```rust
// Type-safe - compile-time checking
let classes = ClassesBuilder::new()
    .add(Display::Flex)
    .add(FlexDirection::Row)
    .build();

// no Would not compile - typo protection
let classes = ClassesBuilder::new()
    .add(Display::Flx)  // Compile error!
    .build();
```

## Themes

Pre-configured theme palettes.

### Hikari Theme (Light)

```rust
use hikari_palette::themes;

let hikari = themes::Hikari::palette();

println!("Primary: {}", hikari.primary.hex());   // #EEA2A4
println!("Secondary: {}", hikari.secondary.hex()); // #519A73
println!("Accent: {}", hikari.accent.hex());     // #FFC773
println!("Background: {}", hikari.background.hex()); // #D6ECF0
println!("Surface: {}", hikari.surface.hex());   // #E0F0E9
```

**Color Scheme**:
- Primary: Peony Pink (牡丹粉红) - Soft pink
- Secondary: Verdant Green (苍翠) - Muted green
- Accent: Gamboge Yellow (姜黄) - Warm yellow
- Background: Moon White (月白) - Pale blue-white
- Surface: Plain (素) - Pale green-white

### Tairitsu Theme (Dark)

```rust
use hikari_palette::themes;

let tairitsu = themes::Tairitsu::palette();

println!("Primary: {}", tairitsu.primary.hex());   // #144A74
println!("Secondary: {}", tairitsu.secondary.hex()); // #FFC773
println!("Accent: {}", tairitsu.accent.hex());     // #FFC773
println!("Background: {}", tairitsu.background.hex()); // #50616D
println!("Surface: {}", tairitsu.surface.hex());   // #4A4266
```

**Color Scheme**:
- Primary: Duck Blue (鷃蓝) - Deep duck blue
- Secondary: Gamboge Yellow (姜黄) - Warm yellow
- Accent: Gamboge Yellow (姜黄) - Warm yellow
- Background: Ink (墨色) - Slate gray-blue
- Surface: Dark Indigo (黛) - Dark purple-gray

### Custom Theme

```rust
use hikari_palette::{Palette, ThemeMode, Color};

let custom = Palette {
    mode: ThemeMode::Light,
    primary: Color::from_rgb_hex(0xEE, 0xA2, 0xA4),   // 牡丹粉红
    secondary: Color::from_rgb_hex(0x51, 0x9A, 0x73), // 苍翠
    accent: Color::from_rgb_hex(0xFF, 0xC7, 0x73),    // 姜黄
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

### Theme Structure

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

## Opacity & Blending

Color transparency and blending utilities.

### Opacity Function

```rust
use hikari_palette::collections::chinese::粉红;

let color = 粉红;  // collections::chinese::粉红
let semi_pink = color.rgba(0.5);

// Output: "rgba(255, 179, 167, 0.5)"
```

### Blend Function

```rust
use hikari_palette::{blend_colors, collections::chinese::{粉红, 苍翠}};

let color1 = 粉红;
let color2 = 苍翠;
let blended = blend_colors(color1, color2, 0.5);  // -> Color

// Blends 50% of each color
```

### Color Lightening

```rust
use hikari_palette::collections::chinese::墨色;

let color = 墨色;
let lighter = color.adjust_lightness(1.2);  // HSL lightness x 1.2

// Lightens by 20%
```

### Color Darkening

```rust
use hikari_palette::collections::chinese::月白;

let color = 月白;
let darker = color.adjust_lightness(0.7);  // HSL lightness x 0.7

// Darkens by 30%
```

## Integration Examples

### With ThemeProvider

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
                "Themed text"
            }
        }
    }
}
```

### With Components

```rust
use hikari_components::Button;
use hikari_palette::collections::chinese::粉红;

rsx! {
    Button {
        variant: "primary",
        style: format!("background: {}", 粉红.hex()),
        "Custom Button"
    }
}
```

### With Utility Classes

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
        "Card content"
    }
}
```

## API Reference

### Color

```rust
pub struct Color {
    pub name: Option<&'static str>, // set by collections; None for ad-hoc colors
    pub rgb: (u8, u8, u8),
    pub category: ColorCategory,    // inferred from the RGB value
}

// Collections are generated `pub const` values, e.g. `collections::chinese::粉红`
// (661 colors); `color!("粉红")` resolves a name at compile time.

impl Color {
    pub fn hex(&self) -> String;
    pub fn rgba(&self, alpha: f64) -> String;
    pub const fn name(&self) -> Option<&'static str>;
    pub const fn from_rgb_hex(r: u8, g: u8, b: u8) -> Self;
    pub fn from_hex(value: &str) -> Option<Self>;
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

### Color Utilities

```rust
pub fn blend_colors(color1: Color, color2: Color, ratio: f64) -> Color;
pub fn average_colors(colors: &[(Color, f64)]) -> Color;
// Opacity and lightness are methods on Color:
//   Color::rgba(alpha) -> String
//   Color::adjust_lightness(factor) -> Color
```

## Design Philosophy

### Historical Context

Each color in the historical collection carries cultural and historical meaning:

- **Cinnabar (朱砂)**: Used in imperial seals, represents power and authority
- **Azurite (石青)**: Used in traditional painting, represents elegance
- **Vine Yellow (藤黄)**: Traditional painting pigment, warmth and vitality
- **Ink Black (墨色)**: Calligraphy ink, represents knowledge and depth
- **Moon White (月白)**: Pale blue-white, represents purity

### Color Harmony

Classical color combinations follow specific harmony rules:

- **Complementary**: Red + Green (朱砂 + 竹青)
- **Analogous**: Blue + Cyan (石青 + 青色)
- **Triadic**: Red + Yellow + Blue (朱砂 + 藤黄 + 石青)

## Best Practices

### 1. Use Enum for Type Safety

```rust
// Good - Type-safe
let color = 粉红;  // collections::chinese::粉红

// no Avoid - String-based
let color = "#FFB3A7";
```

### 2. Leverage Theme Palettes

```rust
// Good - Use theme palette
let palette = themes::Hikari::palette();
let primary = palette.primary;

// no Avoid - Hardcoded colors
let primary = "#FFB3A7";
```

### 3. Use Utility Classes

```rust
// Good - Type-safe utilities
let classes = ClassesBuilder::new()
    .add(Display::Flex)
    .add(Gap::Gap4)
    .build();

// Acceptable - String-based (less type-safe)
let classes = "hk-flex hk-gap-4";
```

### 4. Semantic Color Naming

```rust
// Good - Semantic usage
let button_color = theme.colors.primary;
let error_color = theme.colors.danger;

// no Avoid - Direct color references
let button_color = 粉红;
let error_color = 苍翠;
```

## Related Systems

- [Theme System](./theme.md) - Theme context and CSS variables
- [Components](../components/) - Component library using palettes

## Resources

- [Traditional Chinese Colors](https://zh.wikipedia.org/wiki/%E4%B8%AD%E5%9B%BD%E4%BC%A0%E7%BB%9F%E9%A2%9C%E8%89%B2)
- [Five Color Theory](https://zh.wikipedia.org/wiki/%E4%BA%94%E8%A1%8C%E8%89%B2%E7%90%86%E8%AE%BA)
- [Color in Chinese Culture](https://zh.wikipedia.org/wiki/%E4%B8%AD%E5%9B%BD%E6%96%87%E5%8C%96%E4%B8%AD%E7%9A%84%E9%A2%9C%E8%89%B2)
