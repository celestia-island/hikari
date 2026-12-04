---
title: RollingNumber Número rodante
icon: binary
component:
  layer: layer1
  group: data-display
  order: 130
  vue: HkRollingNumber
  rust: RollingNumber
---

# RollingNumber Número rodante

`HkRollingNumber` renderiza un valor como una celda por carácter, y cuando un dígito cambia el antiguo se desliza hacia arriba y fuera mientras el nuevo se desliza hacia dentro: un keyframe de CSS puro, sin contadores, sin dependencias. Es la lectura para cifras que se mueven mientras el usuario las mira: un recuento de tokens en vivo, un temporizador, un saldo de crédito. Todo lo que no sea un dígito ASCII cambiado se queda como carácter simple en su sitio, así que `1,234.56` conserva sus separadores y solo ruedan los dígitos que de verdad se movieron.

- El valor se corta en caracteres, no en dígitos: un cambio de longitud reconstruye la lista de celdas y nada se anima, y un `,`, `.` o `-` cambiado se sustituye en su sitio. Solo rueda lo que casa con `/^[0-9]$/`.
- Una cifra que nunca cambia es texto plano; una cifra que deba alinearse dígito a dígito en una columna es el `tabular-nums` de [HkPrice](./price.md).
- La animación es decoración: bajo `prefers-reduced-motion` la rodada se desactiva y el nuevo dígito aparece en reposo, que es el mismo estado final.

## Importación

```tsx
import { HkRollingNumber } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // RollingNumber
use hikari_components::prelude::*; // rsx!, VNode
```

La forma de Vue es controlada: pase `value` (`number | string`, obligatorio) y vuelva a renderizar cuando cambie la cifra. La forma de Rust es la misma máquina de estados carácter a carácter en una foto fija: renderiza el valor que se le da, así que el ejemplo de abajo muestra una lectura estática.

## Caracteres y celdas

Cada carácter es su propia celda, así que el componente nunca adivina dónde están los dígitos. Una cifra monetaria conserva su coma de agrupación y su punto decimal como celdas corrientes; un reloj conserva sus dos puntos; un porcentaje conserva su signo. Los dígitos son las únicas celdas que pueden rodar.

```hikari tsx
import { HkRollingNumber } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", fontSize: "28px", fontWeight: "600" };

export default () => (
  <div style={column}>
    <HkRollingNumber value="1,234.56" />
    <HkRollingNumber value="99.9%" />
    <HkRollingNumber value="04:59" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;font-size:28px;font-weight:600",
        RollingNumber { value: "1,234.56".to_string() }
        RollingNumber { value: "99.9%".to_string() }
        RollingNumber { value: "04:59".to_string() }
    }
}
```

## Qué rueda

Dos reglas deciden la animación, y ambas vienen del corte por caracteres. Si el número de caracteres cambió —`9` a `10`, `99` a `100`— la lista de celdas se reconstruye y nada se anima, porque no hay posición de la que pueda decirse que contenga «el mismo» dígito. Si el recuento se mantuvo, toda posición cuyo carácter cambió se convierte en una ranura rodante que lleva el dígito antiguo y el nuevo, y las posiciones intactas se quedan en reposo.

Después la rodada se confirma: el keyframe se declara `forwards`, así que el DOM en reposo ya muestra el nuevo dígito donde lo pondría la celda confirmada, y el siguiente renderizado emite la celda de carácter simple. Un respaldo de 350 ms confirma una rodada cuyo `animationend` nunca se dispara: el conmutador global de animaciones aparca el keyframe al 0%, así que sin él el dígito antiguo seguiría visible para siempre.

La animación no puede alcanzar a una instantánea fija, así que el ejemplo de Rust de abajo renderiza lecturas confirmadas; en un navegador las mismas dos cifras rodarían donde difieran.

```hikari tsx
import { HkRollingNumber } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "32px", alignItems: "baseline", fontSize: "24px" };

export default () => (
  <div style={row}>
    <HkRollingNumber value="128" />
    <HkRollingNumber value="129" />
    <HkRollingNumber value="1,000" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:32px;align-items:baseline;font-size:24px",
        RollingNumber { value: "128".to_string() }
        RollingNumber { value: "129".to_string() }
        RollingNumber { value: "1,000".to_string() }
    }
}
```

## Claves de instancia

El espejo de Rust sigue el carácter anterior de cada celda fuera del renderizado, indexado por `instance_key`; sin clave, toda instancia sin clave comparte una ranura, así que dos números rodantes que rendericen valores distintos pueden mostrar brevemente el dígito anterior del otro mientras se reproduce una rodada. Pase una clave distinta por cifra cuando eso pueda ocurrir. La clave es solo del espejo: el estado de Vue es por instancia de componente y no necesita prop.

```hikari tsx
import { HkRollingNumber } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", fontSize: "20px" };

export default () => (
  <div style={column}>
    <HkRollingNumber value="8,231" />
    <HkRollingNumber value="16,462" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;font-size:20px",
        RollingNumber {
            value: "8,231".to_string(),
            instance_key: Some("tokens-in".to_string()),
        }
        RollingNumber {
            value: "16,462".to_string(),
            instance_key: Some("tokens-out".to_string()),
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
| `value` | <code>[Number, String] as PropType&lt;number &#124; string&gt;</code> | — | ✓ |

### Rust

**Propiedades** — `RollingNumber`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `value` | `String` | `""` | The rendered text (Vue: `value`, <code>number &#124; string</code>, required there; `""` here because Rust props need a `Default`). |
| `instance_key` | `Option<String>` | `None` | Registry slot for the previous-character tracking (mirror-only; see the header's state note). |
| `class` | `String` | `""` | Host class appended last (Vue attribute fallthrough). |

<!-- api:end -->

## Accesibilidad

- La raíz es un `<span>` simple con los dígitos como texto, así que la tecnología de asistencia lee el valor como una sola cadena (`1,234.56`), no como un anuncio por carácter. Nada del DOM es enfocable y el componente no emite eventos.
- La rodada es solo decoración: en el DOM no vive ningún estado que la animación exponga, y la celda confirmada lleva el mismo carácter en el que acaba la rodada.
- `prefers-reduced-motion: reduce` desactiva el keyframe; se aplica el mismo camino de confirmación, así que el nuevo dígito está en pantalla en cualquier caso.
- Dé a la cifra una etiqueta en el texto circundante (una leyenda, una cabecera de tabla): el componente no nombra nada por sí mismo.

## Componentes relacionados

- [HkPrice](./price.md) — el átomo de visualización monetaria, con cifras tabulares y una conversión de referencia opcional.
- [HkShareBar](./share-bar.md) — la barra de proporción para un desglose «X de Y».
- [Comment](./comment.md) — el bloque de comentario en hilo para el texto alrededor de una cifra.
- [HkProgressBar](./progress-bar.md) — una proporción acotada dibujada como barra en lugar de como dígitos.
- [HkSpinner](./spinner.md) — el indicador indeterminado de «sigue trabajando», cuando un número aún no tiene nada que mostrar.
