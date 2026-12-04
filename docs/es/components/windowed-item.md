---
title: WindowedItem Elemento con ventana
icon: frame
component:
  layer: layer2
  group: tables-lists
  order: 100
  vue: HkWindowedItem
  rust: WindowedItem
---

# WindowedItem Elemento con ventana

`HkWindowedItem` es un elemento de una lista virtualizada: un envoltorio que o bien renderiza su contenido (cuando el elemento está dentro de la ventana de desplazamiento) o bien guarda el **espacio** del elemento sin su contenido (cuando está fuera). Esa caja reservada es todo el truco: la longitud de desplazamiento nunca colapsa cuando el contenido sale de la ventana, así que la barra de desplazamiento no tiembla y la página no se recompone mientras el usuario arrastra, y el envoltorio es invisible en cualquiera de los dos casos, así que puede usarse con cualquier marcado de elemento dentro.

- El envoltorio renderiza **un** elemento. La lista, su raíz de desplazamiento y qué elementos existen son del host; este componente solo responde «¿debe este elemento pintar ahora mismo sus hijos?».
- En Vue la respuesta viene del contexto de ventana de desplazamiento y de la geometría propia del elemento. En Rust la respuesta es la prop `in_window` que pase, con la misma aritmética exportada como funciones puras. Esa asimetría es el tema de la tercera sección.
- Una lista que **crece** cuando el usuario llega al fondo es [InfiniteTail](./infinite-tail.md), no esto: la cola añade filas reales y nunca intercambia contenidos. Una lista con ventana tiene una longitud fija en la que puede confiarse la barra de desplazamiento.
- El contenedor que publica el contexto de ventana de desplazamiento en Vue es [ScrollContainer](./scroll-container.md) en su modo `windowed`.

## Importación

```tsx
import { HkWindowedItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // WindowedItem, windowed_item_in_buffer
use hikari_components::prelude::*; // WindowedItemProps, rsx!, VNode
```

La forma de Rust es una función simple, `WindowedItem(WindowedItemProps { … })`; dentro de `rsx!` la forma de elemento es `WindowedItem { … }` y toda prop puede omitirse salvo `children`, cuyo propio `Default` es el elemento vacío. El `as` de Vue se escribe `tag` en Rust (`as` es palabra reservada de Rust, el mismo cambio de nombre que aplican otros espejos), y `itemKey`, `estimatedHeight`, `overscanScreens` pasan a `item_key`, `estimated_height`, `overscan_screens`.

## Los dos brazos: contenido real y caja reservada

El elemento raíz lleva siempre dos atributos de datos: `data-state` (`"real"` o `"placeholder"`) y `data-windowed-key` (la identidad del elemento, ausente cuando el host no dio ninguna). El brazo real renderiza el slot predeterminado y **no** lleva estilo en línea. El brazo de marcador de posición renderiza la *ausencia* del slot: ningún hijo, `aria-hidden="true"`, y una declaración en línea que reserva la altura: `measuredHeight` cuando el host ha medido el elemento, `estimatedHeight` (96 por defecto) hasta entonces.

La hoja hace esa caja inerte y transparente: `pointer-events: none` y un fondo transparente, así que ni recibe una pulsación ni pinta sobre la superficie. Sigue siendo una caja real en la disposición, que es lo que mantiene estable la longitud de desplazamiento.

`as` (Rust `tag`) elige el elemento: `div` por defecto, `li` dentro de un `ul`, `article` para una lista de artículos. El envoltorio no añade cromo más allá de `display: block` y `break-inside: avoid`, así que el marcado propio del elemento posee toda la estructura visual.

```hikari tsx
import { HkWindowedItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "8px", width: "440px" };
const card: CSSProperties = { padding: "12px 16px", border: "1px solid rgba(127,127,127,0.3)", borderRadius: "8px" };
const note: CSSProperties = { margin: "0", color: "#8a929e", fontSize: "12px" };

export default () => (
  <div style={stack}>
    <HkWindowedItem itemKey="row-7">
      <div style={card}>row-7 — inside the window, so its content is drawn.</div>
    </HkWindowedItem>
    <p style={note}>
      A placeholder arm carries the same height and no content at all.
    </p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;width:440px",
        WindowedItem {
            item_key: Some("row-7".to_string()),
            span { class: "row-body", "row-7 — inside the window, so its content is drawn." }
        }
        p { style: "margin:0;color:#8a929e;font-size:12px", "A placeholder arm carries the same height and no content at all." }
    }
}
```

