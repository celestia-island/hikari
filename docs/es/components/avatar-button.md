---
title: AvatarButton Botón de avatar
icon: circle-user
component:
  layer: layer1
  group: buttons
  order: 100
  vue: HkAvatarButton
  rust: AvatarButton
---

# AvatarButton Botón de avatar

`HkAvatarButton` es el disparador de avatar: el botón redondo de cuenta en la parte superior de toda cara de aplicación. Posee la gramática de avatar compartida —la imagen, la reserva de letra elegante cuando no hay imagen o falló al cargar, y la huella redonda de 28px—, así que todas las caras lo renderizan de la misma manera.

- Es un disparador, no un menú: lo que se abre al pulsar es del host. Para la cabecera de consola estándar que ya lo contiene, véase la cabecera de administración.
- Para mostrar a quién pertenece un contenido, sin una acción, use el avatar en lugar de un botón.

## Importación

```tsx
import { HkAvatarButton } from "@celestia-island/hikari";
```

```rust
// The mirror lives in the crate's `theme` module, not at its root.
use hikari_components::theme::AvatarButton;
```

En la forma de Vue el componente es el export con nombre `HkAvatarButton`; en la forma de Rust la función es `hikari_components::theme::AvatarButton`, así que un fence empieza con un `use` de alcance de bloque para ella.

## Imagen, letra y nombre vacío

`avatarUrl` es la imagen; `username` es la letra mostrada cuando falta la imagen —el primer carácter, en mayúscula— y el texto alternativo de la imagen. Sin ninguno de los dos, el botón muestra `?`. `label` es el nombre accesible del disparador y debería decir qué abre, no quién es el usuario.

```hikari tsx
import { HkAvatarButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center" };
const indigo = "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%2064%2064'%3E%3Crect%20width='64'%20height='64'%20rx='32'%20fill='%236366f1'/%3E%3Ccircle%20cx='32'%20cy='25'%20r='11'%20fill='%23ffffff'/%3E%3Cpath%20d='M12%2058a20%2015%200%200%201%2040%200z'%20fill='%23ffffff'/%3E%3C/svg%3E";

export default () => (
  <div style={row}>
    <HkAvatarButton avatarUrl={indigo} username="Hikari" label="Account menu" />
    <HkAvatarButton username="Hikari" label="Account menu" />
    <HkAvatarButton label="Sign in" />
  </div>
);
```

```hikari rust
use hikari_components::theme::AvatarButton;
let indigo = "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%2064%2064'%3E%3Crect%20width='64'%20height='64'%20rx='32'%20fill='%236366f1'/%3E%3Ccircle%20cx='32'%20cy='25'%20r='11'%20fill='%23ffffff'/%3E%3Cpath%20d='M12%2058a20%2015%200%200%201%2040%200z'%20fill='%23ffffff'/%3E%3C/svg%3E";
rsx! {
    div { style: "display:flex;gap:16px;align-items:center",
        AvatarButton {
            avatar_url: indigo.to_string(),
            username: "Hikari".to_string(),
            label: Some("Account menu".to_string()),
        }
        AvatarButton { username: "Hikari".to_string(), label: Some("Account menu".to_string()) }
        AvatarButton { label: Some("Sign in".to_string()) }
    }
}
```

## Qué abre

`popup` es el valor de `aria-haspopup` —`"menu"` para un desplegable, `"dialog"` para un cajón— y `expanded` es `aria-expanded`, que dice si ese menú está abierto. Un disparador en modo cajón no lleva estado expandido, ya que no tiene ninguno que anunciar.

```hikari tsx
import { HkAvatarButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center" };
const teal = "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%2064%2064'%3E%3Crect%20width='64'%20height='64'%20rx='32'%20fill='%230d9488'/%3E%3Ccircle%20cx='32'%20cy='25'%20r='11'%20fill='%23ffffff'/%3E%3Cpath%20d='M12%2058a20%2015%200%200%201%2040%200z'%20fill='%23ffffff'/%3E%3C/svg%3E";

export default () => (
  <div style={row}>
    <HkAvatarButton avatarUrl={teal} username="Nadiya" label="Account menu" popup="menu" expanded />
    <HkAvatarButton avatarUrl={teal} username="Nadiya" label="Account menu" popup="menu" expanded={false} />
    <HkAvatarButton avatarUrl={teal} username="Nadiya" label="Profile drawer" popup="dialog" />
  </div>
);
```

```hikari rust
use hikari_components::theme::{AvatarButton, AvatarButtonPopup};
let teal = "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%2064%2064'%3E%3Crect%20width='64'%20height='64'%20rx='32'%20fill='%230d9488'/%3E%3Ccircle%20cx='32'%20cy='25'%20r='11'%20fill='%23ffffff'/%3E%3Cpath%20d='M12%2058a20%2015%200%200%201%2040%200z'%20fill='%23ffffff'/%3E%3C/svg%3E";
rsx! {
    div { style: "display:flex;gap:16px;align-items:center",
        AvatarButton {
            avatar_url: teal.to_string(),
            username: "Nadiya".to_string(),
            label: Some("Account menu".to_string()),
            popup: Some(AvatarButtonPopup::Menu),
            expanded: Some(true),
        }
        AvatarButton {
            avatar_url: teal.to_string(),
            username: "Nadiya".to_string(),
            label: Some("Account menu".to_string()),
            popup: Some(AvatarButtonPopup::Menu),
            expanded: Some(false),
        }
        AvatarButton {
            avatar_url: teal.to_string(),
            username: "Nadiya".to_string(),
            label: Some("Profile drawer".to_string()),
            popup: Some(AvatarButtonPopup::Dialog),
        }
    }
}
```

