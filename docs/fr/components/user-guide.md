---
title: Guide utilisateur (ancien)
icon: graduation-cap
component:
  layer: layer3
  group: onboarding-system
  order: 350
  rust: UserGuide
---

# UserGuide (legacy) Guide utilisateur

`UserGuide` est la surcouche de visite guidée de la crate Rust : une couche plein écran assombrie plus une carte d'infobulle montrant l'étape courante d'un onboarding scénarisé — titre, compteur, description, un bouton Passer, une navigation Retour / Suivant et une rangée de points de progression. Il garde les pages Rust existantes compilables ; les nouvelles surfaces devraient utiliser [StepGuide](./step-guide.md) à la place.

- Cette page documente une **surface de migration héritée**. Elle est réservée à Rust, n'a ni jumeau Vue, ni feuille de style mirée, ni feuille Hikari propre — son CSS est une chaîne littérale dans `display::user_guide`, et ses noms de classes viennent du `UserGuideClass` de `hikari_palette`, pas d'une feuille de composant.
- Rien là-dedans n'est ancré : `GuideStep.target` est porté par la structure et **jamais lu** par le rendu, si bien que la carte est en `position: fixed` dans un coin et que `placement` ne fait que basculer le côté où repose la décoration de flèche. Une visite qui doit pointer un élément est le popover propre à l'hôte plus une liste d'étapes.
- Une séquence d'étapes illustrées appartient à [StepGuide](./step-guide.md) : une vraie sémantique `<ol>`, une mise en page par requête de conteneur et une liste des tâches faites, et il se rend des deux côtés.

## Importation

```rust
use hikari_components::*;          // UserGuide, GuideStep, GuidePlacement
use hikari_components::prelude::*; // UserGuideProps, EventHandler, rsx!, VNode
```

`UserGuide` est une fonction ordinaire, `UserGuide(UserGuideProps { … })`. `GuideStep` et `GuidePlacement` viennent de la racine de la crate (`display::user_guide` réexporte les deux, et `pub use display::*` les remonte) ; `UserGuideProps` est dans le prelude. Dans `rsx!`, chaque prop peut être omise, et le rendu par défaut est **rien du tout** — `visible` vaut `true` par défaut mais `steps` vaut vide par défaut, et une liste vide renvoie un vnode vide.

## Étapes, l'index courant et le bornage

Une étape est `{ target, title, description, placement }`. Seuls `title` et `description` sont peints ; `target` est inerte et `placement` (`top` / `bottom` / `left` / `right`) choisit la classe de placement.

`current` est un `usize` ordinaire, et il est **borné** à la dernière étape avant usage : passez `99` avec trois étapes et vous obtenez la troisième. Ce bornage est la seule protection — il n'y a ni erreur ni avertissement — donc un hôte qui possède l'index doit le borner lui-même s'il veut connaître la différence entre « dernière étape » et « hors limites ».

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

Le balisage imprimé est un seul fragment à deux enfants : un `div.hk-user-guide-overlay` vide et la carte `div.hk-user-guide-container` portant la classe de placement. La surcouche est en `pointer-events: none` et ne porte aucun gestionnaire, si bien qu'elle n'assombrit rien au-dessus de la page et n'avale aucun clic — c'est de la décoration.

Quatre choses de ce composant sont consignées ici comme défauts plutôt que comme fonctionnalités, parce qu'une page en migration ne devrait pas s'appuyer dessus :

- **La liste de classes de placement se termine par une espace parasite.** `ClassesBuilder` pousse `class` même quand elle vaut `""`, si bien que le conteneur rend `class="hk-user-guide-container hk-user-guide-placement-right "` avec une espace de queue. Inoffensif dans le DOM, mais cela signifie qu'un hôte ne peut pas faire correspondre exactement l'attribut class.
- **Les points de progression ne sortent jamais ronds.** `.hk-user-guide-progress-dot` est écrit avec `border-radius: 50%`, mais la feuille est une chaîne CSS brute plutôt qu'une feuille compilée, si bien que le style imprimé perd le pourcentage — les points sont peints comme des cales rognées, pas des cercles.
- **`GuidePlacement` se contredit.** L'implémentation manuscrite de `Default` dit `Bottom` ; le défaut dérivé dit `Top`. Comme `#[define_props]` utilise le dérivé pour le défaut littéral de la structure de props tandis qu'un `GuideStep { ..Default::default() }` bâti à la main utilise le manuscrit, la même étape peut pointer vers le haut ou vers le bas selon la façon dont elle a été bâtie.
- **`target` est un poids mort.** Il est dans la structure publique et documenté comme l'ancre, et aucun chemin de code ne le lit. L'ancrage est le travail de l'hôte.

Posez `show_progress` à `false` et le compteur « 1 / 3 » disparaît avec les points — les deux sont un seul commutateur, pas deux.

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

La seconde carte est le bornage et la classe de site d'appel en une seule prise : `current: 5` rend la dernière étape (« Then refine », « Finish », pas de chevron), `skippable: false` retire le bouton Passer, et la classe de l'hôte est ajoutée après la classe de placement — espace de queue comprise.

<!-- api:start -->
## API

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
- Passer / Suivant / Terminer sont de vrais éléments `<button>` avec du texte visible, si bien qu'ils sont la seule partie opérable ; à la première étape les seuls boutons sont Passer et Suivant, à la dernière Passer et Terminer.
- Les points de progression sont des `div` décoratifs sans libellé ni `aria-current`, si bien que le lecteur n'en tire aucun « étape 2 sur 3 » ; le compteur textuel (`show_progress`) est le seul signal de progression qu'un lecteur d'écran peut entendre.
- Les libellés de passer et de suivant sont des chaînes anglaises codées en dur (« Skip », « Next », « Finish ») — il n'y a de clé i18n nulle part dans le composant, donc une page localisée doit traduire autour ou le remplacer.

## Composants associés

- [StepGuide](./step-guide.md) — le remplacement : des cartes d'étapes illustrées avec une vraie sémantique de liste et une liste des tâches faites facultative, des deux côtés.
