---
title: Consentimiento de cookies
icon: cookie
component:
  layer: layer3
  group: onboarding-system
  order: 70
  vue: HkCookieConsent
  rust: CookieConsent
---

# CookieConsent Consentimiento de cookies

`HkCookieConsent` es el aviso de cookies mínimo del RGPD: una pequeña línea de texto con un verbo de aceptar, mostrada una vez hasta que el visitante acepta, tras lo cual solo queda un diminuto glifo de cookie como marca de reconocimiento. Es el aviso entero: no hay diálogo de preferencias, ni lista de categorías, ni editor de políticas.

`CookieConsent` es el espejo de Rust de ese aviso, pero **controlado**: donde Vue lee `localStorage` y adivina la zona horaria, la forma de Rust toma `visible` / `accepted` como props e informa de cada elección mediante una devolución de llamada.

- Recurra a él cuando el despliegue necesite una línea de consentimiento y nada más. Una superficie real de gestión del consentimiento —categorías, conmutadores, un documento de política persistido— es el diálogo propio del host; la forma de Rust incluso reserva un verbo `customize` para ella.
- El aviso no es un toast, ni un diálogo, ni una región de aviso en la disposición de la página: es un `span` en línea, y el host decide dónde se sitúa.
- La visibilidad del aviso depende genuinamente del tiempo en el lado de Vue —se decide al montar, a partir del almacenamiento y la zona horaria—, así que lea «La puerta de Europa» abajo antes de cablearlo en el pie de una página.

## Importación

```tsx
import { HkCookieConsent } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CookieConsent
use hikari_components::prelude::*; // CookieConsentProps, rsx!, VNode
```

`HkCookieConsent` **no acepta ninguna prop** y renderiza desde su propio estado. La forma de Rust toma el mismo estado como props —`visible`, `accepted`, `text` y las tres anulaciones de etiqueta— más tres devoluciones de llamada: `on_accept`, `on_reject` y `on_customize`.

## La puerta de Europa, y la clave de almacenamiento

Vue decide todo al montar:

1. lee `localStorage["hikari-cookies-accepted"]` y trata la cadena exacta `"1"` como ya aceptado;
2. si no está aceptado, lee `Intl.DateTimeFormat().resolvedOptions().timeZone` y muestra el aviso solo cuando el nombre de la zona empieza por `"Europe/"`;
3. al aceptar escribe `"1"` de vuelta en la misma clave, cambia la marca local de aceptado y oculta el aviso.

Fuera de `Europe/*` no se renderiza nada en absoluto, y no se escribe nada. La clave es el espacio de nombres propio de hikari (`hikari-cookies-accepted`); el original heredado de plana usaba `plana-cookies-accepted`, así que un host que migre desde la capa heredada empieza sin aceptar una vez.

`[D]` La forma de Rust no hace nada de esto: `visible` y `accepted` llegan como props, y el host posee el almacenamiento, la prueba de Europa y la decisión de política. Eso es lo que hace el aviso renderizable sin navegador. La condición del renderizado tiene una regla de orden que merece interiorizarse: **aceptado gana sobre visible**: un host que deje `visible: true` tras la aceptación colapsa igualmente al marcador.

```hikari tsx
import { HkCookieConsent } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "grid", gap: "8px" }}>
    <HkCookieConsent />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px",
        CookieConsent { visible: true }
        CookieConsent {
            visible: false,
            accepted: true,
        }
    }
}
```

La tarjeta TSX es honesta sobre la puerta: en una máquina cuya zona horaria no es una zona `Europe/*`, y con la clave de almacenamiento sin definir, el componente montado no pinta nada. La tarjeta de Rust siempre pinta —el aviso y después el glifo de reconocimiento— porque ambos estados se pasaron.

## Los tres modos de renderizado

El componente tiene exactamente tres salidas, elegidas a partir de las dos marcas:

| Modo | Marcas | Salida |
| --- | --- | --- |
| Oculto | `visible: false`, `accepted: false` | nada en absoluto |
| Aviso | `visible: true`, `accepted: false` | `span.s-cookie-consent` con el texto y los verbos |
| Aceptado | `accepted: true` | el glifo de cookie solo, a 12px, atenuado |

El modo aviso en Vue es un hijo de texto más un botón: el texto del bundle «This site uses cookies» y un botón de aceptar etiquetado «OK». Ambos están dentro de un único `<span>`, así que el aviso puede situarse en una línea de pie o en una barra de estado sin romper el flujo: no es un aviso posicionado.

El marcador de aceptado es `svg.s-cookie-consent-icon`, pintado con `opacity: 0.5` en el color de éxito con `cursor: default`. Marca el reconocimiento y no hace nada al hacer clic.

