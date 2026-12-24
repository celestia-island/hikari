---
title: Traspaso de autenticación
icon: log-out
component:
  layer: layer3
  group: auth-identity
  order: 30
  vue: HkAuthHandoff
---

# AuthHandoff Traspaso de autenticación

`HkAuthHandoff` es la pantalla de inicio de sesión que **no** es un formulario: la pantalla de relevo antes de que el navegador salga hacia un inicio de sesión central, el estado «completando» mientras se intercambia una llamada de vuelta, y los cuatro estados terminales: éxito, fallo, caducado y prohibido. Es la gramática de la tarjeta de autenticación (logotipo, título, descripción) montada sobre [AuthScreen](./auth-screen.md), gobernada por completo por una sola prop `status`.

- Recurra a ella en cualquier paso de inicio de sesión que no tenga campos: una redirección de inicio de sesión único, un manejador de retorno OAuth, una página a la que el usuario llega cuando el intercambio de token ya ha terminado.
- Es un componente **controlado**: no construye URLs ni lee ningún token. El host pasa `href` (o navega él mismo con el evento `redirect`) y decide qué significan `retry` y `back`.
- Una superficie con campos es [AuthCard](./auth-card.md); este componente solo pinta estado.

Este componente es **solo de Vue**: el crate de Rust no tiene ningún espejo `AuthHandoff`.

## Importación

```tsx
import {
  HkAuthHandoff,
  type HkAuthHandoffAction,
  type HkAuthHandoffStatus,
} from "@celestia-island/hikari";
```

`status` es la única prop obligatoria; todo lo demás tiene un valor predeterminado, y los valores predeterminados son lo que hace autosuficiente al componente: `title` recurre al copy de estado del bundle `hikari::authHandoff.*`, `delayMs` es `0`, y `actions` recurre a `["back"]` para `failed` / `expired` / `forbidden` y a ningún botón para los otros tres estados.

## Los seis estados

`status` es `"redirecting" | "completing" | "success" | "failed" | "expired" | "forbidden"`, y decide tres cosas independientes:

- **el copy**: el título predeterminado viene del bundle («Redirecting to sign-in…», «Completing sign-in…», «Signed in», «Sign-in could not be completed», «Your session expired. Sign in to continue.», «You do not have access to this page»). Pasar `title` lo anula por completo; pasar `description` añade una línea bajo él.
- **la región viva**: `redirecting` y `completing` son transitorios: la raíz es `role="status"` con `aria-live="polite"` y lleva la clase `is-transient`, y en el cuerpo se pinta un indicador centrado. `success`, `failed`, `expired` y `forbidden` son terminales: sin indicador, y los tres estados de rechazo cambian la raíz a `role="alert"`.
- **el cuerpo**: un indicador para los estados transitorios; una insignia de éxito (etiquetada con el mismo copy del bundle) para `success`, y solo cuando también se pasó un `title`; la fila de acciones en el resto de casos.

La raíz lleva además `hk-auth-handoff--<status>`, para que las hojas del host puedan apuntar a un solo estado. Una descripción de rechazo (fallo, caducidad o prohibición) no se renderiza como subtítulo: se renderiza como una [Alert](./alert.md) de error con la región viva desactivada, porque la raíz ya posee el anuncio.

### `forbidden` — con sesión iniciada, pero sin acceso aquí

`forbidden` es el estado para quien SÍ ha iniciado sesión y aun así no puede abrir esta superficie: una página solo para administradores, otro inquilino, una función que el plan no cubre. Comparte deliberadamente el mismo shell y la misma gramática de tarjeta que `failed` (un solo componente, sin una segunda superficie de acceso denegado), y sigue la gramática de error de la familia: título, una línea legible, una acción de recuperación. Su conjunto de acciones predeterminado es `["back"]`: un reintento no puede conceder un permiso, así que el reintento es la elección explícita del host (`actions={["retry", "back"]}`) para los rechazos que un segundo intento sí puede despejar.

```hikari tsx
import { HkAuthHandoff } from "@celestia-island/hikari";

export default () => (
  <HkAuthHandoff
    status="forbidden"
    title="Administrators only"
    description="This page needs the admin role. Ask a workspace owner to grant it."
    onBack={() => { window.location.assign("/"); }}
  />
);
```

