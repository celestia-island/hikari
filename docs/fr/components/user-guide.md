---
title: Guide utilisateur
icon: graduation-cap
component:
  layer: layer3
  group: onboarding-system
  order: 350
  vue: HkUserGuide
  rust: UserGuide
---

# UserGuide Guide utilisateur

`HkUserGuide` côté Vue et `UserGuide` côté Rust sont le même composant de part et d'autre de la frontière du crate : la couche de visite guidée — une couche assombrie sur tout l'écran plus une carte d'infobule montrant l'étape courante d'une intégration scénarisée, avec le titre, le compteur, la description, un bouton Passer, la navigation Retour / Suivant et une rangée de points de progression. La surface de props est la même, les neuf champs des deux côtés (`steps`, `current`, `visible`, `showProgress` / `show_progress`, `skippable`, `class`, `onStepChange` / `on_step_change`, `onFinish` / `on_finish`, `onSkip` / `on_skip`), et la carte est entièrement contrôlée des deux côtés : elle n'avance jamais d'elle-même, les boutons ne font qu'appeler.

- Rien là-dedans n'est ancré : `GuideStep.target` est porté par la structure et **jamais lu** par le rendu, si bien que la carte est en `position: fixed` dans un coin et que `placement` ne fait que basculer le côté où repose la décoration de flèche. Une visite qui doit pointer un élément est le popover propre à l'hôte plus une liste d'étapes.
- Une séquence d'étapes illustrées appartient à [StepGuide](./step-guide.md) : une vraie sémantique `<ol>`, une mise en page par requête de conteneur et une liste des tâches faites, et il se rend des deux côtés.

## Importation

```tsx
import { HkUserGuide } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // UserGuide, GuideStep, GuidePlacement
use hikari_components::prelude::*; // UserGuideProps, EventHandler, rsx!, VNode
```

`UserGuide` est une fonction ordinaire, `UserGuide(UserGuideProps { … })`. `GuideStep` et `GuidePlacement` viennent de la racine de la crate (`display::user_guide` réexporte les deux, et `pub use display::*` les remonte) ; `UserGuideProps` est dans le prelude. Dans `rsx!`, chaque prop peut être omise, et le rendu par défaut est **rien du tout** — `visible` vaut `true` par défaut mais `steps` vaut vide par défaut, et une liste vide renvoie un vnode vide.

La forme Rust est une fonction simple, `UserGuide(UserGuideProps { … })` ; `GuideStep` et `GuidePlacement` viennent de la racine du crate. Dans `rsx!` toute prop peut être omise, et le rendu par défaut est **rien du tout** — `visible` vaut `true` par défaut mais `steps` est vide, et une liste vide renvoie un vnode vide. La forme Vue prend les mêmes champs avec l'orthographe de Vue : `steps` est un tableau d'objets `{ target, title, description, placement }` aux noms de placement en minuscules (`"top"` / `"bottom"` / `"left"` / `"right"`), les trois rapports sont des props de fonction (`onStepChange`, `onFinish`, `onSkip`) là où Rust lit `Option<EventHandler<_>>`, et `showProgress` est la forme camel de `show_progress`.

## Étapes, l'index courant et le bornage

Une étape est `{ target, title, description, placement }`. Seuls `title` et `description` sont peints ; `target` est inerte et `placement` (`top` / `bottom` / `left` / `right`) choisit la classe de placement.

`current` est un `usize` ordinaire, et il est **borné** à la dernière étape avant usage : passez `99` avec trois étapes et vous obtenez la troisième. Ce bornage est la seule protection — il n'y a ni erreur ni avertissement — donc un hôte qui possède l'index doit le borner lui-même s'il veut connaître la différence entre « dernière étape » et « hors limites ».

```hikari tsx
import { HkUserGuide } from "@celestia-island/hikari";
import type { HkUserGuideStep } from "@celestia-island/hikari";

const steps: HkUserGuideStep[] = [
  { target: "sidebar", title: "Your sidebar", description: "Every project lives here.", placement: "right" },
  { target: "toolbar", title: "The toolbar", description: "Create, filter and search.", placement: "bottom" },
  { target: "footer", title: "The footer", description: "Instance status and the build number.", placement: "top" },
];

export default () => <HkUserGuide steps={steps} current={1} />;
```

```hikari rust
let steps = vec![
    GuideStep {
        target: "sidebar".to_string(),
        title: "Your sidebar".to_string(),
        description: "Every project lives here.".to_string(),
        placement: GuidePlacement::Right,
    },
    GuideStep {
        target: "toolbar".to_string(),
        title: "The toolbar".to_string(),
        description: "Create, filter and search.".to_string(),
        placement: GuidePlacement::Bottom,
    },
    GuideStep {
        target: "footer".to_string(),
        title: "The footer".to_string(),
        description: "Instance status and the build number.".to_string(),
        placement: GuidePlacement::Top,
    },
];
rsx! {
    UserGuide { steps, current: 1 }
}
```

## Passer, suivre, terminer et l'index contrôlé

