---
title: Tarjeta de autenticación
icon: id-card-lanyard
component:
  layer: layer3
  group: auth-identity
  order: 10
  vue: HkAuthCard
  rust: AuthCard
---

# AuthCard Tarjeta de autenticación

`HkAuthCard` es el envoltorio en el que se dibuja toda superficie de inicio de sesión de Celestia: una cabecera centrada (un logo opcional, el título, un subtítulo opcional) sobre un cuerpo de formulario en columna, y una franja de pie opcional para las filas que se sitúan bajo un formulario: recordarme, un consentimiento de protocolo, un enlace de «crear cuenta». Posee el marco de la tarjeta y la transición suave de altura, nunca un campo.

`AuthCard` es el espejo de Rust de ese envoltorio, en `hikari_components::auth` (alcanzable desde la raíz del crate, a diferencia de los espejos `theme::`).

- Recurra a ella cuando la superficie *sea* un formulario: inicio de sesión, registro, configuración inicial. Una pantalla sin formulario —una portada de relé, un intercambio de callback, una página de éxito de terminal— es [AuthHandoff](./auth-handoff.md), que pinta la misma gramática `.s-auth-card` dentro de [AuthScreen](./auth-screen.md).
- La tarjeta es un marco, no un sistema de formularios: los campos, los avisos de validación y el botón de envío son marcado del host, y la disposición de slots de la tarjeta es todo el contrato (cabecera / cuerpo / pie, descritos abajo).
- La tarjeta **no incluye hoja de estilos propia**. Su geometría es el vocabulario `s-*` de autenticación en `packages/vue/src/styles/admin-tokens.scss`; un host que renderice la forma de Rust debe cargar la capa de cromo `vue-admin-tokens` para que la tarjeta se pinte en absoluto.

## Importación

```tsx
import { HkAuthCard } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AuthCard
use hikari_components::prelude::*; // AuthCardProps, rsx!, VNode
```

La forma en Rust es una función simple, `AuthCard(AuthCardProps { … })`; dentro de `rsx!` la forma de elemento es `AuthCard { … }`. Los cuatro slots se asignan uno a uno: el slot `logo` de Vue es `logo`, el slot predeterminado es `children` (que tiene valor predeterminado, así que es un `Element` desnudo: escriba `children: rsx! { … }`, no `Some(…)`), y `footer` es `footer`, un `Option<Element>`, así que ese toma `Some(rsx! { … })`.

## El marco, y lo que recibe cada slot

La raíz es un envoltorio, `div.s-auth-card-height`, alrededor de `div.s-auth-card`: el envoltorio existe para el contrato de altura descrito en la sección siguiente, y para nada más. Dentro de la tarjeta las filas son fijas: `div.s-auth-header` (logo, `h1.s-auth-title`, y `p.s-auth-subtitle` solo cuando el subtítulo no está vacío), `div.s-auth-form` para el cuerpo, y `div.s-auth-footer` cuando se dio un slot de pie.

`footer` es una **columna** flex dimensionada a su fila más ancha y centrada en la tarjeta: cada hijo del slot es su propia fila y las filas comparten un borde izquierdo. Una fila que deba leerse como una línea tiene que ser un único elemento hijo: dos hijos de nivel superior nunca comparten línea. El bloque `methods` retirado entre formulario y pie ya no está (la elección de método vive en el grupo de segmentos del flujo, nunca en filas apiladas bajo un formulario).

El límite de ancho es una propiedad personalizada, `--hk-auth-card-max-width` (reserva `28rem`): defínala en cualquier ancestro para limitar de una vez todas las superficies de autenticación.

```hikari tsx
import { HkAuthCard, HkButton, HkCheckbox, HkInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const field: CSSProperties = { display: "grid", gap: "12px" };
const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center" };

export default () => (
  <HkAuthCard
    title="Sign in"
    subtitle="Continue to your workspace"
    v-slots={{
      logo: () => <span style={{ fontWeight: "700" }}>Celestia</span>,
      default: () => (
        <div style={field}>
          <HkInput label="Email" type="email" placeholder="you@example.com" />
          <HkButton variant="primary" block>Continue</HkButton>
        </div>
      ),
      footer: () => [
        <span style={row}>
          <HkCheckbox modelValue={false} label="Remember me" />
        </span>,
        <a href="#reset">Forgot your password?</a>,
      ],
    }}
  />
);
```

