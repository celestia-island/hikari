---
title: PaneHolder Support de volets
icon: square-stack
component:
  layer: layer2
  group: motion
  order: 190
  vue: HkPaneHolder
  rust: PaneHolder
---

# PaneHolder Support de volets

`HkPaneHolder` est le slot de volet **gardant le montage** : chaque volet reste dans l'arbre, et le conteneur bascule l'accessibilité au lieu d'échanger le contenu. Le volet inactif est en `display: none` — hors de la mise en page, inerte, illisible pour les technologies d'assistance — mais ses instances de composants, son état et ses observateurs restent tous vivants ; l'actif est de nouveau dans le flux avec une révélation d'opacité à usage unique.

- Recourez-y pour du contenu que les primitives de dissolution indexées ne peuvent pas servir : un **magasin de brouillon** dont l'état d'éditeur non enregistré vit dans le composant, un canevas ou une scène WebGL trop coûteuse à rebâtir, une socket qui ne doit pas se débrancher. [Crossfade](./crossfade.md) et [TransitionContainer](./transition-container.md) échangent par indexation, si bien que la génération sortante **se démonte** quand l'échange se termine — exactement ce qu'il ne faut pas dans tous ces cas.
- `active` est un **booléen, pas une clé** : un conteneur, un volet. Une surface d'onglets rend un conteneur par volet persistant, à côté des slots de panneau ordinaires qu'elle a déjà.
- La révélation est de la pure opacité à `--duration-normal`, dans la langue de la dissolution — aucun mouvement, jamais — et il n'y a **aucune animation de sortie** : le volet sortant se cache simplement, parce qu'il est en général recouvert par un panneau ordinaire entrant dont la propre dissolution est l'échange visible.

## Importation

```tsx
import { HkPaneHolder } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PaneHolder, PaneHolderTag
use hikari_components::prelude::*; // PaneHolderProps, rsx!, VNode
```

`PaneHolder` est une fonction ordinaire, `PaneHolder(PaneHolderProps { … })` ; dans `rsx!`, chaque prop peut être omise — `active` vaut `false` par défaut, donc un conteneur sans props rend un volet caché, ce qu'un conteneur pour un volet inactif doit être. L'`active` de Vue n'a pas de défaut : c'est un booléen obligatoire, donc `<HkPaneHolder>` sans lui est une erreur de type plutôt qu'un volet caché. `PaneHolderTag` est dans `hikari_components`, pas dans le prelude.

## Actif, inactif, et ce qui reste vivant

Le composant rend `<Tag class="hk-pane-holder" data-active={active || undefined}>` autour du slot. L'attribut est un marqueur de **présence**, pas un drapeau booléen : quand le volet est actif il est écrit (`data-active` — `"true"` dans le miroir, un attribut nu en Vue), et quand il est inactif il n'est pas écrit du tout, parce que les règles de la feuille sont indexées sur `[data-active]` et qu'un `data-active="false"` les ferait correspondre et afficherait le volet.

La feuille fait le reste : `.hk-pane-holder` est en `display: none`, et `[data-active]` le bascule en `display: block` et ajoute l'animation d'opacité `hk-pane-holder-in` à usage unique. Rien n'est démonté sur aucune des deux branches — le miroir est explicite sur le fait qu'il ne possède **aucun** état (aucun signal local, aucun registre, aucune écriture DOM), parce que l'invariant de maintien est entièrement l'arbre de l'hôte plus les deux règles de la feuille.

`tag` choisit l'élément d'accueil. Le type propre à Vue admet `"div"` et `"section"` (défaut `div`) ; le miroir en fait une énumération close, `PaneHolderTag::Div` / `::Section`, pour qu'un nom d'élément arbitraire ne puisse jamais être rendu par accident.

```hikari tsx
import { HkPaneHolder } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "380px" };
const buttons: CSSProperties = { display: "flex", gap: "8px" };
const active = ref("draft");
const panes = ["draft", "preview"];

export default () => (
  <div style={frame}>
    <div style={buttons}>
      {panes.map((pane) => (
        <button type="button" key={pane} onClick={() => { active.value = pane; }}>{pane}</button>
      ))}
    </div>
    <HkPaneHolder active={active.value === "draft"}>
      <p>Draft editor — stays mounted, keeps its unsaved text.</p>
    </HkPaneHolder>
    <HkPaneHolder tag="section" active={active.value === "preview"}>
      <p>Preview — the same draft, rendered.</p>
    </HkPaneHolder>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:380px",
        div { style: "display:flex;gap:8px",
            button { "draft" }
            button { "preview" }
        }
        PaneHolder {
            active: true,
            children: rsx! { p { "Draft editor — stays mounted, keeps its unsaved text." } },
        }
        PaneHolder {
            tag: PaneHolderTag::Section,
            children: rsx! { p { "Preview — the same draft, rendered." } },
        }
    }
}
```

**La capture montre les deux branches, et c'est tout le contrat.** Le premier conteneur porte `data-active` et se lit comme visible ; le second n'a pas de `data-active` et est en `display: none` — mais son balisage, son contenu et donc son instance montée sont tous encore là. La révélation d'opacité est la seule partie qu'une capture ne peut pas porter : c'est l'animation de la feuille sur le conteneur actif, déclenchée par un moteur d'exécution quand l'attribut tombe, et une image fixe n'en est que l'état réglé.

## Bascule, et les deux abstentions de la feuille

La révélation est une **animation déclarée dans la feuille**, pas une durée en ligne — donc, contrairement à la morphose de [TransitionContainer](./transition-container.md), une requête média et le commutateur global peuvent toutes deux l'atteindre, et aucune n'a besoin de code dans le composant :

