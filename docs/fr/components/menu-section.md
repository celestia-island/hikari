---
title: MenuSection Section de menu
icon: list-collapse
component:
  layer: layer2
  group: menus-tabs
  order: 80
  vue: HkMenuSection
  rust: MenuSection
---

# MenuSection Section de menu

`HkMenuSection` est une suite légendée de lignes de menu : une petite légende au-dessus de ses lignes, enveloppée dans une boîte `role="group"` nommée par `label`. La légende est une bande de la grammaire unifiée d'élément de menu de la bibliothèque (rythme chargé vers le bas, pour que la légende se lise comme la tête des lignes en dessous plutôt que comme l'une d'elles), et ce composant est son unique balisage — la même légende était autrefois improvisée à chaque site d'appel avec ses propres retraits.

- Les lignes à l'intérieur sont ce que l'hôte écrit : des lignes [MenuActionItem](./menu-action-item.md), des lignes de navigation, des boutons bâtis à la main. La section ne fait que les grouper et les légender.
- La légende est le nom accessible du groupe, donc elle suit les règles standard de groupement : le groupe annonce le nom et la bande visible est cachée aux technologies d'assistance, ce qui laisse une annonce par groupe au lieu de deux.
- La ligne d'identité au-dessus d'un menu d'utilisateur est un [MenuIdentityItem](./menu-identity-item.md) ; une ligne de navigation interactive est un [NavItem](./nav-item.md).

## Importation

```tsx
import { HkMenuSection } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MenuSection, menu_section_caption_visible
use hikari_components::prelude::*; // MenuSectionProps, rsx!, VNode
```

La forme Rust est une fonction ordinaire, `MenuSection(MenuSectionProps { … })`, et `MenuSectionProps` est dans le prelude. Le `label` de Vue y est aussi `label`, le slot `#label` est `caption: Option<Element>` (`Some(rsx! { … })`), et le slot par défaut est `children`.

`label` est obligatoire en Vue ; la structure Rust est constructible par `Default`, donc l'exigence est documentée sur le champ plutôt qu'imposée — un `label` omis rend une légende vide et un `aria-label` vide, ce qui est exactement le groupe sans nom que le composant existe pour empêcher.

L'enveloppe ne porte aucun habillage propre — c'est la légende qui possède la bande. Ce composant ne livre pas non plus de feuille de style propre : `HkMenuSection.tsx` n'importe aucun scss, et les deux noms de classes (`.hk-menu-section`, `.hk-menu-section-label`) sont liés à la grammaire d'élément de menu par les règles globales de jetons d'administration de la bibliothèque, si bien qu'un hôte qui rend ces classes à la main et ce composant partagent une seule déclaration. Le miroir Rust suit la même règle et n'enregistre aucune feuille propre (une seconde copie émettrait les règles deux fois).

## La légende, et le slot qui la remplace

`label` fait deux choses à la fois : c'est le nom accessible du groupe (`aria-label` sur l'enveloppe `role="group"`) et le texte visible de légende par défaut. Le slot `#label` (`caption` en Rust) ne remplace que le texte *visible* — un compte, une pastille, du balisage plus riche — tandis que l'`aria-label` garde la chaîne simple du prop.

Le slot n'est honoré que lorsqu'il porte quelque chose de visible. Un texte blanc, des chaînes d'espaces seulement, un fragment vide ou un fragment fait uniquement de commentaires retombent tous sur le texte du prop, pour qu'une légende conditionnelle ne laisse jamais une bande `aria-hidden` vide et avec marge. Vue prend cette décision avec `hasVisibleContent` dans la fonction de rendu (pas dans un computed mis en cache, dont les vnodes deviendraient périmés au re-rendu parent) ; Rust porte la même marche sous le nom `menu_section_caption_visible`, moins le cas des nœuds de commentaire — le vdom Rust n'a pas de nœuds de commentaire, donc cette branche ne peut pas s'y produire.

```hikari tsx
import { HkMenuActionItem, HkMenuSection, iconByName } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", width: "240px" };

export default {
  setup() {
    return () => (
      <div style={list}>
        <HkMenuSection label="Temp spaces">
          <HkMenuActionItem label="Scratch" icon={iconByName("FolderOpen")} />
          <HkMenuActionItem label="Sandbox" icon={iconByName("Box")} />
        </HkMenuSection>
        <HkMenuSection label="Long-term">
          <HkMenuActionItem label="Production" icon={iconByName("Layers")} />
        </HkMenuSection>
      </div>
    );
  },
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:4px;width:240px",
        MenuSection {
            label: "Temp spaces".to_string(),
            div { class: "hk-menu-action-item", "Scratch" }
            div { class: "hk-menu-action-item", "Sandbox" }
        }
        MenuSection {
            label: "Long-term".to_string(),
            div { class: "hk-menu-action-item", "Production" }
        }
    }
}
```

