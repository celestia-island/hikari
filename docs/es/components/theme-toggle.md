---
title: Conmutador de tema
icon: palette
component:
  layer: layer3
  group: window-desktop
  order: 650
  vue: HkThemeToggle
  rust: ThemeToggle
---

# ThemeToggle Conmutador de tema

`HkThemeToggle` es el control de tema de la cabecera: un botón de paleta que abre el menú de tema. El cuerpo del menú es el [ThemePanelContent](./theme-panel-content.md) compartido —el mismo componente que un host renderiza en línea en su propia superficie de ajustes— y esta página solo posee el disparador y el cromo de popover alrededor.

El conmutador es un **compuesto**. Cada uno de sus cinco hijos tiene su propia página:

- [ThemePanelContent](./theme-panel-content.md) — el cuerpo del menú: la tira de modo de color, las filas de tema y la entrada de personalizar.
- [ColorSchemeDialog](./color-scheme-dialog.md) — el modal de «nuevo esquema personalizado» que abre el panel.
- [ColorSchemeEditor](./color-scheme-editor.md) — el formulario de tokens dentro de ese modal.
- [SolarLocationSetting](./solar-location-setting.md) — la tarjeta de ubicación de luz diurna para el modo auto.
- [SolarLocationEditor](./solar-location-editor.md) — el modal de estrategia que abren la tarjeta y la opción auto del panel.

### Cuándo usarlo

- Recurra a él cuando la página necesite un solo botón que llegue a toda decisión de tema: el modo claro/oscuro/auto, los temas preestablecidos y personalizados, y la creación de un esquema nuevo.
- Un host que ya posea su propia página de ajustes toma [ThemePanelContent](./theme-panel-content.md) directamente y se salta este cromo; el panel es el mismo componente en ambos sitios, así que un popover y un montaje en línea nunca se separan.
- Un simple volteo claro/oscuro sin lista de temas no es este componente: lleva un motor de tema entero detrás.

## Importación

```tsx
import { HkThemeToggle } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;                       // ThemeToggle
use hikari_components::prelude::*;              // ThemeToggleProps, rsx!, VNode
use hikari_components::theme::ThemeToggle;      // needed inside `rsx!` — see below
```

El componente de Rust es una función simple, `ThemeToggle(ThemeToggleProps { … })`, y su tipo de props `ThemeToggleProps` **sí** está en el prelude. Lo que no es alcanzable es el componente mismo: `ThemeToggle` se declara en `hikari_components::theme`, y la raíz del crate solo reexporta los nombres del *proveedor* de tema (`ThemeProvider`, `use_theme`, …), no los componentes de tema. Ni el glob del crate ni el prelude lo traen a alcance. Dos grafías no funcionan allí y ambas son errores, no advertencias:

```text
error[E0425]: cannot find function, tuple struct or tuple variant `ThemeToggle` in this scope
```

para el `ThemeToggle { … }` desnudo bajo las importaciones propias del motor, y

```text
error: unexpected token
```

para `hikari_components::theme::ThemeToggle { … }` y para `theme::ThemeToggle { … }`: la macro `rsx!` acepta un identificador desnudo como etiqueta de componente, nunca una ruta. La única grafía que compila es un **`use` a nivel de bloque dentro del fence**, que es lo que lleva cada ejemplo de Rust de abajo.

## Un disparador, y what it opens

El disparador es un botón de icono fantasma estándar (`HkIconButton`, tamaño de la escalera de cromo) con un glifo de paleta; su única tarea es abrir el menú: el cambio de modo vive dentro del menú. Lleva `aria-haspopup="menu"`, `aria-expanded` que refleja el estado del menú, el nombre accesible de la clave de i18n `hikari::theme.themes` («Themes»), y la misma cadena como `title` nativo. La clase `s-theme-toggle-btn` es un gancho estable de consumidor/prueba y no lleva CSS propio.

El menú es un `HPopover` anclado al disparador: `popoverPlacement` vale `bottom-end` por defecto, y `sheetOnMobile` lo convierte en hoja inferior por debajo del punto de ruptura móvil con el mismo título. Dentro va `HkThemePanelContent`, con `externalCustomize` e `itemActions` reenviados y los slots `mode-extra`, `item-leading`, `item-name-suffix`, `item-trailing` y `menu-extra` del panel pasados tal cual: el conmutador no renderiza ninguna fila de tema propia.

