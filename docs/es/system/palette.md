# Sistema de Paleta

Catálogo de colores y sistema de paletas de temas con más de 660 colores curados.

## Tabla de Contenidos

- [Descripción General](#descripción-general)
- [Colores](#colores)
- [ClassesBuilder (Generador de Clases de Utilidad)](#classesbuilder)
- [Temas](#temas)
- [Opacidad y Mezcla](#opacidad-y-mezcla)
- [Referencia de API](#referencia-de-api)

## Descripción General

`hikari-palette` proporciona:

- **660+ Colores** - Definiciones de colores de colecciones curadas
- **Seguridad de Tipos** - Verificación de valores de color en tiempo de compilación
- **Clases de Utilidad** - Generador de clases de utilidad estilo Tailwind con seguridad de tipos
- **Paletas de Temas** - Esquemas de colores de temas preconfigurados
- **Soporte de Opacidad** - Transparencia y mezcla de colores

Todas las definiciones de colores cuentan con:

- **Colores con Nombre** - Nombres históricos y modernos con metadatos
- **Seguridad de Tipos** - Definiciones de colores `pub const` generadas, resueltas en compilación por la macro `color!`
- **Valores Hex** - Códigos de color hex estándar
- **Categorías** - Organizados por familias de colores

## Colores

### Uso Básico

```rust
use hikari_palette::collections::chinese::{苍翠, 粉红, 姜黄};

// Los colores de colección son valores `pub const` generados; habilita la colección
// en [workspace.metadata.hikari.palette].collections.
let green = 苍翠;
let pink = 粉红;
let yellow = 姜黄;

println!("Verde (苍翠): {}", green.hex());  // #519A73
println!("Rosa (粉红): {}", pink.hex()); // #FFB3A7
println!("Amarillo (姜黄): {}", yellow.hex()); // #FFC773
```

### Categorías de Colores Disponibles

#### Serie Roja (红色系)

```rust
// Colores rojos tradicionales
牡丹粉红                // 牡丹粉红 #EEA2A4 - Rosa peonía
朱红                    // 朱红 #FF4C00 - Rojo-naranja brillante
绯红                    // 绯红 #C83C23 - Carmesí profundo
桃红                    // 桃红 #F47983 - Rosa melocotón
玫瑰红                  // 玫瑰红 #D2357D - Rojo rosa
```

#### Serie Azul (蓝色系)

```rust
// Colores azules tradicionales
靛蓝                    // 靛蓝 #065279 - Azul azurita
鷃蓝                    // 鷃蓝 #144A74 - Azul índigo
青色                    // 青色 #00E09E - Cian
天蓝                    // 天蓝 #1677B3 - Azul cielo
群青                    // 群青 #4C8DAE - Ultramar
```

#### Serie Amarilla (黄色系)

```rust
// Colores amarillos tradicionales
姜黄                    // 姜黄 #FFC773 - Amarillo gomaguta
鹅黄                    // 鹅黄 #FFF143 - Amarillo claro
金色                    // 金色 #EACD76 - Dorado
琥珀                    // 琥珀 #CA6924 - Ámbar
```

#### Serie Verde (绿色系)

```rust
// Colores verdes tradicionales
葱倩                    // 葱倩 #0EB840 - Verde cebollino
竹青                    // 竹青 #789262 - Verde bambú
玉色                    // 玉色 #2EDFA3 - Verde jade
翠绿                    // 翠绿 #20A162 - Verde esmeralda
```

#### Serie Neutra (中性色系)

```rust
// Colores neutros tradicionales
墨色                    // 墨色 #50616D - Negro tinta
月白                    // 月白 #D6ECF0 - Blanco lunar
缟                      // 缟 #F2ECDE - Gris claro
灰色                    // 灰色 #808080 - Gris ceniza
```

### Propiedades de Color

Cada color proporciona:

```rust
let color = 粉红;  // collections::chinese::粉红

// Obtener valor hex
let hex = color.hex();  // "#FFB3A7"

// Obtener valores RGB
let rgb = color.rgb;  // (255, 179, 167)

// Obtener nombre del color
let name = color.name();  // Some("粉红")

// Obtener la categoría inferida
let category = color.category;  // ColorCategory::Red
```

## ClassesBuilder

Generador de clases de utilidad con seguridad de tipos para clases tipo Tailwind CSS.

### Uso Básico

```rust
use hikari_palette::{ClassesBuilder, classes::*};

let classes = ClassesBuilder::new()
    .add(Display::Flex)
    .add(FlexDirection::Row)
    .add(Gap::Gap4)
    .build();

// Salida: "hk-flex hk-flex-row hk-gap-4"
```

### Clases de Utilidad Disponibles

#### Clases de Display

```rust
use hikari_palette::classes::Display;

Display::Block      // "hk-block"
Display::Flex       // "hk-flex"
Display::Grid       // "hk-grid"
Display::Hidden     // "hk-hidden"
```

#### Clases de Flexbox

```rust
use hikari_palette::classes::{FlexDirection, AlignItems, JustifyContent};

FlexDirection::Row        // "hk-flex-row"
FlexDirection::Column     // "hk-flex-col"
AlignItems::Center        // "hk-items-center"
AlignItems::Stretch       // "hk-items-stretch"
JustifyContent::Center    // "hk-justify-center"
JustifyContent::Between   // "hk-justify-between"
```

#### Clases de Espaciado

```rust
use hikari_palette::classes::{Padding, PaddingX, Margin, MarginY, Gap};

Padding::P4        // "hk-p-4"
PaddingX::Px4      // "hk-px-4"
Margin::M4         // "hk-m-4"
MarginY::MyAuto    // "hk-my-auto"
Gap::Gap4          // "hk-gap-4"
```

#### Clases de Color

```rust
use hikari_palette::classes::{TextColor, BgColor};

TextColor::Primary    // "hk-text-primary"
TextColor::Secondary  // "hk-text-secondary"
BgColor::Primary      // "hk-bg-primary"
BgColor::Surface      // "hk-bg-surface"
```

#### Clases de Tipografía

```rust
use hikari_palette::classes::{FontSize, FontWeight};

FontSize::Base       // "hk-text-base"
FontSize::Xl         // "hk-text-xl"
FontSize::X2xl       // "hk-text-2xl"
FontWeight::Normal   // "hk-font-normal"
FontWeight::Bold     // "hk-font-bold"
```

#### Clases de Borde

```rust
use hikari_palette::classes::{BorderColor, BorderRadius};

BorderColor::Transparent // "hk-border-transparent"
BorderRadius::Rounded    // "hk-rounded"
BorderRadius::Full       // "hk-rounded-full"
```

### Combinando Clases

```rust
use hikari_palette::{ClassesBuilder, classes::*};

// Estilizado de componente complejo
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

// Salida: "hk-flex hk-items-center hk-justify-center hk-px-4 hk-py-2 hk-rounded hk-bg-primary hk-text-white"
```

### Beneficios de Seguridad de Tipos

```rust
// Seguro para tipos - verificación en tiempo de compilación
let classes = ClassesBuilder::new()
    .add(Display::Flex)
    .add(FlexDirection::Row)
    .build();

// no No compilaría - protección contra errores tipográficos
let classes = ClassesBuilder::new()
    .add(Display::Flx)  // ¡Error de compilación!
    .build();
```

## Temas

Paletas de temas preconfiguradas.

### Tema Hikari (Claro)

```rust
use hikari_palette::themes;

let hikari = themes::Hikari::palette();

println!("Primario: {}", hikari.primary.hex());   // #EEA2A4
println!("Secundario: {}", hikari.secondary.hex()); // #519A73
println!("Acento: {}", hikari.accent.hex());     // #FFC773
println!("Fondo: {}", hikari.background.hex()); // #D6ECF0
println!("Superficie: {}", hikari.surface.hex());   // #E0F0E9
```

**Esquema de Colores**:
- Primario: Rosa peonía (牡丹粉红) - Rosa suave
- Secundario: Verde frondoso (苍翠) - Verde atenuado
- Acento: Amarillo gomgut (姜黄) - Amarillo cálido
- Fondo: Blanco Lunar (月白) - Blanco azulado pálido
- Superficie: Llano (素) - Blanco verdoso pálido

### Tema Tairitsu (Oscuro)

```rust
use hikari_palette::themes;

let tairitsu = themes::Tairitsu::palette();

println!("Primario: {}", tairitsu.primary.hex());   // #144A74
println!("Secundario: {}", tairitsu.secondary.hex()); // #FFC773
println!("Acento: {}", tairitsu.accent.hex());     // #FFC773
println!("Fondo: {}", tairitsu.background.hex()); // #50616D
println!("Superficie: {}", tairitsu.surface.hex());   // #4A4266
```

**Esquema de Colores**:
- Primario: Azul pato (鷃蓝) - Azul pato profundo
- Secundario: Amarillo gomgut (姜黄) - Amarillo cálido
- Acento: Amarillo gomgut (姜黄) - Amarillo cálido
- Fondo: Tinta (墨色) - Gris azulado pizarra
- Superficie: Índigo oscuro (黛) - Gris violeta oscuro

### Tema Personalizado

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

### Estructura del Tema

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

## Opacidad y Mezcla

Utilidades de transparencia y mezcla de colores.

### Función de Opacidad

```rust
use hikari_palette::collections::chinese::粉红;

let color = 粉红;  // collections::chinese::粉红
let semi_pink = color.rgba(0.5);

// Salida: "rgba(255, 179, 167, 0.5)"
```

### Función de Mezcla

```rust
use hikari_palette::{blend_colors, collections::chinese::{粉红, 苍翠}};

let color1 = 粉红;
let color2 = 苍翠;
let blended = blend_colors(color1, color2, 0.5);  // -> Color

// Mezcla 50% de cada color
```

### Aclarar Color

```rust
use hikari_palette::collections::chinese::墨色;

let color = 墨色;
let lighter = color.adjust_lightness(1.2);  // HSL lightness x 1.2

// Aclara un 20%
```

### Oscurecer Color

```rust
use hikari_palette::collections::chinese::月白;

let color = 月白;
let darker = color.adjust_lightness(0.7);  // HSL lightness x 0.7

// Oscurece un 30%
```

## Ejemplos de Integración

### Con ThemeProvider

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
                "Texto con tema"
            }
        }
    }
}
```

### Con Componentes

```rust
use hikari_components::Button;
use hikari_palette::collections::chinese::粉红;

rsx! {
    Button {
        variant: "primary",
        style: format!("background: {}", 粉红.hex()),
        "Botón Personalizado"
    }
}
```

### Con Clases de Utilidad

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
        "Contenido de tarjeta"
    }
}
```

## Referencia de API

### Color

```rust
pub struct Color {
    pub name: Option<&'static str>, // establecido por las colecciones; None para colores ad hoc
    pub rgb: (u8, u8, u8),
    pub category: ColorCategory,    // inferida a partir del valor RGB
}

// Las colecciones son valores `pub const` generados, p. ej. `collections::chinese::粉红`
// (661 colores); `color!("粉红")` resuelve un nombre en compilación.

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

### Utilidades de Color

```rust
pub fn blend_colors(color1: Color, color2: Color, ratio: f64) -> Color;
pub fn average_colors(colors: &[(Color, f64)]) -> Color;
// Opacity and lightness are methods on Color:
//   Color::rgba(alpha) -> String
//   Color::adjust_lightness(factor) -> Color
```

## Filosofía de Diseño

### Contexto Histórico

Cada color de la colección histórica tiene un significado cultural e histórico:

- **Cinabrio (朱砂)**: Usado en sellos imperiales, representa poder y autoridad
- **Azurita (石青)**: Usado en pintura tradicional, representa elegancia
- **Amarillo Vid (藤黄)**: Pigmento de pintura tradicional, calidez y vitalidad
- **Negro Tinta (墨色)**: Tinta de caligrafía, representa conocimiento y profundidad
- **Blanco Lunar (月白)**: Blanco-azul pálido, representa pureza

### Armonía de Colores

Las combinaciones de colores clásicas siguen reglas específicas de armonía:

- **Complementaria**: Rojo + Verde (朱砂 + 竹青)
- **Análoga**: Azul + Cian (石青 + 青色)
- **Triádica**: Rojo + Amarillo + Azul (朱砂 + 藤黄 + 石青)

## Mejores Prácticas

### 1. Usar Enum para Seguridad de Tipos

```rust
// Bueno - Seguro para tipos
let color = 粉红;  // collections::chinese::粉红

// no Evitar - Basado en cadenas
let color = "#FFB3A7";
```

### 2. Aprovechar las Paletas de Temas

```rust
// Bueno - Usar paleta de tema
let palette = themes::Hikari::palette();
let primary = palette.primary;

// no Evitar - Colores codificados
let primary = "#FFB3A7";
```

### 3. Usar Clases de Utilidad

```rust
// Bueno - Utilidades con seguridad de tipos
let classes = ClassesBuilder::new()
    .add(Display::Flex)
    .add(Gap::Gap4)
    .build();

// Aceptable - Basado en cadenas (menos seguro)
let classes = "hk-flex hk-gap-4";
```

### 4. Nomenclatura Semántica de Colores

```rust
// Bueno - Uso semántico
let button_color = theme.colors.primary;
let error_color = theme.colors.danger;

// no Evitar - Referencias directas a colores
let button_color = 粉红;
let error_color = 苍翠;
```

## Sistemas Relacionados

- [Sistema de Tema](./theme.md) - Contexto de tema y variables CSS
- [Componentes](../components/) - Biblioteca de componentes usando paletas

## Recursos

- [Colores Tradicionales Chinos](https://zh.wikipedia.org/wiki/%E4%B8%AD%E5%9B%BD%E4%BC%A0%E7%BB%9F%E9%A2%9C%E8%89%B2)
- [Teoría de los Cinco Colores](https://zh.wikipedia.org/wiki/%E4%BA%94%E8%A1%8C%E8%89%B2%E7%90%86%E8%AE%BA)
- [Color en la Cultura China](https://zh.wikipedia.org/wiki/%E4%B8%AD%E5%9B%BD%E6%96%87%E5%8C%96%E4%B8%AD%E7%9A%84%E9%A2%9C%E8%89%B2)
