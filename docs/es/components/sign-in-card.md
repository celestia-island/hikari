---
title: Tarjeta de inicio de sesión
icon: user
component:
  layer: layer3
  group: auth-identity
  order: 601
  vue: HkSignInCard
  rust: SignInCard
  parent: login-flow
---

# SignInCard Tarjeta de inicio de sesión

`HkSignInCard` pertenece a [LoginFlow](./login-flow.md): es el cuerpo de credenciales —un campo de nombre de usuario, un campo de contraseña opcional y un envío como bloque— que el flujo monta dentro del marco de su propia tarjeta para cada canal `credentials`. También es una tarjeta completa por sí misma, así que un diálogo de ajustes o un formulario de invitación puede pedir nombre y contraseña sin arrastrar la maquinaria de canales.

- Móntela sola cuando la superficie posea su propio marco; pase `bare` cuando ya exista un marco del host y solo deba intercambiarse el cuerpo: exactamente así la usa [LoginFlow](./login-flow.md).
- La tarjeta recoge valores y emite una intención; nunca habla con un backend, así que cada aplicación conserva su propio cliente de autenticación mientras el lenguaje visual se mantiene idéntico.
- Un segundo factor es [MfaVerifyCard](./mfa-verify-card.md); una lista de una fila por proveedor es [AuthChannelList](./auth-channel-list.md).

## Importación

```tsx
import { HkSignInCard } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SignInCard
use hikari_components::prelude::*; // SignInCardProps, SignInSubmit, rsx!, VNode
```

La forma en Rust es una función simple, `SignInCard(SignInCardProps { … })`. Los dos campos están presentes incondicionalmente en la estructura de props (`title` y `username_type` llevan valores predeterminados), así que un campo omitido es un valor predeterminado y no un error. La única diferencia estructural se explica en la segunda sección: Vue guarda las dos cadenas en refs, y el espejo es completamente controlado.

## La tarjeta de dos campos y la tarjeta primero-cuenta

`passwordField` (predeterminado `true`) decide si el campo de contraseña existe en absoluto. Los flujos primero-cuenta pasan `false`: el campo se **omite**, no se oculta, así que ningún gestor de credenciales ofrece guardar una contraseña que la tarjeta nunca recoge. `submit` se dispara entonces con una contraseña vacía, y la prueba real ocurre en el paso siguiente del host.

La tarjeta se niega a enviar mientras está ocupada (`loading` o `disabled`), con un nombre de usuario en blanco, o —solo mientras `passwordField` está activo— con una contraseña vacía. El nombre de usuario se recorta antes de emitirse; la contraseña viaja en crudo. El botón de enviar lleva la misma guarda que su expresión `disabled`, más el estado en curso mediante su propia prop `loading`.

```hikari tsx
import { HkSignInCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px", width: "360px" };

export default () => (
  <div style={frame}>
    <HkSignInCard
      title="Sign in"
      subtitle="Continue with your account"
      initialUsername="ada"
      submitLabel="Sign in"
    />
    <HkSignInCard
      title="Continue"
      subtitle="We will ask for your password on the next step"
      usernameType="email"
      usernamePlaceholder="name@example.com"
      passwordField={false}
      submitLabel="Continue"
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:360px",
        SignInCard {
            title: "Sign in".to_string(),
            subtitle: Some("Continue with your account".to_string()),
            username: "ada".to_string(),
            submit_label: Some("Sign in".to_string()),
        }
        SignInCard {
            title: "Continue".to_string(),
            subtitle: Some("We will ask for your password on the next step".to_string()),
            username_type: "email".to_string(),
            username_placeholder: Some("name@example.com".to_string()),
            password_field: false,
            submit_label: Some("Continue".to_string()),
        }
    }
}
```

`[D]` Las dos formas difieren en dónde viven las cadenas. Vue guarda `username` y `password` en refs locales, siembra la primera desde `initialUsername`, y emite `submit(username, password)`. El espejo es **completamente controlado**: el host posee las dos cadenas y recibe cada pulsación mediante `on_username_change` / `on_password_change`, y la intención llega como un `SignInSubmit { username, password }` en `on_submit`. `initialUsername` no tiene por lo tanto contrapartida en Rust: pasar el valor *es* la semilla. Una tarjeta que nunca ha recibido un nombre de usuario no muestra ninguna sugerencia, y ese contrato es idéntico en los dos lados.

## Autocompletar, marcadores de posición y la cabecera

`usernameAutocomplete` y `passwordAutocomplete` se resuelven de forma nula: gana un token explícito, y uno sin definir pasa por la política de credenciales en tiempo de ejecución de hikari: tokens estándar del navegador (`username` / `current-password`) en un navegador, tokens de supresión en el shell nativo. Un host que sepa más, pasa los tokens él mismo.

`usernamePlaceholder`, `submitLabel` y el marcador de posición de la contraseña recurren a las locales `hikari::signIn.*`, así que una tarjeta sin textos propios se lee igualmente en el idioma actual. `usernameType` cambia el campo a `"email"` para inicios de sesión por identificador. `title`, `subtitle` y `logoSrc` construyen la cabecera del shell; `logo` es el slot que gana sobre `logoSrc`.

