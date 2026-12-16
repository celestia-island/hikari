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
- **Sécurité de type** - Définitions de couleurs `pub const` générées, résolues à la compilation par la macro `color!`
- **Valeurs Hex** - Codes de couleurs hexadécimaux standard
- **Catégories** - Organisées par familles de couleurs

## Couleurs

### Utilisation de base

```rust
use hikari_palette::collections::chinese::{苍翠, 粉红, 姜黄};

// Les couleurs de collection sont des valeurs `pub const` générées ; activez la collection
// dans [workspace.metadata.hikari.palette].collections.
let green = 苍翠;
let pink = 粉红;
let yellow = 姜黄;

println!("Vert (苍翠): {}", green.hex());  // #519A73
println!("Rose (粉红): {}", pink.hex()); // #FFB3A7
println!("Jaune (姜黄): {}", yellow.hex()); // #FFC773
```

### Catégories de couleurs disponibles

#### Série rouge (红色系)

```rust
// Couleurs rouges traditionnelles
牡丹粉红                // 牡丹粉红 #EEA2A4 - Rose pivoine
朱红                    // 朱红 #FF4C00 - Rouge-orange vif
绯红                    // 绯红 #C83C23 - Cramoisi profond
桃红                    // 桃红 #F47983 - Rose pêche
玫瑰红                  // 玫瑰红 #D2357D - Rouge rose
```

#### Série bleue (蓝色系)

```rust
// Couleurs bleues traditionnelles
靛蓝                    // 靛蓝 #065279 - Bleu azurite
鷃蓝                    // 鷃蓝 #144A74 - Bleu indigo
青色                    // 青色 #00E09E - Cyan
天蓝                    // 天蓝 #1677B3 - Bleu ciel
群青                    // 群青 #4C8DAE - Outremer
```

#### Série jaune (黄色系)

```rust
// Couleurs jaunes traditionnelles
姜黄                    // 姜黄 #FFC773 - Jaune gommenthe
鹅黄                    // 鹅黄 #FFF143 - Jaune clair
金色                    // 金色 #EACD76 - Or
琥珀                    // 琥珀 #CA6924 - Ambre
```

#### Série verte (绿色系)

```rust
// Couleurs vertes traditionnelles
葱倩                    // 葱倩 #0EB840 - Vert ciboulette
竹青                    // 竹青 #789262 - Vert bambou
玉色                    // 玉色 #2EDFA3 - Vert jade
翠绿                    // 翠绿 #20A162 - Vert émeraude
```

#### Série neutre (中性色系)

```rust
// Couleurs neutres traditionnelles
墨色                    // 墨色 #50616D - Noir d'encre
月白                    // 月白 #D6ECF0 - Blanc lune
缟                      // 缟 #F2ECDE - Gris clair
灰色                    // 灰色 #808080 - Gris cendre
```

### Propriétés des couleurs

Chaque couleur fournit :

```rust
let color = 粉红;  // collections::chinese::粉红

// Obtenir la valeur hexadécimale
let hex = color.hex();  // "#FFB3A7"

// Obtenir les valeurs RGB
let rgb = color.rgb;  // (255, 179, 167)

// Obtenir le nom de la couleur
let name = color.name();  // Some("粉红")

// Obtenir la catégorie déduite
let category = color.category;  // ColorCategory::Red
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

println!("Primaire: {}", hikari.primary.hex());   // #EEA2A4
println!("Secondaire: {}", hikari.secondary.hex()); // #519A73
println!("Accent: {}", hikari.accent.hex());     // #FFC773
println!("Arrière-plan: {}", hikari.background.hex()); // #D6ECF0
println!("Surface: {}", hikari.surface.hex());   // #E0F0E9
```

**Schéma de couleurs** :
- Primaire : Rose pivoine (牡丹粉红) - Rose doux
- Secondaire : Vert verdoyant (苍翠) - Vert atténué
- Accent : Jaune gomme-gutte (姜黄) - Jaune chaud
- Arrière-plan : Blanc lune (月白) - Blanc bleuté pâle
- Surface : Uni (素) - Blanc verdâtre pâle

