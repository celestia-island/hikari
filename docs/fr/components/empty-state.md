---
title: État vide
icon: inbox
component:
  layer: layer1
  group: feedback
  order: 80
  vue: HkEmptyState
  rust: EmptyState
---

# EmptyState État vide

`HkEmptyState` est le panneau « rien ici pour l'instant » : un glyphe, un titre facultatif, une ligne de texte d'appui et un slot d'action, disposés soit en carte de page bornée, soit en région qui s'étire pour remplir son hôte. Le même composant rend aussi la variante de chargement de ce panneau.

- Une liste qui ajoute son élément suivant depuis l'intérieur du contenu veut un [HkAddTile](./add-tile.md) : une tuile en pointillés qui montre où va la nouvelle chose, plutôt qu'un panneau entier expliquant l'absence.
- Une région dont la forme est déjà connue se remplit mieux par un [HkSkeleton](./skeleton.md) pendant le chargement ; l'état vide est pour le cas où le chargement revient sans rien.
- Une attente qui occupe toute la surface est un [HkLoadingVeil](./loading-veil.md), pas un état vide réglé sur `loading`.

## Importation

```tsx
import { HkEmptyState } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // EmptyState, EmptyStateFit
use hikari_components::prelude::*; // rsx!, VNode
```

## Titre, description et action

`title` et `description` sont les deux lignes de texte ; toutes deux sont facultatives et une chaîne vide n'affiche rien, si bien qu'un hôte peut transmettre une valeur qu'il n'a pas calculée. Le slot d'action se place toujours sous elles dans sa propre boîte — un [Button](./button.md), un lien, une paire de boutons. Dans le miroir Rust, le slot est le prop d'élément `action`, et la boîte est rendue même quand le slot est vide, exactement comme dans Vue. Un saut de ligne écrit dans `description` est conservé tel quel (la norme de rédaction des panneaux écrit les jonctions en tiret comme des sauts de ligne) : un hôte peut donc transmettre un texte d'appoint sur plusieurs lignes sans qu'il soit replié en une seule.

```hikari tsx
import { HkEmptyState, HkButton } from "@celestia-island/hikari";

export default () => (
  <HkEmptyState
    title="No invoices yet"
    description="Invoices you issue will be listed here."
    v-slots={{ action: () => <HkButton variant="primary">Create the first invoice</HkButton> }}
  />
);
```

```hikari rust
rsx! {
    EmptyState {
        title: Some("No invoices yet".to_string()),
        description: Some("Invoices you issue will be listed here.".to_string()),
        action: Some(rsx! {
            Button { variant: ButtonVariant::Primary, "Create the first invoice" }
        }),
    }
}
```

## Ajustement et surface

`fit` choisit le cadre : `page` (par défaut) est une carte centrée et bornée pour la surface de lecture d'un écran large, tandis que `fill` s'étire au conteneur hôte, ce que veulent le corps d'un tableau ou un volet d'onglet. `overlay` est le troisième cadre : absolument positionné avec `inset: 0` par-dessus l'ancêtre positionné le plus proche, il centre l'état contre une racine de page sans que la page prépare son propre wrapper — le shell garantit que l'état vide de chaque sous-page atterrit centré ainsi. La couche est transparente au pointeur — le contenu situé dessous conserve le hit-testing — tandis que le sous-arbre de la carte est remonté à `pointer-events: auto` pour qu'un bouton du slot d'action reçoive toujours les clics ; la gouttière en ligne suit la métrique de la famille (plancher 24 px, plafond de colonne 56 rem, 12 px sur téléphone). `boxed` dessine la surface du composant lui-même — arrière-plan, bordure, flou — et est désactivé par défaut parce que la plupart des hôtes en apportent déjà une ; un état vide encadré dans une carte se lit comme une seconde couche de substitut imbriquée. L'overlay se centre sur l'ancêtre positionné le plus proche (une racine de page en `position: absolute; inset: 0`, ou `relative` avec une boîte définie) et suit la règle de largeur de la variante page (toute la largeur moins la gouttière de 12px sur téléphone, le même plafond sur bureau), donc `boxed` + `overlay` dessine une carte centrée ; sans ancêtre positionné, elle couvre le viewport — un hôte qui oublie de positionner sa racine centre l'état par-dessus son chrome.

