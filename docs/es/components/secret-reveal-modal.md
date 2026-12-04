---
title: SecretRevealModal Modal de revelación de secreto
icon: eye-off
component:
  layer: layer2
  group: dialogs
  order: 100
  vue: HkSecretRevealModal
  rust: SecretRevealModal
---

# SecretRevealModal Modal de revelación de secreto

`HkSecretRevealModal` es el panel de secreto de muéstralo una vez: una clave de API, un token o una contraseña generada se muestran exactamente una vez, con un aviso de «mostrado solo una vez» y un verbo de copiar, porque el servicio nunca lo volverá a mostrar. El valor es una prop: quien llama decide de dónde vino y cuándo se descarta (normalmente al cerrar).

- Recurra a él al final de un flujo de creación, cuando la credencial creada deba copiarse antes de perderse: una clave de API nueva, un secreto de firma, un enlace de invitación.
- Recurra a [MessageBox](./message-box.md) cuando el valor sea un input que el usuario *escribe*; este panel siempre muestra un valor que el usuario aún no posee.
- El espejo de Rust añade una puerta de mantener-para-revelar que la forma de Vue no tiene (véase la segunda sección): lea esa diferencia antes de prometer «el valor está en pantalla» en un flujo que corra en ambos lados.

## Importación

```tsx
import { HkSecretRevealModal } from "@celestia-island/hikari";
```

```rust
use hikari_components::theme::SecretRevealModal; // the mirror lives in `theme::`, not the crate root
use hikari_components::prelude::*;               // SecretRevealModalProps, rsx!, VNode, EventHandler
```

Dos hechos de importación importan en el lado de Rust. Primero, **el espejo vive en el módulo `theme`**, junto a los diálogos de ajustes y de tema, y el `pub use theme::*` de la raíz del crate queda eclipsado por su lista explícita `pub use theme::{…}` (que nombra el proveedor, las paletas y los ganchos, no los diálogos), así que el glob de la raíz del crate no trae `SecretRevealModal` y se requiere la ruta con nombre. Segundo, los bloques de componente `rsx!` toman un identificador simple: un `use hikari_components::theme::SecretRevealModal;` a nivel de bloque es lo que hace que `SecretRevealModal { … }` resuelva dentro de la macro. Se probaron tres formas contra el control de fences, y los tres desenlaces de abajo son reales:

- `use hikari_components::theme::SecretRevealModal;` (a nivel de bloque) + `SecretRevealModal { … }`: **compila**, y es lo que usan los fences de aquí (con `SecretRevealModalProps` del prelude).
- `rsx! { theme::SecretRevealModal { … } }`: **falla** con ``error: unexpected token`` y el cursor bajo el `::` de la etiqueta. Un bloque de componente toma un identificador desnudo.
- `theme::SecretRevealModal(theme::SecretRevealModalProps { … })` como llamada de función ordinaria, con su vnode renderizado como `{node}`: **compila**: la ruta plenamente cualificada está bien en Rust, solo no dentro de un bloque de componente. `use hikari_components::theme::*;` también funciona, a costa de traer todos los nombres del módulo de tema al fence.

`SecretRevealModalProps` *sí* está en el prelude (se reexporta con las otras props de tema), así que la segunda línea basta para el tipo: el `use` con nombre de la primera línea solo trata de la función del componente mismo.

## El panel: aviso, caja de valor y verbo de copiar

El marco es un [Modal](./modal.md) de 34rem cuyo título se compone como `"{label} — {title}"`, donde `title` vale por defecto el «Secret» localizado y `label` es el nombre que da quien llama al secreto («API Key», «Webhook signing secret»). Un `title` explícito gana del todo sobre la composición, incluida una cadena vacía, que es el `??` de nulidad de Vue y el `Some("")` del espejo.

El cuerpo tiene tres partes. Una fila de aviso (glifo de advertencia más `notice`, que vale por defecto «Shown only once»): la única frase que evita que el usuario cierre el diálogo demasiado pronto. Una caja `code.s-secret-modal-value` que contiene el secreto con `data-revealed` como su gancho de estado. Y una fila de acciones con el verbo de copiar, que es un `button` en crudo con su propia clase de hoja en lugar de un `Button` de la biblioteca, y que está condicionado a un `value` no vacío exactamente como lo condiciona Vue: los espacios en blanco cuentan como secreto.

El pie es un único verbo secundario «Close» que emite `update:modelValue(false)`. Copiar **no** cierra el panel: un valor mal pegado sigue necesitando una segunda copia.