```hikari tsx
import { HkCookieConsent } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <p>Footer line above the notice:</p>
    <HkCookieConsent />
    <p>Footer line below the notice.</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        p { "Footer line above the notice:" }
        CookieConsent { visible: true, text: Some("This site uses cookies".to_string()) }
        p { "Footer line below the notice." }
    }
}
```

## Aceptar, rechazar y personalizar

Vue incluye **un verbo**: aceptar. La forma de Rust incluye tres, porque un aviso de consentimiento sin vía de rechazo no es, se podría argumentar, un aviso de consentimiento:

- `accept` siempre se renderiza;
- `reject` siempre se renderiza;
- `customize` se renderiza **solo** cuando `on_customize` está cableado: un botón sin cablear estaría muerto.

Los tres llevan la misma clase, `.s-cookie-consent-ok` (la hoja define exactamente una voz de acción de texto: fondo transparente, tinta primaria, seminegrita), y se distinguen por su token `data-action` (`accept` / `reject` / `customize`). No se inventa ninguna clase nueva para los verbos extra: un botón de rechazo sin estilos sería un control invisible. El orden de renderizado es rechazar, aceptar, después personalizar.

Toda etiqueta y el texto del aviso recurren por defecto al bundle del crate y pueden anularse por prop. Un host de Rust que quiera un flujo de *preferencias* cablea `on_customize`, abre su propio diálogo y —como el espejo no guarda estado— escribe el resultado en `accepted` / `visible` él mismo.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:32rem",
        CookieConsent {
            visible: true,
            accept_label: Some("Accept all".to_string()),
            reject_label: Some("Reject all".to_string()),
        }
        CookieConsent {
            visible: true,
            customize_label: Some("Preferences".to_string()),
            on_customize: Some(event_handler(move |()| {})),
        }
        CookieConsent {
            visible: true,
            accepted: true,
        }
    }
}
```

Los dos primeros avisos solo difieren en el verbo de personalizar; el tercero es la misma tarjeta en modo Aceptado, que es exactamente el aspecto del camino de caída y retorno (aceptado ganando a un `visible: true` obsoleto).

<!-- api:start -->
## API

### Vue

### Rust

**Propiedades** — `CookieConsent`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `visible` | `bool` | `false` | The notice is on stage (Vue: the local `show` ref, promoted to a prop). |
| `accepted` | `bool` | `false` | The visitor already chose (Vue: the local `accepted` ref; the host persists it). |
| `text` | `Option<String>` | `None` | Notice copy override; unset keeps the bundle's text. |
| `accept_label` | `Option<String>` | `None` | Accept verb label override (Vue's default is "OK"). |
| `reject_label` | `Option<String>` | `None` | Reject verb label override (wave addition, see the header). |
| `customize_label` | `Option<String>` | `None` | Customize verb label override (rendered only when `on_customize` is wired). |
| `on_accept` | `Option<EventHandler<()>>` | `None` | The visitor consented. |
| `on_reject` | `Option<EventHandler<()>>` | `None` | The visitor refused the optional categories. |
| `on_customize` | `Option<EventHandler<()>>` | `None` | The visitor asked for the preferences surface (host-side dialog). |

<!-- api:end -->

## Accesibilidad

- El modo aviso es texto seguido de elementos `<button type="button">` reales: los verbos son alcanzables con teclado en orden de lectura y llevan su etiqueta visible como nombre accesible. Los botones de Rust fijan `type="button"` explícitamente, así que un aviso montado dentro de un `<form>` nunca se convierte en un emisor accidental.
- **No hay región viva ni rol de aviso.** El aviso aparece cuando el host lo monta, y un lector de pantalla solo llega a él navegando hasta él. Un host que deba anunciarlo debería montarlo dentro de su propia región viva cortés.
- El marcador de aceptado es un glifo SVG con `aria-hidden="true"`, así que un usuario de lector de pantalla pierde el aviso por completo una vez aceptado: no hay texto de «cookies aceptadas» en ninguna parte.
- El color del aviso es `rgb(var(--color-muted))` en `--text-2xs` (0.625rem): el escalón más pequeño de la escala tipográfica, en tinta atenuada. Es una nota legal al pie, no algo que se espere que el visitante lea de un vistazo.
- El anillo de foco del botón de aceptar es explícito (`outline: 2px solid`, desplazamiento de 2px); los verbos de rechazar y personalizar comparten la clase y por lo tanto el anillo.
- Nada atrapa el foco y nada modal se crea, así que el aviso nunca bloquea la página: un visitante puede ignorarlo y seguir trabajando.

## Componentes relacionados

- [AuthScreen](./auth-screen.md) — el envoltorio de página de autenticación, cuyo pie lleva las líneas de cumplimiento del despliegue de la misma forma.
- [Alert](./alert.md) — el componente de mensaje en línea, cuando un aviso necesita un icono y un tono.
