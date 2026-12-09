---
title: Cuerpo de «Acerca de»
icon: notebook-text
component:
  layer: layer3
  group: onboarding-system
  order: 671
  parent: about-modal
  vue: HkAboutBody
  rust: AboutBody
---

# AboutBody Cuerpo de «Acerca de»

`HkAboutBody` es la tarjeta de marca dentro de [AboutModal](./about-modal.md): el logotipo, el nombre de la aplicación y la línea de versión, la frase de créditos, las filas de versión de componentes, los grupos de licencias y enlaces, los registros legales y el pie de copyright. Se exporta por separado porque un host que ya posee un marco —el panel de ajustes de escritorio es el ejemplo permanente— monta este cuerpo directamente en lugar de abrir una ventana; el modal y el panel renderizan entonces una sola implementación en lugar de dos que se desvían.

- Móntelo cuando la superficie ya sea un panel, un cajón o una superposición de kiosco y solo se quiera el *contenido*. Monte [AboutModal](./about-modal.md) cuando el host necesite también la ventana centrada y su maquinaria de descarte.
- El cuerpo no lleva estado abierto: pinta lo que se le dé, y es tarea de quien llama decidir dónde vive y cuándo desaparece.
- Para un chip de versión que solo abre el diálogo, véase la banda `footer` de [StatusBar](./status-bar.md): esta página es la tarjeta misma.

## Importación

```tsx
import { HkAboutBody, type HAboutComponentVersion, type HAboutCredit, type HAboutLink } from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*;   // AboutBodyProps, AboutLink, AboutCredit, AboutComponentVersion, AboutMetaTone…
use tairitsu_vdom::{VElement, VNode, VText}; // the wrapper and the vnode plumbing
```

`HkAboutBody` se publica en el barrel de Vue con ese nombre y como `HAboutBody`, junto con las interfaces `HAbout*` que toman sus arrays. En el lado de Rust `AboutBody` es un **miembro `theme::`**, y esa ubicación es toda la historia de la importación: el prelude publica el tipo de props, y solo el tipo de props. Compilando las grafías plausibles contra este árbol:

- `use hikari_components::theme::AboutBody;` + `rsx! { AboutBody { … } }` → `error: could not find AboutBody in this scope`, con el compilador señalando `AboutModalProps` como el nombre más cercano, porque el bloque `rsx!` resuelve a través del prelude y el prelude solo tiene `AboutBodyProps`.
- `rsx! { theme::AboutBody { … } }` y `use hikari_components::theme as th;` + `th::AboutBody` → `error: unexpected token` en el `::`: un bloque de componente acepta un identificador pelado, no una ruta.
- Un `use` escrito después del `use hikari_components::*;` general queda tapado, así que ninguna importación tardía repara ninguna de las dos grafías.

Lo que compila, y lo que usa cada fence de aquí, es la **llamada de función con ruta totalmente cualificada**: `hikari_components::theme::AboutBody(hikari_components::theme::AboutBodyProps { … })` dentro de un ayudante que devuelve un `VNode`, el ayudante incrustado como hijo `{expr}` de un elemento real construido con `tairitsu_vdom::VElement`. El tipo `AboutBodyProps` mismo está en el prelude, así que un host que solo nombre el tipo no necesita la ruta.

## El bloque de identidad

La tarjeta empieza siempre por la cabecera: el logotipo —`logoSrc` renderiza un `img` con `src` y `alt=""`, si no un mosaico con el primer carácter de `app_name` en mayúscula, y un nombre vacío deja el mosaico desnudo—, después el nombre de la aplicación como `h2` y la línea de versión. La línea de versión es la palabra localizada «Version» más `version`, y `tagline`, cuando está definido y no vacío, se le une detrás de un `·` `aria-hidden`.

`app_name` y `version` valen ambos por defecto la cadena vacía en el espejo aunque Vue los marca obligatorios, así que un host de Rust despistado obtiene un título vacío en lugar de un error de compilación: pase ambos. `description` es una segunda línea centrada bajo el bloque de créditos y es independiente de la cabecera.

