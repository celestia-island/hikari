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
- **Типобезопасность** - Определения цветов на основе перечислений
- **Hex-значения** - Стандартные шестнадцатеричные коды цветов
- **Категории** - Организация по семействам цветов

## Цвета

### Базовое использование

```rust
use hikari_palette::Color;

// Доступ к цветам через варианты перечисления
let red = Color::苍翠;
let blue = Color::粉红;
let yellow = Color::姜黄;

println!("Красный: {}", red.hex());  // #519A73
println!("Синий: {}", blue.hex()); // #FFB3A7
println!("Жёлтый: {}", yellow.hex()); // #FFC773
```

### Доступные категории цветов

#### Серия красных (红色系)

```rust
// Традиционные красные цвета
Color::苍翠      // 苍翠 #519A73 - Киноварь
Color::Vermilion     // 朱红 #FF4C00 - Яркий красно-оранжевый
Color::Crimson       // 绯红 #FF3030 - Глубокий малиновый
Color::PeachBlossom  // 桃红 #F6BEC8 - Персиковый розовый
Color::RoseRed       // 玫瑰红 #C21F30 - Розово-красный
```

#### Серия синих (蓝色系)

```rust
// Традиционные синие цвета
Color::粉红       // 鷃蓝 #144A74 - Азуритовый синий
Color::鷃蓝        // 鷃蓝 #144A74 - Индиго
Color::Cyan          // 青色 #00CED1 - Циан
Color::SkyBlue       // 天蓝 #87CEEB - Небесно-голубой
Color::Turquoise     // 绿松石 #40E0D0 - Бирюзовый
```

#### Серия жёлтых (黄色系)

```rust
// Традиционные жёлтые цвета
Color::姜黄    // 姜黄 #FFC773 - Гамбожий жёлтый
Color::姜黄   // 姜黄 #FFC773 - Светло-жёлтый
Color::Golden        // 金色 #FFD700 - Золотой
Color::Amber         // 琥珀 #FFBF00 - Янтарный
```

#### Серия зелёных (绿色系)

```rust
// Традиционные зелёные цвета
Color::ScallionGreen // 葱倩 #4CAF50 - Луковый зелёный
Color::BambooGreen  // 竹青 #789262 - Бамбуковый зелёный
Color::Jade          // 玉色 #A0E6DA - Нефритовый
Color::Emerald       // 翡翠 #50C878 - Изумрудный
```

#### Серия нейтральных (中性色系)

```rust
// Традиционные нейтральные цвета
Color::InkBlack      // 墨色 #1A1A2E - Чернила
Color::MoonWhite     // 月白 #F5F5F5 - Лунно-белый
Color::LightGray     // 缟色 #E0E0E0 - Светло-серый
Color::AshGray       // 灰色 #808080 - Пепельно-серый
```

### Свойства цвета

Каждый цвет предоставляет:

```rust
let color = Color::粉红;

// Получить hex-значение
let hex = color.hex();  // "#FFB3A7"

// Получить RGB-значения
let rgb = color.rgb();  // (0, 160, 233)

// Получить название цвета
let name = color.name();  // "石青"

// Получить английское название
let english_name = color.english_name();  // "Azurite"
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

println!("Основной: {}", hikari.primary.hex());   // #FFB3A7
println!("Вторичный: {}", hikari.secondary.hex()); // #519A73
println!("Акцентный: {}", hikari.accent.hex());     // #FFC773
println!("Фон: {}", hikari.background.hex()); // #FFFFFF
println!("Поверхность: {}", hikari.surface.hex());   // #F5F5F5
```

**Цветовая схема**:
- Основной: Азурит (石青) - Свежий цианово-синий
- Вторичный: Киноварь (朱砂) - Энергичный красно-оранжевый
- Акцентный: Гамбожий жёлтый (藤黄) - Тёплый золотисто-жёлтый
- Фон: Лунно-белый (月白) - Чистый белый
- Поверхность: Светло-серый с лёгким оттенком

