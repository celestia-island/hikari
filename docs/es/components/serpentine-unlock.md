---
title: Desbloqueo serpenteante
icon: spline
component:
  layer: layer3
  group: status-feedback
  order: 612
  vue: HkSerpentineUnlock
  parent: delete-gate-window
---

# SerpentineUnlock Desbloqueo serpenteante

- **No es un captcha**: nada se verifica en el servidor. Existe para que una acción destructiva cueste suficiente atención motriz como para no ocurrir por accidente o por memoria muscular.
- Recurra a él dentro de una ventana de eliminación ([DeleteGateWindow](./delete-gate-window.md) lo monta como único control de confirmación); móntelo directamente solo cuando un host posea él mismo la confirmación circundante.
- Una confirmación que solo necesita una decisión es [HkConfirmDialog](./confirm-dialog.md); el coste de este control es el propósito, así que pertenece a actos irreversibles.

## Importación

```tsx
import { HkSerpentineUnlock } from "@celestia-island/hikari";
```

`HkSerpentineUnlock` es solo de Vue: `packages/components/src` no tiene ningún `serpentine_unlock.rs` ni ningún `pub fn SerpentineUnlock`, así que el lado de Rust de esta página no tiene contrapartida en esta oleada. Tres props de cadena son obligatorias —`label`, `grabHint`, `trackingHint`—; todo lo demás (`seed`, `turns`, `tone`, `disabled`, `resetKey`) es ajuste opcional, y `tone` vale `"danger"` por defecto.

## El carril y el mango

El carril se genera por montaje: una polilínea de tres filas que empieza en el borde izquierdo sobre la línea de centro vertical, hace 3–5 giros de 90° sembrados con tramos horizontales y verticales estrictamente alternos, y termina en el borde derecho de vuelta en la línea de centro con un tramo final horizontal. `turns` es el rango de número de esquinas `[min, max]`; el recuento dibujado es una elección sembrada dentro de él ajustada a un valor impar construible, así que una petición par se fija **hacia abajo** y el valor predeterminado es `[3, 5]`.

`seed` hace reproducible el carril: omítalo en producción (un laberinto nuevo por montaje es el comportamiento previsto) y pase un número fijo para pruebas y revisión de diseño. `label` nombra lo que está a punto de ocurrir («this workspace»); `grabHint` es la instrucción antes de agarrar el mango y `trackingHint` la de mientras el recorrido está en curso.

```hikari tsx
import { HkSerpentineUnlock } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "520px" };

export default () => (
  <div style={column}>
    <HkSerpentineUnlock
      label="this workspace"
      grabHint="Hold the handle and follow the lane"
      trackingHint="Keep going"
      seed={7}
    />
    <HkSerpentineUnlock
      label="this account"
      grabHint="Hold the handle and trace the whole lane"
      trackingHint="Keep going — release only at the end"
      turns={[5, 7]}
      tone="danger"
      seed={11}
    />
  </div>
);
```

`tone` es `"danger"` por defecto (el énfasis de clase eliminación) y `"default"` para una puerta neutra; la clase modificadora es `hk-serpentine--danger`. El carril mismo es una polilínea SVG simple bajo `aria-hidden`, con una superposición recorrida dibujada por `stroke-dashoffset`: el progreso visual es decoración, el progreso *anunciado* es la línea de pista.

## Seguimiento, liberación y el retorno elástico

Una pulsación a menos de 24px del mango en reposo lo agarra; un clic suelto en otro punto del carril se ignora primero, así que un tropiezo no puede matar un retorno en curso. Mientras se sigue, el puntero se proyecta sobre el carril (punto más cercano) y el progreso es la fracción de arco proyectada: el arco del carril es más largo que su extensión en x por los tramos verticales, así que llegar al borde lejano aterriza exactamente en 1. El seguimiento es indulgente por diseño: a menos de 30px del carril el mango sigue, fuera de eso el mango se queda donde está (un temblor táctil no debe costar el recorrido), y no hay estado de fallo.

Una liberación al 98% o más confirma; cualquier liberación anterior emite `cancel(progress)` y hace volver el mango con un muelle. Bajo `prefers-reduced-motion: reduce` el muelle colapsa a un reinicio instantáneo. `disabled` deja inerte la puerta y la saca del orden de tabulación; `resetKey` devuelve el mango a su sitio y limpia un estado confirmado tras una cancelación externa.

