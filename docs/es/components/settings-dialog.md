---
title: Diálogo de ajustes
icon: settings
component:
  layer: layer3
  group: onboarding-system
  order: 680
  vue: HkSettingsDialog
  rust: SettingsDialog
---

# SettingsDialog Diálogo de ajustes

`HkSettingsDialog` es la ventana de ajustes clásica: un [Modal](./modal.md) cuyo cuerpo es un raíl izquierdo de entradas de sección y un panel derecho que muestra el contenido de la sección activa, con una altura de marco estable para que la barra de desplazamiento propia del modal nunca compita con la del panel. Es un envoltorio fino sobre `SettingsBody`: el cuerpo es montable en una página, el diálogo es el mismo cuerpo dentro de una ventana. Las dos primitivas de contenido que van en un panel son `SettingsGroup` y `SettingsSub`, con `SettingsHint` para la línea de explicación atenuada bajo un control.

- Recurra a él cuando la configuración tenga más de una sección y el usuario necesite moverse entre ellas sin perder la página de debajo. Un formulario único es un modal simple; una *superficie* de ajustes es esto.
- Por debajo de 768px el mismo shell se voltea a una tira superior de pestañas de sección sobre el panel; un host que quiera una **página** de ajustes en teléfonos renderiza `SettingsBody` en su propia ruta y nunca monta este diálogo allí.
- El espejo de Rust es un componente de `theme::`: `SettingsDialog`, `SettingsBody`, `SettingsGroup`, `SettingsSub` y `SettingsHint` son todos miembros de `hikari_components::theme`, y la sección de importación detalla exactamente qué cuesta eso en un fence.

## Importación

```tsx
import {
  HkSettingsDialog,
  HkSettingsBody,
  HkSettingsGroup,
  HkSettingsSub,
  HkSettingsHint,
  type HkSettingsSection,
} from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // SettingsDialogProps, SettingsSection, SettingsBodyProps, SettingsGroupProps
use tairitsu_vdom::{VElement, VNode, VText}; // wrappers, fragments and text nodes
```

El barrel de Vue exporta toda la familia y la forma `HkSettingsSection`. El lado de Rust es donde importa la grafía: los nombres en el prelude son los tipos de **props** (`SettingsDialogProps`, `SettingsBodyProps`, `SettingsGroupProps`, …), mientras los componentes mismos viven en `theme::` y solo son alcanzables por ruta plenamente cualificada. Compilando las alternativas contra este árbol:

- `rsx! { SettingsDialog { … } }` tras `use hikari_components::theme::SettingsDialog;` → `error: could not find SettingsDialog in this scope`; la macro resuelve los bloques de componente por el prelude, que publica `SettingsDialogProps` y nada llamado `SettingsDialog`.
- `rsx! { theme::SettingsDialog { … } }` y `use hikari_components::theme as th;` + `th::SettingsDialog` → `error: unexpected token` en el `::`; los bloques toman identificadores desnudos.
- Un `use` posterior no puede ganar al `use hikari_components::*;` general con el que abre todo ejemplo, así que ningún alias ni reimportación lo arregla.

La forma compilable es la llamada: `hikari_components::theme::SettingsDialog(hikari_components::theme::SettingsDialogProps { … })`, invocada dentro de un ayudante que devuelve un `VNode`, con el ayudante incrustado como hijo `{expr}` de un elemento. `SettingsSection` es una estructura de datos simple en la reexportación de la raíz del crate y no necesita ruta.

## La ventana, el raíl y la altura del marco

`open` es controlado con un valor predeterminado `false` y renderiza un vnode vacío mientras está cerrado; la ✕ y la pulsación en la superposición vuelven por `on_open_change(false)`. `width` vale por defecto el estándar de ajustes `58rem`, y `height` describe el **shell estable** dentro del que se desplaza el panel: su `calc(70vh - 6.5rem)` predeterminado cuenta una barra de título más rellenos, y el diálogo la escribe como la propiedad personalizada `--hk-settings-height` en la raíz del cuerpo. Como la altura del marco es estable, el desplazador del cuerpo del modal se queda ocioso y el panel es la única barra de desplazamiento.

