---
title: Widget de captcha
icon: shield-question-mark
component:
  layer: layer3
  group: auth-identity
  order: 50
  vue: HkCaptchaWidget
  rust: CaptchaWidget
---

# CaptchaWidget Widget de captcha

`HkCaptchaWidget` es la caja de captcha silencioso independiente del proveedor: `provider` elige el protocolo (Cloudflare Turnstile o Google reCAPTCHA), `siteKey` es la clave del sitio, y el componente carga el script CDN del proveedor de forma perezosa —una vez por URL—, renderiza el reto en su propio elemento host y emite el token de verificación cuando el reto tiene éxito.

`CaptchaWidget` es el espejo en Rust de la misma caja, pero es un **renderizador puro**: sin script, sin iframe, sin proveedor. El reto lo aporta el host.

- Recurra a él siempre que un formulario deba estar condicionado por un captcha, y prefiera el host modal [CaptchaModal](./captcha-modal.md) cuando la comprobación deba aparecer al enviar en lugar de en línea en el formulario.
- El modo de `siteKey` vacía (o `disabled`) es una forma de despliegue real, no un caso degenerado: sin clave el widget renderiza un marcador de posición de trazos discontinuos que dice que la verificación no está configurada, y no emite nada. Un despliegue puede por lo tanto publicarse sin proveedor de captcha y activar uno después.
- La forma de Rust es la que elegir cuando la comprobación deba correr sin CDN de proveedor: un host incrustado, una consola sin conexión, o un waku que no tenga DOM.

## Importación

```tsx
import { HkCaptchaWidget, type HkCaptchaProvider } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CaptchaWidget, CaptchaChallenge, CaptchaProvider, CaptchaState
use hikari_components::prelude::*; // CaptchaWidgetProps, rsx!, VNode
```

`CaptchaWidget` es una función simple, `CaptchaWidget(CaptchaWidgetProps { … })`; dentro de `rsx!` la forma de elemento es `CaptchaWidget { … }` y toda prop puede omitirse. La `site_key` predeterminada de Rust es `""`, que es el modo de marcador de posición de Vue, así que un `CaptchaWidget { }` vacío renderiza el aviso, exactamente como `<HkCaptchaWidget siteKey="" />`.

## Modo de marcador de posición, y los dos protocolos de proveedor

En Vue, `siteKey: ""` **o** `disabled: true` ponen el widget en modo de marcador de posición no operativo: `div.s-captcha-widget.s-captcha-widget-placeholder` con un glifo de escudo de alerta y el aviso «Verification is not configured for this deployment (no site key provided)». No se carga nada y no se emite nada.

En modo proveedor el componente:

1. resuelve la URL del script —`scriptUrl` cuando se da, si no la URL CDN oficial del proveedor (`turnstile` → `https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit`, `recaptcha` → `https://www.google.com/recaptcha/api.js?render=explicit`);
2. añade un `<script async defer>` para ella, compartiendo una promesa por URL entre todas las instancias de la página;
3. renderiza el widget en `div.s-captcha-widget-host` y encamina la devolución de llamada de token del proveedor a `verify`;
4. al desmontar, quita el widget del proveedor que renderizó.

Un valor `provider` desconocido —una errata en la configuración— lanza antes de tocar el script, y el mensaje llega a `error` («no script URL for captcha provider "…"»). Es deliberado: asignar una URL `undefined` haría que el navegador pidiera `<origin>/undefined` e informara de un fallo de carga falso.

La forma de Rust lleva `provider` como **dato solo**: aterriza en `data-provider` y nunca selecciona nada, porque no se carga ningún script.

```hikari tsx
import { HkCaptchaWidget, type HkCaptchaProvider } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const provider = ref<HkCaptchaProvider>("turnstile");
const token = ref("");
const failure = ref("");
const stack: CSSProperties = { display: "grid", gap: "12px" };

export default () => (
  <div style={stack}>
    <HkCaptchaWidget
      siteKey=""
      provider={provider.value}
      onVerify={(value: string) => { token.value = value; }}
      onError={(message: string) => { failure.value = message; }}
    />
    <HkCaptchaWidget siteKey="1x00000000000000000000AA" disabled provider="turnstile" />
    <span>{token.value ? `token: ${token.value}` : failure.value || "no token yet"}</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        CaptchaWidget { site_key: String::new() }
        CaptchaWidget { site_key: "1x00000000000000000000AA".to_string(), disabled: true }
    }
}
```

Ambas tarjetas pintan el mismo aviso discontinuo —la primera instancia de Vue porque no tiene clave de sitio, la segunda porque está deshabilitada— y el par de Rust porque `disabled: true` gana también allí sobre la clave.

## La forma de Rust: un reto aportado por el host

Donde Vue monta el iframe del proveedor, el espejo de Rust pinta un reto que aporta el host:

- `challenges` es una lista de `CaptchaChallenge { glyphs, seed, width, height }`. La entrada seleccionada por `attempt` (índice `attempt % len`) se renderiza como un **SVG autocontenido**: un fondo teñido, cuatro trazos de ruido sembrados, veinticuatro motas sembradas, y un `<text>` por glifo con posición, tamaño y rotación sembrados. La misma semilla pinta siempre el mismo fotograma, así que el widget no necesita DOM para poder probarse.
- `challenge_content` es un slot que gana sobre `challenges` cuando el host quiere su propio marcado en la caja host.
- `attempt` **rota** el reto en lugar de llamar a un reinicio del proveedor. Incrementarlo avanza el índice: la misma intención de «forzar un reto nuevo tras un envío fallido», expresada como datos.
- `state` es el estado visual controlado —`idle` / `loading` / `verified` / `error`— publicado como `data-state` en la raíz. `loading` pinta además `p.s-captcha-widget-loading`.