Fuera de un contexto de ventana de desplazamiento el envoltorio toma siempre el brazo real —Vue trata un contexto ausente como «nada contra lo que juzgar» y el `in_window: None` del espejo de Rust significa lo mismo—, así que un `HkWindowedItem` desnudo por sí solo es un envoltorio simple. Por eso el primer ejemplo se renderiza exactamente igual que un elemento sin envolver.

## Quién decide la ventana

En Vue el envoltorio decide por sí mismo, pero solo dentro de un contexto de ventana de desplazamiento, que la página publica metiendo la lista en un contenedor de desplazamiento `windowed`. Al montar lee ese contexto (la raíz de desplazamiento y el sobrepaneo predeterminado), juzga si el elemento está a una pantalla de sobrepaneo de la raíz usando el rectángulo dibujado contra `clientHeight` —escalando el búfer por la escala dibujada de la raíz, porque una raíz ampliada o escalada hace los rectángulos mayores que la altura dispuesta— y después mantiene la respuesta viva con un `IntersectionObserver` cuyo `root` es la raíz de desplazamiento y cuyo `rootMargin` es el sobrepaneo, como un porcentaje de la caja propia de la raíz por encima y por debajo, `Math.round(overscan * 100)%`.

El sobrepaneo se resuelve como `overscanScreens` en el elemento, después el valor del contexto, después una pantalla. La aritmética de escalado y la cadena de margen las exporta el espejo de Rust como `windowed_item_overscan_scale` / `windowed_item_in_buffer` y `windowed_item_root_margin`, así que un host que corra su propio observador reproduce exactamente el veredicto.

El espejo de Rust no puede correr ninguna de las dos mitades —el vdom no tiene ciclo de vida de DOM— así que la pertenencia es una **prop controlada**: `in_window: Some(true)` renderiza el brazo real, `Some(false)` la caja reservada, y `None` el brazo real incondicionalmente (el caso de «sin contexto» de Vue). `measured_height` es igualmente una prop con la última lectura positiva del host; el espejo no la fija, porque fijarla discreparía en silencio de la altura que reserva la caja.

```hikari tsx
import { HkWindowedItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "8px", width: "440px" };

export default () => (
  <div style={stack}>
    <HkWindowedItem itemKey="row-6" as="li" estimatedHeight={120}>
      <div>row-6 — the estimate reserves 120px until the item is measured.</div>
    </HkWindowedItem>
    <HkWindowedItem itemKey="row-8" as="li" estimatedHeight={120} overscanScreens={2}>
      <div>row-8 — a wider overscan keeps it mounted two screens away.</div>
    </HkWindowedItem>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;width:440px",
        WindowedItem {
            item_key: Some("row-6".to_string()),
            tag: "li".to_string(),
            estimated_height: 120.0,
            div { "row-6 — the estimate reserves 120px until the item is measured." }
        }
        WindowedItem {
            item_key: Some("row-8".to_string()),
            tag: "li".to_string(),
            estimated_height: 120.0,
            overscan_screens: Some(2.0),
            div { "row-8 — a wider overscan keeps it mounted two screens away." }
        }
    }
}
```

`overscanScreens` es la única prop del espejo que nunca llega al DOM: es el número que consume el observador propio de un host —y `windowed_item_in_buffer`—. En Vue llega en cambio al margen del observador. Los dos ejemplos de arriba resuelven al brazo real (el `in_window: None` predeterminado del espejo), porque ese es el brazo que un renderizado estático puede mostrar.

## El fotograma fijo

Una lista con ventana se define por el movimiento: las filas salen de la ventana según se desplaza el usuario y sus cajas se quedan detrás. Una instantánea no tiene desplazamiento, ni ventana relativa a la cola, ni observador, así que **todos los ejemplos de esta página renderizan su brazo real**; el brazo de marcador de posición es lo único que un renderizado estático no puede demostrar. Para leer la caja reservada en una instantánea, impulse `in_window: Some(false)` explícitamente en Rust (o monte el componente de Vue sin un contenedor de desplazamiento `windowed` y acepte el brazo real); los atributos son `data-state="placeholder"`, `aria-hidden="true"` y una sola declaración `height:`.

