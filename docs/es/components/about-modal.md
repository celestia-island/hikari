---
title: Diálogo «Acerca de»
icon: info
component:
  layer: layer3
  group: onboarding-system
  order: 670
  vue: HkAboutModal
  rust: AboutModal
---

# AboutModal Diálogo «Acerca de»

`HkAboutModal` es la ventana de versión y «Acerca de esta compilación» de la biblioteca: un diálogo centrado de 30rem cuyo contenido entero es la tarjeta de marca —un mosaico o imagen de logotipo, el nombre de la aplicación y la versión, la frase de créditos, una tarjeta de especificación con las versiones de componentes, filas de licencias y enlaces del sitio, los registros legales y la línea de copyright—. Esa tarjeta es `AboutBody`, y el diálogo no es más que un [Modal](./modal.md) que la monta, así que el diálogo «Acerca de» y el panel de ajustes de escritorio renderizan un solo cuerpo en lugar de dos copias que se desvían.

- Recurra a él desde la fila «About» de un menú, un chip de versión del pie, o el botón de ayuda que toda consola acaba teniendo. La superficie es de solo lectura: sin formulario, una sola salida.
- Componga `AboutBody` directamente cuando el host ya posea un marco: un panel de ajustes, una superposición de kiosco, un cajón. El cromo de ventana, las vías de descarte y el ancho pertenecen todos a [Modal](./modal.md); esta página documenta las props propias del diálogo y el contrato de la tarjeta.
- Un chip de versión que abre esta ventana no es este componente: es un botón en una cabecera o en una banda, por ejemplo la celda de versión de [StatusBar](./status-bar.md).

## Importación

```tsx
import {
  HkAboutModal,
  type HAboutComponentVersion,
  type HAboutCredit,
  type HAboutLink,
  type HAboutLinkFace,
  type HAboutLinkIcon,
} from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // AboutModalProps, VNode, VText
use tairitsu_vdom::VElement;
```

`HkAboutModal` está en el barrel de Vue con su nombre completo y el alias `HAboutModal`. El espejo de Rust es un miembro `theme::`: no está ni en la raíz del crate ni en el prelude, y el comprobador de fences lo fija con la suficiente fuerza como para merecer escribirse. Compilando las tres grafías obvias contra este árbol:

- `use hikari_components::theme::AboutModal;` + `rsx! { AboutModal { … } }` → `error: could not find AboutModal in this scope`, con la nota de que el nombre más cercano es `AboutModalProps`. `rsx!` resuelve los bloques de componente a través del conjunto de props del prelude, y solo el tipo `*Props` está en el prelude.
- `rsx! { theme::AboutModal { … } }`, y `use hikari_components::theme as th;` + `th::AboutModal` → `error: unexpected token` señalando el `::`. Un bloque de componente toma un **identificador** pelado, nunca una ruta.
- Un `use hikari_components::theme::AboutBody;` tardío (o `AboutModal`) tampoco ahuyenta al prelude: todo ejemplo empieza con el `use hikari_components::*;` general, la macro `rsx!` sigue consultando el conjunto de props del prelude, y un segundo `use` del mismo nombre de hoja queda tapado por él.

Así que la grafía del fence es la llamada de función con ruta completa —`hikari_components::theme::AboutModal(hikari_components::theme::AboutModalProps { … })`— dentro de un ayudante que devuelve un `VNode`, con `tairitsu_vdom::VElement` construyendo cualquier envoltorio y el ayudante incrustado como hijo `{expr}` de un elemento real. `AboutModalProps` mismo **sí** está en el prelude, así que la forma simple `AboutModalProps { … }` está disponible; nombrar el componente es lo que necesita la ruta.

## Cerrado por defecto, y qué significa descartar

`open` es una marca controlada cuyo valor predeterminado es `false`, y un diálogo cerrado devuelve un vnode vacío: un host lo monta una vez y alterna la marca. Nada dentro gestiona su propia visibilidad y no hay ningún `show()` imperativo.

El único canal de salida es `on_open_change`: la ✕ de la barra de título y una pulsación en la superposición lo llaman con `false`, y el host vuelve a escribir `open`. Nada del cuerpo emite nada, y todo enlace de la tarjeta se abre en una pestaña nueva (`target="_blank"`, `rel="noopener noreferrer"`) en lugar de navegar la ventana, así que leer un enlace nunca descarta la tarjeta por accidente. Escape y la pulsación en la superposición pertenecen al `Modal` espejado; véase [Modal](./modal.md) para el contrato completo de descarte y foco.

