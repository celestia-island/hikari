---
title: ProgressDialog Diálogo de progreso
icon: loader-circle
component:
  layer: layer2
  group: dialogs
  order: 50
  vue: HkProgressDialog
  rust: ProgressDialog
---

# ProgressDialog Diálogo de progreso

`HkProgressDialog` es la ventana de tarea **singleton**: una única superficie global, abierta por una llamada de servicio en lugar de por una prop, que muestra un título, una barra determinada o un indicador indeterminado, y una cola de registro desplazable. Se renderiza encima de [HkModal](./modal.md) con `closable: false`: un trabajo que el usuario no puede descartar pulsando Escape a mitad.

- Recurra a él cuando una operación larga informe de su progreso en palabras además de en porcentaje: una importación, una compilación, una migración, una subida por lotes.
- Hay exactamente **una** de estas en una aplicación. Ese es el punto: quien llama no renderiza un componente, llama a `showProgressDialog({ title })` y obtiene un asa en la que empujar líneas y valores. Dos trabajos concurrentes se pelearían por la misma superficie, así que póngalos en cola o dé al segundo su propio cuerpo.
- Para un indicador en línea pequeño, use la barra misma —[ProgressBar](./progress-bar.md)— o un [Spinner](./spinner.md). Para un modal que el usuario *sí* pueda descartar, use [Modal](./modal.md).

## Importación

```tsx
import { HkProgressDialog } from "@celestia-island/hikari";
import { showProgressDialog, useProgressDialog } from "@celestia-island/hikari/composables/useProgressDialog";
```

```rust
use hikari_components::*;          // ProgressDialog, use_progress_dialog, show_progress_dialog,
                                   // ProgressDialogHandle, ProgressDialogState, MAX_LOG_LINES
use hikari_components::prelude::*; // rsx!, VNode
```

Las dos implementaciones no se exportan igual, y esa es la cosa más importante que saber antes de escribir código contra esta página:

- **Vue** exporta el componente de superficie (`HkProgressDialog`) desde el barrel del paquete, pero el servicio —`showProgressDialog`, `useProgressDialog` y el tipo `ProgressDialogHandle`— **no** se reexporta desde `@celestia-island/hikari`; solo es alcanzable por la subruta `./composables/*` del paquete, como en la importación de arriba.
- **Rust** exporta el componente (`ProgressDialog`) y el servicio entero (`show_progress_dialog`, `use_progress_dialog`, `ProgressDialogHandle`, `ProgressDialogState`, `MAX_LOG_LINES`) desde la raíz del crate, así que el glob habitual los recoge todos.

El `ProgressDialog` de Rust es la excepción a la regla «toda prop puede omitirse» de esta familia: **no toma ninguna prop.** Todo lo que renderiza viene del almacén singleton, y por eso un fence de Rust no puede pintar una ventana abierta pasando argumentos: el ejemplo de abajo tiene que abrir primero el almacén.

## Un almacén, tres verbos

`showProgressDialog({ title })` (Rust: `show_progress_dialog(title)`) crea o **reinicia** el almacén —título definido, registros vaciados, `value` de nuevo a `null`, `max` de nuevo a `100`, `open` verdadero— y devuelve un asa. El asa tiene exactamente tres verbos en ambos lados:

- `log(line)` añade una línea. Pasadas 200 líneas se recorta la cabeza (el `MAX_LOG_LINES` de Vue, el `MAX_LOG_LINES` público de Rust), así que un trabajo charlatán no hace crecer el DOM sin límite.
- `setProgress(done, total?)` fija el valor y, cuando se da un total, el denominador. Un total ausente conserva el `max` anterior: la misma regla en ambos lados.
- `close()` pone `open` a falso.

**Toda llamada a `showProgressDialog` reinicia el almacén entero**, no solo su título: el registro se vacía y el progreso vuelve a indeterminado. Así que un trabajo de dos etapas que quiera conservar sus líneas anteriores tiene que reutilizar el primer asa en lugar de abrir un segundo. Hay un almacén por aplicación, así que un segundo llamador que lo abra a mitad de trabajo se apodera en silencio de la ventana del primero.

