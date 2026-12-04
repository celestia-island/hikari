---
title: InfiniteTail Cola infinita
icon: infinity
component:
  layer: layer2
  group: tables-lists
  order: 70
  vue: HkInfiniteTail
  rust: InfiniteTail
---

# InfiniteTail Cola infinita

`HkInfiniteTail` es la mitad DOM del andamiaje de lista infinita: lo que se monta directamente tras el cuerpo de la lista (dentro de cualquier ventana de desplazamiento que su página ya posea: nunca crea una) para que la lista tenga un fondo que diga «la siguiente ventana está en camino», «hay más, desplace para verlo», o «eso era todo». Renderiza uno de cuatro recursos elegidos por estado y modo: filas de esqueleto de marcador de posición, un centinela invisible que una página puede observar, el botón explícito de cargar más, o la nota de final que lleva el recuento.

- Este componente es solo la cola. La máquina de estados de la página —qué página está en curso, si el recorrido está agotado, cómo se reintenta un fallo— es suya. El contrato del componente es que derive `state` a partir de sus marcas con la regla exacta documentada abajo.
- La tira a la que delega en modo manual y en el estado de final es [LoadMore](./load-more.md): el botón, el morfismo del indicador, el contador `shown / total` y la frase de final pertenecen todos a ese componente. Esta página describe la máquina de estados a su alrededor; esa página describe el cromo de dentro.
- Las filas de marcador de posición son [SkeletonList](./skeleton-list.md), construidas a partir del átomo [Skeleton](./skeleton.md). Ajuste `skeletonItemHeight` a la altura real de sus filas, o la lista saltará cuando lleguen las filas reales.
- Cuando los datos tienen ventana en lugar de añadirse —una lista virtualizada que mantiene una longitud de desplazamiento fija e intercambia filas— el envoltorio de elementos es [WindowedItem](./windowed-item.md), y no hay cola en absoluto: la posición de desplazamiento, y no una petición, decide lo que se dibuja.
- **La instantánea es un fotograma fijo.** Ambas formas renderizan una de las cuatro ramas y nada más; el observador del centinela, la re-comprobación de auto-relleno y las emisiones de `loadMore` son comportamiento en tiempo de ejecución que un renderizado estático no ejecuta. Véase la sección sobre ello abajo.

## Importación

```tsx
import { HkInfiniteTail } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // InfiniteTail, InfiniteTailState, infinite_tail_state
use hikari_components::prelude::*; // InfiniteTailProps, rsx!, VNode, EventHandler
```

La forma en Rust es una función simple, `InfiniteTail(InfiniteTailProps { … })`; dentro de `rsx!` la forma de elemento es `InfiniteTail { … }` y toda prop puede omitirse. La cadena `state` de Vue es el enum `InfiniteTailState` allí: `Idle` (el predeterminado), `Loading`, `End`; y el emit `loadMore` de Vue es `on_load_more`. Construya el estado con `infinite_tail_state(exhausted, loading, loading_more)` en lugar de a mano: esa función es la derivación documentada, portada literalmente.

## Derivar el estado

Enlace exactamente esto, en este orden:

```
state = exhausted ? "end" : (loading || loadingMore) ? "loading" : "idle"
```

`exhausted` gana a cualquier marca en curso. `loading` es la primera página y `loadingMore` todas las siguientes; ambas deben aterrizar en `loading`, porque una primera página que informa `idle` renderiza un centinela sobre una lista vacía y una primera página corta nunca se auto-rellena. El espejo exporta la misma regla como `infinite_tail_state`, así que un host que componga su propia máquina de páginas no puede desviarse de las ramas de la cola.

El espejo también exporta la matriz de estado a recurso como `infinite_tail_affordance(state, auto)` —las mismas cuatro ramas que toma la función de renderizado de Vue— más `infinite_tail_should_load(state, in_view)`, que es la guarda `maybeLoad` de Vue.

```hikari tsx
import { HkInfiniteTail } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "24px", width: "440px" };

export default () => (
  <div style={stack}>
    <HkInfiniteTail state="loading" auto skeletonCount={3} skeletonItemHeight="48px" />
    <HkInfiniteTail state="loading" auto={false} shown={3} total={19} />
    <HkInfiniteTail state="idle" auto={false} shown={3} total={19} onLoadMore={() => {}} />
    <HkInfiniteTail state="end" shown={19} total={19} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:440px",
        InfiniteTail { state: InfiniteTailState::Loading, auto: true, skeleton_count: 3, skeleton_item_height: "48px".to_string() }
        InfiniteTail { state: InfiniteTailState::Loading, auto: false, shown: Some(3), total: Some(19) }
        InfiniteTail { state: InfiniteTailState::Idle, auto: false, shown: Some(3), total: Some(19) }
        InfiniteTail { state: InfiniteTailState::End, shown: Some(19), total: Some(19) }
    }
}
```

Las cuatro tarjetas son toda la matriz. La primera es automática más carga: filas de marcador de posición, sin control, sin texto. La segunda es manual más carga: el botón de cargar más ya con su indicador, para que el recurso no desaparezca a mitad de petición. La tercera es manual más inactivo: el botón. La cuarta es la nota de final, idéntica en ambos modos.

