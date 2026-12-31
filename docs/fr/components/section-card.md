---
title: Carte de section
icon: square
component:
  layer: layer2
  group: scroll-layout
  order: 60
  vue: HkSectionCard
  rust: SectionCard
---

# SectionCard Carte de section

`HkSectionCard` est la section titrée standard : un titre avec une ligne d'indication facultative, au-dessus d'une carte qui porte le corps, plus une ligne de note de bas facultative sous la carte. Il existe pour qu'une page faite de plusieurs listes — catégories de réglages, panneaux d'onglets, tableaux de bord — tienne son rythme titre-corps et sa typographie d'indication d'une seule définition, au lieu que chaque appelant fabrique ses propres marges.

- Pour une surface nue sans titre, utilisez [HkCard](./card.md) ; si la carte est tout le panneau et que la légende est un simple `title`, la carte seule suffit.
- Pour une ligne entre deux blocs qui n'ont besoin d'aucun titre, utilisez [HkDivider](./divider.md).
- Là où l'échafaudage au niveau de la page garde des lignes remplies à l'écran pendant un rafraîchissement, cette section remplace son corps dès que `loading` est vrai — voir la note sur les états below.

## Importation

```tsx
import { HkSectionCard } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SectionCard, SectionCardProps, SectionHeadingLevel
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

La forme Rust est une fonction ordinaire, `SectionCard(SectionCardProps { … })`. Chaque prop peut être omise dans `rsx!` ; `title` est le seul champ sans `#[default]`, et sa valeur par défaut propre est la chaîne vide, si bien qu'un titre omis rend un élément de titre vide plutôt que rien.

## Titre, indication et compte

`title` est obligatoire. `hint` est la ligne explicative sous le titre — le texte « à quoi sert cette liste » que chaque section écrivait autrefois elle-même. `level` ne choisit que l'élément de titre (`h2`, `h3` par défaut, ou `div` quand la légende ne doit pas rejoindre le plan du document) ; la taille visuelle est fixée par les styles d'en-tête. `count` s'affiche en pastille de queue à côté du titre. `dense` resserre l'espacement de l'en-tête pour les panneaux denses.

La section ne possède que le rythme interne à la section (bloc de titre, puis carte). L'espace *entre* les sections appartient à la page : plusieurs sections sœurs ont besoin du `gap` propre au parent, parce que ce composant n'ajoute aucune marge extérieure par dessein — d'où la colonne flex des exemples.

```hikari tsx
import { HkSectionCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const page: CSSProperties = { display: "flex", flexDirection: "column", gap: "24px" };

export default () => (
  <div style={page}>
    <HkSectionCard title="Deployments" hint="One row per release, newest first." count="3">
      <p>The last release went out twelve minutes ago.</p>
    </HkSectionCard>
    <HkSectionCard title="Constraints" level="h2" dense>
      <p>Dense headers suit panels that already sit inside a card.</p>
    </HkSectionCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px",
        SectionCard {
            title: "Deployments".to_string(),
            hint: Some("One row per release, newest first.".to_string()),
            count: Some("3".to_string()),
            p { "The last release went out twelve minutes ago." }
        }
        SectionCard {
            title: "Constraints".to_string(),
            level: SectionHeadingLevel::H2,
            dense: true,
            p { "Dense headers suit panels that already sit inside a card." }
        }
    }
}
```

## Slots : icône, actions, description et pied

`icon` est un glyphe de tête et `actions` un groupe aligné à droite à côté du titre — en Vue, les deux passent par les slots de l'en-tête, si bien que `v-slots` est la forme qui se type. Le slot `description` est le repli de l'en-tête pour une indication non textuelle et ne se rend que quand le prop `hint` est absent, exactement comme la règle « le prop d'abord » à l'intérieur de l'en-tête. Le slot `footer` ajoute des notes de queue sous la carte avec le même rythme, pour que ces notes cessent d'être une marge propre à chaque consommateur.

Dans le miroir Rust, les mêmes quatre sont des slots `Element` ; la taille d'icône de l'en-tête est celle de l'hôte, donc construisez le glyphe à la taille qu'utilise l'en-tête (15 unités) au lieu de compter qu'il soit injecté.

