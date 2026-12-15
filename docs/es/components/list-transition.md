---
title: Transición de lista
icon: list-restart
component:
  layer: layer2
  group: motion
  order: 170
  vue: HkListTransition
  rust: ListTransition
---

# ListTransition Transición de lista

`HkListTransition` es la coreografía de listas por clave: las filas se funden y escalan al entrar, colapsan el espacio que ocupaban al quitarse, y dejan que sus hermanas se deslicen a las nuevas posiciones. Es el contenedor base de «los elementos de la lista han cambiado» en la biblioteca: filas, tarjetas y cascadas corren su añadir / quitar / reordenar a través de él en lugar de una interpolación hecha a mano, así que la coreografía, el informe de animación y el colapso por movimiento reducido se escriben una vez.

- Recurra a él alrededor de cualquier lista con clave que renderice: dé a cada fila una clave estable, envuelva la lista, y el añadir / quitar / mover obtiene el movimiento de la familia gratis. Una lista renderizada en bloque que deba aparecer en silencio mantiene `appear` desactivado, que es el valor predeterminado.
- El hermano de lista de [Crossfade](./crossfade.md): aquel intercambia **una** generación de contenido en su sitio, este anima **muchas** filas a la vez y además posee el espacio que liberan.
- Para un solo panel que deba mantener su instancia viva, use [PaneHolder](./pane-holder.md); para un intercambio de contenido cuya caja cambia, [TransitionContainer](./transition-container.md).

## Importación

```tsx
import { HkListTransition } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ListTransition, ListTransitionVariant, ListTransitionPhase, ListTransitionItem
use hikari_components::prelude::*; // ListTransitionProps, rsx!, VNode
```

`ListTransition` es una función simple, `ListTransition(ListTransitionProps { … })`; dentro de `rsx!` toda prop puede omitirse: un `items` vacío y ninguna fila `leaving` es una lista vacía legal que no renderiza filas y no entra en pánico. La forma de Vue toma sus filas como hijos con clave del slot predeterminado; el espejo las toma como un vector `items` de `ListTransitionItem { key, content }`, más un vector `leaving` para las filas que el host sigue reteniendo.

## Variantes, duraciones y la pista de movimiento

Cinco variantes de entrada/salida, todas nombradas `hk-list-{variant}` en el DOM:

- `pop` (predeterminada), `slide`, `fade`: los fundidos estándar de entrada/salida; una fila saliente se levanta del flujo (`position: absolute`) para que el espacio se contraiga al instante.
- `grow`: un escalado de entrada con un escalonado de un pulso; la salida colapsa en su sitio y las hermanas cierran el hueco después.
- `reveal`: un apretón sensible a la altura: las filas entrantes se expanden desde el 80% de su altura natural y las salientes se encogen de vuelta, así que la altura propia del contenedor anima.
- `surface`: la coreografía de ventana: una fila sube 10px mientras se asienta desde un 97% de escala y se funde al entrar, y sale hundiéndose de vuelta; las hermanas se deslizan al espacio liberado.

Tres propiedades personalizadas llevan el reloj: la pista de movimiento (FLIP) corre con `--hk-list-duration` (0.3s), y las pistas de entrada y salida corren con la mitad (0.15s) y empiezan **al mismo tiempo** que el movimiento: una fila vieja se encoge mientras sus vecinas se deslizan, nada espera a nada. Un host anula por instancia con `duration` / `enterDuration` / `leaveDuration` (tiempos CSS, publicados como las tres propiedades en el elemento host), o define las propiedades en cualquier ancestro, porque las propiedades personalizadas se heredan.

`move` activa la pasada FLIP sobre las hermanas; con ella desactivada, el elemento host lleva `hk-list-move-disabled` en su lugar. Solo de Vue: el espejo de Rust sigue escribiendo esa clase (su prop `move_enabled`), pero tairitsu parchea sin una pasada FLIP, así que allí tampoco se desliza nada en ningún caso.