### Thème Tairitsu (Sombre)

```rust
use hikari_palette::themes;

let tairitsu = themes::Tairitsu::palette();

println!("Primaire: {}", tairitsu.primary.hex());   // #144A74
println!("Secondaire: {}", tairitsu.secondary.hex()); // #FFC773
println!("Accent: {}", tairitsu.accent.hex());     // #FFC773
println!("Arrière-plan: {}", tairitsu.background.hex()); // #50616D
println!("Surface: {}", tairitsu.surface.hex());   // #4A4266
```

**Schéma de couleurs** :
- Primaire : Bleu canard (鷃蓝) - Bleu canard profond
- Secondaire : Jaune gomme-gutte (姜黄) - Jaune chaud
- Accent : Jaune gomme-gutte (姜黄) - Jaune chaud
- Arrière-plan : Encre (墨色) - Gris-bleu ardoise
- Surface : Indigo foncé (黛) - Gris-violet foncé

### Thème personnalisé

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
use hikari_palette::collections::chinese::粉红;

let color = 粉红;  // collections::chinese::粉红
let semi_pink = color.rgba(0.5);

// Sortie : "rgba(255, 179, 167, 0.5)"
```

### Fonction de fusion

```rust
use hikari_palette::{blend_colors, collections::chinese::{粉红, 苍翠}};

let color1 = 粉红;
let color2 = 苍翠;
let blended = blend_colors(color1, color2, 0.5);  // -> Color

// Fusionne 50% de chaque couleur
```

### Éclaircissement des couleurs

```rust
use hikari_palette::collections::chinese::墨色;

let color = 墨色;
let lighter = color.adjust_lightness(1.2);  // HSL lightness x 1.2

// Éclaircit de 20%
```

### Assombrissement des couleurs

```rust
use hikari_palette::collections::chinese::月白;

let color = 月白;
let darker = color.adjust_lightness(0.7);  // HSL lightness x 0.7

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
use hikari_palette::collections::chinese::粉红;

rsx! {
    Button {
        variant: "primary",
        style: format!("background: {}", 粉红.hex()),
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
pub struct Color {
    pub name: Option<&'static str>, // renseigné par les collections ; None pour les couleurs ad hoc
    pub rgb: (u8, u8, u8),
    pub category: ColorCategory,    // déduit de la valeur RGB
}

// Les collections sont des valeurs `pub const` générées, p. ex. `collections::chinese::粉红`
// (661 couleurs) ; `color!("粉红")` résout un nom à la compilation.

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

### Utilitaires de couleur

```rust
pub fn blend_colors(color1: Color, color2: Color, ratio: f64) -> Color;
pub fn average_colors(colors: &[(Color, f64)]) -> Color;
// Opacity and lightness are methods on Color:
//   Color::rgba(alpha) -> String
//   Color::adjust_lightness(factor) -> Color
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
let color = 粉红;  // collections::chinese::粉红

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
let button_color = theme.colors.primary;
let error_color = theme.colors.danger;

// no À éviter - Références directes aux couleurs
let button_color = 粉红;
let error_color = 苍翠;
```

## Systèmes liés

- [Système de thème](./theme.md) - Contexte de thème et variables CSS
- [Composants](../components/) - Bibliothèque de composants utilisant les palettes

## Ressources

- [Couleurs traditionnelles chinoises](https://zh.wikipedia.org/wiki/%E4%B8%AD%E5%9B%BD%E4%BC%A0%E7%BB%9F%E9%A2%9C%E8%89%B2)
- [Théorie des cinq couleurs](https://zh.wikipedia.org/wiki/%E4%BA%94%E8%A1%8C%E8%89%B2%E7%90%86%E8%AE%BA)
- [Couleurs dans la culture chinoise](https://zh.wikipedia.org/wiki/%E4%B8%AD%E5%9B%BD%E6%96%87%E5%8C%96%E4%B8%AD%E7%9A%84%E9%A2%9C%E8%89%B2)