Mientras `value` es `null` el cuerpo muestra el indicador centrado; en cuanto `setProgress` ha corrido muestra una pequeña barra de progreso con su etiqueta de porcentaje. Los registros bajo el indicador se sientan en `.s-progress-dialog-log`, un panel monoespaciado, y solo se renderizan en absoluto cuando hay al menos una línea.

```hikari tsx
import { HkProgressDialog } from "@celestia-island/hikari";
import { showProgressDialog } from "@celestia-island/hikari/composables/useProgressDialog";

// The service is a module singleton: opening it here paints the surface on
// this very card, which keeps the preview self-contained.
const handle = showProgressDialog({ title: "Importing records" });
handle.log("Reading people.csv");
handle.log("12 columns detected");
handle.setProgress(42, 120);

export default () => <HkProgressDialog />;
```

```hikari rust
// The store is a thread-local singleton: `show_progress_dialog` resets it and
// returns the handle the fence below reads its state from.
let handle = show_progress_dialog("Importing records");
handle.log("Reading people.csv");
handle.log("12 columns detected");
handle.set_progress(42.0, Some(120.0));
rsx! {
    ProgressDialog {}
}
```

Ambas tarjetas muestran la misma ventana: título, una barra 42/120 con su etiqueta, y las dos líneas de registro. No hay prop que pasar: la superficie lee el singleton, así que el estado tiene que sembrarse primero.

## El registro, el desplazamiento y las dos formas

El panel de registro **no** es su propia región de desplazamiento. Crece sin tope dentro del desplazador del cuerpo del modal, que es la única barra de desplazamiento de la ventana (una auditoría del 2026-09-08 quitó el raíl anidado que el panel solía llevar). Vue mantiene entonces la última línea visible desplazando esa ventana al fondo siempre que llega una línea. Ese watcher de seguimiento necesita medición del DOM, y el espejo de Rust lo deja fuera: el registro simplemente crece, y desplazarse es asunto del host.

`close()` es la única forma de que la ventana se vaya, porque el modal se renderiza `closable: false` y el manejador de `update:modelValue` del componente es un no-op deliberado. Eso tiene una consecuencia que quien llama debe prever: **la ✕ nunca se renderiza, y ni Escape ni una pulsación en la superposición descartan la ventana.** Si un trabajo puede colgarse, dé al usuario otra salida: un botón de cancelar en la página alrededor, un vigilante que llame a `close()`.

`[D]` `use_progress_dialog()` (Rust) / `useProgressDialog()` (Vue) devuelven ambos el almacén en crudo en lugar de una copia —en Rust un `Signal<ProgressDialogState>`—; toda llamada devuelve un clon del mismo asa, así que dos componentes que lo lean ven el mismo estado. En Vue el almacén es un objeto `reactive`, así que un componente que lea `state.logs` se vuelve a renderizar cuando llegan líneas; en Rust la lectura es una instantánea tomada cuando `ProgressDialog` renderiza, y el host se vuelve a renderizar con el cambio de la señal.

```hikari tsx
import { HkProgressDialog } from "@celestia-island/hikari";
import { showProgressDialog, useProgressDialog } from "@celestia-island/hikari/composables/useProgressDialog";

const handle = showProgressDialog({ title: "Rebuilding index" });
handle.log("Scanning 1 of 4 shards");

// Reading the store directly is the escape hatch for a page that wants to
// render its own status line beside the window.
const state = useProgressDialog();

export default () => (
  <div>
    <HkProgressDialog />
    <p>{`Open: ${String(state.open)} — ${state.logs.length} line(s) buffered`}</p>
  </div>
);
```

```hikari rust
let handle = show_progress_dialog("Rebuilding index");
handle.log("Scanning 1 of 4 shards");
// No `set_progress` call: `value` stays `None`, so the surface draws the
// indeterminate spinner instead of the bar.
let state = use_progress_dialog();
let buffered = state.read().logs.len();
rsx! {
    div { style: "display:grid;gap:8px",
        ProgressDialog {}
        p { {format!("{buffered} line(s) buffered")} }
    }
}
```

