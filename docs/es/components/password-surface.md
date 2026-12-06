---
title: PasswordSurface Superficie de contraseña
icon: lock-keyhole
component:
  layer: layer1
  group: text-inputs
  order: 130
  rust: PasswordSurface
---

# PasswordSurface Superficie de contraseña

`PasswordSurface` es el campo de contraseña en caja del crate de Rust: un amarradero de candado, una matriz de puntos, tres carriles de superposición (marcador de posición / pista de escrito / pista de todo seleccionado), el `<input>` enmascarado, un punto de fortaleza o un ojo de revelar opcionales, y un par de pistas bajo la caja para la retroalimentación de bloqueo de mayúsculas y de ancho completo. Es el motor de renderizado detrás del campo de contraseña, y cada pieza de estado que muestra es una prop que posee el host.

- Recurra a él cuando un formulario recoge un secreto y el host puede sostener el estado del campo él mismo: `value`, `visible` y el paquete `PasswordFeedback`.
- El envoltorio propio del campo, la etiqueta, la línea de error y la línea de pista no forman parte de esta superficie: un host que los necesite compone su propio cromo alrededor.
- Los ayudantes puros que se incluyen junto a él (`password_level`, `password_validation`, `password_candidates`) son útiles por sí solos, para una lista de comprobación o una lista de sugerencias, sin que se renderice ninguna superficie.

El código fuente en Vue de este componente se publica sin exportar del barrel del paquete, así que la página documenta solo la forma de Rust.

## Importación

```rust
use hikari_components::*;          // PasswordSurface, PasswordSize, PasswordTrailing, PasswordRevealTrigger
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, PasswordSurfaceProps
```

La forma en Rust es una función simple, `PasswordSurface(PasswordSurfaceProps { … })`. Dentro de `rsx!` toda prop puede omitirse: una prop omitida toma su valor predeterminado. Los ejemplos de abajo omiten las importaciones que la página acaba de mostrar.

## Tamaños, estados y pistas

`size` elige una de tres alturas de caja (`PasswordSize::Sm`, `Md` —el predeterminado— y `Lg`), `error` pinta la tinta de error, `disabled` y `readonly` llegan al elemento nativo, y `required` lo marca. Los carriles de superposición siguen al paquete `feedback`: un campo enfocado muestra su marcador de posición enfocado, un campo relleno que no está enfocado muestra la pista de escrito, y `caps_lock` / `full_width` levantan las dos líneas de pista bajo la caja.

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:16px;max-width:28rem",
        PasswordSurface {
            placeholder: Some("Password".to_string()),
            feedback: PasswordFeedback { focused: true, ..PasswordFeedback::default() },
        }
        PasswordSurface {
            value: "hunter2".to_string(),
            name: Some("password".to_string()),
            feedback: PasswordFeedback { caps_lock: true, ..PasswordFeedback::default() },
        }
        PasswordSurface {
            value: "hunter2".to_string(),
            feedback: PasswordFeedback { full_width: true, ..PasswordFeedback::default() },
        }
        PasswordSurface {
            size: PasswordSize::Lg,
            placeholder: Some("Too short".to_string()),
            error: true,
            required: true,
        }
        PasswordSurface {
            value: "hunter2".to_string(),
            disabled: true,
            placeholder: Some("Disabled".to_string()),
        }
    }
}
```

## Recursos finales y revelado

`trailing` decide qué se sitúa en el borde derecho: `PasswordTrailing::Eye` (el predeterminado) renderiza el ojo de revelar, `PasswordTrailing::Strength` renderiza el punto de semáforo con una información sobre herramientas, `PasswordTrailing::None` no renderiza ninguno. El punto solo aparece mientras el campo tiene un valor, y su nivel viene del `host_strength` del host cuando se da, si no del `password_level` incorporado.

La superficie nunca cambia el revelado por sí misma: una pulsación publica el estado solicitado mediante `on_visibility_change`, el host lo guarda en `visible`, y mientras `visible` está activo el ojo pasa al glifo tachado y pinta `data-revealing`. `reveal_trigger` dice si esa pulsación es un mantenimiento (`PasswordRevealTrigger::Hold`, el predeterminado) o una alternancia. Los glifos revelados son contenido del host (`reveal_content`), renderizados solo mientras `visible` está activo.

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:16px;max-width:28rem",
        PasswordSurface { value: "hunter2".to_string(), size: PasswordSize::Sm }
        PasswordSurface { value: "hunter2".to_string(), reveal_trigger: PasswordRevealTrigger::Toggle }
        PasswordSurface {
            value: "hunter2".to_string(),
            size: PasswordSize::Lg,
            visible: true,
            reveal_content: Some(rsx! { span { class: "host-reveal", "hunter2" } }),
        }
        PasswordSurface { value: "Password1".to_string(), trailing: PasswordTrailing::Strength }
        PasswordSurface { value: "Password1".to_string(), trailing: PasswordTrailing::Strength, size: PasswordSize::Sm }
        PasswordSurface { value: "Str0ng!Passw0rd".to_string(), trailing: PasswordTrailing::Strength, size: PasswordSize::Lg }
        PasswordSurface { value: "hunter2".to_string(), trailing: PasswordTrailing::None }
    }
}
```

