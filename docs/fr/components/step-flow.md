---
title: StepFlow Flux par étapes
icon: flag
component:
  layer: layer2
  group: navigation
  order: 80
  vue: HkStepFlow
  rust: StepFlow
---

# StepFlow Flux par étapes

`HkStepFlow` est le conteneur d'un formulaire ou d'un assistant à plusieurs étapes : un en-tête d'étapes facultatif lié à l'étape courante, au-dessus d'une scène qui échange le contenu d'une étape contre le suivant par un glissement sensible à la direction. L'en-tête est le pas à pas `HkTimeline` lui-même, si bien que la ligne « où en suis-je » et l'affordance « revenir là » viennent du même composant qu'utilise le reste de l'application au lieu d'un second, légèrement différent.

- Pour l'en-tête seul — une rangée de progression en lecture seule ou un pas à pas sélectionnable sans corps attaché —, utilisez [HkTimeline](./timeline.md).
- Deux contenus qui s'échangent sans aucun modèle d'étapes sont `HkCrossfade` ; ce composant est celui qui dérive, met en scène et anime aussi l'en-tête en même temps que l'échange.
- Un dialogue de réglages qui se trouve avoir des étapes compose ce composant plutôt que de réimplémenter l'échange ; les surfaces de réglages sont l'endroit à regarder quand le flux vit dans une feuille.

## Importation

```tsx
import { HkStepFlow, type StepFlowSlotProps } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StepFlow, StepFlowProps, StepFlowSwap, TimelineStep, TimelineCollapse
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

La forme Rust est une fonction ordinaire, `StepFlow(StepFlowProps { … })`. Chaque prop a un défaut Rust, donc rien n'est obligatoire dans `rsx!` — `steps` et `current_key` ne sont obligatoires que côté Vue (`[]` et `""` ici) ; `collapse` vaut `auto` par défaut, et la chorégraphie des corps est pilotée par l'hôte (voir la dernière section).

## En-tête et scène

`steps` est le flux dans l'ordre (`key`, `label`, et facultativement `disabled`), et `current_key` nomme l'étape sur la scène. L'en-tête dérive le statut de chaque étape de ce couple exactement comme `HkTimeline` : les étapes avant la courante sont terminées, la courante est active et porte `aria-current="step"`, les autres sont en attente. `timeline_clickable` rend les étapes terminées sélectionnables et rapporte le choix par `update:modelValue` — c'est ainsi qu'un utilisateur revient à une étape antérieure.

`hide_timeline` abandonne l'en-tête et laisse la scène, pour un flux dont les étapes sont nommées ailleurs. `collapse` est transmis à l'en-tête tel quel ; notez que l'en-tête ne prend jamais sa forme compacte à trois cellules que quand `collapse` vaut `always`, parce que `auto` demande une mesure que le flux ne fait pas.

`direction` pilote le glissement : un déplacement en avant fait entrer le nouveau corps par le côté de tête, un déplacement en arrière par le côté de queue. En TSX, le composant le dérive de son propre historique d'index ; dans le miroir Rust, c'est un prop que vous remettez — `step_flow_direction_from_keys` est la dérivation à appeler.

```hikari tsx
import { HkStepFlow } from "@celestia-island/hikari";
import { HkTimeline } from "@celestia-island/hikari";
import type { TimelineStep } from "@celestia-island/hikari/components/HkTimeline";
import type { CSSProperties } from "vue";

const steps: TimelineStep[] = [
  { key: "account", label: "Account" },
  { key: "profile", label: "Profile" },
  { key: "review", label: "Review" },
];

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "520px" };