```hikari tsx
import { HkListTransition } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px", width: "340px" };
const rows = ref([{ key: "a", label: "Draft" }, { key: "b", label: "Review" }]);

const add = () => {
  const n = rows.value.length + 1;
  rows.value = [...rows.value, { key: `row-${n}`, label: `Task ${n}` }];
};

export default () => (
  <div style={frame}>
    <button type="button" onClick={add}>Add row</button>
    <HkListTransition move duration="200ms">
      {rows.value.map((row) => (
        <div key={row.key}>{row.label}</div>
      ))}
    </HkListTransition>
    <HkListTransition variant="reveal">
      {rows.value.slice(0, 2).map((row) => (
        <div key={row.key}>{row.label}</div>
      ))}
    </HkListTransition>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:340px",
        button { "data-action": "add-row", "Add row" }
        ListTransition {
            move_enabled: true,
            items: vec![
                ListTransitionItem { key: "a".to_string(), content: rsx! { div { "Draft" } } },
                ListTransitionItem { key: "b".to_string(), content: rsx! { div { "Review" } } },
                ListTransitionItem { key: "c".to_string(), content: rsx! { div { "Task 3" } } },
            ],
            leaving: vec![
                ListTransitionItem { key: "gone".to_string(), content: rsx! { div { "Archived" } } },
            ],
        }
        ListTransition {
            variant: ListTransitionVariant::Reveal,
            items: vec![
                ListTransitionItem { key: "a".to_string(), content: rsx! { div { "Draft" } } },
                ListTransitionItem { key: "b".to_string(), content: rsx! { div { "Review" } } },
            ],
        }
    }
}
```

**La instantánea es un fotograma fijo; la coreografía no está en ella.** La tarjeta de Rust dibuja un lote: tres filas activas en el orden de `items` y un fantasma retenido detrás. La fase es la `Idle` predeterminada, así que ninguna fila lleva clase de transición y el fantasma es simplemente una fila extra en la cola: la imagen de un lote ya asentado. Todo paso que la haría moverse (una fila preparándose en `-enter-from`, las hermanas haciendo FLIP, el fantasma encogiéndose) lo impulsa el tiempo de ejecución del host, y una instantánea renderiza marcado sin ejecutar nada de ello.

## El lote controlado (Rust) frente a TransitionGroup (Vue)

El `TransitionGroup` de Vue corre el lote mediante ganchos por hijo: `beforeEnter` / `afterEnter` / `beforeLeave` / `afterLeave` refcuentan una ventana de transición informada, y `beforeLeave` es donde la fila saliente se fija en su geometría previa al parche para que el fantasma posicionado absolutamente se quede exactamente donde el usuario la vio por última vez. tairitsu no tiene ganchos de transición, así que el espejo convierte el lote en una **`phase` controlada**:

- `enter`: el lote acaba de armarse: filas entrantes en `*-enter-from`, filas salientes en `*-leave-from`.
- `entering`: en curso: filas entrantes en `*-enter-to`, filas salientes en `*-leave-to`.
- `leaving`: cola: las filas activas están asentadas, solo las salientes siguen animando.
- `idle`: nada en vuelo; ninguna clase.

`list_transition_row_classes` es la tabla completa; `list_transition_name` da `hk-list-none` cuando `disabled` (y entonces el mapeo de fases no cambia, solo se mueve el prefijo), `list_transition_ghost_keys` es la regla de retención —una clave que vuelve a estar en `items` nunca se fantasmiza, los duplicados colapsan y las claves vacías nunca dan clave a una fila—, y `list_transition_uses_absolute_leave` es el conjunto de variantes cuya regla de salida necesita la fijación de geometría del host, y `list_transition_enter_ms` es el presupuesto que necesita una variante, y por eso todas las variantes se quedan dentro de la ventana de informe de 320 ms.

