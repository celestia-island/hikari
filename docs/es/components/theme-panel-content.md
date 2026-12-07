---
title: Contenido del panel de tema
icon: palette
component:
  layer: layer3
  group: window-desktop
  order: 651
  parent: theme-toggle
  vue: HkThemePanelContent
  rust: ThemePanelContent
---

# ThemePanelContent Contenido del panel de tema

`HkThemePanelContent` es el cuerpo del menú de tema, dividido del popover de [ThemeToggle](./theme-toggle.md): la tira de modo de color, las filas de tema preestablecido y personalizado con sus slots del host, la entrada de personalizar, y el slot extra después de ella. Pertenece al compuesto de conmutación de tema porque el popover del conmutador y toda superficie de ajustes del host renderizan esta única implementación.

Habla con el motor de tema él mismo en Vue (`useTheme()` es un singleton), así que la superficie dueña solo aporta slots y reacciona a dos eventos: `request-close` (se aplicó un tema o se pulsó la entrada de personalizar; un host de popover cierra su capa, un host en línea lo ignora) y `open-customize` (pulsado mientras `externalCustomize` está definido).

### Cuándo usarlo

- Móntelo directamente cuando el host posea su propia página de ajustes y quiera los controles de tema en línea en lugar de detrás de un botón; monte [ThemeToggle](./theme-toggle.md) cuando baste un botón de cabecera.
- Los dos modales que impulsa tienen sus propias páginas: [ColorSchemeDialog](./color-scheme-dialog.md) (con [ColorSchemeEditor](./color-scheme-editor.md) dentro) y [SolarLocationEditor](./solar-location-editor.md). La tarjeta de luz diurna que antes vivía en el panel es [SolarLocationSetting](./solar-location-setting.md).
- Como los diálogos se teletransportan, alojar esto dentro de cualquier superficie —un cajón, una pestaña de ajustes, un popover— es seguro.

## Importación

```tsx
import { HkThemePanelContent, type ThemeItemScope } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;                                     // (nothing from the crate root)
use hikari_components::prelude::*;                            // ThemePanelContentProps, rsx!, VNode, Element, EventHandler
use hikari_components::theme::{ThemePanelContent, ThemeListItem, ThemeMode};
```

El componente de Rust vive bajo `hikari_components::theme`. La raíz del crate solo reexporta los nombres del proveedor de tema, así que el glob del crate y el prelude no traen a alcance ni el componente ni sus tipos de valor; solo `ThemePanelContentProps` está en el prelude. El `use` a nivel de bloque de arriba es la **única** grafía que compila dentro de `rsx!`:

- un `ThemePanelContent { … }` desnudo bajo las importaciones predeterminadas del motor da `error[E0425]: cannot find function, tuple struct or tuple variant` `ThemePanelContent` `in this scope`;
- `hikari_components::theme::ThemePanelContent { … }` y `theme::ThemePanelContent { … }` son ambos `error: unexpected token`, porque una etiqueta de componente en `rsx!` debe ser un identificador desnudo;
- la importación con nombre funciona, y además debe nombrar los **tipos de valor**: `current_mode: ThemeMode` sin `ThemeMode` en la lista del `use` da `error[E0425]: ... not found in this scope`.

## La tira de modo de color

El grupo de modo es el `HkTabs` de la biblioteca en modo segmented: un `radiogroup` de «Auto», «Light» y «Dark», y pulsar uno llama a `setMode`. En modo **auto** las mitades Light y Dark se pliegan en la celda fusionada del grupo: una tira de altitud solar de aspecto pasivo que muestra un glifo de sol o de luna y la altitud actual formateada como `+32.5°`. Pulsar esa tira cae a manual en el lado al que auto resuelve ahora mismo (día → claro, noche → oscuro), así que nunca hay un paso separado de «resolver». Las opciones Light y Dark se quedan HABILITADAS en modo auto a propósito: en la vía de degradación donde la celda fusionada no puede renderizarse, una pulsación debe seguir sacándonos de auto.

La lectura final es una función pura en el lado de Rust. `altitude_deg` llega como prop y `format_solar_altitude` hace el redondeo `toFixed(1)` de ECMAScript —la décima más cercana, los empates hacia la décima mayor—, que explícitamente no es el `{:.1}` propio de Rust. El temporizador de re-tic de 60 segundos y el rebote de pulsación de 700 ms son asuntos del tiempo de ejecución del host; un espejo sin estado no posee ninguno de los dos.

