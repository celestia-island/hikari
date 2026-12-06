---
title: Barra de acciones
icon: bolt
component:
  layer: layer3
  group: page-scaffold
  order: 430
  vue: HkActionBar
  rust: ActionBar
---

# ActionBar Barra de acciones

`HkActionBar` es el componente más pequeño de la biblioteca y el que menos opinión tiene: renderiza **un** `div.hk-action-bar` que lleva un `gap` en línea y el slot predeterminado, y nada más. Existe para que una fila de acciones tenga un gancho de clase estable y una canaleta compartida sin que cada host reinvente un contenedor flex: los botones de dentro son suyos, y el espaciado entre ellos es la única prop del componente.

Todo el componente de Vue son quince líneas y todo el espejo de Rust es un único nodo `rsx!`; no hay estado, ni emit, ni variante, ni hoja de estilos. Ese es el propósito: la barra no tiene hoja y no añade CSS, `hk-action-bar` es un gancho de clase para los estilos del host, y la única afirmación visual que hace el componente es `gap`.

- Una barra de botones que **aparece al pasar por encima** de una fila es `HoverRevealAction`; una barra que vive en la cabecera de una tarjeta es el slot `actions` de `SectionCard`.
- El grupo de acciones a nivel de página con slots, orden y un renderizador es `useActionBar` más `ActionBarRenderer`: un sistema guiado por composable, no este contenedor.
- Un único dock flotante sobre un lienzo es `DockBar`; un pie de luces de estado es [ConnectionStatus](./connection-status.md).

## Importación

```tsx
import { HkActionBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ActionBarProps
use hikari_components::prelude::*; // rsx!, VNode
use hikari_components::theme::ActionBar; // the component fn itself
```

El lado de Vue exporta el componente con dos grafías desde el barrel —`HkActionBar` y el alias heredado `HActionBar`—, así que cualquiera de los dos nombres tipifica. El lado de Rust es el incómodo: `ActionBar` vive bajo `theme::` y **no** se reexporta en la raíz del crate, así que el nombre del bloque del componente no está en el alcance solo con `use hikari_components::*`. Dentro de un bloque `rsx!` la solución es un `use` de alcance de bloque antes de la llamada, exactamente como está escrito en el fence de Rust de cada ejemplo de esta página:

```rust
use hikari_components::theme::ActionBar;
rsx! { ActionBar { gap: "0.75rem".to_string(), children: rsx! { } } }
```

`ActionBarProps` **sí** está en el prelude, así que solo la función se esconde tras `theme::`. Esa asimetría merece conocerse antes de que le cueste una compilación: `use hikari_components::theme::ActionBar;` resuelve el componente, mientras `ActionBarProps` sigue viniendo del prelude. (Verificado en este worktree: la forma del fence de arriba compila con `docs_fences.py check-rust`; escribir `theme::ActionBar { … }` como bloque de componente no lo hace: `rsx!` toma un identificador pelado como etiqueta.)

## La barra y su hueco

`gap` es un `String` en ambos lados con el mismo valor predeterminado, `"0.5rem"`, y se escribe **tal cual** en el estilo en línea del elemento: `gap:{gap}`, sin validación y sin coerción de unidades. Así que `gap: "1.5rem"`, `gap: "12px"` y `gap: "var(--space-8)"` funcionan todos (una propiedad personalizada de CSS es un valor de hueco válido), y un valor que el navegador no entiende se descarta exactamente como lo haría en un atributo style escrito a mano.

La barra **no** fija `display` por sí misma: el estilo en línea del componente es el `gap` y nada más, y no existe ninguna regla `hk-action-bar` en el árbol de Vue ni en el espejo incluido. Así que el elemento es un bloque simple hasta que *alguien* lo estilice: con dos botones dentro, se apilan verticalmente bajo la disposición de bloque predeterminada, y solo una regla del host (o un consumidor que envuelva la barra en su propio cromo) produce una fila. No dé por hecho que «barra» significa «fila» solo por el componente; añada su propia clase cuando necesite una.

```hikari tsx
import { HkActionBar, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };

export default () => (
  <div style={frame}>
    <HkActionBar>
      <HkButton variant="secondary">Cancel</HkButton>
      <HkButton variant="primary">Save</HkButton>
    </HkActionBar>
  </div>
);
```

```hikari rust
use hikari_components::theme::ActionBar;
rsx! {
    div { style: "width:420px",
        ActionBar {
            gap: "0.75rem".to_string(),
            children: rsx! {
                button { "Cancel" }
                button { "Save" }
            },
        }
    }
}
```

La tarjeta TSX usa botones reales de la biblioteca; la tarjeta de Rust usa elementos `<button>` simples porque esta página trata del contenedor, y el marcado de ejemplo del propio espejo se queda en el nivel del contenedor. Lo que importa es la parte compartida: ambas tarjetas son un `.hk-action-bar` con un `gap:0.75rem` en línea y dos hijos dentro.

