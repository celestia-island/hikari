---
title: Grupo de ajustes
icon: square-library
component:
  layer: layer3
  group: onboarding-system
  order: 682
  parent: settings-dialog
  vue: HkSettingsGroup
  rust: SettingsGroup
---

# SettingsGroup Grupo de ajustes

`HkSettingsGroup` es la tarjeta en la que vive un conjunto de controles dentro de un panel de ajustes: un elemento `section` que lleva un `h3` de título opcional y después lo que quien llama ponga en él. Es uno de los tres componentes del vocabulario de ajustes, junto con `SettingsSub` y `SettingsHint`, y lo usa [SettingsDialog](./settings-dialog.md) y cualquier página que monte un cuerpo de ajustes directamente.

- Una tarjeta titulada en un panel de configuración, un panel de preferencias o el cuerpo de una página por sección. Una tarjeta por asunto («Network», «Appearance», «Notifications»), con los controles debajo.
- Para un subbloque etiquetado dentro de una tarjeta —«Proxy» bajo «Network»— recurra a `SettingsSub`; para la frase que explica un control, `SettingsHint`. Esas dos páginas no forman parte de este lote.
- El grupo es presentacional: no almacena nada, no lee contexto, no registra estilos propios, y puede anidarse dentro de cualquier cosa que acepte un bloque de nivel `div`.

## Importación

```tsx
import { HkSettingsGroup } from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*;   // SettingsGroupProps, VNode, VText
use tairitsu_vdom::VElement;          // wrappers around the component call
```

`HkSettingsGroup` se exporta del barrel de Vue con su nombre completo y con el alias `HSettingsGroup`. En el lado de Rust `SettingsGroup` es un **miembro de `theme::`**: el prelude publica `SettingsGroupProps` y nada más.

- `use hikari_components::theme::SettingsGroup;` + `rsx! { SettingsGroup { … } }` → `error: could not find SettingsGroup in this scope`: el bloque resuelve por el prelude, que solo tiene las props.
- `rsx! { theme::SettingsGroup { … } }` (o un alias `theme as th` seguido de `th::SettingsGroup`) → `error: unexpected token` en el `::`; un bloque toma un identificador desnudo, no una ruta.

La forma que compila es la ruta de llamada: `hikari_components::theme::SettingsGroup(hikari_components::theme::SettingsGroupProps { … })`, invocada en un ayudante que devuelve un `VNode`, y ese ayudante incrustado como hijo `{expr}`.

## Una tarjeta titulada

`title` es opcional. Cuando se define como una cadena **no vacía** la tarjeta renderiza un `h3.hk-settings-group-title` y después los hijos; cuando no está definido o está vacío no hay ningún nodo de encabezado.

Como el título es un `h3`, un panel de ajustes compuesto de grupos tiene un esquema de encabezados real en el tercer nivel, que es lo que permite a un usuario de lector de pantalla saltar entre asuntos en lugar de tabular por todo.

```hikari tsx
import { HkSettingsGroup } from "@celestia-island/hikari";

export default () => (
  <HkSettingsGroup title="Network">
    <p>Requests go through the proxy configured below.</p>
  </HkSettingsGroup>
);
```

```hikari rust
fn group() -> VNode {
    let card = hikari_components::theme::SettingsGroup(hikari_components::theme::SettingsGroupProps {
        title: Some("Network".to_string()),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Requests go through the proxy configured below."
        )),
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {group()} } }
```

Ambas tarjetas son la misma `section` con el mismo `h3` y un párrafo dentro. El lado de Rust escribe el hijo como `children:` porque un slot de tairitsu es un `Element`, no una lista de hijos.

## Una tarjeta sin título

Dejar `title` sin definir (o pasar una cadena vacía) descarta el encabezado y conserva el marco. Es la forma que usar cuando el panel circundante ya llevaba el título de la sección: un diálogo cuya sección activa ya se nombra en el raíl no necesita repetir el asunto.

Los casos de cadena vacía y sin definir dan el mismo resultado en ambas implementaciones: Vue comprueba la veracidad del título al decidir si renderiza el `h3`, y el espejo filtra por `!text.is_empty()`.

```hikari tsx
import { HkSettingsGroup, HkSettingsSub } from "@celestia-island/hikari";

export default () => (
  <HkSettingsGroup>
    <p>Untitled: the pane's own heading already names this section.</p>
    <HkSettingsSub title="Proxy">
      <p>A titled block still gets its h4 inside an untitled card.</p>
    </HkSettingsSub>
  </HkSettingsGroup>
);
```

