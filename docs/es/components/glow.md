---
title: Resplandor
icon: sun-dim
component:
  layer: layer2
  group: motion
  order: 200
  rust: Glow
---

# Glow Resplandor

`Glow` es el envoltorio de foco del crate de Rust: un `div.hk-glow-wrapper` que pinta un foco radial detrás y alrededor de sus hijos, sigue al puntero dentro de sí mismo y eleva su intensidad al pasar por encima, al pulsar y al enfocar. En el navegador lo gobierna una máquina de estados de interacción por objetivo; fuera de uno renderiza el envoltorio y nada más.

Esta página documenta un **componente nativo del crate de Rust (el original anterior al espejo)**. `Glow` nació en el crate de Rust antes de que existieran las páginas de componentes, y todavía hoy se compone dentro de componentes vivos: el `Menu` vivo envuelve en él los títulos de sus elementos y de sus submenús, y el `Sidebar` vivo pinta con él las cabeceras de sus secciones y de sus elementos. El sistema de diseño no tiene una réplica en Vue para él: `packages/vue/src` no incluye ningún `HkGlow`, así que nada en el barrel de Vue exporta uno y el espejo de hoja de estilos compartida que describen las demás páginas de este estante no tiene contraparte aquí. Está documentado para que esos llamadores y un host de Rust que ya envuelve botones y campos en él sigan funcionando; trate su forma como congelada, y que las nuevas superficies no la tomen como el patrón de la casa para nuevo énfasis.

- Para trabajo nuevo, exprese el énfasis con los componentes que poseen el estado y el color directamente: una variante de `Button`, un `Badge`, el borde de una `Card`. Un resplandor que sigue al puntero es decoración **encima de** un control que ya debe ser legible sin él.
- El envoltorio no es un botón: envuelve uno. La semántica de teclado y de puntero sigue perteneciendo por completo al hijo, y la respuesta visual que este componente añade al hover no tiene equivalente de teclado propio más allá del estado de foco de abajo.
- Un resplandor que funciona por sí solo (una marca «en vivo» o «de atención») es para lo que sirve `preset`; un énfasis estático que nunca se anima no necesita este componente en absoluto.

## Importación

```rust
use hikari_components::*;          // Glow, GlowBlur, GlowColor, GlowIntensity, GlowPreset
use hikari_components::prelude::*; // GlowProps, rsx!, VNode
```

`Glow` es una función simple, `Glow(GlowProps { … })`; dentro de `rsx!` toda prop puede omitirse: `blur` vale `GlowBlur::Medium` por defecto, `color` `GlowColor::Ghost`, `intensity` `GlowIntensity::Soft`, `preset` `GlowPreset::None`, `transition_duration` `"100"` y `class` `""`. `GlowProps` está en el prelude; los cuatro enums no, pero un valor de enum escrito dentro de `rsx!` no necesita importación alguna.

El crate también reexporta este componente bajo tres alias para código más antiguo: `Acrylic` (el componente), `AcrylicBlur` (`GlowBlur`) y `AcrylicMode` (`GlowColor`). Son los mismos elementos, así que una página puede ver una u otra grafía.

## Desenfoque, color e intensidad

Tres ejes de clase y un color en línea:

- `blur` — `None` / `Light` / `Medium` / `Heavy`, escritos como `hk-glow-blur-none` … `hk-glow-blur-heavy`. Ninguna regla de `glow.scss` apunta a esas cuatro clases, así que hoy no pintan nada; la dispersión la aportan las clases de intensidad.
- `intensity` — `Dim` / `Soft` / `Bright`, escritos como `hk-glow-dim` / `-soft` / `-bright`; fijan la opacidad base y la extensión del foco (`0.15` / `0.30` / `0.50` con extensiones `2.4` / `1.6` / `1.3`).
- `color` — la tinta del foco, resuelta a una propiedad personalizada, como referencias a variables CSS (`--hi-glow-button-primary`, …; `Ghost` recurre a `--hi-ghost-glow`). La hoja consume el valor como `--hi-glow-color` y **solo** existe en la compilación del navegador.