Dos deltas estructurales que se ven incluso en un fotograma fijo: el espejo **envuelve cada fila en un `div` corriente cuya lista de clases es exactamente lo que devuelve `list_transition_row_classes()`** — `hk-list-{variant}-enter-active` con `hk-list-{variant}-enter-from` / `hk-list-{variant}-enter-to`, o `hk-list-{variant}-leave-active` con `hk-list-{variant}-leave-from` / `hk-list-{variant}-leave-to`, y el prefijo `hk-list-none` cuando `disabled` — llevando la clave del parche y `data-list-key`, porque tairitsu no puede inyectar una clase en un elemento aportado por quien llama; un host cuya disposición sea sensible a la caja extra puede apuntar a sus filas con `[data-list-key]` o estilizar su propio contenido de fila. Una fila ya asentada (`Idle`) no lleva ninguna clase, y no hay una segunda clase envolvente estable: `.hk-list-item`, la caja que pintaba la hoja markdown retirada, no tiene hoy ni emisor ni regla en este árbol. Y el espejo tiene cinco variantes, no seis: la variante `surface` de Vue (la coreografía de ventana) no tiene contrapartida, así que `ListTransitionVariant` ofrece `pop` / `slide` / `fade` / `grow` / `reveal` y un host de Rust que quiera el movimiento de superficie tiene que construirlo, o usar el componente de Vue.

Las duraciones de fila son las propiedades personalizadas de la hoja en Rust, no props, así que el presupuesto del informe es la constante `LIST_TRANSITION_REPORT_MS` (320 ms) en lugar del ensanchamiento por instancia de Vue.

```hikari tsx
import { HkListTransition } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "340px" };
const rows = ref([
  { key: "one", label: "One" },
  { key: "two", label: "Two" },
  { key: "three", label: "Three" },
]);

export default () => (
  <div style={frame}>
    <button type="button" onClick={() => { rows.value = rows.value.slice(1); }}>Remove first</button>
    <HkListTransition variant="grow" move appear>
      {rows.value.map((row) => (
        <div key={row.key}>{row.label}</div>
      ))}
    </HkListTransition>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:340px",
        button { "data-action": "remove-first", "Remove first" }
        ListTransition {
            variant: ListTransitionVariant::Slide,
            phase: ListTransitionPhase::Entering,
            move_enabled: true,
            items: vec![
                ListTransitionItem { key: "two".to_string(), content: rsx! { div { "Two" } } },
                ListTransitionItem { key: "three".to_string(), content: rsx! { div { "Three" } } },
            ],
            leaving: vec![
                ListTransitionItem { key: "one".to_string(), content: rsx! { div { "One" } } },
            ],
        }
    }
}
```

Ese fence fija el fijo interesante: `phase: Entering` pone `hk-list-slide-enter-to` en las dos filas supervivientes y `hk-list-slide-leave-to` en la `one` retenida, que va detrás del lote: el fotograma en el que el fantasma está de camino a salir y los supervivientes ya han aterrizado. `appear` es solo de Vue: un host controlado expresa la entrada al montar empezando en `Enter`, y el espejo simplemente no tiene tal prop.

## Movimiento reducido, y la geometría que debe el host

La hoja desactiva el movimiento bajo `prefers-reduced-motion: reduce` y bajo el interruptor `html[data-css-animations="0"]` del host: una lista es exactamente el sitio donde un plegado o un filtro puede quitar diez filas de golpe, y el colapso no debe volverse una presentación de diapositivas para un lector que pidió que no lo fuera. Como la desactivación está escrita en la hoja (no como una duración en línea), una consulta de medios la alcanza en ambas formas.

Lo único que un host de Rust debe al espejo es la fijación: para las variantes cuya regla de salida levanta una fila del flujo (`pop` / `slide` / `fade` / `grow`), el fantasma se posiciona contra la caja de relleno del host, y un host que se ajusta al contenido reajusta su origen en el momento en que el fantasma sale del flujo. Vue fija la fila en su geometría previa al parche en `beforeLeave` y compensa en la misma pasada de parche; el espejo deja esa medición al host: `list_transition_uses_absolute_leave` nombra la clase de variantes que la necesitan, y el host dimensiona y posiciona él mismo las filas retenidas.

