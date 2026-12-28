---
title: Cuerpo de ajustes
icon: settings-2
component:
  layer: layer3
  group: onboarding-system
  order: 681
  parent: settings-dialog
  vue: HkSettingsBody
  rust: SettingsBody
---

# SettingsBody Cuerpo de ajustes

`HkSettingsBody` es el shell de ajustes con secciones sin la ventana: un raíl izquierdo de entradas de sección y un panel derecho que muestra la sección activa, que un host puede montar dentro de su propia página, ruta o cajón. Es la pieza que `HkSettingsDialog` envuelve en un [Modal](./modal.md), así que la superficie incrustada en página y el diálogo comparten una sola implementación: las formas que los equipos de host solían escribir a mano por aplicación (la anatomía de «la ventana de ajustes clásica») son ahora un único componente.

- Recurra a él cuando los ajustes merezcan su propia página o ruta —una pantalla de ajustes de teléfono, una página de preferencias de espacio de trabajo— y un diálogo sería el contenedor equivocado. En una ventana, monte el diálogo; no envuelva este cuerpo en un modal suyo.
- La anatomía de teléfono es cosa aparte: bajo el punto de ruptura de la familia el raíl pasa arriba como tira desplazable horizontalmente y el panel le sigue, así que un cuerpo incrustado en una página obtiene el mismo shell responsivo que el diálogo.
- Es presentacional respecto a su contenido: un solo panel, sin almacenamiento por sección. El vocabulario para lo que va en el panel es `SettingsGroup` / `SettingsSub` / `SettingsHint`.

## Importación

```tsx
import { HkSettingsBody, type HkSettingsSection } from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // SettingsBodyProps, SettingsSection, VNode, VText
use tairitsu_vdom::VElement;        // wrappers around the component call
```

`HkSettingsBody` se exporta del barrel de Vue con ese nombre y como `HSettingsBody`, junto a la forma `HkSettingsSection`. El espejo de Rust es un **miembro de `theme::`**: `SettingsBodyProps` y `SettingsSection` los publica el prelude, `SettingsBody` no. Las grafías que fallan, compiladas contra este árbol:

- `use hikari_components::theme::SettingsBody;` + `rsx! { SettingsBody { … } }` → `error: could not find SettingsBody in this scope`, porque el bloque de componente resuelve contra el conjunto de props del prelude.
- `rsx! { theme::SettingsBody { … } }`, y un módulo con alias (`use hikari_components::theme as th;` + `th::SettingsBody`) → `error: unexpected token` en el `::`; los bloques quieren un identificador desnudo.

La forma que compila —la que se usa en todos los fences de esta página— es la llamada de función: `hikari_components::theme::SettingsBody(hikari_components::theme::SettingsBodyProps { … })` dentro de un ayudante que devuelve un `VNode`, incrustada como hijo `{expr}` de un elemento construido a mano. El `use hikari_components::*;` general que abre todos los ejemplos no puede quedar sin efecto por un `use` posterior, así que ningún alias repara ninguna de las dos formas fallidas.

## Raíl, secciones y selección

`sections` es obligatorio y ordenado: cada entrada es `{ key, label, icon?, disabled? }`. El `icon` de Vue es un componente y se renderiza a 16px en el raíl; el `icon` del espejo es un `Option<Element>` —un vnode que construye el host— porque un slot en tairitsu es un elemento, no una función de renderizado. Una entrada deshabilitada se renderiza pero no puede activarse.

La selección es un canal controlado. En Vue, `section` es `v-model:section`: enlácelo y el host oye `update:section` en cada pulsación; déjelo sin enlazar y el componente guarda el estado internamente. El valor predeterminado de aterrizaje es la **primera** sección *usable*, nunca una deshabilitada, y el watcher de Vue es inmediato, así que un abridor que monte ya enlazado a `section="network"` gana sobre ese valor predeterminado. Una clave deshabilitada o desconocida nunca se activa: un enlace profundo a una aterriza en la primera sección usable en lugar de en un panel bloqueado.

```hikari tsx
import { HkSettingsBody, type HkSettingsSection } from "@celestia-island/hikari";
import { ref } from "vue";

const sections: HkSettingsSection[] = [
  { key: "general", label: "General" },
  { key: "network", label: "Network" },
  { key: "tokens", label: "Access tokens", disabled: true },
];
const section = ref("network");

export default () => (
  <HkSettingsBody
    sections={sections}
    section={section.value}
    navLabel="Settings sections"
    onUpdate:section={(key: string) => { section.value = key; }}
  >
    {{
      general: () => <p>Language, theme and density.</p>,
      network: () => <p>Proxy host and port.</p>,
      tokens: () => <p>Locked until the workspace is verified.</p>,
    }}
  </HkSettingsBody>
);
```