## Interacción

`click` transporta el `MouseEvent` nativo. El ejemplo es un conmutador de cuentas: cada pulsación avanza al siguiente usuario, y un nuevo `avatarUrl` recibe un intento de carga nuevo. Un pequeño menú se abre al lado y `expanded` lo sigue.

```hikari tsx
import { ref } from "vue";
import { HkAvatarButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const indigo = "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%2064%2064'%3E%3Crect%20width='64'%20height='64'%20rx='32'%20fill='%236366f1'/%3E%3Ccircle%20cx='32'%20cy='25'%20r='11'%20fill='%23ffffff'/%3E%3Cpath%20d='M12%2058a20%2015%200%200%201%2040%200z'%20fill='%23ffffff'/%3E%3C/svg%3E";
const teal = "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%2064%2064'%3E%3Crect%20width='64'%20height='64'%20rx='32'%20fill='%230d9488'/%3E%3Ccircle%20cx='32'%20cy='25'%20r='11'%20fill='%23ffffff'/%3E%3Cpath%20d='M12%2058a20%2015%200%200%201%2040%200z'%20fill='%23ffffff'/%3E%3C/svg%3E";
const users = [
  { name: "Hikari", avatar: indigo },
  { name: "Nadiya", avatar: teal },
  { name: "Guest", avatar: "" },
];
const box: CSSProperties = { position: "relative", width: "fit-content" };
const menu: CSSProperties = {
  position: "absolute",
  top: "36px",
  left: 0,
  minWidth: "160px",
  padding: "4px",
  border: "1px solid #e4e4e7",
  borderRadius: "8px",
  background: "#ffffff",
  boxShadow: "0 4px 16px rgba(0, 0, 0, 0.12)",
};

export default () => {
  const index = ref(0);
  const open = ref(false);
  const user = () => users[index.value] ?? users[0];
  return (
    <div style={box}>
      <HkAvatarButton
        avatarUrl={user().avatar}
        username={user().name}
        label="Account menu"
        popup="menu"
        expanded={open.value}
        onClick={() => {
          index.value = (index.value + 1) % users.length;
          open.value = !open.value;
        }}
      />
      {open.value ? <div style={menu}>Signed in as {user().name}</div> : null}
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
| `avatarUrl` | `String` | `""` | — |
| `username` | `String` | `""` | — |
| `label` | `String` | `undefined` | — |
| `popup` | <code>String as PropType&lt;"menu" &#124; "dialog" &#124; undefined&gt;</code> | `undefined` | — |
| `expanded` | `Boolean` | `undefined` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `click` | `MouseEvent` |

### Rust

**Propiedades** — `AvatarButton`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `avatar_url` | `String` | `""` | Avatar image URL; empty renders the letter fallback (Vue `avatarUrl`, default ""). |
| `username` | `String` | `""` | Signed-in name: the fallback letter, and the image's `alt`. |
| `label` | `Option<String>` | `None` | Accessible label for the trigger — what it OPENS, not who it is. |
| `popup` | `Option<AvatarButtonPopup>` | `None` | `aria-haspopup` value (Vue `popup`). |
| `expanded` | `Option<bool>` | `None` | `aria-expanded`; omit for drawer-mode triggers (no open state). |
| `failed` | `bool` | `false` | CONTROLLED failed-load latch (Vue: the internal `avatarFailed` ref). |
| `on_error` | `Option<EventHandler<()>>` | `None` | The trigger image failed to load (the host sets `failed`). |
| `on_click` | `Option<EventHandler<MouseEvent>>` | `None` | Trigger pressed (Vue: the `click` emit, the event verbatim). |

<!-- api:end -->

## Notas

- El espejo de Rust no guarda estado: una carga de imagen fallida se informa mediante `on_error` y solo se recuerda cuando el host fija la prop `failed`; limpiarla en un nuevo `avatar_url` es también tarea del host.
- Los atributos extra caen (fallthrough) al elemento button en la forma de Vue; la forma de Rust solo tiene props tipadas.
- El botón no tiene velo de hover a propósito: lo que abre es un menú, no un editor de avatar.

## Accesibilidad

- Pase siempre `label`: es el nombre accesible del botón (`aria-label`), y debería nombrar el destino: «Account menu», no el nombre del usuario.
- Defina `popup` y `expanded` para que coincidan con lo que realmente se abre; son lo que anuncia la tecnología de asistencia.
- El texto alternativo de la imagen es el nombre de usuario; la reserva de letra no transporta texto para la tecnología de asistencia más allá de la etiqueta.

## Componentes relacionados

- [HkAuthSsoButton](./auth-sso-button.md) — un mosaico de identidad para iniciar sesión, en lugar de para el usuario con sesión iniciada.
- [HkHoverRevealAction](./hover-reveal-action.md) — mantiene las acciones de fila fuera de la vista hasta que se quieren.