```hikari rust
fn closed_by_default() -> VNode {
    let about = hikari_components::theme::AboutModal(hikari_components::theme::AboutModalProps {
        app_name: "Celestia Island".to_string(),
        version: "0.12.3".to_string(),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![about])
}
rsx! { div { {closed_by_default()} } }
```

La tarjeta de arriba es el estado de reposo: `open` sin definir, así que el fragmento está vacío y la página es lo único en pantalla. La tarjeta de Rust que sigue pasa `open: true` y muestra lo que el host renderiza después de devolver la marca.

## Identidad, créditos y la tarjeta de especificación

La cabecera es fija y ordenada: el logotipo (`logoSrc` como `img` con `alt=""`, si no un mosaico con la primera letra del nombre de la aplicación en mayúscula), el nombre de la aplicación como `h2`, y después la línea de versión construida con la palabra «Version» localizada más `version`. `tagline` se une a esa línea tras un separador `·` `aria-hidden`.

El bloque de créditos se abre cuando `credits` no está vacío o `description` no está vacío, y se cierra en caso contrario. Un crédito es o un tramo literal de `text` o un `name`; un `name` con `href` es un enlace real, uno sin él es un span simple `.s-about-modal-credit-name`, y una parte sin ninguno se descarta. La tarjeta de especificación es una fila de etiqueta y valor por componente: `value` se renderiza en la celda monoespaciada, `meta` es una píldora de tono aparte, y un **`value` vacío descarta del todo la celda monoespaciada**: así es como un componente que no tiene nada que informar se lee como una etiqueta `danger` roja en lugar de una cadena de versión `unknown`.

```hikari rust
fn with_versions() -> VNode {
    let about = hikari_components::theme::AboutModal(hikari_components::theme::AboutModalProps {
        open: true,
        app_name: "Celestia Island".to_string(),
        version: "0.12.3".to_string(),
        tagline: Some("The island console".to_string()),
        component_versions: vec![
            hikari_components::theme::AboutComponentVersion {
                label: "WebUI".to_string(),
                value: "0.12.3".to_string(),
                meta: Some("production".to_string()),
                meta_tone: Some(hikari_components::theme::AboutMetaTone::Positive),
            },
            hikari_components::theme::AboutComponentVersion {
                label: "Node engine".to_string(),
                value: String::new(),
                meta: Some("not wired up".to_string()),
                meta_tone: Some(hikari_components::theme::AboutMetaTone::Danger),
            },
        ],
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![about])
}
rsx! { div { {with_versions()} } }
```

```hikari tsx
import { HkAboutModal, type HAboutComponentVersion } from "@celestia-island/hikari";

const versions: HAboutComponentVersion[] = [
  { label: "WebUI", value: "0.12.3", meta: "production", metaTone: "positive" },
  { label: "Node engine", value: "", meta: "not wired up", metaTone: "danger" },
];

export default () => (
  <HkAboutModal
    modelValue
    appName="Celestia Island"
    version="0.12.3"
    tagline="The island console"
    componentVersions={versions}
    onUpdate:modelValue={() => {}}
  />
);
```
Ahí se ven las dos ramas del contrato de fila: una versión con una píldora de entorno positiva, y un motor sin cablear cuyo valor vacío quita la celda monoespaciada. El tono es un valor controlado (`meta_tone`), nunca inferido del texto: un host que pase la palabra `"unknown"` obtiene esa palabra en la tipografía monoespaciada en lugar de la forma de solo etiqueta.

## Enlaces, registros y los deltas del marco

Las licencias y los enlaces externos comparten un renderizador. Cada lista no vacía pasa a un grupo de chips (`data-slot="licenses"` / `"links"`), una entrada que no tenga ni `label` ni `icon` se filtra (el filtro existe precisamente para que no pueda publicarse un ancla invisible pero enfocable con una URL en crudo como único nombre), y `face` elige la presentación: `chip` (la etiqueta fantasma predeterminada), `plain` (texto desnudo), o `accent` (texto desnudo en el color primario). El nombre accesible se resuelve en un orden: `aria_label` explícito, después la etiqueta, después el nombre de marca de una entrada solo de icono, después el `href` en crudo.

`filings_as_chips` saca los enlaces legales (`footer_links`) de la fila de texto de pie desnuda y los lleva a su propio grupo de chips `data-slot="filings"`; la dirección permanente de la superficie de escritorio son chips, el valor predeterminado del modal es la fila simple. El pie de copyright se renderiza siempre como un `Badge` atenuado que lee `© {year} {holder}`, donde el titular recurre al nombre de la aplicación.

