---
title: Diálogo de esquema de color
icon: swatch-book
component:
  layer: layer3
  group: window-desktop
  order: 652
  parent: theme-toggle
  vue: HColorSchemeDialog
  rust: ColorSchemeDialog
---

# ColorSchemeDialog Diálogo de esquema de color

`HColorSchemeDialog` es el modal de «Edit scheme»: un envoltorio fino que posee solo el cromo de ventana —el título, el pie Decline / Save y el ciclo de vida abrir → re-sembrar → guardar— alrededor de [ColorSchemeEditor](./color-scheme-editor.md), que es el formulario de tokens mismo. Pertenece al compuesto de conmutación de tema porque el panel lo abre desde su entrada de personalizar.

Confirmar emite `confirm` con un `HCustomTheme` (estructuralmente un `CustomThemePreset`); quien llama lo persiste con `useTheme().addCustomTheme()` y lo aplica con `setTheme()`. El diálogo nunca aplica un tema él mismo.

### Cuándo usarlo

- La entrada de personalizar de [ThemePanelContent](./theme-panel-content.md) es la vía normal; móntelo directamente solo cuando el host tenga su propio recurso de «esquema nuevo».
- Un host que quiera el formulario dentro de su propio cajón o pestaña se salta este envoltorio y monta [ColorSchemeEditor](./color-scheme-editor.md).
- El marco tras la ventana es el modal compartido de la biblioteca, [Modal](./modal.md), así que la trampa de foco, el manejo de Escape y la pila de ventanas son contrato suyo, no de esta página.

## Importación

```tsx
import { HColorSchemeDialog, type HCustomTheme } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;                        // (nothing from the crate root)
use hikari_components::prelude::*;               // ColorSchemeDialogProps, rsx!, VNode
use hikari_components::theme::ColorSchemeDialog; // the component lives under `theme`
```

El componente de Rust es `ColorSchemeDialog(ColorSchemeDialogProps { … })`, declarado en `hikari_components::theme`. La raíz del crate solo reexporta los nombres del proveedor de tema y el prelude solo los tipos de props, así que el `use` a nivel de bloque vuelve a ser la única grafía que compila dentro de `rsx!`: la etiqueta desnuda da `error[E0425]: cannot find function, tuple struct or tuple variant`, y tanto `theme::ColorSchemeDialog { … }` como `hikari_components::theme::ColorSchemeDialog { … }` dan `error: unexpected token`, porque una etiqueta de componente debe ser un identificador desnudo. `ColorSchemeDialogProps` está en el prelude, y el tipo de carga `CustomTheme` lo reexporta la raíz del crate.

## El ciclo de vida: abrir, re-sembrar, guardar

La apertura la controla `modelValue` (obligatoria en el lado de Vue). Cada vez que pasa de cerrado a abierto, Vue llama al `reset()` del editor, así que el formulario refleja el modo efectivo actual y los rellenos iniciales actuales: `initialDark`, `initialLight` e `initialGroups`, cada uno con el esquema del preajuste predeterminado de fábrica y los grupos predeterminados del registro como valores por defecto. Cerrar **no** reinicia; la siguiente apertura sí.

Guardar pide al editor su borrador (`getDraft()`), lo emite como `confirm` y después se cierra (`update:modelValue(false)`), en ese orden. Si la ref del editor no está ahí, `handleConfirm` vuelve sin emitir y sin cerrar: un caso extremo real solo si el editor falló al montar.

`[D]` El espejo de Rust está controlado de punta a punta: no hay borrador interno que leer, así que la carga de Save es la **prop** `draft` —la instantánea que ensambló el host desde el flujo de cambios del editor— y toda intención del editor (`on_token_change`, `on_mode_change`, `on_name_change`, `on_picker_open_change`) se reenvía tal cual. El watch de re-siembra al abrir es del host; la mitad pura es `color_scheme_editor::scheme_editor_reset`, y el ayudante de grafía del id es `color_scheme_editor::custom_theme_id`.

```hikari tsx
import { HColorSchemeDialog } from "@celestia-island/hikari";

export default () => (
  <HColorSchemeDialog modelValue onUpdate:modelValue={() => {}} onConfirm={() => {}} />
);
```

```hikari rust
use hikari_components::theme::ColorSchemeDialog;
rsx! {
    div { style: "width:420px",
        ColorSchemeDialog { open: true, theme_name: "Dusk".to_string() }
    }
}
```

## El marco, el título y el pie

La ventana usa el marco modal compartido con el título «Edit scheme» y un ancho de `36rem`; en un teléfono ese marco se acopla como hoja inferior como cualquier otro modal. El pie son exactamente dos acciones: **Decline** (secundaria) y **Save** (primaria), en ese orden. En Vue ambas se construyen en línea desde las claves de i18n `hikari::protocol.decline` y `hikari::theme.save`; en el espejo de Rust el par viene de la función pura `color_scheme_dialog_footer_spec`, para que las pruebas puedan fijar el orden y las variantes sin llegar al árbol renderizado.

`[D]` Dos cambios de nombre siguen el mismo patrón: la prop de Vue es `modelValue` donde Rust toma `open`; y cerrar es un canal en el lado de Rust —`on_open_change(bool)`— al que Decline, Save, la ✕, una pulsación en la superposición y Escape van todos a dar, mientras Vue emite `update:modelValue` desde todos ellos más un `confirm` aparte.

El marco de Rust se renderiza en su sitio en lugar de teletransportarse, así que un host que lo monte dentro de un contenedor recortado recortará la ventana; Vue se teletransporta al cuerpo. Es el mismo delta que documenta [Modal](./modal.md).

