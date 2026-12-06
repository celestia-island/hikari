---
title: Ventana de puerta de eliminación
icon: trash
component:
  layer: layer3
  group: status-feedback
  order: 610
  vue: HkDeleteGateWindow
---

# DeleteGateWindow Ventana de puerta de eliminación

- la superficie de confirmación es una ventana corriente ([HkModal](./modal.md) debajo): título, cuerpo, cerrar; la puerta no inventa una superposición nueva;
- el control de confirmar es [HkSerpentineUnlock](./serpentine-unlock.md), montado en tono `danger`, que posee el carril, el mango, la ruta de teclado y el retorno elástico;
- el slot del mensaje debe rellenarse con chips [HkDeleteFact](./delete-fact.md), uno por dato clave, para que el acto nombre visiblemente su objetivo en lugar de señalar a un bulto anónimo.

- Recurra a él en cualquier acción de clase eliminación cuyo coste se mida en datos de otras personas: un espacio de trabajo, un conjunto de repositorios, una cuenta con adjuntos.
- La REGLA DE LA CASA para el slot forma parte del contrato, no es una sugerencia de estilo: el texto debe llevar el nombre de la cosa (y el alias por idioma cuando exista), su propietario, su tamaño o contadores, y los nombres de todo lo que cuelga de ella, cada uno envuelto en un chip de dato.
- Una confirmación que solo necesita un botón es [HkConfirmDialog](./confirm-dialog.md); esta ventana cuesta al usuario atención motriz real, y precisamente por eso se reserva para actos irreversibles.

## Importación

```tsx
import { HkDeleteGateWindow } from "@celestia-island/hikari";
```

`HkDeleteGateWindow` es solo de Vue: `packages/components/src` no tiene ningún `delete_gate_window.rs` ni ningún `pub fn DeleteGateWindow`, así que el lado de Rust de esta página no tiene contrapartida en esta oleada. El componente es una composición fina —renderiza `HkModal` alrededor de `HkSerpentineUnlock` y reenvía el slot del mensaje—, así que un host de Rust que necesite la misma puerta compone el modal espejado con su propio control de confirmación.

## La ventana y su mensaje

`open` es la visibilidad de la ventana (`v-model:open`), `title` es el título de la ventana, y el slot predeterminado es el área del mensaje: la ventana renderiza el envoltorio a su alrededor, así que los chips entran sin conocer ningún nombre de clase. Cerrar la ventana abandona la acción: `update:open` pasa a falso y no ocurre nada más. `confirm` se dispara exactamente una vez, tras un recorrido completo liberado en la meta; el padre realiza ahí la eliminación real.

```hikari tsx
import { HkDeleteGateWindow, HkDeleteFact } from "@celestia-island/hikari";

export default () => (
  <HkDeleteGateWindow
    open
    title="Delete workspace"
    label="this workspace"
    grabHint="Hold the handle and follow the lane"
    trackingHint="Keep going"
    seed={7}
  >
    <HkDeleteFact label="Name" value="ml-lab" />
    <HkDeleteFact label="Owner" value="demiurge" />
    <HkDeleteFact label="Repositories" value="7" />
    <HkDeleteFact label="Attached" value="ci-cache, datasets, checkpoints" />
  </HkDeleteGateWindow>
);
```

`label` es lo que el usuario confirmador está a punto de eliminar («this workspace»): nombra el recorrido en la línea de pista propia de la puerta y en su nombre accesible, así que manténgalo una frase nominal que encaje en una oración. `grabHint` es la instrucción antes de agarrar el mango y `trackingHint` la de mientras se está arrastrando.

## El recorrido, su tono y su coste

`turns` es el rango de número de esquinas `[min, max]`, ambos incluidos; el recuento real es un sorteo sembrado dentro de él, ajustado a un valor impar construible: el último tramo del carril es estructural, así que una petición par se fija hacia abajo y un rango omitido conserva el valor predeterminado `[3, 5]`. Las eliminaciones de mayor apuesta piden más vueltas, que es el único mando que ajusta el coste del gesto.

`seed` hace reproducible el carril. Producción lo omite y se genera un laberinto aleatorio nuevo por montaje; las pruebas y la revisión de diseño pasan una semilla fija. `disabled` desactiva la puerta mientras la RPC de eliminación está en curso. El carril se genera una vez por montaje, así que volver a abrir la misma ventana no dibuja un laberinto nuevo: quien llame y necesite un carril nuevo para un segundo objetivo vuelve a montar la ventana (una `key` que cambia), porque el `resetKey` propio del componente de la puerta no lo reenvía este envoltorio.

