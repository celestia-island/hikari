---
title: Notificación
icon: bell
component:
  layer: layer2
  group: popovers
  order: 180
  vue: HkToast
  rust: Toast
  rust_parts: [ToastItemView]
---

# Toast Notificación

`HkToast` renderiza la pila transitoria de esquina: una tarjeta por **tipo** en la columna fija superior-final, cada tarjeta mostrando un mensaje (el más reciente que haya terminado de entrar), un glifo por tipo, un contador «N msgs» opcional, un botón de acción en línea opcional, un botón de copiar opcional y una ✕ de cerrar. Es el renderizador del almacén `useToast()` / `use_toast()`; el almacén decide qué se apila, y la tarjeta solo lo dibuja.

- Recurra a él cuando una página necesite decir algo y seguir trabajando: «Saved», «Upload failed». Empuje a través del almacén (`toast.success("…")`), nunca montando tarjetas a mano: el almacén posee el hueco por tipo, las duraciones, el tope de mensajes y los temporizadores.
- Un aviso que deba **responderse** antes de que el flujo continúe es [BlockingToast](./blocking-toast.md): nunca se descarta solo.
- Un chip de estado que vive en una barra de cromo junto a una condición (una carga en curso, una caída de un servicio superior) es [PersistentToast](./persistent-toast.md); una fila de esos con desbordamiento es [PersistentToastGroup](./persistent-toast-group.md).

## Importación

```tsx
import { HToast, useToast } from "@celestia-island/hikari";
import type { ToastAction, ToastItem, ToastMessage, ToastType } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Toast, ToastItemView, use_toast, ToastStore, ToastType,
                                   // ToastSlot, ToastMessage, ToastAction, ToastOptions,
                                   // toast_count_label, toast_auto_dismiss_ms
use hikari_components::prelude::*; // ToastProps, ToastItemViewProps, rsx!, VNode, Callback, Signal
```

El componente de Vue se exporta como **`HToast`**; `HkToast` (y `HkToastItem`) no están en el barrel raíz, así que `import { HkToast } from "@celestia-island/hikari"` no resuelve: use `HToast`. Su prop es `teleport`, que vale `true` por defecto. La forma en Rust es `Toast(ToastProps { … })`.

## Un hueco por tipo, y cómo aterrizan los mensajes en él

Los empujes se agregan por **tipo**: `error`, `success`, `warning`, `info`, `loading` —como mucho un hueco cada uno, en orden del primer empuje—. Cada empuje posterior del mismo tipo se añade a la lista de mensajes de ese hueco, hasta `MAX_TOASTS_PER_SLOT` (5); pasado eso se **descarta el mensaje más antiguo**. Un texto idéntico empujado dos veces seguidas es un **duplicado**: sustituye a la entrada anterior en lugar de añadirse, reutiliza su id, y reinicia el reloj de descarte. La tarjeta muestra `count > 1` como un contador «N msgs» mientras el cuerpo sigue mostrando un mensaje a la vez: el más nuevo, una vez que su ventana de intercambio se ha cerrado (véase abajo).

```hikari tsx
import { ref, onMounted } from "vue";
import { HToast, useToast } from "@celestia-island/hikari";

const toast = useToast();
const mounted = ref(false);

onMounted(() => {
  mounted.value = true;
  toast.success("Config saved");
  toast.show("Export queued", { type: "info" });
  toast.error("Upload failed");
});

export default () => (
  <div>
    <HToast />
    <p>{`Slots: ${toast.toasts.length}`}</p>
  </div>
);
```

```hikari rust
fn ignore_copy(_text: String) {}

rsx! {
    div {
        Toast { on_copy: Some(Callback::new(ignore_copy)) }
    }
}
```

La tarjeta TSX siembra tres huecos al montar —un éxito verde, un info azul y un error rojo—, cada uno con su propio glifo y su propio reloj. La tarjeta de Rust es un **fotograma fijo**: nada se empuja, así que la pila es la columna vacía. La API del almacén en ese lado es `use_toast()`, un handle `ToastStore` copiable con `success`, `error`, `show`, `push`, `loading`, `remove` y `slots`.

## El botón de acción, el botón de copiar y la ✕ de cerrar

