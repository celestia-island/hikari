---
title: PersistentToast Toast persistente
icon: bell-ring
component:
  layer: layer2
  group: popovers
  order: 200
  vue: HkPersistentToast
  rust: PersistentToast
---

# PersistentToast Toast persistente

`HkPersistentToast` es el chip de estado persistente para barras de cromo: un icono de tono (o un indicador) más una etiqueta que recorta en lugar de ajustar, una ✕ opcional a su lado y, cuando existe un slot `detail`, una tarjeta rica que se abre bajo el chip al pasar por encima o al enfocar y puede fijarse con un clic. Nunca se descarta sola: el host la monta mientras se mantiene una condición (una carga en curso, una avería de un servicio superior) y la desmonta cuando la condición desaparece.

- Recurra a él cuando el estado pertenezca a la **barra** y no al contenido de la página (un chip de carga en la barra de título, un indicador de avería en la tira de estado) y el detalle merezca más que una información sobre herramientas.
- Un mensaje transitorio que deba desaparecer solo es [Toast](./toast.md); una pregunta por la que el flujo espera es [BlockingToast](./blocking-toast.md); una fila de estos chips con un desbordamiento «+N» es [PersistentToastGroup](./persistent-toast-group.md).
- Sin un slot `detail` el chip es un `span` simple: texto de estado con un icono, nada sobre lo que pasar por encima, nada que enfocar.

## Importación

```tsx
import { HkPersistentToast } from "@celestia-island/hikari";
import type { PersistentToastTone } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PersistentToast, PersistentToastTone, use_portal, PersistentToastComponent,
                                   // persistent_toast_card_style, persistent_toast_wrap_style,
                                   // persistent_toast_is_escape
use hikari_components::prelude::*; // PersistentToastProps, rsx!, VNode, EventHandler
```

El componente de Vue se exporta con dos nombres, el obsoleto `HPersistentToast` y `HkPersistentToast`: importe la grafía `Hk`. La forma en Rust es `PersistentToast(PersistentToastProps { … })`.

Fuera de un fence un chip se llama directamente: `PersistentToast(PersistentToastProps { … })`. Dentro de un bloque `rsx!` `PersistentToast { … }` compila solo cuando no se suministra `detail`: una tarjeta se abre cuando un puntero llega al chip, y esa vía llama a `use_portal()`, que hace `expect()` de un `PortalProvider` por encima del chip. Un fence sin proveedor falla por lo tanto en tiempo de ejecución con `called `Option::unwrap()` on a `None` value` (el sitio del pánico es `use_context::<PortalContext>().expect("PortalContext not found")`).

## Tonos, la etiqueta y la ✕

Vue declara cinco tonos; Rust declara cuatro: `loading` renderiza el indicador CSS de la hoja, `warning` / `error` el triángulo de alerta e `info` el glifo de información. La etiqueta recorta y nunca ajusta: el chip es cromo, y un texto largo no debe refl uir una barra de título. `iconOnly` descarta por completo el span de la etiqueta y traslada la etiqueta al nombre accesible del chip, para barras estrechas. `dismissible` renderiza la ✕ como un botón **hermano** del chip, nunca hijo (un botón dentro de un botón es marcado muerto) y emite `dismiss`.

```hikari tsx
import { HkPersistentToast } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkPersistentToast tone="loading" label="Loading stats" />
    <HkPersistentToast tone="success" label="All services healthy" />
    <HkPersistentToast tone="warning" label="Upstream fault" dismissible />
    <HkPersistentToast tone="error" label="Persistence unavailable" dismissible />
  </div>
);
```

```hikari rust
rsx! {
    div {
        PersistentToast { tone: PersistentToastTone::Loading, label: "Loading stats".to_string() }
        PersistentToast { tone: PersistentToastTone::Info, label: "All services healthy".to_string() }
        PersistentToast {
            tone: PersistentToastTone::Warning,
            label: "Upstream fault".to_string(),
            dismissible: true,
        }
        PersistentToast {
            tone: PersistentToastTone::Error,
            label: "Persistence unavailable".to_string(),
            dismissible: true,
        }
    }
}
```

