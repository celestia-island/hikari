---
title: Cabecera de administración
icon: panel-top
component:
  layer: layer3
  group: page-scaffold
  order: 702
  parent: admin-shell
  vue: HkAdminHeader
  rust: AdminHeader
---

# AdminHeader Cabecera de administración

`HkAdminHeader` es la barra superior de tres zonas de la consola: un ala inicial con la hamburguesa y la identidad con sesión (con el disparador de avatar y el desplegable de usuario), un ala central para controles de la página, y un ala final para el grupo de acciones, la parada de emergencia opcional y el conmutador de tema. Etiqueta *dónde* está usted, nunca *quién* es: el nombre con sesión vive en el bloque de identidad del desplegable, y el texto propio de la barra es el título de la vista actual.

- Es el slot `header` de [AdminShell](./admin-shell.md) / [FaceShell](./face-shell.md): el envoltorio entrega a la barra su hamburguesa móvil y sus entradas de grupo central, y la barra le devuelve los eventos de cajón que necesita.
- En teléfonos la barra cambia a modo `avatarAction="drawer"`, donde el avatar pasa a ser el abridor del cajón de navegación en lugar de un desplegable.
- El grupo de parada de emergencia es el único control destructivo que posee la barra; es optativo por host y está desactivado por defecto.

## Importación

```tsx
import { HkAdminHeader } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AdminHeader, AdminHeaderProps, AdminHeaderAvatarAction, AdminHeaderGroup, LocaleOption
use hikari_components::prelude::*; // rsx!, VNode, Element, event_handler
```

`HkAdminHeader` está en el barrel de Vue como tal y como `HAdminHeader`, con los tipos de carga de slots contra los que puede tipificar un envoltorio del host. En el lado de Rust `AdminHeader` es un componente de la **raíz del crate** con props en el prelude, así que la forma de bloque `rsx!` funciona; los tipos de datos de apoyo (`AdminHeaderGroup`, `AdminHeaderAvatarAction`, `LocaleOption`, `PopoverAnchorRect`) también son de la raíz del crate. La barra **no lleva hoja de estilos en ningún lenguaje**: toda clase que escribe es una clase de utilidad del host de la hoja de tokens de administración, así que un host que no incluya ese cromo obtiene el marcado y no el aspecto.

## Las tres alas y la identidad

El ala inicial contiene, en orden: la hamburguesa (cuando `show_hamburger`), el disparador del avatar (cuando se monta una identidad), el espaciador del modo cajón, y el título (solo en modo menú). Dentro de la superficie del desplegable, la barra renderiza el bloque de identidad —un indicador pendiente o la tarjeta de perfil con nombre, correo e insignias de grupo—, después las filas del menú en el orden de los elementos, después las filas del host antes de `logout`, después el ala central, y después el ala final. En un menú con identidad (un nombre o un correo), la fila «Avatar» sigue la PRESENCIA del slot `avatar-modal`: un host sin editor no proporciona el slot y no muestra esa fila, mientras que un slot provisto mantiene la fila sea lo que sea que renderice su cuerpo. Esa regla gobierna solo la fila «Avatar»: la cascada de idioma, el enlace externo, las filas `user-menu-items` / `user-menu-extra` del propio host y el cierre de sesión siguen sus propias props y slots. Hay dos formas de menú que por construcción no llevan fila «Avatar»: mientras la identidad aún no se ha cargado, el menú muestra solo la fila de cierre de sesión forzado, cualesquiera sean los slots que aporte el host; y la cara de escritorio con marca (`brand` / `brandSrc` en modo menú) no monta ningún desplegable.

`manage-identity-mounting` es una regla real, no un valor predeterminado: el disparador solo se renderiza cuando el host suministró uno de `username`, `user_email`, `avatar_url`, `signing_in_label`, o el forzado de cierre de sesión, igual que el computed `identityMounted` de Vue. La letra del avatar recurre a `?` para un nombre vacío en ambas implementaciones, y `avatar_url` renderiza una imagen con un pestillo de fallo controlado (`avatar_failed`), porque una imagen rota es un estado que posee el host.

```hikari tsx
import { HkAdminHeader } from "@celestia-island/hikari";

export default () => (
  <HkAdminHeader
    title="Providers"
    username="ada"
    userEmail="ada@example.com"
    avatarUrl="https://example.com/avatar.png"
    userGroups={[{ id: "admins", name: "Administrators" }]}
    onLogout={() => {}}
    onHamburger={() => {}}
    showHamburger
  />
);
```