`sections` es el raíl, en orden: cada entrada tiene un `key` (también la identidad por la que se rastrea la sección activa), una `label`, un `icon` opcional y una marca `disabled`. El valor predeterminado de aterrizaje es la **primera** sección usable, nunca una deshabilitada, y una clave deshabilitada o desconocida nunca se activa: un enlace profundo a un panel bloqueado aterriza en la primera sección usable en lugar de abrir uno muerto. El contenido del panel es un slot: Vue renderiza `slots[activeKey]`, así que el host aporta un renderizador por clave de sección; el espejo de Rust toma un solo elemento `children` y el host lo cambia, porque la clave activa es una prop controlada allí.

```hikari rust
fn settings_window() -> VNode {
    let sections = vec![
        hikari_components::theme::SettingsSection {
            key: "appearance".to_string(),
            label: "Appearance".to_string(),
            ..Default::default()
        },
        hikari_components::theme::SettingsSection {
            key: "network".to_string(),
            label: "Network".to_string(),
            ..Default::default()
        },
        hikari_components::theme::SettingsSection {
            key: "tokens".to_string(),
            label: "Access tokens".to_string(),
            disabled: true,
            ..Default::default()
        },
    ];
    let dialog = hikari_components::theme::SettingsDialog(hikari_components::theme::SettingsDialogProps {
        open: true,
        title: "Settings".to_string(),
        sections,
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new("Appearance controls")),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![dialog])
}
rsx! { div { {settings_window()} } }
```

```hikari tsx
import { HkSettingsDialog, type HkSettingsSection } from "@celestia-island/hikari";
import { ref } from "vue";

const sections: HkSettingsSection[] = [
  { key: "appearance", label: "Appearance" },
  { key: "network", label: "Network" },
  { key: "tokens", label: "Access tokens", disabled: true },
];
const section = ref("network");

export default () => (
  <HkSettingsDialog
    modelValue
    title="Settings"
    width="58rem"
    sections={sections}
    section={section.value}
    navLabel="Settings sections"
    onUpdate:modelValue={() => {}}
    onUpdate:section={(key: string) => { section.value = key; }}
    v-slots={{
      appearance: () => <p>Language, theme and density.</p>,
      network: () => <p>Proxy host and port.</p>,
      tokens: () => <p>Locked until the workspace is verified.</p>,
    }}
  />
);
```

Sin `section` enlazada, el espejo resuelve la clave activa en cada renderizado: `appearance` aquí, porque `tokens` está deshabilitada y `network` es solo la segunda. La entrada deshabilitada sigue renderizándose en el raíl, con `disabled` y `aria-disabled`, y su pulsación es un no-op.

## Estado de sección, la tira de teléfono y los deltas

La selección es controlada mediante `section` + `on_section_change` en el espejo y `v-model:section` en Vue. Una pulsación del raíl emite la clave y el host la vuelve a escribir; la guarda se aplica en ambos lados, así que una entrada deshabilitada no puede seleccionarse ni con una pulsación que se colara por el botón. Desenlazar la clave es el modo de «estado interno» en Vue; en el espejo una `section` sin enlazar simplemente se vuelve a resolver a la primera clave usable en cada renderizado.

`phone` es la rama de disposición del shell. Vue la deriva de `useBreakpoint` (`window.innerWidth < 768`) y la voltea en vivo al redimensionar; el espejo no tiene gancho de punto de ruptura y toma la respuesta del host: `settings_phone_layout(viewport_width)` es la regla pura que llamar. En un teléfono el raíl de escritorio pasa a una tira superior y la raíz gana un atributo `data-phone`, que es sobre el que va la disposición de columnas de la hoja; en escritorio el atributo falta del todo.

`[D]` Las diferencias del espejo, todas aguas abajo de «sin estado por instancia, sin temporizadores» en esta ola: no hay espejo de `HkScrollContainer`, así que el raíl y el panel llevan el ritmo de ventana de la hoja en línea y se desplazan con la barra nativa; el cambio de panel corta en duro en lugar de morfar (sin `HkTransitionContainer`), y el panel no reinicia su propio desplazamiento al cambiar; la tira de teléfono es una banda de botones centrada simple porque `HTabs` no tiene espejo; y un solo elemento `children` sustituye el canal de slot por sección de Vue. El diálogo mismo mantiene la misma delegación: el título, `width` y `contentClass="hk-settings-host"` se entregan al `Modal` espejado.

