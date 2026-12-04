---
title: PortalProvider Proveedor de portal
icon: door-open
component:
  layer: layer2
  group: popovers
  order: 230
  rust: PortalProvider
  rust_parts: [PortalRender]
---

# PortalProvider Proveedor de portal

`PortalProvider` es la capa de portal de Rust: posee el proceso de apilar entradas flotantes (desplegables, toasts, informaciones sobre herramientas) por encima de la página y las renderiza mediante `PortalRender`, el miembro que dibuja una capa por entrada. Es la mitad proveedora de una superficie de API anterior a los componentes de popover espejados, y es la pieza que lee `use_portal()`: un puñado de los widgets más antiguos (entre ellos el desplegable de sugerencias de búsqueda) llega a la raíz de superposición a través de ella.

`PortalRender` no tiene página propia: es el renderizador que `PortalProvider` monta al final de su propia salida, y la única forma de que un host lo construya directamente es con un `Signal<Vec<PortalEntry>>` explícito (véase «Renderizar las entradas» abajo).

- Recurra a él solo desde una superficie de Rust **heredada** cuyo propio código de popup ya llame a `use_portal()`. El código nuevo de popover debería usar los componentes espejados ([Popover](./popover.md), [Menu](./menu.md), [Tooltip](./tooltip.md)), que llevan su propio apilamiento.
- El proveedor es el **host** de la capa: publica el contexto, abre la raíz fija y renderiza lo que se ha empujado a ella. No posiciona desplegables, no coloca informaciones sobre herramientas ni estiliza tarjetas por sí mismo: eso lo hacen los renderizadores de entrada de `PortalRender`.
- Las superficies con forma de modal **ya no son entradas de portal**: las variantes heredadas `PortalEntry::Modal` / `Popover` se retiraron junto con las familias espejadas `Modal` / `Popover`. Quedan tres tipos de entrada: `Dropdown`, `Toast`, `Tooltip`.

## Importación

```rust
use hikari_components::*;          // PortalProvider, PortalEntry, PortalMaskMode, PortalRender,
                                   // PortalPositionStrategy, TriggerPlacement, ToastPosition,
                                   // use_portal, generate_portal_id, PORTAL_ID_COUNTER
use hikari_components::prelude::*; // rsx!, VNode, Callback, Signal
```

**No hay componente de Vue en este lado**: `packages/vue/src` no incluye ningún `HkPortalProvider`. En Vue un portal es tarea del propio tiempo de ejecución (cada popover, toast o información sobre herramientas se teletransporta a la raíz de superposición —`ensureOverlayRoot()`— y registra su banda con `usePopupManager()`); no hay componente proveedor que montar, así que esta página es exclusiva de Rust.

`PortalRender` es alcanzable como `hikari_components::portal::render::PortalRender` y mediante el `use hikari_components::*` del barrel raíz (vive en un `pub mod render`), mientras que el prelude **no** lo lleva; `PortalContext` se reexporta explícitamente desde `hikari_components::portal`.

## Qué hace el proveedor

Crea una lista de entradas (`Signal<Vec<PortalEntry>>`), la publica como un `PortalContext` —`entries`, `add_entry`, `remove_entry`, `clear_all`— y renderiza sus hijos seguidos de un `PortalRender` vinculado a la misma lista. `use_portal()` lee ese contexto y clona el handle, así que un widget puede empujar una entrada (`portal.add_entry.call(entry)`: llame al campo `Callback`, no a la estructura), descartar una (`portal.remove_entry.call(id)`), o borrar la capa (`portal.clear_all.call(())`).

El orden de las entradas es el orden de renderizado, y también el orden de apilamiento: `PortalRender` numera las entradas `10000 + index` dentro de una raíz fija con `z-index: 9999`. `remove_entry` conserva todo aquello cuyo id difiera del dado; `clear_all` vacía la lista.

> **Defecto en el código fuente: ninguno de los dos símbolos del proveedor es alcanzable desde `rsx!`.** `PortalProvider` se declara como `pub fn PortalProvider(children: Element) -> Element`, un componente **sin** una estructura de props `#[define_props]`, y `PortalRender` toma parámetros en línea `#[props(default)]` en lugar de un tipo de props con nombre. Dentro de un bloque `rsx!` ambos fallan, cada uno con el mismo error de macro:

```text
rsx! { PortalProvider { div { "…" } } }
  error[E0422]: cannot find struct, variant or union type `PortalProviderProps` in this scope

rsx! { PortalRender {} }
  error[E0422]: cannot find struct, variant or union type `PortalRenderProps` in this scope
```

Ambos se probaron en un ejemplo en vivo de este espacio de documentación y ambos fallaron en tiempo de compilación (no se produjo ningún binario): `rsx!` busca una estructura `<Name>Props` que la macro habría generado, y ninguna de las dos funciones declara una. `PortalProvider` tampoco puede llamarse directamente: su parámetro es un `Element` pelado, mientras que la macro reescribió la forma invocable a una estructura de props que no existe, así que `PortalProvider(children_element)` falla con un error de tipos y `PortalProvider(PortalProviderProps { … })` con un error de estructura ausente. `PortalRender` es el que sí tiene una forma directa: `PortalRender(Some(signal))` compila fuera de un bloque `rsx!`. Ninguno puede servir como cuerpo de un fence, así que esta página no incluye ningún ejemplo de Rust en vivo; trate los fragmentos de abajo como formas de sitio de llamada.

## Renderizar las entradas