Los mismos cuatro chips en ambas tarjetas: un indicador, dos glifos de información, un triángulo de alerta, y una ✕ en los dos que se pueden descartar. Pulse una ✕ en la tarjeta TSX y no pasa nada al chip: el descarte es decisión del **host** (`dismiss` le dice que el usuario lo pidió) y la página de documentación no tiene host.

## La tarjeta de detalle: hover, fijar, Escape

Con un slot `detail` el chip pasa a ser un **botón**. Pasar por encima `openDelay` (150 ms) o enfocarlo abre la tarjeta anclada bajo el chip, alineada al final; mover el puntero a la tarjeta cancela el temporizador de cierre, salir lo rearma `closeGrace` (250 ms). Un clic **fija** la tarjeta: una tarjeta fijada ignora la salida del hover y solo se cierra con su propio Escape, un clic en el chip o un clic exterior. El envoltorio lleva `role="status"` + `aria-live="polite"`, así que un cambio de etiqueta se anuncia sin robar el foco: la propiedad de la que depende un chip de carga en la barra de título.

```hikari tsx
import { HkPersistentToast } from "@celestia-island/hikari";

export default () => (
  <HkPersistentToast
    tone="error"
    label="Upstream fault"
    dismissible
    detailLabel="Fault detail"
    v-slots={{ detail: () => <p>Retrying in 30 seconds.</p> }}
  />
);
```

```hikari rust
rsx! {
    div {
        PersistentToast {
            tone: PersistentToastTone::Error,
            label: "Upstream fault".to_string(),
            dismissible: true,
            detail_label: "Fault detail".to_string(),
            detail: Some(rsx! {
                p { "Retrying in 30 seconds." }
            }),
        }
    }
}
```

Ambas tarjetas muestran la cara **cerrada** —el chip con su ✕— porque el estado abierto de la tarjeta es interacción, no marcado: pase por encima del chip TSX o haga clic para ver la tarjeta, y esa tarjeta se renderiza desde el slot `detail`. La tarjeta de Rust conserva su `detail` en el mismo documento; una instantánea no puede abrirla.

> **Deltas de Rust, declarados en el código fuente.** El espejo posiciona la tarjeta con CSS en lugar de con una lectura de disposición: el envoltorio es `position: relative` y la tarjeta es `position: absolute; top: calc(100% + 6px); inset-inline-end: 0`, así que el hueco alineado al final de 6 px sobrevive sin `getBoundingClientRect`, y el ceñido de 8 px a la ventana más el escucha de redimensionado desaparecen. La tarjeta se queda dentro del envoltorio del chip en lugar de teletransportarse a la raíz de superposición, lo que anida un `div` en el `span` del envoltorio. **No hay costura de escucha a nivel de documento**, así que una tarjeta fijada se cierra con un clic en el chip, Escape mientras el chip tiene el foco, o la salida de foco del chip, no con un clic exterior. La tarjeta conserva la clase `hii-dropdown-content` de Vue pero no la superficie de cristal que nombra (esa hoja es del lado de Vue), así que se pinta solo con la geometría de esta hoja. Y el glifo del chip no puede llevar `aria-hidden` como sí lo hace el svg de lucide.

> **Huecos de Rust.** Las filas `rsx!` que solo fijan campos `.to_string()` / de enum (los chips de arriba y abajo) compilan; una fila que además pase `detail:` compila, pero su tarjeta es inalcanzable salvo que un `PortalProvider` se sitúe por encima del chip. `PersistentToastTone` no tiene variante `Success`: el `tone="success"` de Vue (un glifo de marca y la regla `hk-persistent-toast--success` de la hoja) no tiene réplica en Rust, así que un chip de éxito se dibuja allí con `Info`. El estado de interacción vive en un registro de módulo indexado por `instance_key` (recurriendo a `tone|label`), porque una señal por renderizado reiniciaría el mismísimo estado que disparó el renderizado. Dos chips de una barra con el mismo tono **y** la misma etiqueta comparten su estado abierto/fijado, y un chip cuya etiqueta cambie mientras su tarjeta está abierta pierde ese estado abierto: pase `instance_key` cuando eso pueda ocurrir. `PersistentToast` tampoco tiene contrapartida de `icon_only`: `iconOnly` es una prop solo de Vue.