`[D]` Los dos lados difieren en dónde vive el estado abierto. Vue guarda un ref privado `menuOpen` y expone `closeMenu()`; el espejo de Rust está **controlado**: `open` es una prop y toda intención —la pulsación del disparador, el cierre por telón/Escape del propio popover, y el `request-close` del panel (se aplicó un tema, o se pulsó Customize)— va a dar a `on_open_change(bool)`. El espejo de Rust además descarta `aria-haspopup` / `aria-expanded` / `title` del disparador, porque el `IconButton` espejado no tiene paso de atributos; solo sobrevive su `aria-label`. Eso es un defecto frente al contrato de accesibilidad de Vue, no una decisión de diseño, y se vuelve a listar en Accesibilidad.

```hikari tsx
import { HkThemeToggle } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px", width: "320px" };

export default () => (
  <div style={row}>
    <HkThemeToggle />
    <span>A single palette trigger; the menu holds the mode strip and the theme list.</span>
  </div>
);
```

```hikari rust
use hikari_components::theme::ThemeToggle;
rsx! {
    div { style: "display:flex;align-items:center;gap:12px;width:320px",
        ThemeToggle { open: false, is_desktop: true }
        span { "A single palette trigger; the menu holds the mode strip and the theme list." }
    }
}
```

## El menú controlado, y los canales del host

Como el estado abierto de Rust es una prop, la instantánea es honesta en ambos sentidos: con `open: false` el disparador se renderiza solo y el cuerpo del menú queda fuera del árbol; con `open: true` se renderizan el popover, el panel y el diálogo de esquema incorporado. `is_desktop` elige el peldaño del disparador en la escalera de cromo (`ghost/32` en pantallas anchas, `ghost/28` por debajo); el crate no tiene punto de ruptura vivo, así que el host decide qué valor pasar.

`anchor` es el rectángulo medido del disparador como un `PopoverAnchorRect`. Vue le da a `HPopover` el ref del elemento vivo; el espejo no puede, porque el `IconButton` espejado no lleva canal de id de elemento, así que el host lo mide y lo pasa por `feedback::popover::anchor_rect_from_element_id`. Sin ancla el popover no tiene hacia dónde apuntar.

Toda intención del panel se reemite bajo un nombre más plano: `on_mode_change`, `on_select_theme`, `on_delete_theme`, `on_scheme_update` (el `update:scheme` de Vue, disparado después de que el Save propio del diálogo ya haya pedido cerrar), `on_open_customize` y los cuatro canales del editor de diálogo (`on_scheme_dialog_open_change`, `on_scheme_token_change`, `on_scheme_mode_change`, `on_scheme_name_change`, `on_scheme_picker_open_change`). Aplicar un tema —`addCustomTheme` + `setTheme` en Vue— es el paso del host en ambos lados.

```hikari tsx
import { HkThemeToggle } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px", width: "320px" };

export default () => (
  <div style={row}>
    <HkThemeToggle popoverPlacement="bottom-start" />
  </div>
);
```

```hikari rust
use hikari_components::theme::ThemeToggle;
rsx! {
    div { style: "display:flex;align-items:center;gap:12px;width:320px",
        ThemeToggle { open: false, is_desktop: true, popover_placement: PopoverPlacement::BottomStart }
    }
}
```

## Alojar tu propia superficie de personalización

`externalCustomize` es la vía de escape: con él definido, la entrada «Customize» emite `open-customize` y cierra el menú (en ese orden) en lugar de abrir el [ColorSchemeDialog](./color-scheme-dialog.md) incorporado, y el diálogo interno no se renderiza en absoluto. El componente de Vue expone además `closeMenu()` para que el contenido del host que viva *dentro* del menú —un recurso de fila que abre una ventana de segundo nivel— pueda descartar la forma que tenga el menú, popover de escritorio u hoja móvil.