```hikari tsx
import { HColorSchemeDialog } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };

export default () => (
  <div style={frame}>
    <HColorSchemeDialog
      modelValue
      onUpdate:modelValue={() => {}}
      onConfirm={() => {}}
    />
  </div>
);
```

```hikari rust
use hikari_components::theme::ColorSchemeDialog;
rsx! {
    div { style: "width:420px",
        ColorSchemeDialog {
            open: true,
            show_name: false,
            theme_name: "Dusk".to_string(),
        }
    }
}
```

## Rellenos iniciales y qué lleva el borrador

Los rellenos iniciales son tablas de tokens simples (`ThemeSchemeTokens` en Vue, `SchemeTokens` en Rust) más los mapas de grupos de extensión. Dos tipos de slot son deliberadamente opcionales y se tratan como tales en ambos lados: los colores de contenido sobre sólido (`onSolidText`, `onSolidIcon`) y las tintas por tono (`onDanger`, `onSuccess`, `onWarning`, `onInfo`). Un relleno inicial que los omita vuelve a blanco (contenido) o al juicio propio del relleno (tintas) en lugar de dejar un valor obsoleto dentro del editor.

El borrador que produce un Save lleva `id`, `name`, un mapa opcional `nameI18n` por locale, las tablas de tokens oscura y clara, y —solo cuando hay grupos de extensión registrados— una tabla `groups` con los slots de cada grupo. El editor de Vue acuña el id como `custom-theme-${Date.now()}`; un host que necesite un id estable debería sobrescribirlo tras la confirmación.

`[D]` Esas props `initial*` no tienen contrapartida en Rust: el espejo toma en cambio los `dark`, `light` y `theme_name` **vivos**, más `show_name` y el selector desplegado. Un host que quiera el «lienzo en blanco en cada apertura» de Vue pasa props nuevas cuando voltea `open`.

```hikari tsx
import { HColorSchemeDialog } from "@celestia-island/hikari";

export default () => (
  <HColorSchemeDialog
    modelValue
    onUpdate:modelValue={() => {}}
    onConfirm={(theme) => { void theme.id; }}
  />
);
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | — | ✓ |
| `initialDark` | `Object as PropType<ThemeSchemeTokens>` | `undefined` | — |
| `initialLight` | `Object as PropType<ThemeSchemeTokens>` | `undefined` | — |
| `initialGroups` | `Object as PropType<ThemeTokenGroupModes>` | `undefined` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:modelValue` | `boolean` |
| `confirm` | `HCustomTheme` |

### Rust

**Propiedades** — `ColorSchemeDialog`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`, required there). |
| `mode` | `SchemeMode` | `SchemeMode::Dark` | Which palette the nested editor edits. |
| `dark` | `SchemeTokens` | `SchemeTokens::default()` | The live dark draft. |
| `light` | `SchemeTokens` | `SchemeTokens::default()` | The live light draft. |
| `theme_name` | `String` | `""` | The scheme name field value. |
| `show_name` | `bool` | `true` | Render the editor's built-in name input (Vue: `showName`). |
| `open_picker` | `Option<SchemeEditKey>` | `None` | The editor's currently disclosed picker. |
| `draft` | `CustomTheme` | `CustomTheme::default()` | The Save payload — the host-assembled draft snapshot (Vue: `getDraft()`; see the header delta). |
| `children` | `Element` | `(empty)` | Host extension-group panels for the nested editor. |
| `on_confirm` | `Option<EventHandler<CustomTheme>>` | `None` | Fired with the draft on Save, then the dialog asks to close (Vue: `confirm` + `update:modelValue(false)`). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the desired open state (Vue: `update:modelValue`) — Decline, Save, ✕, overlay click and Esc all funnel here as `false` through the modal's own close channel. |
| `on_token_change` | `Option<EventHandler<SchemeTokenEdit>>` | `None` | Every picker edit, forwarded to the editor (host-held draft). |
| `on_mode_change` | `Option<EventHandler<SchemeMode>>` | `None` | Mode tab press, forwarded. |
| `on_name_change` | `Option<EventHandler<String>>` | `None` | Name field input, forwarded. |
| `on_picker_open_change` | `Option<EventHandler<Option<SchemeEditKey>>>` | `None` | Picker disclosure press, forwarded. |

<!-- api:end -->

## Accesibilidad

- El modal es un `role="dialog"` con `aria-modal="true"` y el nombre **«Edit scheme»**, tomado del título, así que a un usuario de lector de pantalla se le dice en qué superficie ha aterrizado sin leer el formulario.
- La trampa de foco, la tecla Escape y la devolución de foco al cerrar son contrato del marco modal compartido (véase [Modal](./modal.md)); el marco de Rust incluye los atributos y `tabindex="-1"` pero **ni trampa ni gestión de foco**, así que un host solo de Rust coloca el foco y lo restaura él mismo.
- Las dos acciones del pie son botones reales con texto visible («Decline», «Save»), así que ninguna depende del nombre de un icono; Save es la variante primaria, que es también la pista visual del orden.
- El cuerpo es una región desplazable dentro del marco; un formulario largo de grupos de extensión sigue desplazándose dentro de la ventana en lugar de crecer más allá de la ventana del dispositivo. El espejo de Rust comparte el marco, así que lo mismo vale, pero los controles de despliegue dentro del editor son propios del host en ese lado.
- Los widgets de color de dentro son selectores etiquetados: cada muestra lleva un `aria-label` que combina el nombre del token y su valor (por ejemplo «Primary #000000»), y la tira de modo es un `radiogroup` con nombre («Editing palette»). Véanse los hechos por control en [ColorSchemeEditor](./color-scheme-editor.md).

## Componentes relacionados

- [ColorSchemeEditor](./color-scheme-editor.md) — el formulario de tokens que este diálogo enmarca, y el componente que montar cuando el host posee la ventana.
