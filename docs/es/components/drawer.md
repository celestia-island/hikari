---
title: Drawer Cajón
icon: panel-right
component:
  layer: layer2
  group: dialogs
  order: 40
  vue: HkDrawer
  rust: Drawer
---

# Drawer Cajón

`HkDrawer` es la ventana acoplada: un panel que se desliza desde uno de los cuatro bordes sobre un telón atenuado y desenfocado. Lleva la misma gramática de ventana que [HkModal](./modal.md) —una barra de título con ✕, un cuerpo desplazable, una banda de pie opcional, trampa de foco, descarte por Escape y por superposición, una entrada de historial para el gesto de volver— pero su geometría viene del borde al que se acopla en lugar de un marco centrado.

- Recurra a él cuando la superficie sea un **riel lateral** (navegación, filtros, un panel de detalle junto a la lista) o una **hoja** deliberada que no deba sentirse como un modal: un panel de ajustes, un hilo de comentarios, un conjunto de filtros.
- Recurra a [Modal](./modal.md) cuando la tarea deba sentirse como una interrupción, y a [AdaptiveDialog](./adaptive-dialog.md) cuando la hoja inferior sea la respuesta del *teléfono* a un diálogo centrado en lugar de la forma prevista a todos los anchos.
- `side="bottom"` es la forma de hoja de teléfono de la familia: se acopla al hueco de hoja compartido, se limita a la fórmula de ventana de la familia y apila el área segura de la barra de inicio en su pie. Los acoples laterales (`left` / `right`) conservan su geometría de escritorio en teléfonos.

## Importación

```tsx
import { HkDrawer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Drawer, DrawerSide, drawer_panel_style, drawer_panel_classes
use hikari_components::prelude::*; // DrawerProps, rsx!, VNode, Element, EventHandler, KeyboardEvent, MouseEvent
use hikari_components::utils::HkPad; // the named padding step the `padding` prop takes
```

La forma en Rust es una función simple, `Drawer(DrawerProps { … })`. Dentro de `rsx!` toda prop puede omitirse, y un cajón cerrado no renderiza nada. `HkPad` es el único tipo de prop fuera del glob del crate: vive en `hikari_components::utils`, no en el prelude.

## Lados, tamaños y la superposición

`side` toma `left` / `right` (el predeterminado) / `top` / `bottom`. `size` es la longitud del **eje acoplado** del panel: en los lados verticales pasa a ser `width` con `max-width: 85vw`, y en los horizontales `height` con `max-height: 70vh`. Así que `size="480px"` significa un riel de 480px de ancho en `right` y una banda de 480px de alto en `top`, limitada al tope de 70vh. El contrato son cadenas de longitud CSS: los preajustes con nombre `small` / `medium` / `large` del cajón heredado retirado ya no están.

`overlay` dibuja el telón atenuado y también alimenta `aria-modal`; desactivarlo deja el panel solo en la página, que es la forma correcta para un riel persistente pero la equivocada para cualquier cosa modal. Una pulsación en la superposición descarta cuando `closable` **y** `overlay` están ambos activos. Vue no tiene una marca aparte para esa puerta; la forma de Rust añade `mask_closable` encima (predeterminado `true`, así que el comportamiento predeterminado coincide con Vue) y una pulsación necesita `closable && overlay && mask_closable`.

`padding` reajusta el cuerpo a través del token compartido `--hk-pad` (`none` / `xs` / `sm` / `md` / `lg`); sin definir conserva el relleno de cuerpo de 1rem de la hoja. Un host de Rust escribe `Some(HkPad::Sm)` e importa el tipo de `hikari_components::utils`; el fence de abajo deja fuera la prop para quedarse dentro del prelude. `panelClass` es la vía de escape para el panel teletransportado (los atributos caen a la raíz de un componente, no a un panel dentro de la raíz de superposición) y se añade después del modificador de lado, que es como los hosts delimitan las anulaciones de relleno del cuerpo y del pie.

