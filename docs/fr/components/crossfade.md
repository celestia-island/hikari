---
title: Crossfade Fondu enchaîné
icon: blend
component:
  layer: layer2
  group: motion
  order: 140
  vue: HkCrossfade
  rust: Crossfade
---

# Crossfade Fondu enchaîné

`HkCrossfade` est la dissolution à même position : l'ancien contenu s'efface pendant que le nouveau apparaît, sur place. Il rend une grille d'une seule cellule que chaque génération occupe, si bien que les deux s'empilent à la même géométrie pendant toute la durée de l'échange — pas de battement vide entre elles, pas de reflux côte à côte, et un hôte qui se dimensionne sur son contenu reste aussi haut que la plus haute des deux jusqu'à ce que la sortie s'achève.

- Recourez-y chaque fois qu'une clé nomme « ce qui est sur scène » et que le changement doit se lire comme une dissolution : un changement de vue ou de mode, une carte d'authentification passant d'un écran à l'autre, un volet de réglages. Changez `swapKey` et l'échange se fait ; rendez la même valeur et rien ne se passe.
- L'échange est de la **pure opacité, jamais une transformation**. C'est le contrat sur lequel comptent ses consommateurs, ce qui est aussi la raison pour laquelle [DirectionalSwap](./directional-swap.md) existe comme composant séparé plutôt que comme prop ici, et la raison pour laquelle un échange qui change de hauteur a besoin de [TransitionContainer](./transition-container.md), qui enveloppe ce composant et séquence la morphose de boîte autour de lui.
- Si un volet doit rester **monté** pendant qu'un autre est à l'écran (un magasin de brouillon, un canevas, une socket), la dissolution est le mauvais outil : utilisez [PaneHolder](./pane-holder.md) à la place.

## Importation

```tsx
import { HkCrossfade } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Crossfade, CrossfadePhase
use hikari_components::prelude::*; // CrossfadeProps, rsx!, VNode
```

`Crossfade` est une fonction ordinaire, `Crossfade(CrossfadeProps { … })` ; dans `rsx!`, la forme élément est `Crossfade { … }` et chaque prop peut être omise. Le slot par défaut de la forme Vue est le champ `children` obligatoire en Rust, et il y a un champ dont le miroir a besoin et que Vue n'a pas — `previous`, la génération sortante gelée — parce qu'une capture ne peut pas figer un sous-arbre comme le `<Transition>` de Vue peut retenir son propre enfant.

## La dissolution, et ce qu'une capture peut en montrer

Un échange, c'est une identité d'élément (`swapKey`) remplacée par une autre dans un `<Transition>` en mode par défaut **sans `mode`** — cette omission est tout le composant : `out-in` remettrait un blanc de sortie entre les générations, et `in-out` empilerait deux copies à pleine opacité. L'enveloppe d'élément est un `div.hk-crossfade-item` ordinaire portant `data-crossfade-key`, les deux côtés utilisent `--duration-normal` avec une courbe d'assouplissement en sortie, et la copie sortante perd aussi les événements de pointeur et est marquée `inert` / `aria-hidden` pendant l'échange.

`appear` dissout l'élément présent au montage ; c'est coupé par défaut, parce qu'une première peinture — une coquille, une vue restaurée — ne devrait jamais s'animer. `tag` choisit l'élément d'accueil (`div` par défaut) et s'applique tel quel en Vue ; le miroir fait retomber une chaîne vide sur `div` pour qu'un nom d'élément cassé ne puisse jamais se rendre.