```hikari rust
fn settings_window_phone() -> VNode {
    let sections = vec![
        hikari_components::theme::SettingsSection {
            key: "general".to_string(),
            label: "General".to_string(),
            ..Default::default()
        },
        hikari_components::theme::SettingsSection {
            key: "network".to_string(),
            label: "Network".to_string(),
            ..Default::default()
        },
    ];
    let dialog = hikari_components::theme::SettingsDialog(hikari_components::theme::SettingsDialogProps {
        open: true,
        title: "Settings".to_string(),
        sections,
        section: Some("network".to_string()),
        nav_label: Some("Settings sections".to_string()),
        phone: true,
        height: "calc(100vh - 4rem)".to_string(),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new("Network controls")),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![dialog])
}
rsx! { div { {settings_window_phone()} } }
```

```hikari tsx
import { HkSettingsDialog, HkSettingsGroup, HkSettingsSub, HkSettingsHint, type HkSettingsSection } from "@celestia-island/hikari";

const sections: HkSettingsSection[] = [
  { key: "network", label: "Network" },
  { key: "appearance", label: "Appearance" },
];

export default () => (
  <HkSettingsDialog
    modelValue
    title="Settings"
    height="calc(70vh - 6.5rem)"
    sections={sections}
    section="network"
    navLabel="Settings sections"
    onUpdate:modelValue={() => {}}
    onUpdate:section={() => {}}
    v-slots={{
      network: () => (
        <HkSettingsGroup title="Network">
          <p>Requests leave this workspace through one transport.</p>
          <HkSettingsSub title="Proxy">
            <HkSettingsHint>Applies to every outgoing request.</HkSettingsHint>
          </HkSettingsSub>
        </HkSettingsGroup>
      ),
      appearance: () => <p>Language, theme and density.</p>,
    }}
  />
);
```

La tarjeta de teléfono fija la sección en `network` (una clave enlazada y usable, así que gana sobre el valor predeterminado de primera usable), nombra la navegación para la tecnología de asistencia, y pide un shell más alto. Nada más del diálogo cambia: la rama es una decisión del host, no una consulta de medios.

## Primitivas de contenido: Group, Sub y Hint

Los tres componentes del vocabulario son deliberadamente simples: `SettingsGroup` es una `section` con un `h3` de título opcional y es la tarjeta en la que vive un conjunto de controles; `SettingsSub` es un `div` con un `h4` de título opcional para un bloque titulado dentro de esa tarjeta; `SettingsHint` es un `p` para la única frase atenuada bajo un control. Sus títulos son opcionales en texto: Vue omite el nodo de encabezado cuando el título es falso, y el espejo lo omite cuando la cadena está vacía: una cadena vacía renderiza *ningún* encabezado en ambos.

Ninguno almacena nada ni lee contexto, así que pueden usarse en cualquier panel, en una página simple, o anidados unos en otros en cualquier orden que pida el texto. El diálogo no los exige —renderiza lo que el slot del panel produzca—, pero usarlos es lo que mantiene una superficie de ajustes pareciendo una superficie de ajustes en lugar de un volcado de formulario.

```hikari rust
fn pane_content() -> VNode {
    let group = hikari_components::theme::SettingsGroup(hikari_components::theme::SettingsGroupProps {
        title: Some("Network".to_string()),
        children: tairitsu_vdom::VNode::Fragment(vec![
            hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
                title: Some("Proxy".to_string()),
                children: tairitsu_vdom::VNode::Fragment(vec![
                    hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
                        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                            "Applies to every outgoing request.",
                        )),
                    }),
                ]),
            }),
        ]),
    });
    tairitsu_vdom::VNode::Fragment(vec![group])
}
rsx! { div { {pane_content()} } }
```

