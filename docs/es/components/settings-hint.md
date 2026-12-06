---
title: Pista de ajustes
icon: lightbulb
component:
  layer: layer3
  group: onboarding-system
  order: 684
  parent: settings-dialog
  vue: HkSettingsHint
  rust: SettingsHint
---

# SettingsHint Pista de ajustes

`HkSettingsHint` es la pequeña línea de explicación atenuada bajo un control en un panel de ajustes: un único elemento `p`, la frase que un host metería de otro modo en la información sobre herramientas de una etiqueta o en un marcador de posición. Es la pieza del vocabulario de ajustes que lleva la explicación.

- Úsela para la consecuencia o la advertencia que no pertenece a la etiqueta del control y es demasiado larga para un atributo de pista: «Applies to every outgoing request», «Requires a workspace restart».
- No la use como canal de error: una pista es texto estático sin región viva ni rol de estado, así que un mensaje de validación pertenece a la superficie de error propia del campo, no aquí.
- Deliberadamente no es una información sobre herramientas ni un popover: no se abre nada, nada recibe hover, nada es enfocable.

## Importación

```tsx
import { HkSettingsHint } from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // SettingsHintProps, VNode, VText
use tairitsu_vdom::VElement;        // wrappers around the component call
```

`HkSettingsHint` se exporta del barrel de Vue como sí misma y como `HSettingsHint`. En el lado de Rust `SettingsHint` es un **miembro de `theme::`** y solo `SettingsHintProps` está en el prelude, así que la grafía directa falla.

- `use hikari_components::theme::SettingsHint;` + `rsx! { SettingsHint { … } }` → `error: could not find SettingsHint in this scope`: `rsx!` resuelve los bloques de componente contra el conjunto de props del prelude.
- `rsx! { theme::SettingsHint { … } }`, y la forma con alias `use hikari_components::theme as th;` + `th::SettingsHint` → `error: unexpected token` en el `::`; un bloque de componente toma un identificador desnudo.

La grafía compilable en esta página es la llamada: `hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps { … })` dentro de un ayudante que devuelve un `VNode`, incrustado como hijo `{expr}`.

## Una frase bajo un control

El componente toma una prop y solo una: `children`. Renderiza `<p class="hk-settings-hint">` con ese contenido dentro y nada más: ni `div` envoltorio, ni icono, ni nodo de región viva oculto.

La clase pone la línea en el tipo atenuado y más pequeño de la hoja. Algo más rico que una frase —un enlace, un ejemplo de código, un par de valores— sigue funcionando como hijos (el párrafo es contenido de flujo corriente).

```hikari tsx
import { HkSettingsHint } from "@celestia-island/hikari";

export default () => <HkSettingsHint>Applies to every outgoing request.</HkSettingsHint>;
```

```hikari rust
fn hint() -> VNode {
    let line = hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Applies to every outgoing request.",
        )),
    });
    tairitsu_vdom::VNode::Fragment(vec![line])
}
rsx! { div { {hint()} } }
```

Ambas tarjetas son el mismo párrafo único. En Vue el texto es el slot predeterminado; en el espejo es `children`, y por eso la tarjeta de Rust lo escribe como campo con nombre.

## Colocación: bajo un campo o bajo un bloque

Una pista pertenece inmediatamente después del control que explica, dentro del mismo bloque, para que el orden de lectura sea control → consecuencia. Cuando varias pistas se acumulan bajo una tirada de campos, la tirada suele querer un subbloque titulado (`SettingsSub`) en su lugar.

Colocar la pista *antes* del control es otra declaración: pasa a ser una frase de entrada para el bloque en lugar de una nota al pie del campo. Ambas son válidas; lo que no es válido es que la pista se convierta en el problema.

