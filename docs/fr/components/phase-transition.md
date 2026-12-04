---
title: PhaseTransition Transition de phase
icon: iteration-ccw
component:
  layer: layer2
  group: motion
  order: 180
  vue: HkPhaseTransition
  rust: PhaseTransition
---

# PhaseTransition Transition de phase

`HkPhaseTransition` est l'échange de machine à états : donnez-lui un objet `state` avec un `type`, et il rend le slot nommé d'après ce type dans une transition `mode="out-in"`, indexée sur le type plus le reste de l'état. C'est la petite primitive plus ancienne du « cette surface a des phases nommées et chaque phase a son propre balisage » — chargement, vide, erreur, terminé.

- Recourez-y quand les phases forment déjà un ensemble clos de slots et que le balisage de chaque phase est écrit indépendamment. Le changement est un court fondu avec un glissement (`out-in` : l'ancienne phase sort avant que la nouvelle n'arrive), une phase à la fois.
- Ce n'est **pas** le même outil que [Crossfade](./crossfade.md). Celui-là garde les deux générations dans une même cellule et les dissout en pure opacité ; celui-ci indexe des slots et exécute un fondu plus un `translateY` avec un temps de sortie entre les deux. Si rien ne doit être rogné et que vous ne voulez aucun temps mort, Crossfade est le choix moderne.
- Il n'a aucune chorégraphie de taille propre — la boîte suit le contenu de la phase elle-même. Un échange dont la boîte doit se morpher est [TransitionContainer](./transition-container.md).

## Importation

```tsx
import { HkPhaseTransition, type PhaseState } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PhaseTransition, phase_transition_key
use hikari_components::prelude::*; // PhaseTransitionProps, rsx!, VNode
```

`PhaseTransition` est une fonction ordinaire, `PhaseTransition(PhaseTransitionProps { … })` ; dans `rsx!`, chaque prop peut être omise — le nom de phase et le digest valent la chaîne vide par défaut, et `content` aussi, qui rend alors l'enveloppe autour de rien. `phase_transition_key` est l'aide publique qui construit la clé de transition, pour qu'un hôte puisse épingler la même dérivation de clé hors du composant.

## Phases, slots et la clé

`state` est `{ type, ... }`. Le composant cherche le slot nommé `state.type` et le rend avec tout l'état comme argument ; si le slot n'existe pas, il rend `null` — pas d'enveloppe, pas d'erreur. Le contenu rendu est enveloppé dans `div.hk-phase-content`, et la clé de l'enveloppe est `state.type` plus un digest JSON des autres champs, si bien qu'un changement de phase réindexe le nœud et qu'un changement de champ sans rapport dans la même phase le réindexe aussi.

Parce que l'arbre est `<Transition name="hk-phase" mode="out-in" appear>`, la première phase apparaît en fondu au montage (`appear` est inconditionnel ici), un changement exécute la sortie de la phase sortante avant l'entrée de la phase entrante, et les courbes de la feuille sont asymétriques à dessein : rapides (0,15 s) dans les deux sens, `hk-phase-enter-from` à `translateY(8px)`, `hk-phase-leave-to` à `translateY(-8px)`.

```hikari tsx
import { HkPhaseTransition } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "380px" };
const buttons: CSSProperties = { display: "flex", gap: "8px" };
const phase = ref("loading");

export default () => (
  <div style={frame}>
    <div style={buttons}>
      <button type="button" onClick={() => { phase.value = "loading"; }}>Loading</button>
      <button type="button" onClick={() => { phase.value = "ready"; }}>Ready</button>
      <button type="button" onClick={() => { phase.value = "empty"; }}>Empty</button>
    </div>
    <HkPhaseTransition state={{ type: phase.value, id: "inbox" }}>
      {{
        loading: () => <p>Loading the inbox…</p>,
        ready: () => <p>Twelve messages, two unread.</p>,
        empty: () => <p>Nothing here yet.</p>,
      }}
    </HkPhaseTransition>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:380px",
        button { "data-phase": "loading", "Loading" }
        button { "data-phase": "ready", "Ready" }
        PhaseTransition {
            phase: "ready".to_string(),
            detail: "id:inbox".to_string(),
            content: rsx! { p { "Twelve messages, two unread." } },
        }
    }
}
```

**La capture est une image fixe : le fondu et le glissement n'y sont pas.** La carte Rust dessine la phase entrante telle qu'elle apparaît entre les deux temps — l'enveloppe `hk-phase-content` existe, porte la `key` et porte le contenu propre à la phase ; les classes `hk-phase-*` et le `translateY` entre elles appartiennent à un moteur qui exécute une transition, ce qu'une capture ne fait pas. La rangée de boutons est une décoration inerte dans la capture pour la même raison : une capture n'exécute jamais de clic.

## Ce que le miroir Rust porte et ce qu'il ne porte pas

Le miroir est une **adaptation**, et l'en-tête de son fichier le dit. Trois choses diffèrent par construction :

