---
title: Lista de canales de autenticación
icon: rows-2
component:
  layer: layer3
  group: auth-identity
  order: 603
  vue: HkAuthChannelList
  parent: login-flow
---

# AuthChannelList Lista de canales de autenticación

- Recurra a ella allí donde un destino se nombra en lugar de adivinarse: la fila dice el nombre del canal, mientras que los mosaicos cuadrados pequeños de icono a los que sustituyó ocultaban ese nombre tras una información sobre herramientas al pasar por encima.
- El contrato del control es el mismo que el del resto del kit de autenticación: la lista nunca habla con un backend. El host inyecta `methods` y maneja `select(key)`, o da a una fila un `href` y deja que la fila navegue ella misma.
- Los otros cuerpos de su padre son [SignInCard](./sign-in-card.md) para credenciales y [MfaVerifyCard](./mfa-verify-card.md) para la verificación escalonada.

## Importación

```tsx
import { HkAuthChannelList, type HkAuthChannelListEntry } from "@celestia-island/hikari";
```

`HkAuthChannelList` es solo de Vue: `packages/components/src` no incluye ningún espejo `AuthChannelList` ni ningún `pub fn AuthChannelList`, así que el lado de Rust de esta página no tiene contrapartida en esta oleada. Una entrada es `{ key, label, icon?, disabled?, href? }`.

## Filas, nombres y marcas

Cada entrada se convierte en una fila. La marca es un vnode preconstruido opcional —un SVG de marca, un `<img>`, lo que el host renderice— y es `aria-hidden`, así que un icono ausente deja el slot vacío y la etiqueta sigue cargando con la fila. La etiqueta es a la vez el nombre visible y el nombre accesible de la fila.

Una fila sin `href` es un `<button type="button">`: al pulsarlo emite `select(key)` y el host navega por sí mismo. Una fila con `href` es un elemento `<a>` real, así que el clic central, el ctrl-clic y los rastreadores funcionan; `select(key)` se dispara primero —de forma síncrona, antes de que el navegador siga el enlace— y la navegación predeterminada **no** se impide.

```hikari tsx
import { HkAuthChannelList } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", width: "360px" };
const methods = [
  { key: "cloud", label: "Celestia Cloud", href: "https://example.com/oauth/cloud" },
  { key: "github", label: "GitHub", href: "https://example.com/oauth/github" },
  { key: "feishu", label: "Feishu", disabled: true },
];

export default () => (
  <div style={column}>
    <HkAuthChannelList methods={methods} />
  </div>
);
```

La lista es deliberadamente cromo simple: una fila con borde por canal, guiada por tokens y consciente del modo oscuro, sin encuadre cuadrado y sin revelado al pasar por encima. Sustituyó a los mosaicos pequeños de icono como forma de los botones de destino del flujo de inicio de sesión, porque un mosaico oculta el nombre del canal tras una información sobre herramientas y una fila lo dice.

## Destinos deshabilitados

`disabled` en una entrada saca la fila de acción sin sacarla de la vista: un despliegue puede querer mostrar que Feishu existe mientras aún se está cableando. Una fila de botón deshabilitada lleva el atributo nativo `disabled`; una fila de *enlace* deshabilitada no puede (un ancla no tiene estado deshabilitado nativo), así que pierde su `href` por completo y conserva `aria-disabled="true"` para que el estado se anuncie igualmente. En ambos casos el manejador de pulsación es inerte.

```hikari tsx
import { HkAuthChannelList } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { width: "360px" };
const methods = [
  { key: "passkey", label: "Passkey", disabled: true },
  { key: "totp", label: "Authenticator app", disabled: true },
  { key: "recovery", label: "Recovery code" },
];

export default () => (
  <div style={column}>
    <HkAuthChannelList methods={methods} />
  </div>
);
```

## Una fila o muchas

La lista es el mismo componente en ambas formas, y por eso [LoginFlow](./login-flow.md) no necesita una segunda. Un canal `sso` de proveedor único pasa exactamente una entrada: la fila nombra el destino y `sso-click` envía al host a construir su URL de OAuth. Un canal multiproveedor asigna cada proveedor a una entrada y `provider-select` transporta `(channel, provider)`.

```hikari tsx
import { HkAuthChannelList } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", width: "360px" };

export default () => (
  <div style={column}>
    <HkAuthChannelList methods={[{ key: "org", label: "Continue to your organization" }]} />
    <HkAuthChannelList
      methods={[
        { key: "github", label: "GitHub" },
        { key: "qq", label: "QQ" },
      ]}
    />
  </div>
);
```

**Solo de Vue.** No hay réplica en Rust de este componente, así que todo ejemplo de esta página es solo TSX; un host de Rust que necesite la misma lista construye las filas él mismo y enlaza de vuelta a [SignInCard](./sign-in-card.md) y [MfaVerifyCard](./mfa-verify-card.md), que son los dos espejos de autenticación que sí existen.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `methods` | `Array as () => HkAuthChannelListEntry[]` | — | ✓ |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `select` | `string` |

<!-- api:end -->

## Accesibilidad

- El nombre accesible de cada fila es su `label`, fijado como `aria-label` en el propio control, así que el texto visible y el nombre hablado no pueden divergir.
- La marca del proveedor va envuelta en un span `aria-hidden`: un glifo de marca no aporta nada al nombre, y una fila sin él se lee exactamente igual que una fila con él.
- Una fila es un control nativo —`<button type="button">` o un `<a href>`—, así que está en el orden de tabulación, se activa con Enter y Espacio (el botón) o con Enter (el enlace), y se abre en una pestaña nueva mediante los gestos de enlace propios del navegador.
- Una fila deshabilitada es o nativamente `disabled` (botón) o sin `href` con `aria-disabled="true"` (enlace); en ambas formas la pulsación es inerte pero la fila sigue legible, así que el estado se anuncia en lugar de significar que la fila ha desaparecido.
- La lista es una columna simple de controles, no un `role="list"`: no hay semántica de lista que anunciar, lo cual es correcto aquí —las filas son alternativas, no una secuencia, y un usuario de lector de pantalla que tabula por ellas oye un destino tras otro.

## Componentes relacionados

- [LoginFlow](./login-flow.md) — el panel que renderiza esta lista para cada canal `sso`, de proveedor único y multiproveedor por igual.
