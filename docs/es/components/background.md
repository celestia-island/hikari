---
title: Background Fondo
icon: paintbrush-vertical
component:
  layer: layer2
  group: motion
  order: 210
  rust: Background
---

# Background Fondo

`Background` es la capa de degradado a pantalla completa del crate de Rust: un `div.hk-background` fijado a la ventana detrás de todo el contenido, que pinta un degradado radial cuyo centro va a la deriva y cuyos dos colores respiran. En el navegador un bucle de animación reescribe cada fotograma las propiedades personalizadas del degradado; fuera de él renderiza una capa fija vacía con el degradado de reserva de la hoja.

Esta página documenta una **superficie de migración heredada**. `Background` se asentó en el crate de Rust antes de que existieran las páginas de componentes, y el sistema de diseño no tiene una réplica en Vue para él: `packages/vue/src` no incluye ningún `HkBackground`, así que nada en el barrel de Vue exporta uno. Está documentado para que un host que ya lo monta siga funcionando y para que un reemplazo tenga un contrato explicitado; trate su forma como congelada, no como el patrón de la casa para el cromo de página.

- **No acepta ninguna prop visual**: el único campo es `children`, y los renderiza **dentro** de la capa fija, no detrás de ellos. Todo lo visual viene del tema y del bucle de animación del navegador.
- Es un fondo ambiental, no una tarjeta ni un panel: nada en él es interactivo, y está en `z-index: -1` con `pointer-events: none` para que nunca pueda recibir un clic.
- El otro efecto ambiental exclusivo de Rust es [Glow](./glow.md): un foco alrededor de un hijo en lugar de un campo a toda página.

## Importación

```rust
use hikari_components::*;          // Background, BackgroundComponent
use hikari_components::prelude::*; // BackgroundProps, rsx!, VNode
```

`Background` es una función simple, `Background(BackgroundProps { … })`; dentro de `rsx!` el único campo puede omitirse (`children` tiene como valor predeterminado un elemento vacío). `BackgroundProps` está en el prelude, así que el nombre de la estructura y la forma de elemento son todo lo que necesita una página.

## La capa y sus hijos

El componente construye un solo nodo: `div.hk-background` con `children` dentro. Eso es todo el renderizado en ambas compilaciones: la parte exclusiva del navegador es un efecto secundario, no marcado.

`children` merece su propia advertencia. La hoja hace que la capa sea `position: fixed` en todos los bordes, con `z-index: -1` y `pointer-events: none`, así que lo que se pase como hijo se pinta **dentro de una caja que deja pasar los clics y que está detrás de todo**: un control real puesto ahí es incomodable en un navegador aunque se renderice perfectamente en una instantánea. En la práctica el campo se usa vacío o con decoraciones destinadas a ser inertes.

El degradado estático es la reserva de la propia hoja: un degradado radial centrado en `--bg-center-x` / `--bg-center-y` (predeterminado `50%` / `50%`) entre `--bg-color-1` (predeterminado un gris claro) y `--bg-color-2` (predeterminado un rosa pálido), con una transición `ease-out` de `0.1s` en `background`.

```hikari rust
rsx! {
    Background {
        children: rsx! {
            div { style: "position:relative;z-index:1;padding:24px",
                h1 { "Celestia" }
                p { "Content in front of the fixed gradient layer." }
            }
        },
    }
}
```

La instantánea es el estado de **reserva** de la hoja: la capa fija sin propiedades personalizadas en línea, porque el bucle de animación que las escribe solo existe en el navegador. Ese es el fotograma fijo honesto: el degradado que ve un lector antes de que se haya ejecutado ningún fotograma, y el mismo degradado que ve un host en un destino sin reloj.

## Qué hace la compilación del navegador por fotograma

En `wasm32-unknown-unknown` el componente registra un efecto que inicia un bucle `requestAnimationFrame`, y el bucle reescribe cuatro propiedades personalizadas en la capa cada fotograma:

- `--bg-center-x` / `--bg-center-y`: el centro del degradado, que recorre un círculo de radio 20% alrededor del centro con un **periodo de 60 segundos**;
- `--bg-color-1` / `--bg-color-2`: dos colores cuya saturación y luminosidad se modulan con un seno en un ciclo de **4 segundos** (±5%), el «respiro».

Los dos colores se eligen del tema de la página leyendo `data-theme` en el `.hk-theme-provider` más cercano; sin proveedor (o sin el atributo) se usa la paleta predeterminada: tonos claros para el tema por defecto y un par tinta-índigo oscuro para `tairitsu`. Los colores del degradado se definen en línea dentro del bucle a propósito, para que el componente no dependa de ninguna colección de colores.