**[D]** Existen exactamente dos props solo del espejo para esto: `offset_top` estampa `top:{V}px` junto a la altura reservada, para un host que posicione filas con ventana de forma absoluta —Vue deja el posicionamiento por completo al flujo del host y este archivo no puede inventar uno—. Con `offset_top: None` el atributo style es el de Vue byte a byte. Y `class` es la grafía del espejo para la clase que Vue fusiona automáticamente en la raíz, añadida tras `hk-windowed-item`.

Los elementos de una lista con ventana son asunto del host: este componente renderiza un elemento, y el bucle, las claves y la longitud total son de la página. El proveedor de ventana de desplazamiento del lado de Vue, que publica el modo `windowed` de [ScrollContainer](./scroll-container.md), no tiene contrapartida en Rust: allí la raíz de desplazamiento es del host y el sobrepaneo llega como prop en cada elemento.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `itemKey` | `String` | `undefined` | — |
| `estimatedHeight` | `Number` | `96` | — |
| `overscanScreens` | <code>Number as PropType&lt;number &#124; null&gt;</code> | `null` | — |
| `as` | `String` | `"div"` | — |

### Rust

**Propiedades** — `WindowedItem`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `item_key` | `Option<String>` | `None` | The item's identity, stamped as `data-windowed-key` (Vue: `itemKey`; absent when the host has no key). |
| `estimated_height` | `f64` | `96.0` | Height reserved by the placeholder before the item is measured, in px (Vue: `estimatedHeight`, default 96). |
| `overscan_screens` | `Option<f64>` | `None` | The window buffer in screens (Vue: `overscanScreens`, default `null`). |
| `tag` | `String` | `"div".to_string()` | Host element tag (Vue `as`, default `div`). |
| `in_window` | `Option<bool>` | `None` | CONTROLLED window membership (Vue: `inWindow` + the presence of the scroll-window context). |
| `measured_height` | `Option<f64>` | `None` | The host's last measured height, in px (Vue: `measuredHeight`). |
| `offset_top` | `Option<f64>` | `None` | &#91;D&#93; Mirror-only: the item's `top` offset in px for an absolutely positioned windowed row (Vue leaves positioning to the host's flow). |
| `class` | `String` | `""` | Extra class appended to the root (Vue merges the fallthrough class). |
| `children` | `Element` | `(empty)` | The item's content (Vue: the default slot). |

<!-- api:end -->

## Accesibilidad

- El brazo real es contenido corriente sin rol propio, así que la semántica del elemento viene del elemento que nombre `as` y de lo que el host ponga dentro. Un `ul` de envoltorios `as="li"` es una lista real; una pila de `div`s no lo es.
- El brazo de marcador de posición es `aria-hidden="true"` e inerte al puntero: un lector de pantalla nunca encuentra una caja vacía, y un puntero nunca pulsa una. La altura reservada es solo disposición: a la tecnología de asistencia no se le dice nada de hasta dónde ha bajado un usuario en la lista, lo que es correcto, ya que ahí no hay contenido.
- Nada de aquí gestiona el foco. Desplazar un elemento fuera de la ventana elimina su contenido del DOM, así que un elemento que contenga el elemento enfocado no debe poder salir: mantenga el elemento enfocado dentro del sobrepaneo, o mueva el foco a un control estable antes de que la ventana pase de largo.
- El marcador de posición no tiene nombre accesible ni rol de región viva; una lista que quiera anunciar «mostrando filas 21 a 40» lo dice con su propio texto de estado, no mediante estos envoltorios.
- Como el marcador de posición reserva la altura medida en lugar de una estimada siempre que puede, la barra de desplazamiento que mueve un usuario de teclado o de lector de pantalla se mantiene estable: una estimación muy desviada convierte el desplazamiento en un salto, que es un problema de uso antes que visual.

## Componentes relacionados

- [InfiniteTail](./infinite-tail.md) — la lista que crece con filas reales, con marcadores de esqueleto y una nota de final.
- [ScrollContainer](./scroll-container.md) — el contenedor que publica el contexto de ventana de desplazamiento en Vue; su `mode="windowed"` y `overscanScreens` son lo que lee este envoltorio.
- [CardList](./card-list.md) — la superficie de lista no virtualizada, para listas lo bastante cortas para entregarse enteras.
- [Skeleton](./skeleton.md) — el átomo de marcador de posición, cuando la reserva debe parecer carga en lugar de espacio vacío.
- [Table](./table.md) — el hermano tabular, cuando los datos con ventana son columnas en lugar de una columna de elementos.
