---
title: CopyBadge Insignia de copia
icon: copy
component:
  layer: layer1
  group: data-display
  order: 160
  vue: HkCopyBadge
  rust: CopyBadge
---

# CopyBadge Insignia de copia

`HkCopyBadge` es el estándar de la casa para etiquetas interactivas: una insignia que nunca selecciona texto y copia al hacer clic, con una información sobre herramientas de «Click to copy». La selección de texto está desactivada en todas las insignias; esta añade las otras mitades del contrato: la pista de hover y la copia misma, encaminadas por la vía compartida de portapapeles con toast para que todo host confirme con el mismo toast localizado.

- La etiqueta renderizada es la carga predeterminada; pase `value` cuando la cadena que merece copiarse difiera de lo mostrado (un id de visualización corto respaldado por otro más largo).
- Una etiqueta que solo es una etiqueta es [HkTag](./tag.md); una lectura de estado es [HkStatusPill](./status-pill.md). La insignia de copia es la que es un *botón*.
- `action` cambia el comportamiento del clic por completo (abrir un panel, saltar a un registro). Eso solo es honesto cuando la información sobre herramientas deja de afirmar que copia: pase `tooltip` junto con él.

## Importación

```tsx
import { HkCopyBadge } from "@celestia-island/hikari";
```

```rust
use hikari_components::theme::copy_badge::CopyBadge; // under `theme::copy_badge`, not at the crate root
use hikari_components::prelude::*;                   // rsx!, VNode, Callback, BadgeVariant, BadgeSize
```

La importación de Rust es deliberadamente la forma larga: `CopyBadge` se declara en `theme/copy_badge.rs` y la raíz del crate no lo reexporta; `theme/mod.rs` reexporta los elementos del módulo, pero el `pub use theme::{ … }` propio de la raíz solo lista la API de tema, así que ni `use hikari_components::*` ni `use hikari_components::theme::CopyBadge` traen el componente. La forma de Rust no tiene estado ni posee portapapeles: `on_copy` recibe la carga resuelta y el host hace la escritura y el toast de confirmación.

## La cara de copia

Un clic detiene primero la propagación —una etiqueta dentro de una fila seleccionable copia sin seleccionar la fila— y después copia. La vía de teclado es Enter o Espacio, a los que se impide desplazar y se detiene su llegada a la fila, y después la misma activación. `value` conserva sus espacios tal cual; un `value` vacío no copia nada, y sin `value` la carga es la etiqueta recortada.

Solo un fence TSX puede mostrar la interacción en vivo; haga clic en la insignia de abajo y la carga se copia por la vía compartida de portapapeles con toast.

```hikari tsx
import { HkCopyBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkCopyBadge>acct_9f2c41</HkCopyBadge>
    <HkCopyBadge value="build_7c3e91aa4f2b">build_7c3e</HkCopyBadge>
    <HkCopyBadge variant="primary">#release-055</HkCopyBadge>
  </div>
);
```

```hikari rust
use hikari_components::theme::copy_badge::CopyBadge;
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        CopyBadge { label: "acct_9f2c41".to_string() }
        CopyBadge {
            label: "build_7c3e".to_string(),
            value: Some("build_7c3e91aa4f2b".to_string()),
        }
        CopyBadge { label: "#release-055".to_string(), variant: BadgeVariant::Primary }
    }
}
```

El fence de Rust renderiza las caras estáticas de la insignia: una instantánea no puede ejecutar un clic, así que la vía de copia allí es el sumidero `on_copy`: el host lo cablea y posee la escritura en el portapapeles y el toast.

## Anatomía de la insignia

`variant` y `size` son los propios tokens de `HkBadge` (`default` / `primary` / `success` / `error` / `warning` / `info` / `muted`, y `sm` / `md`), así que la píldora coincide con la insignia de al lado. `mono` cambia la etiqueta a la tipografía monoespaciada, `uppercase` la pasa a mayúsculas, `pill` (activo por defecto) la redondea del todo, `dot` añade el punto de estado inicial —que, sin etiqueta, colapsa a una insignia solo de punto—. `color`, `bgColor` y `borderColor` anulan el tono mediante las variables CSS de la insignia.

```hikari tsx
import { HkCopyBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkCopyBadge variant="success" size="sm">ready</HkCopyBadge>
    <HkCopyBadge variant="warning" dot>degraded</HkCopyBadge>
    <HkCopyBadge variant="info" mono>trace_4a91</HkCopyBadge>
    <HkCopyBadge variant="muted" uppercase pill={false}>edge-2</HkCopyBadge>
    <HkCopyBadge bgColor="#eef2ff" color="#3730a3">themed</HkCopyBadge>
  </div>
);
```

