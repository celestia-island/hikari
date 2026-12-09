---
title: Élément d'identité de menu
icon: id-card
component:
  layer: layer2
  group: menus-tabs
  order: 70
  vue: HkMenuIdentityItem
  rust: MenuIdentityItem
---

# MenuIdentityItem Élément d'identité de menu

`HkMenuIdentityItem` est la ligne d'identité en haut d'un menu d'utilisateur : un avatar rond à côté d'un nom et d'un sous-titre facultatif, avec une suite de pastilles facultative en dessous. L'avatar est une image quand vous lui donnez une URL et une puce à lettre sinon, et une URL qui échoue à charger retombe sur la même puce au lieu du glyphe d'image cassée du navigateur.

- C'est une ligne de *présentation*, pas un contrôle : elle n'a ni gestionnaire de clic, ni cible de focus, ni état de survol des deux côtés, donc les actions de compte à côté sont bâties à partir de lignes séparées comme [MenuActionItem](./menu-action-item.md).
- Sa marge intérieure est celle des lignes du panneau de menu avec une bordure transparente réservée, pour qu'elle s'aligne sur les lignes d'action et les lignes de navigation au-dessus dans la même liste.
- Un groupe de lignes sous une légende est une [MenuSection](./menu-section.md) ; une ligne de navigation avec ses propres états est un [NavItem](./nav-item.md).

## Importation

```tsx
import { HkMenuIdentityItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MenuIdentityItem
use hikari_components::prelude::*; // MenuIdentityItemProps, rsx!, VNode
```

La forme Rust est une fonction ordinaire, `MenuIdentityItem(MenuIdentityItemProps { … })`, et la structure est dans le prelude. Dans `rsx!`, chaque prop peut être omise — les cinq champs ont un défaut — donc un bloc vide rend la puce « ? » avec une colonne de texte vide. Le slot `#badges` de Vue est le champ `badges`, et c'est un `Option<Element>` : écrivez `badges: Some(rsx! { … })`.

Le miroir est un portage ligne à ligne du rendu Vue : les deux produisent les mêmes noms de classes depuis la même feuille de style (vendue dans la crate avec `no_hash`, pour que `.hk-menu-identity-item*` soit littéral des deux côtés). Deux écarts de comportement sont documentés ci-dessous plutôt que laissés à découvrir.

## Avatar, repli sur la lettre et texte alternatif

La cellule d'avatar fait 36 px de large avec `aria-hidden="true"` — l'avatar est une décoration, et le nom à côté est l'identité. Ce qui remplit la cellule dépend de `avatarUrl` :

- une URL vraie rend un `<img>` avec `object-fit: cover` ; le texte alternatif est `avatarAlt`, ou `name` quand `avatarAlt` est vide (Vue rend `avatarAlt || name` ; le `menu_identity_img_alt` de Rust est la même fonction) ;
- une URL vide, ou une URL que le navigateur a échoué à charger, rend la puce à lettre : le premier caractère de `name`, mis en capitale, ou `?` quand il n'y a pas de nom. Le verrou d'échec de chargement est partagé avec `HkAvatar` et `HkAvatarButton` (`useAvatarImage`) et il est par URL, si bien qu'un nouvel `avatarUrl` obtient une tentative fraîche au lieu de rester cassé toute la vie de la ligne.

`name` et `subtitle` ne sont rendus que lorsqu'ils ne sont pas vides, donc une chaîne vide signifie « aucune ligne » plutôt qu'une ligne vide. Un nom plus long que la colonne se tronque avec des points de suspension ; les deux lignes sont en `white-space: nowrap` avec `text-overflow: ellipsis`.