```hikari tsx
import { HkSignInCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px", width: "360px" };

export default () => (
  <div style={frame}>
    <HkSignInCard
      title="Sign in"
      usernameType="email"
      usernamePlaceholder="name@example.com"
      usernameAutocomplete="email"
      passwordAutocomplete="current-password"
      initialUsername="ada@example.com"
    />
    <HkSignInCard title="Sign in" loading initialUsername="ada" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:360px",
        SignInCard {
            title: "Sign in".to_string(),
            username_type: "email".to_string(),
            username_placeholder: Some("name@example.com".to_string()),
            username_autocomplete: Some("email".to_string()),
            password_autocomplete: Some("current-password".to_string()),
            username: "ada@example.com".to_string(),
        }
        SignInCard {
            title: "Sign in".to_string(),
            loading: true,
            username: "ada".to_string(),
            password: "correct horse battery".to_string(),
        }
    }
}
```

`loading` es la marca en curso del host: desactiva **los dos** campos (no solo el botón) y alimenta el aspecto de ocupado del botón de enviar. La segunda tarjeta de arriba es ese estado. `[D]` El campo de contraseña de Vue es `HkInput variant="password"` —la superficie de matriz de puntos de hikari con el ojo de mantener para revelar—, mientras el espejo renderiza el `Input` simple con un `type="password"` nativo, porque esa superficie no tiene espejo en Rust; el `name` / `autocomplete` / `placeholder` se reenvían igualmente, así que el contrato es el mismo aunque el aspecto difiera.

## Un cuerpo desnudo dentro de un marco del host

`bare` renderiza solo el fragmento de credenciales —el `<form>` más el bloque de pie, con las mismas clases de envoltorio— y ningún shell de tarjeta, ni cabecera, ni slot `top`. Esa es la forma que [LoginFlow](./login-flow.md) monta dentro de su marco estable: cambiar de canal debe fundir el cuerpo, nunca disolver el shell a su alrededor. `bare` se lee una vez en el setup, como una forma estática: alternarlo remontando, no cambiando un ref.

```hikari tsx
import { HkSignInCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const shell: CSSProperties = {
  width: "360px",
  padding: "24px",
  borderRadius: "16px",
  border: "1px solid rgba(127,127,127,0.25)",
  display: "grid",
  gap: "16px",
};

export default () => (
  <div style={shell}>
    <h2 style={{ margin: 0, fontSize: "18px" }}>Sign in</h2>
    <HkSignInCard
      bare
      initialUsername="ada"
      usernameType="email"
      passwordField={false}
      submitLabel="Continue"
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px;padding:24px;border-radius:16px;border:1px solid rgba(127,127,127,0.25);display:grid;gap:16px",
        h2 { style: "margin:0;font-size:18px", "Sign in" }
        SignInCard {
            title: "Sign in".to_string(),
            username: "ada".to_string(),
            username_type: "email".to_string(),
            password_field: false,
            submit_label: Some("Continue".to_string()),
        }
    }
}
```

`[D]` El espejo no tiene interruptor `bare`, porque siempre compone la tarjeta entera: un host de Rust que posea un marco propio monta la cabecera él mismo y deja que `SignInCard` dibuje la tarjeta dentro, o dibuja el formulario directamente. El par de arriba muestra la comparación honesta —el cuerpo de Vue dentro de la cabecera del host, la tarjeta de Rust trayendo la suya— en lugar de fingir que las dos formas de DOM coinciden.

El slot `top` se renderiza entre la cabecera de la tarjeta y el formulario, **fuera** del `<form>`, así que una pulsación de pestaña o de SSO dentro de él nunca puede enviar; `usernameIcon` anula el glifo de usuario del campo de nombre de usuario, y `footer` se renderiza bajo el botón de enviar. Los dos se reenvían al shell solo cuando el host los pasa, así que nunca aparece una banda rellena vacía.

```hikari tsx
import { HkSignInCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

export default () => (
  <div style={frame}>
    <HkSignInCard
      title="Sign in"
      initialUsername="ada"
      v-slots={{
        top: () => <p style={{ margin: 0, fontSize: "13px" }}>Use the account your administrator gave you.</p>,
        footer: () => <p style={{ margin: 0, fontSize: "12px" }}>By continuing you accept the terms of use.</p>,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        SignInCard {
            title: "Sign in".to_string(),
            username: "ada".to_string(),
            top: Some(rsx! { p { style: "margin:0;font-size:13px", "Use the account your administrator gave you." } }),
            footer: Some(rsx! { p { style: "margin:0;font-size:12px", "By continuing you accept the terms of use." } }),
        }
    }
}
```

Los dos slots son `Option<Element>` en el lado de Rust, de ahí el envoltorio `Some(rsx! { … })`; el espejo reenvía cada uno solo cuando el host lo pasó, así que nunca se renderiza una banda rellena vacía.