```hikari rust
fn settings_body() -> VNode {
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
        hikari_components::theme::SettingsSection {
            key: "tokens".to_string(),
            label: "Access tokens".to_string(),
            disabled: true,
            ..Default::default()
        },
    ];
    let session_body = hikari_components::theme::SettingsBody(hikari_components::theme::SettingsBodyProps {
        sections,
        section: Some("network".to_string()),
        nav_label: Some("Settings sections".to_string()),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new("Proxy host and port.")),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![session_body])
}
rsx! { div { {settings_body()} } }
```

Las dos tarjetas toman la misma puerta: una clave enlazada nombra el panel. Vue aporta un renderizador por clave de sección y el cuerpo elige `slots[active]`; el espejo toma un solo elemento `children`, así que un host de Rust cambia el contenido del panel él mismo: ya posee la clave, porque la clave es una prop controlada allí.

## El panel y el contrato de desplazamiento

El panel es el único desplazador del cuerpo, y el raíl de escritorio se desplaza de forma independiente. Vue implementa ambos como `HkScrollContainer`s: el cromo de barra de desplazamiento de superposición sustituye a las barras nativas, el raíl se adhiere a una pista de selección (una entrada activa desplazada fuera de la banda del raíl enciende un borde primario difuminado), y cambiar de sección reinicia el panel al principio: aterrizar en un panel a medio desplazar se lee como una página rota. Dentro del diálogo el propio desplazador del cuerpo del modal queda matemáticamente ocioso por la regla de altura que pasa el host, así que hay exactamente una barra de desplazamiento.

La rama de teléfono la impulsa el punto de ruptura de la familia: bajo él el raíl pasa a ser una tira superior de pestañas que se desplaza horizontalmente con fundidos de borde, mantiene la pestaña activa a la vista, y renderiza los mismos estados de deshabilitado, mientras el panel se sienta debajo con un hueco pequeño. La raíz lleva `data-phone` solo en esa rama, y la disposición de columnas de la hoja va por la presencia del atributo.

`[D]` En el espejo, el raíl y el panel llevan el ritmo de ventana de la hoja en línea en lugar de mediante `HkScrollContainer` (no hay tal espejo en esta ola) y se desplazan con la barra nativa; el cambio de panel corta en duro en lugar de morfar, y el panel no reinicia su propio desplazamiento al cambiar; la rama de teléfono la decide el host mediante la prop `phone` (`settings_phone_layout(viewport_width)` es la regla pura) en lugar de medirse en vivo; y la tira de teléfono es una banda de botones centrada simple porque `HTabs` no tiene espejo. Esos son los cuatro deltas sobre los que un host de Rust tiene que actuar; todo lo demás —la resolución de sección activa, las clases del raíl, los atributos `aria-current` / `aria-disabled`— está espejado uno a uno.

```hikari rust
fn settings_body_phone() -> VNode {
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
    let session_body = hikari_components::theme::SettingsBody(hikari_components::theme::SettingsBodyProps {
        sections,
        nav_label: Some("Settings sections".to_string()),
        phone: hikari_components::theme::settings_phone_layout(390),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new("Language, theme and density.")),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![session_body])
}
rsx! { div { {settings_body_phone()} } }
```

La tarjeta pregunta al ayudante puro si una ventana de 390px es un teléfono, así que la misma decisión que un host tomaría al abrir o al redimensionar es visible en el ejemplo; la `section` sin enlazar resuelve entonces a `general`, la primera clave usable.

## Incrustación autónoma frente al diálogo

El cuerpo es deliberadamente utilizable sin ventana. En una página no posee nada fuera de sí mismo —ni superposición, ni contrato de altura—, así que la disposición propia del host decide cuánto puede crecer; `style` es una cadena de forma libre en la raíz del espejo (y caída de atributos en Vue, que es como el diálogo pasa `--hk-settings-height`). La contribución del diálogo es exactamente esa altura: un marco estable cuyo `calc(70vh - 6.5rem)` predeterminado deja sitio para la barra de título y los rellenos, así que el cuerpo del modal nunca se desplaza y el panel siempre lo hace.