## Modo automático: el centinela, su mirada anticipada y su re-comprobación

Con `auto` (el predeterminado) e `idle`, la cola renderiza un centinela invisible `aria-hidden` —una astilla de disposición de 1px con un rectángulo estable— y un `IntersectionObserver` lo vigila dentro de la ventana del navegador, no dentro de ningún elemento de desplazamiento concreto. Eso es lo que le permite funcionar bajo un desplazador anidado sin saber qué ancestro se desplaza.

`lookahead` fija la pista antes de que el centinela llegue a la ventana, en píxeles: el `rootMargin` del observador pasa a ser `lookahead px 0px lookahead px 0px`, así que la zona se extiende por encima **y** por debajo de la ventana: un lanzamiento rápido hacia arriba que vuelve a la zona también cuenta. El valor predeterminado es 480, aproximadamente media pantalla. Cambiarlo en vivo vuelve a observar con el margen nuevo.

La intersección por sí sola pierde el caso de que una página aterrice mientras la cola sigue en pantalla: el observador no vuelve a dispararse sin un cambio de geometría. Así que toda transición **hacia** `idle` vuelve a comprobar el rectángulo del centinela en el siguiente fotograma de animación y sigue preguntando hasta que la cola sale realmente de la ventana. Ese es el contrato de auto-relleno para primeras pantallas cortas, y es la razón de que una cola nueva sobre una lista vacía se rellene sola sin que el usuario se desplace.

```hikari tsx
import { HkInfiniteTail } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const viewport: CSSProperties = {
  width: "440px",
  height: "240px",
  overflow: "auto",
  border: "1px solid rgba(127,127,127,0.3)",
  borderRadius: "8px",
};
const filler: CSSProperties = { height: "220px", margin: "0 16px" };

export default () => (
  <div style={viewport}>
    <p style={filler}>Rows the page already delivered. Scroll inside this box; the sentinel sits under the text.</p>
    <HkInfiniteTail
      state="idle"
      lookahead={480}
      label="end of delivered rows"
      onLoadMore={() => {}}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:440px",
        InfiniteTail {
            state: InfiniteTailState::Idle,
            auto: true,
            lookahead: 480.0,
            label: Some("end of delivered rows".to_string()),
        }
    }
}
```

`label` es un gancho de diagnóstico, no un nombre accesible: se estampa como `data-label` en el centinela para pruebas e inspección del DOM, y el centinela sigue siendo `aria-hidden` porque es geometría invisible. El espejo añade un segundo atributo de ese tipo, `data-lookahead`, para que un host o una prueba de DOM puedan leer el umbral con el que se supone que debe observar: **[D]** ese atributo no tiene contrapartida en Vue.

## Modo manual, la nota de final y el `loadMore` emitido

`auto={false}` descarta el centinela por completo y renderiza en su lugar el botón explícito: el recurso *es* el control, y nada se dispara al desplazar. La nota de final se renderiza en ambos modos.

`loadMore` se dispara desde dos sitios en Vue: el observador y la re-comprobación llaman a la misma guarda, y el botón manual también la llama. La guarda es estricta: la cola debe estar `idle` y, en la vía de geometría, en vista; eso da una no-característica documentada: **no hay auto-reintento tras una página fallida.** Una página fallida termina el recorrido de la máquina; la cola sigue emitiendo `loadMore` en cuanto el centinela vuelve a entrar en vista, y cada emisión es un no-op hasta que el host llame a su propio verbo de recarga, con las filas entregadas que quedan en pantalla bajo el aviso obsoleto que pinte la página. El auto-reintento desde la cola volvería a dispararse sobre una geometría fija sin retroceso, una petición por ida y vuelta, lo que bloquea un presupuesto de tasa compartido; por eso se rechaza por diseño en lugar de dejarse como accidente.

En el espejo de Rust el observador y la re-comprobación no existen (véase abajo), así que `on_load_more` solo se dispara con el clic del botón manual, exactamente como el emit propio de [LoadMore](./load-more.md).

```hikari tsx
import { HkCardList, HkListRow, HkInfiniteTail } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "460px" };
const rows = ref(["api-prod-01", "api-prod-02"]);
const busy = ref(false);
const exhausted = ref(false);

function more() {
  if (busy.value || exhausted.value) return;
  busy.value = true;
  window.setTimeout(() => {
    rows.value = [...rows.value, `api-prod-${String(rows.value.length + 1).padStart(2, "0")}`];
    exhausted.value = rows.value.length >= 5;
    busy.value = false;
  }, 500);
}

export default () => (
  <div style={frame}>
    <HkCardList>
      {rows.value.map((name) => (
        <HkListRow key={name} title={name} subtitle="Delivered rows stay on screen while the next window loads." />
      ))}
    </HkCardList>
    <HkInfiniteTail
      state={exhausted.value ? "end" : busy.value ? "loading" : "idle"}
      auto={false}
      shown={rows.value.length}
      total={5}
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
        InfiniteTail {
            state: InfiniteTailState::Idle,
            auto: false,
            shown: Some(2),
            total: Some(5),
        }
    }
}
```