**Rareza del código fuente.** La prop `title` de Vue documenta que es obligatoria («Card title (shell mode). Unused in `bare` mode») pero la declara con `default: ""`, y la tarjeta autónoma siempre la pasa a `HkAuthCard`, así que una tarjeta sin título renderiza un `<h1 class="s-auth-title"></h1>` vacío en lugar de fallar. Eso es un defecto, no comportamiento soportado: pase siempre un `title` en modo shell.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `title` | `String` | `""` | — |
| `subtitle` | `String` | `""` | — |
| `logoSrc` | `String` | `undefined` | — |
| `loading` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `usernameAutocomplete` | `String` | `undefined` | — |
| `passwordAutocomplete` | `String` | `undefined` | — |
| `submitLabel` | `String` | `undefined` | — |
| `usernameType` | `String` | `"text"` | — |
| `usernamePlaceholder` | `String` | `undefined` | — |
| `passwordField` | `Boolean` | `true` | — |
| `initialUsername` | `String` | `""` | — |
| `bare` | `Boolean` | `false` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `submit` | `string, string` |

### Rust

**Propiedades** — `SignInCard`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `title` | `String` | `""` | Card title (Vue: `title`, required). |
| `subtitle` | `Option<String>` | `None` | Card subtitle; empty/absent renders no line. |
| `logo_src` | `Option<String>` | `None` | Logo image URL (Vue: `logoSrc`); ignored when `logo` is set. |
| `logo` | `Option<Element>` | `None` | Logo slot (Vue: the `logo` slot) — wins over `logo_src`, like Vue. |
| `loading` | `bool` | `false` | External in-flight state; disables both fields and drives the submit button's loading look. |
| `disabled` | `bool` | `false` | Extra guard on top of the built-in empty-field gate (Vue: `disabled`). |
| `top` | `Option<Element>` | `None` | Content between the card header and the credential form (Vue: the `top` slot). |
| `username` | `String` | `""` | Controlled username value (Vue: the local `username` ref, seeded by `initialUsername`). |
| `password` | `String` | `""` | Controlled password value (Vue: the local `password` ref, always ""). |
| `username_placeholder` | `Option<String>` | `None` | Username placeholder; `None` falls back to the locale string. |
| `username_type` | `String` | `"text".to_string()` | Native username field type (Vue: `usernameType`, default `"text"`); switch to `"email"` for identifier logins. |
| `username_autocomplete` | `Option<String>` | `None` | Username autocomplete token; `None` uses the browser default (`username`). |
| `password_autocomplete` | `Option<String>` | `None` | Password autocomplete token; `None` uses the browser default (`current-password`). |
| `submit_label` | `Option<String>` | `None` | Submit caption; `None` falls back to the locale string. |
| `password_field` | `bool` | `true` | Render the password field at all (Vue: `passwordField`, default true). |
| `footer` | `Option<Element>` | `None` | Footer slot (remember-me, protocol links, …), forwarded to the card. |
| `on_username_change` | `Option<EventHandler<String>>` | `None` | Field updates (Vue: `update:modelValue` on each `HkInput`) — the host owns the values. |
| `on_password_change` | `Option<EventHandler<String>>` | `None` | Password field updates (Vue: `update:modelValue`). |
| `on_submit` | `Option<EventHandler<SignInSubmit>>` | `None` | The credential intent (Vue: the `submit` emit). |
| `class` | `String` | `""` | Host class, appended to the card's `.s-auth-card-height` wrapper (Vue falls `attrs.class` through to the root). |

<!-- api:end -->

## Accesibilidad

- Los campos de credenciales viven dentro de un `<form class="s-auth-credentials">` real cuyo manejador de envío cancela el comportamiento predeterminado y llama a la guarda propia de la tarjeta: pulsar Enter en cualquiera de los campos y pulsar el botón corren la misma comprobación, así que las dos vías no pueden discrepar.
- Los dos campos llevan atributos `name` (`signin-username` / `signin-password`) y tokens `autocomplete` explícitos, que es lo que permite a un gestor de contraseñas rellenarlos bien; en modo primero-cuenta el input de contraseña no existe en absoluto, así que nunca se le ofrece al gestor un campo que la tarjeta no va a enviar.
- El botón de enviar es un `<button>` nativo cuyo nombre accesible es su etiqueta visible; no hay ningún `aria-label` aparte que pueda desviarse del texto. `disabled` es el atributo nativo, así que el estado de ocupado lo retira del orden de tabulación; el estado en curso también llega por la presentación de carga propia del botón.
- La cabecera es un `h1` (el título de la tarjeta) seguido de un párrafo opcional; los campos tienen marcadores de posición pero la cabecera del shell no lleva ningún enlace `aria-labelledby` a ellos, así que un host que renderice varias tarjetas de autenticación en una página debería dar a cada una un `title` distinguible.
- En modo `bare` el fragmento se renderiza sin cabecera alguna; el nombre accesible del formulario depende entonces por completo del marcado del host, y por eso [LoginFlow](./login-flow.md) renderiza la cabecera sobre el cuerpo desnudo.

## Componentes relacionados

- [LoginFlow](./login-flow.md) — el panel del que esta tarjeta es el cuerpo de credenciales; monta esta tarjeta en modo `bare` y posee el cambio de canal y el intercambio de paso superior a su alrededor.