```hikari rust
rsx! {
    div {
        PersistentToast {
            tone: PersistentToastTone::Loading,
            label: "Loading stats".to_string(),
            instance_key: "stats".to_string(),
        }
        PersistentToast {
            tone: PersistentToastTone::Loading,
            label: "Loading stats".to_string(),
            instance_key: "stats-archive".to_string(),
        }
    }
}
```

Dos chips con el mismo tono y la misma etiqueta, mantenidos aparte por `instance_key`: sin él, pasar por encima del primero abriría ambas tarjetas. Vue no tiene tal costura porque cada chip posee su propia instancia de componente.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `tone` | `String as PropType<PersistentToastTone>` | `"info"` | — |
| `label` | `String` | `""` | — |
| `detailLabel` | `String` | `""` | — |
| `dismissible` | `Boolean` | `false` | — |
| `openDelay` | `Number` | `150` | — |
| `closeGrace` | `Number` | `250` | — |
| `iconOnly` | `Boolean` | `false` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `dismiss` | — |

### Rust

**Propiedades** — `PersistentToast`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `tone` | `PersistentToastTone` | `PersistentToastTone::Info` | Chip tone: `loading` renders the spinner, the rest a static glyph. |
| `label` | `String` | `""` | Text beside the icon (truncates, never wraps). |
| `detail_label` | `String` | `""` | `aria-label` of the detail card (Vue: `detailLabel`). |
| `dismissible` | `bool` | `false` | Render the ✕ affordance beside the chip and fire `Self::on_dismiss`. |
| `open_delay` | `u32` | `150` | Hover delay before the card opens (ms). |
| `close_grace` | `u32` | `250` | Grace period before the card closes after a hover-out (ms). |
| `detail` | `Option<Element>` | `None` | The card content (Vue: the `detail` slot). |
| `on_dismiss` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the ✕ is clicked (Vue: the `dismiss` emit). |
| `instance_key` | `String` | `""` | Interaction-state identity (see the STATE HOME delta). |

<!-- api:end -->

## Accesibilidad

- El envoltorio es una región viva (`role="status"`, `aria-live="polite"`): una etiqueta que cambia mientras el chip está en una barra se anuncia una vez, con cortesía, sin mover el foco.
- Un chip interactivo es un `button` real con `aria-expanded`, `aria-haspopup` y `aria-controls` apuntando al id de la tarjeta, así que el tipo de control, el estado abierto y el popup que posee están todos declarados. Un chip no interactivo es un `span` y no es enfocable, correctamente.
- En modo `iconOnly` la etiqueta pasa a `aria-label`, así que el chip conserva un nombre mientras muestra solo su glifo.
- La ✕ es un botón de icono hermano con el nombre de i18n `Dismiss`; la tarjeta es un `role="group"` cuyo nombre es `detailLabel` (cuando se da): un grupo, no un diálogo, porque nunca atrapa la interacción.
- La tarjeta se abre al pasar por encima **y** al enfocar, y un clic la fija, así que los usuarios de teclado y táctiles reciben la misma tarjeta que un usuario de ratón.
- El glifo de tono es decorativo; la etiqueta transporta el significado. No confíe solo en el tono: diga qué es la condición en la etiqueta.

## Componentes relacionados

- [PersistentToastGroup](./persistent-toast-group.md) — la fila de estos chips con un desbordamiento «+N».
- [Toast](./toast.md) — la pila transitoria para mensajes que se retiran solos.
- [BlockingToast](./blocking-toast.md) — el aviso que espera una respuesta.
- [IconButton](./icon-button.md) — la ✕ fantasma que monta el descarte.