## Una prop, y la regla de paso directo

`gap` es la única prop declarada en cualquiera de los dos lados, y el `children: Element` de Rust no tiene valor predeterminado: un `children` omitido entra en pánico con `` `children` is required but was not provided `` en lugar de renderizar una barra vacía. En el lado de Vue el slot predeterminado es opcional y un slot vacío renderiza un div `.hk-action-bar` vacío con el hueco todavía aplicado, que es una fila inofensiva de altura cero.

Como el componente no declara nada más, **todo otro atributo cae (fallthrough)**: `class`, `id`, `role`, `aria-label`, `data-*` y escuchas de eventos recaen intactos en el div raíz. Esa es la vía de escape prevista para este componente: la barra deliberadamente no incluye hoja de estilos, así que tematizar y nombrar es tarea del host y el fallthrough es el único canal.

```hikari tsx
import { HkActionBar, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "420px" };

export default () => (
  <div style={frame}>
    <HkActionBar gap="0.25rem" aria-label="Dialog actions">
      <HkButton variant="ghost" size="sm">Later</HkButton>
      <HkButton variant="primary" size="sm">Confirm</HkButton>
    </HkActionBar>
    <HkActionBar gap="1.5rem">
      <HkButton variant="secondary">Discard</HkButton>
      <HkButton variant="secondary">Duplicate</HkButton>
      <HkButton variant="primary">Publish</HkButton>
    </HkActionBar>
  </div>
);
```

```hikari rust
use hikari_components::theme::ActionBar;
rsx! {
    div { style: "display:grid;gap:12px;width:420px",
        ActionBar {
            gap: "0.25rem".to_string(),
            children: rsx! {
                button { "Later" }
                button { "Confirm" }
            },
        }
        ActionBar {
            gap: "1.5rem".to_string(),
            children: rsx! {
                button { "Discard" }
                button { "Duplicate" }
                button { "Publish" }
            },
        }
    }
}
```

**[D]** el `aria-label` de la primera tarjeta es solo de Vue. Vue escribe el `aria-label` no declarado en la raíz mediante su fallthrough normal, así que la barra puede llevar nombre, pero `role` **no** es no declarado en el sentido de tipos: `vue-tsc` rechaza `<HkActionBar role="group">` con `TS2322 ... Property 'role' does not exist on type ... HkActionBar`, porque el tipo de componente JSX solo admite las props declaradas. En tiempo de ejecución el atributo sigue llegando al DOM; solo la comprobación de tipos se niega a dejar escribirlo en TSX. Un grupo con nombre necesita por lo tanto `role` aplicado fuera del componente (un `div` envoltorio) en ambos lados. El espejo declara `gap` / `children` y nada más (ni `class`, ni `style`, ni bolsa de atributos), así que un host de Rust no puede nombrar la barra ni asociarle una clase a través del componente. Si una página de Rust necesita el referente de grupo, envuelva la barra en un `div` que lleve `role` y `aria-label`; la barra interna no cambia.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `gap` | `String` | `"0.5rem"` | — |

### Rust

**Propiedades** — `ActionBar`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `gap` | `String` | `"0.5rem".to_string()` | Row gutter between the slotted actions (Vue default `"0.5rem"`). |
| `children` | `Element` | `(empty)` | The actions themselves (Vue: the default slot). |

<!-- api:end -->

## Accesibilidad

- La barra es un `<div>` simple: sin rol, sin referente, sin parada de tabulación y sin nombres propios. El orden de foco es exactamente el orden de los botones de dentro, así que una barra de cuatro acciones son cuatro paradas y nada más.
- Nombrarla es cosa del host, y `role` no puede definirse en el componente en TSX (véase «Una prop, y la regla de paso directo»): envuelva la barra en un `div role="group" aria-label="Dialog actions"`, o pase solo `aria-label` y acepte que la barra lleva nombre pero no es un grupo. En el lado de Rust no hay ningún fallthrough: el envoltorio es la única vía.
- Nada del componente está visualmente oculto, es decoración ni se anuncia; no hay icono, ni texto, ni región viva. Lo que diga un lector de pantalla cuando el foco entra en la barra lo dicen los hijos.
- El acceso de teclado es enteramente de los hijos: la barra no atrapa el foco, no añade navegación con teclas de flecha y no gestiona un tabindex móvil. Una barra de herramientas que quiera una única parada de tabulación y teclas de flecha tiene que traer ese comportamiento ella misma.
- El estilo en línea `gap` es solo presentación y no transporta ninguna semántica para la tecnología de asistencia.

## Componentes relacionados

- [ConnectionStatus](./connection-status.md) — el otro contenedor `theme::` de esta capa: una banda de pie que compone una píldora de estado en lugar de una fila de acciones.
