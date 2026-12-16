# نظام لوحة الألوان

كتالوج ألوان ونظام لوحات سمات مع أكثر من 660 لون منقّى.

## جدول المحتويات

- [نظرة عامة](#نظرة-عامة)
- [الألوان](#الألوان)
- [ClassesBuilder (مولد الفئات)](#classesbuilder)
- [السمات](#السمات)
- [الشفافية والمزج](#الشفافية-والمزج)
- [مرجع واجهة البرمجة](#مرجع-واجهة-البرمجة)

## نظرة عامة

يوفر `hikari-palette`:

- **أكثر من 660 لون** - تعريفات ألوان من مجموعات منقّاة
- **آمن للنوع** - فحص قيم الألوان وقت الترجمة
- **فئات الأدوات** - مولد فئات أدوات آمن للنوع بأسلوب Tailwind
- **لوحات السمات** - أنظمة ألوان السمات المُعدة مسبقًا
- **دعم الشفافية** - شفافية اللون والمزج

تتميز جميع تعريفات الألوان بـ:

- **ألوان مسماة** - أسماء تاريخية وحديثة مع بيانات وصفية
- **أمان النوع** - تعريفات ألوان `pub const` مولّدة يحلّها ماكرو `color!` وقت الترجمة
- **قيم Hex** - رموز ألوان Hex القياسية
- **الفئات** - منظمة حسب عائلات الألوان

## الألوان

### الاستخدام الأساسي

```rust
use hikari_palette::collections::chinese::{苍翠, 粉红, 姜黄};

// ألوان المجموعة قيم `pub const` مولّدة؛ فعّل المجموعة في [workspace.metadata.hikari.palette].collections
let green = 苍翠;
let pink = 粉红;
let yellow = 姜黄;

println!("الأخضر (苍翠): {}", green.hex());  // #519A73
println!("الوردي (粉红): {}", pink.hex()); // #FFB3A7
println!("الأصفر (姜黄): {}", yellow.hex()); // #FFC773
```

### فئات الألوان المتاحة

#### سلسلة الأحمر (红色系)

```rust
// الألوان الحمراء التقليدية
牡丹粉红                // 牡丹粉红 #EEA2A4 - وردي الفاوانيا
朱红                    // 朱红 #FF4C00 - أحمر برتقالي ساطع
绯红                    // 绯红 #C83C23 - قرمزي داكن
桃红                    // 桃红 #F47983 - وردي الخوخ
玫瑰红                  // 玫瑰红 #D2357D - أحمر وردي
```

#### سلسلة الأزرق (蓝色系)

```rust
// الألوان الزرقاء التقليدية
靛蓝                    // 靛蓝 #065279 - أزرق اللازورد
鷃蓝                    // 鷃蓝 #144A74 - أزرق نيلي
青色                    // 青色 #00E09E - سماوي
天蓝                    // 天蓝 #1677B3 - أزرق سماوي
群青                    // 群青 #4C8DAE - Ultramarine
```

#### سلسلة الأصفر (黄色系)

```rust
// الألوان الصفراء التقليدية
姜黄                    // 姜黄 #FFC773 - أصفر الكامبوج
鹅黄                    // 鹅黄 #FFF143 - أصفر فاتح
金色                    // 金色 #EACD76 - ذهبي
琥珀                    // 琥珀 #CA6924 - عنبري
```

#### سلسلة الأخضر (绿色系)

```rust
// الألوان الخضراء التقليدية
葱倩                    // 葱倩 #0EB840 - أخضر البصل
竹青                    // 竹青 #789262 - أخضر الخيزران
玉色                    // 玉色 #2EDFA3 - أخضر اليشم
翠绿                    // 翠绿 #20A162 - أخضر زمرد
```

#### سلسلة المحايد (中性色系)

```rust
// الألوان المحايدة التقليدية
墨色                    // 墨色 #50616D - أسود الحبر
月白                    // 月白 #D6ECF0 - أبيض قمري
缟                      // 缟 #F2ECDE - رمادي فاتح
灰色                    // 灰色 #808080 - رمادي رماد
```

### خصائص اللون

يوفر كل لون:

```rust
let color = 粉红;  // collections::chinese::粉红

// الحصول على قيمة hex
let hex = color.hex();  // "#FFB3A7"

// الحصول على قيم RGB
let rgb = color.rgb;  // (255, 179, 167)

// الحصول على اسم اللون
let name = color.name();  // Some("粉红")

// الحصول على الفئة المستنتجة
let category = color.category;  // ColorCategory::Red
```

## ClassesBuilder

مولد فئات الأدوات الآمن للنوع لفئات تشبه Tailwind CSS.

### الاستخدام الأساسي

```rust
use hikari_palette::{ClassesBuilder, classes::*};

let classes = ClassesBuilder::new()
    .add(Display::Flex)
    .add(FlexDirection::Row)
    .add(Gap::Gap4)
    .build();

// الناتج: "hk-flex hk-flex-row hk-gap-4"
```

### فئات الأدوات المتاحة

#### فئات العرض

```rust
use hikari_palette::classes::Display;

Display::Block      // "hk-block"
Display::Flex       // "hk-flex"
Display::Grid       // "hk-grid"
Display::Hidden     // "hk-hidden"
```

#### فئات Flexbox

```rust
use hikari_palette::classes::{FlexDirection, AlignItems, JustifyContent};

FlexDirection::Row        // "hk-flex-row"
FlexDirection::Column     // "hk-flex-col"
AlignItems::Center        // "hk-items-center"
AlignItems::Stretch       // "hk-items-stretch"
JustifyContent::Center    // "hk-justify-center"
JustifyContent::Between   // "hk-justify-between"
```

#### فئات التباعد

```rust
use hikari_palette::classes::{Padding, PaddingX, Margin, MarginY, Gap};

Padding::P4        // "hk-p-4"
PaddingX::Px4      // "hk-px-4"
Margin::M4         // "hk-m-4"
MarginY::MyAuto    // "hk-my-auto"
Gap::Gap4          // "hk-gap-4"
```

#### فئات الألوان

```rust
use hikari_palette::classes::{TextColor, BgColor};

TextColor::Primary    // "hk-text-primary"
TextColor::Secondary  // "hk-text-secondary"
BgColor::Primary      // "hk-bg-primary"
BgColor::Surface      // "hk-bg-surface"
```

#### فئات الخط

```rust
use hikari_palette::classes::{FontSize, FontWeight};

FontSize::Base       // "hk-text-base"
FontSize::Xl         // "hk-text-xl"
FontSize::X2xl       // "hk-text-2xl"
FontWeight::Normal   // "hk-font-normal"
FontWeight::Bold     // "hk-font-bold"
```

#### فئات الحدود

```rust
use hikari_palette::classes::{BorderColor, BorderRadius};

BorderColor::Transparent // "hk-border-transparent"
BorderRadius::Rounded    // "hk-rounded"
BorderRadius::Full       // "hk-rounded-full"
```

### دمج الفئات

```rust
use hikari_palette::{ClassesBuilder, classes::*};

// تنسيق مكون معقد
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

// الناتج: "hk-flex hk-items-center hk-justify-center hk-px-4 hk-py-2 hk-rounded hk-bg-primary hk-text-white"
```

### فوائد أمان النوع

```rust
// yes آمن للنوع - فحص وقت الترجمة
let classes = ClassesBuilder::new()
    .add(Display::Flex)
    .add(FlexDirection::Row)
    .build();

// no لن يترجم - حماية من الأخطاء المطبعية
let classes = ClassesBuilder::new()
    .add(Display::Flx)  // خطأ في الترجمة!
    .build();
```

## السمات

لوحات السمات المُعدة مسبقًا.

### سمة Hikari (فاتح)

```rust
use hikari_palette::themes;

let hikari = themes::Hikari::palette();

println!("الأساسي: {}", hikari.primary.hex());   // #EEA2A4
println!("الثانوي: {}", hikari.secondary.hex()); // #519A73
println!("المميز: {}", hikari.accent.hex());     // #FFC773
println!("الخلفية: {}", hikari.background.hex()); // #D6ECF0
println!("السطح: {}", hikari.surface.hex());   // #E0F0E9
```

**مخطط الألوان**:
- الأساسي: وردي الفاوانيا (牡丹粉红) - وردي ناعم
- الثانوي: الأخضر اليانع (苍翠) - أخضر هادئ
- المميز: أصفر الكروم (姜黄) - أصفر دافئ
- الخلفية: أبيض قمري (月白) - أبيض مزرق فاتح
- السطح: سو (素) - أبيض مخضر فاتح

### سمة Tairitsu (داكن)

```rust
use hikari_palette::themes;

let tairitsu = themes::Tairitsu::palette();

println!("الأساسي: {}", tairitsu.primary.hex());   // #144A74
println!("الثانوي: {}", tairitsu.secondary.hex()); // #FFC773
println!("المميز: {}", tairitsu.accent.hex());     // #FFC773
println!("الخلفية: {}", tairitsu.background.hex()); // #50616D
println!("السطح: {}", tairitsu.surface.hex());   // #4A4266
```

**مخطط الألوان**:
- الأساسي: أزرق البط (鷃蓝) - أزرق بط عميق
- الثانوي: أصفر الكروم (姜黄) - أصفر دافئ
- المميز: أصفر الكروم (姜黄) - أصفر دافئ
- الخلفية: الحبر (墨色) - رمادي أزرق أردوازي
- السطح: النيلي الداكن (黛) - رمادي بنفسجي داكن

### سمة مخصصة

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

### هيكل السمة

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

## الشفافية والمزج

أدوات شفافية اللون والمزج.

### دالة الشفافية

```rust
use hikari_palette::collections::chinese::粉红;

let color = 粉红;  // collections::chinese::粉红
let semi_pink = color.rgba(0.5);

// الناتج: "rgba(255, 179, 167, 0.5)"
```

### دالة المزج

```rust
use hikari_palette::{blend_colors, collections::chinese::{粉红, 苍翠}};

let color1 = 粉红;
let color2 = 苍翠;
let blended = blend_colors(color1, color2, 0.5);  // -> Color

// يمزج 50% من كل لون
```

### تفتيح اللون

```rust
use hikari_palette::collections::chinese::墨色;

let color = 墨色;
let lighter = color.adjust_lightness(1.2);  // HSL lightness x 1.2

// يفتح بنسبة 20%
```

### تغميق اللون

```rust
use hikari_palette::collections::chinese::月白;

let color = 月白;
let darker = color.adjust_lightness(0.7);  // HSL lightness x 0.7

// يغمق بنسبة 30%
```

## أمثلة التكامل

### مع ThemeProvider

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
                "نص مُنسق"
            }
        }
    }
}
```

### مع المكونات

```rust
use hikari_components::Button;
use hikari_palette::collections::chinese::粉红;

rsx! {
    Button {
        variant: "primary",
        style: format!("background: {}", 粉红.hex()),
        "زر مخصص"
    }
}
```

### مع فئات الأدوات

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
        "محتوى البطاقة"
    }
}
```

## مرجع واجهة البرمجة

### Color

```rust
pub struct Color {
    pub name: Option<&'static str>, // تضبطها المجموعات؛ None للألوان المؤقتة
    pub rgb: (u8, u8, u8),
    pub category: ColorCategory,    // تُستنتج من قيمة RGB
}

// المجموعات قيم `pub const` مولّدة، مثل `collections::chinese::粉红`
// (661 لونًا)؛ `color!("粉红")` يحلّ الاسم وقت الترجمة.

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

### أدوات الألوان

```rust
pub fn blend_colors(color1: Color, color2: Color, ratio: f64) -> Color;
pub fn average_colors(colors: &[(Color, f64)]) -> Color;
// Opacity and lightness are methods on Color:
//   Color::rgba(alpha) -> String
//   Color::adjust_lightness(factor) -> Color
```

## فلسفة التصميم

### الخلفية التاريخية

يحمل كل لون من المجموعة التاريخية معنى ثقافيًا وتاريخيًا:

- **الزنجفر (朱砂)**: يُستخدم في الأختام الإمبراطورية، يمثل القوة والسلطة
- **اللازورد (石青)**: يُستخدم في الرسم التقليدي، يمثل الأناقة
- **أصفر الكروم (藤黄)**: صبغة الرسم التقليدي، الدفء والحيوية
- **أسود الحبر (墨色)**: حبر الخط العربي، يمثل المعرفة والعمق
- **أبيض قمري (月白)**: أزرق أبيض باهت، يمثل النقاء

## أفضل الممارسات

### 1. استخدم التعداد لأمان النوع

```rust
// yes جيد - آمن للنوع
let color = 粉红;  // collections::chinese::粉红

// no تجنب - قائم على السلسلة
let color = "#FFB3A7";
```

### 2. استفد من لوحات السمات

```rust
// yes جيد - استخدم لوحة السمة
let palette = themes::Hikari::palette();
let primary = palette.primary;

// no تجنب - ألوان مشفرة
let primary = "#FFB3A7";
```

### 3. استخدم فئات الأدوات

```rust
// yes جيد - أدوات آمنة للنوع
let classes = ClassesBuilder::new()
    .add(Display::Flex)
    .add(Gap::Gap4)
    .build();

// yes مقبول - قائم على السلسلة (أقل أمانًا للنوع)
let classes = "hk-flex hk-gap-4";
```

### 4. التسمية الدلالية للألوان

```rust
// yes جيد - استخدام دلالي
let button_color = theme.colors.primary;
let error_color = theme.colors.danger;

// no تجنب - مراجع ألوان مباشرة
let button_color = 粉红;
let error_color = 苍翠;
```

## الأنظمة ذات الصلة

- [نظام السمات](./theme.md) - سياق السمة ومتغيرات CSS
- [المكونات](../components/) - مكتبة المكونات التي تستخدم اللوحات

## الموارد

- [الألوان الصينية التقليدية](https://zh.wikipedia.org/wiki/%E4%B8%AD%E5%9B%BD%E4%BC%A0%E7%BB%9F%E9%A2%9C%E8%89%B2)
- [نظرية الألوان الخمسة](https://zh.wikipedia.org/wiki/%E4%BA%94%E8%A1%8C%E8%89%B2%E7%90%86%E8%AE%BA)
- [الألوان في الثقافة الصينية](https://zh.wikipedia.org/wiki/%E4%B8%AD%E5%9B%BD%E6%96%87%E5%8C%96%E4%B8%AD%E7%9A%84%E9%A2%9C%E8%89%B2)