```hikari rust
rsx! {
    AuthCard {
        title: "Sign in".to_string(),
        subtitle: Some("Continue to your workspace".to_string()),
        logo: Some(rsx! { span { style: "font-weight:700", "Celestia" } }),
        children: rsx! {
            div { style: "display:grid;gap:12px",
                Input {
                    label: Some("Email".to_string()),
                    input_type: Some("email".to_string()),
                    placeholder: Some("you@example.com".to_string()),
                }
                Button { variant: ButtonVariant::Primary, block: true, "Continue" }
            }
        },
        footer: Some(rsx! {
            span { style: "display:flex;gap:8px;align-items:center",
                Checkbox { checked: false, label: Some("Remember me".to_string()) }
            }
            a { href: "#reset", "Forgot your password?" }
        }),
    }
}
```

## El contrato de altura suave

El contenido de la tarjeta lo dirige el consumidor —las pestañas de canal intercambian cuerpos, aparecen avisos de validación, un cambio de idioma refluye las etiquetas— y su altura saltaría de otro modo entre dos disposiciones. El envoltorio posee una `height` explícita y anima hacia la altura natural de la tarjeta:

- **montaje**: el envoltorio siembra su altura desde `offsetHeight` mientras el estado de animación es imposible, así que el primer pintado nunca anima;
- un `ResizeObserver` sobre la tarjeta (no sobre el envoltorio) se dispara ante un cambio impulsado por el contenido; los cambios menores de 1px se ignoran para que el ruido de redondeo no inicie un ciclo;
- un cambio real añade `s-auth-card--measuring` —el único lugar donde se aplica `overflow: hidden`—, reescribe después la altura, y la transición CSS anima el envoltorio;
- el recorte lo libera el propio `transitionend` del envoltorio (`propertyName === "height"`) y, si nunca llega, un temporizador de respaldo de 450 ms. Entre animaciones la tarjeta no lleva recorte, así que su sombra, sus anillos de foco y sus popovers nunca se cortan en reposo;
- `prefers-reduced-motion: reduce` desactiva la transición, así que el observador escribe la altura directamente **sin** abrir una ventana de medición (un recorte mantenido hasta el respaldo cortaría la sombra sin que nada animase para enmascararlo).

`smoothHeight: false` opta por salir del todo: el envoltorio se sigue renderizando (la forma del DOM se mantiene estable) pero no se instala ningún estilo de altura, ni observador, ni escuchas. La prop se lee **una vez al montar**: las alternancias en tiempo de ejecución se ignoran, así que remonte con una `:key` distinta para aplicar un valor nuevo. Sin `ResizeObserver` el componente se degrada de la misma forma.

`[D]` El `AuthCard` de Rust acepta `smooth_height` y es **inerte**: el espejo no tiene el emparejamiento de ref más observador por elemento, así que no se siembra ninguna altura y los cambios de altura saltan. El envoltorio `.s-auth-card-height` se sigue renderizando, así que los selectores del host que nombran `.s-auth-card` como hijo directo siguen funcionando, y la transición de la hoja y el opt-out de movimiento reducido quedan inofensivos sin él.

```hikari tsx
import { HkAuthCard } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "grid", gap: "16px" }}>
    <HkAuthCard title="Animated" subtitle="The wrapper tracks the natural height">
      <p>Short body.</p>
    </HkAuthCard>
    <HkAuthCard smoothHeight={false} title="Static" subtitle="Height changes snap">
      <p>Short body.</p>
    </HkAuthCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        AuthCard {
            title: "Animated".to_string(),
            subtitle: Some("The wrapper tracks the natural height".to_string()),
            children: rsx! { p { "Short body." } },
        }
        AuthCard {
            title: "Static".to_string(),
            subtitle: Some("Height changes snap".to_string()),
            smooth_height: false,
            children: rsx! { p { "Short body." } },
        }
    }
}
```

## Límites de ancho: una propiedad, tres preajustes

Vue publica el límite **solo** como propiedad personalizada. La forma de Rust añade `max_width`, que toma `sm` (22rem), `md` (el `28rem` canónico) o `lg` (36rem), o cualquier valor `max-width` de CSS pasado tal cual; el espejo resuelve el preajuste y publica el mismísimo `--hk-auth-card-max-width` en línea en el envoltorio, así que el envoltorio y la tarjeta se quedan en un único número por construcción. Un `max_width` en blanco o solo de espacios cuenta como sin definir: no se emite ningún atributo `style` y gobierna la reserva `28rem` de la hoja: la misma forma que Vue poniendo la propiedad a nada.

`class` es una prop explícita de Rust añadida al envoltorio (Vue hace caer `attrs.class` en el mismo sitio); el paso directo de `style` en crudo retirado se sustituye por `max_width`.

