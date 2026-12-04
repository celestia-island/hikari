---
title: TransitionContainer Conteneur de transition
icon: replace
component:
  layer: layer2
  group: motion
  order: 160
  vue: HkTransitionContainer
  rust: TransitionContainer
---

# TransitionContainer Conteneur de transition

`HkTransitionContainer` est le conteneur de **morphose** indexé : quand la clé liée change, l'ancien contenu s'efface, la largeur et / ou la hauteur propres du conteneur s'animent vers la taille naturelle du contenu entrant, et le nouveau contenu apparaît. La dissolution à l'intérieur est [Crossfade](./crossfade.md) — ce composant enveloppe cette scène et ajoute le changement de taille mesuré et la séquence autour.

- Recourez-y quand l'échange change la **boîte** autant que le contenu : des onglets dont les panneaux diffèrent en hauteur, un éditeur qui passe d'un mode à l'autre, une carte dont l'état alterne entre une et trois lignes. Pour un échange qui garde la même boîte, la dissolution simple suffit et coûte moins.
- `swapKey` est l'identité de ce qui est sur scène, le même contrat que possède [Crossfade](./crossfade.md) : la même valeur n'échange rien.
- Il ne touche jamais un défileur lui-même. Chaque échange posé émet `swap` avec `{ key, previous, durationMs }`, et l'hôte le transmet au `scrollTo` propre à son conteneur de défilement pour que la barre s'adapte et qu'un curseur ou une ancre glisse au lieu de se téléporter.

## Importation

```tsx
import { HkTransitionContainer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TransitionContainer, MorphAxis, CrossfadePhase
use hikari_components::prelude::*; // TransitionContainerProps, rsx!, VNode
```

`TransitionContainer` est une fonction ordinaire, `TransitionContainer(TransitionContainerProps { … })` ; dans `rsx!`, chaque prop peut être omise, et le slot par défaut de la forme Vue est le champ `children` obligatoire. `swap_key` est orthographié `required` côté Vue et vaut la chaîne vide par défaut en Rust — une clé vide est un état légitime de « rien sur scène » là-bas, donc le miroir ne l'impose pas. `MorphAxis` et `CrossfadePhase` vivent dans `hikari_components` (pas dans le prelude), mais une valeur d'énumération écrite dans `rsx!` ne demande aucune importation.

## La morphose et sa séquence

Un ResizeObserver sur la scène intérieure alimente la largeur / hauteur en ligne du conteneur ; la transition CSS sur ces propriétés fait la morphose réelle — hors du fil principal et annulable. Quand l'observateur est indisponible (webview ancienne, SSR, DOM de test), le conteneur dégénère en dimensionnement automatique ordinaire : une dissolution sans la morphose, jamais une mise en page cassée.

La séquence est une seule décision : le côté **entrée** est retenu d'un temps de dissolution chaque fois que le contenu entrant a besoin d'une autre boîte que le sortant, avec un epsilon d'un pixel pour qu'un bruit sous-pixel n'achète aucun temps. En croissance, la boîte grandit pendant que l'ancien contenu s'efface et que le nouveau apparaît une fois la boîte arrivée ; en décroissance, l'ancien contenu s'efface à la pleine ancienne hauteur d'abord et la boîte se replie ensuite ; même boîte, la dissolution simultanée simple reste. Une mesure nulle (pas de mise en page : tout lit zéro) se lit comme « même boîte », si bien que la chorégraphie dégénère en la dissolution plutôt qu'en une chorégraphie cassée. Les règles implémentées sont `resolveEnterDelay` en Vue et `transition_container_resolve_enter_delay` en Rust.

`axis` choisit les axes qui se morphent — `height` (défaut), `width` pour les morphoses horizontales, `both` pour les cartes flottantes — et `tag` l'élément hôte.

```hikari tsx
import { HkTransitionContainer } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "380px" };
const buttons: CSSProperties = { display: "flex", gap: "8px" };
const section = ref("identity");

export default () => (
  <div style={frame}>
    <div style={buttons}>
      <button type="button" onClick={() => { section.value = "identity"; }}>Identity</button>
      <button type="button" onClick={() => { section.value = "billing"; }}>Billing</button>
    </div>
    <HkTransitionContainer swapKey={section.value}>
      {section.value === "identity"
        ? <p>Identity: a name and a handle.</p>
        : (
          <div>
            <p>Billing address</p>
            <p>Payment method</p>
            <p>Tax identifier</p>
          </div>
        )}
    </HkTransitionContainer>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:380px",
        TransitionContainer {
            swap_key: "billing".to_string(),
            axis: MorphAxis::Height,
            pinned_height: Some(180.0),
            children: rsx! {
                div {
                    p { "Billing address" }
                    p { "Payment method" }
                    p { "Tax identifier" }
                }
            },
        }
    }
}
```

