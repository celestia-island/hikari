---
title: Card Carte
icon: rectangle-vertical
component:
  layer: layer1
  group: data-display
  order: 30
  vue: HkCard
  rust: Card
---

# Card Carte

`HkCard` est la surface canonique : un panneau bordé, adossé à un flou, qui regroupe du contenu apparenté sous un en-tête facultatif et un pied facultatif. Il possède le jeton de marge intérieure de conteneur de la bibliothèque, et avec `scrollable` son corps devient l'unique région de défilement de la carte, si bien qu'un hôte n'imbrique jamais sa propre couche de défilement.

- Une courte ligne d'état ou un compte qui libelle une ligne est une [Badge](./badge.md), pas une carte.
- Une surface vide qui invite le premier élément — un « en ajouter un » en pointillés — est une tuile plutôt qu'une carte.
- La carte n'est que présentation ; un gestionnaire de clic sur toute la surface revient à l'hôte, voir la note d'interaction sur cette page.

## Importation

```tsx
import { HkCard } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Card, HkPad
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, MouseEvent
```

La forme Rust est une fonction ordinaire, `Card(CardProps { … })`. Dans `rsx!`, chaque prop peut être omise, une prop omise prend sa valeur par défaut, et les enfants du composant remplissent le slot du corps.

## En-tête, corps et pied

`title` rend un `h3.hk-card-title` dans l'en-tête ; le slot `#header` remplace ce contenu d'en-tête en bloc et l'emporte sur `title`. Le slot par défaut est le corps. Le slot `#footer` ne se rend que s'il est fourni, et il est séparé par sa propre bordure haute.

```hikari tsx
import { HkCard } from "@celestia-island/hikari";
import { HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkCard
      title="Deployment"
      v-slots={{
        default: () => <p>The last release went out twelve minutes ago.</p>,
        footer: () => <HkButton size="sm" variant="secondary">View log</HkButton>,
      }}
    />
    <HkCard
      v-slots={{
        header: () => <strong>Custom header</strong>,
        default: () => <p>The header slot replaces the title entirely.</p>,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        Card {
            title: Some("Deployment".to_string()),
            footer: Some(rsx! { p { "View log" } }),
            p { "The last release went out twelve minutes ago." }
        }
        Card {
            header: Some(rsx! { strong { "Custom header" } }),
            p { "The header slot replaces the title entirely." }
        }
    }
}
```

## Marge intérieure

Le retrait du corps lit le jeton partagé `--hk-pad`, avec pour défaut les 16 px historiques de la carte. Le prop `padding` projette un palier nommé sur ce jeton — `none`, `xs`, `sm`, `md`, `lg` — et `padded={false}` supprime le retrait (la classe `hk-card-body-unpadded`). Un `padding` explicite s'applique quand même quand `padded` est faux, parce que la règle sans marge lit le même jeton avec `0` en repli.

Le miroir Rust prend la même échelle en `Option<HkPad>` ; `None` garde l'aspect historique, exactement comme le prop absent de Vue. `HkPad` vit dans le module `utils` de la crate plutôt que dans le prelude, donc l'exemple l'épelle en clair comme `hikari_components::utils::HkPad`.

```hikari tsx
import { HkCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkCard title="Default inset">
      <p>The body sits on its own padding.</p>
    </HkCard>
    <HkCard title="No inset" padded={false}>
      <p>Content runs edge to edge.</p>
    </HkCard>
    <HkCard title="Wide inset" padding="lg">
      <p>Roomy content.</p>
    </HkCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        Card { title: Some("Default inset".to_string()),
            p { "The body sits on its own padding." }
        }
        Card {
            title: Some("No inset".to_string()),
            padded: false,
            p { "Content runs edge to edge." }
        }
        Card {
            title: Some("Wide inset".to_string()),
            padding: Some(hikari_components::utils::HkPad::Lg),
            p { "Roomy content." }
        }
    }
}
```

## Corps défilant et survol

Avec `scrollable`, la carte devient une colonne : l'en-tête et le pied gardent leur hauteur naturelle, le corps remplit le reste et défile, et la marge de contenu passe à l'intérieur de la région de défilement pour que la barre de défilement colle au bord de la carte. La carte a besoin d'une hauteur venue de son contexte — un étirement de grille, une hauteur maximale ou un parent flex — sinon il n'y a rien à faire défiler. Dans le miroir Rust, cette boîte doit être l'enveloppe : `CardProps` ne déclare aucun champ `style`, donc la carte ne rend aucune hauteur propre et l'exemple donne la hauteur au `div` environnant.

`hoverable` ajoute le curseur pointeur et l'accentuation de bordure : la bordure s'éclaire, puis s'allège de nouveau pendant la pression, et la carte prend un anneau de focus visible quand elle est focalisable. Aucune transformation n'est en jeu, si bien qu'un survol ne déplace jamais ses voisins.

