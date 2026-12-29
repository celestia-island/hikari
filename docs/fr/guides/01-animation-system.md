# 01 - Architecture du système d'animation : le mécanisme des trois builders

## Table des matières

- [Aperçu](#aperçu)
- [Philosophie de conception](#philosophie-de-conception)
- [Composants essentiels](#composants-essentiels)
- [Comment les builders collaborent](#comment-les-builders-collaborent)
- [Flux de travail complet](#flux-de-travail-complet)
- [Optimisations de performance](#optimisations-de-performance)
- [Exemples d'utilisation](#exemples-dutilisation)

## Aperçu

Le système d'animation de Hikari repose sur une **architecture coordonnée de trois builders** qui
offre un contrôle d'animation fin, comparable à GSAP. Cette architecture sépare les trois
dimensions de l'animation :

1. **ClassesBuilder** - classes utilitaires pour la mise en page et l'espacement
2. **StyleStringBuilder** - styles en ligne pour un style dynamique
3. **AnimationBuilder** - contrôle de haut niveau des timelines et des machines à états

Chacun de ces trois composants a sa propre responsabilité et travaille avec les autres via des
interfaces soigneusement conçues, couvrant tout, des transitions simples aux machines à états
complexes.

## Philosophie de conception

### Architecture en trois couches

```mermaid
graph TB
    subgraph "Application Layer"
        A[Component]
    end

    subgraph "Builder Layer"
        B1[ClassesBuilder]
        B2[StyleStringBuilder]
        B3[AnimationBuilder]
    end

    subgraph "Engine Layer"
        C1[CSS Variables]
        C2[CSS Transitions]
        C3[requestAnimationFrame]
    end

    subgraph "Render Layer"
        D[DOM]
    end

    A --> B1
    A --> B2
    A --> B3

    B1 --> D
    B2 --> D
    B3 --> D

    B2 --> C1
    B3 --> C3
    B3 --> C2
```

### Séparation des responsabilités

| Builder | Responsabilité principale | Sortie | Cas d'usage |
|---------|-----------|------|----------|
| **ClassesBuilder** | Classes utilitaires statiques | Chaîne de noms de classes | Mise en page, espacement, contrôle de l'affichage |
| **StyleStringBuilder** | Styles CSS dynamiques | Chaîne de styles en ligne | Surcharger les styles globaux, valeurs calculées dynamiquement |
| **AnimationBuilder** | Timelines et machines à états | Fermetures d'animation / mises à jour d'état | Fondu entrant/sortant, mise à l'échelle, suivi de la souris |

## Composants essentiels

### 1. ClassesBuilder - Générateur de classes utilitaires

**Objectif** : générer des noms de classes utilitaires type-safe (par exemple `hi-flex`, `hi-p-4`)

**Fonctionnalités** :
- Vérification de type à la compilation
- Piloté par énumérations pour éviter les fautes de frappe
- Mappage de classes SCSS prédéfini

**API** :
```rust
use hikari_palette::classes::{ClassesBuilder, Display, Flex, Gap};

let classes = ClassesBuilder::new()
    .add(Display::Flex)           // .hi-flex
    .add(Flex::FlexCol)          // .hi-flex-col
    .add(Gap::Gap4)             // .hi-gap-4
    .build();

// Output: "hi-flex hi-flex-col hi-gap-4"
```

### 2. StyleStringBuilder - Générateur de styles dynamiques

**Objectif** : générer des styles en ligne type-safe (avec prise en charge des variables CSS)

**Fonctionnalités** :
- Propriétés CSS type-safe (l'énumération `CssProperty`)
- Conversion automatique des valeurs en pixels (`add_px`)
- Prise en charge des variables CSS
- Sortie compacte (`build_clean`)

**API** :
```rust
use hikari_animation::style::{StyleStringBuilder, CssProperty};

let style = StyleStringBuilder::new()
    .add(CssProperty::Opacity, "var(--hi-dropdown-opacity)")
    .add(CssProperty::Transform, "scale(var(--hi-dropdown-scale))")
    .add(CssProperty::TransformOrigin, "top center")
    .build_clean();

// Output: "opacity:var(--hi-dropdown-opacity);transform:scale(var(--hi-dropdown-scale));transform-origin:top center"
```

### 3. AnimationBuilder - Générateur d'animations de haut niveau

**Objectif** : construction déclarative d'animations avec prise en charge des valeurs dynamiques, des machines à états et des timelines

**Fonctionnalités** :
- Contrôle de plusieurs éléments à la fois
- Calcul à l'exécution des valeurs dynamiques
- Mode machine à états
- Boucle requestAnimationFrame
- Optimisations par debounce et throttling

**API** :
```rust
use hikari_animation::{AnimationBuilder, AnimationContext};
use hikari_animation::style::CssProperty;

// Static styles
AnimationBuilder::new(&elements)
    .add_style("button", CssProperty::Opacity, "0.8")
    .apply_with_transition("300ms", "ease-in-out");

// Dynamic values (mouse following)
AnimationBuilder::new(&elements)
    .add_style_dynamic("button", CssProperty::Transform, |ctx| {
        let x = ctx.mouse_x();
        let y = ctx.mouse_y();
        format!("translate({}px, {}px)", x, y)
    })
    .start_animation_loop();
```

## Comment les builders collaborent

### Mécanisme 1 : Animation pilotée par variables CSS

**Principe** : basculer une classe change les valeurs des variables CSS, et les transitions CSS gèrent l'interpolation automatiquement

```mermaid
sequenceDiagram
    participant C as Component
    participant S as use_signal
    participant M as use_memo
    participant D as DOM

    C->>S: Create is_visible signal
    S->>M: Watch is_visible changes
    M->>M: Generate dynamic class
    Note over M: .hi-dropdown-hidden<br/>or .hi-dropdown-visible
    M->>D: Update class attribute
    D->>D: CSS transition<br/>opacity: 0→1<br/>scale: 0.95→1.0
    Note over D: Handled automatically by the browser<br/>200ms ease-in-out
```

**Exemple d'implémentation** :

```scss
// dropdown.scss
.hi-dropdown-hidden {
  --hi-dropdown-opacity: 0;
  --hi-dropdown-scale: 0.95;
}

.hi-dropdown-visible {
  --hi-dropdown-opacity: 1;
  --hi-dropdown-scale: 1.0;
}
```

```rust
// mod.rs
let dropdown_classes = use_memo(move || {
    let base = ClassesBuilder::new()
        .add(DropdownClass::Dropdown)
        .build();

    if *is_visible.read() {
        format!("{} hi-dropdown-visible", base)
    } else {
        format!("{} hi-dropdown-hidden", base)
    }
});

let content_style = StyleStringBuilder::new()
    .add(CssProperty::Opacity, "var(--hi-dropdown-opacity)")
    .add(CssProperty::Transform, "scale(var(--hi-dropdown-scale))")
    .build_clean();
```

### Mécanisme 2 : Les trois modes d'AnimationBuilder

#### Mode A : Animation statique (unique)

```mermaid
sequenceDiagram
    participant C as Component
    participant A as AnimationBuilder
    participant E as Elements
    participant D as DOM

    C->>A: Create AnimationBuilder
    A->>A: Accumulate actions<br/>(static styles, classes)
    C->>A: Call apply()
    A->>E: Iterate over all elements
    E->>D: Apply styles and classes
    Note over D: Static values take effect immediately
    Note over D: CSS transition handles the animation
```

**Exemple de code** :
```rust
AnimationBuilder::new(&elements)
    .add_style("overlay", CssProperty::Opacity, "0.5")
    .add_style("content", CssProperty::Opacity, "0")
    .add_style("content", CssProperty::Transform, "scale(0.95)")
    .add_class("overlay", "hi-overlay-dimmed")
    .apply_with_transition("200ms", "ease-in-out");
```

#### Mode B : Valeurs dynamiques (calculées à chaque image)

```mermaid
sequenceDiagram
    participant C as Component
    participant A as AnimationBuilder
    participant F as Closure
    participant D as DOM
    participant T as requestAnimationFrame

    C->>A: Create AnimationBuilder
    A->>A: Accumulate dynamic-value actions
    C->>A: Call start_animation_loop()
    A->>F: Create animation loop closure
    F->>T: Register callback
    loop Every frame
        T->>F: Call closure
        F->>F: Compute dynamic values<br/>Access AnimationContext
        Note over F: Read mouse position,<br/>time delta, etc.
        F->>D: Update DOM styles
        F->>T: Request next frame
    end
    Note over A: Return stop function
```

**Exemple de code** :
```rust
AnimationBuilder::new(&elements)
    .add_style_dynamic("button", CssProperty::Transform, |ctx| {
        let x = ctx.mouse_x();
        let y = ctx.mouse_y();
        format!("translate({}px, {}px)", x, y)
    })
    .add_style_dynamic("glow", CssProperty::BoxShadow, |ctx| {
        let time = ctx.elapsed_ms() / 1000.0;
        let hue = (time * 60.0) % 360.0;
        format!("0 0 12px hsla({}, 70%, 50%, 0.5)", hue)
    })
    .start_animation_loop();
```

#### Mode C : Machine à états (avec variables d'état)

```mermaid
sequenceDiagram
    participant S as AnimationState
    participant A as AnimationBuilder
    participant F as Closure
    participant D as DOM
    participant T as requestAnimationFrame

    A->>S: Create state container
    Note over S: angle: 0.0<br/>direction: 1
    A->>A: Accumulate stateful actions
    C->>A: Call start_animation_loop()
    A->>F: Create animation loop
    loop Every frame
        T->>F: Call closure
        F->>F: Read state (read)
        Note over F: Compute new value<br/>Update state (write)
        F->>D: Apply styles
        F->>T: Request next frame
    end
```

**Exemple de code** :
```rust
let mut state = AnimationState::new();
state.set_f64("angle", 0.0);
state.set_i32("direction", 1);

AnimationBuilder::new_with_state(&elements, state)
    .add_stateful_style("background", CssProperty::BackgroundPosition, |ctx, state| {
        // Update angle
        let delta = ctx.delta_seconds() * 60.0;
        state.add_f64("angle", delta);

        // Read angle and compute position
        let angle = state.get_f64("angle", 0.0);
        let x = 50.0 + 10.0 * angle.cos();
        let y = 50.0 + 10.0 * angle.sin();

        format!("{:.1}% {:.1}%", x, y)
    })
    .start_animation_loop();
```

### Mécanisme 3 : Optimisations par debounce et throttling

```mermaid
sequenceDiagram
    participant T as Timeline
    participant R as requestAnimationFrame
    participant C as Closure
    participant D as DOM

    Note over T,D: Target: 60fps (~16.67ms)
    loop On each trigger
        R->>C: Execute closure
        C->>C: Compute time_since_last_update
        alt Update interval < 16.67ms
            C->>C: Skip this frame<br/>(throttled)
            C->>R: Request next frame
        else Update interval >= 16.67ms
            C->>D: Update DOM styles
            C->>C: Record last update time
            C->>R: Request next frame
        end
    end
```

**Implémentation de l'optimisation de performance** :
```rust
const THROTTLE_MS: f64 = 16.67; // ~60fps

let animation_closure = Closure::wrap(Box::new(move || {
    let current_time = window.performance().map(|p| p.now()).unwrap_or(0.0);
    let time_since_last_update = current_time - previous_time;

    // Throttle: update only after enough time has passed
    if time_since_last_update < THROTTLE_MS {
        // Skip this frame
        return;
    }

    // Update DOM
    update_dom_styles();

    // Record the time
    previous_time = current_time;
}));

window.request_animation_frame(&animation_closure)?;
```

### Mécanisme 4 : Mise en cache des valeurs pour éviter les mises à jour DOM inutiles

```mermaid
sequenceDiagram
    participant C as cached_values
    participant F as Closure
    participant D as DOM

    Note over C: HashMap<element_name,<br/>HashMap<property, value>>

    loop Every frame
        F->>F: Compute new value
        alt Value unchanged
            F->>C: Check cache
            C-->>F: Same value
            Note over F: Skip DOM update
        else Value changed
            F->>D: Update DOM styles
            F->>C: Update cache
        end
    end
```

**Exemple d'implémentation** :
```rust
let cached_values: Rc<RefCell<HashMap<String, HashMap<CssProperty, String>>>> =
    Rc::new(RefCell::new(HashMap::new()));

// Inside the animation loop
let new_value = compute_value(&ctx, &mut state);
let element_cache = cached_values.borrow();
let cached = element_cache.get(element_name)?.get(property);

if cached.as_ref() != Some(&new_value) {
    // Update the DOM only if the value actually changed
    element.style().set_property(property.as_str(), &new_value);
    element_cache.borrow_mut()
        .entry(element_name.to_string())
        .or_insert_with(HashMap::new)
        .insert(property, new_value);
}
```

## Flux de travail complet

### Scénario : Animation de fondu d'un menu déroulant

```mermaid
sequenceDiagram
    participant U as User
    participant C as Component
    participant S as Signal System
    participant M as use_memo
    participant D as DOM
    participant B as CSS Engine

    U->>C: Trigger Dropdown open
    C->>S: is_visible.set(false)
    Note over S: Initial state

    C->>D: Render element
    Note over D: class="hi-dropdown hi-dropdown-hidden"<br/>style="opacity:var(--hi-dropdown-opacity);..."

    D->>B: Apply CSS rules
    Note over B: .hi-dropdown-hidden {<br/>  --hi-dropdown-opacity: 0;<br/>  --hi-dropdown-scale: 0.95;<br/>}

    C->>C: use_effect executes
    C->>C: Register requestAnimationFrame

    Note over D: Frame 1
    D->>S: Callback fires
    S->>S: is_visible.set(true)
    Note over S: State update

    S->>M: Notify use_memo
    M->>M: Recompute class
    Note over M: is_visible=true<br/>→ .hi-dropdown-visible

    M->>D: Update class attribute
    D->>D: class="hi-dropdown hi-dropdown-visible"

    D->>B: CSS variable values change
    Note over B: .hi-dropdown-visible {<br/>  --hi-dropdown-opacity: 1;<br/>  --hi-dropdown-scale: 1.0;<br/>}

    B->>B: CSS transition runs
    Note over B: opacity: 0 → 1<br/>scale: 0.95 → 1.0<br/>duration: 200ms<br/>easing: ease-in-out

    Note over D: Frame 2-N
    B-->>U: Animation complete
```

### Scénario : Animation de machine à états complexe (arrière-plan rotatif)

```mermaid
sequenceDiagram
    participant S as AnimationState
    participant A as AnimationBuilder
    participant C as Closure
    participant T as RAF
    participant D as DOM

    Note over S: Initial state<br/>angle: 0.0

    A->>A: Accumulate stateful actions
    A->>A: start_animation_loop()

    Note over C: Register animation loop

    loop Frame 1
        T->>C: Call closure
        C->>S: state.read()
        Note over S: angle: 0.0

        C->>C: Compute delta_time
        Note over C: 16.67ms → 0.01667s

        C->>C: Compute new angle
        Note over C: 0.0 + 0.01667 * 60 = 1.0

        C->>S: state.write()
        Note over S: angle: 1.0

        C->>D: Update background-position
        Note over D: 51.7% 50.0%

        C->>T: requestAnimationFrame
    end

    loop Frame 2
        T->>C: Call closure
        C->>S: state.read()
        Note over S: angle: 1.0

        C->>C: Compute delta_time
        Note over C: 0.01667s

        C->>C: Compute new angle
        Note over C: 1.0 + 1.0 = 2.0

        C->>D: Update background-position
        Note over D: 52.5% 50.0%
    end

    Note over C: Keeps running...<br/>Each frame is computed incrementally<br/>from the previous frame, with no accumulated error
```

## Optimisations de performance

### 1. Throttling

**Principe** : limiter la fréquence de mise à jour pour éviter les opérations DOM inutiles

```
Target frame rate: 60fps
Minimum interval: 16.67ms
Actual update: only when time_since_last_update >= 16.67ms
```

**Effets** :
- Moins de repeintes (reflows)
- Consommation CPU réduite
- Expérience visuelle fluide

### 2. Mise en cache des valeurs

**Principe** : comparer l'ancienne et la nouvelle valeur et ne mettre à jour le DOM que lorsque la valeur change

```
Compute every frame → Check cache → Value changed? → Update DOM → Update cache
                                    ↓ Same value
                                      Skip
```

**Effets** :
- Éviter les opérations DOM redondantes
- Réduire les reflows du navigateur
- Améliorer les performances de l'animation

### 3. Variables CSS

**Principe** : basculer des classes pour changer les variables CSS, en laissant le moteur CSS du navigateur gérer la transition

```
.hi-dropdown-hidden → --hi-dropdown-opacity: 0
.hi-dropdown-visible → --hi-dropdown-opacity: 1
```

**Effets** :
- Les transitions CSS sont accélérées par le GPU
- Aucune boucle d'animation JavaScript requise
- Surcharge de performance minime

## Exemples d'utilisation

### Exemple 1 : Fondu entrant/sortant (mode variable CSS)

```rust
let is_visible = use_signal(|| false);

use_effect(move || {
    if *is_visible.read() {
        let _ = web_sys::window()
            .unwrap()
            .request_animation_frame(Closure::once_into_js(move || {
                // Start the animation on the next frame
            }));
    }
});

let classes = use_memo(move || {
    format!("hi-dropdown {}", if *is_visible.read() {
        "hi-dropdown-visible"
    } else {
        "hi-dropdown-hidden"
    }
});

let style = StyleStringBuilder::new()
    .add(CssProperty::Opacity, "var(--hi-dropdown-opacity)")
    .add(CssProperty::Transform, "scale(var(--hi-dropdown-scale))")
    .build_clean();
```

```scss
.hi-dropdown-hidden {
  --hi-dropdown-opacity: 0;
  --hi-dropdown-scale: 0.95;
}

.hi-dropdown-visible {
  --hi-dropdown-opacity: 1;
  --hi-dropdown-scale: 1.0;
}
```

### Exemple 2 : Suivi de la souris (mode valeur dynamique)

```rust
let mut elements = HashMap::new();
elements.insert("button", button_element);

AnimationBuilder::new(&elements)
    .add_style_dynamic("button", CssProperty::Transform, |ctx| {
        let x = ctx.mouse_x();
        let y = ctx.mouse_y();
        format!("translate({}px, {}px)", x, y)
    })
    .start_animation_loop();
```

### Exemple 3 : Dégradé rotatif (mode machine à états)

```rust
let mut state = AnimationState::new();
state.set_f64("angle", 0.0);

AnimationBuilder::new_with_state(&elements, state)
    .add_stateful_style("background", CssProperty::BackgroundPosition, |ctx, state| {
        let delta = ctx.delta_seconds() * 60.0; // 60 degrees per second
        state.add_f64("angle", delta);

        let angle = state.get_f64("angle", 0.0);
        let x = 50.0 + 10.0 * angle.cos();
        let y = 50.0 + 10.0 * angle.sin();

        format!("{:.1}% {:.1}%", x, y)
    })
    .start_animation_loop();
```

### Exemple 4 : Combiner les builders

```rust
// 1. ClassesBuilder generates the base layout
let base_classes = ClassesBuilder::new()
    .add(Display::Flex)
    .add(Flex::FlexCol)
    .add(Gap::Gap4)
    .build();

// 2. StyleStringBuilder adds dynamic styles
let style = StyleStringBuilder::new()
    .add(CssProperty::Opacity, "var(--hi-dropdown-opacity)")
    .add(CssProperty::Transform, "scale(var(--hi-dropdown-scale))")
    .build_clean();

// 3. use_memo switches the class dynamically
let full_classes = use_memo(move || {
    format!("{} {}", base_classes, if *is_visible.read() {
        "hi-dropdown-visible"
    } else {
        "hi-dropdown-hidden"
    })
});

// 4. Render
rsx! {
    div {
        class: "{full_classes}",
        style: "{style}",
        "Content"
    }
}
```

## Résumé

La coordination des trois builders du système d'animation de Hikari offre :

1. **Séparation des responsabilités** : chaque Builder possède un domaine précis
2. **Sécurité de type** : vérification à la compilation sans surcoût à l'exécution
3. **Optimisations de performance** : throttling, mise en cache et variables CSS
4. **Flexibilité** : couverture complète, des transitions simples aux machines à états complexes

Cette architecture garde le code concis tout en offrant un contrôle fin de niveau GSAP, ce qui en
fait une solution élégante pour l'animation front-end moderne.