Una acción en línea (`action.label` + `action.onClick`, hoy «Undo» tras un borrado) la **posee el último empuje**: cada empuje la establece o la limpia, así que un mensaje simple quita el botón del hueco compartido. La acción es de un solo disparo y la tarjeta se descarta **primero** y el manejador corre **después**: un manejador que lance no puede mantener en pantalla una notificación ya descartada. `copyable` es una mejora monótona (un `true` explícito lo activa para todo el hueco y nunca lo desactiva) y vale `true` por defecto solo para `error` / `warning`; la carga de la copia es cada mensaje apilado unido por una línea en blanco. La ✕ siempre renderiza.

El host de Rust suministra él mismo el sumidero del portapapeles: `Toast { on_copy }` es un `Callback<String>` que recibe ese texto unido, porque el crate no expone ninguna operación de portapapeles. Dentro de `ToastItemView` la misma costura es `on_copy`.

```hikari rust
rsx! {
    div {
        ToastItemView {
            slot: ToastSlot {
                id: 1,
                toast_type: ToastType::Error,
                messages: vec![
                    ToastMessage { id: 1, text: "Upload failed: 503 from storage".to_string() },
                    ToastMessage { id: 2, text: "Upload failed: 504 from storage".to_string() },
                ],
                duration: Some(30000),
                copyable: true,
                action: Some(ToastAction {
                    label: "Retry".to_string(),
                    on_click: None,
                }),
            },
            displayed: Some(ToastMessage {
                id: 2,
                text: "Upload failed: 504 from storage".to_string(),
            }),
        }
    }
}
```

```hikari tsx
import { onMounted } from "vue";
import { HToast, useToast } from "@celestia-island/hikari";

export default () => {
  const toast = useToast();
  onMounted(() => {
    toast.show("Upload failed: 503 from storage", {
      type: "error",
      copyable: true,
      action: { label: "Retry", onClick: () => {} },
    });
    toast.show("Upload failed: 504 from storage", { type: "error", copyable: true });
  });
  return <HToast />;
};
```

Un hueco, dos mensajes, el más nuevo mostrado, el contador leyendo «2 msgs». La tarjeta lleva la acción en línea, el botón de copiar y la ✕: tres controles en una fila. La tarjeta Vue está viva: la ✕ quita del almacén de toasts —un singleton de módulo que la página de documentación comparte—, el botón de copiar escribe en el portapapeles y Retry ejecuta una devolución de llamada vacía. La tarjeta Rust es un fotograma fijo: sus controles no actúan.

## Temporización, rotación y los deltas de Rust

Cada tipo tiene una duración predeterminada: `error` / `warning` 30 s, `success` / `info` 3 s, `loading` nunca (`0`); una `duration` por llamada la anula y `0` significa «esperar a la ✕». El reloj **se reinicia en cada empuje** al hueco. Cuando hay varios mensajes apilados, el cuerpo intercambia out-in al más nuevo (una ventana de ~150 ms): la tarjeta que se ve en una instantánea es un único fotograma de esa rotación, nunca la animación.

> **Deltas de Rust, declarados en el código fuente.** El almacén es un `thread_local` compartido por cada host `Toast`, así que dos hosts montados renderizan la misma pila; las clases de transición `hk-toast-enter/leave/move` de la hoja y la fijación de geometría de salida no se reproducen (un hueco eliminado desaparece en el siguiente renderizado); el contenedor se renderiza en su sitio (`position: fixed` hace el trabajo) y pierde la valla de apilamiento de la raíz de superposición; `error` usa `MdiIcon::Alert` y `success` `MdiIcon::Check` porque esos nombres dibujan `circle-alert` y `check` de lucide, no los gemelos `XCircle` / `CheckCircle` que usa Vue.

> **Literales numéricos.** Los ejemplos escriben las duraciones sin separadores de dígitos (`Some(30000)`), como se leen los valores predeterminados del tipo (30 s para `error` / `warning`, 3 s para `success` / `info`). Eso es estilo, no un límite: los literales agrupados como `Some(30_000)` son Rust corriente y compilan bien.