La carte est entièrement contrôlée : elle n'avance jamais d'elle-même. Les deux boutons rappellent, et c'est tout.

- **Suivant / Terminer** appelle `on_step_change(current + 1)` à chaque étape sauf la dernière, et `on_finish(())` à la dernière — le libellé passe à « Finish » et le chevron de queue disparaît à cette étape finale.
- **Retour** appelle `on_step_change(current - 1)` et n'est simplement pas rendu à la première étape.
- **Passer** est rendu quand `skippable` (par défaut `true`) et appelle `on_skip(())` sans condition ; il ne cache pas le guide — l'hôte réagit en basculant `visible` ou en démontant.

### Ce que basculent les deux drapeaux

`show_progress` (par défaut `true`) fait deux choses : il ajoute le compteur (`1 / 3`) à côté du titre et rend la rangée de points — les points n'apparaissent que s'il y a plus d'une étape. `visible: false` ou un `steps` vide renvoie un vnode vide, si bien que « caché » et « pas encore bâti » sont le même DOM.

Les trois libellés de boutons sont le seul texte qui n'est pas une prop, et les deux moitiés les remplissent différemment : Vue lit les clés de catalogue `hikari::userGuide.skip` / `next` / `finish`, donc les libellés suivent la locale de la page ; Rust écrit les littéraux anglais `"Skip"` / `"Next"` / `"Finish"`. Passez votre propre pied par une carte construite par l'hôte si le côté Rust doit s'aligner.

```hikari tsx
import { ref } from "vue";
import { HkUserGuide } from "@celestia-island/hikari";
import type { HkUserGuideStep } from "@celestia-island/hikari";

const steps: HkUserGuideStep[] = [
  { target: "sidebar", title: "Your sidebar", description: "Every project lives here.", placement: "right" },
  { target: "toolbar", title: "The toolbar", description: "Create, filter and search.", placement: "bottom" },
];

export default () => {
  const index = ref(0);
  const visible = ref(true);
  return (
    <HkUserGuide
      steps={steps}
      current={index.value}
      visible={visible.value}
      showProgress
      skippable
      onStepChange={(next: number) => {
        index.value = next;
      }}
      onFinish={() => {
        index.value = 0;
      }}
      onSkip={() => {
        visible.value = false;
      }}
    />
  );
};
```

```hikari rust
let steps = vec![
    GuideStep {
        target: "sidebar".to_string(),
        title: "Your sidebar".to_string(),
        description: "Every project lives here.".to_string(),
        placement: GuidePlacement::Right,
    },
    GuideStep {
        target: "toolbar".to_string(),
        title: "The toolbar".to_string(),
        description: "Create, filter and search.".to_string(),
        placement: GuidePlacement::Bottom,
    },
];
// A controlled tour: the host owns the index and the visibility, and the
// component only reports what the reader pressed. Both closures get their
// own clone of the signal — one per `on_*` prop.
let step_index = use_signal(|| 0_usize);
let visible = use_signal(|| true);
let step_sink = step_index.clone();
let finish_sink = step_index.clone();
let skip_sink = visible.clone();
rsx! {
    UserGuide {
        steps,
        current: step_index.read(),
        visible: visible.read(),
        show_progress: true,
        skippable: true,
        on_step_change: Some(event_handler(move |next: usize| step_sink.set(next))),
        on_finish: Some(event_handler(move |_unit: ()| finish_sink.set(0))),
        on_skip: Some(event_handler(move |_unit: ()| skip_sink.set(false))),
    }
}
```

## Ce que le miroir rend réellement — et ses défauts connus

Le balisage imprimé est un seul fragment à deux enfants : un `div.hk-user-guide-overlay` vide et la carte `div.hk-user-guide-container` portant la classe de placement. La surcouche est en `pointer-events: none` et ne porte aucun gestionnaire, si bien qu'elle n'assombrit rien au-dessus de la page et n'avale aucun clic — c'est de la décoration. Les deux moitiés compilent désormais la même feuille miroir vendue (`HkUserGuide.scss`), donc la peinture a une seule source ; le fondu d'entrée de la carte (`hi-user-guide-fade-in`, 300 ms) voyage dans cette feuille des deux côtés.

Quatre choses de ce composant sont consignées ici comme défauts plutôt que comme fonctionnalités, parce qu'une page en migration ne devrait pas s'appuyer dessus :

- **La liste de classes de placement se termine par une espace parasite côté Rust.** `ClassesBuilder` pousse `class` même quand elle est `""`, donc la carte Rust se rend avec `class="hk-user-guide-container hk-user-guide-placement-right "` et une espace finale. Inoffensif dans le DOM, mais un hôte ne peut pas faire correspondre l'attribut class exactement ; la moitié Vue abandonne une `class` vide au lieu de l'ajouter.
- **`GuidePlacement` se contredit côté Rust.** Le `Default` écrit à la main sur `GuideStep` dit `Bottom` ; le dérivé sur l'enum dit `Top`. `#[define_props]` reste en dehors de la contradiction : sa valeur par défaut pour `steps` est un `Vec` vide et ne construit jamais d'étape, donc celle qui s'applique ne dépend que de la façon dont l'hôte construit la valeur — `GuideStep::default()` pointe vers le bas, un `GuidePlacement::default()` direct vers le haut. Le type d'étape de Vue n'a aucune valeur par défaut de placement ; `placement` est requis à chaque étape.
- **`target` est du poids mort.** Il est dans le struct public et documenté comme l'ancre, et aucun chemin de code des deux côtés ne le lit. L'ancrage est le travail de l'hôte.
- **Les libellés Rust sont de l'anglais codé en dur.** `"Skip"` / `"Next"` / `"Finish"` n'ont aucune clé i18n dans le composant Rust ; la moitié Vue lit `hikari::userGuide.skip` / `next` / `finish`, donc les libellés se localisent là mais pas dans le crate.

