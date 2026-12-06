---
title: Editor de esquema de color
icon: paintbrush
component:
  layer: layer3
  group: window-desktop
  order: 653
  parent: theme-toggle
  vue: HkColorSchemeEditor
  rust: ColorSchemeEditor
---

# ColorSchemeEditor Editor de esquema de color

`HkColorSchemeEditor` es el cuerpo editable del formulario de esquema de color personalizado: un campo de nombre con traducciones por locale, una tira Dark / Light que elige qué paleta se está editando, las siete muestras de acento, y una sección «Extended colors» con los colores de contenido sobre marca y los grupos de tokens de extensión que haya registrado la aplicación. Pertenece al compuesto de conmutación de tema y es el formulario dentro de [ColorSchemeDialog](./color-scheme-dialog.md).

El editor edita los siete tokens de acento (`primary`, `secondary`, `accent`, `success`, `error`, `warning`, `info`) por modo; todos los demás tokens de superficie se **derivan** de ellos. Esa división es el punto: un esquema se escribe como una paleta, no como cuarenta colores independientes.

### Cuándo usarlo

- Móntelo dentro de [ColorSchemeDialog](./color-scheme-dialog.md) salvo que el host posea su propia ventana (una pestaña de ajustes, un cajón, un panel lateral), en cuyo caso este componente es el formulario entero.
- El cromo de la ventana, el ciclo de vida abrir → re-sembrar → guardar y la carga de `confirm` pertenecen a ese diálogo, no a este componente.
- El control de muestra mismo es [ColorPicker](./color-picker.md); la tira de modo es el `HkTabs` segmented de la biblioteca.

## Importación

```tsx
import { HkColorSchemeEditor, type HCustomTheme } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;                        // (nothing from the crate root)
use hikari_components::prelude::*;               // ColorSchemeEditorProps, rsx!, VNode
use hikari_components::theme::ColorSchemeEditor; // the component lives under `theme`
```

`ColorSchemeEditor(ColorSchemeEditorProps { … })` se declara en `hikari_components::theme`; la raíz del crate reexporta solo los nombres del proveedor de tema, y el prelude solo trae el tipo de props. Dentro de `rsx!` el `use` a nivel de bloque es la única grafía que funciona: la etiqueta desnuda informa de

```text
error[E0425]: cannot find function, tuple struct or tuple variant `ColorSchemeEditor` in this scope
```

y una forma con ruta como `theme::ColorSchemeEditor { … }` informa de `error: unexpected token`. Los tipos de valor siguen la misma regla: un host que construya tablas de tokens necesita `SchemeTokens`, `SchemeRgb` y `SchemeMode` en su propia lista de `use`, porque ninguno viene del prelude: nombrar `mode: SchemeMode::Light` sin importarlo da `error[E0433]: cannot find type` `SchemeMode` `in this scope`.

## Nombre, traducciones por locale y la tira de modo

`showName` (verdadero por defecto) renderiza el input de nombre incorporado etiquetado «Theme name» con el marcador de posición «Custom theme». Los hosts que posean el campo de nombre en otro sitio (una pestaña «básica» sobre el editor) pasan `showName: false` y empujan el valor por el `setThemeName()` expuesto; el borrador lo lleva igualmente.

El mapa de nombres por locale es un campo aparte: es un `Record<locale, string>` confirmado mientras el usuario escribe y espejado de vuelta por el componente de entrada localizada. El nombre base sigue siendo la reserva independiente del idioma; el mapa solo añade traducciones, y las entradas vacías se podan antes de que el borrador salga. La lista de idiomas vale por defecto el catálogo propio de hikari (`HK_LOCALE_CATALOG`); un host con un conmutador de idioma a nivel de aplicación pasa la misma lista que usa allí.

La tira de modo es un `radiogroup` segmented de Dark / Light y **no** conmuta el tema de la aplicación: elige qué paleta edita este formulario. Eso se dice en la pista bajo la tira, porque es fácil invitar a la confusión.

```hikari tsx
import { HkColorSchemeEditor } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const form: CSSProperties = { width: "420px" };

export default () => (
  <div style={form}>
    <HkColorSchemeEditor />
  </div>
);
```

