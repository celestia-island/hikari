# Theme System

Theme management system providing theme context, CSS variables, and theme switching functionality.

## Table of Contents

- [Overview](#overview)
- [ThemeProvider](#themeprovider)
- [ThemeContext](#themecontext)
- [Generated Resources](#generated-resources)
- [CSS Variables System](#css-variables-system)
- [Theme Switching](#theme-switching)
- [Style Customization](#style-customization)
- [API Reference](#api-reference)

## Overview

`hikari-theme` provides a complete theme management solution:

- **ThemeProvider** - Theme context provider component
- **ThemeContext** - Theme configuration and color definitions
- **Generated** - Auto-generated CSS variables and resources
- **CSS Variables** - Dynamic theme variable system
- **Theme Switching** - Runtime theme switching support

All theme components feature:

- **Type Safe** - Compile-time theme identifier checking
- **Responsive** - Automatically adapts to different themes
- **Extensible** - Supports custom themes

## ThemeProvider

Provides theme context for the entire application.

### Basic Usage

```rust
use hikari_theme::ThemeProvider;

rsx! {
    ThemeProvider { initial_palette: "hikari".to_string() }
        // Application content
        App {}
    }
}
```

### Theme Switching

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
                    "Switch Theme"
                }
                // Application content
            }
        }
    }
}
```

### Props

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `initial_palette` | `String` | `"hikari"` | Theme identifier |
| `language` | `String` | `"en-US"` | Language code (`data-language`) |
| `direction` | `String` | `"ltr"` | Layout direction, `"ltr"` or `"rtl"` |
| `children` | `Vec<VNode>` | - | Child elements |

### Supported Themes

- **hikari** - Light theme
- **tairitsu** - Dark theme

## ThemeContext

Data structure containing theme configuration and color definitions.

### Structure Definition

```rust
pub struct ThemeContext {
    pub palette: String,
    pub colors: Palette,
    pub direction: LayoutDirection,
    pub set_theme: Callback<String>,
}
```

### Field Descriptions

- **palette** - Theme identifier string
- **colors** - Theme palette configuration (from `hikari-palette`)
- **direction** - Layout direction (`LayoutDirection::Ltr` or `Rtl`)
- **set_theme** - Callback to switch to a different theme

### Default Values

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

## Generated Resources

Auto-generated static resources and CSS variables.

### Tailwind CSS

```rust
use hikari_theme::assets::tailwind;

// Access generated Tailwind CSS classes
let tailwind_css = tailwind::TAILWIND_CSS;
```

### Generated Content

The `assets/mod.rs` module contains:

- `tailwind` - `TAILWIND_CSS`: the Tailwind `base` / `components` / `utilities` directives as a string constant
- `components` - not part of this module: component class enums live in `hikari_palette::classes::components`

### File Locations

```mermaid
graph LR
  root["assets/"] --> mod["mod.rs"]
  root --> tw["tailwind.rs"]
```

## CSS Variables System

The theme system uses CSS variables for dynamic theme switching.

### Root Variables

Defined under `:root` or `[data-theme]`:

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

### Using CSS Variables

Use in component styles:

```rust
rsx! {
    div {
        style: "color: var(--hi-color-primary); background: var(--hi-color-surface);",
        "Using theme variables"
    }
}
```

Or in SCSS:

```scss
.my-component {
    color: var(--hi-color-primary);
    background-color: var(--hi-color-surface);
    border: 1px solid var(--hi-color-border);
}
```

### Complete Variable List

#### Color Variables

```css
--hi-color-primary          /* Primary color */
--hi-color-secondary        /* Secondary color */
--hi-color-accent           /* Accent color */
--hi-color-success          /* Success color */
--hi-color-warning          /* Warning color */
--hi-color-danger           /* Danger color */
--hi-color-info             /* Info color */
--hi-color-background       /* Background color */
--hi-color-surface          /* Surface color */
--hi-color-border           /* Border color */
--hi-color-text-primary     /* Primary text color */
--hi-color-text-secondary   /* Secondary text color */
```

#### Typography Variables

```css
--font-sans                 /* Body font stack (Apple-style + CJK tail) */
--font-mono                 /* Monospace stack (version / numbers) */
--font-reading              /* Reading font stack */
--text-2xs                  /* 10px */
--text-xs                   /* 12px */
--text-sm                   /* 13px */
--text-base                 /* 14px */
--text-md                   /* 16px */
--text-lg                   /* 18px */
--text-xl                   /* 20px */
--text-2xl                  /* 24px */
```

#### Spacing Variables

```css
--hi-spacing-xs            /* 4px */
--hi-spacing-sm            /* 8px */
--hi-spacing-md            /* 16px */
--hi-spacing-lg            /* 24px */
--hi-spacing-xl            /* 32px */
--hi-spacing-2xl           /* 48px */
```

#### Radius Variables

```css
--hi-radius-sm             /* 4px */
--hi-radius-md             /* 8px */
--hi-radius-lg             /* 12px */
--hi-radius-xl             /* 16px */
--hi-radius-full           /* 9999px */
```

**Fine radius doctrine:** the `$hikari-radius-fine-*` SCSS constants (4/6/8px) style micro-decoration only — ticks, inline glyph containers and similar ornaments. By doctrine they do **not** follow the runtime radius tiers: `data-radius` remapping governs structural surfaces (cards, modals, controls, chips included), while fine micro-radius stays constant in every radius mode so tiny ornaments keep their shape. Structural uses of the fine constants were re-classified onto the runtime ladder in the 2026-11 fine-debt wave; the mirror-managed HkTerminal face is the remaining sanctioned consumer.

#### Shadow Variables

```css
--hi-shadow-sm             /* Small shadow */
--hi-shadow-md             /* Medium shadow */
--hi-shadow-lg             /* Large shadow */
--hi-shadow-xl             /* Extra large shadow */
```

#### Transition Variables

```css
--hi-duration-instant       /* 0ms */
--hi-duration-fast          /* 150ms */
--hi-duration-normal        /* 300ms */
--hi-duration-slow          /* 500ms */
--hi-ease-default           /* cubic-bezier(0.4, 0, 0.2, 1) */
--hi-ease-in-out            /* cubic-bezier(0.4, 0, 0.2, 1) */
```

## Theme Switching

### Runtime Switching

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
                    "Light"
                }
                button {
                    onclick: move |_| theme.set("tairitsu".to_string()),
                    class: if theme() == "tairitsu" { "active" } else { "" },
                    "Dark"
                }
            }
        }
    }
}
```

### Persistent Theme

```rust
use gloo::storage::LocalStorage;

#[component]
fn PersistentTheme() -> Element {
    // Load theme from LocalStorage
    let mut theme = use_signal(|| {
        LocalStorage::get("theme")
            .unwrap_or_else(|_| Ok("hikari".to_string()))
            .unwrap_or("hikari".to_string())
    });

    // Save theme to LocalStorage when it changes
    use_effect(move || {
        let theme = theme();
        async move {
            if let Err(e) = LocalStorage::set("theme", &theme) {
                eprintln!("Failed to save theme: {}", e);
            }
        }
    });

    rsx! {
        ThemeProvider { initial_palette: theme() }
            // Application content
        }
    }
}
```

### System Theme Detection

```rust
use web_sys::window;

#[component]
fn SystemTheme() -> Element {
    let mut theme = use_signal(|| "hikari".to_string());

    // Detect system theme preference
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
            // Application content
        }
    }
}
```

## Style Customization

### Theme Variable Override

```css
/* Override theme variables in global styles */
[data-theme="hikari"] {
    --hi-color-primary: #0066CC;
    --hi-color-secondary: #FF6600;
}
```

### Component-level Theme

```rust
rsx! {
    // Use different theme for specific component
    div {
        "data-theme": "tairitsu",
        style: "background: var(--hi-color-surface);",
        "This component uses dark theme"
    }
}
```

### Custom Theme Variables

```css
[data-theme="custom"] {
    --hi-color-primary: #FF0066;
    --hi-color-secondary: #00FF99;
    --hi-color-accent: #FFFF00;
    /* ... other variables */
}
```

## Best Practices

### 1. Theme Provider Placement

```rust
// Good: Place ThemeProvider at application root
#[component]
fn App() -> Element {
    rsx! {
        ThemeProvider { initial_palette: "hikari".to_string() }
            Router {}
        }
    }
}

// Avoid: Nesting multiple ThemeProviders
#[component]
fn BadExample() -> Element {
    rsx! {
        ThemeProvider { initial_palette: "hikari".to_string() }
            ThemeProvider { initial_palette: "tairitsu".to_string() }
                // Inner theme will override outer
            }
        }
    }
}
```

### 2. Theme Switching Animation

```css
/* Add smooth theme switching transition */
* {
    transition: background-color 0.3s ease,
                color 0.3s ease,
                border-color 0.3s ease;
}
```

### 3. Conditional Styling

```rust
rsx! {
    div {
        class: if theme() == "hikari" {
            "light-theme"
        } else {
            "dark-theme"
        },
        "Apply different styles based on theme"
    }
}
```

### 4. CSS Variable Fallback

```css
/* Provide fallback for browsers that don't support CSS variables */
.my-component {
    background-color: #EEA2A4; /* Fallback value */
    background-color: var(--hi-color-primary, #EEA2A4);
}
```

## API Reference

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

## Integration with Other Systems

### Integration with Palette

```rust
use hikari_palette::{Color, themes};

let hikari_palette = themes::Hikari::palette();
println!("Primary: {}", hikari_palette.primary.hex());
```

### Integration with Animation

```rust
use hikari_animation::AnimationBuilder;
use hikari_theme::ThemeProvider;

// Theme variables can be used in animations
AnimationBuilder::new(&elements)
    .add_style("button", "background-color", "var(--hi-color-primary)")
    .apply_with_transition("300ms", "ease-in-out");
```

### Integration with Components

All components automatically inherit the theme provided by ThemeProvider:

```rust
rsx! {
    ThemeProvider { initial_palette: "hikari".to_string() }
        // All components automatically use hikari theme
        Button { label: "Button" }
        Card { "Card" }
        Input { placeholder: "Input" }
    }
}
```

## Design Philosophy

###  Style

- **Light theme (hikari)**:
  - Primary: Peony Pink (#EEA2A4)
  - Background: White
  - Text: Dark

- **Dark theme (tairitsu)**:
  - Primary: Duck Blue (#144A74)
  - Background: Dark
  - Text: Light

###  Elements

- Subtle glow effects
- Dynamic indicators (breathing lights)
- Fine borders

### Responsive

- Mobile-first
- Adaptive layouts
- Breakpoint system

## Related Systems

- [Palette System](./palette.md) - Color definitions and theme palettes
- [Animation System](./animation.md) - Animation and theme integration
- [Components](../components/) - Component library using themes