```hikari tsx
import { HkDrawer } from "@celestia-island/hikari";

export default () => (
  <HkDrawer
    modelValue
    side="left"
    size="288px"
    title="Workspace"
    panelClass="host-workspace-rail"
    onUpdate:modelValue={() => {}}
  >
    <ul>
      <li>Overview</li>
      <li>Deployments</li>
      <li>Members</li>
    </ul>
  </HkDrawer>
);
```

```hikari rust
rsx! {
    Drawer {
        open: true,
        side: DrawerSide::Left,
        size: "288px".to_string(),
        title: Some("Workspace".to_string()),
        panel_class: "host-workspace-rail".to_string(),
        ul {
            li { "Overview" }
            li { "Deployments" }
            li { "Members" }
        }
    }
}
```

Ambas tarjetas son el mismo panel abierto pintado de forma estática: `hk-drawer-panel hk-drawer-left`, 288px de ancho, limitado a 85vw. `drawer_panel_style(side, size)` y `drawer_panel_classes(side, panel_class)` en el lado de Rust son los gemelos puros del `panelStyle` y la lista de clases de Vue, si un host quiere razonar sobre la geometría sin renderizar.

## La cabecera, el cuerpo y la banda de pie

La cabecera se renderiza cuando `title` **o** el slot `header` están presentes. El slot **sustituye** el span del título en lugar de unirse a él: por eso [AdaptiveDialog](./adaptive-dialog.md) compone su propio bloque `title + slot` para el envoltorio del teléfono. La ✕ se sitúa en el borde en línea de esa banda cada vez que `closable` es verdadero; con `closable: false` la banda no tiene descarte, y Escape y la superposición tampoco cierran ya el cajón.

El cuerpo es el desplazador (`.hk-drawer-body-wrap` lo posiciona, `.hk-drawer-body` es la región de desplazamiento), y la banda de pie existe solo cuando se pasa el slot `footer`: aquí no hay prop `footerActions`, así que quien llama y quiera una fila de acciones la escribe en el slot.

**[D]** Diferencias visibles en la forma de Rust:

- **Sin movimiento; la clase de transición se queda.** La máquina de superficies de Vue aplica un par `-from` y después `-to` para una transición y deja el panel abierto **sin** clase extra. El espejo no tiene driver de transición, así que el panel abierto lleva su clase `-enter-active` durante toda su vida y la superposición lleva la suya. Nada anima al entrar (sin el fotograma `-from` no hay estado inicial desde el que interpolar) y nada anima al salir (cerrar elimina el panel de inmediato: no se emite ninguna clase de salida). Un efecto secundario visible: la regla `-enter-active` (solo transformación) **sustituye** la transición de `width` / `height` declarada en `.hk-drawer-panel`, así que un host que anime un cambio de `size` pierde ese morfismo mientras el panel está abierto. Eso es una pérdida de fidelidad, no una función: el espejo nunca morfa tamaños él mismo.
- **Sin banda de z.** Vue escribe el `z-index` de la superposición y del panel desde el gestor de popups (panel = superposición + 1). El espejo no escribe ninguno: el orden del DOM —primero la superposición, después el panel— más el contexto de apilamiento del host deciden. Un host que necesite una banda la delimita mediante `panel_class` o sus propios tokens.
- **Sin `<Teleport>`.** Como el espejo de `Modal`, el cajón renderiza en su sitio; la hoja ya hace que ambas capas sean `position: fixed`.

```hikari tsx
import { HkDrawer } from "@celestia-island/hikari";

export default () => (
  <HkDrawer
    modelValue
    side="right"
    size="360px"
    title="Filters"
    onUpdate:modelValue={() => {}}
    v-slots={{
      default: () => <p>Severity, owner and date range.</p>,
      footer: () => <button type="button">Apply</button>,
    }}
  />
);
```

```hikari rust
rsx! {
    Drawer {
        open: true,
        side: DrawerSide::Right,
        size: "360px".to_string(),
        title: Some("Filters".to_string()),
        footer: Some(rsx! { Button { "Apply" } }),
        "Severity, owner and date range."
    }
}
```

