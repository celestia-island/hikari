---
title: Icono
icon: sparkle
component:
  layer: layer1
  group: typography
  order: 10
  vue: HkIcon
  rust: HkIcon
---

# Icon Icono

`HkIcon` dibuja un glifo del propio registro lucide de la biblioteca dentro de un `span.hk-icon`. Existe para que el resto del sistema de diseño pueda pedir un glifo **por nombre** —una cadena que un host puede llevar en datos, i18n o un tema— sin importar un componente por icono. Es la primitiva de glifo: botones, chips, etiquetas, insignias y estados vacíos recurren a ella en lugar de dibujar su propio `<svg>`.

- Un glifo dentro de un área de impacto con forma de botón es [HkIconButton](./icon-button.md), no un icono con un manejador de clic.
- Un glifo en una cápsula pequeña tintada que se lee como un token es [HkIconChip](./icon-chip.md).
- La marca de la marca es [Logo](./logo.md); `HkIcon` no tiene recursos de marca.
- Un glifo no puede hablar de sí mismo con palabras: siempre necesita una etiqueta cercana, un botón o un `aria-label` explícito en su host.

## Importación

```tsx
import { HkIcon } from "@celestia-island/hikari";
```

El nombre de Vue se exporta tanto como `HkIcon` como con el alias corto `HIcon`; los ejemplos usan `HkIcon`. El componente renderiza un `<span>` que envuelve el componente lucide, así que el nombre accesible de un glifo decorativo no es tarea de nadie: véase [Accesibilidad](#accesibilidad).

## Tamaños

`size` es un conjunto cerrado de siete escalones —`16`, `20` (el valor predeterminado), `24`, `32`, `40`, `48`, `64`— y cada uno es una regla de hoja de estilos (`hk-icon-16` … `hk-icon-64`) en lugar de un ancho en línea. El glifo escala con la caja; el dibujo en sí usa `currentColor`, así que el icono hereda su tinta del texto circundante salvo que `color` diga otra cosa.

```hikari tsx
import { HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkIcon name="Sparkles" size={16} />
    <HkIcon name="Sparkles" size={20} />
    <HkIcon name="Sparkles" size={24} />
    <HkIcon name="Sparkles" size={32} />
    <HkIcon name="Sparkles" size={40} />
    <HkIcon name="Sparkles" size={48} />
    <HkIcon name="Sparkles" size={64} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center;flex-wrap:wrap",
        HkIcon { icon: MdiIcon::AutoFix, size: GlyphSize::Rung(IconSize::S16) }
        HkIcon { icon: MdiIcon::AutoFix, size: GlyphSize::Rung(IconSize::S20) }
        HkIcon { icon: MdiIcon::AutoFix, size: GlyphSize::Rung(IconSize::S24) }
        HkIcon { icon: MdiIcon::AutoFix, size: GlyphSize::Rung(IconSize::S32) }
        HkIcon { icon: MdiIcon::AutoFix, size: GlyphSize::Rung(IconSize::S40) }
        HkIcon { icon: MdiIcon::AutoFix, size: GlyphSize::Rung(IconSize::S48) }
        HkIcon { icon: MdiIcon::AutoFix, size: GlyphSize::Rung(IconSize::S64) }
    }
}
```

## Tonos de color

`color` nombra uno de siete tonos del tema —`primary`, `secondary`, `accent`, `success`, `warning`, `danger`, `muted`— y añade `hk-icon-{tone}`, que lee la variable de color de la paleta. Déjelo sin definir y el glifo conserva `currentColor`: el valor predeterminado para un glifo que va dentro de texto o de un botón coloreado.

```hikari tsx
import { HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" };
const column: CSSProperties = { display: "grid", gap: "8px", justifyItems: "center" };

export default () => (
  <div style={row}>
    <div style={column}>
      <HkIcon name="CheckCircle2" size={24} color="success" />
      <HkIcon name="AlertCircle" size={24} color="warning" />
      <HkIcon name="AlertTriangle" size={24} color="danger" />
    </div>
    <div style={column}>
      <HkIcon name="Info" size={24} color="primary" />
      <HkIcon name="Star" size={24} color="accent" />
      <HkIcon name="Clock" size={24} color="muted" />
    </div>
    <div style={column}>
      <HkIcon name="Sparkles" size={24} />
      <HkIcon name="Settings" size={24} color="secondary" />
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center;flex-wrap:wrap",
        HkIcon { icon: MdiIcon::CheckboxMarkedCircle, size: GlyphSize::Rung(IconSize::S24), tone: Some(IconTone::Success) }
        HkIcon { icon: MdiIcon::Alert, size: GlyphSize::Rung(IconSize::S24), tone: Some(IconTone::Warning) }
        HkIcon { icon: MdiIcon::AlertTriangle, size: GlyphSize::Rung(IconSize::S24), tone: Some(IconTone::Danger) }
        HkIcon { icon: MdiIcon::Information, size: GlyphSize::Rung(IconSize::S24), tone: Some(IconTone::Primary) }
        HkIcon { icon: MdiIcon::Star, size: GlyphSize::Rung(IconSize::S24), tone: Some(IconTone::Accent) }
        HkIcon { icon: MdiIcon::ClockOutline, size: GlyphSize::Rung(IconSize::S24), tone: Some(IconTone::Muted) }
        HkIcon { icon: MdiIcon::AutoFix, size: GlyphSize::Rung(IconSize::S24) }
        HkIcon { icon: MdiIcon::Cog, size: GlyphSize::Rung(IconSize::S24), tone: Some(IconTone::Secondary) }
    }
}
```

## Nombres, alias y paquetes

`name` es una cadena, no un tipo: un nombre fuera del registro no es un error de tipos en ninguna parte de la biblioteca —`iconByName` responde `Info`, así que una errata dibuja una «i» gris en lugar de fallar—. Se resuelven tres grafías:

1. Una clave del registro exactamente como se escribe: el nombre de exportación PascalCase de lucide tal como lo registran las claves (`"Sparkles"`, `"Trash2"`, `"Settings"`, y los alias `CheckCircle2` / `AlertTriangle` / `AlertCircle`).
2. El mismo nombre en mayúsculas iniciales a partir de una cadena en minúsculas / kebab / snake: `iconByName` pone en mayúscula el inicio de la cadena y de cada tramo `-` / `_` y descarta los separadores, así que un servidor o un diccionario de tema puede entregar `"chevron-left"` o `"trash-2"`. Es una nueva grafía de una clave del registro, no una segunda clave: `"chevronleft"` produce `Chevronleft`, que no está en el registro y por lo tanto dibuja `Info`.
3. Las dos claves semánticas `close` y `back`, que pasan primero por la tubería funcional: un paquete de material registrado puede reemplazar el glifo por su propio SVG saneado (un tema que cambia la familia de cromo de ventana), y sin paquete recurren a los alias incorporados: `close` es la `X` de lucide, `back` es `ChevronLeft`.

```hikari tsx
import { HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkIcon name="Sparkles" size={24} />
    <HkIcon name="trash-2" size={24} />
    <HkIcon name="ChevronLeft" size={24} />
    <HkIcon name="close" size={24} />
    <HkIcon name="back" size={24} />
  </div>
);
```

Los dos primeros dibujan el mismo glifo a través de dos grafías: la clave del registro, después la cadena kebab convertida a mayúsculas iniciales. Los dos últimos son las claves semánticas. Nada aquí se valida en tiempo de compilación: un nombre que no resuelve a nada renderiza el valor de reserva `Info` en silencio, así que compruebe un nombre nuevo contra el registro (`packages/vue/src/composables/iconRegistry.ts`) antes de publicarlo.

## El espejo Rust

El crate embarca el espejo de este componente como `HkIcon` (`packages/components/src/utils/icon.rs`): el mismo envoltorio `span.hk-icon`, los mismos siete escalones de tamaño y siete tonos de color —compilados desde la única hoja que la build Vue embarca— y el mismo marco svg de lucide alrededor del glifo. Las diferencias están justo donde el contrato de Vue exige un runtime que un juego de iconos Rust tipado no tiene:

- El glifo es la enumeración tipada `MdiIcon`, no una cadena. Vue resuelve `name` mediante el registro en tiempo de ejecución — con la reescritura kebab-case y la caída silenciosa a `Info` descritas arriba — mientras que el juego Rust no tiene registro en tiempo de ejecución: un nombre desconocido no se puede escribir siquiera, y el glifo de caída es el `MdiIcon::Information` explícito.
- Las claves funcionales `close` / `back` no se espejan: su carga es una cadena SVG cruda que llega de la configuración del anfitrión en tiempo de ejecución, algo que una enumeración cerrada no puede llevar. `MdiIcon::Close` dibuja el mismo glifo al que se resuelve el alias incorporado.
- `color` pasa a ser `tone: Option<IconTone>` — los mismos siete tonos, con `None` en lugar de dejar `color` sin fijar; el glifo mantiene `currentColor`.
- `size` pasa a ser `GlyphSize`: `GlyphSize::Rung(IconSize::…)` es el canal de escalones que ambas mitades comparten, y `GlyphSize::Exact(px)` espeja el canal lucide crudo — atributos `width`/`height` en el svg, sin escalón — para un sitio cuyo gemelo Vue coloca un lucide desnudo.
- La mitad Rust nombra explícitamente lo que un sitio Vue expresa por el CSS del anfitrión y el elemento que envuelve el icono: `svg_class` (un atributo class en el propio svg), `mechanism` (`Intrinsic` conserva los atributos de tamaño, `ParentCss` los quita para que la regla del anfitrión sea la única dueña de la caja), `glyph_box` y `svg_attr_host` (si el marcado viaja en el `span.hk-icon` y en su anfitrión `display:contents` sin pintura), y `stroke_width` (un atributo stroke-width por glifo).

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `name` | `String` | — | ✓ |
| `size` | <code>Number as PropType&lt;16 &#124; 20 &#124; 24 &#124; 32 &#124; 40 &#124; 48 &#124; 64&gt;</code> | `20` | — |
| `color` | <code>String as PropType&lt;"primary" &#124; "secondary" &#124; "accent" &#124; "success" &#124; "warning" &#124; "danger" &#124; "muted"&gt;</code> | — | — |

### Rust

**Propiedades** — `HkIcon`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `icon` | `MdiIcon` | `MdiIcon::Help` | The glyph (Vue: the `name` string resolved through the lucide registry; here the typed member — see the file header delta). |
| `size` | `GlyphSize` | `GlyphSize::Rung(IconSize::S20)` | The size: a rung (`GlyphSize::Rung`, Vue's `HkIcon size`) or an exact pixel number (`GlyphSize::Exact`, a raw lucide icon's `size`). |
| `tone` | `Option<IconTone>` | `None` | The ink tone (Vue: `color`; unset keeps `currentColor`). |
| `svg_class` | `String` | `String::new()` | Extra classes for the glyph's `<svg>` — Vue's `class` ATTRIBUTE on the lucide component, which lands on the svg and nowhere else (`<ChevronRight size={14} class="hk-dtp-trigger-chev" />`). |
| `mechanism` | `GlyphMechanism` | `GlyphMechanism::Intrinsic` | WHO sizes the glyph — Vue's four mechanisms (see `GlyphMechanism`). |
| `glyph_box` | `GlyphBox` | `GlyphBox::Span` | Vue's `slot` prop: wrap the svg in `span.hk-icon` (see `GlyphBox`). |
| `svg_attr_host` | `bool` | `true` | Whether the `<svg>` is wrapped in the paint-inert `display:contents` host. |
| `stroke_width` | `Option<String>` | `None` | The svg's own `stroke-width` (Vue: a per-glyph `stroke-width` prop). |

<!-- api:end -->

## Accesibilidad

- El envoltorio es un `<span class="hk-icon">` sin rol y sin nombre accesible. Un glifo decorativo situado junto a su propio texto está correctamente en silencio; ese es el caso común y no necesita nada del host.
- Un glifo que *es* el contenido del control toma su nombre del control. En [HkIconButton](./icon-button.md) el `aria-label` del botón es el nombre; un `HkIcon` dentro de un `<button>` simple necesita uno escrito en ese botón.
- Cuando un glifo transporta un significado que el texto circundante no repite, ponga `role="img"` y un `aria-label` en el elemento host que el host posea: `HkIcon` no declara ninguno de los dos, y las tipificaciones JSX de Vue solo aceptan props que el componente declara, así que envuelva el icono (o use un botón) en lugar de pasarle esas props.
- Los nombres no se validan en tiempo de compilación. Un `name` mal escrito compila, renderiza el valor de reserva `Info`, y un usuario de lector de pantalla oye lo que diga la etiqueta del host, que ahora miente. Compruebe el nombre contra el registro mientras lo escribe.
- El tamaño es una clase, no un estilo: `16` es el escalón estándar en línea con texto y `20` el escalón de cuerpo predeterminado; reserve 32 y más para marcas autónomas y no para filas de texto.

## Componentes relacionados

- [HkIconButton](./icon-button.md) — un glifo como botón real, con el anillo de foco y el cableado de etiqueta del botón de icono.
- [HkIconButtonGroup](./icon-button-group.md) — varios botones de icono en una sola pista segmentada.
- [HkIconChip](./icon-chip.md) — un glifo en una cápsula tintada, para tokens y estados.
- [Badge](./badge.md) — una etiqueta de texto que a menudo lleva un icono.
- [Logo](./logo.md) — la marca de la marca, una imagen o un marcador de posición relleno de tono.