```hikari tsx
import { HkSectionCard } from "@celestia-island/hikari";
import { HkButton } from "@celestia-island/hikari";
import { HkIcon } from "@celestia-island/hikari";
import type { Component, CSSProperties } from "vue";

const page: CSSProperties = { display: "flex", flexDirection: "column", gap: "24px" };
const exportIcon: Component = () => <HkIcon name="Layers" size={16} />;

export default () => (
  <div style={page}>
    <HkSectionCard
      title="Exports"
      hint="Runs nightly at 02:00 UTC."
      icon={exportIcon}
      v-slots={{
        actions: () => <HkButton size="sm" variant="secondary">Run now</HkButton>,
        footer: () => <p>Every file lands in the shared bucket under the tenant prefix.</p>,
      }}
    >
      <p>Two exports are queued.</p>
    </HkSectionCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px",
        SectionCard {
            title: "Exports".to_string(),
            hint: Some("Runs nightly at 02:00 UTC.".to_string()),
            icon: Some(rsx! { Icon { icon: MdiIcon::Layers, size: 16 } }),
            actions: Some(rsx! { button { "Run now" } }),
            footer: Some(rsx! { p { "Every file lands in the shared bucket under the tenant prefix." } }),
            p { "Two exports are queued." }
        }
    }
}
```

## États et marge intérieure du corps

Le corps a trois états : `error` le remplace par une alerte, `loading` le remplace par un indicateur centré, et sinon le slot par défaut se rend. `error` l'emporte quand les deux sont posés, et une chaîne vide compte comme absence d'erreur — l'état suit la véracité JavaScript. Les deux états permanents reposent sur une carte *avec marge intérieure* (un état est du contenu, pas un tableau), tandis que le corps normal respecte `padded`, qui vaut `false` par défaut parce que les tableaux portent leur propre marge de cellule et doivent affleurer la carte.

`loading` remplace le corps dès qu'il est vrai. C'est une différence délibérée avec l'échafaudage au niveau de la page, qui ne remplace qu'un corps vide et garde les lignes remplies à l'écran pendant un rafraîchissement : passez `loading` pour le premier chargement d'une section, pas pour chaque rechargement, sinon le rafraîchissement vide une liste que l'utilisateur est en train de lire.

```hikari tsx
import { HkSectionCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const page: CSSProperties = { display: "flex", flexDirection: "column", gap: "24px" };

export default () => (
  <div style={page}>
    <HkSectionCard title="Failed to load" error="The export service did not answer.">
      <p>This paragraph is replaced by the alert above.</p>
    </HkSectionCard>
    <HkSectionCard title="Loading" loading>
      <p>This paragraph is replaced while the section is in flight.</p>
    </HkSectionCard>
    <HkSectionCard title="Padded body" padded>
      <p>Prose needs its own inset; a table would sit flush instead.</p>
    </HkSectionCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px",
        SectionCard {
            title: "Failed to load".to_string(),
            error: Some("The export service did not answer.".to_string()),
            p { "This paragraph is replaced by the alert above." }
        }
        SectionCard {
            title: "Loading".to_string(),
            loading: true,
            p { "This paragraph is replaced while the section is in flight." }
        }
        SectionCard {
            title: "Padded body".to_string(),
            padded: true,
            p { "Prose needs its own inset; a table would sit flush instead." }
        }
    }
}
```

## Le verbe d'ajout

`add` relaie le verbe d'ajout local standard de l'en-tête : un bouton plus fantôme de 24 px en tête du groupe d'actions de l'en-tête. Son nom accessible vaut par défaut le `title` de la section, `addLabel` le remplace, `addDisabled` le désactive, et un clic émet `add` avec l'événement souris — une section ne reconstruit donc plus ce bouton dans son slot `actions`. Dans le miroir Rust le même verbe est `add`, `add_disabled`, `add_label` et `on_add`.

