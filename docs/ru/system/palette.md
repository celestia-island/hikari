# Система палитры

Каталог цветов и система тематических палитр с более чем 660 отобранными цветами.

## Содержание

- [Обзор](#обзор)
- [Цвета](#цвета)
- [ClassesBuilder (генератор служебных классов)](#classesbuilder)
- [Темы](#темы)
- [Прозрачность и смешивание](#прозрачность-и-смешивание)
- [Справочник API](#справочник-api)

## Обзор

`hikari-palette` предоставляет:

- **660+ Цветов** - Определения цветов из отобранных коллекций
- **Типобезопасность** - Проверка значений цветов во время компиляции
- **Служебные классы** - Типобезопасный генератор классов в стиле Tailwind
- **Тематические палитры** - Преднастроенные цветовые схемы темы
- **Поддержка прозрачности** - Прозрачность и смешивание цветов

Все определения цветов включают:

- **Именованные цвета** - Исторические и современные названия с метаданными
- **Типобезопасность** - Сгенерированные `pub const` определения цветов, разрешаемые на этапе компиляции макросом `color!`
- **Hex-значения** - Стандартные шестнадцатеричные коды цветов
- **Категории** - Организация по семействам цветов

## Цвета

### Базовое использование

```rust
use hikari_palette::collections::chinese::{苍翠, 粉红, 姜黄};

// Цвета коллекций — сгенерированные значения `pub const`; включите коллекцию
// в [workspace.metadata.hikari.palette].collections.
let green = 苍翠;
let pink = 粉红;
let yellow = 姜黄;

println!("Зелёный (苍翠): {}", green.hex());  // #519A73
println!("Розовый (粉红): {}", pink.hex()); // #FFB3A7
println!("Жёлтый (姜黄): {}", yellow.hex()); // #FFC773
```

### Доступные категории цветов

#### Серия красных (红色系)

```rust
// Традиционные красные цвета
牡丹粉红                // 牡丹粉红 #EEA2A4 - Пионово-розовый
朱红                    // 朱红 #FF4C00 - Яркий красно-оранжевый
绯红                    // 绯红 #C83C23 - Глубокий малиновый
桃红                    // 桃红 #F47983 - Персиковый розовый
玫瑰红                  // 玫瑰红 #D2357D - Розово-красный
```

#### Серия синих (蓝色系)

```rust
// Традиционные синие цвета
靛蓝                    // 靛蓝 #065279 - Азуритовый синий
鷃蓝                    // 鷃蓝 #144A74 - Индиго
青色                    // 青色 #00E09E - Циан
天蓝                    // 天蓝 #1677B3 - Небесно-голубой
群青                    // 群青 #4C8DAE - Ультрамарин
```

#### Серия жёлтых (黄色系)

```rust
// Традиционные жёлтые цвета
姜黄                    // 姜黄 #FFC773 - Гамбожий жёлтый
鹅黄                    // 鹅黄 #FFF143 - Светло-жёлтый
金色                    // 金色 #EACD76 - Золотой
琥珀                    // 琥珀 #CA6924 - Янтарный
```

#### Серия зелёных (绿色系)

```rust
// Традиционные зелёные цвета
葱倩                    // 葱倩 #0EB840 - Луковый зелёный
竹青                    // 竹青 #789262 - Бамбуковый зелёный
玉色                    // 玉色 #2EDFA3 - Нефритовый
翠绿                    // 翠绿 #20A162 - Изумрудный
```

#### Серия нейтральных (中性色系)

```rust
// Традиционные нейтральные цвета
墨色                    // 墨色 #50616D - Чернила
月白                    // 月白 #D6ECF0 - Лунно-белый
缟                      // 缟 #F2ECDE - Светло-серый
灰色                    // 灰色 #808080 - Пепельно-серый
```

### Свойства цвета

Каждый цвет предоставляет:

```rust
let color = 粉红;  // collections::chinese::粉红

// Получить hex-значение
let hex = color.hex();  // "#FFB3A7"

// Получить RGB-значения
let rgb = color.rgb;  // (255, 179, 167)

// Получить название цвета
let name = color.name();  // Some("粉红")

// Получить выведенную категорию
let category = color.category;  // ColorCategory::Red
```

## ClassesBuilder

Типобезопасный генератор служебных классов в стиле Tailwind CSS.

### Базовое использование

```rust
use hikari_palette::{ClassesBuilder, classes::*};

let classes = ClassesBuilder::new()
    .add(Display::Flex)
    .add(FlexDirection::Row)
    .add(Gap::Gap4)
    .build();

// Результат: "hk-flex hk-flex-row hk-gap-4"
```

### Доступные служебные классы

#### Классы отображения

```rust
use hikari_palette::classes::Display;

Display::Block      // "hk-block"
Display::Flex       // "hk-flex"
Display::Grid       // "hk-grid"
Display::Hidden     // "hk-hidden"
```

#### Классы Flexbox

```rust
use hikari_palette::classes::{FlexDirection, AlignItems, JustifyContent};

FlexDirection::Row        // "hk-flex-row"
FlexDirection::Column     // "hk-flex-col"
AlignItems::Center        // "hk-items-center"
AlignItems::Stretch       // "hk-items-stretch"
JustifyContent::Center    // "hk-justify-center"
JustifyContent::Between   // "hk-justify-between"
```

#### Классы отступов

```rust
use hikari_palette::classes::{Padding, PaddingX, Margin, MarginY, Gap};

Padding::P4        // "hk-p-4"
PaddingX::Px4      // "hk-px-4"
Margin::M4         // "hk-m-4"
MarginY::MyAuto    // "hk-my-auto"
Gap::Gap4          // "hk-gap-4"
```

#### Классы цветов

```rust
use hikari_palette::classes::{TextColor, BgColor};

TextColor::Primary    // "hk-text-primary"
TextColor::Secondary  // "hk-text-secondary"
BgColor::Primary      // "hk-bg-primary"
BgColor::Surface      // "hk-bg-surface"
```

#### Классы типографики

```rust
use hikari_palette::classes::{FontSize, FontWeight};

FontSize::Base       // "hk-text-base"
FontSize::Xl         // "hk-text-xl"
FontSize::X2xl       // "hk-text-2xl"
FontWeight::Normal   // "hk-font-normal"
FontWeight::Bold     // "hk-font-bold"
```

#### Классы границ

```rust
use hikari_palette::classes::{BorderColor, BorderRadius};

BorderColor::Transparent // "hk-border-transparent"
BorderRadius::Rounded    // "hk-rounded"
BorderRadius::Full       // "hk-rounded-full"
```

### Комбинирование классов

```rust
use hikari_palette::{ClassesBuilder, classes::*};

// Сложное стилизование компонента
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

// Результат: "hk-flex hk-items-center hk-justify-center hk-px-4 hk-py-2 hk-rounded hk-bg-primary hk-text-white"
```

### Преимущества типобезопасности

```rust
// yes Типобезопасно - проверка во время компиляции
let classes = ClassesBuilder::new()
    .add(Display::Flex)
    .add(FlexDirection::Row)
    .build();

// no Не скомпилируется - защита от опечаток
let classes = ClassesBuilder::new()
    .add(Display::Flx)  // Ошибка компиляции!
    .build();
```

## Темы

Преднастроенные тематические палитры.

### Тема Hikari (Светлая)

```rust
use hikari_palette::themes;

let hikari = themes::Hikari::palette();

println!("Основной: {}", hikari.primary.hex());   // #EEA2A4
println!("Вторичный: {}", hikari.secondary.hex()); // #519A73
println!("Акцентный: {}", hikari.accent.hex());     // #FFC773
println!("Фон: {}", hikari.background.hex()); // #D6ECF0
println!("Поверхность: {}", hikari.surface.hex());   // #E0F0E9
```

**Цветовая схема**:
- Основной: Пионово-розовый (牡丹粉红) - Мягкий розовый
- Вторичный: Изумрудная зелень (苍翠) - Приглушённый зелёный
- Акцентный: Гамбожий жёлтый (姜黄) - Тёплый жёлтый
- Фон: Лунно-белый (月白) - Бледный голубовато-белый
- Поверхность: Су (素) - Бледный зеленовато-белый

### Тема Tairitsu (Тёмная)

```rust
use hikari_palette::themes;

let tairitsu = themes::Tairitsu::palette();

println!("Основной: {}", tairitsu.primary.hex());   // #144A74
println!("Вторичный: {}", tairitsu.secondary.hex()); // #FFC773
println!("Акцентный: {}", tairitsu.accent.hex());     // #FFC773
println!("Фон: {}", tairitsu.background.hex()); // #50616D
println!("Поверхность: {}", tairitsu.surface.hex());   // #4A4266
```

**Цветовая схема**:
- Основной: Утиный синий (鷃蓝) - Глубокий утиный синий
- Вторичный: Гамбожий жёлтый (姜黄) - Тёплый жёлтый
- Акцентный: Гамбожий жёлтый (姜黄) - Тёплый жёлтый
- Фон: Тушь (墨色) - Серо-голубой сланец
- Поверхность: Тёмный индиго (黛) - Тёмный серо-фиолетовый

### Пользовательская тема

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

### Структура темы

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

## Прозрачность и смешивание

Утилиты прозрачности и смешивания цветов.

### Функция прозрачности

```rust
use hikari_palette::collections::chinese::粉红;

let color = 粉红;  // collections::chinese::粉红
let semi_pink = color.rgba(0.5);

// Результат: "rgba(255, 179, 167, 0.5)"
```

### Функция смешивания

```rust
use hikari_palette::{blend_colors, collections::chinese::{粉红, 苍翠}};

let color1 = 粉红;
let color2 = 苍翠;
let blended = blend_colors(color1, color2, 0.5);  // -> Color

// Смешивает 50% каждого цвета
```

### Осветление цвета

```rust
use hikari_palette::collections::chinese::墨色;

let color = 墨色;
let lighter = color.adjust_lightness(1.2);  // HSL lightness x 1.2

// Осветляет на 20%
```

### Затемнение цвета

```rust
use hikari_palette::collections::chinese::月白;

let color = 月白;
let darker = color.adjust_lightness(0.7);  // HSL lightness x 0.7

// Затемняет на 30%
```

## Примеры интеграции

### С ThemeProvider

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
                "Тематический текст"
            }
        }
    }
}
```

### С компонентами

```rust
use hikari_components::Button;
use hikari_palette::collections::chinese::粉红;

rsx! {
    Button {
        variant: "primary",
        style: format!("background: {}", 粉红.hex()),
        "Пользовательская кнопка"
    }
}
```

### Со служебными классами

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
        "Содержимое карточки"
    }
}
```

## Справочник API

### Color

```rust
pub struct Color {
    pub name: Option<&'static str>, // задаётся коллекциями; None для цветов на лету
    pub rgb: (u8, u8, u8),
    pub category: ColorCategory,    // выводится из RGB-значения
}

// Коллекции — сгенерированные `pub const` значения, напр. `collections::chinese::粉红`
// (661 цвет); `color!("粉红")` разрешает имя на этапе компиляции.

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

### Утилиты цвета

```rust
pub fn blend_colors(color1: Color, color2: Color, ratio: f64) -> Color;
pub fn average_colors(colors: &[(Color, f64)]) -> Color;
// Opacity and lightness are methods on Color:
//   Color::rgba(alpha) -> String
//   Color::adjust_lightness(factor) -> Color
```

## Философия дизайна

### Исторический контекст

Каждый цвет из исторической коллекции несёт культурное и историческое значение:

- **Киноварь (朱砂)**: Использовалась в императорских печатях, символизирует власть и авторитет
- **Азурит (石青)**: Использовался в традиционной живописи, символизирует элегантность
- **Гамбожий жёлтый (藤黄)**: Традиционный пигмент для живописи, теплота и жизненная сила
- **Чернильный чёрный (墨色)**: Чернила для каллиграфии, символизирует знание и глубину
- **Лунно-белый (月白)**: Бледный голубовато-белый, символизирует чистоту

### Цветовая гармония

Классические цветовые комбинации следуют определённым правилам гармонии:

- **Дополнительные**: Красный + Зелёный (朱砂 + 竹青)
- **Аналоговые**: Синий + Циан (石青 + 青色)
- **Триадные**: Красный + Жёлтый + Синий (朱砂 + 藤黄 + 石青)

## Лучшие практики

### 1. Используйте перечисления для типобезопасности

```rust
// yes Хорошо - Типобезопасно
let color = 粉红;  // collections::chinese::粉红

// no Избегайте - На основе строк
let color = "#FFB3A7";
```

### 2. Используйте тематические палитры

```rust
// yes Хорошо - Используйте тематическую палитру
let palette = themes::Hikari::palette();
let primary = palette.primary;

// no Избегайте - Жёстко заданные цвета
let primary = "#FFB3A7";
```

### 3. Используйте служебные классы

```rust
// yes Хорошо - Типобезопасные утилиты
let classes = ClassesBuilder::new()
    .add(Display::Flex)
    .add(Gap::Gap4)
    .build();

// yes Приемлемо - На основе строк (менее типобезопасно)
let classes = "hk-flex hk-gap-4";
```

### 4. Семантическое именование цветов

```rust
// yes Хорошо - Семантическое использование
let button_color = theme.colors.primary;
let error_color = theme.colors.danger;

// no Избегайте - Прямые ссылки на цвета
let button_color = 粉红;
let error_color = 苍翠;
```

## Связанные системы

- [Система тем](./theme.md) - Контекст темы и CSS-переменные
- [Компоненты](../components/) - Библиотека компонентов, использующая палитры

## Ресурсы

- [Традиционные китайские цвета](https://zh.wikipedia.org/wiki/%E4%B8%AD%E5%9B%BD%E4%BC%A0%E7%BB%9F%E9%A2%9C%E8%89%B2)
- [Теория пяти цветов](https://zh.wikipedia.org/wiki/%E4%BA%94%E8%A1%8C%E8%89%B2%E7%90%86%E8%AE%BA)
- [Цвет в китайской культуре](https://zh.wikipedia.org/wiki/%E4%B8%AD%E5%9B%BD%E6%96%87%E5%8C%96%E4%B8%AD%E7%9A%84%E9%A2%9C%E8%89%B2)
