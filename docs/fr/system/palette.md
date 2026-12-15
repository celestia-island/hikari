# Système de palette

Catalogue de couleurs et système de palettes de thèmes avec plus de 660 couleurs curées.

## Table des matières

- [Aperçu](#aperçu)
- [Couleurs](#couleurs)
- [ClassesBuilder](#classesbuilder)
- [Thèmes](#thèmes)
- [Opacité et fusion](#opacité-et-fusion)
- [Référence API](#référence-api)

## Aperçu

`hikari-palette` fournit :

- **660+ Couleurs** - Définitions de couleurs issues de collections curées
- **Sécurité de type** - Vérification des valeurs de couleur à la compilation
- **Classes utilitaires** - Générateur de classes utilitaires de type Tailwind avec sécurité de type
- **Palettes de thèmes** - Schémas de couleurs de thèmes préconfigurés
- **Support d'opacité** - Transparence et fusion des couleurs

Toutes les définitions de couleurs comportent :

- **Couleurs nommées** - Noms historiques et modernes accompagnés de métadonnées
- **Sécurité de type** - Définitions de couleurs basées sur des énumérations
- **Valeurs Hex** - Codes de couleurs hexadécimaux standard
- **Catégories** - Organisées par familles de couleurs

## Couleurs

### Utilisation de base

```rust
use hikari_palette::Color;

// Accéder aux couleurs en utilisant des variantes d'énumération
let red = Color::苍翠;
let blue = Color::粉红;
let yellow = Color::姜黄;

println!("Rouge: {}", red.hex());  // #519A73
println!("Bleu: {}", blue.hex()); // #FFB3A7
println!("Jaune: {}", yellow.hex()); // #FFC773
```

### Catégories de couleurs disponibles

#### Série rouge (红色系)

```rust
// Couleurs rouges traditionnelles
Color::苍翠      // 苍翠 #519A73 - Vermillon
Color::Vermilion     // 朱红 #FF4C00 - Rouge-orange vif
Color::Crimson       // 绯红 #FF3030 - Cramoisi profond
Color::PeachBlossom  // 桃红 #F6BEC8 - Rose pêche
Color::RoseRed       // 玫瑰红 #C21F30 - Rouge rose
```

#### Série bleue (蓝色系)

```rust
// Couleurs bleues traditionnelles
Color::粉红       // 鷃蓝 #144A74 - Bleu azurite
Color::鷃蓝        // 鷃蓝 #144A74 - Bleu indigo
Color::Cyan          // 青色 #00CED1 - Cyan
Color::SkyBlue       // 天蓝 #87CEEB - Bleu ciel
Color::Turquoise     // 绿松石 #40E0D0 - Turquoise
```

#### Série jaune (黄色系)

```rust
// Couleurs jaunes traditionnelles
Color::姜黄    // 姜黄 #FFC773 - Jaune gommenthe
Color::姜黄   // 姜黄 #FFC773 - Jaune clair
Color::Golden        // 金色 #FFD700 - Or
Color::Amber         // 琥珀 #FFBF00 - Ambre
```

#### Série verte (绿色系)

```rust
// Couleurs vertes traditionnelles
Color::ScallionGreen // 葱倩 #4CAF50 - Vert ciboulette
Color::BambooGreen  // 竹青 #789262 - Vert bambou
Color::Jade          // 玉色 #A0E6DA - Vert jade
Color::Emerald       // 翡翠 #50C878 - Vert émeraude
```

#### Série neutre (中性色系)

```rust
// Couleurs neutres traditionnelles
Color::InkBlack      // 墨色 #1A1A2E - Noir d'encre
Color::MoonWhite     // 月白 #F5F5F5 - Blanc lune
Color::LightGray     // 缟色 #E0E0E0 - Gris clair
Color::AshGray       // 灰色 #808080 - Gris cendre
```

### Propriétés des couleurs

Chaque couleur fournit :

```rust
let color = Color::粉红;

// Obtenir la valeur hexadécimale
let hex = color.hex();  // "#FFB3A7"

// Obtenir les valeurs RGB
let rgb = color.rgb();  // (0, 160, 233)

// Obtenir le nom de la couleur
let name = color.name();  // "石青"

// Obtenir le nom anglais
let english_name = color.english_name();  // "Azurite"
```

## ClassesBuilder

Générateur de classes utilitaires avec sécurité de type pour des classes de type Tailwind CSS.

### Utilisation de base

```rust
use hikari_palette::{ClassesBuilder, classes::*};

let classes = ClassesBuilder::new()
    .add(Display::Flex)
    .add(FlexDirection::Row)
    .add(Gap::Gap4)
    .build();

// Sortie : "hk-flex hk-flex-row hk-gap-4"
```

### Classes utilitaires disponibles

#### Classes d'affichage

```rust
use hikari_palette::classes::Display;

Display::Block      // "hk-block"
Display::Flex       // "hk-flex"
Display::Grid       // "hk-grid"
Display::Hidden     // "hk-hidden"
```

#### Classes Flexbox

```rust
use hikari_palette::classes::{FlexDirection, AlignItems, JustifyContent};

FlexDirection::Row        // "hk-flex-row"
FlexDirection::Column     // "hk-flex-col"
AlignItems::Center        // "hk-items-center"
AlignItems::Stretch       // "hk-items-stretch"
JustifyContent::Center    // "hk-justify-center"
JustifyContent::Between   // "hk-justify-between"
```

#### Classes d'espacement

```rust
use hikari_palette::classes::{Padding, PaddingX, Margin, MarginY, Gap};

Padding::P4        // "hk-p-4"
PaddingX::Px4      // "hk-px-4"
Margin::M4         // "hk-m-4"
MarginY::MyAuto    // "hk-my-auto"
Gap::Gap4          // "hk-gap-4"
```

#### Classes de couleurs

```rust
use hikari_palette::classes::{TextColor, BgColor};

TextColor::Primary    // "hk-text-primary"
TextColor::Secondary  // "hk-text-secondary"
BgColor::Primary      // "hk-bg-primary"
BgColor::Surface      // "hk-bg-surface"
```

#### Classes de typographie

```rust
use hikari_palette::classes::{FontSize, FontWeight};

FontSize::Base       // "hk-text-base"
FontSize::Xl         // "hk-text-xl"
FontSize::X2xl       // "hk-text-2xl"
FontWeight::Normal   // "hk-font-normal"
FontWeight::Bold     // "hk-font-bold"
```

#### Classes de bordure

```rust
use hikari_palette::classes::{BorderColor, BorderRadius};

BorderColor::Transparent // "hk-border-transparent"
BorderRadius::Rounded    // "hk-rounded"
BorderRadius::Full       // "hk-rounded-full"
```

### Combinaison de classes

```rust
use hikari_palette::{ClassesBuilder, classes::*};

// Style de composant complexe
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

// Sortie : "hk-flex hk-items-center hk-justify-center hk-px-4 hk-py-2 hk-rounded hk-bg-primary hk-text-white"
```

### Avantages de la sécurité de type

```rust
// Sécurité de type - vérification à la compilation
let classes = ClassesBuilder::new()
    .add(Display::Flex)
    .add(FlexDirection::Row)
    .build();

// no Ne compilerait pas - protection contre les fautes de frappe
let classes = ClassesBuilder::new()
    .add(Display::Flx)  // Erreur de compilation !
    .build();
```

## Thèmes

Palettes de thèmes préconfigurés.

### Thème Hikari (Clair)

```rust
use hikari_palette::themes;

let hikari = themes::Hikari::palette();

println!("Primaire: {}", hikari.primary.hex());   // #FFB3A7
println!("Secondaire: {}", hikari.secondary.hex()); // #519A73
println!("Accent: {}", hikari.accent.hex());     // #FFC773
println!("Arrière-plan: {}", hikari.background.hex()); // #FFFFFF
println!("Surface: {}", hikari.surface.hex());   // #F5F5F5
```

**Schéma de couleurs** :
- Primaire : Azurite (石青) - Cyan-bleu frais
- Secondaire : Cinnabar (朱砂) - Rouge-orange énergique
- Accent : Jaune gommenthe (藤黄) - Jaune doré chaud
- Arrière-plan : Blanc lune (月白) - Blanc pur
- Surface : Gris clair avec teinte subtile

### Thème Tairitsu (Sombre)

```rust
use hikari_palette::themes;

let tairitsu = themes::Tairitsu::palette();

println!("Primaire: {}", tairitsu.primary.hex());   // #144A74
println!("Secondaire: {}", tairitsu.secondary.hex()); // #519A73
println!("Accent: {}", tairitsu.accent.hex());     // #FFC773
println!("Arrière-plan: {}", tairitsu.background.hex()); // #161823
println!("Surface: {}", tairitsu.surface.hex());   // rgb(32,35,54)
```

**Schéma de couleurs** :
- Primaire : Indigo (靛蓝) - Bleu indigo profond
- Secondaire : Cinnabar (朱砂) - Rouge-orange énergique
- Accent : Jaune oison (鹅黄) - Jaune pâle vif
- Arrière-plan : Gris foncé profond
- Surface : Gris foncé légèrement plus clair

### Thème personnalisé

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

### Structure du thème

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

## Opacité et fusion

Utilitaires de transparence et de fusion des couleurs.

### Fonction d'opacité

```rust
use hikari_palette::{Color, opacity};

let color = Color::粉红;
let semi_blue = opacity(color, 0.5);

// Sortie : "rgba(0, 160, 233, 0.5)"
```

### Fonction de fusion

```rust
use hikari_palette::{Color, blend};

let color1 = Color::粉红;
let color2 = Color::苍翠;
let blended = blend(color1, color2, 0.5);

// Fusionne 50% de chaque couleur
```

### Éclaircissement des couleurs

```rust
use hikari_palette::{Color, lighten};

let color = Color::InkBlack;
let lighter = lighten(color, 0.2);

// Éclaircit de 20%
```

### Assombrissement des couleurs

```rust
use hikari_palette::{Color, darken};

let color = Color::MoonWhite;
let darker = darken(color, 0.3);

// Assombrit de 30%
```

## Exemples d'intégration

### Avec ThemeProvider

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
                "Texte thématique"
            }
        }
    }
}
```

### Avec les composants

```rust
use hikari_components::Button;
use hikari_palette::Color;

rsx! {
    Button {
        variant: "primary",
        style: format!("background: {}", Color::粉红.hex()),
        "Bouton personnalisé"
    }
}
```

### Avec les classes utilitaires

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
        "Contenu de la carte"
    }
}
```

## Référence API

### Color

```rust
pub enum Color {
    // Série rouge
    Cinnabar,      // 朱砂
    Vermilion,     // 朱红
    Crimson,       // 绯红

    // Série bleue
    Azurite,       // 石青
    Indigo,        // 靛蓝
    Cyan,          // 青色

    // Série jaune
    VineYellow,    // 藤黄
    GooseYellow,   // 鹅黄

    // Série verte
    ScallionGreen, // 葱倩
    BambooGreen,   // 竹青
    Jade,          // 玉色

    // Série neutre
    InkBlack,      // 墨色
    MoonWhite,     // 月白
    LightGray,     // 缟色

    // ... 660+ couleurs supplémentaires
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

### Utilitaires de couleur

```rust
pub fn opacity(color: Color, alpha: f64) -> String;
pub fn blend(color1: Color, color2: Color, factor: f64) -> String;
pub fn lighten(color: Color, amount: f64) -> String;
pub fn darken(color: Color, amount: f64) -> String;
```

## Philosophie de design

### Contexte historique

Chaque couleur de la collection historique porte une signification culturelle et historique :

- **Cinnabar (朱砂)** : Utilisé dans les sceaux impériaux, représente le pouvoir et l'autorité
- **Azurite (石青)** : Utilisé dans la peinture traditionnelle, représente l'élégance
- **Jaune gommenthe (藤黄)** : Pigment de peinture traditionnelle, chaleur et vitalité
- **Noir d'encre (墨色)** : Encre de calligraphie, représente le savoir et la profondeur
- **Blanc lune (月白)** : Blanc bleuté pâle, représente la pureté

### Harmonie des couleurs

Les combinaisons de couleurs classiques suivent des règles d'harmonie spécifiques :

- **Complémentaire** : Rouge + Vert (朱砂 + 竹青)
- **Analogue** : Bleu + Cyan (石青 + 青色)
- **Triadique** : Rouge + Jaune + Bleu (朱砂 + 藤黄 + 石青)

## Bonnes pratiques

### 1. Utiliser des énumérations pour la sécurité de type

```rust
// Bon - Sécurité de type
let color = Color::粉红;

// no À éviter - Basé sur une chaîne
let color = "#FFB3A7";
```

### 2. Exploiter les palettes de thèmes

```rust
// Bon - Utiliser la palette de thème
let palette = themes::Hikari::palette();
let primary = palette.primary;

// no À éviter - Couleurs codées en dur
let primary = "#FFB3A7";
```

### 3. Utiliser les classes utilitaires

```rust
// Bon - Utilitaires avec sécurité de type
let classes = ClassesBuilder::new()
    .add(Display::Flex)
    .add(Gap::Gap4)
    .build();

// Acceptable - Basé sur une chaîne (moins sûr)
let classes = "hk-flex hk-gap-4";
```

### 4. Nommage sémantique des couleurs

```rust
// Bon - Usage sémantique
let button_color = theme.palette.primary;
let error_color = theme.palette.danger;

// no À éviter - Références directes aux couleurs
let button_color = Color::粉红;
let error_color = Color::苍翠;
```

## Systèmes liés

- [Système de thème](./theme.md) - Contexte de thème et variables CSS
- [Composants](../components/) - Bibliothèque de composants utilisant les palettes

## Ressources

- [Couleurs traditionnelles chinoises](https://zh.wikipedia.org/wiki/%E4%B8%AD%E5%9B%BD%E4%BC%A0%E7%BB%9F%E9%A2%9C%E8%89%B2)
- [Théorie des cinq couleurs](https://zh.wikipedia.org/wiki/%E4%BA%94%E8%A1%8C%E8%89%B2%E7%90%86%E8%AE%BA)
- [Couleurs dans la culture chinoise](https://zh.wikipedia.org/wiki/%E4%B8%AD%E5%9B%BD%E6%96%87%E5%8C%96%E4%B8%AD%E7%9A%84%E9%A2%9C%E8%89%B2)