```hikari tsx
import { HkSecretRevealModal } from "@celestia-island/hikari";

export default () => (
  <HkSecretRevealModal
    modelValue
    label="API Key"
    value="sk-live-5f2c9a7e41b8"
    notice="Copy it now — it will not be shown again."
    copyLabel="Copy key"
    onUpdate:modelValue={() => {}}
    onCopied={() => {}}
  />
);
```

```hikari rust
use hikari_components::theme::SecretRevealModal;
rsx! {
    SecretRevealModal {
        open: true,
        label: "API Key".to_string(),
        value: "sk-live-5f2c9a7e41b8".to_string(),
        notice: Some("Copy it now — it will not be shown again.".to_string()),
        copy_label: Some("Copy key".to_string()),
        revealed: true,
    }
}
```

Ambas tarjetas pintan el panel. La tarjeta TSX muestra el secreto en claro, porque Vue lo renderiza en claro; la tarjeta de Rust pasa `revealed: true` explícitamente para pintar el mismo estado, ya que una instantánea nunca ejecuta una retención. Quite ese único campo y la tarjeta de Rust enmascara el valor: la sección siguiente explica por qué.

## La puerta de Rust: mantener para revelar, y una máscara fija

`[D]` La forma de Rust condiciona el valor tras una revelación controlada que Vue no tiene. `revealed` (`false` por defecto) decide qué contiene la caja `code`: cuando es verdadero, el secreto; cuando es falso, una **máscara fija de ocho viñetas** que no lleva ni el secreto ni su longitud. Mientras está enmascarada la caja lleva también `aria-label` «Hold to show», y `data-revealed="false"` para la estilización del host.

El gesto es de la familia de ratón: `mousedown` (solo botón primario, y llama a `preventDefault` para que una retención nunca seleccione texto) publica `true` mediante `on_reveal_request`; `mouseup` y `mouseleave` publican `false`. No hay un pointer-up a nivel de documento en esta pila, así que un `mousemove` que informe `buttons == 0` hace de reserva: esa es la suelta que ocurrió en algún sitio del que el elemento nunca supo. Un movimiento con retención (cualquier botón pulsado) es un no-op. Un secreto vacío no publica nada, así que mantener sobre una caja vacía no puede revelar algo que no está.

Dos consecuencias que un host debe prever. Una pulsación táctil no impulsa la revelación por sí sola: no hay ningún binding `touch*`, solo los eventos de compatibilidad de ratón que sintetice la plataforma del host para un toque. Y el estado es una prop, así que nada se revela hasta que el host escriba `revealed: true`; es también por lo que los fences de esta página pasan la marca explícitamente, ya que una instantánea no tiene puntero que mantener.

```hikari rust
use hikari_components::theme::SecretRevealModal;
rsx! {
    SecretRevealModal {
        open: true,
        label: "Webhook signing secret".to_string(),
        value: "whsec_2f9c1b7d4a".to_string(),
    }
}
```

El estado predeterminado: la caja muestra `••••••••` sea cual sea la longitud real del secreto, el verbo de copiar está vivo (el valor no está vacío), y el nombre accesible dice al usuario que el valor está oculto a propósito. Ese es el valor predeterminado honesto para un host de Rust que aún no ha cableado `on_reveal_request`: el panel se degrada a «aquí hay un secreto, pulse para verlo» en lugar de filtrarlo en una captura de pantalla.

## Copiar, y quién lo realiza

El verbo de copiar de Vue corre el servicio de portapapeles y confirma con un toast localizado; `copied` se dispara solo cuando la escritura tuvo éxito, así que un permiso de portapapeles denegado es silencioso en lugar de un falso éxito. La puerta es la misma en ambos lados: un `value` vacío deshabilita el botón, y el manejador lo vuelve a comprobar, así que un botón deshabilitado no puede dispararse con un clic sintético perdido.

`[D]` wasip2 no tiene portapapeles y esta versión no tiene host de toasts, así que el espejo de Rust informa de la pulsación mediante `on_copied` y **el host** realiza la escritura (y cualquier confirmación de ella). El botón sigue condicionado al contenido (el panel nunca ofrece una copia que no pueda funcionar), pero un host de Rust que no haga nada en `on_copied` entrega un botón que visiblemente no hace nada.

```hikari rust
use hikari_components::theme::SecretRevealModal;
rsx! {
    SecretRevealModal {
        open: true,
        label: "Recovery code".to_string(),
        value: String::new(),
        revealed: true,
        notice: Some("Generate a key first.".to_string()),
        copy_label: Some("Copy code".to_string()),
    }
}
```