**La capture est une image fixe : la morphose n'y est pas.** La barrière Rust fige le conteneur en pleine morphose — `transition-property:height`, `transition-duration:300ms` et une hauteur épinglée en ligne — et cette boîte épinglée est exactement ce qu'un ResizeObserver aurait écrit sur le chemin de l'ancienne taille à la nouvelle. Rien dans la capture ne s'anime ; l'interpolation a lieu quand un moteur d'exécution d'hôte applique le changement de style contre une mise en page vivante.

## La mesure appartient à l'hôte (Rust)

Vue mesure et planifie elle-même : elle épingle la taille sortante dans `watch(swapKey)`, mesure la génération entrante après le flush, arme un minuteur de pose et relâche l'épingle. tairitsu n'a pas de hooks de cycle de vie DOM, donc le miroir prend la mesure comme **props** et les décisions comme **fonctions pures** que l'hôte peut appeler :

- `pinned_width` / `pinned_height` — la boîte à épingler, appliquée seulement sur les axes que `axis` morphe (l'autre axe reste automatique), et effacée quand la morphose se pose.
- `enter_delay` — le maintien **résolu** pour cet échange, c'est-à-dire ce que `transition_container_resolve_enter_delay` a renvoyé ; il est écrit comme `--hk-crossfade-enter-delay` et transmis à la scène intérieure.
- `reduced_motion` / `animations_off` — les faits de l'hôte. La morphose tourne sur une `transition-duration` en ligne, qu'aucune requête média de feuille de style ne peut supplanter, donc la barrière doit vivre dans le composant : l'un ou l'autre fait zérote la durée. Vue lit elle-même les deux mêmes faits, à chaque échange.
- `phase` — l'état contrôlé de la dissolution croisée intérieure, pour que les classes de dissolution suivent l'horloge de l'hôte exactement comme les documente [Crossfade](./crossfade.md).
- `previous` / `previous_key` — la génération sortante gelée, pour la même raison que dans la dissolution.

L'arithmétique de pose est épinglée aussi : `transition_container_settle_delay_ms` est le `max(choreoEndsAt - now, 0) + 40` de Vue (les 40 ms de marge), `transition_container_choreo_ms` est la morphose plus l'entrée retardée, et `transition_container_swap_payload` bâtit le `TransitionContainerSwap` que porte l'événement `swap` de Vue. Le miroir n'émet rien — sans minuteurs il n'y a pas d'événement ; la pose propre à l'hôte est le déclencheur et c'est lui qui bâtit la charge.

```hikari tsx
import { HkTransitionContainer } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "420px" };
const mode = ref("compact");
const notices = ref<string[]>([]);

export default () => (
  <div style={frame}>
    <button type="button" onClick={() => { mode.value = mode.value === "compact" ? "full" : "compact"; }}>
      Switch mode
    </button>
    <HkTransitionContainer
      swapKey={mode.value}
      axis="both"
      duration={300}
      onSwap={(payload: { key: string | number; previous: string | number; durationMs: number }) => {
        notices.value = [...notices.value, `${payload.previous} to ${payload.key} in ${payload.durationMs}ms`];
      }}
    >
      <div>
        <p>Mode: {mode.value}</p>
        <p>Width and height both morph when the content asks for a different box.</p>
      </div>
    </HkTransitionContainer>
    <p>{notices.value.at(-1) ?? "No swap has settled yet."}</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;width:420px",
        TransitionContainer {
            swap_key: "full".to_string(),
            axis: MorphAxis::Both,
            duration: 300.0,
            enter_delay: 300.0,
            pinned_width: Some(420.0),
            pinned_height: Some(120.0),
            phase: CrossfadePhase::Entering,
            previous_key: Some("compact".to_string()),
            previous: Some(rsx! {
                div {
                    p { "Mode: compact" }
                    p { "Two lines leave; the box grows to three." }
                }
            }),
            children: rsx! {
                div {
                    p { "Mode: full" }
                    p { "Width and height both morph when the content asks for a different box." }
                }
            },
        }
    }
}
```

`axis: MorphAxis::Both` écrit `transition-property:width, height`, et `enter_delay: 300.0` est le maintien résolu qu'un hôte aurait obtenu de la fonction de décision pour une boîte changée — l'image fixe est celle où la boîte est épinglée, les deux générations sont dans la cellule de la scène et l'entrante est retenue à une opacité 0 pendant un temps. `phase: CrossfadePhase::Entering` est ce qui place les classes de dissolution dans la boîte épinglée, si bien que la même image fixe montre aussi dans quel sens chaque génération est portée. `durationMs` dans l'événement Vue est **toute** la chorégraphie, entrée retardée comprise, ce qu'un glissement de défilement devrait couvrir.

## Mouvement réduit, et ce que le miroir laisse à la feuille

La barrière de mouvement réduit repose dans le composant plutôt que dans la feuille, parce que la durée en ligne l'emporterait sur une requête média. Sous `prefers-reduced-motion: reduce` ou le commutateur `html[data-css-animations="0"]` de l'hôte, la durée de morphose est nulle — la boîte change instantanément — tandis que le côté dissolution reste géré par la requête média propre à [Crossfade](./crossfade.md). `duration` vaut les 300 ms normaux de la famille par défaut, conformément au jeton `--duration-normal` de la famille.

Une asymétrie à garder en tête quand on porte un hôte : **où vit la propriété de maintien**. Vue pose `--hk-crossfade-enter-delay` sur son hôte et doit la remettre à `0ms` après chaque échange, sinon un fondu imbriqué dans le slot hérite d'un temps périmé. Le miroir pose la propriété sur son hôte aussi, mais transmet la **même valeur résolue** dans l'`enter_delay` du fondu intérieur, qui la redéclare sur la racine intérieure — si bien que la propriété héritée et le prop ne peuvent pas se contredire.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `swapKey` | <code>[String, Number] as PropType&lt;string &#124; number&gt;</code> | — | ✓ |
| `axis` | <code>String as PropType&lt;"height" &#124; "width" &#124; "both"&gt;</code> | `"height"` | — |
| `duration` | `Number` | `DEFAULT_ANIMATION_DURATION_MS` | — |
| `tag` | `String` | `"div"` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `swap` | <code>{ key: string &#124; number; previous: string &#124; number; durationMs: number }</code> |

### Rust

**Propriétés** — `TransitionContainer`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `swap_key` | `String` | `""` | Identity of the content on stage; changing it starts the morph. |
| `previous_key` | `Option<String>` | `None` | The generation still dissolving out (forwarded to the stage). |
| `previous` | `Option<Element>` | `None` | The frozen outgoing content (forwarded to the stage). |
| `phase` | `CrossfadePhase` | `CrossfadePhase::Idle` | The controlled swap phase of the inner crossfade. |
| `axis` | `MorphAxis` | `MorphAxis::Height` | Which axes morph (Vue `axis`). |
| `duration` | `f64` | `300.0` | Morph + dissolve duration, ms (Vue `duration`). |
| `enter_delay` | `f64` | `0.0` | The RESOLVED enter hold for this swap (the value `transition_container_resolve_enter_delay` returned); it is applied as `--hk-crossfade-enter-delay` and reported in the swap payload. |
| `pinned_width` | `Option<f64>` | `None` | Pinned inline width while a morph is in flight (Vue: the measured `{ w }`). |
| `pinned_height` | `Option<f64>` | `None` | Pinned inline height while a morph is in flight. |
| `reduced_motion` | `bool` | `false` | The OS's `prefers-reduced-motion: reduce` fact (the mirror cannot read it). |
| `animations_off` | `bool` | `false` | The host's global animation switch (`html[data-css-animations="0"]`). |
| `tag` | `String` | `"div".to_string()` | Host element tag (Vue `tag`, default `div`). |
| `class` | `String` | `""` | Extra class appended to `hk-tc`. |
| `children` | `Element` | `(empty)` | The content on stage (Vue: the default slot, rendered through the stage's crossfade). |

<!-- api:end -->

## Accessibilité

- La génération sortante est inerte (`inert` + `aria-hidden`), exactement comme dans la dissolution qu'il enveloppe : un lecteur d'écran ne parcourt jamais une copie périmée du panneau, et la tabulation n'y atterrit jamais.
- Le focus dans la copie sortante est perdu quand ce marqueur tombe. Déplacez le focus dans le contenu entrant **avant** de changer `swapKey`, et traitez l'événement `swap` comme « la nouvelle boîte est la boîte finale », pas comme « maintenant, annonce ».
- Le conteneur n'annonce rien de lui-même : ni région live, ni attribut d'état qu'un lecteur prononcerait. Le changement de taille est purement visuel.
- Avec mouvement réduit, la boîte change en une image et le fondu est raccourci plutôt que supprimé — le contenu n'est jamais invisible en attendant une animation.
- L'élément hôte est un `<div>` ordinaire par défaut, sans rôle ni nom ; les étapes de tabulation sont les contrôles propres au slot.

## Composants associés

- [Crossfade](./crossfade.md) — la scène que ce conteneur enveloppe ; la dissolution et le chien de garde anti-blocage sont à ce composant, pas à celui-ci.
- [DirectionalSwap](./directional-swap.md) — le même empilement à une cellule avec un déplacement directionnel, quand la direction du changement compte plus que la taille.
- [ListTransition](./list-transition.md) — le frère de liste indexée : beaucoup de lignes qui entrent et sortent plutôt qu'une boîte qui se morphe.
- [PaneHolder](./pane-holder.md) — quand les volets doivent rester montés au lieu d'être échangés et re-mesurés.