## El fotograma fijo, y lo que el espejo deja al host

Un ejemplo renderizado es un fotograma de una máquina de estados, y todo el trabajo de este componente es cambiar de fotograma. En las instantáneas de arriba la cola automática muestra o tres filas de marcador de posición o una astilla de 1px; nada observa nada, nada re-comprueba, y ningún `loadMore` sale de la página: el comportamiento del navegador solo llega cuando el componente se monta en un documento vivo.

El espejo de Rust tampoco puede montar en ese documento, y por una razón más fuerte: el vdom no tiene ganchos de ciclo de vida del DOM. Así que no hay `IntersectionObserver`, ni re-comprobación por fotograma de animación, ni medición. En su lugar, el espejo exporta los predicados puros que un host necesita para correr su propio observador y llegar al mismo veredicto:

- `infinite_tail_root_margin(lookahead)`: la cadena de `rootMargin`, con la misma pista por encima y por debajo;
- `infinite_tail_sentinel_in_view(…)`: la aritmética de rectángulos tras la re-comprobación, incluida la regla de área cero;
- `infinite_tail_should_load(state, in_view)`: la guarda, es decir, la regla de «sin auto-reintento» como código;
- `infinite_tail_lookahead_px(lookahead)`: la normalización: una pista negativa o no finita se lee como cero.

Las cadenas no se duplican: la nota de final y las etiquetas del botón del espejo vienen del espejo de `LoadMore` sin cambios.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `state` | <code>String as PropType&lt;"idle" &#124; "loading" &#124; "end"&gt;</code> | `"idle" as const` | — |
| `auto` | `Boolean` | `true` | — |
| `shown` | `Number` | `undefined` | — |
| `total` | `Number` | `undefined` | — |
| `skeletonCount` | `Number` | `3` | — |
| `skeletonItemHeight` | `String` | `"40px"` | — |
| `lookahead` | `Number` | `480` | — |
| `label` | `String` | `undefined` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `loadMore` | — |

### Rust

**Propiedades** — `InfiniteTail`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `state` | `InfiniteTailState` | `InfiniteTailState::Idle` | The tail state (Vue `state`). |
| `auto` | `bool` | `true` | Auto-load on approach (default). |
| `shown` | `Option<u32>` | `None` | Delivered item count (with `total`, the progress counter). |
| `total` | `Option<u32>` | `None` | Match count behind the windowed list. |
| `skeleton_count` | `u32` | `3` | Skeleton placeholder rows while a later page is in flight. |
| `skeleton_item_height` | `String` | `"40px".to_string()` | Row height of the skeleton placeholders (match the host's row height so the tail does not jump when real rows land). |
| `lookahead` | `f64` | `480.0` | Viewport lookahead in px before the tail enters view (default 480). |
| `label` | `Option<String>` | `None` | Diagnostic hook rendered as `data-label` on the (aria-hidden) sentinel — for tests and DOM inspection, NOT an a11y name. |
| `on_load_more` | `Option<EventHandler<()>>` | `None` | The `loadMore` emit: fired by the manual affordance's click. |

<!-- api:end -->

## Accesibilidad

- La cola de esqueleto es una región `role="status"` con `aria-live="polite"` que envuelve una lista que es `aria-hidden`, así que a un lector de pantalla se le dice que la lista aún se está llenando sin recorrer una columna de filas de marcador de posición vacías. Dé a la región su propio texto de ocupado en la página (`aria-busy` en el contenedor de la lista) si el mensaje debe ser más específico que «algo está cargando».
- El centinela es `aria-hidden` e inerte al puntero: no lleva nombre, ni rol, ni parada. Su `data-label` es para pruebas e inspección del DOM y nunca se anuncia: no lo use para comunicar nada a un usuario.
- La nota de final y el botón manual son los elementos accesibles de [LoadMore](./load-more.md): una frase `role="status"` para la primera, un botón con nombre y `aria-busy` para el segundo. La cola cambia cuál de los dos existe, y ambos se anuncian cuando aparecen.
- Pasar de las filas de esqueleto a la nota de final cambia el contenido de la región viva en lugar de añadirse a él, así que el anuncio es «agotado», no una segunda copia de la lista.
- Nada de la cola es una parada de tabulación en modo automático, así que la vía de teclado a más filas es el desplazamiento propio de la página; en modo manual el botón es la única parada, que es el intercambio deliberado entre los dos modos.

## Componentes relacionados

- [LoadMore](./load-more.md) — la tira a la que esta cola delega en modo manual y en el estado de final, con su botón y su nota de final.
- [SkeletonList](./skeleton-list.md) — las filas de marcador de posición que la cola automática dibuja mientras una página está en curso.
- [CardList](./card-list.md) — la superficie de lista tras la que se monta la cola, y la dueña del estado vacío.
- [WindowedItem](./windowed-item.md) — la otra estrategia de lista larga: reservar la altura de cada elemento e intercambiar filas.
- [Table](./table.md) — el host tabular, cuando los datos con ventana son columnas en lugar de filas.
