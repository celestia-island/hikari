---
title: AuthSubmitButton Botón de envío de autenticación
icon: circle-arrow-right
component:
  layer: layer1
  group: buttons
  order: 70
  vue: HkAuthSubmitButton
  rust: AuthSubmitButton
---

# AuthSubmitButton Botón de envío de autenticación

`HkAuthSubmitButton` es el control de envío de un formulario de inicio de sesión o registro: un [Button](./button.md) a nivel de bloque que ejecuta el ciclo de vida del desafío de autenticación por el host y muestra hasta dónde llegó. Una pulsación pide al backend un desafío de prueba de trabajo, lo resuelve, consigue un token de captcha cuando el flujo lo necesita y, por último, entrega el contexto ensamblado a `doSubmit`. Mientras eso corre el botón muestra su aspecto de carga —un indicador junto a la leyenda— y un fallo se muestra como una línea de error bajo el botón.

- Un envío de formulario corriente que no necesite nada de esto es un [Button](./button.md) con `type="submit"`.
- Una redirección de proveedor único tiene su propio control, [HkAuthSsoButton](./auth-sso-button.md).

## Importación

```tsx
import { HkAuthSubmitButton } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AuthSubmitButton, ButtonSize, ButtonVariant
use hikari_components::prelude::*; // rsx!, VNode
```

## Estados

`label` es obligatoria. `loading` es la marca en curso propia del host; `disabled` bloquea el botón además del bloqueo de ocupado incorporado; `error` renderiza la línea bajo el botón. El espejo de Rust toma las mismas tres props; lo que no toma es el ciclo de vida: véanse las notas de abajo.

```hikari tsx
import { HkAuthSubmitButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "flex", flexDirection: "column", gap: "16px", maxWidth: "320px" };
const noop = async () => {};

export default () => (
  <div style={column}>
    <HkAuthSubmitButton label="Sign in" block doSubmit={noop} />
    <HkAuthSubmitButton label="Sign in" block loading doSubmit={noop} />
    <HkAuthSubmitButton label="Sign in" block disabled doSubmit={noop} />
    <HkAuthSubmitButton label="Sign in" block error="Invalid credentials" doSubmit={noop} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:16px;max-width:320px",
        AuthSubmitButton { label: Some("Sign in".to_string()), block: true }
        AuthSubmitButton { label: Some("Sign in".to_string()), block: true, loading: true }
        AuthSubmitButton { label: Some("Sign in".to_string()), block: true, disabled: true }
        AuthSubmitButton { label: Some("Sign in".to_string()), block: true, error: Some("Invalid credentials".to_string()) }
    }
}
```

## Tamaño y variante

Sin `block` el botón conserva su ancho natural. `size` y `variant` son los del botón subyacente; la forma de Rust acepta el conjunto completo de variantes de botón.

```hikari tsx
import { HkAuthSubmitButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" };
const noop = async () => {};

export default () => (
  <div style={row}>
    <HkAuthSubmitButton label="Continue" doSubmit={noop} />
    <HkAuthSubmitButton label="Continue" size="lg" doSubmit={noop} />
    <HkAuthSubmitButton label="Continue" variant="secondary" doSubmit={noop} />
    <HkAuthSubmitButton label="Continue" variant="ghost" size="sm" doSubmit={noop} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center;flex-wrap:wrap",
        AuthSubmitButton { label: Some("Continue".to_string()) }
        AuthSubmitButton { label: Some("Continue".to_string()), size: ButtonSize::Lg }
        AuthSubmitButton { label: Some("Continue".to_string()), variant: ButtonVariant::Secondary }
        AuthSubmitButton { label: Some("Continue".to_string()), variant: ButtonVariant::Ghost, size: ButtonSize::Sm }
    }
}
```

## Interacción

`doSubmit` es obligatorio y es el final del ciclo de vida. `onGetChallenge` devuelve el desafío de prueba de trabajo o `null` para saltarlo; `solver` sustituye al solucionador incorporado; `onCaptcha` devuelve un token o `null`. `solvingLabel` sustituye la leyenda mientras se resuelve el desafío; por defecto la leyenda se mantiene y aparece un indicador a su lado. Cualquier cosa que lance una excepción se informa mediante el evento `error`. El ejemplo ejecuta todo el ciclo con un desafío pequeño; una instantánea de Rust no puede participar, porque una instantánea nunca ejecuta un manejador.

