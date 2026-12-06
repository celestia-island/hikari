---
title: Subbloque de ajustes
icon: folder-dot
component:
  layer: layer3
  group: onboarding-system
  order: 683
  parent: settings-dialog
  vue: HkSettingsSub
  rust: SettingsSub
---

# SettingsSub Subbloque de ajustes

`HkSettingsSub` es un subbloque titulado dentro de una tarjeta de ajustes: un `div` con un `h4` de encabezado opcional seguido de los controles que pertenezcan a ese subasunto. Se sienta un nivel por debajo de `HkSettingsGroup`.

- Úselo cuando una tarjeta contenga de verdad dos grupos de controles con etiquetas distintas. Si nada distingue las dos tiradas, los párrafos simples dentro de la tarjeta bastan y un encabezado extra solo alarga el esquema.
- No es una tarjeta: no dibuja marco propio en la hoja de ajustes, así que un subbloque anidado dentro de una tarjeta se lee como un bloque de esa tarjeta en lugar de como una segunda caja.
- Las piezas que lo completan son `SettingsGroup` para la tarjeta y `SettingsHint` para la línea explicativa; sus páginas no forman parte de este lote, use los nombres cortos.

## Importación

```tsx
import { HkSettingsSub } from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // SettingsSubProps, VNode, VText
use tairitsu_vdom::VElement;        // wrappers around the component call
```

`HkSettingsSub` está en el barrel de Vue como sí mismo y como `HSettingsSub`. En el lado de Rust `SettingsSub` es un **miembro de `theme::`**: solo `SettingsSubProps` está en el prelude. Compiladas contra este árbol, las grafías naturales fallan:

- `use hikari_components::theme::SettingsSub;` + `rsx! { SettingsSub { … } }` → `error: could not find SettingsSub in this scope`; el bloque de componente resuelve contra el conjunto de props del prelude.
- `rsx! { theme::SettingsSub { … } }`, o un alias de módulo más `th::SettingsSub` → `error: unexpected token` en el `::`; los bloques solo aceptan un identificador desnudo.

La forma que funciona es la llamada con la ruta completa: `hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps { … })` en un ayudante que devuelve un `VNode`, incrustado como hijos `{expr}`.

## Un subbloque titulado

`title` es opcional y el bloque siempre se renderiza. Con un título no vacío el componente emite un `h4.hk-settings-sub-title` y después los hijos; con el título sin definir o vacío no hay encabezado.

El nivel de encabezado es el punto del componente. Un panel de ajustes compuesto como `SettingsGroup` (`h3`) → `SettingsSub` (`h4`) da a la tecnología de asistencia un esquema de dos niveles bajo el título propio del diálogo.

```hikari tsx
import { HkSettingsSub } from "@celestia-island/hikari";

export default () => (
  <HkSettingsSub title="Proxy">
    <p>Host and port of the HTTP proxy.</p>
    <p>Credentials are stored with the workspace, not in this form.</p>
  </HkSettingsSub>
);
```

```hikari rust
fn sub_block() -> VNode {
    let block = hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
        title: Some("Proxy".to_string()),
        children: tairitsu_vdom::VNode::Fragment(vec![
            tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                "Host and port of the HTTP proxy.",
            )),
            tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                "Credentials are stored with the workspace, not in this form.",
            )),
        ]),
    });
    tairitsu_vdom::VNode::Fragment(vec![block])
}
rsx! { div { {sub_block()} } }
```

La tarjeta de Rust apila sus dos párrafos en un `VNode::Fragment` porque `children` es un único `Element`, no una lista. La tarjeta de Vue los pasa como hijos ordinarios.

## Anidamiento dentro de una tarjeta

El uso normal es un subbloque dentro de un grupo, y la combinación es el aspecto de una tarjeta de ajustes real: una frase de entrada, los controles generales, y después una tirada titulada por faceta, cada una con su propia pista.

Un subbloque también es utilizable por sí solo en una superficie que no sea de ajustes, porque solo es un `div` más un `h4` opcional. Así es como un panel de preferencias incrustado en otra página puede obtener igualmente una subdivisión titulada.