```hikari tsx
import { HkAboutBody } from "@celestia-island/hikari";

export default () => (
  <HkAboutBody
    appName="Celestia Island"
    version="0.12.3"
    tagline="The island console"
    description="A general-purpose host for the island's services."
  />
);
```

```hikari rust
fn identity_card() -> VNode {
    let card = hikari_components::theme::AboutBody(hikari_components::theme::AboutBodyProps {
        app_name: "Celestia Island".to_string(),
        version: "0.12.3".to_string(),
        tagline: Some("The island console".to_string()),
        description: Some("A general-purpose host for the island's services.".to_string()),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {identity_card()} } }
```

`description` solo también abre el bloque de créditos aunque no haya ningún crédito: la puerta es `credits.len() > 0 || description is non-empty`, así que una cadena de descripción vacía no aporta nada mientras una no vacía renderiza el bloque ella sola.

## Créditos, filas de especificación y enlaces

La línea de créditos es una frase ensamblada por partes para que un host pueda redactarla y ordenarla por idioma: una parte es o un tramo literal de `text` o un `name`, y un `name` con `href` pasa a ser un enlace real con la `face` propia de la parte, mientras un nombre sin uno se renderiza como texto plano `.s-about-modal-credit-name`. Las partes sin ninguno de los dos campos se descartan antes de construir la línea, y una línea sin ninguna parte superviviente no se renderiza en absoluto.

La tarjeta de especificación es `component_versions`: una fila por componente, una etiqueta más una celda de valor. La celda de valor contiene el `value` monoespaciado y, cuando está definido, una píldora de tono `meta`; un **`value` vacío descarta la celda monoespaciada**, que es la forma deliberada para un componente que no tiene versión que informar: la fila se lee entonces como la etiqueta de la píldora de tono sola. `meta_tone` es `neutral` (predeterminado), `positive`, `caution` o `danger`, y nunca se infiere del texto.

```hikari tsx
import { HkAboutBody, type HAboutComponentVersion, type HAboutCredit } from "@celestia-island/hikari";

const credits: HAboutCredit[] = [
  { text: "Built by " },
  { name: "Celestia Island", href: "https://example.com", face: "plain" },
  { text: ", maintained by " },
  { name: "the island team" },
];
const versions: HAboutComponentVersion[] = [
  { label: "WebUI", value: "0.12.3", meta: "production", metaTone: "positive" },
  { label: "Gateway", value: "control-7c1e2a4", meta: "staging", metaTone: "caution" },
  { label: "Node engine", value: "", meta: "not wired up", metaTone: "danger" },
];

export default () => (
  <HkAboutBody appName="Celestia Island" version="0.12.3" credits={credits} componentVersions={versions} />
);
```

```hikari rust
fn credits_card() -> VNode {
    let credits = vec![
        hikari_components::theme::AboutCredit {
            text: Some("Built by ".to_string()),
            ..Default::default()
        },
        hikari_components::theme::AboutCredit {
            name: Some("Celestia Island".to_string()),
            href: Some("https://example.com".to_string()),
            face: Some(hikari_components::theme::AboutLinkFace::Plain),
            ..Default::default()
        },
        hikari_components::theme::AboutCredit {
            text: Some(", maintained by ".to_string()),
            ..Default::default()
        },
        hikari_components::theme::AboutCredit {
            name: Some("the island team".to_string()),
            ..Default::default()
        },
    ];
    let versions = vec![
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
    ];
    let card = hikari_components::theme::AboutBody(hikari_components::theme::AboutBodyProps {
        app_name: "Celestia Island".to_string(),
        version: "0.12.3".to_string(),
        credits,
        component_versions: versions,
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {credits_card()} } }
```

Las dos tarjetas construyen las mismas frases con las mismas partes. La única diferencia visible es la del espejo: un enlace solo de icono imprime el nombre de la marca como texto (véanse los deltas abajo), y por eso también los nombres de crédito de arriba son texto plano en lugar de chips salvo que una `face` pida uno.

## Enlaces, registros, telón de fondo y los deltas del espejo