Hay otro mecanismo del lado de Vue que conviene conocer antes de incrustar: el cuerpo reenvía un cambio de panel asentado como el evento de protocolo de hoja de la familia (`hk-stepflow-swap`), que `HkModal` convierte en una remedición del marco. En una página, ningún ancestro modal escucha y el evento no burbujea a ningún sitio: es inocuo, pero explica por qué la hoja del diálogo crece correctamente cuando una sección corta abre una alta, y por qué un host que construye su propio marco alrededor de este cuerpo tiene que remedirse él mismo.

`nav_label` es el nombre accesible del raíl de escritorio: pásalo, tanto para el referente como para la tira paralela en teléfonos, que toma la misma cadena.

```hikari rust
fn embedded_body() -> VNode {
    let sections = vec![hikari_components::theme::SettingsSection {
        key: "general".to_string(),
        label: "General".to_string(),
        ..Default::default()
    }];
    let session_body = hikari_components::theme::SettingsBody(hikari_components::theme::SettingsBodyProps {
        sections,
        nav_label: Some("Workspace settings".to_string()),
        style: "height:360px".to_string(),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new("Language, theme and density.")),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![session_body])
}
rsx! { div { {embedded_body()} } }
```

```hikari tsx
import { HkSettingsBody, type HkSettingsSection } from "@celestia-island/hikari";

const sections: HkSettingsSection[] = [{ key: "general", label: "General" }];

export default () => (
  <HkSettingsBody
    sections={sections}
    section="general"
    navLabel="Workspace settings"
    style={{ height: "360px" }}
  >
    {{ general: () => <p>Language, theme and density.</p> }}
  </HkSettingsBody>
);
```

La tarjeta incrustada fija su propia altura mediante `style:` en lugar del `--hk-settings-height` del diálogo, que es la forma que toma un cuerpo incrustado en página: el host posee la caja, el cuerpo posee el raíl y el panel.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `sections` | `Array as PropType<HkSettingsSection[]>` | — | ✓ |
| `section` | `String` | `undefined` | — |
| `navLabel` | `String` | `undefined` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:section` | `string` |

### Rust

**Propiedades** — `SettingsBody`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `sections` | `Vec<SettingsSection>` | `[]` | Rail entries, in rail order. |
| `section` | `Option<String>` | `None` | Active section key (Vue: `v-model:section`; `None` = unbound — the first usable section, re-resolved every render). |
| `nav_label` | `Option<String>` | `None` | Accessible name for the rail navigation. |
| `phone` | `bool` | `false` | Host-decided phone layout (see `settings_phone_layout` and the header deltas). |
| `style` | `String` | `""` | Host style for the root (the dialog's `--hk-settings-height` rides here; Vue's attribute fallthrough). |
| `on_section_change` | `Option<EventHandler<String>>` | `None` | Fired when a rail entry is pressed (Vue: `update:section`); the host writes the key back into `section`. |
| `children` | `Element` | `(empty)` | The ACTIVE section's pane content (Vue: the per-section slots — see the header deltas). |

<!-- api:end -->

## Accesibilidad

- El raíl de escritorio es un `<nav>` nombrado por `nav_label`; sin la prop sigue siendo un referente de navegación pero sin nombre, así que una superficie de ajustes con varias navegaciones en la página sería ambigua. En teléfonos la tira toma el mismo nombre.
- Las entradas son elementos `<button type="button">` reales: la activa lleva `aria-current="true"`, una deshabilitada lleva `disabled` más `aria-disabled="true"`, y su manejador vuelve antes de emitir. Los iconos del raíl van en un span `aria-hidden`, así que la etiqueta es el nombre.
- La sección activa se resuelve a la primera entrada *usable*, así que el panel al que aterriza un usuario de teclado o de lector de pantalla nunca está bloqueado, y un enlace profundo a una clave deshabilitada o desconocida resuelve a esa misma entrada usable en lugar de presentar un panel muerto.
- El panel mismo no lleva rol ni nombre; lo que el host renderice en él debería abrir con un encabezado (el `h3` de `SettingsGroup` es el previsto) para que el contenido tenga estructura propia.
- Vue reinicia el desplazamiento del panel al cambiar de sección y mantiene la pestaña de teléfono activa a la vista; el espejo no hace ninguna de las dos cosas, así que un host que cambie de panel en una superficie de Rust debería reiniciar su propia posición de desplazamiento.
- Nada del cuerpo anuncia un cambio de sección más allá del movimiento de `aria-current` en el botón; un host que quiera que el cambio se diga debería mover el foco al encabezado del nuevo panel.

## Componentes relacionados

- [SettingsDialog](./settings-dialog.md) — la ventana que envuelve este cuerpo, y donde viven la altura estable del marco y el contrato de descarte del modal.