```hikari tsx
import { HkSettingsGroup, HkSettingsSub, HkSettingsHint } from "@celestia-island/hikari";

export default () => (
  <div style={{ width: "360px" }}>
    <HkSettingsGroup title="Network">
      <HkSettingsSub title="Proxy">
        <HkSettingsHint>Applies to every outgoing request.</HkSettingsHint>
      </HkSettingsSub>
    </HkSettingsGroup>
  </div>
);
```

La tarjeta es exactamente el contenido que una prop `children` llevaría a la ventana de arriba: un grupo titulado «Network», un subbloque titulado «Proxy» y la pista bajo él. El anidamiento es por `VNode::Fragment`, porque los tres toman un `children: Element` y el espejo no tiene sintaxis de slot para una pila de hermanos.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `false` | — |
| `title` | `String` | `""` | — |
| `width` | `String` | `"58rem"` | — |
| `sections` | `Array as PropType<HkSettingsSection[]>` | — | ✓ |
| `section` | `String` | `undefined` | — |
| `navLabel` | `String` | `undefined` | — |
| `height` | `String` | `"calc(70vh - 6.5rem)"` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:modelValue` | `boolean` |
| `update:section` | `string` |

### Rust

**Propiedades** — `SettingsDialog`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `title` | `String` | `""` | Modal title (Vue default `""`). |
| `width` | `String` | `"58rem".to_string()` | Modal max-width (CSS value or HkModal preset; Vue default `"58rem"`). |
| `sections` | `Vec<SettingsSection>` | `[]` | Rail entries — passed through to the body. |
| `section` | `Option<String>` | `None` | Active section key (Vue: `v-model:section`). |
| `nav_label` | `Option<String>` | `None` | Accessible name for the rail navigation. |
| `height` | `String` | `"calc(70vh - 6.5rem)".to_string()` | Shell height — the stable frame the pane scrolls inside (Vue default `"calc(70vh - 6.5rem)"`). |
| `phone` | `bool` | `false` | Host-decided phone layout (forwarded to the body). |
| `children` | `Element` | `(empty)` | The ACTIVE section's pane content. |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired when the user asks to close (Vue: `update:modelValue`). |
| `on_section_change` | `Option<EventHandler<String>>` | `None` | Fired when a rail entry is pressed (Vue: `update:section`); the host writes the key back into `section`. |

<!-- api:end -->

## Accesibilidad

- La ventana es el `Modal` espejado: `role="dialog"`, `aria-modal="true"` y un `aria-label` del título. `title` vale aquí la cadena vacía por defecto, así que pase uno: una ventana de ajustes sin título no tiene nombre accesible.
- El raíl de escritorio es un `<nav>` y toma su nombre accesible de `nav_label` (una prop, no una cadena codificada), así que un lector de pantalla lo anuncia como «Settings sections» en lugar de como una región de navegación anónima. Sin la etiqueta sigue siendo un referente pero sin nombre.
- Las entradas del raíl son elementos `<button type="button">` reales. La activa lleva `aria-current="true"`; una deshabilitada lleva `disabled`, `aria-disabled="true"` y un manejador de pulsación que vuelve pronto, así que se anuncia, está presente y no puede activarse. La etiqueta es el texto del botón, y el icono va en un span `aria-hidden`.
- El valor predeterminado de aterrizaje es la primera sección *usable*, así que el panel al que llega un usuario de teclado nunca está muerto; un enlace profundo a una clave deshabilitada o desconocida resuelve a esa misma primera sección usable en lugar de mostrar un panel bloqueado.
- En teléfonos la navegación pasa a una tira de los mismos botones sobre el panel; la rama se anuncia por la colocación y por el panel que la sigue, y el atributo `data-phone` es solo presentacional.
- Las tres primitivas de contenido renderizan `section > h3`, `div > h4` y `p`. Le dan al panel un esquema de encabezados, que es lo que hace navegable un panel de ajustes largo: conserve los títulos, no los aplane a texto estilizado.

## Componentes relacionados

- [Modal](./modal.md) — el marco de ventana al que este diálogo delega el ancho, la ✕, la pulsación en la superposición, Escape y la maquinaria de foco.