`licenses` y `links` se renderizan cada uno como un grupo de chips cuando su lista en crudo no está vacía, con el filtro de visibilidad aplicado dentro de cada grupo: una entrada que no lleve ni `label` ni `icon` se descarta, así que no puede publicarse un ancla invisible pero enfocable con una URL en crudo como nombre. `face` es la presentación —`chip` (predeterminado, la etiqueta fantasma), `plain` (texto desnudo) o `accent` (texto desnudo en el color primario)— y el nombre accesible se resuelve como `aria_label`, después la etiqueta, después el nombre de marca del icono, y después el `href` en crudo.

`footer_links` son los registros legales y tienen dos formas: `filings_as_chips` los renderiza como su propio grupo de chips `data-slot="filings"` (la dirección de escritorio), mientras el valor predeterminado renderiza la fila de texto desnuda `.s-about-modal-footer-links` (la dirección de modal). El copyright es incondicional: un `Badge` atenuado que lee `© {year} {holder}`, donde el titular es `copyright` o, si no, `app_name`.

**[D]** Donde el espejo se aparta de Vue, deliberadamente: **no hay glifo de marca**: el conjunto lucide incluido no tiene marca de GitHub, así que un enlace solo de icono muestra «GitHub» como texto en lugar de una marca; `backdrop` es un `Element` (Vue toma una fábrica) y viaja en una capa hermana recortada e inerte al puntero, `aria-hidden`; el año se calcula a partir de `platform::now_timestamp()` mediante un convertidor de calendario puro en lugar de `new Date().getFullYear()`; y las reglas de visibilidad, aria y tono se exportan como funciones puras (`about_visible_links`, `about_link_aria_label`, `about_meta_tone`, …) para que un host pueda precalcular las mismas decisiones. Otra asimetría merece decirse claramente: `children` (el contenido final del host, el slot predeterminado de Vue) es un `Option<Element>` en el espejo, anexado tras el pie de copyright.

```hikari tsx
import { HkAboutBody, type HAboutLink } from "@celestia-island/hikari";

const licenses: HAboutLink[] = [
  { label: "SySL-1.0", href: "https://example.com/license" },
  { label: "BUSL-1.1", href: "https://example.com/busl", face: "plain" },
];
const links: HAboutLink[] = [
  { label: "celestia.example", href: "https://example.com", face: "accent" },
  { href: "https://example.com/home", icon: "github", ariaLabel: "Project home" },
];
const filings: HAboutLink[] = [{ label: "Privacy", href: "https://example.com/privacy", face: "accent" }];

export default () => (
  <HkAboutBody
    appName="Celestia Island"
    version="0.12.3"
    copyright="Celestia Island contributors"
    licenses={licenses}
    links={links}
    footerLinks={filings}
    filingsAsChips
  />
);
```

```hikari rust
fn links_card() -> VNode {
    let licenses = vec![
        hikari_components::theme::AboutLink {
            label: Some("SySL-1.0".to_string()),
            href: "https://example.com/license".to_string(),
            ..Default::default()
        },
        hikari_components::theme::AboutLink {
            label: Some("BUSL-1.1".to_string()),
            href: "https://example.com/busl".to_string(),
            face: Some(hikari_components::theme::AboutLinkFace::Plain),
            ..Default::default()
        },
    ];
    let links = vec![
        hikari_components::theme::AboutLink {
            label: Some("celestia.example".to_string()),
            href: "https://example.com".to_string(),
            face: Some(hikari_components::theme::AboutLinkFace::Accent),
            ..Default::default()
        },
        hikari_components::theme::AboutLink {
            label: None,
            href: "https://example.com/home".to_string(),
            icon: Some(hikari_components::theme::AboutLinkIcon::Github),
            aria_label: Some("Project home".to_string()),
            ..Default::default()
        },
    ];
    let card = hikari_components::theme::AboutBody(hikari_components::theme::AboutBodyProps {
        app_name: "Celestia Island".to_string(),
        version: "0.12.3".to_string(),
        copyright: Some("Celestia Island contributors".to_string()),
        licenses,
        links,
        footer_links: vec![hikari_components::theme::AboutLink {
            label: Some("Privacy".to_string()),
            href: "https://example.com/privacy".to_string(),
            face: Some(hikari_components::theme::AboutLinkFace::Accent),
            ..Default::default()
        }],
        filings_as_chips: true,
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {links_card()} } }
```