```hikari rust
use hikari_components::theme::ColorSchemeEditor;
rsx! {
    div { style: "width:420px",
        ColorSchemeEditor { show_name: true }
    }
}
```

## Tokens de acento y la superficie derivada

Las siete muestras de acento van en una rejilla. Editar cualquiera de ellas vuelve a derivar los tokens de superficie para el modo actual: `background`, `surface`, `text`, `muted`, `border`, `focusedBorder`, `selectedBackground`, `selectedText` y `statusBarBackground`. La derivación es determinista y vive fuera del componente, así que la misma paleta produce siempre el mismo esquema.

Los dos colores de contenido sobre marca —`onSolidText` (texto sobre rellenos de marca) y `onSolidIcon` (iconos y formas como el pulgar de un conmutador)— los elige el usuario y nunca se derivan. Se renderizan como el **primer grupo** de la sección «Extended colors» en lugar de en la fila de acentos, que es una colocación deliberada: son colores de nicho, rara vez ajustados, que pertenecen con las demás paletas de extensión.

Las tintas por tono (`onDanger`, `onSuccess`, `onWarning`, `onInfo`) siguen una regla de la casa: blancas por defecto, negras solo cuando el relleno es lo bastante claro para necesitarlo, decidido una vez por `solidInk` y nunca por «el lado que gane el ratio WCAG». Una tinta guardada sobrevive mientras siga leyéndose sobre su relleno; cuando el contraste cae por debajo de 4.5 se sustituye por la tinta de la regla de la casa, porque una etiqueta ilegible no es una decisión de diseño.

`[D]` La matemática del color difiere por lado. Vue multiplica los canales sin redondear (`p.r * 0.27` sigue fraccionario hasta el texto de la cssvar); el espejo de Rust conserva canales `f64` por la misma razón y redondea solo en el límite del selector, en `SchemeRgb::as_rgb8`.

```hikari tsx
import { HkColorSchemeEditor } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const form: CSSProperties = { width: "420px" };

export default () => (
  <div style={form}>
    <HkColorSchemeEditor showName={false} initialName="Dusk" />
  </div>
);
```

```hikari rust
use hikari_components::theme::ColorSchemeEditor;
rsx! {
    div { style: "width:420px",
        ColorSchemeEditor { show_name: false, theme_name: "Dusk".to_string() }
    }
}
```

## Grupos de extensión

Cuando una aplicación registra grupos de tokens de extensión (`registerTokenGroup` / `registerTokenGroupConfig`), la sección renderiza un panel de expansión por grupo —uno por sección para los grupos subseccionados— con los slots dispuestos en una rejilla de 2–3 columnas. El control sigue al tipo del slot: selectores de color con matiz fijado que muestran nombres de color localizados completos, deslizadores con formato de unidad para slots numéricos, y tiras de pestañas segmentadas para slots de enum. El registro es reactivo, así que un grupo registrado después de que el editor renderizara por primera vez aparece sin remontar.

`[D]` El espejo de Rust no renderiza paneles de grupo: los deslizadores numéricos, las tiras de enum y el shell de expansión no tienen espejo allí todavía, así que el host renderiza sus propios paneles de extensión mediante el slot `children`, tras la rejilla de marca. Los ayudantes de matemática de color que Vue calcula en el componente se extraen como funciones puras en el lado de Rust —`scheme_editor_reset` para la re-siembra y `custom_theme_id` para el id del borrador— para que un host reutilice la derivación exacta en lugar de escribir una segunda copia.

`[D]` La revelación del selector es de un solo canal en el lado de Rust: `open_picker` es un `Option<SchemeEditKey>` y las pulsaciones salen por `on_picker_open_change`, así que hay un panel abierto a la vez. El selector de Vue posee una marca de abierto por instancia, así que varios pueden estar abiertos a la vez.

