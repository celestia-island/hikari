---
title: Divider Separador
icon: separator-horizontal
component:
  layer: layer2
  group: scroll-layout
  order: 50
  vue: HkDivider
  rust: Divider
---

# Divider Separador

`HkDivider` es la línea de regla presentacional: un único `div` desnudo con un borde de 1px, con cuatro ejes de modificador ortogonales —`orientation`, `tone`, `variant`, `spacing`— más un `length` solo vertical. No tiene hijos, ni texto, ni estado, y se oculta del árbol de accesibilidad, así que nunca se convierte en un separador que anuncia un lector de pantalla.

- Una regla entre dos bloques de prosa es un separador; un panel entero que necesite un título y un cuerpo es una [HkSectionCard](./section-card.md).
- Para separar filas dentro de una lista, el propio espacio de fila de la lista es el sitio correcto: un separador entre cada fila es cromo que la lista ya posee.
- Un hueco sin línea es espaciado, no un separador: `spacing` aquí solo dimensiona el aire que acompaña a la regla misma.

## Importación

```tsx
import { HkDivider } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Divider, DividerOrientation, DividerTone, DividerVariant, DividerSpacing, DividerLength
use hikari_components::prelude::*; // rsx!, VNode
```

La forma en Rust es una función simple, `Divider(DividerProps { … })`. Dentro de `rsx!` toda prop puede omitirse; omitir las cinco da como resultado la misma regla desnuda `hk-divider` que el componente de Vue renderiza por defecto.

## Orientación y tono

`orientation` elige el eje: `horizontal` (el predeterminado) es la clase base sin modificar y ocupa todo el ancho en línea; `vertical` añade `hk-divider-vertical` y pasa a ser una regla que se estira a lo largo del eje de bloque de una fila flex. `tone` es el peso de la tinta: `subtle` es el predeterminado, `faint` es la línea fina más clara usada entre zonas, e `input` es la línea más pesada usada para separar filas de entrada. Solo los valores no predeterminados emiten una clase modificadora, así que la lista de clases se mantiene tan corta como la configuración.

Una regla vertical se estira por la altura que tenga su fila flex: dele una fila con `alignItems: "stretch"` (o el valor predeterminado del eje transversal) y abarca al vecino más alto, o fije un `length` y se centra a ese tamaño. Una fila con `alignItems: "center"` también vale para una regla estirada, porque `align-self: stretch` gana sobre la alineación del contenedor.

```hikari tsx
import { HkDivider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "stretch", minHeight: "40px" };

export default () => (
  <div style={column}>
    <p>Above the subtle rule.</p>
    <HkDivider />
    <p>Below it.</p>
    <HkDivider tone="faint" />
    <HkDivider tone="input" />
    <div style={row}>
      <span>Left</span>
      <HkDivider orientation="vertical" />
      <span>Right</span>
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        p { "Above the subtle rule." }
        Divider {}
        p { "Below it." }
        Divider { tone: DividerTone::Faint }
        Divider { tone: DividerTone::Input }
        div { style: "display:flex;gap:12px;align-items:stretch;min-height:40px",
            span { "Left" }
            Divider { orientation: DividerOrientation::Vertical }
            span { "Right" }
        }
    }
}
```

## Variante, espaciado y longitud vertical

`variant` cambia el trazo: `solid` es el predeterminado y no emite nada, `dashed` añade `hk-divider-dashed`. `spacing` es el aire alrededor de la regla: `none` (el predeterminado, sin margen alguno), y luego `xs` / `sm` / `md` / `lg` / `xl`, aplicado como `margin-block` en una regla horizontal y `margin-inline` en una vertical, así que el mismo escalón se lee como aire vertical u horizontal según el eje.

`length` es el tamaño de la regla vertical a lo largo de su propio eje: `stretch` (el predeterminado) mantiene `align-self: stretch` con `height: auto`; cualquier otro escalón centra la regla (`align-self: center`) y fija su altura. Las reglas horizontales ignoran `length` por completo: toda regla de longitud de la hoja está acotada bajo `.hk-divider-vertical`.

```hikari tsx
import { HkDivider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", minHeight: "40px" };

export default () => (
  <div style={column}>
    <p>Dashed, with md spacing on both sides.</p>
    <HkDivider variant="dashed" spacing="md" />
    <p>Solid without spacing.</p>
    <HkDivider variant="solid" />
    <div style={row}>
      <span>Short</span>
      <HkDivider orientation="vertical" length="sm" tone="input" />
      <span>rule</span>
      <HkDivider orientation="vertical" length="lg" spacing="sm" />
      <span>Tall</span>
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        p { "Dashed, with md spacing on both sides." }
        Divider { variant: DividerVariant::Dashed, spacing: DividerSpacing::Md }
        p { "Solid without spacing." }
        Divider { variant: DividerVariant::Solid }
        div { style: "display:flex;gap:12px;align-items:center;min-height:40px",
            span { "Short" }
            Divider { orientation: DividerOrientation::Vertical, length: DividerLength::Sm, tone: DividerTone::Input }
            span { "rule" }
            Divider { orientation: DividerOrientation::Vertical, length: DividerLength::Lg, spacing: DividerSpacing::Sm }
            span { "Tall" }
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
| `orientation` | `String as PropType<DividerOrientation>` | `"horizontal"` | — |
| `tone` | `String as PropType<DividerTone>` | `"subtle"` | — |
| `variant` | `String as PropType<DividerVariant>` | `"solid"` | — |
| `spacing` | `String as PropType<DividerSpacing>` | `"none"` | — |
| `length` | `String as PropType<DividerLength>` | `"stretch"` | — |

### Rust

**Propiedades** — `Divider`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `orientation` | `DividerOrientation` | `DividerOrientation::Horizontal` | The rule's axis (Vue default `"horizontal"`). |
| `tone` | `DividerTone` | `DividerTone::Subtle` | Color weight (Vue default `"subtle"`). |
| `variant` | `DividerVariant` | `DividerVariant::Solid` | Stroke (Vue default `"solid"`). |
| `spacing` | `DividerSpacing` | `DividerSpacing::None` | Breathing room (Vue default `"none"`). |
| `length` | `DividerLength` | `DividerLength::Stretch` | Vertical height (Vue default `"stretch"`). |

<!-- api:end -->

## Accesibilidad

- La regla es `aria-hidden="true"` en ambas formas, así que es invisible para la tecnología de asistencia: no puede anunciar un límite, y no puede enfocarse ni alcanzarse con el teclado.
- Una separación visual que transporte significado —«estos dos grupos son cosas distintas»— necesita ese significado en el marcado: un título, un grupo con etiqueta o un elemento `role="separator"` que escriba usted mismo alrededor del contenido. El separador es solo estilización.
- Como el separador es decoración, una página que pierde su hoja de estilos solo pierde la línea. Nada de un formulario o una lista depende del separador para entenderse.

## Componentes relacionados

- [HkSectionCard](./section-card.md) — la sección con título: un título, una pista y una tarjeta, la estructura que un separador solo insinúa.
- [HkScrollContainer](./scroll-container.md) — la región de desplazamiento cuyos bordes cubren otras páginas de esta familia.
- [HkCard](./card.md) — la superficie con borde en la que suele estar una sección dividida.