```hikari tsx
import { HkThemePanelContent } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const panel: CSSProperties = { width: "320px" };

export default () => (
  <div style={panel}>
    <HkThemePanelContent onRequest-close={() => {}} />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ThemePanelContent, ThemeMode};
rsx! {
    div { style: "width:320px",
        ThemePanelContent { current_mode: ThemeMode::System, altitude_deg: 32.46 }
    }
}
```

## Filas de tema, la entrada de personalizar y los extras

Cada tema es una fila de lista estándar (`role="listitem"`, `tabindex="0"`, `aria-current` en la activa), no un botón: la selección es el lavado de la fila más su contrato de clic/Enter. Una fila personalizada lleva el borrado incorporado en el carril de acciones estándar; la lista `rows` va envuelta en un contenedor `role="list"` para que la anatomía de fila se lea correctamente a la tecnología de asistencia. La entrada de personalizar es el azulejo de añadir compacto estándar al final de la lista, y `menu-extra` se renderiza después del panel.

Tres slots con alcance personalizan la anatomía de una fila: `item-leading` se renderiza en la celda de icono fija de cada fila, `item-name-suffix` se renderiza en línea justo después del nombre (resuelto por catálogo), y `item-trailing` renderiza contenido final discreto. Los nombres visibles resuelven primero por el mapa `nameI18n` propio del tema y después por `t()`, que recurre a la cadena en crudo para todo lo que no sea una clave de mensaje.

`[D]` La carga del slot difiere en un campo: el `ThemeItemScope` de Vue lleva `preset` (el preajuste resuelto o el esquema personalizado); el `ThemeItemScope` de Rust lleva solo `id` / `name` / `is_custom`, con el argumento de que clonar un esquema entero por fila y por renderizado no tenía consumidor. `itemActions` es una prop de devolución de llamada, no un slot, en ambos lados: los retornos de slot se normalizarían a vnodes y los objetos de acción simples se destruirían en tránsito.

```hikari tsx
import { HkThemePanelContent } from "@celestia-island/hikari";
import { Plus } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const panel: CSSProperties = { width: "320px" };

export default () => (
  <div style={panel}>
    <HkThemePanelContent
      v-slots={{
        "item-name-suffix": () => <Plus size={12} />,
        "menu-extra": () => <p>Display scale lives here.</p>,
      }}
      onRequest-close={() => {}}
    />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ThemeListItem, ThemePanelContent, ThemeMode};
rsx! {
    div { style: "width:320px",
        ThemePanelContent {
            current_mode: ThemeMode::System,
            themes: vec![
                ThemeListItem { id: "default".to_string(), name: "Default".to_string(), is_custom: false },
                ThemeListItem { id: "custom-1".to_string(), name: "Dusk".to_string(), is_custom: true },
            ],
            current_theme: "default".to_string(),
            altitude_deg: 32.46,
        }
    }
}
```

## Los dos modales que impulsa

`externalCustomize` cambia la entrada de personalizar entre el [ColorSchemeDialog](./color-scheme-dialog.md) incorporado y la superficie propia del host: definido, la entrada emite `request-close` y después `open-customize`, y el diálogo interno no se renderiza en absoluto. Sin definir, pulsar la entrada abre el diálogo; confirmarlo llama a `addCustomTheme` y `setTheme` en Vue y emite `update:scheme` (Rust: `on_scheme_update`): aplicar el tema se queda con el host.

`solarEditor` es la forma con pilas incluidas de la entrada del reloj solar: la opción **auto** gana una acción «⋯» revelada al hover más un elemento de menú de clic derecho, ambos abriendo [SolarLocationEditor](./solar-location-editor.md), y el panel emite `solar-applied` después de que el editor aplique una estrategia. Fuera del modo auto la entrada se oculta de plano en lugar de atenuarse: el reloj solar solo impulsa el tema en auto, así que un recurso permanentemente muerto sería peor que ninguno.

`[D]` Vue guarda las dos marcas de abierto como refs locales (`schemeDialogOpen`, `solarEditorOpen`) y vuelve a sembrar un borrador desde el motor en cada apertura; el espejo está controlado, así que el estado abierto del diálogo, su borrador, el modo editado, las tablas de tokens oscura y clara, el nombre y el selector mostrado llegan todos como props `scheme_*` y salen por los canales `on_scheme_*` correspondientes. La re-siembra pertenece por lo tanto al host que posee esas props.