El estado vacío: `value` es `""`, así que el verbo de copiar se renderiza con el atributo `disabled` nativo y solo Close es accionable. Es el estado en el que aterriza una página cuando la llamada de creación falló después de que el panel se abriera, y es por lo que la marca de deshabilitado es un atributo real, no un estilo visual.

## Interacción

El ejemplo interactivo guarda la marca de abierto y el acuse de copia en el host, que es también la forma que usa un host de Rust para `revealed`. El lado de Rust de esta tarjeta es la forma declarativa de arriba: una instantánea no ejecuta ningún manejador ni ninguna retención.

```hikari tsx
import { HkSecretRevealModal } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const open = ref(false);
const copied = ref("Not copied yet.");
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <button type="button" onClick={() => { open.value = true; }}>Create a key</button>
    <span>{copied.value}</span>
    <HkSecretRevealModal
      modelValue={open.value}
      label="Deploy key"
      value="dk_71c0a4e9b3"
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
      onCopied={() => { copied.value = "Copied to the clipboard."; }}
    />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `false` | — |
| `label` | `String` | — | ✓ |
| `value` | `String` | — | ✓ |
| `copyLabel` | `String` | `undefined` | — |
| `notice` | `String` | `undefined` | — |
| `title` | `String` | `undefined` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:modelValue` | `boolean` |
| `copied` | — |

### Rust

**Propiedades** — `SecretRevealModal`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `label` | `String` | `""` | Secret label (e.g. "API Key"). |
| `value` | `String` | `""` | The secret value to reveal. |
| `copy_label` | `Option<String>` | `None` | Copy button label override. |
| `notice` | `Option<String>` | `None` | "Shown once" notice override. |
| `title` | `Option<String>` | `None` | Modal title override (Vue: `title`). |
| `revealed` | `bool` | `false` | Controlled reveal state (the wave-brief hold channel — see the header deltas). |
| `on_reveal_request` | `Option<EventHandler<bool>>` | `None` | Fired with the requested reveal state: `true` on press (hold wants the secret), `false` on release / leave / buttonless move. |
| `on_copied` | `Option<EventHandler<()>>` | `None` | The copy verb — the host performs the clipboard write + toast. |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired when the user asks to close (Vue: `update:modelValue`); the shell only ever requests `false`. |

<!-- api:end -->

## Accesibilidad

- El marco es un diálogo [Modal](./modal.md): `role="dialog"`, `aria-modal="true"`, nombrado por el título compuesto `"<label> — <title>"`. Pase una `label` específica: «API key» se lee mejor como nombre de diálogo que «Secret».
- El aviso es lo primero en el orden de lectura, porque es la instrucción que importa: un usuario de lector de pantalla debería oír «shown only once» antes de llegar al valor.
- La caja de valor es un elemento `code` que lleva texto plano, así que se lee carácter a carácter a petición y puede seleccionarse. No hay ninguna máscara derivada de la longitud en ninguno de los dos lados que pudiera filtrar el tamaño del secreto.
- El verbo de copiar es un botón real condicionado al contenido. Cuando está deshabilitado se anuncia como no disponible y se salta con Tab; empareje ese estado con una explicación visible si el usuario puede llegar a él (la fila de aviso es el sitio correcto).
- En el lado de Rust, mientras está enmascarada, la caja de valor lleva `aria-label` «Hold to show» y `data-revealed="false"`. El canal de revelación es una retención de puntero ligada a la caja `code` (`mousedown` / `mouseup` / `mouseleave` / `mousemove`), que no es una operación de teclado: una superficie de Rust que deba ser plenamente operable con teclado empareja el panel con su propio control explícito de revelación que escriba `revealed`.
- La confirmación de copia es visual (un toast) en Vue y responsabilidad del host en Rust. Sea cual sea la confirmación que renderice, renderícela como texto en algún sitio alcanzable por un lector de pantalla: un cambio de color solo en el botón deja a esos usuarios sin el acuse que el toast da a los usuarios videntes.

## Componentes relacionados

- [Modal](./modal.md) — el marco y el contrato de descarte sobre el que monta el panel.
- [MessageBox](./message-box.md) — el aviso imperativo, para un valor que aporta el usuario.
- [CopyBadge](./copy-badge.md) — el recurso de copiar en línea, cuando el valor puede vivir en la página.
- [ConfirmDialog](./confirm-dialog.md) — la confirmación antes de rotar o revocar un secreto.
