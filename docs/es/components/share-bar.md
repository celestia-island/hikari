---
title: ShareBar Barra de proporción
icon: chart-gantt
component:
  layer: layer1
  group: data-display
  order: 150
  vue: HkShareBar
  rust: ShareBar
---

# ShareBar Barra de proporción

`HkShareBar` es una barra de proporción horizontal: una etiqueta de fila, una pista con un relleno cuyo ancho es `value / total`, y una leyenda que es el valor en crudo salvo que pase texto preformateado. Es la fila «X de Y» de una tabla de uso, un panel de cuota o cualquier lista de desglose: la forma que responde «cuánto del total es esta línea».

- El porcentaje es lo único que dibuja la barra: `percentOverride` lo fija directamente (0–100) cuando el número que tiene el host ya es una proporción; en caso contrario es `value / total`, y un `total` no positivo se lee como 0.
- Una cantidad acotada dibujada como barra con etiqueta y estado es [HkProgressBar](./progress-bar.md); la barra de proporción es siempre una línea de una comparación.
- Una cifra suelta sin total pertenece a [HkRollingNumber](./rolling-number.md) o a [HkPrice](./price.md); la barra existe para leerse contra sus vecinas.

## Importación

```tsx
import { HkShareBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ShareBar, ShareBarProps
use hikari_components::prelude::*; // rsx!, VNode
```

La forma de Vue no es controlada y no tiene estado: cada número se deriva de las props en cada renderizado, así que un `value` cambiado simplemente vuelve a renderizar el relleno. La forma de Rust deriva la misma geometría de las mismas props.

## Proporción de un total

`value` es el numerador, `total` el denominador, y el ancho del relleno es el porcentaje fijado conservando la fracción (`1 / 3` rellena `33.333…%`, no `33%`): la hoja transiciona el ancho, así que un valor redondeado desincronizaría visiblemente el relleno de la leyenda. La leyenda es el `value` en crudo a través de `toLocaleString()`, de ahí la agrupación en `8,231`.

```hikari tsx
import { HkShareBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "10px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkShareBar label="glm-5.2" value={8231} total={20000} />
    <HkShareBar label="glm-5.3" value={5210} total={20000} />
    <HkShareBar label="other" value={6559} total={20000} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:10px;max-width:420px",
        ShareBar { label: "glm-5.2".to_string(), value: 8231.0, total: 20000.0 }
        ShareBar { label: "glm-5.3".to_string(), value: 5210.0, total: 20000.0 }
        ShareBar { label: "other".to_string(), value: 6559.0, total: 20000.0 }
    }
}
```

## Leyendas y color

`caption` es texto preformateado y gana sobre el número en crudo, que es lo que quiere una tabla de uso que muestra `41%` en lugar de `8,231`. `color` pinta el relleno con cualquier color CSS en lugar del primario de la hoja; omítalo para conservar la tinta del tema. Ambos son solo presentación: el anuncio usa siempre la etiqueta y la proporción con un decimal.

El espejo de Rust renderiza el número de reserva de la leyenda en la forma agrupada de en-US, porque el crate no tiene tabla de idiomas que consultar; un host de Vue sin idioma imprime los mismos dígitos.

```hikari tsx
import { HkShareBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "10px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkShareBar label="used" value={8231} total={20000} caption="41%" />
    <HkShareBar label="cached" value={1200} total={20000} caption="1,200" color="#16a34a" />
    <HkShareBar label="free" value={0} total={20000} caption="0%" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:10px;max-width:420px",
        ShareBar {
            label: "used".to_string(),
            value: 8231.0,
            total: 20000.0,
            caption: Some("41%".to_string()),
        }
        ShareBar {
            label: "cached".to_string(),
            value: 1200.0,
            total: 20000.0,
            caption: Some("1,200".to_string()),
            color: Some("#16a34a".to_string()),
        }
        ShareBar { label: "free".to_string(), value: 0.0, total: 20000.0, caption: Some("0%".to_string()) }
    }
}
```

## Anular el porcentaje

`percentOverride` se salta la división por completo y se fija a 0–100: úselo cuando el host ya tenga una proporción (`41.2`) y el par `value` / `total` en crudo no sea el número que la barra debe dibujar. Un valor negativo o por encima de 100 se fija en lugar de dibujarse fuera de la pista.

El espejo de Rust amplía la barra con una vía de copia opcional (`on_copy`): pasar un manejador convierte la fila en una superficie de activación que se dispara con el propio texto accesible de la barra al hacer clic, con Enter o con Espacio. La barra de Vue no tiene ningún recurso de copia, así que la prop no tiene gemela en Vue.

```hikari tsx
import { HkShareBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "10px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkShareBar label="quota" value={1} total={4} percentOverride={80} caption="80%" />
    <HkShareBar label="clamped" value={1} total={4} percentOverride={250} caption="100%" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:10px;max-width:420px",
        ShareBar {
            label: "quota".to_string(),
            value: 1.0,
            total: 4.0,
            percent_override: Some(80.0),
            caption: Some("80%".to_string()),
        }
        ShareBar {
            label: "clamped".to_string(),
            value: 1.0,
            total: 4.0,
            percent_override: Some(250.0),
            caption: Some("100%".to_string()),
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `label` | `String` | — | ✓ |
| `value` | `Number` | — | ✓ |
| `total` | `Number` | — | ✓ |
| `caption` | `String` | `undefined` | — |
| `percentOverride` | `Number` | `undefined` | — |
| `color` | `String` | `undefined` | — |

### Rust

**Propiedades** — `ShareBar`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `label` | `String` | `""` | The row label (Vue: required `label`). |
| `value` | `f64` | `0.0` | The numerator (Vue: required `value`). |
| `total` | `f64` | `0.0` | The denominator (Vue: required `total`). |
| `caption` | `Option<String>` | `None` | Pre-formatted value text; defaults to the raw number. |
| `percent_override` | `Option<f64>` | `None` | 0–100 override for the bar width; defaults to `value / total`. |
| `color` | `Option<String>` | `None` | Bar fill colour (any CSS colour); defaults to the sheet's primary. |
| `on_copy` | `Option<EventHandler<String>>` | `None` | Clipboard path (see the file header): fires with the bar's accessible text. |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`. |

<!-- api:end -->

## Accesibilidad

- La raíz es un `role="img"` con `aria-label="<label>: <share>%"`, un decimal (`glm-5.2: 41.2%`), así que la barra se anuncia como una sola cifra en lugar de como tres spans sueltos.
- La etiqueta de la fila es texto plano con un `title`, así que una etiqueta recortada sigue legible al pasar por encima; la leyenda es texto atenuado con cifras tabulares.
- Nada del nodo canónico es enfocable y no se emite ningún evento, así que la barra no añade parada al orden de tabulación.
- La extensión `on_copy` de Rust cambia el rol a `button` y añade `tabindex="0"`: la fila responde entonces a Enter y Espacio, y la carga que dispara es la misma cadena que su `aria-label`, así que el contrato de copia no puede divergir del anuncio. Úselo solo donde una fila deba ser activable.
- El color es decorativo: la proporción está en el texto, nunca se comunica solo con el relleno.

## Componentes relacionados

- [HkRollingNumber](./rolling-number.md) — una lectura en vivo cuyos dígitos ruedan cuando cambia el valor.
- [HkPrice](./price.md) — un importe, formateado con la precisión de su moneda.
- [HkProgressBar](./progress-bar.md) — una cantidad acotada con etiqueta y su propia semántica de estado.
- [Comment](./comment.md) — el bloque de comentario para el texto junto a una fila de desglose.