```hikari tsx
import { HkCrossfade } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "360px" };
const view = ref("summary");

export default () => (
  <div style={frame}>
    <button type="button" onClick={() => { view.value = view.value === "summary" ? "details" : "summary"; }}>
      Swap view
    </button>
    <HkCrossfade swapKey={view.value}>
      {view.value === "summary"
        ? <p>Summary: three open tasks.</p>
        : <p>Details: the tasks, their owners and their due dates.</p>}
    </HkCrossfade>
    <HkCrossfade swapKey="settings" disabled>
      <p>A synchronous swap: same DOM, no dissolve.</p>
    </HkCrossfade>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;width:360px",
        button { "data-action": "swap-view", "Swap view" }
        Crossfade {
            swap_key: "summary".to_string(),
            phase: CrossfadePhase::Entering,
            previous_key: Some("details".to_string()),
            previous: Some(rsx! { p { "Details: the tasks, their owners and their due dates." } }),
            children: rsx! { p { "Summary: three open tasks." } },
        }
        Crossfade {
            swap_key: "settings".to_string(),
            disabled: true,
            children: rsx! { p { "A synchronous swap: same DOM, no dissolve." } },
        }
    }
}
```

**La capture est une image fixe, et la dissolution elle-même n'y est pas.** La barrière Rust ci-dessus dessine un instant de l'échange — les deux générations dans la cellule, la gelée sous l'entrante — et l'animation qui porterait ces deux images d'une opacité 1 à 0 et de 0 à 1 est pilotée par le moteur d'exécution de l'hôte, jamais par la capture : la capture rend du balisage, elle n'exécute pas de transitions. Il en va de même de la dissolution au montage d'`appear` et de la séquence d'entrée décrite plus bas ; ce que la colonne Rust peut épingler est exactement ce qui est observable dans le DOM à une phase donnée. Dans la carte ci-dessus, la seconde génération du premier fondu est placée à `enter-from` (opacité 0) tandis que celle qui est retenue repose à `leave-from`, et le second fondu est le chemin `disabled` : un élément nu, pas de fantôme.

## La phase contrôlée (Rust) contre les hooks de Transition (Vue)

Vue pilote ce composant depuis son moteur `<Transition>` conditionné à rAF : `beforeEnter` / `beforeLeave` arment la fenêtre de transition rapportée et le chien de garde anti-blocage de l'échange, `afterLeave` les règle, et la copie sortante est marquée inerte en sortant. tairitsu n'a pas de hooks de transition, donc le miroir transforme ce cycle de vie en **prop `phase` contrôlé** et laisse l'hôte être l'horloge :

- `enter` — un échange vient d'être armé : les deux générations placées à leur état `*-from`.
- `entering` — la dissolution concurrente tourne : l'entrante à `*-enter-to`, la sortante retenue à `*-leave-to`.
- `leaving` — queue de l'échange : seule la génération sortante s'anime encore.
- `idle` — rien en vol ; aucune classe de transition du tout.

La table de classes du miroir pour ces états est le même jeu de classes `hk-crossfade-*` qu'écrit le Transition de Vue, si bien que la feuille n'a pas besoin d'un second dialecte. Deux props de plus reproduisent des chemins que Vue prend de lui-même : `suppressed` est le verdict du chien de garde de l'hôte (le `suppress` interne de Vue), et `disabled` / `suppressed` rendent tous deux la génération entrante **nue** — pas de classes de transition, pas de fantôme — ce qui est exactement le chemin de rendu dégradé de Vue.

**C'est l'hôte qui pilote `previous`, et c'est le plus grand écart du composant.** Le `<Transition>` de Vue garde l'ancien sous-arbre rendu monté jusqu'à `afterLeave` ; le miroir ne peut pas figer un sous-arbre, donc l'hôte passe la génération gelée comme `previous` plus `previous_key` et efface les deux quand la sortie se règle. Un fantôme n'existe que tant que la phase n'est pas `idle` et que les deux clés diffèrent (un retour à la même clé, ou une clé précédente vide ou absente, ne laisse rien derrière) — et parce qu'un élément `previous` absent rend quand même une **boîte vide**, la géométrie de la dissolution survit à un hôte qui n'a gardé que la clé.

```hikari tsx
import { HkCrossfade } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

export default () => (
  <div style={frame}>
    <HkCrossfade swapKey="billing" appear enter-delay={0}>
      <p>Billing address</p>
    </HkCrossfade>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        Crossfade {
            swap_key: "billing".to_string(),
            phase: CrossfadePhase::Idle,
            children: rsx! { p { "Billing address" } },
        }
        Crossfade {
            swap_key: "billing".to_string(),
            previous_key: Some("shipping".to_string()),
            previous: Some(rsx! { p { "Shipping address" } }),
            phase: CrossfadePhase::Enter,
            children: rsx! { p { "Billing address" } },
        }
    }
}
```

