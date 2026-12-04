---
title: LoadMore Cargar más
icon: chevrons-down
component:
  layer: layer2
  group: tables-lists
  order: 60
  vue: HkLoadMore
  rust: LoadMore
---

# LoadMore Cargar más

`HkLoadMore` es el indicador inferior unificado de una lista cargada dinámicamente: una tira con una regla y un único control en el centro, y tres estados que comparten una altura. `idle` es un botón fantasma «Load more»; `loading` es el mismo botón con su propio indicador; `end` lo sustituye por una frase atenuada (una cadena fija, sin recuento dentro) y conserva el contador a su lado. Existe para que los paneles de crucero, las tablas y los feeds dejen de inventarse cada uno su propia línea de «hay más», y para que el recurso no salte cuando el estado cambia bajo el dedo del usuario.

- Es el **indicador**, no el cargador. Renderiza un control y emite `loadMore`; el estado de la página, la petición y la lista de elementos son suyos.
- El componente que convierte el indicador en una cola de lista infinita completa —filas de esqueleto mientras una página está en curso, un centinela invisible cuando el desplazamiento decide en lugar de un botón— es [InfiniteTail](./infinite-tail.md). Esa cola compone este componente en su modo manual y en su estado `end`, así que las dos páginas describen la misma tira desde dos lados.
- Para una espera que no sea «más de la misma lista» —una primera carga sin filas aún— use [SkeletonList](./skeleton-list.md) en su lugar; la cola ya elige entre las dos por usted.
- El contador junto al botón lee `shown / total`. Cuando no tenga un total autoritativo, omítalo: el contador monoespaciado con un denominador adivinado es peor que ningún contador.

## Importación

```tsx
import { HkLoadMore } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // LoadMore, LoadMoreState, load_more_label
use hikari_components::prelude::*; // LoadMoreProps, rsx!, VNode, EventHandler
```

La forma en Rust es una función simple, `LoadMore(LoadMoreProps { … })`; dentro de `rsx!` la forma de elemento es `LoadMore { … }` y toda prop puede omitirse. El emit `loadMore` de Vue es `on_load_more` allí, y la cadena `state` es el enum `LoadMoreState`: `Idle` (el predeterminado), `Loading`, `End`.

## Los tres estados

El estado es una prop, no interno: el componente nunca decide salir de `idle`. `idle` renderiza un botón fantasma de tamaño `sm` con un glifo de cheurón hacia abajo y emite `loadMore` al pulsarse. `loading` renderiza el **mismo** botón con su indicador incorporado: no se cambia por un segundo indicador, el recurso se transforma en su sitio y la tira mantiene una altura estable. `end` no renderiza ningún botón, solo la nota de final, y la nota es una región `role="status"` para que el cambio se anuncie sin robar el foco.

`shown` y `total` son los recuentos de elementos entregados y totales. Ambos deben estar presentes para que el contador se renderice: uno solo se ignora en lugar de imprimirse como `3 / undefined`. En el estado `end` el contador se queda: la frase de final del espejo es una cadena fija, así que `19 / 19` se renderiza a su lado. Vue pliega en cambio el total dentro de la frase (`[D]`: véase la última sección).

```hikari tsx
import { HkLoadMore } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "20px", width: "440px" };
const note: CSSProperties = { margin: "0", color: "#8a929e", fontSize: "12px" };

export default () => (
  <div style={stack}>
    <HkLoadMore state="idle" shown={3} total={19} onLoadMore={() => {}} />
    <HkLoadMore state="loading" shown={3} total={19} onLoadMore={() => {}} />
    <HkLoadMore state="end" shown={19} total={19} />
    <p style={note}>Idle, in flight, and exhausted — the strip keeps one height through all three.</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:20px;width:440px",
        LoadMore { state: LoadMoreState::Idle, shown: Some(3), total: Some(19) }
        LoadMore { state: LoadMoreState::Loading, shown: Some(3), total: Some(19) }
        LoadMore { state: LoadMoreState::End, shown: Some(19), total: Some(19) }
        p { style: "margin:0;color:#8a929e;font-size:12px", "Idle, in flight, and exhausted — the strip keeps one height through all three." }
    }
}
```

El `Button` de Rust dentro del espejo fuerza `disabled` mientras `loading` está definido (el `disabled || loading` de Vue), así que el estado de carga no puede pulsarse dos veces: la petición ya está en curso y una segunda pulsación pediría la misma ventana.

## La nota de final y el contador

El texto de la nota de final depende de lo que sepa quien llama. Con un recuento mayor que cero es la frase localizada «All {n} items listed»; sin ningún recuento se degrada a la simple «All items listed». Vue recurre a `shown` cuando falta `total`, así que una lista que solo cuenta lo que ha entregado obtiene igualmente un número, y pasa `0` como «sin recuento», porque «All 0 items listed» se lee como un error en lugar de un final.

El contador deliberadamente no es el gemelo de la nota de final: solo se renderiza en `idle` y `loading`, donde es progreso («3 / 19»), y es texto corriente en lugar de una segunda región de estado, así que se lee en lugar del nombre del botón, no en sustitución de él.

```hikari tsx
import { HkLoadMore } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "20px", width: "440px" };

export default () => (
  <div style={stack}>
    <HkLoadMore state="idle" onLoadMore={() => {}} />
    <HkLoadMore state="end" shown={0} total={0} />
    <HkLoadMore state="end" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:20px;width:440px",
        LoadMore { state: LoadMoreState::Idle }
        LoadMore { state: LoadMoreState::End, shown: Some(0), total: Some(0) }
        LoadMore { state: LoadMoreState::End }
    }
}
```

