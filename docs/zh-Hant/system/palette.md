# Palette 調色板系統

色彩目錄與主題色板系統，包含 660+ 精選顏色。

## 目錄

- [概述](#概述)
- [Colors 顏色](#colors-顏色)
- [ClassesBuilder 工具類生成器](#classesbuilder-工具類生成器)
- [Themes 主題](#themes-主題)
- [Opacity & Blending 透明度和混合](#opacity--blending-透明度和混合)
- [API 參考](#api-參考)

## 概述

`hikari-palette` 提供：

- **660+ 顏色** - 精選集合的色彩定義
- **型別安全** - 編譯時期顏色值檢查
- **工具類** - 型別安全的 Tailwind 風格工具類建構器
- **主題調色板** - 預配置的主題色彩方案
- **透明度支援** - 顏色透明度和混合

所有顏色定義都具備：

- **命名顏色** - 歷史與現代名稱並附元資料
- **型別安全** - 生成的 `pub const` 顏色定義，由編譯期 `color!` 巨集解析
- **十六進位值** - 標準的十六進位顏色代碼
- **分類** - 按顏色家族組織

## Colors 顏色

### 基礎用法

```rust
use hikari_palette::collections::chinese::{苍翠, 粉红, 姜黄};

// 集合顏色是生成的 `pub const` 值；需在 [workspace.metadata.hikari.palette].collections 啟用該集合
let green = 苍翠;
let pink = 粉红;
let yellow = 姜黄;

println!("綠 (苍翠): {}", green.hex());  // #519A73
println!("粉紅 (粉红): {}", pink.hex()); // #FFB3A7
println!("黃 (姜黄): {}", yellow.hex()); // #FFC773
```

### 可用顏色分類

#### 紅色系（紅色系）

```rust
// 傳統紅色
牡丹粉红                // 牡丹粉红 #EEA2A4 - 牡丹粉紅
朱红                    // 朱红 #FF4C00 - 鮮紅橙
绯红                    // 绯红 #C83C23 - 深緋紅
桃红                    // 桃红 #F47983 - 桃花粉紅
玫瑰红                  // 玫瑰红 #D2357D - 玫瑰紅
```

#### 藍色系（藍色系）

```rust
// 傳統藍色
靛蓝                    // 靛蓝 #065279 - 靛藍
鷃蓝                    // 鷃蓝 #144A74 - 鷃藍
青色                    // 青色 #00E09E - 青色
天蓝                    // 天蓝 #1677B3 - 天藍
群青                    // 群青 #4C8DAE - 群青
```

#### 黃色系（黃色系）

```rust
// 傳統黃色
姜黄                    // 姜黄 #FFC773 - 薑黃
鹅黄                    // 鹅黄 #FFF143 - 薑黃
金色                    // 金色 #EACD76 - 金色
琥珀                    // 琥珀 #CA6924 - 琥珀
```

#### 綠色系（綠色系）

```rust
// 傳統綠色
葱倩                    // 葱倩 #0EB840 - 葱倩綠
竹青                    // 竹青 #789262 - 竹青
玉色                    // 玉色 #2EDFA3 - 玉色
翠绿                    // 翠绿 #20A162 - 翡翠綠
```

#### 中性色系（中性色系）

```rust
// 傳統中性色
墨色                    // 墨色 #50616D - 墨黑
月白                    // 月白 #D6ECF0 - 月白
缟                      // 缟 #F2ECDE - 縞色
灰色                    // 灰色 #808080 - 灰色
```

### 顏色屬性

每個顏色都提供：

```rust
let color = 粉红;  // collections::chinese::粉红

// 獲取十六進位值
let hex = color.hex();  // "#FFB3A7"

// 獲取 RGB 值
let rgb = color.rgb;  // (255, 179, 167)

// 獲取顏色名稱
let name = color.name();  // Some("粉红")

// 取得推斷的色系
let category = color.category;  // ColorCategory::Red
```

## ClassesBuilder 工具類生成器

型別安全的工具類生成器，用於生成 Tailwind CSS 風格的類別。

### 基礎用法

```rust
use hikari_palette::{ClassesBuilder, classes::*};

let classes = ClassesBuilder::new()
    .add(Display::Flex)
    .add(FlexDirection::Row)
    .add(Gap::Gap4)
    .build();

// 輸出: "hk-flex hk-flex-row hk-gap-4"
```

### 可用工具類

#### Display 顯示類

```rust
use hikari_palette::classes::Display;

Display::Block      // "hk-block"
Display::Flex       // "hk-flex"
Display::Grid       // "hk-grid"
Display::Hidden     // "hk-hidden"
```

#### Flexbox 彈性盒類

```rust
use hikari_palette::classes::{FlexDirection, AlignItems, JustifyContent};

FlexDirection::Row        // "hk-flex-row"
FlexDirection::Column     // "hk-flex-col"
AlignItems::Center        // "hk-items-center"
AlignItems::Stretch       // "hk-items-stretch"
JustifyContent::Center    // "hk-justify-center"
JustifyContent::Between   // "hk-justify-between"
```

#### Spacing 間距類

```rust
use hikari_palette::classes::{Padding, PaddingX, Margin, MarginY, Gap};

Padding::P4        // "hk-p-4"
PaddingX::Px4      // "hk-px-4"
Margin::M4         // "hk-m-4"
MarginY::MyAuto    // "hk-my-auto"
Gap::Gap4          // "hk-gap-4"
```

#### Color 顏色類

```rust
use hikari_palette::classes::{TextColor, BgColor};

TextColor::Primary    // "hk-text-primary"
TextColor::Secondary  // "hk-text-secondary"
BgColor::Primary      // "hk-bg-primary"
BgColor::Surface      // "hk-bg-surface"
```

#### Typography 排版類

```rust
use hikari_palette::classes::{FontSize, FontWeight};

FontSize::Base       // "hk-text-base"
FontSize::Xl         // "hk-text-xl"
FontSize::X2xl       // "hk-text-2xl"
FontWeight::Normal   // "hk-font-normal"
FontWeight::Bold     // "hk-font-bold"
```

#### Border 邊框類

```rust
use hikari_palette::classes::{BorderColor, BorderRadius};

BorderColor::Transparent // "hk-border-transparent"
BorderRadius::Rounded    // "hk-rounded"
BorderRadius::Full       // "hk-rounded-full"
```

### 組合使用類

```rust
use hikari_palette::{ClassesBuilder, classes::*};

// 複雜元件樣式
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

// 輸出: "hk-flex hk-items-center hk-justify-center hk-px-4 hk-py-2 hk-rounded hk-bg-primary hk-text-white"
```

### 型別安全優勢

```rust
// yes 型別安全 - 編譯時檢查
let classes = ClassesBuilder::new()
    .add(Display::Flex)
    .add(FlexDirection::Row)
    .build();

// no 無法編譯 - 拼寫保護
let classes = ClassesBuilder::new()
    .add(Display::Flx)  // 編譯錯誤!
    .build();
```

## Themes 主題

預配置的主題調色板。

### Hikari 主題（淺色）

```rust
use hikari_palette::themes;

let hikari = themes::Hikari::palette();

println!("Primary: {}", hikari.primary.hex());   // #EEA2A4
println!("Secondary: {}", hikari.secondary.hex()); // #519A73
println!("Accent: {}", hikari.accent.hex());     // #FFC773
println!("Background: {}", hikari.background.hex()); // #D6ECF0
println!("Surface: {}", hikari.surface.hex());   // #E0F0E9
```

**色彩方案**:
- Primary: 牡丹粉紅 (Peony Pink) - 柔和的粉紅
- Secondary: 苍翠 (Verdant Green) - 柔和的綠
- Accent: 薑黃 (Gamboge Yellow) - 溫暖的黃
- Background: 月白 (Moon White) - 淡藍白
- Surface: 素 (Plain) - 淡綠白

### Tairitsu 主題（深色）

```rust
use hikari_palette::themes;

let tairitsu = themes::Tairitsu::palette();

println!("Primary: {}", tairitsu.primary.hex());   // #144A74
println!("Secondary: {}", tairitsu.secondary.hex()); // #FFC773
println!("Accent: {}", tairitsu.accent.hex());     // #FFC773
println!("Background: {}", tairitsu.background.hex()); // #50616D
println!("Surface: {}", tairitsu.surface.hex());   // #4A4266
```

**色彩方案**:
- Primary: 鷃藍 (Duck Blue) - 深鴨藍
- Secondary: 薑黃 (Gamboge Yellow) - 溫暖的黃
- Accent: 薑黃 (Gamboge Yellow) - 溫暖的黃
- Background: 墨色 (Ink) - 板岩灰藍
- Surface: 黛 (Dark Indigo) - 深紫灰

### 自訂主題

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

### 主題結構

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

## Opacity & Blending 透明度和混合

顏色透明度和混合工具。

### Opacity 函數

```rust
use hikari_palette::collections::chinese::粉红;

let color = 粉红;  // collections::chinese::粉红
let semi_pink = color.rgba(0.5);

// 輸出: "rgba(255, 179, 167, 0.5)"
```

### Blend 混合函數

```rust
use hikari_palette::{blend_colors, collections::chinese::{粉红, 苍翠}};

let color1 = 粉红;
let color2 = 苍翠;
let blended = blend_colors(color1, color2, 0.5);  // -> Color

// 混合 50% 的每個顏色
```

### Lighten 提亮

```rust
use hikari_palette::collections::chinese::墨色;

let color = 墨色;
let lighter = color.adjust_lightness(1.2);  // HSL lightness x 1.2

// 提亮 20%
```

### Darken 變暗

```rust
use hikari_palette::collections::chinese::月白;

let color = 月白;
let darker = color.adjust_lightness(0.7);  // HSL lightness x 0.7

// 變暗 30%
```

## 整合示例

### 與 ThemeProvider 整合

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
                "主題文字"
            }
        }
    }
}
```

### 與 Components 整合

```rust
use hikari_components::Button;
use hikari_palette::collections::chinese::粉红;

rsx! {
    Button {
        variant: "primary",
        style: format!("background: {}", 粉红.hex()),
        "自訂按鈕"
    }
}
```

### 與 Utility Classes 整合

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
        "卡片內容"
    }
}
```

## API 參考

### Color

```rust
pub struct Color {
    pub name: Option<&'static str>, // 由集合設定；臨時建立的顏色為 None
    pub rgb: (u8, u8, u8),
    pub category: ColorCategory,    // 由 RGB 值推斷
}

// 集合是生成的 `pub const` 值，例如 `collections::chinese::粉红`（661 色）；
// `color!("粉红")` 在編譯期解析名稱。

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

## 設計理念

### 歷史背景

歷史集合中的每個顏色都承載著文化與歷史含義：

- **朱砂**: 用於皇室印信，代表權力和威嚴
- **石青**: 用於傳統繪畫，代表優雅
- **藤黃**: 傳統繪畫顏料，溫暖與活力
- **墨色**: 書法墨水，代表知識與深度
- **月白**: 淡藍白色，代表純潔

### 色彩和諧

古典色彩組合遵循特定的和諧原則：

- **互補色**: 紅 + 綠 (朱砂 + 竹青)
- **類似色**: 藍 + 青 (石青 + 青色)
- **三角色**: 紅 + 黃 + 藍 (朱砂 + 藤黃 + 石青)

## 最佳實踐

### 1. 使用 Enum 實現型別安全

```rust
// yes 好 - 型別安全
let color = 粉红;  // collections::chinese::粉红

// no 避免 - 基於字串
let color = "#FFB3A7";
```

### 2. 利用主題調色板

```rust
// yes 好 - 使用主題調色板
let palette = themes::Hikari::palette();
let primary = palette.primary;

// no 避免 - 硬編碼顏色
let primary = "#FFB3A7";
```

### 3. 使用工具類

```rust
// yes 好 - 型別安全的工具類
let classes = ClassesBuilder::new()
    .add(Display::Flex)
    .add(Gap::Gap4)
    .build();

// yes 可接受 - 基於字串（型別安全性較低）
let classes = "hk-flex hk-gap-4";
```

### 4. 語義化顏色命名

```rust
// yes 好 - 語義化使用
let button_color = theme.colors.primary;
let error_color = theme.colors.danger;

// no 避免 - 直接引用顏色
let button_color = 粉红;
let error_color = 苍翠;
```

## 相關系統

- [Theme System](./theme.md) - 主題上下文和 CSS 變數
- [Components](../components/) - 使用調色板的元件庫

## 參考資源

- [中國傳統色](https://zh.wikipedia.org/wiki/%E4%B8%AD%E5%9B%BD%E4%BC%A0%E7%BB%9F%E9%A2%9C%E8%89%B2)
- [五行色理論](https://zh.wikipedia.org/wiki/%E4%BA%94%E8%A1%8C%E8%89%B2%E7%90%86%E8%AE%BA)
- [中國文化中的顏色](https://zh.wikipedia.org/wiki/%E4%B8%AD%E5%9C%8B%E6%96%87%E5%8C%96%E4%B8%AD%E7%9A%84%E9%A1%8F%E8%89%B2)