```hikari tsx
import { HkAuthCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const three: CSSProperties = { display: "grid", gap: "16px", gridTemplateColumns: "repeat(3, minmax(0, 1fr))" };

export default () => (
  <div style={three}>
    <HkAuthCard title="Default" subtitle="28rem">
      <p>Body.</p>
    </HkAuthCard>
    <HkAuthCard title="Capped" subtitle="The sheet's own cap">
      <p>Body.</p>
    </HkAuthCard>
    <HkAuthCard title="Footer" subtitle="Rows share one left edge" v-slots={{ footer: () => <span>Terms</span> }}>
      <p>Body.</p>
    </HkAuthCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;grid-template-columns:repeat(3,minmax(0,1fr))",
        AuthCard {
            title: "Default".to_string(),
            subtitle: Some("28rem".to_string()),
            children: rsx! { p { "Body." } },
        }
        AuthCard {
            title: "Capped".to_string(),
            subtitle: Some("18rem via the property".to_string()),
            max_width: Some("18rem".to_string()),
            children: rsx! { p { "Body." } },
        }
        AuthCard {
            title: "Footer".to_string(),
            subtitle: Some("Rows share one left edge".to_string()),
            children: rsx! { p { "Body." } },
            footer: Some(rsx! { span { "Terms" } }),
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
| `title` | `String` | — | ✓ |
| `subtitle` | `String` | `""` | — |
| `smoothHeight` | `Boolean` | `true` | — |

### Rust

**Propiedades** — `AuthCard`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `title` | `String` | `""` | Header title (Vue: `title`, required). |
| `subtitle` | `Option<String>` | `None` | Header subtitle; empty/absent renders no line. |
| `logo` | `Option<Element>` | `None` | Header logo slot (Vue: the `logo` slot), rendered before the title inside `.s-auth-header`. |
| `children` | `Element` | `(empty)` | Card body — Vue's default slot, rendered inside `.s-auth-form`. |
| `footer` | `Option<Element>` | `None` | The `footer` slot: one centered row per child under the card body. |
| `smooth_height` | `bool` | `true` | Vue: `smoothHeight` (default true). |
| `max_width` | `Option<String>` | `None` | Card cap: a preset name (`sm` / `md` / `lg`) or any CSS `max-width` value; unset keeps the sheet's own `28rem` fallback. |
| `class` | `String` | `""` | Host class, appended to the `.s-auth-card-height` wrapper (Vue falls `attrs.class` through to the root element). |

<!-- api:end -->

## Accesibilidad

- La cabecera es el título de la tarjeta: `title` pasa a ser un `h1`, así que una página con una tarjeta de autenticación tiene exactamente un título de nivel superior. Una superficie que ya tenga un `h1` (un shell con su propio título de página) obtiene un segundo: la tarjeta no tiene mando de nivel de título.
- `subtitle` es un `<p>`, no un título, y se omite por completo cuando está vacío, así que una cadena vacía nunca deja un párrafo vacío en el árbol accesible.
- La tarjeta no añade ningún referente ni rol ARIA propio: el nombre y la agrupación vienen de lo que el host ponga dentro. Envuelva el cuerpo en un `<form>` real para obtener semántica de formulario; el pie es un `div` simple cuyas filas son lo que el host escribió.
- El slot del logo se renderiza **antes** del `h1` en la misma cabecera, así que un logo de texto se lee antes que el título. Un logo `<img>` necesita su propio `alt`; una marca decorativa debería tomar `alt=""` para que se omita.
- `--hk-auth-card-max-width` solo cambia el ancho pintado; no añade ningún contrato de reflujo, y la tarjeta nunca se desplaza internamente: un pie largo hace la tarjeta más alta, no desplazable.
- El envoltorio de altura suave es un `div` simple con una transición. Su recorte de medición dura como mucho una transición (o 450 ms), y nunca se aplica en reposo, así que no puede ocultar un elemento enfocado del árbol de accesibilidad ni del puntero más tiempo que la animación.

## Componentes relacionados

- [AuthScreen](./auth-screen.md) — el envoltorio de página completa que centra esta tarjeta entre una franja de cabecera y un pie de cumplimiento.
- [AuthHandoff](./auth-handoff.md) — las pantallas de inicio de sesión sin formulario (redirección, completando, éxito, fallo, expirado).
- [AuthSubmitButton](./auth-submit-button.md) — el control de envío que pertenece al cuerpo de la tarjeta.
