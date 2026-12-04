---
title: Timeline Chronologie
icon: milestone
component:
  layer: layer2
  group: navigation
  order: 90
  vue: HkTimeline
  rust: Timeline
---

# Timeline Chronologie

`HkTimeline` est le pas-à-pas d'étapes du système de design : une rangée (ou une colonne) ordonnée d'étapes, chacune terminée, active ou en attente par rapport à une seule clé courante, reliées par des connecteurs, les étapes terminées étant facultativement sélectionnables. Son indicateur sert aussi de marqueur de position — une coche pour une étape déjà derrière vous, le numéro d'étape sinon.

- C'est un pas-à-pas **d'étapes**, pas un fil d'événements : il montre la progression dans une séquence fixe. Les notes de module du miroir Rust le disent en consignant que les coquilles de fil d'événements `TimelineItem` retirées ont été remplacées par cette surface de pas-à-pas, et l'ancienne page agrégée qui dessinait une liste d'événements datés est la forme que ce composant n'est *pas*.
- `HkTimeline` est aussi l'en-tête que `HkStepFlow` héberge, donc un pas-à-pas qui pilote un corps permuté appartient à [StepFlow](./step-flow.md) plutôt qu'à un assemblage à la main ici. Le `Stepper` séparé de la crate est une autre barre d'étapes — sa propre famille de classes `hk-step*`, un simple couple `current` / `total` et aucun nom par étape — et ce n'est pas un second nom pour celui-ci.
- L'en-tête est placé au-dessus du contenu de page ; pour du contenu qui reste visible pendant qu'une région défile, le contrat d'épinglage est [ScrollPin](./scroll-pin.md).

## Importation

```tsx
import { HkTimeline } from "@celestia-island/hikari";
import type { TimelineStep } from "@celestia-island/hikari/components/HkTimeline";
```