export default () => (
  <div style={column}>
    <HkTimeline steps={steps} currentKey="profile" clickable />
    <HkStepFlow steps={steps} modelValue="profile" />
  </div>
);
```

```hikari rust
let steps = vec![
    TimelineStep { key: "account".to_string(), label: "Account".to_string(), ..Default::default() },
    TimelineStep { key: "profile".to_string(), label: "Profile".to_string(), ..Default::default() },
    TimelineStep { key: "review".to_string(), label: "Review".to_string(), ..Default::default() },
];
rsx! {
    StepFlow {
        steps: steps,
        current_key: "profile".to_string(),
        timeline_clickable: true,
        div { style: "display:grid;gap:8px;max-width:320px",
            span { "Name the workspace and pick its region." }
        }
    }
}
```

La moitié TSX montre le flux à côté du [HkTimeline](./timeline.md) nu qu'il héberge — mêmes trois étapes, même clé courante, si bien que l'en-tête que rend le flux est visiblement le pas à pas qu'utilise le reste de l'application. La moitié Rust est le flux sur sa seconde étape, avec `timeline_clickable` posé pour que l'étape d'en-tête terminée prenne son contrat de bouton ; le `HkTimeline` nu à côté en TSX est le même en-tête que dessine le flux.

## L'échange : glisser, puis morpher

Un changement d'étape se joue en deux fenêtres séquentielles. Dans la fenêtre de **glissement**, l'ancien corps glisse dehors tandis que le nouveau glisse dedans, les deux dessinant l'en-tête avec eux, et la hauteur de la feuille hôtière est priée de rester figée ; dans la fenêtre de **morphose**, l'ancien nœud est recyclé et la feuille reçoit sa nouvelle hauteur pour que le repli, s'il y en a un, balaie seul. Les deux fenêtres sont séparées à dessein : une seule animation concurrente laissait les GPU de téléphone en retard et se voyait comme des flashs sur toute la région.

Le `data-direction` de la scène vaut `forward` ou `back` et les classes du corps mettent en scène la transition (`hk-stepflow-enter-from` sur le corps entrant pendant le glissement, `hk-stepflow-leave-to` sur le sortant). Le mouvement réduit et un hôte sans feuille de style s'installent tous deux instantanément, sans glissement et sans minuteurs à survivre.

**[D]** Le miroir Rust est la machine à états pure de cette chorégraphie et ne garde rien des minuteurs, mesures ou refs de Vue. Il prend tout l'échange comme une seule valeur : `swap` (`Some(StepFlowSwap::slide(leaving_key))` ouvre la fenêtre de glissement, `settle()` passe à la fenêtre de morphose, `None` est l'inactivité) et il rend le corps sortant depuis `leaving_children`. Les aides qui décident sont exportées — `step_flow_begin_swap`, `step_flow_direction_from_keys`, `step_flow_bodies`, `step_flow_body_classes` — et `step_flow_is_complete` / `step_flow_completed_count` répondent à la question « le flux est-il fini » pour l'affordance de fin que l'hôte dessine. **[D]** `data-body-id` est le compteur de montage monotone de Vue, mais le miroir n'a pas d'identités de montage, donc il porte l'ordinal de scène du corps à la place (`0` pour le corps sortant, `1` pour le courant). **[D]** L'événement personnalisé `hk-stepflow-swap` avec le delta de hauteur mesuré n'a pas de pendant Rust : c'est l'hôte qui possède la mesure et la feuille.

```hikari tsx
import { HkStepFlow } from "@celestia-island/hikari";
import type { TimelineStep } from "@celestia-island/hikari/components/HkTimeline";
import type { CSSProperties } from "vue";

const steps: TimelineStep[] = [
  { key: "account", label: "Account" },
  { key: "profile", label: "Profile" },
  { key: "review", label: "Review" },
];

const rule: CSSProperties = { maxWidth: "520px" };

export default () => (
  <div style={rule}>
    <HkStepFlow steps={steps} modelValue="review" />
  </div>
);
```

```hikari rust
let steps = vec![
    TimelineStep { key: "account".to_string(), label: "Account".to_string(), ..Default::default() },
    TimelineStep { key: "profile".to_string(), label: "Profile".to_string(), ..Default::default() },
    TimelineStep { key: "review".to_string(), label: "Review".to_string(), ..Default::default() },
];
rsx! {
    StepFlow {
        steps: steps,
        current_key: "review".to_string(),
        direction: StepFlowDirection::Back,
        swap: Some(StepFlowSwap::slide("profile")),
        leaving_children: Some(rsx! {
            div { style: "padding:12px;background:#eef2f7;border-radius:8px", "Profile" }
        }),
        div { style: "padding:12px;background:#eef2f7;border-radius:8px", "Review" }
    }
}
```

La moitié Rust est en plein glissement et montre donc les deux corps sur la scène — le sortant d'abord, mis en scène avec `hk-stepflow-leave-to`. La moitié TSX n'a pas de prop équivalent : Vue monte et retire elle-même ses deux corps, avec les mesures et les minuteurs qui ferment les fenêtres, donc sa scène n'est jamais observée qu'au repos. C'est aussi pourquoi l'échange n'a pas de démonstration d'interaction sur cette page : chaque état qui vaut la peine d'être montré est une image au milieu d'une transition, et ce sont exactement ce que contrôlent les props Rust.

## En-tête collant et la part de l'hôte

`sticky_header` épingle l'en-tête en haut de l'hôte de défilement, en suivant le contrat de l'ancre de défilement : l'en-tête prend `hk-scroll-pin`, `data-side="top"` et un `data-strategy` de `bleed` (par défaut) ou `offset`. Vue choisit `offset` seul quand l'hôte de défilement le plus proche déclare `data-pad-cover` ; **[D]** le miroir Rust prend ce choix comme prop contrôlé `sticky_strategy`.

**[D]** La feuille de style de l'ancre de défilement n'est pas mirée dans cette vague, donc l'en-tête Rust émet les marqueurs mais l'épingle affleure sauf si l'hôte livre cette couche. **[D]** La gestion du focus reste aussi à l'hôte : Vue retire le focus du champ focalisé du corps sortant avant la première image animée (un input focalisé faisait clignoter le panneau de remplissage automatique d'Android sur tout le glissement) tout en gardant délibérément le focus sur une étape de chronologie qui a entraîné le changement, et cela demande `document.activeElement` plus une marche du DOM vivant que le miroir n'atteint pas.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `steps` | `Array as PropType<TimelineStep[]>` | — | ✓ |
| `modelValue` | `String` | — | ✓ |
| `hideTimeline` | `Boolean` | `false` | — |
| `timelineClickable` | `Boolean` | `false` | — |
| `stickyHeader` | `Boolean` | `false` | — |
| `collapse` | `String as PropType<TimelineCollapse>` | `"auto"` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:modelValue` | `string` |