Posez `show_progress` à `false` et le compteur « 1 / 3 » disparaît avec les points — les deux sont un seul commutateur, pas deux.

```hikari tsx
import { HkUserGuide } from "@celestia-island/hikari";
import type { HkUserGuideStep } from "@celestia-island/hikari";

const steps: HkUserGuideStep[] = [
  { target: "canvas", title: "Start here", description: "Draw your first region.", placement: "top" },
  { target: "canvas", title: "Then refine", description: "Drag any edge to reshape it.", placement: "top" },
];

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <HkUserGuide steps={steps} current={0} showProgress={false} />
    <HkUserGuide steps={steps} current={5} skippable={false} class="host-guide" />
  </div>
);
```

```hikari rust
let steps = vec![
    GuideStep {
        target: "canvas".to_string(),
        title: "Start here".to_string(),
        description: "Draw your first region.".to_string(),
        placement: GuidePlacement::Top,
    },
    GuideStep {
        target: "canvas".to_string(),
        title: "Then refine".to_string(),
        description: "Drag any edge to reshape it.".to_string(),
        placement: GuidePlacement::Top,
    },
];
rsx! {
    div { style: "display:grid;gap:12px",
        UserGuide { steps: steps.clone(), current: 0, show_progress: false }
        UserGuide { steps, current: 5, skippable: false, class: "host-guide".to_string() }
    }
}
```

La seconde carte est le bornage et la classe de site d'appel en une seule prise : `current: 5` rend la dernière étape (« Then refine », « Finish », pas de chevron), `skippable: false` retire le bouton Passer, et la classe de l'hôte est ajoutée après la classe de placement — espace de queue comprise. Cette espace finale est le fait de la moitié Rust ; la moitié Vue abandonne la classe vide.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `steps` | `Array as PropType<HkUserGuideStep[]>` | — | ✓ |
| `current` | `Number` | `0` | — |
| `visible` | `Boolean` | `true` | — |
| `showProgress` | `Boolean` | `true` | — |
| `skippable` | `Boolean` | `true` | — |
| `class` | `String` | `""` | — |
| `onStepChange` | `Function as PropType<(step: number) => void>` | `undefined` | — |
| `onFinish` | `Function as PropType<() => void>` | `undefined` | — |
| `onSkip` | `Function as PropType<() => void>` | `undefined` | — |

### Rust

**Propriétés** — `UserGuide`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `steps` | `Vec<GuideStep>` | `[]` | — |
| `current` | `usize` | `0` | — |
| `visible` | `bool` | `true` | — |
| `show_progress` | `bool` | `true` | — |
| `skippable` | `bool` | `true` | — |
| `class` | `String` | `""` | — |
| `on_step_change` | `Option<EventHandler<usize>>` | `None` | — |
| `on_finish` | `Option<EventHandler<()>>` | `None` | — |
| `on_skip` | `Option<EventHandler<()>>` | `None` | — |

<!-- api:end -->

## Accessibilité

- La carte n'a **ni rôle ni nom accessible**, et rien dedans n'est annoncé ensemble : la surcouche est un `div` nu, le titre un `span`, la description un `div`. Un lecteur d'écran qui atteint la carte lit trois suites de texte sans rapport.
- Rien ne piège le focus et rien ne déplace le focus dans la carte quand elle apparaît, si bien qu'un utilisateur au clavier peut ne jamais l'atteindre ; et parce que la surcouche est en `pointer-events: none`, la page dessous reste entièrement opérable — l'inverse de ce que veut une visite.
- Passer / Suivant / Terminer sont de vrais éléments `<button>` avec du texte visible, si bien qu'ils sont la seule partie opérable ; à la première étape les seuls boutons sont Passer et Suivant, à la dernière Passer et Terminer. Les libellés se localisent côté Vue via les clés `hikari::userGuide` et restent en anglais côté Rust.
- Les points de progression sont des `div` décoratifs sans libellé ni `aria-current`, si bien que le lecteur n'en tire aucun « étape 2 sur 3 » ; le compteur textuel (`show_progress`) est le seul signal de progression qu'un lecteur d'écran peut entendre.

## Composants associés

- [StepGuide](./step-guide.md) — le remplacement : des cartes d'étapes illustrées avec une vraie sémantique de liste et une liste des tâches faites facultative, des deux côtés.
