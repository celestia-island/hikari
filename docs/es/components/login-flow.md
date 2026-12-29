---
title: Flujo de inicio de sesión
icon: log-in
component:
  layer: layer3
  group: auth-identity
  order: 600
  vue: HkLoginFlow
---

# LoginFlow Flujo de inicio de sesión

- el cuerpo de credenciales es [HkSignInCard](./sign-in-card.md), montado en modo `bare` para que el marco, la cabecera y las pestañas nunca se disuelvan cuando solo cambia el cuerpo;
- el cuerpo de paso superior es [HkMfaVerifyCard](./mfa-verify-card.md), también en modo `bare`, que lleva la escalera de factores anunciada;
- tanto los canales `sso` de un solo proveedor como los de varios proveedores renderizan [HkAuthChannelList](./auth-channel-list.md): una fila a todo el ancho por destino, nunca filas apiladas bajo un formulario.

- Recurra a él cuando un despliegue inicie sesión a los usuarios por más de una entrada (una cuenta en la nube, un embudo de organización, un proveedor OAuth) y quiera la tarjeta de toda la familia en lugar de una pantalla de inicio de sesión por aplicación.
- El componente posee **todo lo visual y nada del backend**: ni endpoint, ni construcción de URL, ni política de factores. El host conserva su propio cliente de autenticación y gobierna el panel con props y eventos.
- Si la tarjeta va sola —un diálogo de ajustes que vuelve a pedir una contraseña, un formulario de aceptación de invitación—, monte [HkSignInCard](./sign-in-card.md) por sí sola; la maquinaria extra del flujo solo se paga cuando hay canales o un segundo factor que secuenciar.

## Importación

```tsx
import {
  HkLoginFlow,
  type HkLoginChannel,
  type HkLoginCredentialsChannel,
  type HkLoginSsoChannel,
  type HkLoginSsoProvider,
} from "@celestia-island/hikari";
```

`HkLoginFlow` es solo de Vue: `packages/components/src` no incluye ningún espejo `LoginFlow`, así que el lado de Rust no tiene contrapartida en esta ola (véase la nota al final de la página). `HkLoginChannel` es una unión discriminada por `mode`: `"credentials"` toma los campos con forma de tarjeta, y `"sso"` toma los que tienen forma de fila más una lista `providers` opcional.

## Canales y el grupo de segmentos

Una lista de canales con una sola entrada renderiza una tarjeta simple sin grupo de segmentos: un segmento solitario se lee como un conmutador roto. Dos o más entradas renderizan el grupo de pastillas sobre el cuerpo, y el grupo es el **único** conmutador: cada entrada no primaria es su propio canal, nunca una fila bajo el formulario. La selección está controlada por `modelValue`; una pulsación emite `update:modelValue` con la clave pulsada y el flujo nunca lo cambia él mismo. Una clave que no coincide con ningún canal recurre al primero en lugar de no renderizar nada.

La etiqueta del segmento siempre viene del vocabulario propio del panel, nunca de un nombre visible facilitado por el servidor: una `label` explícita, si no la locale `hikari::loginFlow.channelCloud` / `channelOrg` para las claves convencionales `cloud` / `org`, si no la clave en crudo.

```hikari tsx
import { HkLoginFlow, type HkLoginChannel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const channels: HkLoginChannel[] = [
  {
    key: "cloud",
    mode: "credentials",
    title: "Sign in",
    subtitle: "Continue with your Celestia account",
    usernamePlaceholder: "name@example.com",
    usernameType: "email",
    usernameAutocomplete: "email",
    initialUsername: "ada",
    passwordField: false,
    submitLabel: "Continue",
  },
  {
    key: "org",
    mode: "sso",
    title: "Organization login",
    icon: null,
    buttonLabel: "Continue to your organization",
    href: "https://example.com/oauth/org",
  },
];

export default () => (
  <div style={frame}>
    <HkLoginFlow channels={channels} modelValue="cloud" />
  </div>
);
```

Un canal `credentials` se mapea sobre [HkSignInCard](./sign-in-card.md) campo a campo: `usernameType`, `usernamePlaceholder`, `usernameAutocomplete`, `submitLabel`, `passwordField` y `disabled` se reenvían, y `account-submit` lleva `(channel, username, password)`. `passwordField` vale **false** por defecto: primero-cuenta es la postura de la familia, así que la tarjeta inicial recoge el nombre de la cuenta y la contraseña se prueba en el paso superior como un factor más entre los anunciados.

Un canal `sso` renderiza una fila mediante [HkAuthChannelList](./auth-channel-list.md) y emite `sso-click(channel)`; con `providers`, renderiza una fila por proveedor y emite `provider-select(channel, provider)`. Una fila con `href` es un enlace real: el evento se dispara primero y la navegación no se impide.

## Pasos y el cuerpo de paso superior