```hikari tsx
import { ref } from "vue";
import { HkAuthSubmitButton } from "@celestia-island/hikari";

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export default () => {
  const error = ref<string>();
  const signedIn = ref(false);
  return (
    <div style={{ maxWidth: "320px" }}>
      <HkAuthSubmitButton
        label="Sign in"
        block
        solvingLabel="Solving the challenge…"
        error={error.value}
        onGetChallenge={async () => ({ seed: "docs-demo", bits: 8 })}
        doSubmit={async () => {
          await wait(400);
          signedIn.value = true;
        }}
        onError={(message) => {
          error.value = message;
        }}
      />
      <p>{signedIn.value ? "Signed in." : "Not signed in yet."}</p>
    </div>
  );
};
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `label` | `String` | — | ✓ |
| `solvingLabel` | `String` | `undefined` | — |
| `loading` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `error` | `String` | `undefined` | — |
| `block` | `Boolean` | `false` | — |
| `size` | <code>String as () =&gt; "sm" &#124; "md" &#124; "lg"</code> | `"md"` | — |
| `variant` | <code>String as () =&gt; "primary" &#124; "secondary" &#124; "ghost"</code> | `"primary"` | — |
| `onGetChallenge` | <code>Function as PropType&lt;() =&gt; Promise&lt;PowChallenge &#124; null&gt;&gt;</code> | `undefined` | — |
| `solver` | `Function as PropType<(c: PowChallenge) => Promise<number>>` | `undefined` | — |
| `onCaptcha` | <code>Function as PropType&lt;() =&gt; Promise&lt;string &#124; null&gt;&gt;</code> | `undefined` | — |
| `doSubmit` | `Function as PropType<(ctx: AuthSubmitContext) => Promise<void>>` | — | ✓ |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `error` | `string` |

### Rust

**Propiedades** — `AuthSubmitButton`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `label` | `Option<String>` | `None` | Submit caption (Vue: `label`, required); `None` uses the locale string. |
| `solving_label` | `Option<String>` | `None` | Caption shown while the challenge is being solved (Vue: `solvingLabel`). |
| `loading` | `bool` | `false` | External in-flight state (the consumer's request/in-flight flag). |
| `solving` | `bool` | `false` | In-component challenge state — Vue's local `solving` ref, promoted to a controlled prop (see the file header delta). |
| `disabled` | `bool` | `false` | Extra guard on top of the built-in busy lock. |
| `error` | `Option<String>` | `None` | Failure message rendered under the button (Vue: `error`). |
| `block` | `bool` | `false` | Full-width presentation (Vue: `block`). |
| `size` | `ButtonSize` | `ButtonSize::Md` | Button size step (Vue: <code>"sm" &#124; "md" &#124; "lg"</code>, default `md`). |
| `variant` | `ButtonVariant` | `ButtonVariant::Primary` | Button voice (Vue: <code>"primary" &#124; "secondary" &#124; "ghost"</code>, default `primary`). |
| `on_submit` | `Option<EventHandler<()>>` | `None` | The click intent — Vue's `doSubmit` entry point (the challenge lifecycle itself is host-owned; see the file header delta). |
| `class` | `String` | `""` | Host class, appended to the `.s-auth-submit` wrapper (Vue falls `attrs.class` through to the root element). |

<!-- api:end -->

## Notas

- El espejo de Rust no guarda estado (el contrato de estado del libro mayor): `solving` es una prop que el host cambia mientras corre su propio trabajo de desafío, y las cuatro devoluciones de llamada se colapsan en una única intención de clic, `on_submit`. El aspecto de ocupado es idéntico: `loading || solving`.
- En la forma de Rust `label` es opcional y recurre a la cadena de idioma; en Vue es obligatoria.
- Una segunda pulsación mientras el botón está ocupado se descarta; no encola otra ronda.

## Accesibilidad

- El botón hereda el comportamiento del botón: un `<button>` real, `aria-busy` y el atributo nativo `disabled` mientras está ocupado.
- La línea de error es un párrafo simple bajo el botón. Léala con una región viva o asóciela explícitamente (`aria-describedby`) en el formulario circundante cuando el flujo lo requiera.

## Componentes relacionados

- [Button](./button.md) — el botón subyacente.
- [HkAuthSsoButton](./auth-sso-button.md) — un disparador de redirección de proveedor único.