Un rechazo que llega como código de proveedor se lee mejor con la tabla compartida: `description={oauthErrorLine(code, t)}` (véase [modos de inicio de sesión](./login-modes.md#códigos-de-error-de-inicio-de-sesión)).

```hikari tsx
import { HkAuthHandoff } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={stack}>
    <HkAuthHandoff status="redirecting" title="Redirecting to sign-in…" />
    <HkAuthHandoff status="completing" title="Completing sign-in…" />
  </div>
);
```

Como el shell reclama `min-height: 100dvh`, cada tarjeta de esa columna es un bloque del tamaño de la página; un host monta exactamente una de ellas a la vez, y las apila solo en un documento como este.

## El contrato de redirección

`redirecting` es el único estado que actúa por sí mismo. Al montar —y de nuevo cada vez que cambian `status`, `href` o `delayMs`— el componente arma un temporizador de `delayMs` milisegundos y después:

1. emite `redirect` con el destino (`href`, o la cadena vacía si no se dio);
2. lee lo que devolvió el manejador. `emit()` no puede devolver un valor, así que el escucha en crudo se llama directamente desde el vnode del componente y **`false` es un veto**: el manejador debe hacer `return false` para cancelar;
3. si nada vetó y se definió `href`, asigna `window.location`.

Sin `href`, el componente no navega nada y el host hace el movimiento en su manejador `redirect`. El temporizador se limpia al desmontar, así que una pantalla de relevo de la que se navega fuera no se dispara más tarde.

`[D]` El veto de `redirect` solo funciona desde un `false` devuelto directamente: un manejador escrito como función flecha con cuerpo de bloque que no devuelve nada no veta, y uno registrado por un envoltorio que se traga el valor devuelto también pierde el veto.
```hikari tsx
import { HkAuthHandoff } from "@celestia-island/hikari";
import { ref } from "vue";

const target = ref("/login");
const note = ref("Navigation is vetoed below, so this panel stays put.");

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <HkAuthHandoff
      status="redirecting"
      href={target.value}
      delayMs={60000}
      description={note.value}
      onRedirect={(href: string) => {
        note.value = `Would have navigated to ${href}`;
        return false;
      }}
    />
  </div>
);
```

El ejemplo usa un `delayMs` largo para que la vista previa no navegue fuera a mitad de lectura; el veto es lo que la mantiene en pantalla después de que el temporizador se dispare.

## Acciones, slots y los verbos de reintentar y volver

`actions` es la lista de botones incorporados, en orden de renderizado, tomada de `"retry" | "back"`. Cada uno pasa a ser un [Button](./button.md) etiquetado desde el bundle («Try again» / «Back to sign in»); el primero se lee como `primary` solo en la forma predeterminada de fallo/caducidad/prohibición, todo lo demás es `secondary`.

El slot `actions` gana de plano: cuando el host lo aporta, la lista incorporada no se renderiza en absoluto. `header` y `footer` se reenvían al shell, que es como una tira de marca o un conjunto de enlaces se une a la página de traspaso.

`retry` y `back` son eventos simples. Lo que significan es decisión enteramente del host: un reintento normalmente vuelve a ejecutar el intercambio, y un volver normalmente enruta a la página de inicio de sesión.

```hikari tsx
import { HkAuthHandoff } from "@celestia-island/hikari";
import { ref } from "vue";

const status = ref<"failed" | "expired" | "forbidden">("failed");
const trail = ref("no action yet");

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <div style={{ display: "flex", gap: "8px" }}>
      <button type="button" onClick={() => { status.value = "failed"; }}>failed</button>
      <button type="button" onClick={() => { status.value = "expired"; }}>expired</button>
      <button type="button" onClick={() => { status.value = "forbidden"; }}>forbidden</button>
      <span>{trail.value}</span>
    </div>
    <HkAuthHandoff
      status={status.value}
      description="The provider did not return a usable assertion."
      onRetry={() => { trail.value = "retry"; }}
      onBack={() => { trail.value = "back"; }}
    />
  </div>
);
```

## The screen is optional

The component brings its own screen by default: `HkAuthScreen` around the card, which is where the `min-height: 100dvh`, the header strip and the footer come from. A host that **already** owns the page — an app shell with its own `<main>`, a login page that wraps the card in its own `AuthScreen`, a stage that swaps hand-off states in place — passes `screen={false}`; leaving the default on nests two shells, which is two `100dvh` rows and a second `<main>` landmark in one document (celestia-erp #403 R2/R3: 996px of page in a 900px viewport).

`screen={false}` renders the card and nothing else:

- the same state root — `hk-auth-handoff--<status>`, the `is-transient` class, `role="status"` / `role="alert"` and the polite live region — so every status, action and announcement behaves exactly as it does on the full screen;
- **no** `HkAuthScreen`, therefore **no** `<main>`, no header strip, no footer and no `100dvh` of its own; the card is the only element the component renders;
- the `header` and `footer` slots are not rendered — there is no shell to feed, so that chrome belongs on your screen. The `actions` slot still lands, because it belongs to the card.

The live region stays the card's own: the card is the element that changes when `status` changes, so the host screen needs none — and must not wrap a second one around it, or every flip is announced twice.

```hikari tsx
import { HkAuthHandoff, HkAuthScreen } from "@celestia-island/hikari";
import { ref } from "vue";

const status = ref<"failed" | "expired" | "forbidden">("failed");

export default () => (
  <HkAuthScreen>
    {{
      header: () => <strong>Workspace</strong>,
      default: () => (
        <HkAuthHandoff status={status.value} screen={false} onBack={() => { /* route away */ }} />
      ),
    }}
  </HkAuthScreen>
);
```

The same shape inside a host shell that brings its OWN landmark is the erp case — the host's `<main>` is the only one on the page:

```hikari tsx
import { HkAuthHandoff } from "@celestia-island/hikari";

export default () => (
  <main class="app-stage">
    <HkAuthHandoff status="forbidden" screen={false} description="This page needs the admin role." />
  </main>
);
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `status` | `String as PropType<HkAuthHandoffStatus>` | — | ✓ |
| `title` | `String` | `undefined` | — |
| `description` | `String` | `undefined` | — |
| `logoSrc` | `String` | `undefined` | — |
| `href` | `String` | `undefined` | — |
| `delayMs` | `Number` | `0` | — |
| `actions` | `Array as PropType<readonly HkAuthHandoffAction[]>` | `undefined` | — |
| `screen` | `Boolean` | `true` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `redirect` | `string` |
| `retry` | — |
| `back` | — |

<!-- api:end -->

## Accesibilidad

- La región viva está en la raíz de la tarjeta, y su cortesía sigue al estado: `polite` mientras es transitorio, nada extra en éxito, y `role="alert"` (implícitamente asertivo) para fallo, caducidad y prohibición. La descripción de fallo deliberadamente **no** abre una segunda región viva: la alerta de error de dentro tiene `ownsLiveRegion={false}`.
- `role="status"` y `role="alert"` vienen ambos del mismo elemento en todos los estados, así que un cambio de estado es un cambio de rol y de texto del elemento a la vez. Los hosts que cambian `status` en una instancia montada obtienen un anuncio por cambio; un host que remonta por estado obtiene una región nueva cada vez.
- El logotipo es decorativo por construcción: es un `<img>` con `alt=""` y `aria-hidden="true"`, así que nunca compite con el título por el nombre accesible de la tarjeta.
- La insignia de éxito es texto plano dentro de la tarjeta, no una región viva, así que solo se anuncia como parte del cuerpo de la tarjeta cuando el foco o el orden de lectura llegan a ella.
- Los botones de acción son botones ordinarios en orden de lectura tras el cuerpo. No hay gestión de foco: nada recibe el foco al montar, y nada se restaura al desmontar, así que un host que navegue de forma imperativa debería pensar dónde aterriza el foco en la página a la que va.
- El indicador que pintan los estados transitorios es un `<div>` sin rol y sin texto: es decoración, y el anuncio viene de la región viva propia de la tarjeta. No hay ningún estado de «ocupado» en la tarjeta mientras una redirección está pendiente.
- El temporizador de redirección es invisible para la tecnología de asistencia: nada anuncia «navegando en N segundos». Un host que quiera eso debería renderizar su propia cuenta atrás como `description` y mantener `delayMs` en paso con ella.

## Componentes relacionados

- [AuthScreen](./auth-screen.md) — el shell sobre el que se construye esta pantalla.
- [AuthCard](./auth-card.md) — la misma gramática de tarjeta para una superficie que tiene campos.
- [Alert](./alert.md) — la línea de error que un traspaso fallido, caducado o prohibido renderiza en su lugar.
- [modos de inicio de sesión](./login-modes.md#códigos-de-error-de-inicio-de-sesión) — la tabla de códigos de error RFC 6749 / OIDC y `oauthErrorText`.
- [Button](./button.md) — el botón en que se convierten las acciones incorporadas `retry` / `back`.
