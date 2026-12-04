---
title: Avatar Avatar
icon: circle-user-round
component:
  layer: layer1
  group: data-display
  order: 10
  vue: HkAvatar
  rust: Avatar
---

# Avatar Avatar

`HkAvatar` est la puce d'identité : une surface ronde de taille fixe qui montre soit une image, soit, à défaut, la première lettre d'un nom. C'est la seule grammaire d'avatar de la bibliothèque — l'empreinte ronde, la puce à lettre et le verrou d'image échouée vivent tous ici, si bien que chaque registre, ligne de liste et surface de compte représente une personne de la même façon. Recourez-y partout où une personne ou une organisation est représentée sans action attachée.

- Quand l'avatar lui-même est un déclencheur qui ouvre un menu, utilisez [HkAvatarButton](./avatar-button.md) : il compose ce même avatar et ajoute la sémantique de bouton.
- Un compte ou un point de couleur épinglé au coin d'un avatar est un [HkCornerBadge](./corner-badge.md), pas une variante de ce composant.
- Un court métadonnée qui libelle une ligne — un type, un état — est une [Badge](./badge.md) ou une puce [Tag](./tag.md) plutôt qu'un avatar.

## Importation

```tsx
import { HkAvatar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Avatar, AvatarSize
use hikari_components::prelude::*; // rsx!, VNode
```

La forme Rust est une fonction ordinaire, `Avatar(AvatarProps { … })`. Dans `rsx!`, chaque prop peut être omise, une prop omise prend sa valeur par défaut, et les enfants du composant ne sont pas rendus du tout — le contenu de l'avatar se déduit de `src` et `name` seuls.

## Tailles

Trois paliers — `sm`, `md` (par défaut) et `lg` — portés par `hk-avatar-{size}` : 32 px, 40 px et 48 px de côté, avec une taille de police correspondante pour la puce à lettre.

```hikari tsx
import { HkAvatar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkAvatar size="sm" name="Ada Lovelace" />
    <HkAvatar name="Grace Hopper" />
    <HkAvatar size="lg" name="Alan Turing" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center",
        Avatar { size: AvatarSize::Sm, name: Some("Ada Lovelace".to_string()) }
        Avatar { name: Some("Grace Hopper".to_string()) }
        Avatar { size: AvatarSize::Lg, name: Some("Alan Turing".to_string()) }
    }
}
```

## Image et repli sur la lettre

Avec `src`, le composant rend un `<img>` dont l'`alt` est `name` ; sans `src` — ou dès que cette image a échoué à charger — il rend le premier caractère du nom, mis en capitale, dans une puce `span.hk-avatar-fallback`. La lettre de repli est le premier caractère de `name` tel que JavaScript compte les caractères, et un `name` absent retombe sur le substitut localisé `?`.

Le verrou d'image échouée est par URL : un 404 remplace l'image cassée par la puce à lettre exacte que dessine la branche sans `src`, et pointer `src` sur une nouvelle URL redonne une tentative fraîche à l'image. C'est ce qui empêche un registre d'afficher le glyphe d'image cassée du navigateur. Le miroir Rust rend le `src` qu'on lui donne — il ne porte aucun état de chargement, donc la capture montre l'image.

```hikari tsx
import { HkAvatar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkAvatar
      src="data:image/svg+xml;utf8,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2240%22 height=%2240%22%3E%3Crect width=%2240%22 height=%2240%22 fill=%22%237c9cff%22/%3E%3C/svg%3E"
      name="Ada Lovelace"
    />
    <HkAvatar name="格蕾丝·霍珀" />
    <HkAvatar />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center",
        Avatar { src: Some("data:image/svg+xml;utf8,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2240%22 height=%2240%22%3E%3Crect width=%2240%22 height=%2240%22 fill=%22%237c9cff%22/%3E%3C/svg%3E".to_string()), name: Some("Ada Lovelace".to_string()) }
        Avatar { name: Some("格蕾丝·霍珀".to_string()) }
        Avatar {}
    }
}
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `src` | `String` | — | — |
| `name` | `String` | — | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |

### Rust

**Propriétés** — `Avatar`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `src` | `Option<String>` | `None` | Image source; when absent the initial fallback renders. |
| `name` | `Option<String>` | `None` | User name (also the image `alt`). |
| `size` | `AvatarSize` | `AvatarSize::Md` | — |

<!-- api:end -->

## Accessibilité

- Avec une image, l'avatar est décoratif à neutre : l'`<img alt>` est `name`, si bien que le nom d'une personne est annoncé une fois et que la puce n'a besoin d'aucun libellé supplémentaire.
- Sans image, la puce de repli est du texte ordinaire — le nom accessible devient l'initiale seule. Quand l'initiale est la seule chose qui distingue deux personnes dans une ligne, mettez le nom complet dans le texte propre à la ligne pour que l'initiale ne soit pas tout ce qui est annoncé.
- L'avatar n'est pas focalisable et n'a aucune sémantique interactive ; en faire un déclencheur est le travail de [HkAvatarButton](./avatar-button.md), et cette page porte l'histoire du clavier.

## Composants associés

- [HkAvatarButton](./avatar-button.md) — le même avatar rond en déclencheur de menu.
- [HkCornerBadge](./corner-badge.md) — un point, un compte ou un libellé épinglé au coin d'un avatar.
- [HkBadge](./badge.md) — un petit libellé codé par teinte, pour des métadonnées plutôt que pour une identité.