`PortalRender` toma `entries: Option<Signal<Vec<PortalEntry>>>` (predeterminado `None`, que no renderiza absolutamente nada: ni raíz, ni `div`) y asigna cada entrada a uno de tres renderizadores:

- **`Dropdown`**: una superposición `position: fixed` que cubre la ventana, `pointer-events: auto`, con la cara de superposición atenuada o transparente de la hoja (`mask_mode`), y luego la superficie del desplegable colocada por la `strategy` de la entrada: `Fixed(x, y)` la suelta en esas coordenadas, `TriggerBased { placement }` calcula desde `trigger_rect`, y `MouseBased` también aterriza en la ruta `TriggerBased`. Un clic en la superposición cierra la entrada; con `close_on_select`, un clic en un `.hk-menu-item` de dentro también la cierra.
- **Entrada `Toast`**: una caja `position: fixed` (`hk-toast`) fijada a una de seis posiciones mediante `position` (`TopLeft` … `BottomRight`, predeterminado `BottomRight`), a 16 px del borde de la ventana.
- **Entrada `Tooltip`**: una burbuja colocada desde `trigger_rect` y `placement` (las 12 direcciones), fijada 8 px dentro de la ventana, con un elemento de flecha opcional.

Las entradas se animan en dos fases —`Appearing` → `Visible` mediante un request-animation-frame, y `Disappearing` → retirada 200 ms después—, así que una superficie que se abre y se cierra con movimiento no se retira abruptamente. En el host que no es wasm la rama de animación se compila fuera y una entrada se renderiza en su estado objetivo; `use_animated_portal_entry` además registra cada fase, y por eso los espejos de otros lugares no usan esta capa.

```rust
// Inside a component that sits under a mounted provider:
let portal = use_portal();
let id = generate_portal_id();
portal.add_entry.call(PortalEntry::Toast {
    id,
    position: ToastPosition::TopRight,
    children: my_toast_element,
});

// A card the caller hands to a dropdown entry, built as an element:
let card = rsx! { div { class: "hk-menu-item", "Archive" } };
let id = generate_portal_id();
portal.add_entry.call(PortalEntry::Dropdown {
    id,
    strategy: PortalPositionStrategy::TriggerBased { placement: TriggerPlacement::BottomLeft },
    mask_mode: PortalMaskMode::Transparent,
    children: card,
    trigger_rect: Some((anchor_x, anchor_y, anchor_width, anchor_height)),
    close_on_select: true,
});
```

## Los tipos de entrada

`PortalEntry` es el contrato de entrada; las tres variantes llevan lo que necesita cada renderizador.

- `Dropdown { id, strategy, mask_mode, children, trigger_rect, close_on_select }`: `trigger_rect` es `(x, y, width, height)` en coordenadas de ventana, `children: Element`.
- `Toast { id, position, children }`: `position: ToastPosition`, `children: Element`.
- `Tooltip { id, trigger_rect, placement, content, arrow }`: `content` es un **`String`**, así que una información sobre herramientas a través de esta capa es texto plano por construcción.

`PortalContext` solo contiene `entries`, `add_entry`, `remove_entry` y `clear_all`: **no hay** ningún ayudante `add_toast` / `add_dropdown` / `add_tooltip`. Cada empujón lo construye quien llama como una de las tres variantes de `PortalEntry`.

`generate_portal_id()` reparte ids únicos en el proceso (`portal-0`, `portal-1`, …) desde `PORTAL_ID_COUNTER`, así que un host que empuja entradas no necesita inventarse claves.

<!-- api:start -->
## API

### Rust

**Propiedades** — `PortalProvider`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `children` | `Element` | — | — |


**Propiedades** — `PortalRender`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `entries` | `Option<Signal<Vec<PortalEntry>>>` | `None` | — |

<!-- api:end -->

## Accesibilidad

- La raíz del portal es un `div` fijo con `pointer-events: none` y `z-index: 9999`; no añade rol, ni referente, ni nombre, así que nada de dentro se anuncia de forma distinta por ser un portal.
- El foco no se gestiona. Empujar una entrada de desplegable o de toast no mueve el foco, ni lo atrapa, ni lo devuelve al retirarse: un host que necesite un ciclo de foco (un contrato de «abierto desde aquí, cerrar vuelve allí») debe implementarlo alrededor de la entrada misma.
- La superposición de `Dropdown` se cierra con un clic pero no es un diálogo: ni `role="dialog"`, ni `aria-modal`, ni manejo de Escape. Un desplegable de portal, por lo tanto, no se anuncia como modal a la tecnología de asistencia.
- Una entrada de información sobre herramientas coloca una burbuja pero no asocia ningún `aria-describedby` al disparador y no da al contenido ningún `role="tooltip"`; un usuario de lector de pantalla no oye nada de ella. Pase la misma frase a través de un [Tooltip](./tooltip.md) real cuando el texto cumpla una función.
- El renderizador de la entrada de toast es el `ToastPortalEntry` privado (su caja es `div.hk-toast`); no es un componente público, así que ningún host lo compone directamente, y la región viva debe venir del contenido de toast de dentro.
- Escape, el bloqueo del desplazamiento y el retorno del foco pertenecen todos al host: la capa nunca lee entrada de teclado.

## Componentes relacionados

- [Popover](./popover.md) — la capa anclada espejada que debería usar el código nuevo.
- [Tooltip](./tooltip.md) — la burbuja de hover anclada con su propio apilamiento.
- [Menu](./menu.md) — la familia de desplegables a la que precede la entrada `Dropdown`.
- [Toast](./toast.md) — la pila de esquina en el lado de componente de la historia de los toasts.