`step` es el estado de escalera del host: `"account"` muestra el cuerpo del canal, y `"verify"` intercambia el contenido propio de la tarjeta por [HkMfaVerifyCard](./mfa-verify-card.md). El intercambio va por clave del paso, así que todo el panel —copy de cabecera y cuerpo— se funde dentro de un marco que nunca se remonta, y el copy de la cabecera cambia al vocabulario de paso superior (`hkMfaVerifyTitle` / `hkMfaVerifySubtitle`). `verifyTitle` / `verifySubtitle` rebautizan esa cabecera cuando el `title` / `subtitle` del paso de cuenta se leerían como una página de inicio de sesión atascada.

Un canal `credentials` siempre tiene un segundo paso. Un canal `sso` no lo tiene por construcción: `step="verify"` renderiza el cuerpo de cuenta como salvaguarda **salvo** que el host pase una tabla de factores, que es como un despliegue solo de SSO maneja un traspaso `mfa_pending`. Antes de que la escalera responda, pase un `verifyFactors` vacío; una vez que responde, la misma tarjeta renderiza el verdadero paso superior en cualquier canal.

`verifyFactors` es la escalera anunciada, `verifyProven` fija un factor ya probado para una cuenta de dos pruebas, `verifyLoading` / `verifyResending` son las marcas en curso, y `passkeyRetryHint` / `verifyShowFactorPicker` se reenvían tal cual. Los eventos vuelven un nivel arriba: `verify(kind, proof)`, `verify-resend`, `verify-back`. `logoSrc` alimenta la caja de logotipo de la cabecera.

```hikari tsx
import { HkLoginFlow, type HkLoginChannel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const channels: HkLoginChannel[] = [
  {
    key: "cloud",
    mode: "credentials",
    title: "Sign in",
    subtitle: "Continue with your Celestia account",
    usernameType: "email",
    initialUsername: "ada",
    passwordField: false,
  },
];

export default () => (
  <div style={frame}>
    <HkLoginFlow
      channels={channels}
      modelValue="cloud"
      step="verify"
      verifyFactors={["totp", "password"]}
      verifyAccountName="ada"
    />
  </div>
);
```

Los dos ejemplos de arriba son las dos generaciones del flujo. La segunda es lo que ve el usuario una vez aceptado su nombre de cuenta: el mismo marco, la misma tarjeta, una cabecera distinta («Verify account») y el selector de factores donde antes estaba el formulario de credenciales.

## Un envío en curso

`loading` es el estado en curso del envío de credenciales y viaja hacia abajo hasta [HkSignInCard](./sign-in-card.md), que desactiva los dos campos y alimenta el aspecto de ocupado del botón de enviar: el flujo en sí no renderiza ningún indicador extra. `initialUsername` es la semilla del cuerpo de credenciales y sobrevive al viaje de ida y vuelta cuenta → verificación → volver: el cuerpo se remonta cuando el usuario vuelve, así que el nombre escrito viaja por una prop en lugar de morir con el cuerpo. Un `initialUsername` por canal anula la semilla del flujo, lo que permite que un embudo de organización empiece vacío mientras el canal de nube conserva el nombre recordado.

Por razones de foco y de disposición, el flujo además desenfoca la generación saliente antes de cualquier intercambio: un intercambio de canal desenfoca solo el cuerpo intercambiado (la pestaña activada conserva el foco), y un intercambio de paso desenfoca todo el panel, porque el cuerpo de paso superior entrante reclama el cursor él mismo con `autofocus`.

```hikari tsx
import { HkLoginFlow, type HkLoginChannel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const channels: HkLoginChannel[] = [
  { key: "cloud", mode: "credentials", usernameType: "email", initialUsername: "ada", passwordField: false },
  { key: "sso", mode: "sso", icon: null, buttonLabel: "Continue with the central login" },
];

export default () => (
  <div style={frame}>
    <HkLoginFlow channels={channels} modelValue="cloud" loading />
  </div>
);
```

## Un inicio de sesión completo

El ejemplo interactivo es todo el contrato en un solo sitio: el host conserva el canal, el paso y la marca en curso; el panel informa de las intenciones. `account-submit` es donde el host llama a su propio endpoint de autenticación; `verify` es donde prueba el factor y decide si seguir. Nada del flujo sabe qué es un backend.

```hikari tsx
import { HkLoginFlow, type HkLoginChannel, type HkMfaFactor } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";
import { ref } from "vue";

const frame: CSSProperties = { width: "420px" };
const channels: HkLoginChannel[] = [
  { key: "cloud", mode: "credentials", title: "Sign in", initialUsername: "ada", passwordField: false },
  { key: "org", mode: "sso", title: "Organization login", icon: null, buttonLabel: "Continue to your organization" },
];

const channel = ref("cloud");
const step = ref<"account" | "verify">("account");
const pending = ref(false);
const account = ref("");
const factors = ref<string[]>([]);

function begin(_channel: string, username: string, _password: string): void {
  account.value = username;
  factors.value = ["totp"];
  step.value = "verify";
}

function verify(_kind: HkMfaFactor, _proof: string): void {
  pending.value = true;
  step.value = "account";
  pending.value = false;
}

export default () => (
  <div style={frame}>
    <HkLoginFlow
      channels={channels}
      modelValue={channel.value}
      onUpdate:modelValue={(key: string) => { channel.value = key; }}
      step={step.value}
      loading={pending.value}
      initialUsername={account.value}
      verifyFactors={factors.value}
      verifyAccountName={account.value}
      onAccount-submit={begin}
      onVerify={verify}
      onVerify-back={() => { step.value = "account"; }}
    />
  </div>
);
```