```hikari tsx
import { HkDeleteGateWindow, HkDeleteFact } from "@celestia-island/hikari";

export default () => (
  <HkDeleteGateWindow
    open
    title="Delete account"
    label="this account"
    grabHint="Hold the handle and trace the whole lane"
    trackingHint="Keep going — release only at the end"
    turns={[5, 7]}
    seed={11}
  >
    <HkDeleteFact label="Name" value="ada" />
    <HkDeleteFact label="Owner" value="ada" />
    <HkDeleteFact label="Workspaces" value="2" />
  </HkDeleteGateWindow>
);
```

## Eventos y la tarea del padre

La ventana informa de tres cosas: `update:open` (la ventana pidió cerrarse), `confirm` (el recorrido se completó) y `cancel(progress)` (una liberación temprana, que transporta cuánto avanzó el mango por el carril, `0..1`; el padre puede registrarlo o ignorarlo). La tarea del padre en `confirm` es la eliminación misma, y la puerta permanece ocupada mientras corre, que es para lo que está `disabled`.

```hikari tsx
import { HkDeleteGateWindow, HkDeleteFact } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const deleting = ref(false);
const log = ref("");

function confirm(): void {
  deleting.value = true;
  log.value = "Deleting…";
}

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <HkDeleteGateWindow
      open={open.value}
      onUpdate:open={(value: boolean) => { open.value = value; }}
      title="Delete workspace"
      label="this workspace"
      grabHint="Hold the handle and follow the lane"
      trackingHint="Keep going"
      disabled={deleting.value}
      seed={3}
      onConfirm={confirm}
      onCancel={(progress: number) => { log.value = `Released at ${Math.round(progress * 100)}%`; }}
    >
      <HkDeleteFact label="Name" value="ml-lab" />
      <HkDeleteFact label="Owner" value="demiurge" />
    </HkDeleteGateWindow>
    <p style={{ margin: 0, fontSize: "13px" }}>{log.value}</p>
  </div>
);
```

El `onConfirm` de arriba cambia `disabled`, lo que congela la puerta: el carril no se vuelve a armar con una segunda pulsación mientras corre la eliminación. Un padre que vuelva a abrir la ventana con un objetivo nuevo debería cambiar también la identidad del objetivo, porque el carril mismo solo se resiembra con `seed` o con un remontaje.

**Solo de Vue.** Todo ejemplo de esta página es solo TSX por la razón dada en Importación: la composición no tiene réplica en Rust. Una página de Rust llega a la misma forma montando el modal espejado con su propia superficie de confirmación, y enlaza a [SerpentineUnlock](./serpentine-unlock.md) para el contrato propio del carril.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `open` | `Boolean` | `false` | — |
| `title` | `String` | — | ✓ |
| `label` | `String` | — | ✓ |
| `grabHint` | `String` | — | ✓ |
| `trackingHint` | `String` | — | ✓ |
| `turns` | `asPropType<[number, number]>(Array)` | `null` | — |
| `seed` | `Number` | `null` | — |
| `disabled` | `Boolean` | `false` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:open` | `boolean` |
| `confirm` | — |
| `cancel` | `number` |

<!-- api:end -->

## Accesibilidad

- La ventana es la superficie modal corriente: un título `h1`, el slot del mensaje y una vía de cierre. Escape y la superposición siguen las propias reglas de cierre del modal, así que la puerta hereda el contrato de descarte de la familia en lugar de inventarse uno.
- La puerta misma es un `role="group"` nombrado por `label`: un usuario de lector de pantalla oye «this workspace, group» y después la línea de pista, que es `aria-live="polite"` y cambia según avanza el intento.
- La puerta es enfocable (`tabindex="0"` mientras está habilitada, `-1` mientras está `disabled`) y tiene una ruta de teclado completa: mantenga `Space` para agarrar, dirija con las teclas de flecha, pulse `Enter` en la meta, `Escape` cancela. La puerta no es por lo tanto un control solo de puntero.
- Mientras el padre actúa sobre un recorrido completado la puerta está `aria-busy` y su línea de pista muestra un indicador en lugar de una marca de éxito: la puerta no puede saber si la eliminación tuvo éxito, y una marca de verificación ahí reclamaría una finalización que no posee.
- Los chips de dato son spans simples con una etiqueta y un valor; se leen como texto dentro del mensaje, así que la estructura de la frase alrededor es cosa del padre escribirlo («Deleting … created by …»).

## Componentes relacionados

- [SerpentineUnlock](./serpentine-unlock.md) — el control de acción deliberada que esta ventana monta como su única vía de confirmación.
