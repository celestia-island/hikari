---
title: Aviso bloqueante
icon: octagon-alert
component:
  layer: layer2
  group: popovers
  order: 190
  vue: HkBlockingToast
  rust: BlockingToast
  rust_parts: [BlockingToastCard]
---

# BlockingToast Aviso bloqueante

`HkBlockingToast` renderiza los avisos de consentimiento con forma de toast que bloquean el flujo: una tarjeta compacta en la misma columna fija de esquina superior final que usa la pila transitoria, con un glifo de tono, un título en negrita opcional, el mensaje, un botón Confirm y una ✕ de Cancel. Nunca se descarta solo: el flujo espera la respuesta del usuario, o un tiempo de espera opcional. Es el renderizador de la puerta `useBlockingToast` / `use_blocking_toast`; `BlockingToastCard` es la tarjeta individual (Vue: `HkBlockingToastCard`), documentada con el host que la dispone.

- Recurra a él cuando la respuesta bloquee a quien llama —«Remove this device?», «Let this group's admins view your usage?»— y un modal centrado fuera demasiado pesado.
- Un mensaje que el usuario puede ignorar es [Toast](./toast.md); una condición que sigue siendo verdadera un tiempo es [PersistentToast](./persistent-toast.md).
- Los avisos **se apilan**: cada llamada a `showBlockingToast` renderiza su propia tarjeta de inmediato y se resuelve de forma independiente. Un segundo aviso nunca espera al primero.

## Importación

```tsx
import {
  HBlockingToast,
  useBlockingToast,
  showBlockingToast,
  resolveBlockingToast,
  clearBlockingToasts,
} from "@celestia-island/hikari";
import type { BlockingToastItem, BlockingToastOptions, BlockingToastVariant } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // BlockingToast, BlockingToastCard, BlockingToastItem,
                                   // BlockingToastOptions, BlockingToastVariant, BlockingToastOutcome,
                                   // BlockingToastStore, use_blocking_toast, show_blocking_toast,
                                   // resolve_blocking_toast, clear_blocking_toasts, blocking_toast_timeout_ms
use hikari_components::prelude::*; // BlockingToastProps, BlockingToastCardProps, rsx!, VNode, Callback
```

El componente de Vue se exporta como **`HBlockingToast`** (no `HkBlockingToast`). La forma en Rust es `BlockingToast(BlockingToastProps { … })` para el host y `BlockingToastCard(BlockingToastCardProps { … })` para una tarjeta.

## Hacer una pregunta: promesa en Vue, devoluciones de llamada en Rust

`showBlockingToast(message, options)` devuelve un `Promise<boolean>` en Vue: `true` al Confirmar, `false` al Cancelar **o** al expirar. La puerta de Rust no tiene nada que esperar, así que el resultado llega como devoluciones de llamada —`on_confirm`, `on_cancel`, `on_timeout` en `BlockingToastOptions`— y los dos resultados que Vue junta se mantienen separados, ya que un tiempo de espera suele querer un texto distinto. Pase el mismo manejador a `on_cancel` y `on_timeout` para recuperar la forma de Vue. `resolveBlockingToast(id, true)` resuelve un aviso de forma programática; `clearBlockingToasts()` resuelve todos los avisos pendientes como cancelados.

La puerta renderiza desde una cola, así que monte el host **una vez** a nivel de shell, junto al host de toasts. Cada tarjeta lleva `role="alertdialog"` y `aria-label` = `title ?? message`; el botón Confirm es `danger` en la tarjeta de peligro y `primary` en las otras dos, siempre pequeño; el Cancel es la ✕ fantasma de la casa a tamaño 24 cuyo nombre accesible es la etiqueta de cancelar resuelta, y el orden de botones es **primario primero (izquierda), descartar segundo (derecha)**: el mismo orden que las demás superficies de confirmación.

```hikari tsx
import { ref } from "vue";
import { HBlockingToast, showBlockingToast } from "@celestia-island/hikari";

const answer = ref<string | null>(null);

async function removeDevice() {
  const confirmed = await showBlockingToast("Disconnect `laptop-14` from your account?", {
    title: "Remove device",
    confirmLabel: "Remove",
    cancelLabel: "Keep device",
    variant: "danger",
    timeoutMs: 30000,
  });
  answer.value = confirmed ? "removed" : "kept";
}

removeDevice();

export default () => (
  <div>
    <HBlockingToast />
    <p>{`Decision: ${answer.value ?? "pending"}`}</p>
  </div>
);
```

```hikari rust
rsx! {
    div {
        BlockingToastCard {
            item: BlockingToastItem {
                id: 4002,
                title: Some("Remove device".to_string()),
                message: "Disconnect `laptop-14` from your account?".to_string(),
                confirm_label: Some("Remove".to_string()),
                cancel_label: Some("Keep device".to_string()),
                variant: BlockingToastVariant::Danger,
                timeout_ms: blocking_toast_timeout_ms(Some(30000)),
                ..Default::default()
            },
        }
    }
}
```

Las dos tarjetas hacen la misma pregunta. La TSX está en vivo: pulse Remove o Keep device y la línea de debajo cambia a `removed` o `kept`; déjela 30 segundos y cambia a `kept`: un tiempo de espera resuelve `false`, el mismo valor que produce un cancelar. La tarjeta de Rust es una foto fija: el tono de peligro, el glifo `Alert`, Remove en el botón de peligro y Keep device como nombre de la ✕; pulsarla en un ejemplo no resuelve nada, porque la página de documentación no monta ningún almacén.