```hikari tsx
import { HkSettingsGroup, HkSettingsSub, HkSettingsHint } from "@celestia-island/hikari";

export default () => (
  <HkSettingsGroup title="Network">
    <p>Requests leave this workspace through one transport.</p>
    <HkSettingsSub title="Proxy">
      <p>Host and port of the HTTP proxy.</p>
      <HkSettingsHint>Applies to every outgoing request.</HkSettingsHint>
    </HkSettingsSub>
    <HkSettingsSub title="Certificates">
      <p>A pinned certificate replaces the system trust store.</p>
    </HkSettingsSub>
  </HkSettingsGroup>
);
```

```hikari rust
fn network_card() -> VNode {
    let hint = hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Applies to every outgoing request.",
        )),
    });
    let proxy = hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
        title: Some("Proxy".to_string()),
        children: tairitsu_vdom::VNode::Fragment(vec![
            tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new("Host and port of the HTTP proxy.")),
            hint,
        ]),
    });
    let certs = hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
        title: Some("Certificates".to_string()),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "A pinned certificate replaces the system trust store.",
        )),
    });
    let card = hikari_components::theme::SettingsGroup(hikari_components::theme::SettingsGroupProps {
        title: Some("Network".to_string()),
        children: tairitsu_vdom::VNode::Fragment(vec![
            tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                "Requests leave this workspace through one transport.",
            )),
            proxy,
            certs,
        ]),
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {network_card()} } }
```

Dos facetas bajo un asunto, una de ellas con una pista: el par h3/h4 del esquema es aquello entre lo que salta un lector. El lado de Rust construye de abajo arriba por legibilidad; el árbol renderizado es el mismo.

## Bloques desnudos y los deltas del espejo

Sin título el subbloque sigue emitiendo su envoltorio `div.hk-settings-sub`, que es lo que un host debería usar cuando quiera el espaciado de subbloque de la hoja sin una etiqueta visible: una tirada de campos que necesita solo la separación.

`[D]` El espejo expone `settings_sub_node(title, children)` como renderizador puro junto al componente, para que un host construya el bloque idéntico fuera del árbol. Tampoco lleva hoja de estilos: las reglas `.hk-settings-sub*` llegan con la hoja de ajustes.

```hikari tsx
import { HkSettingsSub } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkSettingsSub>
      <p>Untitled: the wrapper and its spacing survive, the heading does not.</p>
    </HkSettingsSub>
    <HkSettingsSub title="">
      <p>An empty title is treated the same way — no heading node.</p>
    </HkSettingsSub>
  </div>
);
```

```hikari rust
fn bare_blocks() -> VNode {
    let plain = hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
        title: None,
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Untitled: the wrapper and its spacing survive, the heading does not.",
        )),
    });
    let empty = hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
        title: Some(String::new()),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "An empty title is treated the same way — no heading node.",
        )),
    });
    tairitsu_vdom::VNode::Fragment(vec![plain, empty])
}
rsx! { div { {bare_blocks()} } }
```

Ambas tarjetas muestran que «sin definir» y «cadena vacía» colapsan al mismo renderizado, lo que importa a un host que interpola un título desde una variable: nunca tiene que tratar `""` como caso especial.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `title` | `String` | `undefined` | — |

### Rust

**Propiedades** — `SettingsSub`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `title` | `Option<String>` | `None` | — |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## Accesibilidad

- Con un título el bloque renderiza un `h4` real, un nivel por debajo del `h3` de la tarjeta, así que el panel tiene un esquema genuino de dos niveles. Sin título no hay ningún encabezado: el bloque entonces no aporta nada al esquema.
- El texto del encabezado es la cadena `title` tal cual; nada lo localiza, así que una interfaz traducida tiene que traducir en el host.
- El componente no añade rol, referente ni parada de tabulación. Todo lo enfocable de dentro viene de los hijos, y el bloque mismo nunca toma el foco, no anuncia estado de ocupado ni interfiere con lo de alrededor.
- Como el envoltorio es un `div`, un subbloque no es un referente: un lector de pantalla no puede saltar a él como región. El encabezado es el único asidero de navegación, que es la razón para definirlo cuando la tirada tiene un asunto.
- El estilo `.hk-settings-sub*` llega con la hoja de ajustes y no con este componente, así que un subbloque fuera de una superficie de ajustes se renderiza como marcado sin estilo: primero la estructura, el vestido solo en una superficie de ajustes.

## Componentes relacionados

- [SettingsDialog](./settings-dialog.md) — la ventana cuyo panel llenan estos bloques, y el componente que trae la hoja de ajustes de la que dependen las clases del bloque.
