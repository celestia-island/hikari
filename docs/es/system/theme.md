# Sistema de Temas

Sistema de gestión de temas que proporciona contexto de tema, variables CSS y funcionalidad de cambio de tema.

## Tabla de Contenidos

- [Descripción General](#descripción-general)
- [ThemeProvider](#themeprovider)
- [ThemeContext](#themecontext)
- [Recursos Generados](#recursos-generados)
- [Sistema de Variables CSS](#sistema-de-variables-css)
- [Cambio de Tema](#cambio-de-tema)
- [Personalización de Estilos](#personalización-de-estilos)
- [Referencia API](#referencia-api)

## Descripción General

`hikari-theme` proporciona una solución completa de gestión de temas:

- **ThemeProvider** - Componente proveedor de contexto de tema
- **ThemeContext** - Configuración de tema y definiciones de color
- **Generated** - Variables CSS y recursos generados automáticamente
- **CSS Variables** - Sistema de variables de tema dinámico
- **Theme Switching** - Soporte de cambio de tema en tiempo de ejecución

Todos los componentes del tema presentan:

- **Seguridad de Tipos** - Verificación de identificadores de tema en tiempo de compilación
- **Responsivo** - Se adapta automáticamente a diferentes temas
- **Extensible** - Soporta temas personalizados

## ThemeProvider

Proporciona contexto de tema para toda la aplicación.

### Uso Básico

```rust
use hikari_theme::ThemeProvider;

rsx! {
    ThemeProvider { initial_palette: "hikari".to_string() }
        // Contenido de la aplicación
        App {}
    }
}
```

### Cambio de Tema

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
                    "Cambiar Tema"
                }
                // Contenido de la aplicación
            }
        }
    }
}
```

### Props

| Propiedad | Tipo | Por Defecto | Descripción |
|-----------|------|-------------|-------------|
| `initial_palette` | `String` | `"hikari"` | Identificador del tema |
| `language` | `String` | `"en-US"` | Código de idioma (`data-language`) |
| `direction` | `String` | `"ltr"` | Dirección de diseño, `"ltr"` o `"rtl"` |
| `children` | `Vec<VNode>` | - | Elementos hijos |

### Temas Soportados

- **hikari** - Tema claro
- **tairitsu** - Tema oscuro

## ThemeContext

Estructura de datos que contiene la configuración del tema y definiciones de color.

### Definición de Estructura

```rust
pub struct ThemeContext {
    pub palette: String,
    pub colors: Palette,
    pub direction: LayoutDirection,
    pub set_theme: Callback<String>,
}
```

### Descripción de Campos

- **palette** - Cadena identificadora del tema
- **colors** - Configuración de paleta del tema (desde `hikari-palette`)
- **direction** - Dirección de diseño (`LayoutDirection::Ltr` o `Rtl`)
- **set_theme** - Callback para cambiar a otro tema

### Valores por Defecto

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

## Recursos Generados

Recursos estáticos y variables CSS generados automáticamente.

### Tailwind CSS

```rust
use hikari_theme::assets::tailwind;

// Acceder a clases Tailwind CSS generadas
let tailwind_css = tailwind::TAILWIND_CSS;
```

### Contenido Generado

El módulo `assets/mod.rs` contiene:

- `tailwind` - `TAILWIND_CSS`: las directivas `base` / `components` / `utilities` de Tailwind como constante de cadena
- `components` - no forma parte de este módulo: los enums de clases de componentes viven en `hikari_palette::classes::components`

### Ubicaciones de Archivos

```mermaid
graph LR
  root["assets/"] --> mod["mod.rs"]
  root --> tw["tailwind.rs"]
```

## Sistema de Variables CSS

El sistema de temas usa variables CSS para el cambio dinámico de tema.

### Variables Raíz

Definidas bajo `:root` o `[data-theme]`:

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

### Uso de Variables CSS

Usar en estilos de componentes:

```rust
rsx! {
    div {
        style: "color: var(--hi-color-primary); background: var(--hi-color-surface);",
        "Usando variables de tema"
    }
}
```

O en SCSS:

```scss
.my-component {
    color: var(--hi-color-primary);
    background-color: var(--hi-color-surface);
    border: 1px solid var(--hi-color-border);
}
```

### Lista Completa de Variables

#### Variables de Color

```css
--hi-color-primary          /* Color primario */
--hi-color-secondary        /* Color secundario */
--hi-color-accent           /* Color de acento */
--hi-color-success          /* Color de éxito */
--hi-color-warning          /* Color de advertencia */
--hi-color-danger           /* Color de peligro */
--hi-color-info             /* Color de información */
--hi-color-background       /* Color de fondo */
--hi-color-surface          /* Color de superficie */
--hi-color-border           /* Color de borde */
--hi-color-text-primary     /* Color de texto primario */
--hi-color-text-secondary   /* Color de texto secundario */
```

#### Variables de Tipografía

```css
--font-sans                 /* Pila de fuentes del cuerpo (estilo Apple + cola CJK) */
--font-mono                 /* Pila monoespaciada (versiones / números) */
--font-reading              /* Pila de fuentes de lectura */
--text-2xs                  /* 10px */
--text-xs                   /* 12px */
--text-sm                   /* 13px */
--text-base                 /* 14px */
--text-md                   /* 16px */
--text-lg                   /* 18px */
--text-xl                   /* 20px */
--text-2xl                  /* 24px */
```

#### Variables de Espaciado

```css
--hi-spacing-xs            /* 4px */
--hi-spacing-sm            /* 8px */
--hi-spacing-md            /* 16px */
--hi-spacing-lg            /* 24px */
--hi-spacing-xl            /* 32px */
--hi-spacing-2xl           /* 48px */
```

#### Variables de Radio

```css
--hi-radius-sm             /* 4px */
--hi-radius-md             /* 8px */
--hi-radius-lg             /* 12px */
--hi-radius-xl             /* 16px */
--hi-radius-full           /* 9999px */
```

**Doctrina de radio fino:** las constantes SCSS `$hikari-radius-fine-*` (4/6/8px) estilizan solo microdecoración: marcas, contenedores de glifos en línea y ornamentos similares. Por doctrina **no** siguen los niveles de radio en tiempo de ejecución: el remapeo de `data-radius` gobierna las superficies estructurales (tarjetas, modales, controles, incluidos los chips), mientras el micro-radio fino permanece constante en todos los modos. Los usos estructurales existentes de las constantes finas se reclasificaron a los niveles en la ola de deuda de migración de 2026-11; la cara HkTerminal gestionada por espejo es el único consumidor autorizado restante.

#### Variables de Sombra

```css
--hi-shadow-sm             /* Sombra pequeña */
--hi-shadow-md             /* Sombra mediana */
--hi-shadow-lg             /* Sombra grande */
--hi-shadow-xl             /* Sombra extra grande */
```

#### Variables de Transición

```css
--hi-duration-instant       /* 0ms */
--hi-duration-fast          /* 150ms */
--hi-duration-normal        /* 300ms */
--hi-duration-slow          /* 500ms */
--hi-ease-default           /* cubic-bezier(0.4, 0, 0.2, 1) */
--hi-ease-in-out            /* cubic-bezier(0.4, 0, 0.2, 1) */
```

## Cambio de Tema

### Cambio en Tiempo de Ejecución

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
                    "Claro"
                }
                button {
                    onclick: move |_| theme.set("tairitsu".to_string()),
                    class: if theme() == "tairitsu" { "active" } else { "" },
                    "Oscuro"
                }
            }
        }
    }
}
```

### Tema Persistente

```rust
use gloo::storage::LocalStorage;

#[component]
fn PersistentTheme() -> Element {
    // Cargar tema desde LocalStorage
    let mut theme = use_signal(|| {
        LocalStorage::get("theme")
            .unwrap_or_else(|_| Ok("hikari".to_string()))
            .unwrap_or("hikari".to_string())
    });

    // Guardar tema en LocalStorage cuando cambie
    use_effect(move || {
        let theme = theme();
        async move {
            if let Err(e) = LocalStorage::set("theme", &theme) {
                eprintln!("Error al guardar tema: {}", e);
            }
        }
    });

    rsx! {
        ThemeProvider { initial_palette: theme() }
            // Contenido de la aplicación
        }
    }
}
```

### Detección de Tema del Sistema

```rust
use web_sys::window;

#[component]
fn SystemTheme() -> Element {
    let mut theme = use_signal(|| "hikari".to_string());

    // Detectar preferencia de tema del sistema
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
            // Contenido de la aplicación
        }
    }
}
```

## Personalización de Estilos

### Sobrescribir Variables de Tema

```css
/* Sobrescribir variables de tema en estilos globales */
[data-theme="hikari"] {
    --hi-color-primary: #0066CC;
    --hi-color-secondary: #FF6600;
}
```

### Tema a Nivel de Componente

```rust
rsx! {
    // Usar tema diferente para componente específico
    div {
        "data-theme": "tairitsu",
        style: "background: var(--hi-color-surface);",
        "Este componente usa tema oscuro"
    }
}
```

### Variables de Tema Personalizadas

```css
[data-theme="custom"] {
    --hi-color-primary: #FF0066;
    --hi-color-secondary: #00FF99;
    --hi-color-accent: #FFFF00;
    /* ... otras variables */
}
```

## Mejores Prácticas

### 1. Ubicación del Provider de Tema

```rust
// Bien: Colocar ThemeProvider en la raíz de la aplicación
#[component]
fn App() -> Element {
    rsx! {
        ThemeProvider { initial_palette: "hikari".to_string() }
            Router {}
        }
    }
}

// Evitar: Anidar múltiples ThemeProviders
#[component]
fn BadExample() -> Element {
    rsx! {
        ThemeProvider { initial_palette: "hikari".to_string() }
            ThemeProvider { initial_palette: "tairitsu".to_string() }
                // El tema interno sobrescribirá al externo
            }
        }
    }
}
```

### 2. Animación de Cambio de Tema

```css
/* Añadir transición suave de cambio de tema */
* {
    transition: background-color 0.3s ease,
                color 0.3s ease,
                border-color 0.3s ease;
}
```

### 3. Estilo Condicional

```rust
rsx! {
    div {
        class: if theme() == "hikari" {
            "light-theme"
        } else {
            "dark-theme"
        },
        "Aplicar diferentes estilos según el tema"
    }
}
```

### 4. Fallback de Variables CSS

```css
/* Proporcionar fallback para navegadores que no soportan variables CSS */
.my-component {
    background-color: #EEA2A4; /* Valor de fallback */
    background-color: var(--hi-color-primary, #EEA2A4);
}
```

## Referencia API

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

## Integración con Otros Sistemas

### Integración con Palette

```rust
use hikari_palette::{Color, themes};

let hikari_palette = themes::Hikari::palette();
println!("Primario: {}", hikari_palette.primary.hex());
```

### Integración con Animation

```rust
use hikari_animation::AnimationBuilder;
use hikari_theme::ThemeProvider;

// Las variables de tema se pueden usar en animaciones
AnimationBuilder::new(&elements)
    .add_style("button", "background-color", "var(--hi-color-primary)")
    .apply_with_transition("300ms", "ease-in-out");
```

### Integración con Componentes

Todos los componentes heredan automáticamente el tema proporcionado por ThemeProvider:

```rust
rsx! {
    ThemeProvider { initial_palette: "hikari".to_string() }
        // Todos los componentes usan automáticamente el tema hikari
        Button { label: "Botón" }
        Card { "Tarjeta" }
        Input { placeholder: "Entrada" }
    }
}
```

## Filosofía de Diseño

### Estilo

- **Tema claro (hikari)**:
  - Primario: Rosa peonía (#EEA2A4)
  - Fondo: Blanco
  - Texto: Oscuro

- **Tema oscuro (tairitsu)**:
  - Primario: Azul pato (#144A74)
  - Fondo: Oscuro
  - Texto: Claro

### Elementos

- Efectos de brillo sutiles
- Indicadores dinámicos (luces respiratorias)
- Bordes finos

### Responsivo

- Mobile-first
- Diseños adaptativos
- Sistema de breakpoints

## Sistemas Relacionados

- [Sistema Palette](./palette.md) - Definiciones de color y paletas de tema
- [Sistema Animation](./animation.md) - Animación e integración con tema
- [Componentes](../components/) - Biblioteca de componentes usando temas