```hikari tsx
import { HkEmptyState } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const region: CSSProperties = {
  height: "220px",
  border: "1px dashed #a1a1aa",
  borderRadius: "8px",
};
const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkEmptyState fit="fill" title="Nothing selected" description="Pick a row to see its details." />
    <div style={region}>
      <HkEmptyState fit="fill" title="No results" />
    </div>
    <HkEmptyState boxed title="No projects" description="Projects you create appear on this page." />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        EmptyState {
            fit: EmptyStateFit::Fill,
            title: Some("Nothing selected".to_string()),
            description: Some("Pick a row to see its details.".to_string()),
        }
        div { style: "height:220px;border:1px dashed #a1a1aa;border-radius:8px",
            EmptyState { fit: EmptyStateFit::Fill, title: Some("No results".to_string()) }
        }
        EmptyState {
            boxed: true,
            title: Some("No projects".to_string()),
            description: Some("Projects you create appear on this page.".to_string()),
        }
    }
}
```

## Icône et variante de chargement

Le slot d'icône remplace le glyphe de paquet de 48 px par défaut ; en Vue, c'est un composant d'icône ou n'importe quel nœud affichable passé par le slot, en Rust c'est le prop d'élément `icon`. Avec `loading`, le panneau abandonne entièrement le glyphe, le texte et l'action et n'affiche qu'un indicateur centré, devenant une région `status` occupée — la forme qu'un hôte utilise pendant qu'il recharge la même liste.

```hikari tsx
import { HkEmptyState, HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkEmptyState
      title="No connections"
      description="Connect a workspace to start syncing."
      v-slots={{ icon: () => <HkIcon name="Upload" size={48} /> }}
    />
    <HkEmptyState loading />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        EmptyState {
            title: Some("No connections".to_string()),
            description: Some("Connect a workspace to start syncing.".to_string()),
            icon: Some(rsx! { Icon { icon: MdiIcon::Upload, size: 48 } }),
        }
        EmptyState { loading: true }
    }
}
```

## Accessibilité

- La variante de chargement est une région `status` avec `aria-busy="true"` et une ligne de texte réservée aux lecteurs d'écran (« Chargement »), parce qu'une région live sans texte n'annonce rien quand l'indicateur apparaît.
- Toutes les autres variantes sont du contenu ordinaire : le titre est un paragraphe, pas un titre de section, donc donnez au panneau son propre titre dans la page environnante s'il doit figurer dans le plan de cette page.
- Le slot d'action est du contenu focalisable ordinaire ; gardez-y exactement une action principale pour que le panneau se lise comme une seule étape suivante.
- Le glyphe par défaut est décoratif et ne porte aucun libellé — quand l'absence demande une explication, dites-la dans `title` / `description` plutôt que dans l'icône.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `title` | `String` | `undefined` | — |
| `description` | `String` | `undefined` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `loading` | `Boolean` | `false` | — |
| `fit` | `String as PropType<HkEmptyStateFit>` | `"page"` | — |
| `boxed` | `Boolean` | `false` | — |

### Rust

**Propriétés** — `EmptyState`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `title` | `Option<String>` | `None` | Heading text; absent (or empty) omits `p.hk-empty-title` — Vue's default is `undefined` and its template tests truthiness. |
| `description` | `Option<String>` | `None` | Supporting copy; same truthiness rule as `title`. |
| `icon` | `Option<Element>` | `None` | Icon slot content (wins over nothing else — see the header delta: Vue's `props.icon` component and its `icon` slot collapse into this one field). |
| `loading` | `bool` | `false` | Loading variant: only the centered spinner plus the screen-reader text. |
| `fit` | `EmptyStateFit` | `EmptyStateFit::Page` | `page` (default) or `fill`. |
| `boxed` | `bool` | `false` | Draw the component's own surface (Vue default false — most hosts bring their own surface). |
| `action` | `Option<Element>` | `None` | Action slot content, rendered inside `div.hk-empty-action` (non-loading only, even when empty). |

<!-- api:end -->

## Composants associés

- [HkSkeleton](./skeleton.md) — des formes substituts pour une région encore en chargement.
- [HkSpinner](./spinner.md) — l'indicateur d'occupation sur lequel repose la variante de chargement.
- [HkAddTile](./add-tile.md) — un appel à ajouter, à l'intérieur du contenu, pour les listes.
- [HkLoadingVeil](./loading-veil.md) — la surcouche bloquante pour une attente à l'échelle de la surface.
- [Button](./button.md) — l'occupant habituel du slot d'action.
- [HkAlert](./alert.md) — la bande de message pour une condition plutôt qu'une absence.