Los tres slots por fila siguen siendo personalizables por el host: `item-leading` se renderiza en la celda de icono fija de cada fila para que los nombres sigan alineados, `item-name-suffix` se renderiza en línea justo después del nombre resuelto, y `item-trailing` renderiza contenido final discreto (insignias, marcas). Los recursos de fila mismos viven en el carril de acciones estándar; `itemActions` es una **prop** de devolución de llamada, no un slot, porque Vue normalizaría los retornos de slot a vnodes y destruiría los objetos de acción simples.

```hikari tsx
import { HkThemeToggle } from "@celestia-island/hikari";
import { Sun, Palette } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px", width: "320px" };

export default () => (
  <div style={row}>
    <HkThemeToggle
      externalCustomize
      onOpen-customize={() => {}}
      v-slots={{
        "item-leading": () => <Palette size={14} />,
        "item-trailing": () => <Sun size={14} />,
      }}
    />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ThemeItemScope, ThemeToggle};

rsx! {
    div { style: "display:flex;align-items:center;gap:12px;width:320px",
        ThemeToggle {
            external_customize: true,
            item_leading: Some(Callback::new(|_scope: ThemeItemScope| rsx! { span { "◆" } })),
            item_trailing: Some(Callback::new(|_scope: ThemeItemScope| rsx! { span { "☼" } })),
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
| `popoverPlacement` | `String as PropType<PopupPlacement>` | `"bottom-end"` | — |
| `externalCustomize` | `Boolean` | `false` | — |
| `itemActions` | <code>Function as PropType&lt;(scope: ThemeItemScope) =&gt; HkListRowAction[] &#124; undefined&gt;</code> | `undefined` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:scheme` | `HCustomTheme` |
| `open-customize` | — |

### Rust