### Rust

**Propriétés** — `StepFlow`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `steps` | `Vec<TimelineStep>` | `[]` | The flow's steps, in order (Vue: required `steps`). |
| `current_key` | `String` | `""` | The step currently on stage (Vue: required `modelValue`). |
| `hide_timeline` | `bool` | `false` | Vue: `hideTimeline` — render the bodies without the header. |
| `timeline_clickable` | `bool` | `false` | Vue: `timelineClickable` — completed header steps become selectable. |
| `sticky_header` | `bool` | `false` | Vue: `stickyHeader` — pin the header to the scroll host's top. |
| `collapse` | `TimelineCollapse` | `TimelineCollapse::Auto` | Vue: `collapse`, forwarded to the header timeline (default `auto`). |
| `sticky_strategy` | `StepFlowPinStrategy` | `StepFlowPinStrategy::Bleed` | Vue's `pinStrategy` ref, as a controlled prop (see the file header). |
| `direction` | `StepFlowDirection` | `StepFlowDirection::Forward` | Direction of the last navigation (Vue: its own `direction` ref; derive it with `step_flow_direction_from_keys`). |
| `swap` | `Option<StepFlowSwap>` | `None` | The swap in flight (Vue: `swap` + `swapPhase`); `None` is `idle`. |
| `leaving_children` | `Option<Element>` | `None` | Body content for the step sliding out — Vue's keyed slot of the leaving step. |
| `children` | `Element` | `(empty)` | Body content for the current step — Vue's keyed slot of `modelValue`. |
| `on_change` | `Option<EventHandler<String>>` | `None` | Fired when the header timeline selects a completed step (Vue: `emit ("update:modelValue", key)`). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`. |

<!-- api:end -->

## Accessibilité

- L'en-tête est un vrai `HkTimeline` : l'étape active porte `aria-current="step"`, et quand `timeline_clickable` est posé chaque étape active est un `role="button"` avec `tabindex="0"` qui répond à Entrée et Espace autant qu'au clic. Une étape pas encore terminée reste hors de l'ordre de tabulation, si bien que le chemin clavier ne parcourt que les étapes où l'utilisateur peut revenir.
- Les corps d'étapes sont de simples `<div>` sans repère propre. Parce que le corps est remonté à chaque changement, annoncez le changement vous-même si le flux compte pour les technologies d'assistance — l'`aria-current` de l'en-tête bouge, mais rien n'annonce automatiquement « étape deux sur quatre ».
- Ne faites pas du flux un formulaire qui se soumet sur Entrée sauf si l'Entrée est limitée au corps : une étape de chronologie est un bouton, et une Entrée égarée dessus naviguerait plutôt que de soumettre.
- Un échange retire le focus du corps : Vue retire le focus du champ focalisé du corps sortant avant la première image animée, si bien qu'un utilisateur au clavier qui tapait dans une étape perd ce champ à la navigation. Gardez la confirmation dans le bouton propre au corps plutôt que de vous fier à Entrée dans un champ, et déplacez délibérément le focus (vers le premier champ de la nouvelle étape) quand le flux continue. Sous mouvement réduit, le glissement est retiré et l'échange s'installe instantanément, donc ce retrait de focus est tout ce qui reste de la transition.
- Une étape dont le corps est remonté est un sous-arbre frais ; si vous y replacez le focus par programme, faites-le après que l'échange s'est installé plutôt que pendant le glissement.

## Composants associés

- [HkTimeline](./timeline.md) — l'en-tête que ce composant héberge, et le bon choix quand il n'y a aucun corps à échanger.
- `HkCrossfade` — la dissolution sur place utilisée quand deux vues s'échangent sans modèle d'étapes.
- [ScrollPin](./scroll-pin.md) — le contrat d'espace `` dont se sert `sticky_header`.
- [SectionCard](./section-card.md) — le panneau titré au-dessus duquel un flux par étapes se place habituellement.