```hikari tsx
import { HkThemePanelContent } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const panel: CSSProperties = { width: "320px" };

export default () => (
  <div style={panel}>
    <HkThemePanelContent
      solarEditor
      externalCustomize
      onOpen-customize={() => {}}
      onSolar-applied={() => {}}
      onRequest-close={() => {}}
    />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ThemePanelContent, ThemeMode};
rsx! {
    div { style: "width:320px",
        ThemePanelContent { current_mode: ThemeMode::Light, altitude_deg: -12.0 }
    }
}
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `externalCustomize` | `Boolean` | `false` | — |
| `itemActions` | <code>Function as PropType&lt;(scope: ThemeItemScope) =&gt; HkListRowAction[] &#124; undefined&gt;</code> | `undefined` | — |
| `solarEditor` | `Boolean` | `false` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:scheme` | `HCustomTheme` |
| `open-customize` | — |
| `request-close` | — |
| `solar-applied` | — |

### Rust

**Propiedades** — `ThemePanelContent`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `current_mode` | `ThemeMode` | `ThemeMode::System` | The stored color mode (Vue: `useTheme().currentMode`). |
| `effective_mode` | `SchemeMode` | `SchemeMode::Dark` | The side auto currently resolves to (Vue: `effectiveMode`). |
| `altitude_deg` | `f64` | `0.0` | The solar altitude in degrees, live from the host clock (the readout itself is pure — see `format_solar_altitude`). |
| `themes` | `Vec<ThemeListItem>` | `Vec::new()` | The full theme list (Vue: `allThemeList`). |
| `current_theme` | `String` | `""` | The applied theme id (Vue: `currentTheme`). |
| `external_customize` | `bool` | `false` | The host owns the customization surface (Vue: `externalCustomize`). |
| `scheme_dialog_open` | `bool` | `false` | The built-in dialog's open state (Vue: the internal `schemeDialogOpen` ref, externalized — see the header delta). |
| `scheme_draft` | `CustomTheme` | `CustomTheme::default()` | The Save payload the dialog confirms with. |
| `scheme_mode` | `SchemeMode` | `SchemeMode::Dark` | The dialog's editor pass-through (see the dialog file). |
| `scheme_dark` | `SchemeTokens` | `SchemeTokens::default()` | — |
| `scheme_light` | `SchemeTokens` | `SchemeTokens::default()` | — |
| `scheme_name` | `String` | `""` | — |
| `scheme_open_picker` | `Option<SchemeEditKey>` | `None` | — |
| `mode_extra` | `Option<Element>` | `None` | Host strip directly under the mode group (Vue: `mode-extra`). |
| `item_leading` | `Option<Callback<ThemeItemScope, Element>>` | `None` | Per-row leading cell (Vue: `item-leading`); renders for EVERY row. |
| `item_name_suffix` | `Option<Callback<ThemeItemScope, Element>>` | `None` | Per-row inline mark right after the name (Vue: `item-name-suffix`). |
| `item_trailing` | `Option<Callback<ThemeItemScope, Element>>` | `None` | Per-row trailing column (Vue: `item-trailing`); quiet CONTENT — suppresses the built-in delete lane, and clicks inside stop at the column. |
| `item_actions` | `Option<Callback<ThemeItemScope, Vec<ThemeRowAction>>>` | `None` | Per-row option-control builder (Vue: the `itemActions` callback prop — 2026-11-13 the rows ride the standard list row and the host owns the affordances on its lane). |
| `menu_extra` | `Option<Element>` | `None` | Extra menu content after the panel (Vue: `menu-extra`). |
| `solar_editor` | `Option<SolarLocationEditorProps>` | `None` | The solar editor's props (Vue: the `solarEditor` Boolean prop plus the built-in `solarEditorOpen` ref — externalized, see the header). |
| `on_open_solar` | `Option<EventHandler<()>>` | `None` | The auto option's solar entry was pressed (Vue: `solarEditorOpen = true` — the host flips `ThemePanelContentProps::solar_editor`'s `open`). |
| `on_solar_strategy_change` | `Option<EventHandler<SolarLocationStrategy>>` | `None` | A strategy tab was picked in the editor. |
| `on_solar_time_zone_change` | `Option<EventHandler<String>>` | `None` | The globe picker moved the drafted zone. |
| `on_solar_hemisphere_change` | `Option<EventHandler<SolarHemisphere>>` | `None` | The hemisphere strip picked a side. |
| `on_solar_retry_probe` | `Option<EventHandler<()>>` | `None` | The readout's retry affordance was pressed. |
| `on_solar_applied` | `Option<EventHandler<SolarLocationStrategy>>` | `None` | The editor applied a strategy (Vue: the `solar-applied` emit). |
| `on_solar_open_change` | `Option<EventHandler<bool>>` | `None` | The editor's own close channel, forwarded (Vue: the editor's `update:modelValue(false)` — the host rewrites its `solar_editor`). |
| `children` | `Element` | `(empty)` | Extension-group panels forwarded into the dialog's editor. |
| `on_mode_change` | `Option<EventHandler<ThemeMode>>` | `None` | A mode option was pressed (Vue: `setMode`). |
| `on_select_theme` | `Option<EventHandler<String>>` | `None` | A theme row was pressed (Vue: `setTheme` + `request-close` — the mirror fires `ThemePanelContentProps::on_request_close` right after this channel). |
| `on_delete_theme` | `Option<EventHandler<String>>` | `None` | A custom theme's delete was pressed (Vue: `removeCustomTheme`). |
| `on_row_action` | `Option<EventHandler<(String, String)>>` | `None` | A host action from `ThemePanelContentProps::item_actions` was pressed — `(theme_id, action_name)` (names are unique per row). |
| `on_request_close` | `Option<EventHandler<()>>` | `None` | The panel asks its surface to close (theme applied or customize pressed; a popover host closes, an inline host ignores it). |
| `on_open_customize` | `Option<EventHandler<()>>` | `None` | Customize pressed while `external_customize` (Vue: `open-customize`). |
| `on_scheme_update` | `Option<EventHandler<CustomTheme>>` | `None` | The dialog confirmed a scheme (Vue: `update:scheme` — applying it stays with the host). |
| `on_scheme_dialog_open_change` | `Option<EventHandler<bool>>` | `None` | The dialog's desired open state (Vue: the internal ref writer). |
| `on_scheme_token_change` | `Option<EventHandler<SchemeTokenEdit>>` | `None` | The dialog editor's picker-edit channel, forwarded. |
| `on_scheme_mode_change` | `Option<EventHandler<SchemeMode>>` | `None` | The dialog editor's mode channel, forwarded. |
| `on_scheme_name_change` | `Option<EventHandler<String>>` | `None` | The dialog editor's name channel, forwarded. |
| `on_scheme_picker_open_change` | `Option<EventHandler<Option<SchemeEditKey>>>` | `None` | The dialog editor's disclosure channel, forwarded. |

