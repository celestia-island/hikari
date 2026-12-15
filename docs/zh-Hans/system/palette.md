# Palette 调色板系统

色彩目录与主题色板系统：提供 660+ 精选颜色定义、类型安全的工具类系统和主题色板管理。

## 目录

- [概述](#概述)
- [核心功能](#核心功能)
- [Colors 颜色定义](#colors-颜色定义)
- [ClassesBuilder 工具类系统](#classesbuilder-工具类系统)
- [Themes 主题色板](#themes-主题色板)
- [使用示例](#使用示例)
- [API 参考](#api-参考)

## 概述

`hikari-palette` 是 Hikari 设计系统的色彩基础，提供：

- **660+ 精选颜色**：历史与现代色彩合集，包含 hex、RGB、CMYK 值
- **类型安全的工具类**：编译时检查的 CSS 类名，避免拼写错误
- **预定义主题色板**：Hikari（浅色）和 Tairitsu（深色）主题
- **透明度支持**：颜色混合和透明度处理
- **丰富元数据**：历史集合中的颜色带有历史典故和名称由来

## 核心功能

### Colors 颜色定义

提供 660+ 精选颜色的完整定义，按色系组织：

- **红色系 (28色)**：朱砂、绯红、胭脂、丹等
- **黄色系 (28色)**：藤黄、鹅黄、栀子、杏黄等
- **绿色系 (30色)**：葱倩、竹青、碧色、翡翠等
- **青色系 (30色)**：石青、靛蓝、天青、湖蓝等
- **紫色系 (20色)**：紫罗兰、丁香、藕荷、紫藤等
- **黑色系 (25色)**：墨色、玄色、皂色、乌黑等
- **白色系 (20色)**：月白、缟色、霜色、雪白等
- **灰色系 (20色)**：银色、苍色、烟色、灰等

### ClassesBuilder 工具类系统

类型安全的 CSS 工具类构建器，提供：

- **层级化组织**：Display、Layout、Spacing、Sizing、Typography 等
- **IDE 自动补全**：完整的类型提示
- **编译时检查**：避免类名拼写错误
- **`hk-` 前缀**：自动添加前缀避免冲突

### Themes 主题色板

预定义的主题配置：

- **Hikari（光）**：浅色主题，主色粉红、次色苍翠、强调色姜黄
- **Tairitsu**：深色主题，主色鷃蓝、次色姜黄、强调色姜黄

## Colors 颜色定义

### 基础用法

```rust
use hikari_palette::{朱砂, 石青, 藤黄};

// 使用颜色常量
let red = 朱砂;
let blue = 石青;
let yellow = 藤黄;

// 获取颜色值
println!("朱砂: {}", red.hex());  // #519A73
println!("RGB: {:?}", red.rgb); // (233, 75, 53)
println!("名称: {}", red.name);  // 朱砂
```

### 颜色结构

每个颜色包含完整的元数据：

```rust
pub struct Color {
    /// 颜色名称（中文）
    pub name: &'static str,
    /// 英文别名
    pub english: &'static str,
    /// HEX 颜色值
    pub hex: &'static str,
    /// RGB 元组
    pub rgb: (u8, u8, u8),
    /// CMYK 元组
    pub cmyk: (u8, u8, u8, u8),
    /// 历史典故
    pub history: &'static str,
}
```

### 透明度处理

```rust
use hikari_palette::{opacity, rgba, 朱砂};

// 添加透明度
let semi_red = opacity(朱砂, 0.5);
// 输出: "rgba(233, 75, 53, 0.5)"

// 转换为 RGBA
let rgba_str = rgba(朱砂, 0.8);
// 输出: "rgba(233, 75, 53, 0.8)"
```

### 颜色分类

所有颜色按色系分类组织：

```rust
// 红色系
use hikari_palette::colors::red::*;

// 黄色系
use hikari_palette::colors::yellow::*;

// 绿色系
use hikari_palette::colors::green::*;

// 青色系
use hikari_palette::colors::cyan::*;

// 紫色系
use hikari_palette::colors::purple::*;

// 黑色系
use hikari_palette::colors::black::*;

// 白色系
use hikari_palette::colors::white::*;

// 灰色系
use hikari_palette::colors::gray::*;
```

## ClassesBuilder 工具类系统

### 基础用法

```rust
use hikari_palette::{ClassesBuilder, classes::*};

// 构建类名字符串
let classes = ClassesBuilder::new()
    .add(Display::Flex)
    .add(FlexDirection::Row)
    .add(Gap::Gap4)
    .add(Padding::P4)
    .build();

// 输出: "hk-flex hk-flex-row hk-gap-4 hk-p-4"
```

### Display 类

控制元素的显示属性：

```rust
use hikari_palette::classes::Display;

let classes = ClassesBuilder::new()
    .add(Display::Block)      // hk-block
    .add(Display::Inline)     // hk-inline
    .add(Display::Flex)       // hk-flex
    .add(Display::Grid)       // hk-grid
    .add(Display::Hidden)     // hk-hidden
    .build();
```

### Layout 类

布局相关工具类：

```rust
use hikari_palette::classes::*;

let classes = ClassesBuilder::new()
    // Flexbox
    .add(FlexDirection::Row)     // hk-flex-row
    .add(FlexDirection::Col)     // hk-flex-col
    .add(JustifyContent::Center) // hk-justify-center
    .add(AlignItems::Center)     // hk-items-center
    // Position
    .add(Position::Relative)     // hk-relative
    .add(Position::Absolute)     // hk-absolute
    .add(Position::Fixed)        // hk-fixed
    .build();
```

### Spacing 类

间距工具类：

```rust
use hikari_palette::classes::*;

let classes = ClassesBuilder::new()
    // Padding
    .add(Padding::P0)    // hk-p-0
    .add(Padding::P2)    // hk-p-2
    .add(Padding::P4)    // hk-p-4
    .add(PaddingX::Px4)  // hk-px-4
    .add(PaddingY::Py2)  // hk-py-2
    // Margin
    .add(Margin::M0)     // hk-m-0
    .add(Margin::M2)     // hk-m-2
    .add(Margin::M4)     // hk-m-4
    // Gap
    .add(Gap::Gap2)      // hk-gap-2
    .add(Gap::Gap4)      // hk-gap-4
    .build();
```

### Typography 类

文字排版工具类：

```rust
use hikari_palette::classes::*;

let classes = ClassesBuilder::new()
    // Font size
    .add(FontSize::Xs)    // hk-text-xs
    .add(FontSize::Sm)    // hk-text-sm
    .add(FontSize::Base)  // hk-text-base
    .add(FontSize::Lg)    // hk-text-lg
    .add(FontSize::Xl)    // hk-text-xl
    // Font weight
    .add(FontWeight::Medium)  // hk-font-medium
    .add(FontWeight::Bold)    // hk-font-bold
    // Text align
    .add(TextAlign::Center)   // hk-text-center
    .add(TextAlign::Left)     // hk-text-left
    .build();
```

### Colors 类

颜色工具类：

```rust
use hikari_palette::classes::*;

let classes = ClassesBuilder::new()
    // Text colors
    .add(TextColor::Primary)    // hk-text-primary
    .add(TextColor::Secondary)  // hk-text-secondary
    .add(TextColor::White)      // hk-text-white
    // Background colors
    .add(BgColor::Primary)      // hk-bg-primary
    .add(BgColor::White)        // hk-bg-white
    .add(BgColor::Black)        // hk-bg-black
    .build();
```

### Effects 类

特效工具类：

```rust
use hikari_palette::classes::*;

let classes = ClassesBuilder::new()
    // Shadow
    .add(Shadow::Sm)    // hk-shadow-sm
    .add(Shadow::Md)    // hk-shadow-md
    .add(Shadow::Lg)    // hk-shadow-lg
    // Border radius
    .add(Radius::Sm)    // hk-radius-sm
    .add(Radius::Md)    // hk-radius-md
    .add(Radius::Lg)    // hk-radius-lg
    .build();
```

### Transitions 类

过渡动画工具类：

```rust
use hikari_palette::classes::*;

let classes = ClassesBuilder::new()
    // Transition properties
    .add(Transition::All)        // hk-transition-all
    .add(Transition::Colors)     // hk-transition-colors
    // Duration
    .add(Duration::Duration150)  // hk-duration-150
    .add(Duration::Duration300)  // hk-duration-300
    // Easing
    .add(Easing::EaseInOut)      // hk-ease-in-out
    .build();
```

## Themes 主题色板

### 主题结构

每个主题包含完整的颜色定义：

```rust
pub struct Palette {
    /// 主题模式（亮色 / 暗色）
    pub mode: ThemeMode,
    /// 主色
    pub primary: Color,
    /// 次色
    pub secondary: Color,
    /// 强调色
    pub accent: Color,
    /// 成功色（canonical 感知族）
    pub success: Color,
    /// 警告色
    pub warning: Color,
    /// 危险色
    pub danger: Color,
    /// 信息色
    pub info: Color,
    /// 背景色
    pub background: Color,
    /// 表面色
    pub surface: Color,
    /// 边框色
    pub border: Color,
    /// 主文本色
    pub text_primary: Color,
    /// 次文本色
    pub text_secondary: Color,
}
```

### Hikari 主题

浅色主题，清新的配色：

```rust
use hikari_palette::themes::Hikari;

let theme = Hikari::palette();

// 主色：粉红 (#FFB3A7)
println!("主色: {}", theme.primary.hex());

// 次色：苍翠 (#519A73)
println!("次色: {}", theme.secondary.hex());

// 强调色：姜黄 (#FFC773)
println!("强调色: {}", theme.accent.hex());
```

### Tairitsu 主题

深色主题，适合夜间使用：

```rust
use hikari_palette::themes::Tairitsu;

let theme = Tairitsu::palette();

// 主色：鷃蓝 (#144A74)
println!("主色: {}", theme.primary.hex());

// 次色：苍翠 (#519A73)
println!("次色: {}", theme.secondary.hex());

// 强调色：姜黄 (#FFC773)
println!("强调色: {}", theme.accent.hex());
```

### 自定义主题

创建自定义主题配置：

```rust
use hikari_palette::{Color, Palette, ThemeMode};

let custom_theme = Palette {
    mode: ThemeMode::Light,
    primary: Color::from_rgb_hex(0xEE, 0xA2, 0xA4),   // 牡丹粉红
    secondary: Color::from_rgb_hex(0x51, 0x9A, 0x73), // 苍翠
    accent: Color::from_rgb_hex(0xF5, 0x9E, 0x0B),    // 姜黄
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

## 使用示例

### 在 Tairitsu 组件中使用

```rust
use hikari_palette::{ClassesBuilder, classes::*};

#[component]
fn MyComponent() -> Element {
    let container_classes = ClassesBuilder::new()
        .add(Display::Flex)
        .add(FlexDirection::Column)
        .add(Gap::Gap4)
        .add(Padding::P6)
        .build();

    rsx! {
        div { class: "{container_classes}",
            h1 { "欢迎使用 Hikari" }
            p { "传统与现代的完美融合" }
        }
    }
}
```

### 响应式类名

```rust
use hikari_palette::{ClassesBuilder, classes::*};

let responsive_classes = ClassesBuilder::new()
    .add(Display::Flex)
    .add(FlexDirection::Col)        // 移动端垂直
    // 桌面端改为水平
    .build();
```

### 条件类名

```rust
use hikari_palette::{ClassesBuilder, classes::*};

fn get_button_classes(is_disabled: bool, is_loading: bool) -> String {
    let mut builder = ClassesBuilder::new()
        .add(Display::Inline)
        .add(PaddingX::Px4)
        .add(PaddingY::Py2);

    if is_disabled {
        builder = builder.add(Opacity::Opacity50);
    }

    if is_loading {
        builder = builder.add(Cursor::Wait);
    }

    builder.build()
}
```

### 组合使用

```rust
use hikari_palette::{ClassesBuilder, classes::*};

// 组合多个工具类
let card_classes = ClassesBuilder::new()
    // 布局
    .add(Display::Flex)
    .add(FlexDirection::Column)
    // 间距
    .add(Padding::P6)
    .add(Gap::Gap4)
    // 颜色
    .add(BgColor::Surface)
    .add(TextColor::Primary)
    // 效果
    .add(Radius::Lg)
    .add(Shadow::Md)
    // 过渡
    .add(Transition::All)
    .add(Duration::Duration300)
    .build();

// 输出: "hk-flex hk-flex-col hk-p-6 hk-gap-4 hk-bg-surface hk-text-primary hk-radius-lg hk-shadow-md hk-transition-all hk-duration-300"
```

## API 参考

### 类型定义

#### `Color`

单个中国传统颜色的定义。

```rust
pub struct Color {
    pub name: &'static str,
    pub english: &'static str,
    pub hex: &'static str,
    pub rgb: (u8, u8, u8),
    pub cmyk: (u8, u8, u8, u8),
    pub history: &'static str,
}
```

#### `Palette`

主题色板配置。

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

#### `ClassesBuilder`

工具类构建器。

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
```

#### `UtilityClass`

工具类的基础 trait。

```rust
pub trait UtilityClass {
    fn as_suffix(&self) -> &'static str;
    fn as_class(&self) -> String;
    fn as_classes(&self) -> Vec<String>;
}
```

### 辅助函数

#### `opacity`

为颜色添加透明度。

```rust
pub fn opacity(color: Color, alpha: f64) -> String
```

#### `rgba`

转换颜色为 RGBA 字符串。

```rust
pub fn rgba(color: Color, alpha: f64) -> String
```

### 主题实现

#### `Hikari`

浅色主题。

```rust
pub struct Hikari;

impl Hikari {
    pub fn palette() -> Palette;
}
```

#### `Tairitsu`

深色主题。

```rust
pub struct Tairitsu;

impl Tairitsu {
    pub fn palette() -> Palette;
}
```

## 设计理念

### 历史背景

历史集合中的颜色使用传统名称，每个颜色都承载着历史文化：

- **朱砂**：古代书画颜料，象征吉祥
- **石青**：矿物颜料，沉稳大气
- **藤黄**：植物颜料，明快温暖
- **月白**：淡雅的白色，如月光般柔和

### 类型安全

通过 Rust 的类型系统保证：

- **编译时检查**：避免拼写错误
- **IDE 支持**：自动补全和重构
- **重构安全**：修改会自动传播

### 性能优先

- **零成本抽象**：编译时优化
- **零运行时开销**：所有计算在编译时完成
- **最小化代码体积**：只包含使用的颜色

## 下一步

- [Theme 主题系统](./theme.md) - 使用 Palette 配置主题
- [Components 组件](../components/) - 使用颜色的 UI 组件