```hikari tsx
import { HkCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };
const body: CSSProperties = { maxHeight: "120px" };

export default () => (
  <div style={column}>
    <HkCard title="Scrollable" scrollable style={body}>
      <p>Line one.</p>
      <p>Line two.</p>
      <p>Line three.</p>
      <p>Line four.</p>
      <p>Line five.</p>
      <p>Line six.</p>
    </HkCard>
    <HkCard title="Hoverable" hoverable>
      <p>Hover or focus it to see the border emphasis.</p>
    </HkCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        div { style: "max-height:120px",
            Card { title: Some("Scrollable".to_string()), scrollable: true,
                p { "Line one." }
                p { "Line two." }
                p { "Line three." }
                p { "Line four." }
                p { "Line five." }
                p { "Line six." }
            }
        }
        Card { title: Some("Hoverable".to_string()), hoverable: true,
            p { "Hover or focus it to see the border emphasis." }
        }
    }
}
```

## Interaction

La carte émet `click` pour une pression n'importe où sur la surface, ce qui permet de faire se comporter une carte survolable comme une cible pleine surface. Le gestionnaire ne dit rien de la focalisabilité, et le composant ne prend aucun prop `tabindex` — les attributs passent au `<div>` racine, mais les typages JSX de Vue n'acceptent qu'un prop que le composant déclare, donc un élément d'enveloppe est le moyen portable de mettre la carte dans l'ordre de tabulation. Le style `hoverable` est la moitié visuelle de ce contrat.

Le miroir Rust rapporte la même pression par `onclick`. Les captures n'exécutent jamais de gestionnaire d'événement, donc seul l'exemple Vue ci-dessous est interactif.

```hikari tsx
import { ref } from "vue";
import { HkCard } from "@celestia-island/hikari";

export default () => {
  const opens = ref(0);
  return (
    <div
      role="button"
      tabindex="0"
      onKeydown={(event: KeyboardEvent) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          opens.value += 1;
        }
      }}
    >
      <HkCard
        title="Open me"
        hoverable
        onClick={() => {
          opens.value += 1;
        }}
      >
        <p>
          Opened {opens.value} {opens.value === 1 ? "time" : "times"}.
        </p>
      </HkCard>
    </div>
  );
};
```

```hikari rust
rsx! {
    Card {
        title: Some("Open me".to_string()),
        hoverable: true,
        onclick: Some(EventHandler::new(|_event: MouseEvent| {})),
        p { "A press on any part of the card reaches this handler." }
    }
}
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `title` | `String` | `undefined` | — |
| `hoverable` | `Boolean` | `false` | — |
| `padded` | `Boolean` | `true` | — |
| `padding` | `String as PropType<HkPad>` | `undefined` | — |
| `scrollable` | `Boolean` | `false` | — |
| `class` | `String` | `""` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `click` | `MouseEvent` |

### Rust

**Propriétés** — `Card`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `title` | `Option<String>` | `None` | Header title (`h3.hk-card-title`). |
| `hoverable` | `bool` | `false` | Hover lift (`hk-card-hoverable`). |
| `padded` | `bool` | `true` | Body padding (Vue default true; false emits `hk-card-body-unpadded`). |
| `padding` | `Option<HkPad>` | `None` | Shared container-padding override (`--hk-pad`; see `utils::pad`). |
| `scrollable` | `bool` | `false` | Turn the body into a scroll region (`hk-card-scrollable`). |
| `class` | `String` | `""` | — |
| `header` | `Option<Element>` | `None` | Header slot content (wins over `title`). |
| `footer` | `Option<Element>` | `None` | Footer slot content. |
| `children` | `Element` | `(empty)` | — |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | Fired on a click anywhere on the card. |

<!-- api:end -->

## Accessibilité

- La carte est un simple `<div>` : elle n'a ni rôle de repère ni nom accessible. `title` est un vrai `h3`, donc il rejoint bien le plan des titres — gardez les niveaux sensés par rapport aux titres de la page, et utilisez le slot `#header` quand la légende de la carte ne doit pas être un titre.
- Une carte `hoverable` a l'air cliquable, donc elle doit aussi être opérable au clavier. La carte ne déclare aucun prop `tabindex`, si bien que la forme portable est une enveloppe focalisable (`role="button"` et `tabindex="0"` avec gestion d'Entrée / Espace) autour de la carte, ou un bouton dans la carte pour l'action réelle. Le composant livre l'anneau de focus sur une carte qui est elle-même focalisable, mais aucune gestion de touches.
- Le corps défilant est le conteneur de défilement ; un utilisateur au clavier ne l'atteint que s'il est focalisable, donc donnez-lui `tabindex="0"` quand son contenu doit défiler sans pointeur.

## Composants associés

- [Badge](./badge.md) — le petit libellé codé par teinte qui se place habituellement dans un en-tête de carte.
- [Tag](./tag.md) — une puce retirable, pour les filtres et les sélections dans une carte.
- [HkAvatar](./avatar.md) — la puce d'identité pour la ligne de propriétaire d'une carte.
