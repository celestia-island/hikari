---
title: Localized Input Campo localizado
icon: case-upper
component:
  layer: layer2
  group: fields
  order: 120
  vue: HkLocalizedInput
  rust: LocalizedInput
---

# Localized Input Campo localizado

`HkLocalizedInput` es un editor de texto multilingüe de un solo campo: un input que edita **un idioma a la vez**, con un chip de idioma montado en el borde derecho que abre un selector de todos los idiomas que ofrece el catálogo. Las etiquetas del selector son los idiomas que ya tienen traducción; sus filas de añadir buscables son los que no la tienen.

- Recurra a él en cualquier editor de contenido donde una cadena tenga variantes por locale —un título de página, una etiqueta, una descripción larga— y un solo campo deba servirlas todas en lugar de una columna por idioma.
- `modelValue` es siempre **el texto del idioma que se está editando**; `translations` es el mapa entero. Los dos se mantienen sincronizados: cada pulsación escribe `modelValue` y además emite `update:translations` con el valor de ese idioma fusionado, así que un padre puede persistir borradores sin vigilar el desenfoque.
- Para una caja de texto de un solo locale use [HkInput](./input.md); si solo necesita un selector de idioma, eso es un select simple, no este componente.

## Importación

```tsx
import { HkLocalizedInput, type HkLocaleOption } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // LocalizedInput, LanguageOption, InputSize
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

La forma en Rust es una función simple, `LocalizedInput(LocalizedInputProps { … })`. Toda prop puede omitirse dentro de `rsx!`. `[D]` Dos diferencias estructurales: `translations` es un `Vec<(String, String)>` **con orden de inserción** en lugar de un objeto JS (un `HashMap` desordenaría tanto la lista de etiquetas como la reserva de borrado), y el ref local `editLang` de Vue es la prop controlada `edit_lang`: el espejo no guarda estado, así que cada cambio de idioma viaja por `on_language_change` y el host vuelve a escribir `edit_lang`.

## Un campo, muchos idiomas

El campo mismo es el `HkInput` espejado: un glifo `Languages` al principio, el texto centrado, y el borde derecho lleva el chip (un `Badge` primario con el autónimo del idioma y un cursor). El chip muestra solo la etiqueta —el código de locale aparece dentro del menú abierto como sufijo atenuado de cada etiqueta—, así que el ancho del campo nunca paga el código.

El selector es `HkAffixPicker` en modo múltiple/tags: una etiqueta por traducción rellenada, la etiqueta del idioma editado llevando el punto activo (una «Not set» en cursiva mientras sigue vacío), y una lista buscable de los idiomas que aún no están. Elegir un idioma compromete el texto actual, cambia el campo al texto guardado de ese idioma y vuelve a enfocar el input. El chip se deshabilita una vez que no queda nada que hacer: nada relleno, nada añadible, y ninguna otra etiqueta a la que cambiar.

```hikari tsx
import { HkLocalizedInput, type HkLocaleOption } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const locales: HkLocaleOption[] = [
  { code: "en", label: "English" },
  { code: "zh-Hans", label: "简体中文" },
  { code: "ja", label: "日本語" },
];