```hikari rust
fn top_bar() -> VNode {
    let bar = AdminHeader(AdminHeaderProps {
        title: "Providers".to_string(),
        username: "ada".to_string(),
        user_email: "ada@example.com".to_string(),
        avatar_url: "https://example.com/avatar.png".to_string(),
        user_groups: vec![],
        signing_in_label: None,
        show_hamburger: true,
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![bar])
}
rsx! { div { {top_bar()} } }
```

El título se sitúa junto al avatar y es la vista actual, no el usuario; el chip de grupo se renderiza como una pequeña insignia dentro del desplegable. Nada del desplegable está en este fotograma estático: `user_menu_open` decide eso, abajo.

## El desplegable, su ancla y su estado controlado

`user_menu_open` es una marca controlada **en el espejo**; en Vue la barra posee el estado abierto internamente y no hay prop para sembrarlo o leerlo. Una pulsación en el avatar lo alterna en modo `avatarAction="menu"` y emite `avatarClick` en modo `"drawer"` (el envoltorio abre entonces el cajón de navegación, que lleva el mismo contenido de usuario en su pie `userPanel`). Las filas informan mediante `on_menu_select` con una clave —`avatar`, `locale:<code>`, `go-to-frontend`, `logout`, `force-signout`— y la barra cierra el desplegable con una pulsación de fila, con Escape, o cuando el host devuelve la marca; el espejo expone ese despacho como la función pura `admin_header_menu_action`.

La superficie se ancla a un rectángulo: `menu_anchor` es un `PopoverAnchorRect` opcional (el espejo mide uno a partir de un id de elemento mediante `feedback::popover::anchor_rect_from_element_id`), y sin uno el panel se fija al ancestro posicionado más cercano. `menu_offset` es el hueco, con 6 por defecto como el de `HkMenu`.

```hikari tsx
import { HkAdminHeader } from "@celestia-island/hikari";

export default () => (
  <HkAdminHeader
    title="Providers"
    username="ada"
    userEmail="ada@example.com"
    userGroups={[{ id: "admins", name: "Administrators" }, { id: "ops", name: "Operations" }]}
    localeOptions={[{ code: "en", label: "English" }, { code: "zh-Hans", label: "简体中文" }]}
    currentLocale="en"
    goToFrontendLabel="Go to frontend"
    logoutLabel="Sign out"
    onLocaleSelect={() => {}}
    onLogout={() => {}}
  />
);
```

```hikari rust
fn open_dropdown() -> VNode {
    let bar = AdminHeader(AdminHeaderProps {
        title: "Providers".to_string(),
        username: "ada".to_string(),
        user_email: "ada@example.com".to_string(),
        user_groups: vec![],
        locale_options: vec![LocaleOption {
            code: "en".to_string(),
            label: "English".to_string(),
        }],
        current_locale: Some("en".to_string()),
        go_to_frontend_label: Some("Go to frontend".to_string()),
        logout_label: Some("Sign out".to_string()),
        user_menu_open: true,
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![bar])
}
rsx! { div { {open_dropdown()} } }
```

La tarjeta de Vue configura los contenidos del desplegable (grupos, idiomas, etiquetas de fila) pero deja su estado abierto interno: en Vue la barra posee `userMenuOpen` y no hay prop para preabrirlo. La tarjeta de Rust pasa `user_menu_open: true`, que el espejo acepta porque allí es una prop controlada, así que esa tarjeta pinta la superficie abierta: primero el bloque de identidad, luego las filas con la tinta de peligro en cerrar sesión y la marca en el idioma actual. Ponga las dos lado a lado y este es el único punto donde las dos APIs divergen de forma: Vue esconde el motor del desplegable (un `HkMenu` dentro), el espejo expone su estado.

## El grupo de acciones, la parada de emergencia y los deltas

`actions` (Vue) / `header_actions` (espejo) es una lista plana de vnodes renderizados como el grupo del ala final, en orden. Dentro de `AdminShell` el envoltorio de Vue alimenta esa lista desde la barra de acciones que aporta, así que la mayoría de hosts nunca la pasan; una cara que consume `FaceShell` directamente pasa la suya.

La parada de emergencia es optativa mediante `show_emergency_stop`, con un par de etiqueta e información sobre herramientas en reposo y otro enganchado (`emergency_stop_label` / `.._title` y las variantes `.._active_label` / `.._active_title`), una tinta `emergency_stop_active` (`is-active`), y `emergency_stop_loading` para la pulsación en curso. `emergency_stop_extra` se renderiza después, y `theme_toggle` después de eso. `center` es el grupo central propiedad de la página (una tira de filtros, un selector segmentado): llega desde el canal central del envoltorio en Vue y es una prop simple en el espejo.