<!-- api:end -->

## Accesibilidad

- El grupo de modo es un `radiogroup` con disparadores `role="radio"` que llevan `aria-checked`; el espejo de Rust añade un nombre accesible (**«Color mode»**) que Vue deja fuera, con el argumento de que un radiogroup sin nombre es exactamente lo que el contrato de pestañas pretende evitar. Un host que necesite el DOM de Vue byte a byte pierde ese nombre.
- La tira lleva un tabindex móvil: el disparador activo es la única parada de Tab del grupo y los demás son `-1`, alcanzables con las teclas de flecha. La celda de altitud fusionada es un `<button>` real con un `aria-label` y un `title` («Auto follows the sun altitude. Press to switch to manual»), así que es alcanzable y se autodescribe aunque no tenga etiqueta visible más allá del número.
- Las filas de tema son `role="listitem"` dentro de un `role="list"`, con `aria-current="true"` en el tema aplicado y una parada de Tab en cada fila. **No** son botones: la paridad Enter/Espacio vive en el manejador keydown de fila de lista de Vue, y `[D]` el espejo de Rust renderiza el div pulsable sin ese puente de teclado, así que un host solo de Rust tiene que cablear Enter él mismo.
- El carril de acciones es una barra de herramientas con nombre (Vue: `hikari::theme.rowActionsLabel`; Rust: «Row actions») y cada botón lleva sus propios `aria-label` y `title`. El carril se revela al hover o al foco interior; `[D]` el espejo de Rust no tiene `matchMedia`, así que el menú táctil «⋯» de la versión de Vue no está espejado y un shell táctil revela el carril por su propio puente de foco.
- El borrado de un tema personalizado se marca `data-danger`; las acciones del host del espejo de Rust se renderizan como botones solo de título/aria porque el crate aún no tiene espejo de información sobre herramientas, y el botón de borrar incorporado se renderiza vacío en ese lado.
- La entrada de personalizar es un `<button>` real (el azulejo de añadir) cuyo texto es el nombre accesible, y los dos modales que abre son diálogos con nombre: véanse [ColorSchemeDialog](./color-scheme-dialog.md) y [SolarLocationEditor](./solar-location-editor.md).

## Componentes relacionados

- [ThemeToggle](./theme-toggle.md) — el disparador de cabecera y el cromo de popover que montan este contenido por defecto.
