---
title: QrCode Código QR
icon: qr-code
component:
  layer: layer1
  group: data-display
  order: 170
  vue: HkQrCode
  rust: QrCode
---

# QrCode Código QR

`HkQrCode` renderiza un código QR escaneable a partir de una carga arbitraria, típicamente un URI `otpauth://` para un alta de doble factor. El código son siempre módulos oscuros sobre una tarjeta blanca, independiente del tema de la aplicación, para que siga siendo escaneable en modo oscuro; una carga vacía o de solo espacios no renderiza ningún código.

- La carga se codifica en modo byte con selección automática de versión (1–40) y el nivel de corrección de errores que pase, así que una cadena más larga simplemente produce un código más denso.
- Un código de un solo uso que el usuario escribe es tarea de [HkOtpInput](./otp-input.md); el código QR es para entregar el secreto a otro dispositivo.
- Un enlace de configuración copiable es [HkCopyBadge](./copy-badge.md); el código QR es la gemela de escaneo de esa cadena.

## Importación

```tsx
import { HkQrCode } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // QrCode, QrErrorCorrectionLevel
use hikari_components::prelude::*; // rsx!, VNode
```

Ambas formas codifican la misma matriz a partir del mismo codificador incluido, así que un código renderizado por una es idéntico byte a byte en módulos al código renderizado por la otra. La forma de Vue recodifica en un `watch`; la forma de Rust recodifica en cada renderizado: el mismo contrato observable para un host que pasa el valor.

## Carga y tamaño

`value` es la carga; `size` es el cuadrado renderizado en píxeles CSS (168 por defecto) y `margin` es la zona de silencio en módulos (2 por defecto). Mantenga la zona de silencio en al menos 2 módulos si la tarjeta no es blanca: los escáneres necesitan el borde claro para encontrar el código.

El fence de Vue de abajo dibuja la matriz; el fence de Rust renderiza la misma carga como una cuadrícula SVG.

```hikari tsx
import { HkQrCode } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "24px", alignItems: "flex-start" };

export default () => (
  <div style={row}>
    <HkQrCode value="otpauth://totp/hikari:ada@example.com?secret=JBSWY3DPEHPK3PXQ&issuer=hikari" size={168} />
    <HkQrCode value="https://example.com/enrol?token=4f9a" size={120} margin={4} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        QrCode {
            value: "otpauth://totp/hikari:ada@example.com?secret=JBSWY3DPEHPK3PXQ&issuer=hikari".to_string(),
            size: 168.0,
        }
        QrCode {
            value: "https://example.com/enrol?token=4f9a".to_string(),
            size: 120.0,
            margin: 4.0,
        }
    }
}
```

## Corrección de errores

`level` cambia densidad por resiliencia: `L` (~7% recuperable), `M` (el predeterminado, ~15%), `Q` (~25%) y `H` (~30%). Un código impreso en una superficie que se arañará o se fotografiará en ángulo quiere `Q` o `H`; un código limpio en pantalla está bien en `M`. La carga decide la versión, así que un nivel más alto sobre la misma cadena hace el mismo cuadrado más denso.

```hikari tsx
import { HkQrCode } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "flex-start" };

export default () => (
  <div style={row}>
    <HkQrCode value="https://example.com/enrol?token=4f9a" level="L" size={112} />
    <HkQrCode value="https://example.com/enrol?token=4f9a" level="M" size={112} />
    <HkQrCode value="https://example.com/enrol?token=4f9a" level="Q" size={112} />
    <HkQrCode value="https://example.com/enrol?token=4f9a" level="H" size={112} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:flex-start",
        QrCode {
            value: "https://example.com/enrol?token=4f9a".to_string(),
            level: QrErrorCorrectionLevel::L,
            size: 112.0,
        }
        QrCode {
            value: "https://example.com/enrol?token=4f9a".to_string(),
            level: QrErrorCorrectionLevel::M,
            size: 112.0,
        }
        QrCode {
            value: "https://example.com/enrol?token=4f9a".to_string(),
            level: QrErrorCorrectionLevel::Q,
            size: 112.0,
        }
        QrCode {
            value: "https://example.com/enrol?token=4f9a".to_string(),
            level: QrErrorCorrectionLevel::H,
            size: 112.0,
        }
    }
}
```

## Tintas, inverso y la leyenda