## Tonos, etiquetas y las costuras de Rust

Tres tonos: `info` (el predeterminado, «Confirm»), `warning` (un glifo `AlertTriangle`) y `danger` (el destructivo). Toda etiqueta recurre a i18n —`hikari::blockingToast.confirm` / `hikari::blockingToast.cancel`—, así que una tarjeta sin `confirmLabel` / `cancelLabel` sigue leyéndose en el idioma del usuario; el texto de cancelar vive **solo** en el nombre accesible de la ✕ (`aria-label` + `title`), nunca como texto visible.

> **Deltas de Rust, declarados en el código fuente.** El botón de confirmar de Rust emite directamente el contrato `hk-btn*` (`hk-btn hk-btn-primary hk-btn-sm`) en lugar de componer el `Button` de Rust — que ahora es el espejo del `HButton` canónico y emite las mismas clases `hk-btn*`, así que la diferencia es de forma de código, no de marcado; el contenedor se renderiza en su sitio sin z-index en línea por tarjeta (la banda de la hoja ordena las tarjetas, las más nuevas al final); las transiciones y la fijación de geometría de salida no se reproducen; y el glifo de peligro es `MdiIcon::Alert` porque el `XCircle` / `CheckCircle` de lucide no son el glifo que dibujan esos nombres (el paquete incluye `circle-alert` y `check`).

> **Hueco de Rust.** `BlockingToast` toma sus props como `items` (`Option<Vec<BlockingToastItem>>`, `None` renderiza la cola compartida): no hay ninguna prop por la que una página de documentación pueda mostrar tarjetas que no haya encolado, y `BlockingToast { items: … }` dentro de un fence no compila: `error[E0422]: cannot find struct, variant or union type 'BlockingToastProps' in this scope`. `BlockingToastOptions` además lleva `on_confirm` / `on_cancel` / `on_timeout` donde las opciones de Vue solo llevan datos, así que construya las tarjetas directamente con `BlockingToastItem`; `timeout_ms: blocking_toast_timeout_ms(Some(n))` es la misma normalización que aplica el almacén (`Some(0)` significa «sin tiempo de espera»).

```hikari rust
rsx! {
    div {
        BlockingToastCard {
            item: BlockingToastItem {
                id: 4001,
                title: Some("Attack blocked".to_string()),
                message: "snowfox tried to take 14 damage; 6 absorbed by the ward.".to_string(),
                confirm_label: Some("Retaliate".to_string()),
                variant: BlockingToastVariant::Warning,
                ..Default::default()
            },
        }
    }
}
```

Una tarjeta de advertencia en la misma superficie: el glifo de triángulo, una línea de título, el mensaje y Retaliate como etiqueta de confirmar. `cancel_label` se deja vacía, así que la ✕ se nombra con el «Cancel» predeterminado de i18n: el camino de reserva, no un nombre ausente.

<!-- api:start -->
## API

### Vue

### Rust

**Propiedades** — `BlockingToast`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `items` | `Option<Vec<BlockingToastItem>>` | `None` | Render exactly these cards instead of the shared queue (keeps the card layer usable standalone / in tests). |
| `class` | `String` | `""` | — |


**Propiedades** — `BlockingToastCard`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `item` | `BlockingToastItem` | `Default::default()` | — |
| `on_resolve` | `Option<Callback<bool>>` | `None` | Fired with `true` on confirm and `false` on cancel (Vue: the `confirm` / `cancel` emits). |

<!-- api:end -->

## Accesibilidad

- La tarjeta es `role="alertdialog"` con `aria-label` = `title ?? message`, así que un anuncio nombra la pregunta en lugar de leer el cuerpo en crudo.
- Distinta de un modal: no hay trampa de foco, ni bloqueo de desplazamiento, ni foco inicial: el usuario sigue trabajando en otro sitio mientras el aviso espera. Se llega a la tarjeta por el orden de tabulación normal, y **no** es una región viva, así que un aviso en cola no se vuelve a anunciar en cada actualización no relacionada.
- El texto visible del botón Confirm es su nombre. El control Cancel es un botón de icono cuyo `aria-label` y `title` son la etiqueta de cancelar resuelta, así que «Keep device» se oye aunque el botón solo muestre una ✕.
- El orden codifica el significado dos veces: el glifo nombra el tono, y el orden primario/descartar (confirmar a la izquierda, cancelar a la derecha) es la convención de la casa en las superficies de confirmación.
- El tiempo de espera es silencioso para la tecnología de asistencia: nada anuncia que un aviso expirará. Si el plazo importa, dígalo en el mensaje.

## Componentes relacionados

- [Toast](./toast.md) — la pila transitoria junto a la que se sitúan estas tarjetas.
- [IconButton](./icon-button.md) — el asiento de la ✕ fantasma que monta el cancelar.
- [Button](./button.md) — la familia de botones cuyo espaciado y etiqueta clona el confirmar.
- [PersistentToast](./persistent-toast.md) — un chip que permanece mientras una condición se mantiene, en lugar de preguntar una vez.