- `html[data-css-animations="0"] .hk-pane-holder[data-active]` retire entièrement l'animation ;
- `prefers-reduced-motion: reduce` la raccourcit à `--duration-fast` (0,15 s).

Le miroir ne porte donc aucun prop de mouvement réduit du tout : la feuille est le même fichier dans les deux formes et le comportement est identique, étant donné les deux mêmes faits sur le document hôte.

Deux asymétries plus petites, toutes deux additives en Rust : `class` est un prop explicite ajouté après `.hk-pane-holder` (Vue la fusionne par le passthrough d'attributs, ce qui donne le même ordre), et il n'y a pas de prop `style` dans l'une ou l'autre forme. L'énumération de balise remplace la conversion de chaîne de Vue, donc `PaneHolderTag::from_name` renvoie un `Option` et un hôte qui lit une balise depuis la configuration doit gérer `None` au lieu de faire confiance à la chaîne.

```hikari tsx
import { HkPaneHolder } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "380px" };

export default () => (
  <div style={frame}>
    <HkPaneHolder active class="draft-pane">
      <p>A single active pane with a host class — the reveal runs once on becoming active.</p>
    </HkPaneHolder>
    <HkPaneHolder active={false} aria-label="Hidden but mounted">
      <p>The inactive branch: no data-active at all, still in the tree.</p>
    </HkPaneHolder>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:380px",
        PaneHolder {
            active: true,
            class: "draft-pane".to_string(),
            children: rsx! { p { "A single active pane with a host class — the reveal runs once on becoming active." } },
        }
        PaneHolder {
            children: rsx! { p { "The inactive branch: no data-active at all, still in the tree." } },
        }
    }
}
```

La `class` atterrit **après** la classe propre au composant (`hk-pane-holder draft-pane`), pour qu'une règle d'hôte puisse recibler une instance sans forker la feuille ; en Rust c'est le prop `class` explicite, en Vue c'est l'attribut ordinaire qui passe à travers jusqu'à la racine.

## Ce que ce n'est pas

- **Pas un montage paresseux.** Les deux branches sont rendues dans les deux langages : un conteneur inactif bâtit encore l'arbre d'éléments de son slot. Un volet coûteux à *construire* (pas seulement à disposer) devrait être monté paresseusement par l'hôte et remis au conteneur une fois prêt.
- **Pas un conteneur de défilement.** Le conteneur ne fait ni défiler ni préserver de position de défilement de lui-même ; `display: none` perd le décalage de défilement de tout ce qu'il contient, donc un volet qui doit se souvenir où en était le lecteur doit le stocker et le restaurer.
- **Pas un révélateur.** Il n'y a aucun déclencheur, aucun état déplié et aucune association à un contrôle — c'est la bande d'onglets de l'hôte (par exemple [Tabs](./tabs.md) avec `renderPanels` coupé, ou ses propres boutons) qui possède le choix et pose `active`.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `active` | `Boolean` | — | ✓ |
| `tag` | `String` | `"div"` | — |

### Rust

**Propriétés** — `PaneHolder`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `active` | `bool` | `false` | Whether THIS pane is the active one (Vue: required `active`). |
| `tag` | `PaneHolderTag` | `PaneHolderTag::Div` | The host element (Vue default `div`). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root element. |
| `children` | `Element` | `(empty)` | The pane's content (Vue: the default slot). |

<!-- api:end -->

## Accessibilité

- Un volet inactif est **hors de l'arbre d'accessibilité** — `display: none` le retire de l'arbre de boîtes et donc de l'arbre a11y — pendant que son état survit. C'est exactement la combinaison que les primitives de dissolution ne peuvent pas donner : caché au lecteur, vivant pour l'application.
- Rien n'est annoncé quand un volet devient actif : ni région live, ni `aria-selected`, ni attribut d'état qu'un lecteur d'écran prononcerait. C'est la bande d'onglets ou le bouton qui a basculé qui possède ce travail, et le titre propre au volet devrait dire ce que le lecteur regarde maintenant.
- Le focus n'est **pas** déplacé et n'est **pas** piégé : un focus dans un volet qui devient inactif est perdu avec le sous-arbre caché, donc un hôte qui bascule depuis l'intérieur d'un volet devrait d'abord sortir le focus — le même soin que demande la famille de dissolution, pour la même raison.
- Une `class` ou un autre attribut passé sur l'hôte atterrit sur le conteneur visible ; l'hôte ne devrait pas poser `aria-hidden` sur un conteneur qu'il compte activer plus tard, puisque le `display: none` de la feuille l'a déjà retiré et qu'un `aria-hidden="false"` explicite ne le déferait pas.
- Le mouvement réduit et le commutateur global d'animation sont entièrement gérés dans la feuille (la révélation est une animation `@keyframes`, pas une durée en ligne), donc le conteneur ne s'anime jamais pour un lecteur qui s'y est soustrait, dans l'un ou l'autre langage.

## Composants associés

- [Crossfade](./crossfade.md) — la dissolution indexée, pour les volets qui *doivent* se démonter quand ils quittent la scène.
- [TransitionContainer](./transition-container.md) — la morphose mesurée, quand l'échange change la boîte du conteneur.
- [DirectionalSwap](./directional-swap.md) — le déplacement directionnel de volets, également indexé et donc également démontant.
- [Tabs](./tabs.md) — la bande qui choisit en général quel conteneur est actif.
- [ListTransition](./list-transition.md) — beaucoup de lignes indexées plutôt que quelques volets persistants.