**[D]** El espejo de Rust no tiene la cadena de reserva de `useI18n`: `load_more_label` lee las mismas claves `components.hk.loadMore.*` con las mismas reservas inglesas que incluye Vue, pero no tiene sustitución de `{n}` para la nota de final: la etiqueta `end` del espejo es fija, así que un estado `end` de Rust anuncia por separado la frase de haber llegado al final y su texto de contador (`19 / 19`) en lugar de plegar el total en la frase. Un host de Rust que quiera la frase de Vue la construye con `load_more_count_text` y la renderiza en su propio nodo.

## Cablearlo a una página

En modo manual el botón *es* el disparador: la página no tiene centinela de desplazamiento, y el usuario pide explícitamente la siguiente ventana. Esa es la forma correcta cuando la lista es corta, cuando la petición es cara, o cuando la página circundante ya tiene un dueño del desplazamiento que no debe ser secuestrado.

Los dos mecanismos son alternativas, no capas: monte un `HkLoadMore` **o** una cola automática bajo una lista, no ambas, o una página que se desplace hasta el fondo disparará tanto el centinela como un botón para la misma página siguiente. Un par de marcas basta aquí: el ejemplo de abajo lee `end` cuando todo ha llegado, `loading` mientras el temporizador hace de petición, e `idle` en caso contrario: la misma derivación que documenta [InfiniteTail](./infinite-tail.md), con `exhausted` ganando a `busy` y una única marca de ocupado cubriendo tanto la primera página como todas las siguientes.

```hikari tsx
import { HkCardList, HkListRow, HkLoadMore } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "460px" };
const servers = [
  "api-prod-01",
  "api-prod-02",
  "api-prod-03",
  "api-prod-04",
  "api-prod-05",
];
const delivered = ref(2);
const busy = ref(false);
const exhausted = () => delivered.value >= servers.length;

function more() {
  if (busy.value || exhausted()) return;
  busy.value = true;
  window.setTimeout(() => {
    delivered.value = Math.min(delivered.value + 2, servers.length);
    busy.value = false;
  }, 500);
}

export default () => (
  <div style={frame}>
    <HkCardList>
      {servers.slice(0, delivered.value).map((name) => (
        <HkListRow key={name} title={name} subtitle="Delivered rows stay on screen while the next window loads." />
      ))}
    </HkCardList>
    <HkLoadMore
      state={exhausted() ? "end" : busy.value ? "loading" : "idle"}
      shown={delivered.value}
      total={servers.length}
      onLoadMore={more}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:460px",
        CardList {
            has_rows: true,
            ListRow {
                title: Some("api-prod-01".to_string()),
                subtitle: Some("Delivered rows stay on screen while the next window loads.".to_string()),
            }
            ListRow {
                title: Some("api-prod-02".to_string()),
                subtitle: Some("Delivered rows stay on screen while the next window loads.".to_string()),
            }
        }
        LoadMore {
            state: LoadMoreState::Idle,
            shown: Some(2),
            total: Some(5),
        }
    }
}
```

El ejemplo de Rust lleva las mismas dos filas entregadas y la tira leyendo `2 / 5`; la pulsación del botón es del host, así que la instantánea muestra el estado con el que empieza el ejemplo de Vue.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `state` | <code>String as PropType&lt;"idle" &#124; "loading" &#124; "end"&gt;</code> | `"idle"` | — |
| `shown` | `Number` | `undefined` | — |
| `total` | `Number` | `undefined` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `loadMore` | — |

### Rust

**Propiedades** — `LoadMore`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `state` | `LoadMoreState` | `LoadMoreState::Idle` | The indicator state (Vue default `idle`). |
| `shown` | `Option<u32>` | `None` | Delivered item count — with `total`, renders the progress counter. |
| `total` | `Option<u32>` | `None` | Full item count behind the windowed list. |
| `on_load_more` | `Option<EventHandler<()>>` | `None` | Vue's `loadMore` emit. |

<!-- api:end -->

## Accesibilidad

- El control de inactivo y de carga es un único `<button>` real con un `aria-label` que sigue a su estado —«Load more» o «Loading…»—, así que un indicador que ha sustituido a la etiqueta sigue describiéndose. Mientras carga el botón es además `disabled` y `aria-busy`, así que no puede pulsarse dos veces y el estado de ocupado se anuncia.
- La nota de final es un elemento `role="status"`: se anuncia cuando aparece, sin mover el foco, que es justo lo correcto para «la lista ha terminado». Por lo demás es texto atenuado corriente: sin botón, sin parada de tabulación.
- Las dos reglas que flanquean la tira son `aria-hidden`, así que el contenido accesible de la tira es el control y el contador y nada más.
- El contador es texto corriente («3 / 19»); los lectores de pantalla lo leen tras el botón. No ponga ahí el único número: un usuario que no puede ver la tira necesita que la nota de final lleve el total, y lo lleva.
- El componente no añade ninguna región viva propia en el estado inactivo, así que una página que añada filas tras `loadMore` debería anunciar la llegada en la región de la lista (`aria-busy` en el contenedor que la posee), no aquí.

## Componentes relacionados

- [InfiniteTail](./infinite-tail.md) — la cola de lista infinita que renderiza este componente en modo manual y en su estado `end`.
- [SkeletonList](./skeleton-list.md) — las filas de marcador de posición que una cola dibuja mientras una página está en curso.
- [CardList](./card-list.md) — la superficie de lista bajo la que suelen estar estas tiras.
- [Table](./table.md) — el otro host habitual: una tabla con datos con ventana pone esta tira bajo su última fila.
- [Spinner](./spinner.md) — el indicador de ocupado desnudo, para esperas que no son «más filas».