```hikari tsx
import { HkMenuIdentityItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const panel: CSSProperties = { display: "grid", gap: "12px", width: "260px" };

export default {
  setup() {
    return () => (
      <div style={panel}>
        <HkMenuIdentityItem
          avatarUrl="https://example.com/ada.png"
          name="Ada Lovelace"
          subtitle="ada@celestia.world"
          avatarAlt="Portrait"
        />
        <HkMenuIdentityItem
          avatarUrl="https://example.com/missing.png"
          name="Grace Hopper"
          subtitle="grace@celestia.world"
        />
        <HkMenuIdentityItem name="ada lovelace" subtitle="Fallback letter, unnamed alt" />
      </div>
    );
  },
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:260px",
        MenuIdentityItem {
            avatar_url: "https://example.com/ada.png".to_string(),
            name: "Ada Lovelace".to_string(),
            subtitle: "ada@celestia.world".to_string(),
            avatar_alt: "Portrait".to_string(),
        }
        // A 404 in the browser flips Vue's row to the letter chip; the
        // snapshot has no such event, so the mirror renders the image branch.
        MenuIdentityItem {
            avatar_url: "https://example.com/missing.png".to_string(),
            name: "Grace Hopper".to_string(),
            subtitle: "grace@celestia.world".to_string(),
        }
        MenuIdentityItem {
            name: "ada lovelace".to_string(),
            subtitle: "Fallback letter, unnamed alt".to_string(),
        }
    }
}
```

Le verrou d'échec de chargement n'existe qu'en Vue, parce que c'est un état qui survit entre les rendus : le miroir Rust n'a pas d'état par instance et rend la branche `img` dès que `avatar_url` n'est pas vide, si bien qu'une URL périmée dans une forme Rust garde le glyphe d'image cassée du navigateur jusqu'à ce que l'hôte passe une autre URL.

## Pastilles, et la bande de slot vide

Le slot `#badges` se rend dans `div.hk-menu-identity-item__badges`, une rangée flex enveloppante à 2 px sous le sous-titre. Les puces qu'on y met gardent leur taille et leur encre ; la rangée ne fait que les aligner et les enrouler.

L'enveloppe existe chaque fois que le slot a été *fourni*, même s'il ne contient rien — exactement comme un slot Vue fourni mais vide, qui garde une bande avec marge. En Vue, le slot est testé sur sa présence (`slots.badges && …`), donc passer une fonction vide rend quand même l'enveloppe ; en Rust, un `badges: Some(…)` fourni la rend aussi, y compris `Some(empty_vnode())`. Omettez le slot, ou passez `None`, pour n'avoir aucune enveloppe du tout.

```hikari tsx
import { HkMenuIdentityItem, HkTag } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const panel: CSSProperties = { display: "grid", gap: "12px", width: "260px" };
const chips: CSSProperties = { display: "flex", gap: "4px", flexWrap: "wrap" };

export default {
  setup() {
    return () => (
      <div style={panel}>
        <HkMenuIdentityItem
          name="Ada Lovelace"
          subtitle="Owner"
          v-slots={{
            badges: () => (
              <div style={chips}>
                <HkTag variant="primary">PRO</HkTag>
                <HkTag>2FA</HkTag>
              </div>
            ),
          }}
        />
        <HkMenuIdentityItem name="Ada Lovelace" subtitle="No badges slot at all" />
      </div>
    );
  },
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:260px",
        MenuIdentityItem {
            name: "Ada Lovelace".to_string(),
            subtitle: "Owner".to_string(),
            badges: Some(rsx! {
                div { style: "display:flex;gap:4px;flex-wrap:wrap",
                    span { class: "hk-badge", "PRO" }
                    span { class: "hk-badge", "2FA" }
                }
            }),
        }
        MenuIdentityItem {
            name: "Ada Lovelace".to_string(),
            subtitle: "No badges slot at all".to_string(),
        }
    }
}
```

Les puces de l'exemple Vue sont des puces [Tag](./tag.md). La crate Rust n'a pas de miroir de ce composant (son `Tag` est un composant natif de la crate Rust, l'original d'avant le miroir), donc l'exemple Rust conserve l'aspect de puce avec un `span.hk-badge`, la classe que les pastilles de la bibliothèque utilisent déjà.

## La lettre de repli, octet par octet

Vue lit `(name || "?").charAt(0).toUpperCase()` ; le `menu_identity_fallback_initial` de Rust lit le premier `char` du nom et le met en capitale. Pour l'ASCII et pour les lettres du BMP, les deux s'accordent, y compris sur les cas d'expansion que les deux moteurs partagent (`"ß".toUpperCase()` vaut `"SS"` des deux côtés).