### Тема Tairitsu (Тёмная)

```rust
use hikari_palette::themes;

let tairitsu = themes::Tairitsu::palette();

println!("Основной: {}", tairitsu.primary.hex());   // #144A74
println!("Вторичный: {}", tairitsu.secondary.hex()); // #519A73
println!("Акцентный: {}", tairitsu.accent.hex());     // #FFC773
println!("Фон: {}", tairitsu.background.hex()); // #161823
println!("Поверхность: {}", tairitsu.surface.hex());   // rgb(32,35,54)
```

**Цветовая схема**:
- Основной: Индиго (靛蓝) - Глубокий индиго-синий
- Вторичный: Киноварь (朱砂) - Энергичный красно-оранжевый
- Акцентный: Гусиный жёлтый (鹅黄) - Яркий бледно-жёлтый
- Фон: Глубокий тёмно-серый
- Поверхность: Немного более светлый тёмно-серый

### Пользовательская тема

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
use hikari_palette::{Color, opacity};

let color = Color::粉红;
let semi_blue = opacity(color, 0.5);

// Результат: "rgba(0, 160, 233, 0.5)"
```

### Функция смешивания

```rust
use hikari_palette::{Color, blend};

let color1 = Color::粉红;
let color2 = Color::苍翠;
let blended = blend(color1, color2, 0.5);

// Смешивает 50% каждого цвета
```

### Осветление цвета

```rust
use hikari_palette::{Color, lighten};

let color = Color::InkBlack;
let lighter = lighten(color, 0.2);

// Осветляет на 20%
```

### Затемнение цвета

```rust
use hikari_palette::{Color, darken};

let color = Color::MoonWhite;
let darker = darken(color, 0.3);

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
use hikari_palette::Color;

rsx! {
    Button {
        variant: "primary",
        style: format!("background: {}", Color::粉红.hex()),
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
pub enum Color {
    // Серия красных
    Cinnabar,      // 朱砂
    Vermilion,     // 朱红
    Crimson,       // 绯红

    // Серия синих
    Azurite,       // 石青
    Indigo,        // 靛蓝
    Cyan,          // 青色

    // Серия жёлтых
    VineYellow,    // 藤黄
    GooseYellow,   // 鹅黄

    // Серия зелёных
    ScallionGreen, // 葱倩
    BambooGreen,   // 竹青
    Jade,          // 玉色

    // Серия нейтральных
    InkBlack,      // 墨色
    MoonWhite,     // 月白
    LightGray,     // 缟色

    // ... ещё 660+ цветов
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

### Утилиты цвета

```rust
pub fn opacity(color: Color, alpha: f64) -> String;
pub fn blend(color1: Color, color2: Color, factor: f64) -> String;
pub fn lighten(color: Color, amount: f64) -> String;
pub fn darken(color: Color, amount: f64) -> String;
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
let color = Color::粉红;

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
let button_color = theme.palette.primary;
let error_color = theme.palette.danger;

// no Избегайте - Прямые ссылки на цвета
let button_color = Color::粉红;
let error_color = Color::苍翠;
```

## Связанные системы

- [Система тем](./theme.md) - Контекст темы и CSS-переменные
- [Компоненты](../components/) - Библиотека компонентов, использующая палитры

## Ресурсы

- [Традиционные китайские цвета](https://zh.wikipedia.org/wiki/%E4%B8%AD%E5%9B%BD%E4%BC%A0%E7%BB%9F%E9%A2%9C%E8%89%B2)
- [Теория пяти цветов](https://zh.wikipedia.org/wiki/%E4%BA%94%E8%A1%8C%E8%89%B2%E7%90%86%E8%AE%BA)
- [Цвет в китайской культуре](https://zh.wikipedia.org/wiki/%E4%B8%AD%E5%9B%BD%E6%96%87%E5%8C%96%E4%B8%AD%E7%9A%84%E9%A2%9C%E8%89%B2)