```hikari rust
use hikari_components::theme::copy_badge::CopyBadge;
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        CopyBadge { label: "ready".to_string(), variant: BadgeVariant::Success, size: BadgeSize::Sm }
        CopyBadge { label: "degraded".to_string(), variant: BadgeVariant::Warning, dot: true }
        CopyBadge { label: "trace_4a91".to_string(), variant: BadgeVariant::Info, mono: true }
        CopyBadge {
            label: "edge-2".to_string(),
            variant: BadgeVariant::Muted,
            uppercase: true,
            pill: false,
        }
        CopyBadge {
            label: "themed".to_string(),
            bg_color: Some("#eef2ff".to_string()),
            color: Some("#3730a3".to_string()),
        }
    }
}
```

## Caras deshabilitada y de acción

`disabled` descarta la interactividad por completo: sin información sobre herramientas, sin cursor de puntero, sin semántica de botón: se renderiza la cara de insignia inerte simple, con la clase de solo copia retirada para que las reglas de cursor y foco de la hoja tampoco se apliquen. `action` sustituye la copia por una devolución de llamada y debe venir con su propio `tooltip`, o la pista de hover seguirá afirmando que copia.

```hikari tsx
import { HkCopyBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };
const open = () => window.alert("The host opens its own panel here.");

export default () => (
  <div style={row}>
    <HkCopyBadge disabled>acct_9f2c41</HkCopyBadge>
    <HkCopyBadge action={open} tooltip="Open the run panel">#run-4a91</HkCopyBadge>
  </div>
);
```

```hikari rust
use hikari_components::theme::copy_badge::CopyBadge;
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        CopyBadge { label: "acct_9f2c41".to_string(), disabled: true }
        CopyBadge {
            label: "#run-4a91".to_string(),
            action: Some(Callback::new(|_unit: ()| {})),
            tooltip: Some("Open the run panel".to_string()),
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
| `value` | `String` | `undefined` | — |
| `tooltip` | `String` | `undefined` | — |
| `action` | `Function as PropType<() => void>` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `variant` | `String as PropType<BadgeVariant>` | `"default"` | — |
| `dot` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |
| `mono` | `Boolean` | `false` | — |
| `uppercase` | `Boolean` | `false` | — |
| `pill` | `Boolean` | `true` | — |
| `color` | `String` | `undefined` | — |
| `bgColor` | `String` | `undefined` | — |
| `borderColor` | `String` | `undefined` | — |

### Rust

**Propiedades** — `CopyBadge`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `value` | `Option<String>` | `None` | What a click copies; `None` falls back to the rendered `label` (Vue: the badge root's `textContent`, trimmed). |
| `tooltip` | `Option<String>` | `None` | Tooltip override; `None` uses the localized "Click to copy". |
| `action` | `Option<Callback<()>>` | `None` | Swaps the click behavior outright (must come with a custom `tooltip` so the hint stops claiming copy — Vue warns otherwise). |
| `disabled` | `bool` | `false` | Render the inert badge face: no tooltip, no click, no cursor. |
| `variant` | `BadgeVariant` | `BadgeVariant::Default` | — |
| `dot` | `bool` | `false` | — |
| `size` | `BadgeSize` | `BadgeSize::Md` | — |
| `mono` | `bool` | `false` | — |
| `uppercase` | `bool` | `false` | — |
| `pill` | `bool` | `true` | — |
| `color` | `Option<String>` | `None` | — |
| `bg_color` | `Option<String>` | `None` | — |
| `border_color` | `Option<String>` | `None` | — |
| `label` | `String` | `""` | The rendered badge text (also the default copy payload base). |
| `class` | `String` | `""` | Host class merged onto the badge root (Vue: `attrs.class`). |
| `on_copy` | `Option<Callback<String>>` | `None` | Copy sink — receives the resolved payload (wasip2 has no clipboard; see the CLIPBOARD delta). |

<!-- api:end -->

## Accesibilidad

- La etiqueta es un botón real: `role="button"`, `tabindex="0"`, y Enter / Espacio hacen preventDefault y stopPropagation antes de activar, así que una etiqueta dentro de una fila seleccionable nunca selecciona ni desplaza la fila.
- Un clic detiene la propagación antes de copiar; envolver la etiqueta en una tarjeta clicable es por lo tanto seguro.
- Mientras está visible, el popup de la información sobre herramientas se vincula a la insignia mediante `aria-describedby` en Vue, así que la pista se anuncia al enfocar; el `Tooltip` del espejo de Rust posee ese vínculo a nivel del envoltorio en su lugar.
- La cara deshabilitada no conserva semántica de botón ni información sobre herramientas, así que no se anuncia como accionable: la redacción tiene que transportar el estado.
- `.hk-badge` prohíbe la selección de texto en la base, así que una insignia de copia nunca puede quedar medio seleccionada por un arrastre que empezó en la prosa circundante.

## Componentes relacionados

- [HkTag](./tag.md) — la misma píldora sin el contrato de copia, para filtros y selecciones que el usuario descarta.
- [HkStatusPill](./status-pill.md) — una lectura compacta de salud con un punto y palabras.
- [HkShareBar](./share-bar.md) — la fila de proporción; su espejo de Rust toma la misma costura `on_copy`.
- [Comment](./comment.md) — el bloque de comentario, donde un identificador copiable suele estar junto al autor.