La rama indeterminada: sin ninguna llamada a `setProgress` la ventana muestra un indicador y el registro, que es la forma correcta para un trabajo que no puede informar de un porcentaje.

## Qué es solo de Vue y qué deja fuera el espejo

- **Título, ancho, cerrabilidad.** Ambas formas fijan el mismo cromo: `closable: false` y un ancho de `30rem`. Ninguno es configurable, así que un trabajo con un título largo se recorta en lugar de ensanchar la ventana.
- **Seguimiento.** Vue desplaza la ventana a la línea más nueva en cada añadido; el espejo de Rust no tiene pasada de medición, así que su registro simplemente crece y el host se desplaza.
- **Registro en tiempo de ejecución.** El servicio de Vue se registra en el registro del tiempo de ejecución (`readHkRuntime("progressDialog")`) en el primer uso, para que el árbol de diálogo vivo pueda inspeccionarse; el almacén de Rust no tiene contrapartida.
- **Sin `afterLeave`, sin guarda de volver.** La superficie no expone ningún evento de salida en ningún lado. El modal de Vue empujaría una entrada de historial para el gesto de volver, pero la guarda está condicionada a `closable`, que aquí es `false`, así que la ventana nunca consume una pulsación de volver; el marco de Rust no tiene ninguna de las dos cosas.

```hikari tsx
import { HkProgressDialog } from "@celestia-island/hikari";
import { showProgressDialog } from "@celestia-island/hikari/composables/useProgressDialog";

const handle = showProgressDialog({ title: "Exporting archive" });
handle.setProgress(0, 3);
handle.log("Packing documents");
handle.log("Packing images");

export default () => <HkProgressDialog />;
```

```hikari rust
let handle = show_progress_dialog("Exporting archive");
handle.set_progress(0.0, Some(3.0));
handle.log("Packing documents");
handle.log("Packing images");
rsx! {
    ProgressDialog {}
}
```

Un trabajo que solo tiene un recuento de pasos: `setProgress(0, 3)` fija el denominador por adelantado, así que toda llamada posterior a `setProgress(n)` sin total mantiene la barra en tres partes y solo mueve el relleno.

<!-- api:start -->
## API

### Vue

### Rust

**Propiedades** — `ProgressDialog`

<!-- api:end -->

Las dos tablas de arriba están vacías a propósito: ambas formas se leen sin props aquí, y el bloque
generado lo dice imprimiendo solo los encabezados. **`ProgressDialog` no declara ninguna prop en
absoluto** —ni siquiera una estructura vacía— y la superficie de Vue tampoco declara ninguna. Su
contrato entero es el servicio singleton y su asa, documentado en «Un almacén, tres verbos»; el
comportamiento de cierre `setProgress` / `close` es la única API que tienen estos dos componentes.

## Accesibilidad

- La ventana es el `role="dialog"` del modal con `aria-modal="true"` y su `aria-label` es el título del almacén, exactamente igual que su encabezado visible.
- Nada de aquí es una región viva: ni `log()` ni `setProgress()` anuncian nada a la tecnología de asistencia.
- **No hay recurso de descarte**: ni ✕, ni Escape, ni pulsación en la superposición, así que la vía de cancelación es del host.
- El panel de registro es monoespaciado y simple, y todo lo que deba decirse al usuario pertenece a la línea de estado de la página.
- La superficie de Rust coincide con la de Vue en el nombre, el cierre y la ausencia de prop de descarte.

## Componentes relacionados

- [Modal](./modal.md) — el marco sobre el que se sienta esta ventana, y la elección cuando el usuario debe poder descartar.
- [ProgressBar](./progress-bar.md) — la pista dentro de esta ventana.
- [Spinner](./spinner.md) — el estado indeterminado previo a la primera medición.
- [ConfirmDialog](./confirm-dialog.md) — la decisión que suele empezar un trabajo como este.
- [Toast](./toast.md) — el aviso efímero para un trabajo terminado mientras el usuario estaba fuera.