Les `actions` personnalisées se rendent après le bouton d'ajout, et sans `add` ni `actions` l'en-tête ne rend aucun groupe d'actions.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `title` | `String` | — | ✓ |
| `hint` | `String` | `undefined` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `level` | <code>String as PropType&lt;"h2" &#124; "h3" &#124; "div"&gt;</code> | `"h3"` | — |
| `count` | `String` | `undefined` | — |
| `dense` | `Boolean` | `false` | — |
| `error` | `String` | `undefined` | — |
| `loading` | `Boolean` | `false` | — |
| `padded` | `Boolean` | `false` | — |
| `add` | `Boolean` | `false` | — |
| `addDisabled` | `Boolean` | `false` | — |
| `addLabel` | `String` | `undefined` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `add` | `MouseEvent` |

### Rust

**Propriétés** — `SectionCard`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `title` | `String` | `""` | Section heading (Vue: required; the Rust default is the empty title, which still renders the heading element). |
| `hint` | `Option<String>` | `None` | Explanatory line under the heading — the standard place for the "what this list is for" copy. |
| `icon` | `Option<Element>` | `None` | Leading glyph slot (Vue: a component HkSectionHeader mounts at size 15; see the header delta). |
| `level` | `SectionHeadingLevel` | `SectionHeadingLevel::H3` | Heading element: h2 / h3 (default) / div. |
| `count` | `Option<String>` | `None` | Trailing count beside the title (e.g. "3"). |
| `dense` | `bool` | `false` | Tighter header spacing for dense panels. |
| `error` | `Option<String>` | `None` | Hard failure: replaces the body with an alert (empty string = no error, Vue truthiness). |
| `loading` | `bool` | `false` | In-flight: replaces the body with a centred spinner — pass it for the FIRST load, not every refetch, or it blanks a table the user is reading (the documented difference from the scaffold). |
| `padded` | `bool` | `false` | Body padding for non-table content (tables stay flush). |
| `add` | `bool` | `false` | Standard local-add verb (Vue: `add`): render the 24px ghost plus button in the header's action cluster. |
| `add_disabled` | `bool` | `false` | Disable the add verb's button (Vue: `addDisabled`). |
| `add_label` | `Option<String>` | `None` | Accessible name override for the add verb (Vue: `addLabel`); defaults to the section title. |
| `on_add` | `Option<EventHandler<MouseEvent>>` | `None` | Add-verb click handler (Vue: the `add` emit). |
| `actions` | `Option<Element>` | `None` | Right-aligned cluster beside the title (Vue: the header's `actions` slot). |
| `description` | `Option<Element>` | `None` | Description fallback when `hint` is unset (Vue: the header's `description` slot). |
| `footer` | `Option<Element>` | `None` | Trailing notes under the card (placeholder grammars, "what this list feeds" details) with the same rhythm. |
| `children` | `Element` | `(empty)` | The section body (Vue: the default slot). |

<!-- api:end -->

## Accessibilité

- Le titre est un vrai élément `h2` ou `h3` qui enveloppe le texte du titre, donc il rejoint le plan du document ; `level` est ce qui garde ce plan sensé quand des sections s'imbriquent dans une page qui a déjà ses propres titres. `level="div"` rend un titre visuel sans entrée dans le plan — à n'utiliser que quand la structure environnante nomme déjà le groupe.
- L'élément de section est un `<section>`, qui est une région générique sauf s'il a un nom accessible ; le nommer signifie donner au titre le bon niveau pour qu'il atterrisse dans le plan, pas compter sur l'enveloppe.
- La ligne de description est un `<p>` sous le titre, pas une partie de son nom : un utilisateur de lecteur d'écran entend le titre, puis l'indication, dans cet ordre.
- `count` est un simple span à côté du titre, si bien qu'il est lu comme partie du texte du titre (« Deployments 3 ») ; gardez-le court. `error` comme `loading` remplacent le corps au lieu de se poser dessus, donc rien d'obsolète ne reste dans l'arbre d'accessibilité pendant que l'état dure.

## Composants associés

- [HkCard](./card.md) — la surface bordée que cette section enveloppe, avec ses propres options de marge et de défilement.
- [HkDivider](./divider.md) — la règle nue, pour les séparations qui n'ont besoin d'aucun titre.
- `HkTable` — la liste qui remplit habituellement le corps affleurant, sans marge.
- [HkAlert](./alert.md) — l'alerte que rend un état `error`.