**[D]** Cuatro diferencias entre el diálogo de Vue y el espejo de Rust, todas deliberadas:

- **Sin glifo de marca.** El conjunto lucide incluido no tiene marca de GitHub, así que el icono inicial nunca se renderiza y `s-about-modal-link-has-icon` nunca se emite. Un enlace solo de icono sería entonces invisible pero enfocable, así que el espejo imprime el *nombre* de la marca («GitHub») como texto visible: la misma cadena que Vue usa como nombre accesible.
- **`backdrop` es un `Element`, no una fábrica.** Vue toma `() => unknown` para que la capa pueda reconstruir un subárbol vivo; el espejo toma el subárbol mismo y sigue poseyendo solo el recorte y la inercia al puntero.
- **El año se convierte desde el reloj.** Vue lee `new Date().getFullYear()`; el espejo ejecuta `platform::now_timestamp()` a través de un convertidor de calendario civil puro, así que el valor es determinista bajo prueba y sigue vivo en el navegador.
- **El título de reserva es el bundle de i18n.** El espejo lee `components.hk.aboutModal.title` a través de `hikari-i18n` en lugar del contexto de Vue; el marco mismo es el `Modal` espejado, y por eso `content_class`, los slots de cabecera y el slot de material a nivel de ventana están ausentes aquí.

```hikari tsx
import { HkAboutModal, type HAboutCredit, type HAboutLink } from "@celestia-island/hikari";

const credits: HAboutCredit[] = [
  { text: "Built by " },
  { name: "Celestia Island", href: "https://example.com", face: "plain" },
];
const licenses: HAboutLink[] = [{ label: "SySL-1.0", href: "https://example.com/license" }];
const links: HAboutLink[] = [{ href: "https://example.com/home", icon: "github", ariaLabel: "Project home" }];
const filings: HAboutLink[] = [{ label: "Privacy", href: "https://example.com/privacy", face: "accent" }];

export default () => (
  <HkAboutModal
    modelValue
    appName="Celestia Island"
    version="0.12.3"
    credits={credits}
    licenses={licenses}
    links={links}
    footerLinks={filings}
    filingsAsChips
    onUpdate:modelValue={() => {}}
  />
);
```

```hikari rust
fn fully_furnished() -> VNode {
    let link = hikari_components::theme::AboutLink {
        label: Some("SySL-1.0".to_string()),
        href: "https://example.com/license".to_string(),
        face: Some(hikari_components::theme::AboutLinkFace::Chip),
        ..Default::default()
    };
    let home = hikari_components::theme::AboutLink {
        label: None,
        href: "https://example.com/home".to_string(),
        icon: Some(hikari_components::theme::AboutLinkIcon::Github),
        aria_label: Some("Project home".to_string()),
        ..Default::default()
    };
    let about = hikari_components::theme::AboutModal(hikari_components::theme::AboutModalProps {
        open: true,
        app_name: "Celestia Island".to_string(),
        version: "0.12.3".to_string(),
        credits: vec![hikari_components::theme::AboutCredit {
            text: Some("Built by ".to_string()),
            ..Default::default()
        }],
        licenses: vec![link],
        links: vec![home],
        footer_links: vec![hikari_components::theme::AboutLink {
            label: Some("Privacy".to_string()),
            href: "https://example.com/privacy".to_string(),
            ..Default::default()
        }],
        filings_as_chips: true,
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![about])
}
rsx! { div { {fully_furnished()} } }
```

```hikari tsx
import { HkAboutModal, type HAboutCredit, type HAboutLink } from "@celestia-island/hikari";

const credits: HAboutCredit[] = [
  { text: "Built by " },
  { name: "Celestia Island", href: "https://example.com", face: "plain" },
];
const licenses: HAboutLink[] = [{ label: "SySL-1.0", href: "https://example.com/license" }];
const links: HAboutLink[] = [{ href: "https://example.com/home", icon: "github", ariaLabel: "Project home" }];
const filings: HAboutLink[] = [{ label: "Privacy", href: "https://example.com/privacy", face: "accent" }];

export default () => (
  <HkAboutModal
    modelValue
    appName="Celestia Island"
    version="0.12.3"
    credits={credits}
    licenses={licenses}
    links={links}
    footerLinks={filings}
    filingsAsChips
    onUpdate:modelValue={() => {}}
  />
);
```