**Propiedades** — `ThemeToggle`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled menu state (Vue: the internal `menuOpen` ref — see the header delta). |
| `popover_placement` | `PopoverPlacement` | `PopoverPlacement::BottomEnd` | Popover placement (Vue: `popoverPlacement`, default bottom-end). |
| `is_desktop` | `bool` | `false` | Wide-screen rung of the chrome size ladder (Vue: `useChromeActionSize`). |
| `anchor` | `Option<PopoverAnchorRect>` | `None` | The trigger's measured rect, host-supplied (see the header delta). |
| `current_mode` | `ThemeMode` | `ThemeMode::System` | — |
| `effective_mode` | `crate::theme::color_scheme_editor::SchemeMode` | `SchemeMode::Dark` | — |
| `altitude_deg` | `f64` | `0.0` | — |
| `themes` | `Vec<ThemeListItem>` | `Vec::new()` | — |
| `current_theme` | `String` | `""` | — |
| `external_customize` | `bool` | `false` | The host owns the customization surface (Vue: `externalCustomize`) — the toggle forwards it and re-emits `open-customize`. |
| `scheme_dialog_open` | `bool` | `false` | — |
| `scheme_draft` | `crate::theme::color_scheme_editor::CustomTheme` | `crate::theme::color_scheme_editor::CustomTheme::default()` | — |
| `scheme_mode` | `crate::theme::color_scheme_editor::SchemeMode` | `SchemeMode::Dark` | — |
| `scheme_dark` | `crate::theme::color_scheme_editor::SchemeTokens` | `crate::theme::color_scheme_editor::SchemeTokens::default()` | — |
| `scheme_light` | `crate::theme::color_scheme_editor::SchemeTokens` | `crate::theme::color_scheme_editor::SchemeTokens::default()` | — |
| `scheme_name` | `String` | `""` | — |
| `scheme_open_picker` | `Option<crate::theme::color_scheme_editor::SchemeEditKey>` | `None` | — |
| `mode_extra` | `Option<Element>` | `None` | — |
| `item_leading` | `Option<Callback<ThemeItemScope, Element>>` | `None` | — |
| `item_name_suffix` | `Option<Callback<ThemeItemScope, Element>>` | `None` | — |
| `item_trailing` | `Option<Callback<ThemeItemScope, Element>>` | `None` | — |
| `menu_extra` | `Option<Element>` | `None` | — |
| `children` | `Element` | `(empty)` | — |
| `solar_editor` | `Option<crate::layout::solar_location_setting::SolarLocationEditorProps>` | `None` | The solar editor, forwarded verbatim to the panel. |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | The menu asks to open/close (the trigger press, the popover's own backdrop/Esc close, and the panel's request-close all funnel here). |
| `on_scheme_update` | `Option<EventHandler<crate::theme::color_scheme_editor::CustomTheme>>` | `None` | A theme was applied (Vue: `update:scheme` — re-emitted from the panel's dialog confirm). |
| `on_open_customize` | `Option<EventHandler<()>>` | `None` | Customize pressed while `external_customize` (Vue: `open-customize`). |
| `on_mode_change` | `Option<EventHandler<ThemeMode>>` | `None` | Mode option pressed, forwarded to the panel. |
| `on_select_theme` | `Option<EventHandler<String>>` | `None` | Theme row pressed, forwarded. |
| `on_delete_theme` | `Option<EventHandler<String>>` | `None` | Custom theme delete pressed, forwarded. |
| `on_scheme_dialog_open_change` | `Option<EventHandler<bool>>` | `None` | The built-in dialog's desired open state, forwarded. |
| `on_scheme_token_change` | `Option<EventHandler<crate::theme::color_scheme_editor::SchemeTokenEdit>>` | `None` | The dialog editor's channels, forwarded. |
| `on_scheme_mode_change` | `Option<EventHandler<crate::theme::color_scheme_editor::SchemeMode>>` | `None` | — |
| `on_scheme_name_change` | `Option<EventHandler<String>>` | `None` | — |
| `on_scheme_picker_open_change` | `Option<EventHandler<Option<crate::theme::color_scheme_editor::SchemeEditKey>>>` | `None` | — |
| `on_open_solar` | `Option<EventHandler<()>>` | `None` | The auto option's solar entry was pressed (host flips `open`). |
| `on_solar_strategy_change` | `Option<EventHandler<crate::layout::solar_location_setting::SolarLocationStrategy>>` | `None` | — |
| `on_solar_time_zone_change` | `Option<EventHandler<String>>` | `None` | — |
| `on_solar_hemisphere_change` | `Option<EventHandler<crate::layout::solar_location_setting::SolarHemisphere>>` | `None` | — |
| `on_solar_retry_probe` | `Option<EventHandler<()>>` | `None` | — |
| `on_solar_applied` | `Option<EventHandler<crate::layout::solar_location_setting::SolarLocationStrategy>>` | `None` | — |
| `on_solar_open_change` | `Option<EventHandler<bool>>` | `None` | — |

<!-- api:end -->

## Accesibilidad

- El disparador toma su nombre accesible de `hikari::theme.themes` («Themes») y es un `<button>` real, así que es una parada de Tab y se activa con Enter y Espacio.
- Vue marca el disparador `aria-haspopup="menu"` y mantiene `aria-expanded` en paso con el estado abierto, y refleja el nombre en un `title` nativo. `[D]` El espejo de Rust descarta los tres atributos: el `IconButton` espejado no expone paso de atributos, así que solo `aria-label` llega al DOM. En el lado de Rust el menú se anuncia como un botón ordinario cuyo estado nunca cambia; la cabecera de `theme_toggle.rs` lo registra como un delta a revisar cuando `IconButton` gane un canal de atributos.
- El cuerpo del menú es el contrato propio del panel, no el del conmutador: su tira de modo es un radiogroup con nombre, sus filas de tema son elementos `role="listitem"` con `aria-current` en la activa, y su carril de acciones es una barra de herramientas con nombre. Véase [ThemePanelContent](./theme-panel-content.md).
- En teléfonos el popover pasa a hoja inferior con el mismo título, así que la superficie conserva un solo nombre en ambos factores de forma; no hay un disparador solo móvil aparte que nombrar.
- El `closeMenu()` de Vue es un recurso programático, no un control anunciado: un host que descarte el menú desde dentro se mueve el foco él mismo, porque el conmutador no cablea ninguna devolución de foco.

## Componentes relacionados

- [ThemePanelContent](./theme-panel-content.md) — el cuerpo del menú que este cromo envuelve, y el componente que montar en línea cuando el host posee su propia superficie de ajustes.