const text = ref("Publish changes");
const translations = ref<Record<string, string>>({ en: "Publish changes", "zh-Hans": "发布更改" });
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkLocalizedInput
      label="Action label"
      modelValue={text.value}
      sourceLang="en"
      translations={translations.value}
      localeOptions={locales}
      onUpdate:modelValue={(value: string) => { text.value = value; }}
      onUpdate:translations={(value: Record<string, string>) => { translations.value = value; }}
      onLanguagechange={() => {}}
    />
    <HkLocalizedInput
      label="Footnote"
      modelValue=""
      sourceLang="en"
      translations={{}}
      localeOptions={locales}
      placeholder="Add the footnote used under the summary"
      onUpdate:modelValue={() => {}}
      onUpdate:translations={() => {}}
      onLanguagechange={() => {}}
    />
  </div>
);
```

```hikari rust
let locales = vec![
    LanguageOption { code: "en".to_string(), label: "English".to_string(), ..Default::default() },
    LanguageOption { code: "zh-Hans".to_string(), label: "简体中文".to_string(), ..Default::default() },
    LanguageOption { code: "ja".to_string(), label: "日本語".to_string(), ..Default::default() },
];
let translations = vec![
    ("en".to_string(), "Publish changes".to_string()),
    ("zh-Hans".to_string(), "发布更改".to_string()),
];
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        LocalizedInput {
            model_value: "Publish changes".to_string(),
            source_lang: "en".to_string(),
            edit_lang: "en".to_string(),
            translations: translations,
            locale_options: locales.clone(),
            label: Some("Action label".to_string()),
        }
        LocalizedInput {
            model_value: String::new(),
            source_lang: "en".to_string(),
            edit_lang: "en".to_string(),
            locale_options: locales,
            label: Some("Footnote".to_string()),
            placeholder: "Add the footnote used under the summary".to_string(),
        }
    }
}
```

La tarjeta de Rust es un fotograma fijo; su chip lee la etiqueta del idioma de `edit_lang` y el selector no está abierto. El `locales.clone()` está ahí porque dos campos consumen la misma lista: el primer campo conserva su copia, el segundo toma lo que queda.

## Multilínea, tamaños y la reserva de borrado

`multiline` cambia el input base por un área de texto de crecimiento automático dentro del mismo cromo del chip, `rows` siembra su altura y `autoGrow` le deja estirarse con el contenido; `size` corre los pasos `sm` / `md` / `lg` del input base. `label` es la leyenda sobre la caja y `placeholder` el aviso dentro.

Borrar un idioma con la × de su etiqueta lo quita de `translations`; si era el idioma que se estaba editando, el campo pasa a una reserva —`sourceLang` cuando ese sigue teniendo traducción, si no el primero que quede, si no `sourceLang` mismo— y anuncia el cambio. Borrar cualquier otro idioma nunca mueve el campo. Los valores se guardan **recortados**: una traducción que se recorta a nada se poda del mapa, así que el mapa guardado y el campo nunca pueden discrepar por espacios en blanco.

```hikari tsx
import { HkLocalizedInput, type HkLocaleOption } from "@celestia-island/hikari";

const locales: HkLocaleOption[] = [
  { code: "en", label: "English", flag: "🇬🇧" },
  { code: "zh-Hans", label: "简体中文", flag: "🇨🇳" },
  { code: "ja", label: "日本語", flag: "🇯🇵" },
  { code: "de", label: "Deutsch", flag: "🇩🇪" },
];

export default () => (
  <div style={{ display: "grid", gap: "16px", maxWidth: "420px" }}>
    <HkLocalizedInput
      label="Summary"
      modelValue="A short paragraph shown above the feed."
      sourceLang="en"
      multiline
      autoGrow
      rows={4}
      size="md"
      translations={{
        en: "A short paragraph shown above the feed.",
        "zh-Hans": "显示在信息流上方的一段短文。",
        de: "",
      }}
      localeOptions={locales}
      onUpdate:modelValue={() => {}}
      onUpdate:translations={() => {}}
      onLanguagechange={() => {}}
    />
    <HkLocalizedInput
      label="Badge"
      modelValue="New"
      sourceLang="en"
      size="sm"
      disabled
      translations={{ en: "New", ja: "新着" }}
      localeOptions={locales}
      onUpdate:modelValue={() => {}}
      onUpdate:translations={() => {}}
      onLanguagechange={() => {}}
    />
  </div>
);
```

```hikari rust
let locales = vec![
    LanguageOption { code: "en".to_string(), label: "English".to_string(), flag: Some("🇬🇧".to_string()) },
    LanguageOption { code: "zh-Hans".to_string(), label: "简体中文".to_string(), flag: Some("🇨🇳".to_string()) },
    LanguageOption { code: "ja".to_string(), label: "日本語".to_string(), flag: Some("🇯🇵".to_string()) },
    LanguageOption { code: "de".to_string(), label: "Deutsch".to_string(), flag: Some("🇩🇪".to_string()) },
];
let mut de = String::new();
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        LocalizedInput {
            model_value: "A short paragraph shown above the feed.".to_string(),
            source_lang: "en".to_string(),
            edit_lang: "en".to_string(),
            multiline: true,
            auto_grow: true,
            rows: 4,
            translations: vec![
                ("en".to_string(), "A short paragraph shown above the feed.".to_string()),
                ("zh-Hans".to_string(), "显示在信息流上方的一段短文。".to_string()),
                ("de".to_string(), de.trim().to_string()),
            ],
            locale_options: locales.clone(),
            label: Some("Summary".to_string()),
        }
        LocalizedInput {
            model_value: "New".to_string(),
            source_lang: "en".to_string(),
            edit_lang: "en".to_string(),
            size: InputSize::Small,
            disabled: true,
            translations: vec![
                ("en".to_string(), "New".to_string()),
                ("ja".to_string(), "新着".to_string()),
            ],
            locale_options: locales,
            label: Some("Badge".to_string()),
        }
    }
}
```

Una clave `de` cuyo valor es la cadena vacía está en el mapa pero no es un idioma relleno, y por eso la lista de etiquetas lo ignora; es la misma regla `filledCodes` que usan ambos lados, y también por eso un idioma sin rellenar deja la lista en el momento en que el campo cambia de él: los valores vacíos nunca entran en el mapa escribiendo. El campo deshabilitado atenúa toda la fila y deshabilita el chip.

## Interacción

Los dos canales de Vue bastan para impulsar el editor: `update:modelValue` mueve el texto, `update:translations` lleva el mapa fusionado, y `languagechange` dice al host a qué idioma se movió el campo. La tarjeta de abajo muestra los tres.

```hikari tsx
import { HkLocalizedInput, type HkLocaleOption } from "@celestia-island/hikari";
import { ref } from "vue";