> **Hueco de Rust.** `Toast` / `ToastItemView` no aceptan prop de icono en Rust: `ToastItemViewProps` es `slot`, `displayed`, `on_remove`, `on_copy`. Pasar `icon: …` dentro de un bloque `rsx!` falla con `error[E0560]: struct 'hikari_components::ToastItemViewProps' has no field named 'icon'`. Renderizar `Toast` mismo sí compila: monta el contenedor del almacén thread-local e imprime lo que el almacén ya tenga (`Toast {}` renderiza un `div.hk-toast-container` vacío), que es la instantánea honesta de un host que aún no ha empujado nada.

```hikari tsx
import { ref, onMounted } from "vue";
import { HToast, useToast } from "@celestia-island/hikari";

const toast = useToast();
const mounted = ref(false);

onMounted(() => {
  mounted.value = true;
  toast.show("Preparing export", { type: "info", action: { label: "Undo", onClick: () => toast.show("Export cancelled") } });
});

export default () => (
  <div>
    <HToast teleport={false} />
    <p>{`Slots: ${toast.toasts.length}`}</p>
  </div>
);
```

```hikari rust
rsx! {
    div {
        ToastItemView {
            slot: ToastSlot {
                id: 2,
                toast_type: ToastType::Warning,
                messages: vec![ToastMessage {
                    id: 3,
                    text: "Disk is 91% full".to_string(),
                }],
                duration: Some(30000),
                copyable: true,
                action: None,
            },
            displayed: Some(ToastMessage {
                id: 3,
                text: "Disk is 91% full".to_string(),
            }),
        }
    }
}
```

La tarjeta TSX monta la pila con `teleport: false`, la cara para shells de host que poseen su propio contexto de apilamiento, donde el telón del shell pintaría encima de la banda teletransportada. La tarjeta de Rust es la forma de un solo mensaje: un aviso, botón de copiar, sin contador, sin acción.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `teleport` | `Boolean` | `true` | — |

### Rust

**Propiedades** — `Toast`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `on_copy` | `Option<Callback<String>>` | `None` | Copy sink for the per-item copy button: receives the slot's messages joined by a blank line (Vue: the item's own `useClipboard()`). |
| `class` | `String` | `""` | — |


**Propiedades** — `ToastItemView`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `slot` | `ToastSlot` | `Default::default()` | The aggregated slot (Vue: the item's `toast` prop). |
| `displayed` | `Option<ToastMessage>` | `None` | The message the rotation gate displays (Vue: `displayedMessage`); `None` renders empty text. |
| `on_remove` | `Option<Callback<u64>>` | `None` | Fired with the slot id when the ✕ or the inline action dismisses it (Vue: the `remove` emit). |
| `on_copy` | `Option<Callback<String>>` | `None` | Fired with the joined text when the copy button is clicked. |

<!-- api:end -->

## Accesibilidad

- Cada tarjeta es su propia región viva: `role="alert"` + `aria-live="assertive"` para `error`, `role="status"` + `aria-live="polite"` para cualquier otro tipo. Los errores interrumpen por lo tanto al lector de pantalla, y el resto se pone en cola detrás de lo que esté diciendo.
- El contador («2 msgs») es texto plano dentro de la región viva, así que se anuncia con el mensaje al que acompaña, no como una actualización aparte.
- Los controles de copiar y cerrar son botones reales con nombres accesibles de las cadenas de i18n `hikari::toast.copy` / `hikari::toast.close` (y `title` para la pista de hover); la etiqueta visible de la acción en línea **es** su nombre: Vue no añade ningún `title` a propósito, para que la información sobre herramientas nunca repita el botón.
- El span del mensaje lleva `title` = el texto completo, el único recurso de hover para un mensaje recortado a tres líneas.
- La pila es una columna fija sin rol de referente y sin nada enfocable propio salvo los botones de cada tarjeta; una notificación nunca toma el foco, así que un usuario de teclado solo llega a sus botones tabulando hasta la esquina.

## Componentes relacionados

- [BlockingToast](./blocking-toast.md) — el aviso con forma de toast que espera una respuesta.
- [PersistentToast](./persistent-toast.md) — el chip de barra de cromo que permanece mientras se mantiene una condición.
- [PersistentToastGroup](./persistent-toast-group.md) — una fila de esos chips con desbordamiento «+N».
- [IconButton](./icon-button.md) — los asientos de copiar y cerrar que monta la tarjeta.