Les deux cartes sont des images fixes du même composant à un état d'écart : la première est une génération réglée, la seconde est l'image préalable d'un échange. `appear` côté Vue et `phase: Idle` au montage côté Rust sont la même affirmation — « le contenu qui est ici n'est pas arrivé en s'animant ». Le miroir n'a pas d'`appear` du tout : un hôte contrôlé exprime une dissolution au montage en partant de `Enter` plutôt que d'`Idle`, et c'est pourquoi le prop est absent de sa table plutôt qu'ignoré.

## Séquence d'entrée et chien de garde anti-blocage

`enterDelay` (ms, `0` par défaut) retient le côté **entrée** à une opacité 0 pendant un temps avant que son fondu ne commence, pour qu'un échange qui change de hauteur puisse effacer l'ancien contenu d'abord et faire apparaître le nouveau seulement une fois la boîte prête. Le délai appliqué n'est pas un style d'exécution : il voyage comme propriété personnalisée `--hk-crossfade-enter-delay` sur l'hôte, que la règle d'entrée de la feuille lit après son raccourci `transition`. Le prop lui-même ne fait qu'**élargir les budgets du composant** — le chien de garde et la fenêtre de transition rapportée — pour couvrir le maintien dans le pire cas. C'est [TransitionContainer](./transition-container.md) qui le pilote réellement.

