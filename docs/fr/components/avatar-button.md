---
title: AvatarButton Bouton avatar
icon: circle-user
component:
  layer: layer1
  group: buttons
  order: 100
  vue: HkAvatarButton
  rust: AvatarButton
---

# AvatarButton Bouton avatar

`HkAvatarButton` est le déclencheur avatar : le bouton de compte rond en haut de chaque face d'application. Il possède la grammaire d'avatar partagée — l'image, le repli gracieux sur la lettre quand il n'y a pas d'image ou qu'elle a échoué à charger, et l'empreinte ronde de 28 px — pour que chaque face le rende de la même façon.

- C'est un déclencheur, pas un menu : ce qui s'ouvre à la pression appartient à l'hôte. Pour l'en-tête de console standard qui en contient déjà un, voir l'en-tête d'administration.
- Pour montrer à qui appartient un contenu, sans action, utilisez l'avatar plutôt qu'un bouton.

## Importation

```tsx
import { HkAvatarButton } from "@celestia-island/hikari";
```

```rust
// The mirror lives in the crate's `theme` module, not at its root.
use hikari_components::theme::AvatarButton;
```

Dans la forme Vue, le composant est l'export nommé `HkAvatarButton` ; dans la forme Rust, la fonction est `hikari_components::theme::AvatarButton`, donc une barrière commence par un `use` limité au bloc pour elle.

## Image, lettre et nom vide

`avatarUrl` est l'image ; `username` est la lettre montrée quand l'image manque — le premier caractère, mis en capitale — et le texte alternatif de l'image. Sans ni l'une ni l'autre, le bouton montre `?`. `label` est le nom accessible du déclencheur et doit dire ce qu'il ouvre, pas qui est l'utilisateur.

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

## Ce que le bouton ouvre

`popup` est la valeur d'`aria-haspopup` — `"menu"` pour un menu déroulant, `"dialog"` pour un tiroir — et `expanded` est `aria-expanded`, qui dit si ce menu est ouvert. Un déclencheur en mode tiroir ne porte aucun état d'expansion, puisqu'il n'a rien à annoncer.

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

## Interaction

`click` porte le `MouseEvent` natif. L'exemple est un sélecteur de compte : chaque pression avance à l'utilisateur suivant, et un nouvel `avatarUrl` obtient une nouvelle tentative de chargement. Un petit menu s'ouvre en même temps et `expanded` le suit.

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

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `avatarUrl` | `String` | `""` | — |
| `username` | `String` | `""` | — |
| `label` | `String` | `undefined` | — |
| `popup` | <code>String as PropType&lt;"menu" &#124; "dialog" &#124; undefined&gt;</code> | `undefined` | — |
| `expanded` | `Boolean` | `undefined` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `click` | `MouseEvent` |

### Rust

**Propriétés** — `AvatarButton`

| Propriété | Type | Défaut | Description |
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

## Notes

- Le miroir Rust ne garde aucun état : un échec de chargement d'image est rapporté par `on_error` et retenu seulement quand l'hôte pose le prop `failed` ; le réinitialiser sur un nouvel `avatar_url` est aussi le travail de l'hôte.
- Les attributs supplémentaires passent à l'élément bouton dans la forme Vue ; la forme Rust n'a que des props typés.
- Le bouton n'a délibérément aucun voile de survol : ce qu'il ouvre est un menu, pas un éditeur d'avatar.

## Accessibilité

- Passez toujours `label` : c'est le nom accessible du bouton (`aria-label`), et il doit nommer la destination — « Account menu », pas le nom de l'utilisateur.
- Réglez `popup` et `expanded` en fonction de ce qui s'ouvre réellement ; c'est ce que les technologies d'assistance annoncent.
- Le texte alternatif de l'image est le nom d'utilisateur ; le repli sur la lettre ne porte aucun texte pour les technologies d'assistance au-delà du libellé.

## Composants associés

- [HkAuthSsoButton](./auth-sso-button.md) — une tuile d'identité pour se connecter, plutôt que pour l'utilisateur déjà connecté.
- [HkHoverRevealAction](./hover-reveal-action.md) — garde les actions de ligne hors de vue jusqu'à ce qu'on en veuille.