## Los cuatro acoples, y para qué sirve cada uno

`bottom` es el único acople cuya geometría de **teléfono** difiere de la de escritorio: a 767px o menos deja de ser una banda fija simple y se une a la familia de hojas: se acopla al gancho compartido `--hk-sheet-bottom-gap`, se limita a la fórmula de la familia (`100vh`/`100dvh` menos el sangrado superior) con `!important` para que el `max-height` en línea de `size` pierda, toma la esquina de 12px de la familia, y apila el área segura de la barra de inicio en el relleno de su pie. Los acoples laterales conservan su propia geometría a todos los anchos, incluido su contrato de pie.

`top` es la banda desplegable (una barra de herramientas, una tira de aviso) y comparte las reglas de geometría horizontal con `bottom`, sin el tratamiento de teléfono de la familia de hojas. `left` / `right` son los rieles: el panel redondeado solo en su borde interior, un borde en el borde interior, y el mismo tope de 85vw.

```hikari tsx
import { HkDrawer } from "@celestia-island/hikari";

export default () => (
  <HkDrawer
    modelValue
    side="bottom"
    size="20rem"
    title="Quick actions"
    onUpdate:modelValue={() => {}}
  >
    <p>Docks to the bottom edge; on a phone it becomes the family sheet.</p>
  </HkDrawer>
);
```

```hikari rust
rsx! {
    Drawer {
        open: true,
        side: DrawerSide::Bottom,
        size: "20rem".to_string(),
        title: Some("Quick actions".to_string()),
        "Docks to the bottom edge; on a phone it becomes the family sheet."
    }
}
```

## Interacción

La tarjeta interactiva guarda `modelValue` en un `ref`: la ✕, la pulsación en la superposición y Escape emiten todos `false`, y el host lo vuelve a escribir. Vue también empuja una entrada de historial `backGuard` al abrir (activa por defecto, condicionada a `closable`) para que el gesto de volver del sistema cierre el cajón en lugar de navegar la página, y restaura el foco al abridor tras la salida. La forma de Rust no tiene ninguna de las dos cosas: su `on_close` es el único canal de descarte y la instantánea nunca lo ejecuta. En una pantalla táctil, un cajón izquierdo o derecho también sigue el arrastre horizontal: superar el 35 % del ancho del panel —o un flick rápido— lo cierra; un arrastre más corto vuelve atrás.

```hikari tsx
import { HkDrawer } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);

export default () => (
  <div>
    <button type="button" onClick={() => { open.value = true; }}>Open drawer</button>
    <HkDrawer
      modelValue={open.value}
      side="right"
      size="320px"
      title="Inspect"
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    >
      <p>The overlay press, the ✕ and Escape all close this panel.</p>
    </HkDrawer>
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | — | ✓ |
| `side` | `String as PropType<DrawerSide>` | `"right"` | — |
| `title` | `String` | `undefined` | — |
| `closable` | `Boolean` | `true` | — |
| `overlay` | `Boolean` | `true` | — |
| `size` | `String` | `"320px"` | — |
| `headerless` | `Boolean` | `false` | — |
| `padding` | `String as PropType<HkPad>` | `undefined` | — |
| `panelClass` | `String` | `undefined` | — |
| `backGuard` | `Boolean` | `true` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:modelValue` | `boolean` |
| `afterLeave` | — |

### Rust