`logo` es un slot (la marca de la cabecera), `top` y `below` renderizan fuera del marco propio de la tarjeta —un aviso encima, una línea legal debajo— y `usernameIcon` / `footer` se reenvían al cuerpo de credenciales solo cuando el host los pasa, porque un reenvío incondicional eclipsaría las reservas propias del cuerpo.

Una superficie exterior que ya posee el marco —un diálogo anfitrión que monta este flujo como su cuerpo— pasa `framed={false}`: la tarjeta conserva su ancho máximo, su centrado y su espaciado interior, y solo quita su propio fondo, borde, radio, sombra y las animaciones de entrada.

**Solo de Vue.** `HkLoginFlow` no tiene gemelo en Rust: `packages/components/src` no lleva ningún `login_flow.rs` ni ningún `pub fn LoginFlow`, así que un host de Rust compone la misma pantalla con [SignInCard](./sign-in-card.md) y [MfaVerifyCard](./mfa-verify-card.md) él mismo: los dos espejos que sí existen. Todo par de ejemplos de Rust de esta página falta por lo tanto por hecho, no por omisión, y el comportamiento de arriba describe solo la implementación de Vue.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `channels` | `asPropType<HkLoginChannel[]>(Array)` | — | ✓ |
| `modelValue` | `String` | — | ✓ |
| `step` | <code>String as PropType&lt;"account" &#124; "verify"&gt;</code> | `"account"` | — |
| `loading` | `Boolean` | `false` | — |
| `logoSrc` | `String` | `undefined` | — |
| `title` | `String` | `undefined` | — |
| `subtitle` | `String` | `undefined` | — |
| `verifyTitle` | `String` | `undefined` | — |
| `verifySubtitle` | `String` | `undefined` | — |
| `initialUsername` | `String` | `""` | — |
| `verifyFactors` | `Array as PropType<readonly string[]>` | `() => []` | — |
| `verifyProven` | `String` | `undefined` | — |
| `verifyAccountName` | `String` | `""` | — |
| `verifyLoading` | `Boolean` | `false` | — |
| `verifyResending` | `Boolean` | `false` | — |
| `passkeyRetryHint` | `String` | `undefined` | — |
| `verifyShowFactorPicker` | `Boolean` | `true` | — |
| `framed` | `Boolean` | `true` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:modelValue` | `string` |
| `account-submit` | `string, string, string` |
| `sso-click` | `string` |
| `provider-select` | `string, string` |
| `verify` | `HkMfaFactor, string` |
| `verify-resend` | — |
| `verify-back` | — |

<!-- api:end -->

## Accesibilidad

- El grupo de segmentos es la tira de pastillas de HkTabs: un `tablist` con navegación por teclas de flecha, y la pestaña activada conserva el foco a través de un intercambio de canal porque el intercambio solo desenfoca el cuerpo.
- La tarjeta es un marco `<div>` único sin `role` propio. Un lector de pantalla encuentra la cabecera (`h1.s-auth-title`) y después el formulario o la escalera: no hay ningún referente que agrupe el panel, así que un host que necesite uno envuelve el flujo en su propia región etiquetada.
- El intercambio de paso desenfoca lo que tuviera el foco dentro del panel, y después el cuerpo de paso superior entrante reclama el cursor. Una cuenta solo de passkey no tiene campo de texto, así que el flujo enfoca la acción de passkey en lugar de dejar el foco en `<body>`.
- El copy de cabecera se deriva, nunca se hereda entre pasos: un título de inicio de sesión congelado sobre un cuerpo de paso superior es lo que el vocabulario del paso de verificación existe para evitar. Los hosts que den marca al panel deberían pasar también `verifyTitle` / `verifySubtitle`, para que las dos generaciones se lean como un solo producto.
- Las filas de canal son elementos `<a>` reales cuando el canal lleva un `href`, así que el clic con el botón central, el clic con Ctrl y los rastreadores funcionan; una fila deshabilitada pierde su `href` y conserva `aria-disabled="true"`, porque un ancla no puede deshabilitarse de forma nativa.

## Componentes relacionados

- [SignInCard](./sign-in-card.md) — el cuerpo de credenciales tras cada canal `credentials`, y la tarjeta que este panel monta en modo `bare`.