```hikari tsx
import { HkColorSchemeEditor } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const form: CSSProperties = { width: "420px" };

export default () => (
  <div style={form}>
    <HkColorSchemeEditor
      initialName="Dusk"
      localeOptions={[{ code: "en", label: "English" }, { code: "zh-Hans", label: "简体中文" }]}
    />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ColorSchemeEditor, SchemeMode};
rsx! {
    div { style: "width:420px",
        ColorSchemeEditor {
            mode: SchemeMode::Light,
            theme_name: "Dusk".to_string(),
            show_name: true,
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
| `initialDark` | `Object as PropType<ThemeSchemeTokens>` | `undefined` | — |
| `initialLight` | `Object as PropType<ThemeSchemeTokens>` | `undefined` | — |
| `initialGroups` | `Object as PropType<ThemeTokenGroupModes>` | `undefined` | — |
| `initialName` | `String` | `""` | — |
| `initialNameI18n` | `Object as PropType<Record<string, string>>` | `undefined` | — |
| `localeOptions` | `Array as PropType<HkLocaleOption[]>` | `() => HK_LOCALE_CATALOG.map((e) => ({ code: e.code, label: e.label }))` | — |
| `showName` | `Boolean` | `true` | — |

### Rust

**Propiedades** — `ColorSchemeEditor`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `mode` | `SchemeMode` | `SchemeMode::Dark` | Which palette the editor edits (Vue: `modeTab`, default dark) — controlled; see the header delta. |
| `dark` | `SchemeTokens` | `SchemeTokens::default()` | The live dark draft (host-held). |
| `light` | `SchemeTokens` | `SchemeTokens::default()` | The live light draft (host-held). |
| `theme_name` | `String` | `""` | The scheme name field value (Vue: `initialName` seeded `themeName`). |
| `show_name` | `bool` | `true` | Render the built-in name input (Vue: `showName`, default true). |
| `open_picker` | `Option<SchemeEditKey>` | `None` | The currently disclosed picker (single-channel disclosure; see the header delta). |
| `on_token_change` | `Option<EventHandler<SchemeTokenEdit>>` | `None` | Every picker edit (accent and on-solid alike). |
| `on_mode_change` | `Option<EventHandler<SchemeMode>>` | `None` | Mode tab press (Vue: `update:modelValue` on the segmented strip). |
| `on_name_change` | `Option<EventHandler<String>>` | `None` | Name field input (Vue: `update:modelValue` on `HInput`). |
| `on_picker_open_change` | `Option<EventHandler<Option<SchemeEditKey>>>` | `None` | Picker disclosure press (the trigger toggling a panel). |
| `children` | `Element` | `(empty)` | Host extension-group panels, rendered after the on-solid grid (Vue: one expansion panel per registered token group). |

<!-- api:end -->

## Accesibilidad

- Cada muestra es un botón etiquetado: el nombre accesible combina el nombre localizado del token y su valor (por ejemplo «Primary #000000»), y el botón es `aria-haspopup="dialog"` con `aria-expanded` siguiendo al panel del selector. Un host que renderice su propia rejilla de selector (el slot `children` de Rust) debe llevar los mismos nombres.
- La tira Dark / Light es un `radiogroup` con disparadores `role="radio"` que llevan `aria-checked` y un tabindex móvil: el peldaño activo es la parada de Tab del grupo, y el resto se alcanza con las teclas de flecha. El espejo de Rust nombra el grupo **«Editing palette»**; el nombre declara que esta tira edita, no conmuta la aplicación.
- El campo de nombre es un par `<label>` + `<input>` real, así que no necesita `aria-label` extra. El campo de nombre localizado es igualmente un input etiquetado con un menú de chips por idioma.
- La pista de modo bajo la tira es prosa visible, no una información sobre herramientas, así que la aclaración de «estas pestañas eligen qué paleta estás editando» está disponible para todos los usuarios, no solo al pasar por encima.
- Los slots numéricos y de enum de los grupos de extensión se etiquetan en el lado de Rust con un envoltorio de campo alrededor del control; el `HSlider` de Vue toma la etiqueta del slot como su `ariaLabel`. Ninguno se fía solo del pie visible.
- Los paneles de selector de Vue se cierran con una pulsación exterior y con Escape mediante su propio manejo; el espejo de Rust toma `open_picker` como prop e informa de las pulsaciones, así que el descarte es del host que lo cablea (la misma degradación que documentan los espejos de minimapa y de toast persistente).

## Componentes relacionados

- [ColorSchemeDialog](./color-scheme-dialog.md) — la ventana «Edit scheme» que enmarca este formulario y posee su ciclo de vida de guardado.