La caja está fijada entre 32 y 4096 píxeles CSS en cada lado, así que un `0` perdido no colapsa nada y un valor enorme no revienta la disposición. Los valores predeterminados son 200×60.

```hikari rust
let current = vec![
    CaptchaChallenge::new("7K2M", 11),
    CaptchaChallenge::new("Q4XR", 12),
];
rsx! {
    div { style: "display:grid;gap:12px",
        CaptchaWidget {
            site_key: "host-issued".to_string(),
            challenges: current.clone(),
            attempt: 0,
            state: CaptchaState::Idle,
        }
        CaptchaWidget {
            site_key: "host-issued".to_string(),
            challenges: current,
            attempt: 1,
            state: CaptchaState::Loading,
        }
    }
}
```

La segunda instancia muestra la otra rotación y la línea de carga; su `attempt: 1` selecciona el segundo reto.

## Tokens, reinicios y lo que los dos lados dejan al host

Los tokens de Vue son de un solo uso: tras un envío fallido el host incrementa `attempt`, lo que llama al `reset()` del proveedor con el id de widget que renderizó. Cambiar `attempt` cuando no existe ningún widget no hace nada: no hay nada que reiniciar.

La forma sigue empezando en modo de marcador de posición, porque una `site_key` vacía es la prueba de marcador de posición en ambos lados: un host de Rust inyecta un reto solo junto con una clave no vacía (cualquier cadena estable; el espejo nunca la envía a ninguna parte).

La forma de Rust no tiene token alguno. `[D]` Los eventos `verify` y `error` no tienen fuente dentro del widget en Rust, porque nada dentro del widget puede correr un reto; son la vía de envío propia del host. En la práctica un host de Rust pide al operador la respuesta en su propio campo, la comprueba contra `challenges[attempt % len]`, y publica el resultado por `state` (y su propia mensajería) a la vez que incrementa `attempt` para un reintento. `scriptUrl` no forma parte de la superficie de Rust, y `disabled` en el lado de Rust significa solo «renderiza el marcador de posición»: el `disabled` de Vue además impide al proveedor renderizar cuando hay una clave.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:22rem",
        CaptchaWidget {
            site_key: "host-issued".to_string(),
            challenges: vec![CaptchaChallenge::new("AB34", 7)],
            state: CaptchaState::Verified,
        }
        CaptchaWidget {
            site_key: "host-issued".to_string(),
            challenges: vec![CaptchaChallenge::new("AB34", 7)],
            state: CaptchaState::Error,
        }
        CaptchaWidget { site_key: String::new(), class: "host-slot".to_string() }
    }
}
```

La instancia final muestra la clase del host aterrizando en la caja de marcador de posición misma, tras el modificador.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `siteKey` | `String` | — | ✓ |
| `provider` | `String as PropType<HkCaptchaProvider>` | `"turnstile"` | — |
| `scriptUrl` | `String` | `undefined` | — |
| `attempt` | `Number` | `0` | — |
| `disabled` | `Boolean` | `false` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `verify` | `string` |
| `error` | `string` |

### Rust

**Propiedades** — `CaptchaWidget`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `site_key` | `String` | `""` | Vue: `siteKey` (required there; the Rust default `""` is Vue's no-op placeholder mode). |
| `provider` | `CaptchaProvider` | `CaptchaProvider::Turnstile` | The provider protocol this deployment targets (data only, &#91;D1&#93;). |
| `attempt` | `u32` | `0` | Bump to force a fresh challenge (Vue: the provider `reset`, &#91;D3&#93;). |
| `disabled` | `bool` | `false` | Enter the no-op placeholder mode regardless of the site key. |
| `challenges` | `Vec<CaptchaChallenge>` | `[]` | The host's challenge list; `attempt` selects the current entry (&#91;D2&#93;). |
| `state` | `CaptchaState` | `CaptchaState::Idle` | The controlled visual state (Vue: `loading` + the provider callbacks). |
| `challenge_content` | `Option<Element>` | `None` | A host-painted challenge that wins over `challenges` (&#91;D2&#93;). |
| `class` | `String` | `""` | Host class, appended to the root. |

<!-- api:end -->

## Accesibilidad

- La caja de marcador de posición es texto plano junto a un glifo decorativo: el aviso declara por qué falta la verificación, así que un usuario de lector de pantalla no se queda preguntándose si el formulario está completo.
- El SVG del reto de Rust es `role="img"` con un nombre accesible genérico («Verification challenge»). La respuesta nunca se escribe en un atributo —los glifos pintados son el reto—, así que la tecnología de asistencia no puede leer la solución del marcado.
- La línea de carga es texto estático dentro del widget, no una región viva: una carga lenta de script no anuncia nada salvo que el host renderice su propio estado.
- Un widget de proveedor se renderiza dentro de su propio iframe, así que su vía de teclado interna y su nombre accesible son del proveedor. La biblioteca no atrapa el foco dentro ni lo etiqueta.
- El widget de Rust no añade ningún elemento enfocable propio: el input de respuesta es del host, y también lo son el control de envío y su orden de foco.
- `state` impulsa solo `data-state` —el tono visual— y no añade estado ARIA. Un host que deba anunciar «verified» / «failed» lo hace en su propia región viva.

## Componentes relacionados

- [CaptchaModal](./captcha-modal.md) — el host modal para este widget, abierto al enviar.
- [AuthSubmitButton](./auth-submit-button.md) — el control de envío que adquiere un token de captcha como parte del ciclo de vida del reto de autenticación.