Dos propiedades de este bucle importan a un host:

- **Encuentra la capa por clase, no por handle.** El bucle busca en el documento `.<background class>` y anima la **primera** coincidencia. Por lo tanto, dos instancias de `Background` en una página manejan y animan el mismo elemento, no dos.
- **El bucle es por montaje, y su limpieza no se conserva.** El efecto construye un cierre de parada que la función de fotograma consulta al principio de cada fotograma, pero nada lo llama al desmontar, así que el bucle sigue corriendo hasta que la capa que encontró sale del documento.
- **Los colores se saltan el registro de temas.** `BackgroundComponent` implementa `StyledComponent` como cualquier otro espejo, pero el bucle nunca pasa por un contexto de tema: vuelve a leer `data-theme` del DOM cada fotograma y recurre a la paleta predeterminada cuando no encuentra ninguno.

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        Background {}
        div { style: "position:relative;z-index:1;padding:16px",
            p { "The layer above carries no content; the loop paints it." }
        }
    }
}
```

Un `Background` **vacío** es la llamada normal, y el fotograma fijo muestra exactamente lo que aporta: la clase `hk-background`, la caja fija y el degradado de reserva. La deriva del centro y el respiro de los colores son escrituras fotograma a fotograma que una instantánea no realiza: una instantánea es una foto fija, y todo el comportamiento visible de este componente es movimiento.

## Por qué es heredado, y qué usar en su lugar

- **Lo visual vive en JavaScript.** El color, la posición y el respiro son escrituras en línea por fotograma de un bucle solo de wasm; un renderizado del servidor, un destino nativo o una instantánea solo obtienen el degradado de reserva. Un reemplazo debería lograr el mismo efecto solo con CSS (un par de `@keyframes` sobre propiedades personalizadas), para que todos los destinos coincidan.
- **Posee todo el documento.** `position: fixed` con `z-index: -1` es una decisión de página, no de componente, y es invisible para cualquier host que ya pinte su propio fondo. Si el shell de la página posee el telón de fondo, no añada una segunda capa debajo.
- **El movimiento no tiene opt-out.** No hay ninguna regla `prefers-reduced-motion` ni de conmutación de animaciones en la hoja, y el bucle corre incondicionalmente en el navegador; véase la sección de accesibilidad.
- **Para un telón de fondo estático** use el propio color de superficie del shell de la página o un degradado CSS en la hoja de estilos del host. Este componente no compra nada que no den tres líneas de CSS, y cuesta un temporizador por fotograma.

<!-- api:start -->
## API

### Rust

**Propiedades** — `Background`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## Accesibilidad

- La capa **no** está en el árbol de accesibilidad de forma significativa: no tiene texto propio, ni rol, ni nombre, y su único contenido es lo que el host ponga en `children`. No ponga información dentro de ella.
- `pointer-events: none` y `z-index: -1` la mantienen fuera del camino de todos los controles, así que no añade objetivo de puntero propio. Eso trae dos advertencias: el contenido hijo hereda el paso de clics salvo que vuelva a habilitar `pointer-events` por sí mismo, y los hijos conservan sus paradas de tabulación aunque estén detrás de la página, así que un control colocado en `children` no es clicable en ningún sitio y sigue siendo enfocable, que es lo peor de ambos mundos.
- **El degradado es movimiento continuo sin opción de movimiento reducido.** La hoja no declara ninguna regla `prefers-reduced-motion` y el bucle corre independientemente de la preferencia, así que un lector que pidió movimiento reducido sigue recibiendo el centro a la deriva y los colores que respiran. Si eso importa en la superficie que está publicando, ponga una regla `@media (prefers-reduced-motion: reduce)` en la hoja de estilos del host que fije `--bg-center-x` / `--bg-center-y` (y acepte que el bucle seguirá escribiéndolas), o no monte el componente.
- El color es el único canal que aporta el telón de fondo, y no transporta estado: el tinte no anuncia ni implica nada.

## Componentes relacionados

- [Glow](./glow.md) — el otro efecto ambiental exclusivo de Rust, un foco alrededor de un único hijo.
- [Crossfade](./crossfade.md) — el intercambio de opacidad espejado en Rust, para cambios de contenido y no para un telón de fondo.
- [PaneHolder](./pane-holder.md) — un panel que se mantiene montado con una revelación declarada en la hoja, el patrón espejado para un fondo que persiste.
- [ListTransition](./list-transition.md) — la coreografía de lista espejada, si lo que parece ambiente son en realidad filas cambiando.