```hikari rust
fn untitled_group() -> VNode {
    let inner = hikari_components::theme::SettingsSub(
        hikari_components::theme::SettingsSubProps {
            title: Some("Proxy".to_string()),
            children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                "A titled block still gets its h4 inside an untitled card.",
            )),
        },
    );
    let card = hikari_components::theme::SettingsGroup(hikari_components::theme::SettingsGroupProps {
        title: None,
        children: tairitsu_vdom::VNode::Fragment(vec![
            tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                "Untitled: the pane's own heading already names this section.",
            )),
            inner,
        ]),
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {untitled_group()} } }
```

El anidamiento muestra la jerarquía prevista: una tarjeta sin título con texto de cuerpo más un subbloque titulado. El envoltorio de fragmento es como el espejo apila dos hermanos, ya que `children` es un único `Element`.

## Composición en un panel y los deltas del espejo

El grupo es de lo que está hecho el panel de ajustes. Un panel práctico dice: una tarjeta por asunto, cada una con una frase de entrada corta, los controles, y las líneas `SettingsHint` bajo los controles que las necesiten.

`[D]` El espejo difiere de Vue en tres formas pequeñas y documentadas. Hay un renderizador puro, `settings_group_node(title, children)`, exportado junto al componente para que un host construya el nodo idéntico fuera del árbol.

```hikari tsx
import { HkSettingsGroup, HkSettingsSub, HkSettingsHint } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkSettingsGroup title="Network">
      <p>Requests go through the proxy below.</p>
      <HkSettingsSub title="Proxy">
        <p>Host and port of the HTTP proxy.</p>
      </HkSettingsSub>
      <HkSettingsHint>Applies to every outgoing request.</HkSettingsHint>
    </HkSettingsGroup>
    <HkSettingsGroup title="Appearance">
      <p>Theme and density follow the workspace defaults.</p>
    </HkSettingsGroup>
  </div>
);
```

```hikari rust
fn pane() -> VNode {
    let network = hikari_components::theme::SettingsGroup(
        hikari_components::theme::SettingsGroupProps {
            title: Some("Network".to_string()),
            children: tairitsu_vdom::VNode::Fragment(vec![
                tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                    "Requests go through the proxy below.",
                )),
                hikari_components::theme::SettingsSub(
                    hikari_components::theme::SettingsSubProps {
                        title: Some("Proxy".to_string()),
                        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                            "Host and port of the HTTP proxy.",
                        )),
                    },
                ),
                hikari_components::theme::SettingsHint(
                    hikari_components::theme::SettingsHintProps {
                        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                            "Applies to every outgoing request.",
                        )),
                    },
                ),
            ]),
        },
    );
    let appearance = hikari_components::theme::SettingsGroup(
        hikari_components::theme::SettingsGroupProps {
            title: Some("Appearance".to_string()),
            children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                "Theme and density follow the workspace defaults.",
            )),
        },
    );
    tairitsu_vdom::VNode::Fragment(vec![network, appearance])
}
rsx! { div { {pane()} } }
```

Dos tarjetas en el orden en que las presentaría un raíl, la primera con un subbloque y una pista. Quite las llamadas a `SettingsSub` y `SettingsHint` y sigue teniendo dos tarjetas válidas: el vocabulario es componible.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `title` | `String` | `undefined` | — |

### Rust

**Propiedades** — `SettingsGroup`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `title` | `Option<String>` | `None` | — |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## Accesibilidad

- La tarjeta es una `<section>` real con un encabezado `<h3>`, así que un panel de ajustes construido con grupos tiene estructura navegable en lugar de una pared de filas. Una tarjeta sin título no tiene encabezado, lo que también significa que no contribuye al esquema.
- El texto del encabezado viene tal cual de `title`, y no hay ningún otro nombre accesible en la sección, así que el título es lo que un lector de pantalla anuncia para la región. Traducirlo es trabajo del host.
- El componente no añade rol, referente ni parada de tabulación propia: es un bloque simple, y todo lo alcanzable dentro de él viene de los hijos (`SettingsSub` continúa el esquema en `h4`).
- Como la tarjeta no lleva superficie interactiva, no hay nada que enfocar ni nada que anunciar como ocupado, expandido o deshabilitado: un host que necesite esos estados coloca el control, no la tarjeta.
- El estilo `.hk-settings-group*` llega con la hoja de ajustes, así que un grupo montado fuera de una superficie de ajustes parece una `section` sin estilo: conviene saberlo antes de juzgar el aspecto de un ejemplo.

## Componentes relacionados

- [SettingsDialog](./settings-dialog.md) — la ventana y el raíl que alojan estas tarjetas, y el componente que entrega la hoja de ajustes de la que dependen las clases de la tarjeta.