La crate Rust n'a pas de miroir de [MenuActionItem](./menu-action-item.md), donc l'exemple Rust écrit des lignes portant la classe de la grammaire à la main — ce qui est exactement le cas pour lequel la grammaire est conçue : un hôte qui rend lui-même ces classes et le composant partagent alors une seule déclaration. La feuille propre au composant est délibérément vide pour la même raison ; une seconde copie des mêmes règles les doublerait.

## Une légende avec plus que du texte

Tout l'intérêt du slot est une légende que le prop ne peut pas exprimer — « Spaces » plus un compte, ou un nom plus une pastille. Deux règles l'accompagnent : le contenu doit être non interactif (il se rend dans la bande `aria-hidden`, donc un nœud focalisable y est une violation de focus `aria-hidden`), et son texte visible ne doit pas contredire le prop, qui est encore ce qu'annoncent les technologies d'assistance.

```hikari tsx
import { HkMenuActionItem, HkMenuSection } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", width: "240px" };
const count: CSSProperties = { marginLeft: "6px", color: "#8a929e" };

export default {
  setup() {
    return () => (
      <div style={list}>
        <HkMenuSection
          label="Spaces"
          v-slots={{ label: () => <span>Spaces<span style={count}>3</span></span> }}
        >
          <HkMenuActionItem label="Personal" active />
          <HkMenuActionItem label="Team" />
          <HkMenuActionItem label="Archive" />
        </HkMenuSection>
      </div>
    );
  },
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:4px;width:240px",
        MenuSection {
            label: "Spaces".to_string(),
            caption: Some(rsx! {
                span {
                    "Spaces"
                    span { style: "margin-left:6px;color:#8a929e", "3" }
                }
            }),
            div { class: "hk-menu-action-item", "Personal" }
            div { class: "hk-menu-action-item", "Team" }
            div { class: "hk-menu-action-item", "Archive" }
        }
    }
}
```

## D'où vient le rythme

L'enveloppe est une colonne flex dont l'écart reflète le rythme de ligne du menu parent — 2 px par défaut, et la classe de panneau qu'utilise le menu lui-même publie 4 px. Deux sections empilées prennent une marge d'empilement de 6 px pour que deux suites légendées se lisent comme deux groupes plutôt que comme une longue liste. Rien ici n'a de marge horizontale : le retrait propre à la surface est le seul retrait que reçoivent les lignes, et le retrait en ligne de la légende est délibérément un point plus petit que celui de la ligne, pour qu'elle pende juste à gauche de la colonne d'icônes des lignes.

Si votre liste sépare les lignes par des marges plutôt que par un écart, réglez le jeton d'écart de la section à `0` et gardez vos marges ; elles s'appliquent encore dans l'enveloppe.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `label` | `String` | — | ✓ |

### Rust

**Propriétés** — `MenuSection`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `label` | `String` | `""` | Accessible group name AND the default visible caption text (Vue: `label`, REQUIRED — a Rust props struct is `Default`-constructible, so the required-ness is documented rather than enforced). |
| `caption` | `Option<Element>` | `None` | Richer visible caption content — a badge, a count (Vue: the `#label` slot). |
| `children` | `Element` | `(empty)` | The captioned rows (Vue: the default slot). |

<!-- api:end -->

## Accessibilité

- L'enveloppe est un `div` avec `role="group"` et un `aria-label` égal à `label`, si bien que les technologies d'assistance annoncent le nom du groupe avant ses lignes et que le groupement survit même si la boîte ne dessine qu'une légende.
- La bande de légende visible est `aria-hidden="true"`. C'est délibéré — le groupe annonce déjà le nom, donc laisser la bande dans l'arbre d'accessibilité lirait la légende deux fois — et c'est pourquoi le slot `#label` ne doit rien contenir de focalisable : un nœud focalisable dans un sous-arbre `aria-hidden` est une violation de focus `aria-hidden`.
- La légende ne porte pas de `text-transform`. La casse appartient aux traducteurs, et un slot qui rend « spaces » là où le prop dit « Spaces » est une divergence entre ce qui est vu et ce qui est annoncé.
- La section n'est pas une liste : ses lignes ne sont pas `role="option"` ni `role="menuitem"` du seul fait d'être dedans, et aucun `aria-activedescendant` n'est écrit. La sémantique de ligne vient des lignes elles-mêmes, et la gestion clavier de menu vient du conteneur de menu.
- En Rust, la même structure est émise, mais avec un cas de moins : le vdom n'a pas de nœuds de commentaire, donc une légende qui compile en Vue vers un nœud de commentaire (une racine `v-if` vide) ne peut pas être produite — les règles de visibilité restantes (texte blanc, fragments vides ou imbriqués, tout élément) sont portées mot pour mot.

## Composants associés

- [MenuActionItem](./menu-action-item.md) — les lignes que cette section légende.
- [MenuIdentityItem](./menu-identity-item.md) — le bloc d'identité qui se place habituellement au-dessus de la première section.
- [NavItem](./nav-item.md) — la ligne de navigation, quand la suite de lignes appartient à une barre latérale plutôt qu'à un menu en popup.
- [NavSidebar](./nav-sidebar.md) — une bande de navigation entière, quand le groupement est la navigation propre à l'application plutôt que des sections de menu.