const locales: HkLocaleOption[] = [
  { code: "en", label: "English" },
  { code: "zh-Hans", label: "简体中文" },
  { code: "ja", label: "日本語" },
  { code: "de", label: "Deutsch" },
];

const text = ref("Save changes");
const map = ref<Record<string, string>>({ en: "Save changes" });
const lang = ref("en");

export default () => (
  <div style={{ display: "grid", gap: "12px", maxWidth: "420px" }}>
    <HkLocalizedInput
      label="Button label"
      modelValue={text.value}
      sourceLang="en"
      translations={map.value}
      localeOptions={locales}
      onUpdate:modelValue={(value: string) => { text.value = value; }}
      onUpdate:translations={(value: Record<string, string>) => { map.value = value; }}
      onLanguagechange={(code: string) => { lang.value = code; }}
    />
    <p style={{ margin: 0, fontSize: "12px" }}>
      Editing {lang.value} · {Object.keys(map.value).join(", ") || "no translations yet"}
    </p>
  </div>
);
```

`[D]` Los canales de Rust son las mismas tres escrituras (`oninput`, `on_translations_change`, `on_language_change`), más los pasos del selector `picker_open` / `picker_query` / `picker_anchor` y sus escritores: el espejo no puede poseer el estado del popup, así que lo posee el host. La × de etiqueta del espejo borra **de inmediato**: la × de Vue abre una confirmación `HkMessageBox` compartida cuyo botón Confirmar realiza el borrado, y esa guarda se omite aquí (`confirm_remove: false`) porque no existe ningún servicio de diálogo en este host. Un host que quiera la guarda interpone la suya en el borde de borrado.

Defecto del código fuente que conviene conocer: el espejo entrega `props.placeholder` al input base como `Some(...)` incondicionalmente, pero el marcador de posición de Vue vale por defecto la cadena vacía y el campo base trata una cadena real como un aviso de verdad. Un marcador de posición de Rust sin definir gana por lo tanto al copy propio del campo base en lugar de recurrir a él: la misma forma aparece en las reservas de marcador de posición localizadas en el resto de la familia.

## Accesibilidad

- El campo es el propio shell del input base: la leyenda es un `<label>` real cuando se pasa `label`, y el campo conserva el comportamiento de teclado del input base. El glifo inicial `Languages` es `aria-hidden` y no lleva alternativa textual: el chip es lo que nombra el idioma.
- El chip es un botón nombrado por las claves de i18n `hikari::localizedInput.chooseLanguage` («Choose editing language») en ambos lados (`components.hk.localizedInput.*` en el bundle del crate); el campo de búsqueda del selector se llama «Add language» y su estado vacío lee «No matching language».
- El texto primario de una etiqueta es la traducción actual de ese idioma, y su nombre accesible lleva el autónimo y el código de locale, así que un idioma sin rellenar se anuncia como «Not set» en lugar de desvanecerse.
- `[D]` La × de etiqueta de Vue abre una confirmación de `HkMessageBox`: la pulsación misma solo pregunta, y el Confirmar del diálogo es lo que borra. El espejo de Rust borra con esa pulsación sin ningún diálogo intermedio. No documente la guarda de confirmación para hosts de Rust, y aporte la suya si la pérdida es inaceptable.
- `[D]` El foco es trabajo del host en Rust: Vue suprime el mousedown del chip y vuelve a enfocar el campo tras una elección, y sigue los cambios de `sourceLang` con un watch; el espejo no hace ninguna de las dos cosas (ni handles de elemento que enfocar, ni estado local que vigilar), así que un host impulsa el borde de `sourceLang` con `localized_input_switch`.
- El popup del selector no monta ninguna región de desplazamiento propia y participa en el contexto de apilamiento compartido en Vue; en Rust hereda los deltas documentados del espejo del selector (sin transiciones de lista, sin banda de gestor de popups).

## Componentes relacionados

- [HkInput](./input.md) — el campo de texto de un solo locale que este envuelve.
- [HkFilePickerField](./file-picker-field.md) — otro campo que empareja un input con un recurso de chip y selector al final.
- [HkSliderField](./slider-field.md) — el patrón de fila en caja, para un valor en lugar de un texto.
- [HkTagInput](./tag-input.md) — cuando las entradas son varias cadenas de forma libre en lugar de una por idioma.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `sourceLang` | `String` | `"en"` | — |
| `translations` | `Object as PropType<Record<string, string>>` | `() => ({})` | — |
| `localeOptions` | `Array as PropType<HkLocaleOption[]>` | `() => []` | — |
| `multiline` | `Boolean` | `false` | — |
| `autoGrow` | `Boolean` | `false` | — |
| `rows` | `Number` | `3` | — |
| `label` | `String` | `undefined` | — |
| `placeholder` | `String` | `""` | — |
| `disabled` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:modelValue` | `string` |
| `update:translations` | `Record<string, string>` |
| `languagechange` | `string` |