```hikari tsx
import { HkInput, HkSettingsHint, HkSettingsSub } from "@celestia-island/hikari";

export default () => (
  <HkSettingsSub title="Proxy">
    <HkInput label="Proxy host" modelValue="proxy.internal.example" />
    <HkSettingsHint>Leave blank to use the system proxy.</HkSettingsHint>
    <HkInput label="Bypass list" modelValue="localhost, 127.0.0.1" />
    <HkSettingsHint>Comma-separated hosts; wildcards are not supported.</HkSettingsHint>
  </HkSettingsSub>
);
```

```hikari rust
fn proxy_block() -> VNode {
    let first = hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Leave blank to use the system proxy.",
        )),
    });
    let second = hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Comma-separated hosts; wildcards are not supported.",
        )),
    });
    let proxy = hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
        title: Some("Proxy".to_string()),
        children: tairitsu_vdom::VNode::Fragment(vec![
            rsx! {
                Input {
                    label: Some("Proxy host".to_string()),
                    model_value: "proxy.internal.example".to_string(),
                }
            },
            first,
            rsx! {
                Input {
                    label: Some("Bypass list".to_string()),
                    model_value: "localhost, 127.0.0.1".to_string(),
                }
            },
            second,
        ]),
    });
    tairitsu_vdom::VNode::Fragment(vec![proxy])
}
rsx! { div { {proxy_block()} } }
```

El par se sienta en una tirada titulada, cada pista directamente bajo su propia etiqueta: el orden de lectura es lo importante. La tarjeta de Rust pasa las etiquetas por la prop `label` de `Input`, el mismo componente de campo que usa la forma TSX.

## Texto, tono y los deltas del espejo

La pista es intencionadamente monocroma. No hay prop de tono, ni gravedad, ni icono: el color atenuado de la hoja es la única señal, y la frase tiene que llevar el significado. Un host que necesite una advertencia debe usar otro componente.

`[D]` Dos diferencias documentadas respecto al lado de Vue. El espejo incluye un renderizador puro, `settings_hint_node(children)`, junto al componente para que un host construya la línea idéntica fuera del árbol, y lo expone.

```hikari tsx
import { HkSettingsHint } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkSettingsHint>Changing the transport restarts the workspace.</HkSettingsHint>
    <HkSettingsHint>
      Two sentences still fit: the first states the consequence, the second states the exception.
    </HkSettingsHint>
  </div>
);
```

```hikari rust
fn hints() -> VNode {
    let restart = hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Changing the transport restarts the workspace.",
        )),
    });
    let longer = hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Two sentences still fit: the first states the consequence, the second states the exception.",
        )),
    });
    tairitsu_vdom::VNode::Fragment(vec![restart, longer])
}
rsx! { div { {hints()} } }
```

Ambas tarjetas muestran las dos longitudes realistas: una cláusula y un par de frases. Algo más largo que eso se lee como prosa en el panel y probablemente pertenece a documentación a la que el panel enlace en su lugar.

<!-- api:start -->
## API

### Vue

### Rust

**Propiedades** — `SettingsHint`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## Accesibilidad

- La pista es un `<p>` sin rol, sin `aria-live` y sin enfoque. Se lee en orden de documento tras el control al que sigue, que es exactamente por lo que importa la colocación: una pista leída antes que su control.
- No está cableada al control como descripción: no hay relación `aria-describedby` ni convención de id. Un host que quiera que un lector de pantalla anuncie la explicación con el campo tiene que establecerla.
- Como el texto está atenuado solo por estilo, la frase sigue en el árbol de accesibilidad a plena potencia; atenuar es un tratamiento visual, no una decisión de exposición.
- No la use como canal de error ni de estado: no tiene región viva, así que un mensaje cambiado dentro no se anuncia. La respuesta de validación pertenece a la superficie de error propia del campo.
- El contrato de un solo contenido significa que un host no puede meter accidentalmente un `<button>` y esperar que se anuncie como acción: sería un botón dentro de un párrafo. Recurra a `SettingsSub` cuando el bloque necesite más.

## Componentes relacionados

- [SettingsDialog](./settings-dialog.md) — la ventana de ajustes cuyo panel anotan estas líneas, y el componente que registra la hoja de ajustes que da a una pista su tipo atenuado.