Ils divergent sur les caractères astraux. Le `charAt(0)` de JavaScript adresse une unité de code UTF-16, donc un nom qui commence par un emoji donne la moitié d'une paire de substitution, et `toUpperCase` la laisse inchangée ; un `char` Rust est un scalaire Unicode, donc le miroir montre l'emoji lui-même. Les noms qui commencent par une marque combinante ou un sélecteur de variante se comportent de la même façon : Vue prend une unité de code, Rust un scalaire. Gardez un premier caractère en lettre simple quand la puce de repli compte.

```hikari tsx
import { HkMenuIdentityItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const panel: CSSProperties = { display: "grid", gap: "12px", width: "260px" };

export default {
  setup() {
    return () => (
      <div style={panel}>
        <HkMenuIdentityItem name="ada lovelace" />
        <HkMenuIdentityItem name="ß-traße" />
        <HkMenuIdentityItem name="🦦 otter" subtitle="astral first character" />
        <HkMenuIdentityItem />
      </div>
    );
  },
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:260px",
        MenuIdentityItem { name: "ada lovelace".to_string() }
        // Both engines expand the sharp s: "ß".to_uppercase() is "SS".
        MenuIdentityItem { name: "ß-traße".to_string() }
        // Vue takes one UTF-16 code unit here (half the pair); Rust takes
        // the whole scalar, so the glyph below is the emoji.
        MenuIdentityItem {
            name: "🦦 otter".to_string(),
            subtitle: "astral first character".to_string(),
        }
        MenuIdentityItem {}
    }
}
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `avatarUrl` | `String` | `""` | — |
| `name` | `String` | `""` | — |
| `subtitle` | `String` | `""` | — |
| `avatarAlt` | `String` | `""` | — |

### Rust

**Propriétés** — `MenuIdentityItem`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `avatar_url` | `String` | `""` | Avatar image URL; empty renders the letter fallback (Vue: `avatarUrl`). |
| `name` | `String` | `""` | Primary line (Vue: `name`, default `""`). |
| `subtitle` | `String` | `""` | Secondary line under the name — login email, department… (Vue: `subtitle`, default `""`). |
| `avatar_alt` | `String` | `""` | Accessible label for the avatar image; empty falls back to `name` (Vue: `avatarAlt`, default `""`). |
| `badges` | `Option<Element>` | `None` | The badges run (Vue: the `#badges` slot). |

<!-- api:end -->

## Accessibilité

- La ligne elle-même est `role="presentation"` et ne lie aucun gestionnaire, donc rien n'y est focalisable et aucun état n'est annoncé. Un menu qui a besoin d'« ouvrir les réglages du compte » place un vrai contrôle à côté plutôt que de rendre cette ligne cliquable.
- La cellule d'avatar est `aria-hidden="true"`, ce qui signifie que l'`alt` du `<img>` n'est jamais annoncé : c'est la ligne de nom que lit un lecteur d'écran. `avatarAlt` vaut encore la peine pour le cas où l'image est atteinte hors de cette cellule cachée (une URL copiée-collée, un « ouvrir l'image » du menu contextuel), et il retombe sur `name` quand il est vide.
- La puce à lettre est un `span` dans la cellule cachée, donc elle n'est pas annoncée non plus — un avatar de repli ne se lit jamais comme une lettre parasite après le nom.
- Le nom et le sous-titre sont de simples `span` dans une colonne, donc ils se lisent dans l'ordre (« Ada Lovelace, Owner ») sans autre séparateur que la mise en page ; gardez le sous-titre comme une phrase de clarification plutôt que comme un second nom.
- Les pastilles se rendent dans la colonne de texte et ne sont *pas* cachées, donc leur texte (les puces de l'exemple, ou une chaîne écrite à la main) est annoncé après le sous-titre. Deux puces courtes se lisent bien ; une longue chaîne non.

## Composants associés

- [MenuActionItem](./menu-action-item.md) — les lignes interactives sous ce bloc d'identité.
- [MenuSection](./menu-section.md) — la suite légendée qui regroupe ces lignes sous le bloc d'identité.
- [NavItem](./nav-item.md) — la ligne de navigation, quand la ligne en question est une destination plutôt qu'une identité.
- [NavSidebar](./nav-sidebar.md) — la bande de navigation prête à l'emploi dont les lignes partagent le bord de tête de cette ligne.