El informe de animación se refcuenta a través de un lote en ambas formas: un lote de N filas arma N reclamaciones sobre la pista compartida, y la pista se queda armada hasta que la última fila se asienta, así que la coreografía de JS que deba sobrevivir al trabajo CSS (una hoja reposicionándose tras desaparecer una fila) no se corta.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `tag` | `String` | `"div"` | — |
| `variant` | `String as PropType<ListAnimVariant>` | `"pop"` | — |
| `move` | `Boolean` | `false` | — |
| `appear` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `duration` | `String` | `undefined` | — |
| `enterDuration` | `String` | `undefined` | — |
| `leaveDuration` | `String` | `undefined` | — |

### Rust

**Propiedades** — `ListTransition`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `tag` | `String` | `"div".to_string()` | Host element tag (Vue `tag`, default `div`). |
| `variant` | `ListTransitionVariant` | `ListTransitionVariant::Pop` | Enter/leave choreography variant (Vue `variant`). |
| `move_enabled` | `bool` | `false` | FLIP the siblings into their new places (Vue `move`; renamed because `move` is a Rust keyword — same treatment as `Button`'s `type`). |
| `disabled` | `bool` | `false` | No choreography at all: rows render under `hk-list-none` (Vue `disabled`). |
| `phase` | `ListTransitionPhase` | `ListTransitionPhase::Idle` | The controlled batch phase (see the header delta). |
| `items` | `Vec<ListTransitionItem>` | `[]` | The active, keyed rows in render order (Vue: the keyed children). |
| `leaving` | `Vec<ListTransitionItem>` | `[]` | The outgoing rows the host still holds for the leave (Vue: the children TransitionGroup cannot unmount yet). |
| `class` | `String` | `""` | Extra class appended to the group host. |

<!-- api:end -->

## Accesibilidad

- Las filas moribundas son contenido muerto en Vue: una fila saliente se marca `inert` antes de fijarla fuera del flujo, así que no recibe clics y, más importante, no recibe foco de Tab. Solo `pointer-events: none` no haría eso; un Tab en mitad de la salida enfocaría un control condenado y soltaría el foco a `body` al desmontarse. El espejo no puede marcar una fila como inerte por el host (sus filas son cajas simples); un host que retenga fantasmas debería hacer lo mismo.
- Anuncie el lote, no las filas: `TransitionGroup` no añade región viva ni rol de lista, y el espejo tampoco. Si las filas aparecen o desaparecen sin acción del usuario (un filtro, una actualización), el recuento pertenece a la línea de estado propia del host.
- Las claves son identidad, no etiquetas: el `data-list-key` de una fila es lo que sigue el movimiento. Reutilizar una clave para contenido distinto hace que la fila movida parezca una edición; cambiar una clave de la misma fila la hace parecer un quitar más un insertar.
- Con movimiento reducido las filas simplemente aparecen y desaparecen —el colapso propio de la hoja, sin duración en línea que anular— así que ningún contenido queda aparcado a mitad de transición.
- El elemento host es un contenedor simple sin rol: la semántica de lista (`ul` / `li`, o una lista ARIA) la aporta el host, y este componente ni la añade ni la quita. Pase `tag="ul"` y filas `<li>` con clave cuando la lista sea una lista en sentido documental.

## Componentes relacionados

- [Crossfade](./crossfade.md) — una generación de contenido intercambiada en su sitio; el hermano de muchas filas de este componente.
- [TransitionContainer](./transition-container.md) — un intercambio de contenido cuya caja morfa, cuando la «lista» es en realidad un único panel.
- [DirectionalSwap](./directional-swap.md) — intercambio de paneles con sentido de dirección; solo de Vue, como los demás deltas de Vue de esta página.
- [PaneHolder](./pane-holder.md) — la alternativa de montaje permanente cuando las filas no deben reconstruirse.