**[D]** Los deltas documentados: `avatar_failed` y `menu_avatar_failed` son props controladas en lugar de pestillos internos de imagen (el host los reinicia en un cambio de URL); el *motor* del desplegable no se espeja: el `HkMenu` de Vue posee la ruta de nivel y la ventana de salida del hover, mientras el espejo renderiza un `hk-menu-level` sobre la superficie del panel de selección y cierra con una pulsación de fila, con Escape o con la marca del host; `chrome` solo selecciona la clase de sangrado `--chrome`, y los controles de ventana mismos llegan mediante los slots propios del host; el grupo de identidad pendiente se monta en `on_force_sign_out.is_some()`, así que un manejador sin etiqueta produce igualmente el disparador; y la banda final `user-menu-extra` de Vue aún no tiene espejo.

```hikari tsx
import { HkAdminHeader, HkIconButton } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkAdminHeader
      title="Providers"
      username="ada"
      userEmail="ada@example.com"
      actions={[<HkIconButton icon="Settings" aria-label="Settings" key="s" />]}
      showEmergencyStop
      emergencyStopActive
      emergencyStopActiveLabel="Stop engaged"
      emergencyStopLabel="Stop all jobs"
      emergencyStopLoading={false}
      onEmergencyStop={() => {}}
    />
    <HkAdminHeader avatarAction="drawer" signingInLabel="Signing in…" onAvatarClick={() => {}} />
  </div>
);
```

```hikari rust
fn action_wing() -> VNode {
    let bar = AdminHeader(AdminHeaderProps {
        title: "Providers".to_string(),
        username: "ada".to_string(),
        user_email: "ada@example.com".to_string(),
        show_emergency_stop: true,
        emergency_stop_active: true,
        emergency_stop_active_label: "Stop engaged".to_string(),
        emergency_stop_label: "Stop all jobs".to_string(),
        center: Some(tairitsu_vdom::VNode::Text(VText::new("Region: cn-east"))),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![bar])
}
rsx! { div { {action_wing()} } }
```

La primera tarjeta es la parada de emergencia enganchada con un grupo central propiedad de la página; la segunda es el modo cajón de identidad pendiente, donde el avatar pasa a ser el abridor del cajón y tanto el título como la identidad se quedan fuera de la barra. El `signing_in_label` del espejo es el mismo opt-in: pasarlo monta el grupo incluso sin nombre de usuario aún.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `title` | `String` | `""` | — |
| `showHamburger` | `Boolean` | `false` | — |
| `compact` | `Boolean` | `false` | — |
| `chrome` | `Boolean` | `false` | — |
| `actions` | `Array as PropType<VNode[]>` | `() => []` | — |
| `username` | `String` | `""` | — |
| `avatarUrl` | `String` | `""` | — |
| `userEmail` | `String` | `""` | — |
| `userGroups` | `Array as PropType<{ id: string; name: string }[]>` | `() => []` | — |
| `avatarAction` | <code>String as PropType&lt;"menu" &#124; "drawer"&gt;</code> | `"menu"` | — |
| `signingInLabel` | `String` | `undefined` | — |
| `onForceSignOut` | `Function` | `undefined` | — |
| `forceSignOutLabel` | `String` | `undefined` | — |
| `showEmergencyStop` | `Boolean` | `false` | — |
| `emergencyStopActive` | `Boolean` | `false` | — |
| `emergencyStopActiveLabel` | `String` | `""` | — |
| `emergencyStopActiveTitle` | `String` | `""` | — |
| `emergencyStopLabel` | `String` | `""` | — |
| `emergencyStopTitle` | `String` | `""` | — |
| `emergencyStopLoading` | `Boolean` | `false` | — |
| `avatarMenuLabel` | `String` | `undefined` | — |
| `avatarTriggerLabel` | `String` | `undefined` | — |
| `localeMenuLabel` | `String` | `undefined` | — |
| `localeOptions` | `Array as PropType<LocaleOption[]>` | `() => []` | — |
| `currentLocale` | `String` | `undefined` | — |
| `items` | `Array as PropType<HkMenuItem[]>` | `undefined` | — |
| `logoutLabel` | `String` | `undefined` | — |
| `adminGroupLabel` | `String` | `undefined` | — |
| `goToFrontendLabel` | `String` | `undefined` | — |
| `brandSrc` | `String` | `undefined` | — |
| `brandAlt` | `String` | `""` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `logout` | — |
| `goToFrontend` | — |
| `hamburger` | — |
| `avatarClick` | — |
| `emergencyStop` | — |
| `localeSelect` | `string` |
| `select` | `string, HkMenuItem` |