`colorDark` y `colorLight` pintan los módulos; `inverse` los intercambia para un uso avanzado de tarjeta oscura, pero un código claro sobre oscuro es más difícil de fijar para muchas cámaras de teléfono, así que la tarjeta clara predeterminada sigue siendo la opción de alto contraste. `label` renderiza una leyenda bajo el código *y* pasa a ser su nombre accesible; sin etiqueta el nombre recurre al «QR code» localizado.

El espejo de Rust emite un SVG en lugar de pintar un canvas (no tiene operación de canvas): la misma cuadrícula de módulos, la misma clase `hk-qr-canvas`, la misma tarjeta. Una carga desbordada renderiza la tarjeta clara sin módulos en ambas formas.

```hikari tsx
import { HkQrCode } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "24px", alignItems: "flex-start" };

export default () => (
  <div style={row}>
    <HkQrCode value="https://example.com/enrol?token=4f9a" label="Enrolment link" size={132} />
    <HkQrCode value="https://example.com/enrol?token=4f9a" label="Inverse" size={132} inverse />
    <HkQrCode value="  " label="Nothing to encode" size={132} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        QrCode {
            value: "https://example.com/enrol?token=4f9a".to_string(),
            label: "Enrolment link".to_string(),
            size: 132.0,
        }
        QrCode {
            value: "https://example.com/enrol?token=4f9a".to_string(),
            label: "Inverse".to_string(),
            size: 132.0,
            inverse: true,
        }
        QrCode {
            value: "  ".to_string(),
            label: "Nothing to encode".to_string(),
            size: 132.0,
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
| `value` | `String` | `""` | — |
| `size` | `Number` | `168` | — |
| `margin` | `Number` | `2` | — |
| `level` | `String as PropType<QrErrorCorrectionLevel>` | `"M"` | — |
| `colorDark` | `String` | `"#000000"` | — |
| `colorLight` | `String` | `"#ffffff"` | — |
| `inverse` | `Boolean` | `false` | — |
| `label` | `String` | `""` | — |
| `disabled` | `Boolean` | `false` | — |

### Rust

**Propiedades** — `QrCode`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `value` | `String` | `""` | Payload to encode (Vue default `""`); whitespace-only renders nothing. |
| `size` | `f64` | `168.0` | Rendered square size in CSS px (Vue default 168). |
| `margin` | `f64` | `2.0` | Quiet-zone width in modules (Vue default 2). |
| `level` | `QrErrorCorrectionLevel` | `QrErrorCorrectionLevel::M` | Error-correction level (Vue default `"M"`). |
| `color_dark` | `String` | `"#000000".to_string()` | Dark module ink (Vue default `"#000000"`). |
| `color_light` | `String` | `"#ffffff".to_string()` | Light module ink (Vue default `"#ffffff"`). |
| `inverse` | `bool` | `false` | Swap dark/light (advanced use with a dark card; Vue default false). |
| `label` | `String` | `""` | Optional caption under the QR (also the accessible name when set). |
| `disabled` | `bool` | `false` | Declared in Vue and never read there — kept inert for prop parity (see the header delta). |

<!-- api:end -->

## Accesibilidad

- El código es una imagen con nombre: `role="img"` más `aria-label`, que es la `label` cuando se da y el «QR code» localizado en caso contrario. Un nombre desnudo «QR code» no dice nada a un usuario de lector de pantalla sobre qué se está escaneando: pase `label` siempre que la carga tenga un propósito relevante para personas.
- La leyenda es texto visible, no un sustituto del nombre: la tecnología de asistencia lee el nombre, los usuarios videntes leen la leyenda.
- Nada de la tarjeta es enfocable y no se emite ningún evento; el código QR es una superficie estática.
- La tarjeta clara es deliberada, no decorativa: el modo oscuro no debe recolorear los módulos, porque un código de bajo contraste o invertido falla al escanearse. Compruebe el contraste de los pares propios `colorDark` / `colorLight` antes de publicarlos.

## Componentes relacionados

- [HkCopyBadge](./copy-badge.md) — la versión en cadena copiable del mismo token de alta.
- [HkOtpInput](./otp-input.md) — el campo de código de un solo uso que se escribe, la otra mitad de un flujo de doble factor.
- [Comment](./comment.md) — el bloque de comentario, cuando se comparte un objetivo de escaneo en una nota en hilo.
