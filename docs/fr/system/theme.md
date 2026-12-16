# Système de Thèmes

Système de gestion de thèmes fournissant le contexte de thème, les variables CSS et la fonctionnalité de changement de thème.

## Table des Matières

- [Aperçu](#aperçu)
- [ThemeProvider](#themeprovider)
- [ThemeContext](#themecontext)
- [Ressources Générées](#ressources-générées)
- [Système de Variables CSS](#système-de-variables-css)
- [Changement de Thème](#changement-de-thème)
- [Personnalisation des Styles](#personnalisation-des-styles)
- [Référence API](#référence-api)

## Aperçu

`hikari-theme` fournit une solution complète de gestion de thèmes:

- **ThemeProvider** - Composant fournisseur de contexte de thème
- **ThemeContext** - Configuration du thème et définitions des couleurs
- **Generated** - Variables CSS et ressources auto-générées
- **Variables CSS** - Système de variables de thème dynamiques
- **Changement de Thème** - Support du changement de thème à l'exécution

Tous les composants de thème disposent de:

- **Type Safe** - Vérification des identifiants de thème à la compilation
- **Réactif** - S'adapte automatiquement aux différents thèmes
- **Extensible** - Supporte les thèmes personnalisés

## ThemeProvider

Fournit le contexte de thème pour l'application entière.

### Utilisation de Base

```rust
use hikari_theme::ThemeProvider;

rsx! {
    ThemeProvider { initial_palette: "hikari".to_string() }
        // Contenu de l'application
        App {}
    }
}
```

### Changement de Thème

```rust
#[component]
fn App() -> Element {
    let mut theme = use_signal(|| "hikari".to_string());

    rsx! {
        ThemeProvider { initial_palette: theme() }
            div {
                button {
                    onclick: move |_| {
                        theme.set(if theme() == "hikari" {
                            "tairitsu".to_string()
                        } else {
                            "hikari".to_string()
                        });
                    },
                    "Changer de Thème"
                }
                // Contenu de l'application
            }
        }
    }
}
```

### Props

| Propriété | Type | Défaut | Description |
|-----------|------|--------|-------------|
| `initial_palette` | `String` | `"hikari"` | Identifiant du thème |
| `language` | `String` | `"en-US"` | Code de langue (`data-language`) |
| `direction` | `String` | `"ltr"` | Direction de mise en page, `"ltr"` ou `"rtl"` |
| `children` | `Vec<VNode>` | - | Éléments enfants |

### Thèmes Supportés

- **hikari** - Thème clair
- **tairitsu** - Thème sombre

## ThemeContext

Structure de données contenant la configuration du thème et les définitions des couleurs.

### Définition de la Structure

```rust
pub struct ThemeContext {
    pub palette: String,
    pub colors: Palette,
    pub direction: LayoutDirection,
    pub set_theme: Callback<String>,
}
```

### Descriptions des Champs

- **palette** - Chaîne identifiant le thème
- **colors** - Configuration de la palette de thème (de `hikari-palette`)
- **direction** - Direction de mise en page (`LayoutDirection::Ltr` ou `Rtl`)
- **set_theme** - Callback pour changer de thème

### Valeurs par Défaut

```rust
impl Default for ThemeContext {
    fn default() -> Self {
        ThemeContext {
            palette: "hikari".to_string(),
            colors: themes::Hikari::palette(),
            direction: LayoutDirection::Ltr,
            set_theme: Callback::new(|_| {}),
        }
    }
}
```

## Ressources Générées

Ressources statiques et variables CSS auto-générées.

### Tailwind CSS

```rust
use hikari_theme::assets::tailwind;

// Accéder aux classes Tailwind CSS générées
let tailwind_css = tailwind::TAILWIND_CSS;
```

### Contenu Généré

Le module `assets/mod.rs` contient:

- `tailwind` - `TAILWIND_CSS` : les directives `base` / `components` / `utilities` de Tailwind sous forme de constante chaîne
- `components` - absent de ce module : les enums de classes de composants vivent dans `hikari_palette::classes::components`

### Emplacements des Fichiers

```mermaid
graph LR
  root["assets/"] --> mod["mod.rs"]
  root --> tw["tailwind.rs"]
```

## Système de Variables CSS

Le système de thèmes utilise des variables CSS pour le changement de thème dynamique.

### Variables Racine

Définies sous `:root` ou `[data-theme]`:

```css
[data-theme="hikari"] {
    --hi-color-primary: #EEA2A4;
    --hi-color-secondary: #519A73;
    --hi-color-accent: #FFC773;
    --hi-color-background: #D6ECF0;
    --hi-color-surface: #E0F0E9;
    --hi-color-border: #E0F0E9;
    --hi-color-text-primary: #262626;
    --hi-color-text-secondary: #666666;
}

[data-theme="tairitsu"] {
    --hi-color-primary: #144A74;
    --hi-color-secondary: #FFC773;
    --hi-color-accent: #FFC773;
    --hi-color-background: #50616D;
    --hi-color-surface: #4A4266;
    --hi-color-border: #4A4266;
    --hi-color-text-primary: #F2F2F2;
    --hi-color-text-secondary: #D9D9D9;
}
```

### Utilisation des Variables CSS

Utiliser dans les styles de composants:

```rust
rsx! {
    div {
        style: "color: var(--hi-color-primary); background: var(--hi-color-surface);",
        "Utilisation des variables de thème"
    }
}
```

Ou en SCSS:

```scss
.my-component {
    color: var(--hi-color-primary);
    background-color: var(--hi-color-surface);
    border: 1px solid var(--hi-color-border);
}
```

### Liste Complète des Variables

#### Variables de Couleur

```css
--hi-color-primary          /* Couleur primaire */
--hi-color-secondary        /* Couleur secondaire */
--hi-color-accent           /* Couleur d'accentuation */
--hi-color-success          /* Couleur de succès */
--hi-color-warning          /* Couleur d'avertissement */
--hi-color-danger           /* Couleur de danger */
--hi-color-info             /* Couleur d'information */
--hi-color-background       /* Couleur de fond */
--hi-color-surface          /* Couleur de surface */
--hi-color-border           /* Couleur de bordure */
--hi-color-text-primary     /* Couleur du texte principal */
--hi-color-text-secondary   /* Couleur du texte secondaire */
```

#### Variables de Typographie

```css
--font-sans                 /* Pile de polices de corps (style Apple + queue CJK) */
--font-mono                 /* Pile monospace (versions / chiffres) */
--font-reading              /* Pile de polices de lecture */
--text-2xs                  /* 10px */
--text-xs                   /* 12px */
--text-sm                   /* 13px */
--text-base                 /* 14px */
--text-md                   /* 16px */
--text-lg                   /* 18px */
--text-xl                   /* 20px */
--text-2xl                  /* 24px */
```

#### Variables d'Espacement

```css
--hi-spacing-xs            /* 4px */
--hi-spacing-sm            /* 8px */
--hi-spacing-md            /* 16px */
--hi-spacing-lg            /* 24px */
--hi-spacing-xl            /* 32px */
--hi-spacing-2xl           /* 48px */
```

#### Variables de Rayon

```css
--hi-radius-sm             /* 4px */
--hi-radius-md             /* 8px */
--hi-radius-lg             /* 12px */
--hi-radius-xl             /* 16px */
--hi-radius-full           /* 9999px */
```

**Doctrine des fins de rayon :** les constantes SCSS `$hikari-radius-fine-*` (4/6/8px) stylisent uniquement le micro-décor — graduations, conteneurs de glyphes en ligne et ornements similaires. Par doctrine, elles ne suivent **pas** les paliers de rayon d'exécution : le remappage `data-radius` régit les surfaces structurelles (cartes, modales, contrôles, puces comprises), tandis que le micro-rayon fin reste constant dans tous les modes. Les usages structurels existants des constantes fines ont été reclassés sur les paliers lors de la vague de dette de migration 2026-11 ; la face HkTerminal gérée par miroir demeure le seul consommateur autorisé restant.

#### Variables d'Ombre

```css
--hi-shadow-sm             /* Petite ombre */
--hi-shadow-md             /* Ombre moyenne */
--hi-shadow-lg             /* Grande ombre */
--hi-shadow-xl             /* Très grande ombre */
```

#### Variables de Transition

```css
--hi-duration-instant       /* 0ms */
--hi-duration-fast          /* 150ms */
--hi-duration-normal        /* 300ms */
--hi-duration-slow          /* 500ms */
--hi-ease-default           /* cubic-bezier(0.4, 0, 0.2, 1) */
--hi-ease-in-out            /* cubic-bezier(0.4, 0, 0.2, 1) */
```

## Changement de Thème

### Changement à l'Exécution

```rust
#[component]
fn ThemeSwitcher() -> Element {
    let mut theme = use_signal(|| "hikari".to_string());

    rsx! {
        ThemeProvider { initial_palette: theme() }
            div {
                button {
                    onclick: move |_| theme.set("hikari".to_string()),
                    class: if theme() == "hikari" { "active" } else { "" },
                    "Clair"
                }
                button {
                    onclick: move |_| theme.set("tairitsu".to_string()),
                    class: if theme() == "tairitsu" { "active" } else { "" },
                    "Sombre"
                }
            }
        }
    }
}
```

### Thème Persistant

```rust
use gloo::storage::LocalStorage;

#[component]
fn PersistentTheme() -> Element {
    // Charger le thème depuis LocalStorage
    let mut theme = use_signal(|| {
        LocalStorage::get("theme")
            .unwrap_or_else(|_| Ok("hikari".to_string()))
            .unwrap_or("hikari".to_string())
    });

    // Sauvegarder le thème dans LocalStorage lors du changement
    use_effect(move || {
        let theme = theme();
        async move {
            if let Err(e) = LocalStorage::set("theme", &theme) {
                eprintln!("Échec de la sauvegarde du thème: {}", e);
            }
        }
    });

    rsx! {
        ThemeProvider { initial_palette: theme() }
            // Contenu de l'application
        }
    }
}
```

### Détection du Thème Système

```rust
use web_sys::window;

#[component]
fn SystemTheme() -> Element {
    let mut theme = use_signal(|| "hikari".to_string());

    // Détecter la préférence de thème système
    use_effect(|| {
        let win = window()?;
        let media_query = win.match_media("(prefers-color-scheme: dark)")?;

        let listener = Closure::wrap(Box::new(move |e: Event| {
            let matches = e
                .dyn_ref::<MediaQueryListEvent>()
                .unwrap()
                .matches();
            theme.set(if matches {
                "tairitsu".to_string()
            } else {
                "hikari".to_string()
            });
        }) as Box<dyn Fn(_)>);

        media_query
            .add_listener_with_opt_callback(Some(listener.as_ref().unchecked_ref()))
            .unwrap();
        listener.forget();

        async move {}
    });

    rsx! {
        ThemeProvider { initial_palette: theme() }
            // Contenu de l'application
        }
    }
}
```

## Personnalisation des Styles

### Remplacement des Variables de Thème

```css
/* Remplacer les variables de thème dans les styles globaux */
[data-theme="hikari"] {
    --hi-color-primary: #0066CC;
    --hi-color-secondary: #FF6600;
}
```

### Thème au Niveau du Composant

```rust
rsx! {
    // Utiliser un thème différent pour un composant spécifique
    div {
        "data-theme": "tairitsu",
        style: "background: var(--hi-color-surface);",
        "Ce composant utilise le thème sombre"
    }
}
```

### Variables de Thème Personnalisées

```css
[data-theme="custom"] {
    --hi-color-primary: #FF0066;
    --hi-color-secondary: #00FF99;
    --hi-color-accent: #FFFF00;
    /* ... autres variables */
}
```

## Bonnes Pratiques

### 1. Placement du ThemeProvider

```rust
// Bien: Placer ThemeProvider à la racine de l'application
#[component]
fn App() -> Element {
    rsx! {
        ThemeProvider { initial_palette: "hikari".to_string() }
            Router {}
        }
    }
}

// Éviter: Imbriquer plusieurs ThemeProviders
#[component]
fn BadExample() -> Element {
    rsx! {
        ThemeProvider { initial_palette: "hikari".to_string() }
            ThemeProvider { initial_palette: "tairitsu".to_string() }
                // Le thème interne remplacera l'externe
            }
        }
    }
}
```

### 2. Animation de Changement de Thème

```css
/* Ajouter une transition fluide pour le changement de thème */
* {
    transition: background-color 0.3s ease,
                color 0.3s ease,
                border-color 0.3s ease;
}
```

### 3. Style Conditionnel

```rust
rsx! {
    div {
        class: if theme() == "hikari" {
            "light-theme"
        } else {
            "dark-theme"
        },
        "Appliquer différents styles selon le thème"
    }
}
```

### 4. Fallback de Variable CSS

```css
/* Fournir un fallback pour les navigateurs ne supportant pas les variables CSS */
.my-component {
    background-color: #EEA2A4; /* Valeur de fallback */
    background-color: var(--hi-color-primary, #EEA2A4);
}
```

## Référence API

### ThemeProvider

```rust
pub struct ThemeProviderProps {
    pub initial_palette: String,   // default "hikari"
    pub language: String,          // default "en-US"
    pub direction: String,         // default "ltr"
    pub children: Vec<VNode>,
}

pub fn ThemeProvider(props: ThemeProviderProps) -> VNode;
```

### ThemeContext

```rust
pub struct ThemeContext {
    pub palette: String,
    pub colors: Palette,
    pub direction: LayoutDirection,
    pub set_theme: Callback<String>,
}

impl Default for ThemeContext {
    fn default() -> Self { ... }
}
```

## Intégration avec d'Autres Systèmes

### Intégration avec Palette

```rust
use hikari_palette::{Color, themes};

let hikari_palette = themes::Hikari::palette();
println!("Primaire: {}", hikari_palette.primary.hex());
```

### Intégration avec Animation

```rust
use hikari_animation::AnimationBuilder;
use hikari_theme::ThemeProvider;

// Les variables de thème peuvent être utilisées dans les animations
AnimationBuilder::new(&elements)
    .add_style("button", "background-color", "var(--hi-color-primary)")
    .apply_with_transition("300ms", "ease-in-out");
```

### Intégration avec les Composants

Tous les composants héritent automatiquement du thème fourni par ThemeProvider:

```rust
rsx! {
    ThemeProvider { initial_palette: "hikari".to_string() }
        // Tous les composants utilisent automatiquement le thème hikari
        Button { label: "Bouton" }
        Card { "Carte" }
        Input { placeholder: "Entrée" }
    }
}
```

## Philosophie de Design

### Style

- **Thème clair (hikari)**:
  - Primaire: Rose pivoine (#EEA2A4)
  - Fond: Blanc
  - Texte: Sombre

- **Thème sombre (tairitsu)**:
  - Primaire: Duck Blue (#144A74)
  - Fond: Sombre
  - Texte: Clair

### Éléments

- Effets de lueur subtils
- Indicateurs dynamiques (lumières respirantes)
- Bordures fines

### Réactif

- Mobile d'abord
- Layouts adaptatifs
- Système de breakpoints

## Systèmes Connexes

- [Système Palette](./palette.md) - Définitions des couleurs et palettes de thèmes
- [Système Animation](./animation.md) - Animation et intégration de thème
- [Composants](../components/) - Bibliothèque de composants utilisant les thèmes