### Rust

**Propiedades** — `AdminHeader`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `title` | `String` | `""` | The open view's title — the bar labels WHERE you are, never who you are (empty hides the node). |
| `show_hamburger` | `bool` | `false` | Show the hamburger (mobile: the shell's drawer trigger). |
| `compact` | `bool` | `false` | Compact bar (`s-glass-header--compact`). |
| `chrome` | `bool` | `false` | Chrome inset (`s-glass-header--chrome`): pass true iff the bar renders the window controls, so the right inset follows the window-controls contract instead of the content inset. |
| `header_actions` | `Vec<Element>` | `[]` | The action cluster (Vue: `actions`, the action-bar channel's rows). |
| `header_action_slots` | `Vec<(PageActionRegistration, Element)>` | `[]` | The header action cluster WITH slot identity (Vue: the ranked `provideActionBar` registrations, relayed as the header slot's `actions` VNodes). |
| `username` | `String` | `""` | Signed-in name: the avatar fallback letter, the dropdown identity block and the pending-state branch. |
| `avatar_url` | `String` | `""` | Avatar image URL (empty renders the letter fallback). |
| `user_email` | `String` | `""` | Signed-in email (the dropdown identity block's second line). |
| `user_groups` | `Vec<AdminHeaderGroup>` | `[]` | Permission groups (the dropdown's badge row). |
| `avatar_action` | `AdminHeaderAvatarAction` | `AdminHeaderAvatarAction::Menu` | What the avatar trigger does (Vue: `avatarAction`). |
| `signing_in_label` | `Option<String>` | `None` | Pending-identity label (also the opt-in that mounts the cluster while the identity is still loading). |
| `force_sign_out_label` | `Option<String>` | `None` | Pending-state escape hatch label (see `AdminHeaderProps::on_force_sign_out`). |
| `show_emergency_stop` | `bool` | `false` | Show the emergency-stop button. |
| `emergency_stop_active` | `bool` | `false` | The stop is currently engaged (`is-active`). |
| `emergency_stop_active_label` | `String` | `""` | Engaged label (Vue: `emergencyStopActiveLabel`). |
| `emergency_stop_active_title` | `String` | `""` | Engaged tooltip (Vue: `emergencyStopActiveTitle`). |
| `emergency_stop_label` | `String` | `""` | Resting label (Vue: `emergencyStopLabel`). |
| `emergency_stop_title` | `String` | `""` | Resting tooltip (Vue: `emergencyStopTitle`). |
| `emergency_stop_loading` | `bool` | `false` | Busy state: renders `is-loading` and disables the button. |
| `avatar_menu_label` | `Option<String>` | `None` | Dropdown label overrides (fall back to the i18n bundle). |
| `avatar_trigger_label` | `Option<String>` | `None` | Accessible label for the avatar trigger (`aria-label`). |
| `locale_menu_label` | `Option<String>` | `None` | Language row label override. |
| `locale_options` | `Vec<LocaleOption>` | `[]` | The offered locales (the Language cascade); empty hides the row. |
| `current_locale` | `Option<String>` | `None` | The active locale code (the cascade's check). |
| `logout_label` | `Option<String>` | `None` | Logout row label override. |
| `admin_group_label` | `Option<String>` | `None` | The "Administrators" chip label override. |
| `go_to_frontend_label` | `Option<String>` | `None` | "Go to frontend" row label: the row is hidden unless provided. |
| `avatar_failed` | `bool` | `false` | CONTROLLED trigger-image failure latch (Vue: `avatarFailed` inside HkAvatarButton). |
| `menu_avatar_failed` | `bool` | `false` | CONTROLLED dropdown-image failure latch (Vue: `menuAvatarFailed`). |
| `user_menu_open` | `bool` | `false` | CONTROLLED dropdown visibility (Vue: `userMenuOpen`). |
| `menu_anchor` | `Option<PopoverAnchorRect>` | `None` | The trigger rect to anchor the dropdown against (`feedback::popover::anchor_rect_from_element_id` measures one by id). |
| `menu_offset` | `f64` | `6.0` | Gap between the bar and the surface (Vue: HkMenu's `offset` default 6). |
| `center` | `Option<Element>` | `None` | Page-owned centre group (filter strips, segmented pickers). |
| `emergency_stop_extra` | `Option<Element>` | `None` | Extra controls appended after the emergency stop. |
| `theme_toggle` | `Option<Element>` | `None` | The right wing's trailing control (Vue: `slots['theme-toggle']`). |
| `avatar_modal` | `Option<Element>` | `None` | Host-owned avatar editor, rendered after the bar (Vue: the scoped `avatar-modal` slot — the host owns its open state, see the header). |
| `menu_identity` | `Option<Element>` | `None` | Host-owned identity block for the dropdown (Vue: the `identity` slot). |
| `user_menu` | `Option<Element>` | `None` | Host-owned dropdown body; wins over the built-in rows. |
| `user_menu_items` | `Option<Element>` | `None` | Host-owned account rows seated directly above the logout row (Vue: the `user-menu-items` slot, carried by HkMenu's `before-item` splice). |
| `items` | `Option<Vec<AdminHeaderMenuItem>>` | `None` | Host-owned dropdown rows (Vue: the `items` prop). |
| `on_hamburger` | `Option<EventHandler<()>>` | `None` | Hamburger pressed (Vue: the `hamburger` emit). |
| `on_avatar_click` | `Option<EventHandler<()>>` | `None` | Avatar trigger pressed in DRAWER mode (Vue: the `avatarClick` emit). |
| `on_user_menu_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired dropdown state (Vue: HkMenu's `update:open`). |
| `on_menu_select` | `Option<EventHandler<String>>` | `None` | Fires with the selected row key; see `admin_header_menu_action` for the dispatch Vue performs on the same key. |
| `on_force_sign_out` | `Option<EventHandler<()>>` | `None` | The pending-state escape hatch (Vue: the `onForceSignOut` function prop; its PRESENCE mounts the cluster). |
| `on_emergency_stop` | `Option<EventHandler<()>>` | `None` | Emergency stop pressed (Vue: the `emergencyStop` emit). |
| `on_locale_select` | `Option<EventHandler<String>>` | `None` | A language child was chosen (Vue: the `localeSelect` emit). |
| `on_go_to_frontend` | `Option<EventHandler<()>>` | `None` | The frontend row was chosen (Vue: the `goToFrontend` emit). |
| `on_logout` | `Option<EventHandler<()>>` | `None` | The logout row was chosen (Vue: the `logout` emit). |
| `on_avatar_error` | `Option<EventHandler<()>>` | `None` | The trigger image failed to load (sets the controlled `avatar_failed`). |
| `on_menu_avatar_error` | `Option<EventHandler<()>>` | `None` | The dropdown image failed to load (sets `menu_avatar_failed`). |

<!-- api:end -->

## Accesibilidad

- La barra es un `<header>`; dentro del marco del envoltorio tiene alcance al envoltorio en lugar de pasar a ser el `banner` de la página, que es el referente correcto para una banda de cromo que está bajo un título de ventana.
- El disparador del avatar es un `<button>` con `aria-haspopup` y `aria-expanded` que reflejan `user_menu_open`; su nombre accesible es la prop `avatar_trigger_label` (o el `avatarTriggerLabel` de Vue), así que un host que renderice un disparador solo de avatar debe pasar uno, ya que una imagen con alt vacío y un span de letra no le dan nombre.
- La hamburguesa es un botón real con el glifo de hamburguesa dentro de un span de etiqueta, así que su nombre accesible viene del texto renderizado que suministra el host; el envoltorio solo decide si se muestra.
- La superficie del desplegable lleva un nivel `role="menu"`, un botón `hk-menu-row` por elemento, una columna de marca reservada (`data-on` / `data-checked`) y la tinta de peligro en la fila de cerrar sesión: la misma gramática que renderiza `HkMenu`, así que un usuario de teclado se encuentra un menú en lugar de una lista de enlaces.
- La parada de emergencia es un botón real que lleva `disabled` mientras carga e `is-active` mientras está enganchado; su etiqueta visible es `emergency_stop_active_label` en el estado enganchado y `emergency_stop_label` en caso contrario, y el atributo `title` lleva la información sobre herramientas correspondiente: ambos deben pasarse, porque el componente renderiza las cadenas tal cual en lugar de localizarlas.
- El bloque de identidad pendiente renderiza un indicador y la frase `signing_in_label` en lugar de las filas del menú, así que las acciones de fila no se anuncian mientras no haya identidad sobre la que actuar: el modo se anuncia por lo que falta, no por un mensaje de estado separado.

## Componentes relacionados

- [AdminShell](./admin-shell.md) — el marco para el que está hecha esta barra: aporta las entradas de hamburguesa móvil y el canal central, y monta la barra en su slot `header`.