`block` cambia el envoltorio de la forma inline-flex a `hk-glow-wrapper-block` (una columna a todo el ancho, para tarjetas y paneles), `class` se añade en crudo después de las clases de paleta, y `transition_duration` es una cadena renderizada tal cual.

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center",
        Glow {
            blur: GlowBlur::Medium,
            intensity: GlowIntensity::Soft,
            children: rsx! { button { "Save" } },
        }
        Glow {
            blur: GlowBlur::Heavy,
            color: GlowColor::Primary,
            intensity: GlowIntensity::Bright,
            children: rsx! { button { "Publish" } },
        }
        Glow {
            blur: GlowBlur::None,
            color: GlowColor::Danger,
            intensity: GlowIntensity::Dim,
            children: rsx! { button { "Delete" } },
        }
    }
}
```

Esas tres instantáneas solo difieren en sus listas de clases; el foco en sí es invisible en las tres. El envoltorio pinta su resplandor mediante un pseudo-elemento `::before` cuya opacidad es `calc(var(--glow-base-opacity, 1) * var(--glow-intensity-scale))`, y **ninguna regla de la hoja da a `--glow-intensity-scale` un valor predeterminado distinto de cero**: el envoltorio declara `0`, y solo el código de interacción (o una clase de preset con sus propios keyframes) lo eleva. Las clases de color, desenfoque e intensidad están todas en el fotograma fijo, pero nada está encendido hasta que algo se anima: renderizados en un Chrome sin interfaz y sin interacción, los tres envoltorios de arriba muestran cada uno un botón desnudo (`Save`, `Publish`, `Delete`) y ningún foco.

## La mitad solo del navegador: seguimiento del puntero y presets

El envoltorio se renderiza de forma distinta según la compilación. En el navegador (`wasm32`) escribe un estilo en línea inicial —`--glow-x: 50%`, `--glow-y: 50%`, el color, `--glow-intensity-scale: 0`, `--glow-spread-scale: 1.0`— y adjunta cinco manejadores de ratón que mueven el foco a la posición del puntero y gobiernan la intensidad: `0.5` al entrar, `1.0` al pulsar, `0` al salir, y una restauración desde el estado de interacción al soltar. En cualquier otro destino (renderizado del servidor, un shell nativo, la instantánea de la documentación) renderiza el `div.hk-glow-wrapper` desnudo sin estilo en línea y sin manejadores.

`active_intensity` se declara en la estructura de props pero **el componente nunca la lee**: los objetivos por estado de la máquina de estados están cableados en la compilación del navegador. Un host que necesite una intensidad activa distinta no tiene hoy prop para ello.

`preset` añade una animación continua como clase en el envoltorio:

- `Pulse`: un latido de 2 s entre intensidad `0.5` y `1.0`;
- `Breathe`: una variación lenta de 4 s entre `0.3` y `1.0`;
- `Shimmer`: un punto de luz de 3 s que recorre el elemento.

Los tres **se pausan mientras el puntero está sobre el elemento** (`:has(:hover)` / `:has(:active)` en el envoltorio), así que el preset nunca compite con la intensidad gobernada por el puntero. `GlowPreset::None` es el valor predeterminado y no escribe ninguna clase.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:360px",
        Glow {
            preset: GlowPreset::Pulse,
            color: GlowColor::Success,
            children: rsx! { button { "Sync now" } },
        }
        Glow {
            preset: GlowPreset::Shimmer,
            blur: GlowBlur::Light,
            children: rsx! { span { "Rendering…" } },
        }
    }
}
```

La clase del preset está en la lista de clases (`pulse` / `shimmer`, escritas en crudo por el componente) y los keyframes están en la hoja, así que el fotograma fijo es la animación congelada en su primer fotograma: el keyframe `0%`, donde `pulse` está a media intensidad y `breathe` por debajo de un tercio. Esa es la imagen honesta de una instantánea: las clases y los keyframes están todos ahí, y el barrido entre los keyframes no.

## Por qué sigue siendo nativo del crate de Rust, y qué hacer en su lugar

Lo que significa seguir siendo nativo del crate de Rust, en una lista:

- **Lo visual está repartido por una ruta de código solo de wasm.** El color del foco (un `--hi-glow-color` en línea), su posición de puntero y su intensidad los escribe la compilación `wasm32`. Cualquier otro destino renderiza la lista de clases del envoltorio y nada más, así que una página renderizada por el servidor, un incrustado nativo o una instantánea de la documentación obtienen el envoltorio del efecto en lugar del efecto. Cualquier reemplazo tiene que mantener el énfasis en CSS.
- **El estado es del hijo, no del envoltorio.** La intensidad la gobiernan eventos de ratón en el envoltorio. La hoja rodeaba al hijo a propósito: dentro de un envoltorio de resplandor quitaba el `translateY` de hover del botón y su sombra de caja `focus-visible` / `active` — pero esas reglas apuntaban a `.hk-button`, un prefijo que el botón ya no emite (`hk-btn` es el vivo), así que no coincidían con nada y se eliminaron. El énfasis implementado neutralizando la respuesta propia del hijo pertenece a las variantes del hijo.
- **`transition_duration` no tiene contrapartida en CSS.** Se transporta en la estructura de props pero no lo consume nada de la hoja, cuyas transiciones están fijadas en `100ms`; un host que pase un valor mayor sigue obteniendo `100ms`.
- **Para un énfasis permanente** use la variante de `Button` o la propia superficie de la tarjeta. **Para una marca en vivo** (una sincronización en curso, un socket conectado) use el punto pulsante propio de un componente de estado en lugar de un resplandor alrededor de un control, para que el estado esté también en el DOM para la tecnología de asistencia.

<!-- api:start -->
## API

### Rust

**Propiedades** — `Glow`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `children` | `Element` | `(empty)` | — |
| `blur` | `GlowBlur` | `GlowBlur::Medium` | — |
| `color` | `GlowColor` | `GlowColor::Ghost` | — |
| `intensity` | `GlowIntensity` | `GlowIntensity::Soft` | — |
| `active_intensity` | `Option<GlowIntensity>` | `None` | — |
| `preset` | `GlowPreset` | `GlowPreset::None` | — |
| `class` | `String` | `""` | — |
| `block` | `bool` | `false` | — |
| `transition_duration` | `String` | `"100".to_string()` | — |

<!-- api:end -->

## Accesibilidad

- El resplandor es **decoración y nada más**: `::before` con `pointer-events: none`, sin texto, sin rol, sin atributo de estado, sin `aria-*`. Nada se anuncia, y nada depende de él: un lector que no puede ver el foco no pierde información.
- El foco lo maneja el **hijo**, no el envoltorio: la hoja nunca suprimió la sombra de caja `focus-visible` del botón hijo -- la regla apuntaba al prefijo retirado `.hk-button` y no coincidía con nada --, así que el botón conserva su propio anillo de foco. Verifique la visibilidad del foco en cualquier control que envuelva; un contorno `focus-visible` que el propio `overflow: visible` del resplandor acabe cubriendo es una regresión real.
- El hover y la pulsación elevan la intensidad, y ninguno tiene equivalente de teclado: la interacción es solo de puntero por construcción. Nunca haga de «pasar por encima del resplandor» la única forma de revelar información.
- Los presets se animan continuamente y solo se pausan al pasar por encima o al pulsar: **no hay ninguna regla `prefers-reduced-motion` en la hoja para los presets**. Un host que publique `Pulse` / `Breathe` / `Shimmer` en un entorno de movimiento reducido debe suprimir la clase él mismo.
- Los tres presets son animaciones continuas sobre un envoltorio alrededor de un control; un usuario de lector de pantalla no se ve afectado, pero sí un lector con sensibilidad vestibular, y por eso importa la opción de desactivarlas de arriba.

## Componentes relacionados

- [Crossfade](./crossfade.md) — el intercambio de opacidad espejado en Rust, si un fundido tipo resplandor trata en realidad de cambiar contenido.
- [PaneHolder](./pane-holder.md) — la animación de revelado espejada en un contenedor cuya instancia persiste.
- [ListTransition](./list-transition.md) — la coreografía de lista espejada, para filas en lugar de un único control resaltado.