La entrada solo de icono imprime «GitHub» como texto de enlace (el delta del espejo de arriba) mientras lleva `aria-label="Project home"`; las entradas con etiqueta conservan su propio texto como nombre accesible, exactamente como las resuelve Vue. Los registros aparecen como grupo de chips `filings` porque `filings_as_chips` está definido, y la línea de créditos se lee como una frase porque el tramo de `text` y los nombres se concatenan.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `false` | — |
| `appName` | `String` | — | ✓ |
| `version` | `String` | — | ✓ |
| `logoSrc` | `String` | `undefined` | — |
| `tagline` | `String` | `undefined` | — |
| `description` | `String` | `undefined` | — |
| `credits` | `Array as PropType<HAboutCredit[]>` | `() => []` | — |
| `licenses` | `Array as PropType<HAboutLink[]>` | `() => []` | — |
| `componentVersions` | `Array as PropType<HAboutComponentVersion[]>` | `() => []` | — |
| `copyright` | `String` | `undefined` | — |
| `links` | `Array as PropType<HAboutLink[]>` | `() => []` | — |
| `footerLinks` | `Array as PropType<HAboutLink[]>` | `() => []` | — |
| `filingsAsChips` | `Boolean` | `false` | — |
| `backdrop` | `Function as PropType<() => unknown>` | `undefined` | — |
| `title` | `String` | `undefined` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:modelValue` | `boolean` |

### Rust

**Propiedades** — `AboutModal`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `title` | `Option<String>` | `None` | Modal title override (Vue: `title`, defaulting to "About"). |
| `app_name` | `String` | `""` | Every `HkAboutBody` branding prop, passed through verbatim. |
| `version` | `String` | `""` | — |
| `logo_src` | `Option<String>` | `None` | — |
| `tagline` | `Option<String>` | `None` | — |
| `description` | `Option<String>` | `None` | — |
| `credits` | `Vec<AboutCredit>` | `[]` | — |
| `licenses` | `Vec<AboutLink>` | `[]` | — |
| `component_versions` | `Vec<AboutComponentVersion>` | `[]` | — |
| `copyright` | `Option<String>` | `None` | — |
| `links` | `Vec<AboutLink>` | `[]` | — |
| `footer_links` | `Vec<AboutLink>` | `[]` | — |
| `filings_as_chips` | `bool` | `false` | — |
| `backdrop` | `Option<Element>` | `None` | — |
| `children` | `Option<Element>` | `None` | — |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired when the user asks to close (Vue: `update:modelValue`); the shell only ever requests `false`. |

<!-- api:end -->

## Accesibilidad

- La ventana es el `Modal` espejado: `role="dialog"`, `aria-modal="true"`, y un `aria-label` tomado del título (`title`, o el «About» localizado de reserva). Un diálogo sin título no tiene por lo tanto nombre accesible: mantenga la reserva o pase uno.
- La tarjeta abre con un `h2` que contiene el nombre de la aplicación, y el copyright la cierra en un elemento `footer` que contiene una insignia. Un lector de pantalla puede saltar al título en lugar de tener que recorrer la prosa de créditos.
- Todo enlace es un `<a href>` real con `target="_blank"` y `rel="noopener noreferrer"`. Un enlace con etiqueta se nombra por su etiqueta; un enlace solo de icono toma el `aria_label` explícito, si no el nombre de marca; una entrada sin etiqueta ni icono se elimina antes del renderizado, así que nunca hay un objetivo anónimo enfocable.
- La tarjeta de especificación es marcado de filas (`span`s), no una tabla ni una lista de definición, así que nada la anuncia como un grupo. Un host que necesite presentar las versiones como un conjunto debería poner su propio título con leyenda encima del contenido de la ventana.
- El separador de `tagline` es `aria-hidden`, así que la línea de versión se lee como «Version 0.12.3, The island console» en lugar de deletrear el punto; el `img` del logo lleva `alt=""`, y la reserva de letra es texto de cuerpo sin etiqueta.
- El marco espejado incluye `role`, `aria-modal` y `tabindex="-1"` pero **sin trampa de foco y sin restauración de foco**: un host de Rust coloca el foco cuando se abre la ventana y lo devuelve a su abridor cuando `on_open_change(false)` se dispara.

## Componentes relacionados

- [Modal](./modal.md) — la ventana que este diálogo envuelve, y la dueña del ancho, la ✕, la pulsación en la superposición, Escape y la maquinaria de foco a la que el diálogo delega.