La entrada solo de icono del espejo imprime «GitHub» donde Vue dibujaría la marca; todo lo demás —las dos caras de chip, el grupo de chips de registros, la anulación del titular del copyright— se renderiza idéntico. `backdrop` se deja deliberadamente fuera de ambas tarjetas: es un subárbol decorativo y nada de él es visible en una instantánea estática.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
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

### Rust

**Propiedades** — `AboutBody`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `app_name` | `String` | `""` | Application display name (Vue: required). |
| `version` | `String` | `""` | Application version (e.g. "0.1.4"; Vue: required). |
| `logo_src` | `Option<String>` | `None` | Optional logo image URL — replaces the first-letter tile. |
| `tagline` | `Option<String>` | `None` | Optional one-liner beside the version (the app tagline). |
| `description` | `Option<String>` | `None` | Optional centered small line under the credits (organization blurb). |
| `credits` | `Vec<AboutCredit>` | `[]` | Credits sentence: text runs and linked names. |
| `licenses` | `Vec<AboutLink>` | `[]` | License links (e.g. SySL-1.0 / BUSL-1.1), rendered centered. |
| `component_versions` | `Vec<AboutComponentVersion>` | `[]` | Software-component version rows (WebUI / engines). |
| `copyright` | `Option<String>` | `None` | Copyright holder in the footer (defaults to the app name). |
| `links` | `Vec<AboutLink>` | `[]` | External links (site domains, the project's GitHub home). |
| `footer_links` | `Vec<AboutLink>` | `[]` | Legal links above the copyright (ICP filings). |
| `filings_as_chips` | `bool` | `false` | Render the legal filings as a chip group instead of the bare footer-text row (the desktop surface's standing direction). |
| `backdrop` | `Option<Element>` | `None` | Decorative backdrop subtree, rendered behind the content inside a clipped, pointer-inert layer (Vue: a factory; see the header delta). |
| `children` | `Option<Element>` | `None` | Host tail content, appended after the copyright footer (Vue: the default slot). |

<!-- api:end -->

## Accesibilidad

- La tarjeta abre con un `h2` que contiene el nombre de la aplicación y termina en un elemento `footer` con la insignia de copyright; la línea de versión es un `p`. Un lector puede navegar por título hasta la identidad en lugar de tener que oír primero la prosa de créditos.
- Todo enlace es un `<a href>` real con `target="_blank"` y `rel="noopener noreferrer"`. Un enlace con etiqueta toma su etiqueta como nombre; un enlace solo de icono toma el `aria_label` explícito, si no el nombre de marca del icono; una entrada que no tenga ni etiqueta ni icono se filtra, así que no hay ningún objetivo enfocable con solo una URL en crudo como nombre.
- El `·` antes del eslogan es `aria-hidden`, así que la línea de versión se lee como «Version 0.12.3, The island console». El `img` del logo lleva `alt=""` y el mosaico de letra es texto decorativo.
- La tarjeta de especificación es marcado `span` dentro de filas `div`, ni una tabla ni una lista de descripción, así que nada la anuncia como un conjunto. Un host que necesite introducir las filas de versión como grupo debería poner su propio título etiquetado encima de la tarjeta en lugar de confiar en las filas.
- Cuando `backdrop` está definido, se renderiza `aria-hidden="true"` dentro de una capa recortada e inerte al puntero, así que la ilustración decorativa nunca entra en el árbol de accesibilidad ni en el orden de tabulación.
- El cuerpo mismo no lleva referente, rol ni nombre: es contenido, y lo que lo envuelva (el diálogo, un panel de ajustes) posee el referente y el nombre accesible.

## Componentes relacionados

- [AboutModal](./about-modal.md) — la ventana centrada que monta este cuerpo; posee el título, la ✕, la pulsación en la superposición y el ancho.