- **Pas de slots nommés.** tairitsu rsx n'a pas de registre de slots, donc l'appelant passe le contenu de la phase active comme `content` (un élément), et non comme l'un de plusieurs slots. Le nom de la phase obtient quand même un prop `phase`, parce qu'il fait partie de la clé.
- **Le digest de clé est celui de l'appelant.** Vue calcule `type + JSON.stringify(entries)` en interne. Le miroir n'a aucune réflexion JSON à l'exécution, donc l'hôte passe `detail` — son propre digest des mêmes champs hors `type` — et le miroir indexe sur `phase + ":" + detail`, ou sur `phase` seul quand `detail` est vide. C'est ce que fait `phase_transition_key`, et c'est pourquoi les deux formes ne sont **pas identiques octet pour octet** dans leurs clés même quand elles sont identiques dans leur DOM.
- **Pas de pilote de transition.** `tairitsu` n'a aucune machinerie `<Transition>`, donc les classes `.hk-phase-enter-active` / `-leave-active` de la feuille n'ont aucun pilote automatique en Rust : sur un changement de clé, l'enveloppe **remonte** simplement, et un hôte qui veut le fondu doit appliquer ces classes lui-même. Le CSS est encore compilé et livré dans les deux formes, si bien que les feuilles de style concordent même si le comportement ne concorde pas.

Le composant ne bloque jamais son contenu non plus dans aucune des deux formes : les phases sont exclusives par construction, donc il n'y a ni empilement ni copie morte. C'est le seul endroit où cette primitive plus ancienne est *plus simple* que la famille des dissolutions — au prix du temps de sortie.

```hikari tsx
import { HkPhaseTransition } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "380px" };
const failures = ref(0);

export default () => (
  <div style={frame}>
    <button type="button" onClick={() => { failures.value += 1; }}>Fail once more</button>
    <HkPhaseTransition state={{ type: failures.value === 0 ? "ready" : "error", attempt: failures.value }}>
      {{
        ready: () => <p>Synced.</p>,
        error: () => <p>Could not reach the server. Attempt {failures.value}.</p>,
      }}
    </HkPhaseTransition>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:380px",
        PhaseTransition {
            phase: "error".to_string(),
            detail: "attempt:2".to_string(),
            content: rsx! { p { "Could not reach the server. Attempt 2." } },
        }
        PhaseTransition {
            phase: "error".to_string(),
            detail: "attempt:3".to_string(),
            content: rsx! { p { "Could not reach the server. Attempt 3." } },
        }
    }
}
```

Les deux cartes ci-dessus sont tout l'intérêt du digest de clé : même `type`, autres champs différents, donc **deux clés différentes** et deux échanges distincts plutôt qu'une phase silencieusement éditée. L'exemple Vue montre la même chose par l'autre bout — le champ `attempt` fait partie de l'état, donc chaque échec réentre dans la phase d'erreur et rejoue son fondu. Dans une image fixe, les deux cartes Rust sont indiscernables ; la différence est portée par les clés dans `div.hk-phase-content`, pas par les pixels.

## Mouvement réduit et la feuille

La feuille garde le fondu croisé d'opacité sous `prefers-reduced-motion: reduce` et abandonne le glissement `translateY` des deux côtés, en raccourcissant les deux pistes à `--duration-fast`. Le commutateur global `html[data-css-animations="0"]` de l'hôte est géré par la feuille de thème propre à l'hôte, qui épingle ces transitions comme toutes les autres — le bloc média existe pour les hôtes qui n'ont jamais câblé le commutateur. Dans la forme Rust, rien de tout cela ne s'exécute sauf si l'hôte applique les classes, donc un hôte Rust en mouvement réduit remonte simplement sans mouvement.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `state` | `Object as PropType<PhaseState>` | — | ✓ |

### Rust

**Propriétés** — `PhaseTransition`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `phase` | `String` | `""` | Vue `state.type` — also the key prefix. |
| `detail` | `String` | `""` | Digest of the state's remaining fields (Vue: JSON of the `k:v` pairs that are not `type`). |
| `content` | `Element` | `(empty)` | The active phase's rendered content (Vue: the slot named `phase`). |

<!-- api:end -->

## Accessibilité

- Les phases sont exclusives et l'échange est `out-in`, donc à aucun moment deux phases ne sont dans l'arbre et atteignables : il n'y a pas de copie périmée à lire, pas de piège de focus dans un fantôme. Le coût est le temps entre la sortie et l'entrée, pendant lequel la région est brièvement vide.
- Rien n'est annoncé. `div.hk-phase-content` n'a ni rôle ni comportement de région live, donc un changement de phase de `loading` à `error` est invisible pour un lecteur d'écran sauf si le balisage propre à la phase d'erreur porte le message et que l'hôte place une région live à côté.
- Le focus n'est pas géré : un contrôle focalisé dans la phase sortante est démonté avec elle, et le focus retombe sur `body`. Déplacez le focus dans la phase entrante d'abord si le lecteur travaillait dans l'ancienne.
- **Un slot absent ne rend rien** — ni enveloppe, ni repli. En Vue, c'est une région vide silencieuse, donc gardez un slot pour chaque `type` que votre machine à états peut produire, ou assurez-vous qu'une phase inconnue est un blanc délibéré. En Rust, il n'y a pas de slots à manquer : `content` est ce que l'hôte a passé, et un contenu omis est le même blanc.
- Sous mouvement réduit, l'échange est un fondu raccourci sans translation ; le contenu change encore d'état, et la forme Rust à remontage seul change instantanément.

## Composants associés

- [Crossfade](./crossfade.md) — la dissolution en pure opacité à même position, sans temps de sortie ; le remplacement moderne de la plupart des usages de ce composant.
- [TransitionContainer](./transition-container.md) — un échange de contenu dont la boîte est mesurée et morphée.
- [ListTransition](./list-transition.md) — des lignes indexées, quand les « phases » sont en réalité une liste dont les membres changent.
- [PaneHolder](./pane-holder.md) — quand les phases doivent rester montées au lieu d'être échangées.