### Rust

**Propiedades** — `LocalizedInput`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | The text of the language being edited (Vue: `modelValue`, ""). |
| `source_lang` | `String` | `"en".to_string()` | The app's source language — the field's first edit target and the erase fallback (Vue: `sourceLang`, default "en"). |
| `translations` | `Vec<(String, String)>` | `[]` | Per-language values, INSERTION-ORDERED (see the header prop mapping). |
| `locale_options` | `Vec<LanguageOption>` | `[]` | The app's locale catalog — the same list its language switcher uses (Vue: `localeOptions`). |
| `multiline` | `bool` | `false` | Render the editor as an auto-growing textarea (long-form translations) instead of a single-line input. |
| `auto_grow` | `bool` | `false` | Grow the multiline field with its content (multiline only). |
| `rows` | `u32` | `3` | Visible row count of the multiline field (Vue default 3). |
| `label` | `Option<String>` | `None` | — |
| `placeholder` | `String` | `""` | — |
| `disabled` | `bool` | `false` | — |
| `size` | `InputSize` | `InputSize::Medium` | Field size step (`basic::InputSize`, Vue <code>"sm" &#124; "md" &#124; "lg"</code>). |
| `edit_lang` | `String` | `"en".to_string()` | The language being edited (Vue's local `editLang` ref, seeded from `sourceLang`; the host owns moves — every switch rides `on_language_change`). |
| `picker_open` | `bool` | `false` | The picker popup's visibility (pass-through). |
| `picker_query` | `String` | `""` | The picker popup's live filter text (pass-through). |
| `picker_anchor` | `Option<PopoverAnchorRect>` | `None` | The chip rect to anchor the popup against (pass-through; `feedback::popover::anchor_rect_from_element_id` measures one by id). |
| `oninput` | `Option<EventHandler<String>>` | `None` | Fires with the edited language's new text (Vue: `update:modelValue`). |
| `on_translations_change` | `Option<EventHandler<Vec<(String, String)>>>` | `None` | Fires with the next translation map (Vue: `update:translations`). |
| `on_language_change` | `Option<EventHandler<String>>` | `None` | Fires after the edited language changed (switch or add — Vue: `languagechange`). |
| `on_picker_open_change` | `Option<EventHandler<bool>>` | `None` | The picker's open writer (pass-through). |
| `on_picker_query_change` | `Option<EventHandler<String>>` | `None` | The picker's filter writer (pass-through). |

<!-- api:end -->