## Slots y el contrato del valor

Los slots de quien llama conservan la precedencia de la forma de Vue: `prefix` gana sobre `prefix_icon`, y cualquiera de los dos reemplaza el candado incorporado; `suffix` gana sobre `suffix_icon`, y cualquiera de los dos retira el ojo o el punto incorporados. `class` y `style` recaen en la caja misma.

El valor se sanea a la salida. `on_value_change` recibe lo que el campo debería contener tras la edición: mientras `pending_clear` está definido, la contraseña guardada es solo un marcador de posición y escribir por encima conserva solo la nueva cola; un carácter de ancho completo (de uno en uno, como en el código fuente) se descarta y `on_feedback_change` lo informa como `full_width`.

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:16px;max-width:28rem",
        PasswordSurface {
            prefix: Some(rsx! { span { class: "host-prefix", "PIN" } }),
            placeholder: Some("PIN".to_string()),
            id: Some("pin".to_string()),
        }
        PasswordSurface {
            value: "hunter2".to_string(),
            suffix: Some(rsx! { span { class: "host-suffix", "suffix" } }),
        }
        PasswordSurface {
            value: "hunter2".to_string(),
            on_value_change: Some(EventHandler::new(|_value: String| {})),
            on_visibility_change: Some(EventHandler::new(|_visible: bool| {})),
            on_feedback_change: Some(EventHandler::new(|_feedback: PasswordFeedback| {})),
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**Propiedades** — `PasswordSurface`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `value` | `String` | `""` | The controlled value (Vue: `modelValue`). |
| `visible` | `bool` | `false` | The controlled reveal state (Vue: the internal `revealing` ref). |
| `feedback` | `PasswordFeedback` | `Default::default()` | The controlled transient flag bundle (focus, caps-lock, full-width, all-selected, pending-clear). |
| `placeholder` | `Option<String>` | `None` | Idle placeholder text (Vue: `placeholder`). |
| `disabled` | `bool` | `false` | — |
| `readonly` | `bool` | `false` | — |
| `required` | `bool` | `false` | — |
| `error` | `bool` | `false` | Error ink on the box (Vue: `error`; the message itself is HkInput's). |
| `name` | `Option<String>` | `None` | Native `name` attribute. |
| `autocomplete` | `Option<String>` | `None` | Native `autocomplete`; `None` renders Vue's browser default `"off"` (see &#91;D6&#93; — the runtime credential policy is the host's call). |
| `id` | `Option<String>` | `None` | The id the invisible input owns (Vue: `id`; no id is generated). |
| `size` | `PasswordSize` | `PasswordSize::Md` | — |
| `trailing` | `PasswordTrailing` | `PasswordTrailing::Eye` | — |
| `reveal_trigger` | `PasswordRevealTrigger` | `PasswordRevealTrigger::Hold` | Reveal interaction mode (hold / toggle). |
| `reveal_strategy` | `PasswordRevealStrategy` | `PasswordRevealStrategy::Filter` | What the reveal paints (Vue: `revealStrategy`, default `filter`). |
| `placeholder_variant` | `PasswordPlaceholderVariant` | `PasswordPlaceholderVariant::Marquee` | The placeholder's overflow strategy (Vue: `placeholderVariant`, shipped through `HkInput` on the password path). |
| `reveal_auto_hide_ms` | `u32` | `8000` | Toggle mode only (Vue: `revealAutoHideMs`, default 8000, `0` disables): the delay published through `on_auto_hide` when a toggle reveal is pressed. |
| `on_auto_hide` | `Option<EventHandler<Option<u32>>>` | `None` | The auto-hide INTENT: `Some(ms)` = hide the reveal after this delay, `None` = disarm. |
| `host_strength` | `Option<PasswordLevel>` | `None` | The host classifier's verdict (Vue: the `strengthEvaluator` prop, &#91;D5&#93;); `None` uses `password_level`. |
| `submit_on_enter` | `Option<EventHandler<()>>` | `None` | Submit intent on a modifier-free Enter (Vue: `submitOnEnter`). |
| `prefix` | `Option<Element>` | `None` | Prefix slot (Vue: `#prefix`); wins over `prefix_icon` and replaces the built-in lock. |
| `prefix_icon` | `Option<Element>` | `None` | Prefix icon slot (Vue: `#prefixIcon`). |
| `suffix` | `Option<Element>` | `None` | Suffix slot (Vue: `#suffix`); wins over `suffix_icon` and stands the built-in eye / strength dot down. |
| `suffix_icon` | `Option<Element>` | `None` | Suffix icon slot (Vue: `#suffixIcon`). |
| `reveal_content` | `Option<Element>` | `None` | The revealed glyphs, rendered while `visible` (the canvas replacement, &#91;D1&#93;). |
| `class` | `String` | `""` | Host class, appended to `.hk-pwd-box`. |
| `input_attrs` | `Vec<(String, String)>` | `[]` | Host attributes set on the invisible `<input class="hk-pwd-input">` by name, after the component's own — this is Vue's `{...restAttrs}` landing spot (`HkPasswordSurface.tsx`: the spread sits on the input, after `class="hk-pwd-input"`), and it is the element that must carry them: an `aria-label` on the box `div` names nothing, a textbox is named on the textbox. |
| `attrs` | `Vec<(String, String)>` | `[]` | Host attributes set on the BOX (`.hk-pwd-box`) — the mirror's own affordance for styling hooks that belong to the surface chrome (`data-*`, `title`). |
| `style` | `String` | `""` | Host style attribute on `.hk-pwd-box` (Vue: the fallthrough `style`). |
| `on_value_change` | `Option<EventHandler<String>>` | `None` | Vue: `update:modelValue`, emitted with the sanitized value. |
| `on_feedback_change` | `Option<EventHandler<PasswordFeedback>>` | `None` | The flag transitions the surface can derive itself (input / focus / blur): store the bundle and pass it back in. |
| `on_visibility_change` | `Option<EventHandler<bool>>` | `None` | The reveal intent (`true` = show, `false` = hide). |
| `on_clear` | `Option<EventHandler<()>>` | `None` | The blur-hint click: clear the value and focus the field. |
| `on_focus_request` | `Option<EventHandler<()>>` | `None` | A placeholder tap: focus the field (Vue calls `input.focus()`). |
| `on_focus` | `Option<EventHandler<FocusEvent>>` | `None` | Vue: the `focus` emit. |
| `on_blur` | `Option<EventHandler<FocusEvent>>` | `None` | Vue: the `blur` emit. |
| `on_keydown` | `Option<EventHandler<KeyboardEvent>>` | `None` | Vue: the `keydown` emit, forwarded after the Enter interception. |

<!-- api:end -->

## Notas

- La superficie no guarda nada. Todo indicador transitorio vive en el paquete `PasswordFeedback` (`focused`, `caps_lock`, `full_width`, `all_selected`, `pending_clear`): el componente deriva las transiciones de entrada, foco y desenfoque y las publica mediante `on_feedback_change`, y el host vuelve a pasar el paquete tal cual.
- La retroalimentación de bloqueo de mayúsculas y de todo seleccionado la observa el host: los eventos de teclado de los crates no llevan estado de modificadores y no hay API de selección, así que esos dos indicadores llegan a través de `feedback`.
- La matriz de puntos es un SVG estático en lugar de un canvas, así que no hay onda, ni animación de respiración, ni temblor por fotograma. Se pinta con `currentColor`.
- Los glifos revelados son el `reveal_content` del host; el elemento mismo nunca cambia el `input` nativo a `type="text"`.
- No hay escuchas a nivel de documento: un mantenimiento de revelado también termina en los propios bordes de suelta y salida de la caja, así que arrastrar fuera de la caja lo termina antes: nunca atascado, nunca visible más tiempo del pedido.
- El envío con Enter es `submit_on_enter` y solo se dispara con un Enter sin modificadores y fuera de una composición IME.
- Los ayudantes puros junto a la superficie merecen llamarse directamente: `password_level` (`Weak` / `Fair` / `Strong`), `password_rule_table` / `password_validation` (la primera regla fallida de un par contraseña / confirmación) y `password_candidates` (un generador de sugerencias determinista: la misma semilla da la misma lista).
- El código fuente en Vue de este componente se publica sin exportar del barrel del paquete, así que esta página no tiene pestaña de Vue.

## Accesibilidad

- La caja es un `<input type="password">` real con `autocomplete` (predeterminado `"off"`), `data-1p-ignore` y `data-lpignore` para que los gestores de contraseñas se aparten mientras el host posee el flujo.
- El ojo es un `<button type="button">` con un `aria-label` localizado que sigue al modo del disparador: «Show password» / «Hide password» para una alternancia, «Hold to show password» para un mantenimiento. Es operable con teclado con Espacio o Enter, y la repetición automática de la tecla mantenida se ignora.
- El punto de fortaleza lleva `role="img"` y un `aria-label` de la forma «Password strength: Fair»; la matriz de puntos misma es decoración `aria-hidden`.
- `placeholder` recurre al «Enter your password» del catálogo; un marcador de posición es una pista, no un nombre: dé al campo una etiqueta visible o programática propia.

## Componentes relacionados

- [Input](./input.md) — el campo de texto general: leyenda, pista, línea de error, modos textarea y numérico.
- [SearchInput](./search-input.md) — el campo de búsqueda desnudo, con su propio glifo inicial y recurso de limpiar.
- [NumberInput](./number-input.md) — el campo numérico en caja, con la columna de pasos.