```hikari tsx
import { HkSerpentineUnlock } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";
import { ref } from "vue";

const wrap: CSSProperties = { display: "grid", gap: "12px", width: "520px" };
const busy = ref(false);
const resetKey = ref(0);
const status = ref("Idle");

export default () => (
  <div style={wrap}>
    <HkSerpentineUnlock
      label="this workspace"
      grabHint="Hold the handle and follow the lane"
      trackingHint="Keep going"
      disabled={busy.value}
      resetKey={resetKey.value}
      seed={3}
      onConfirm={() => { busy.value = true; status.value = "Confirmed — deleting…"; }}
      onCancel={(progress: number) => { status.value = `Released at ${Math.round(progress * 100)}%`; }}
    />
    <button type="button" onClick={() => { busy.value = false; resetKey.value += 1; status.value = "Idle"; }}>
      Re-arm
    </button>
    <p style={{ margin: 0, fontSize: "13px" }}>{status.value}</p>
  </div>
);
```

El botón de rearme es del propio host: limpia `disabled` y sube `resetKey`, que es exactamente la vía de cancelación externa para la que existe la prop. La puerta lee `disabled` en cada punto de entrada de puntero y de teclado, así que un padre que lo cambie mientras corre la eliminación congela la puerta en lugar de competir con ella.

## La ruta de teclado

La puerta es enfocable y todo su trabajo es alcanzable sin puntero: enfóquela, mantenga `Space` para agarrar el mango, dirija con las teclas de flecha (cada pulsación avanza uno de veinte pasos por el carril), suelte y pulse `Enter` en la meta. `Escape` cancela en el progreso actual.

```hikari tsx
import { HkSerpentineUnlock } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", width: "520px" };

export default () => (
  <div style={column}>
    <HkSerpentineUnlock
      label="this workspace"
      grabHint="Press Space to grab, then steer with the arrow keys"
      trackingHint="Keep going, then press Enter at the end"
      tone="default"
      seed={2}
    />
    <p style={{ margin: 0, fontSize: "13px" }}>
      Keyboard: Space grabs, the arrow keys walk, Enter confirms at the goal, Escape cancels.
    </p>
  </div>
);
```

La puerta con `tone="default"` de arriba es la variante neutra: el mismo recorrido sin el énfasis de peligro, que es la forma correcta para un acto tipo «transferir propiedad» cuyas consecuencias son reversibles.

**Solo de Vue.** No hay réplica en Rust de este componente, así que todo ejemplo de esta página es solo TSX; la ventana de eliminación que lo aloja tampoco tiene composición en Rust, y un host de Rust que necesite una puerta deliberada construye una junto al modal espejado.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `label` | `String` | — | ✓ |
| `grabHint` | `String` | — | ✓ |
| `trackingHint` | `String` | — | ✓ |
| `seed` | `Number` | `null` | — |
| `turns` | `asPropType<[number, number]>(Array)` | `null` | — |
| `tone` | <code>String as PropType&lt;"default" &#124; "danger"&gt;</code> | `"danger"` | — |
| `disabled` | `Boolean` | `false` | — |
| `resetKey` | `Number` | `0` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `confirm` | — |
| `cancel` | `number` |

<!-- api:end -->

## Accesibilidad

- La raíz de la puerta es `role="group"` nombrado por `label`, así que el grupo anuncia lo que está a punto de hacer («this workspace, group») y contiene el recorrido.
- Es una parada de tabulación (`tabindex="0"` mientras está habilitada, `-1` mientras está `disabled`) con una ruta de teclado completa —`Space` para agarrar, teclas de flecha para dirigir, `Enter` para confirmar en la meta, `Escape` para cancelar—, así que el gesto nunca es solo de puntero.
- La línea de pista es `aria-live="polite"` e informa del progreso en bandas del 20% (0, 20, 40, 60, 80, 100), recalculadas en ambas direcciones: el recorrido da a un usuario de lector de pantalla las mismas balizas que la barra de progreso visual da a todos los demás.
- El SVG del carril y el mango son decoración `aria-hidden`: nada de la polilínea se expone, así que la geometría puede cambiar por montaje sin que un lector de pantalla se encuentre nunca con una forma sin sentido.
- Tras un recorrido completado, mientras el padre actúa sobre él, la puerta está `aria-busy` y la línea de pista muestra un indicador en lugar de una marca de éxito: la puerta no sabe si la acción del padre tuvo éxito, y una marca de verificación reclamaría una finalización que no posee. **Defecto del código fuente:** la raíz de la puerta renderiza `aria-busy="true"` solo mientras un intento está confirmado; el estado antes del recorrido y durante él no lleva nada, y el atributo nunca se empareja con la fase de ocupado que el padre realmente posee (el indicador de la línea de pista). Un lector de pantalla oye por lo tanto el texto de pista que se mueve sin ninguna indicación de ocupado en el grupo mientras corre la eliminación.
- `prefers-reduced-motion: reduce` sustituye el muelle de retorno por un reinicio instantáneo; el comportamiento de la puerta no cambia, solo se descarta el movimiento.

## Componentes relacionados

- [DeleteGateWindow](./delete-gate-window.md) — la ventana de confirmación que monta esta puerta como su único control de confirmación, en tono `danger`.