```rust
use hikari_components::*;          // Timeline, TimelineProps, TimelineStep, TimelineOrientation
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

La forme Rust est une fonction ordinaire, `Timeline(TimelineProps { … })`. Chaque prop peut être omise dans `rsx!` ; `current_key` retombe alors sur la chaîne vide, qui ne correspond à aucune étape et laisse toutes les étapes en attente — la même forme que Vue quand `currentKey` ne nomme rien.

Les deux lignes de l'importation TSX ci-dessus valent une note parce qu'elles ne sont pas symétriques. `HkTimeline` est réexporté par la racine du paquet, mais les types d'étape ne le sont pas : le barillet n'exporte que la liaison `default` du composant, donc `TimelineStep` (et `TimelineCollapse`) viennent du chemin de module propre au composant, `@celestia-island/hikari/components/HkTimeline`, que couvre l'export de sous-chemin `./components/*` du paquet. Un `import type { TimelineStep } from "@celestia-island/hikari"` au niveau racine échoue à `vue-tsc` avec `TS2305: Module '"@celestia-island/hikari"' has no exported member 'TimelineStep'.`

## Statut depuis la clé courante

Chaque statut se dérive de `current_key` seul : les étapes avant elle sont `completed` et dessinent une coche dans l'indicateur, celle à sa place est `active` et porte `aria-current="step"`, celles après sont `pending` et dessinent leur index à base 1. Seule la dernière étape est marquée `data-last`, et chaque autre étape porte un connecteur après elle.

`orientation` transforme le même pas-à-pas en colonne — `horizontal` (le défaut) ou `vertical` — avec les connecteurs suivant l'axe.

```hikari tsx
import { HkTimeline } from "@celestia-island/hikari";
import type { TimelineStep } from "@celestia-island/hikari/components/HkTimeline";
import type { CSSProperties } from "vue";

const steps: TimelineStep[] = [
  { key: "draft", label: "Draft" },
  { key: "review", label: "Review" },
  { key: "publish", label: "Publish" },
];

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "560px" };

export default () => (
  <div style={column}>
    <HkTimeline steps={steps} currentKey="review" />
    <HkTimeline steps={steps} currentKey="review" orientation="vertical" />
  </div>
);
```

```hikari rust
let steps = vec![
    TimelineStep { key: "draft".to_string(), label: "Draft".to_string(), ..Default::default() },
    TimelineStep { key: "review".to_string(), label: "Review".to_string(), ..Default::default() },
    TimelineStep { key: "publish".to_string(), label: "Publish".to_string(), ..Default::default() },
];
rsx! {
    div { style: "display:grid;gap:24px;max-width:560px",
        Timeline { steps: steps.clone(), current_key: "review".to_string() }
        Timeline {
            steps: steps,
            current_key: "review".to_string(),
            orientation: TimelineOrientation::Vertical
        }
    }
}
```

## Étapes cliquables

Avec `clickable`, une étape terminée qui n'est pas désactivée devient actionnable : elle prend `data-clickable`, `role="button"` et `tabindex="0"`, et rapporte sa propre clé au clic ou quand Entrée / Espace est pressé dessus. Rien d'autre n'écoute — l'étape active et les étapes en attente ne prennent aucun gestionnaire du tout, si bien que le pas-à-pas ne peut jamais faire que reculer vers du travail déjà fait. Dans un pas-à-pas non cliquable, aucune étape n'est actionnable, donc il n'ajoute aucune étape de tabulation du tout.

`disabled` est ce qui tient une étape hors de ce chemin sans la cacher : l'échantillon ci-dessous a une étape `Archive` qu'il ne faut pas encore visiter, si bien qu'elle se lit dans le flux et reste non cliquable. La moitié Rust est le même pas-à-pas avec les attributs tournés vers le clavier en place, puisqu'une capture ne déclenche jamais le gestionnaire.

```hikari tsx
import { HkTimeline } from "@celestia-island/hikari";
import type { TimelineStep } from "@celestia-island/hikari/components/HkTimeline";

const steps: TimelineStep[] = [
  { key: "draft", label: "Draft" },
  { key: "review", label: "Review" },
  { key: "publish", label: "Publish" },
  { key: "archive", label: "Archive", disabled: true },
];

export default () => <HkTimeline steps={steps} currentKey="publish" clickable />;
```

```hikari rust
let steps = vec![
    TimelineStep { key: "draft".to_string(), label: "Draft".to_string(), ..Default::default() },
    TimelineStep { key: "review".to_string(), label: "Review".to_string(), ..Default::default() },
    TimelineStep { key: "publish".to_string(), label: "Publish".to_string(), ..Default::default() },
    TimelineStep {
        key: "archive".to_string(),
        label: "Archive".to_string(),
        disabled: true,
        ..Default::default()
    },
];
rsx! {
    Timeline { steps: steps, current_key: "publish".to_string(), clickable: true }
}
```

## La fenêtre compacte, et où les deux formes diffèrent

`collapse` décide de ce que fait le pas-à-pas quand la rangée ne tient pas chez son hôte : `always` rend la forme de fenêtre compacte (les étapes précédente, courante et suivante comme trois cellules fixes, avec la surcouche de liaison qui s'estompe sur un côté qui cache encore des étapes), `never` rend toujours la rangée complète, et `auto` mesure d'abord. La fenêtre n'a de sens que pour plus d'étapes qu'elle n'en montre — une frise de trois étapes est sa propre fenêtre et reste en mode complet quoi que dise `collapse`.

**[D]** `auto` est la seule colonne que les deux formes ne peuvent pas partager. Vue mesure la largeur naturelle de la rangée avec un clone `max-content` hors écran sous un `ResizeObserver`, avec une hystérésis de 16 px avant qu'elle ne se re-déploie. Le miroir Rust ne mesure rien : `collapsed` est un **prop contrôlé** que l'hôte rapporte, donc `auto` n'engage la fenêtre qu'une fois que l'hôte le dit. **[D]** `nav_dir` (la direction depuis laquelle la fenêtre compacte balaie) est de même un prop au lieu d'un historique d'index ; `None` garde `data-dir` absent, pour que rien ne s'anime à la première peinture — exactement le contrat de Vue. **[D]** `TimelineStep::icon` existe sur les deux types mais n'est rendu par aucun des deux moteurs de rendu ; il n'est porté que pour la parité de type.

```hikari tsx
import { HkTimeline } from "@celestia-island/hikari";
import type { TimelineStep } from "@celestia-island/hikari/components/HkTimeline";
import type { CSSProperties } from "vue";

const steps: TimelineStep[] = [
  { key: "one", label: "Start" },
  { key: "two", label: "Build" },
  { key: "three", label: "Review" },
  { key: "four", label: "Ship" },
  { key: "five", label: "Done" },
];
const narrow: CSSProperties = { width: "260px" };

export default () => (
  <div style={narrow}>
    <HkTimeline steps={steps} currentKey="three" collapse="always" />
  </div>
);
```

```hikari rust
let steps = vec![
    TimelineStep { key: "one".to_string(), label: "Start".to_string(), ..Default::default() },
    TimelineStep { key: "two".to_string(), label: "Build".to_string(), ..Default::default() },
    TimelineStep { key: "three".to_string(), label: "Review".to_string(), ..Default::default() },
    TimelineStep { key: "four".to_string(), label: "Ship".to_string(), ..Default::default() },
    TimelineStep { key: "five".to_string(), label: "Done".to_string(), ..Default::default() },
];
rsx! {
    div { style: "width:260px",
        Timeline {
            steps: steps,
            current_key: "three".to_string(),
            collapse: TimelineCollapse::Always,
            nav_dir: Some(TimelineNavDir::Forward)
        }
    }
}
```

`collapse="always"` est la forme portable de la fenêtre : elle ne demande aucune mesure, donc les deux échantillons s'accordent sans que l'hôte rapporte `collapsed`.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `steps` | `Array as PropType<TimelineStep[]>` | — | ✓ |
| `currentKey` | `String` | — | ✓ |
| `orientation` | <code>String as PropType&lt;"horizontal" &#124; "vertical"&gt;</code> | `"horizontal"` | — |
| `clickable` | `Boolean` | `false` | — |
| `collapse` | `String as PropType<TimelineCollapse>` | `"auto"` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `select` | `string` |

### Rust

**Propriétés** — `Timeline`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `steps` | `Vec<TimelineStep>` | `[]` | The steps, in flow order (required upstream; empty renders no steps). |
| `current_key` | `String` | `""` | Key of the current step (required upstream; `""` matches nothing). |
| `orientation` | `TimelineOrientation` | `TimelineOrientation::Horizontal` | — |
| `clickable` | `bool` | `false` | Completed steps become selectable (`data-clickable`, `role="button"`). |
| `collapse` | `TimelineCollapse` | `TimelineCollapse::Auto` | — |
| `collapsed` | `bool` | `false` | Host-reported overflow: Vue computes this from a `ResizeObserver` + offscreen `max-content` probes; the mirror takes it as a controlled prop (see the file header's state contract). |
| `nav_dir` | `Option<TimelineNavDir>` | `None` | Direction of the last step change (Vue derives it from its own index history); `None` keeps `data-dir` absent, so nothing animates. |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`. |
| `on_select` | `Option<EventHandler<String>>` | `None` | Fired with the step key when a completed, enabled step is activated (Vue: `select`). |

<!-- api:end -->

## Accessibilité

- L'étape active porte `aria-current="step"`, ce qui permet à un utilisateur de lecteur d'écran de se situer dans le flux sans lire chaque libellé.
- L'indicateur est en `aria-hidden="true"` et le numéro ou la coche dedans est de la décoration ; le nom accessible de l'étape est son texte de libellé, donc nommez les étapes par ce qu'elles sont, pas par leur position.
- Dans un pas-à-pas cliquable, les étapes terminées prennent `role="button"`, un `tabindex="0"` et la gestion d'Entrée / Espace ; une étape qui ne peut pas être sélectionnée n'est pas dans l'ordre de tabulation, si bien qu'un pas-à-pas purement informatif n'ajoute aucune étape clavier du tout.
- Une étape `disabled` reste dans la liste et reste lisible : elle est inerte, pas cachée, pour que la forme du flux survive à une barrière.
- Dans la fenêtre compacte, la surcouche de liaison est en `aria-hidden="true"` ; les trois cellules portent encore les mêmes statuts et le même marqueur `aria-current`, pour que la vue réduite ne perde pas la sémantique — seules les étapes hors écran sont omises.

## Composants associés

- [HkStepFlow](./step-flow.md) — le pas-à-pas comme en-tête d'un corps qui s'échange entre les étapes.
- [Stepper](./stepper.md) — l'autre barre d'étapes de la crate : des boîtes numérotées sur un couple `current` / `total`, sans noms ni sélection par étape.
- `HkCrossfade` — la dissolution sur place pour échanger des vues qui n'ont pas de modèle d'étapes.
- [ScrollPin](./scroll-pin.md) — épingle un en-tête au-dessus d'une région de défilement.
- [SectionCard](./section-card.md) — le panneau titré au-dessus duquel un pas-à-pas repose habituellement sur une page de réglages.