**Propiedades** — `Drawer`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `side` | `DrawerSide` | `DrawerSide::Right` | The edge the panel docks to (Vue: `side`). |
| `title` | `Option<String>` | `None` | Header title (`span.hk-drawer-title`); the `header` slot wins when set. |
| `closable` | `bool` | `true` | Render the ✕ and allow Escape to close (Vue default true). |
| `overlay` | `bool` | `true` | Render the dim overlay (Vue default true). |
| `mask_closable` | `bool` | `true` | Let an overlay click dismiss the drawer (needs `closable` too; see the header note — Vue derives this from `closable`, the default keeps Vue's behaviour). |
| `size` | `String` | `"320px".to_string()` | Docked-axis length: `width` on the vertical sides, `height` on the horizontal ones (Vue's `size`, default `"320px"`). |
| `headerless` | `bool` | `false` | Suppress the visible header ROW — no title span, no ✕ — even when `title` is set (Vue's `headerless`). |
| `padding` | `Option<HkPad>` | `None` | Body container-padding override (`--hk-pad`; see `utils::pad`). |
| `panel_class` | `String` | `""` | Extra classes for the panel (Vue: `panelClass`). |
| `header` | `Option<Element>` | `None` | Header slot content; replaces the title span when provided. |
| `footer` | `Option<Element>` | `None` | Footer slot content (rendered inside `.hk-drawer-footer`). |
| `children` | `Element` | `(empty)` | Body content (Vue: the default slot). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the user asks to close (✕ / overlay click / Escape). |

<!-- api:end -->

## Accesibilidad

- El panel es el diálogo: `role="dialog"`, `aria-modal` ligado a `overlay` (así que un panel sin telón se anuncia como no modal), `aria-label` de `title`, y `tabindex="-1"` para que pueda tomar el foco. Vue descarta del todo el atributo `aria-label` cuando no hay título, así que un cajón sin título queda sin nombre, y un cajón cuyo encabezado viene del slot `header` tiene que nombrarse de otra forma (`aria-labelledby` en su propio contenido, o un título).
- Vue atrapa Tab dentro del panel, enfoca el primer elemento enfocable cuando aterriza la fase abierta y devuelve el foco al abridor tras la salida; la ✕ es un botón real nombrado por la clave de i18n `hikari::drawer.close` («Close»). Escape cierra solo mientras `closable`, y cede a un control anidado que ya consumió la tecla.
- La superposición es una superficie de descarte de puntero sin rol y sin parada de tabulación; la vía de teclado al mismo resultado es Escape. La pulsación en la superposición está condicionada a `closable` (y a `overlay`), así que un riel no cerrable no puede descartarse con un toque perdido.
- En un teléfono el acople inferior es una hoja, no una página a pantalla completa: se queda limitado bajo el sangrado superior para que el cromo de la pila de ventanas de encima siga visible, y su pie mantiene libre el área segura de la barra de inicio.
- **[D]** El panel de Rust escribe `aria-label` *incondicionalmente* (`aria-label=""` cuando el cajón no tiene título), porque los atributos rsx no pueden omitirse condicionalmente. No se puede llegar al atributo desde el host para añadir uno; etiquete desde dentro un cajón que solo tenga slot de cabecera. La tecnología de asistencia ignora una etiqueta vacía, así que el resultado práctico es un diálogo sin nombre en lugar de uno mal etiquetado.
- El panel de Rust no incluye trampa de Tab ni restauración de foco, y Escape solo llega a él mientras el foco está dentro del panel: una página solo de Rust debe mover el foco al cajón después de abrirlo (el panel es enfocable mediante `tabindex="-1"`).
- En una pantalla táctil, un panel izquierdo o derecho también es una superficie de cierre por arrastre (el 35 % del ancho, o un flick rápido). Como el overlay, solo responde al puntero: la vía de teclado para cerrar sigue siendo Escape, y el gesto depende de `closable`.

## Componentes relacionados

- [Modal](./modal.md) — el marco centrado con la misma gramática de ventana.
- [AdaptiveDialog](./adaptive-dialog.md) — un diálogo que usa el acople inferior de este cajón como su hoja de teléfono.
- [ConfirmDialog](./confirm-dialog.md) — una confirmación compacta cuando la decisión es una elección de dos botones.
- [ProgressDialog](./progress-dialog.md) — una ventana de progreso no cerrable.
- [MenuPanel](./menu-panel.md) — el contenedor de filas que suele llenar el cuerpo de un riel.