L'autre moitié de l'histoire de sûreté est le chien de garde anti-blocage de l'échange : le budget est de `450ms` (`CROSSFADE_WATCHDOG_MS`) plus l'`enterDelay` non négatif, ce qui le place au-dessus de toute fin saine de la dissolution. Si le moteur est coincé (rAF gelé, si bien que l'élément sortant ne peut jamais se démonter), le balayage retire les classes gelées, supprime l'élément périmé et passe au rendu synchrone jusqu'à ce que le prochain `swapKey` réarme la Transition.

Deux asymétries à connaître avant de porter un hôte :

- **La propriété de délai est posée différemment.** Vue pose `--hk-crossfade-enter-delay` sur un **ancêtre** depuis l'extérieur et doit la remettre à `0ms` après chaque échange, sans quoi un fondu imbriqué dans le slot hérite d'un temps entier périmé. Le miroir déclare la propriété sur **sa propre racine, depuis `enter_delay`** — un fondu imbriqué délimite alors son propre maintien, et seule la valeur extérieure de l'hôte lui parvient par héritage.
- **Le chien de garde est donnée, pas minuteur.** En Rust, `crossfade_watchdog_budget_ms`, `crossfade_watchdog_should_remove` (classe de sortie gelée **et** clé d'élément qui n'est plus l'active) et `crossfade_retains_previous` sont le budget, le prédicat de balayage et la règle de rétention ; c'est l'hôte qui possède l'horloge qui les exécute.

```hikari tsx
import { HkCrossfade } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

export default () => (
  <div style={frame}>
    <HkCrossfade swapKey={1}>
      <p>A one-line answer, taller box arriving next.</p>
    </HkCrossfade>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        Crossfade {
            swap_key: "detail".to_string(),
            previous_key: Some("summary".to_string()),
            previous: Some(rsx! { p { "The summary that is on its way out." } }),
            phase: CrossfadePhase::Enter,
            enter_delay: 300.0,
            children: rsx! { p { "A longer detail pane, held at opacity 0 until the box has grown." } },
        }
    }
}
```

`enter_delay: 300.0` écrit `--hk-crossfade-enter-delay:300ms` sur la racine propre du miroir et élargit ses budgets à `750ms` — l'image fixe est l'**image préalable** : le contenu entrant est dans la cellule, peint transparent par `-enter-from`, en attente de l'expiration du maintien. Le bornage des non-finis est délibéré : `NaN` / les infinis se lisent comme aucun maintien, pour qu'un nombre cassé ne puisse jamais garer le contenu hors écran.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `swapKey` | <code>[String, Number] as PropType&lt;string &#124; number&gt;</code> | — | ✓ |
| `tag` | `String` | `"div"` | — |
| `appear` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `enterDelay` | `Number` | `0` | — |

### Rust

**Propriétés** — `Crossfade`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `swap_key` | `String` | `""` | Identity of the content on stage (Vue: `swapKey`, <code>String &#124; number</code>; the mirror keeps the string form and stamps it as `data-crossfade-key`). |
| `previous_key` | `Option<String>` | `None` | Key of the generation the host is still holding for the dissolve. |
| `previous` | `Option<Element>` | `None` | The frozen outgoing generation (Vue: the leaving vnode it manages). |
| `phase` | `CrossfadePhase` | `CrossfadePhase::Idle` | The controlled swap phase (see the header delta). |
| `enter_delay` | `f64` | `0.0` | Enter-side hold in ms (`--hk-crossfade-enter-delay`). |
| `disabled` | `bool` | `false` | No dissolve at all: the swap applies synchronously (Vue `disabled`). |
| `suppressed` | `bool` | `false` | The host's watchdog verdict (Vue's internal `suppress`): render the active generation bare until the next swap re-arms. |
| `tag` | `String` | `"div".to_string()` | Host element tag (Vue `tag`, default `div`). |
| `class` | `String` | `""` | Extra class appended after `hk-crossfade`. |
| `children` | `Element` | `(empty)` | The incoming generation's content (Vue: the default slot). |

<!-- api:end -->

## Accessibilité

- La génération sortante est du contenu mort et est retirée **à la fois** de l'ordre de tabulation et de l'arbre d'accessibilité : `inert` plus `aria-hidden="true"` pendant qu'elle se dissout. Sans cela, un lecteur d'écran parcourt un duplicata périmé du volet pendant toute la durée de l'échange, et une pression de tabulation peut atterrir dans une copie qui va disparaître.
- **Le compromis, c'est le focus.** Un contrôle focalisé dans l'élément sortant perd le focus au moment où `inert` tombe — un `--duration` plus tôt que le démontage ne l'aurait fait. Un hôte qui échange une région dans laquelle l'utilisateur travaille devrait déplacer le focus **d'abord**, puis changer `swapKey`.
- **Le mouvement réduit garde la dissolution mais la raccourcit** : sous `prefers-reduced-motion: reduce`, les deux règles de transition retombent sur `--duration-fast` (0,15 s). Un fondu ne porte aucun mouvement, et c'est pourquoi l'échange est conservé plutôt que supprimé. Les hôtes qui pilotent le commutateur global `html[data-css-animations="0"]` épinglent chaque transition de leur feuille de thème ; ce composant n'ajoute aucune variante pour lui.
- L'élément d'accueil est un simple `<div>` par défaut et ne porte ni rôle, ni nom, ni sémantique live — annoncez vous-même « la vue a changé » si le lecteur dépend de l'entendre. Rien dans le composant n'est focalisable : les étapes de tabulation appartiennent entièrement au contenu du slot.
- `disabled` et le chemin `suppressed` du chien de garde rendent un élément nu sans classes de transition, si bien qu'il n'existe aucun état où du contenu est invisible en attendant une animation.

## Composants associés

- [DirectionalSwap](./directional-swap.md) — la même géométrie d'une cellule plus un déplacement sensible à la direction ; Vue uniquement.
- [TransitionContainer](./transition-container.md) — cette dissolution enveloppée dans une morphose mesurée de largeur / hauteur, pour les échanges dont la boîte change.
- [ListTransition](./list-transition.md) — le frère de liste indexée : des lignes qui entrent, sortent et referment l'écart.
- [PhaseTransition](./phase-transition.md) — l'ancien échange slot par état, avec un temps `out-in` et un fondu fixe.
- [PaneHolder](./pane-holder.md) — l'alternative quand les volets doivent rester montés au lieu de s'échanger.
- [Glow](./glow.md) et [Background](./background.md) — les effets ambiants réservés à Rust : du mouvement qui vit hors de tout échange de contenu.
