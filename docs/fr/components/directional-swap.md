---
title: DirectionalSwap Bascule directionnelle
icon: arrow-right-left
component:
  layer: layer2
  group: motion
  order: 150
  vue: HkDirectionalSwap
---

# DirectionalSwap Bascule directionnelle

`HkDirectionalSwap` est l'échange de contenu sensible à la direction : les volets glissent depuis un bord pendant qu'ils se fondent vers l'autre, si bien que le mouvement dit que le lecteur est allé **en avant** ou **en arrière**. C'est le vocabulaire d'un flux par étapes, d'un assistant, d'un carrousel d'accueil et d'une bascule source / aperçu.

- Recourez-y quand l'échange a une *direction*. Si le changement de contenu n'a pas de direction, [Crossfade](./crossfade.md) est la bonne primitive — et délibérément : son contrat est « pure opacité, jamais de transformation », dont dépend chaque consommateur existant, donc le déplacement vit dans ce second composant plutôt que dans un prop de celui-là.
- Comme la dissolution, il empile les deux générations dans une même cellule de grille, si bien que la cellule garde la hauteur de la génération la plus **haute** pendant tout l'échange et que la surface ne peut jamais s'effondrer en pleine animation. Un échange entre volets de hauteurs différentes saute quand même à l'image où l'échange commence et finit ; l'opt-in `animateHeight` est la réponse, décrit ci-dessous.
- Le composant est **Vue uniquement** : `packages/components/src` ne livre aucun `DirectionalSwap`, donc un hôte Rust n'en a pas de miroir. Les options Rust les plus proches sont la dissolution de [Crossfade](./crossfade.md) et la morphose mesurée de [TransitionContainer](./transition-container.md).

## Importation

```tsx
import { HkDirectionalSwap, resolveSwapDirection, type SwapDirection } from "@celestia-island/hikari";
```

`HkDirectionalSwap` est un composant ; `resolveSwapDirection` et `SwapDirection` sont des exports nommés à côté. `resolveSwapDirection(order, previous, next)` transforme la séquence propre à l'hôte en `"forward"` / `"back"` : comparez les positions des deux clés dans `order` et ne reculez que quand la suivante se trouve plus tôt. Les positions inconnues d'un côté comme de l'autre se résolvent en **avant**, si bien qu'un échange qui n'est pas une étape (un onglet, une bascule de mode) obtient quand même une direction cohérente et reproductible au lieu de clignoter entre deux.

## Direction, axe et déplacement

`direction` est une donnée, pas une classe que l'hôte doit retenir : en avant entre par le bord de fin et sort par le bord de début, en arrière le mire, et le choix atteint le DOM comme `data-direction` sur la racine hôte. `axis` (`horizontal` par défaut, ou `vertical` pour les surfaces empilées) passe comme `data-axis`, et c'est la feuille de style — pas le composant — qui possède la géométrie : un jeu de règles par axe, pour qu'horizontal et vertical partagent une seule paire de propriétés personnalisées.

Le RTL mire encore une fois le vocabulaire horizontal : sous `[dir="rtl"]`, l'avant voyage dans l'autre sens à l'écran, ce que signifie « le lecteur a avancé » dans une disposition de droite à gauche.

```hikari tsx
import { HkDirectionalSwap } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "360px" };
const buttons: CSSProperties = { display: "flex", gap: "8px" };
const step = ref(1);

export default () => (
  <div style={frame}>
    <div style={buttons}>
      <button type="button" onClick={() => { step.value = 1; }}>Back</button>
      <button type="button" onClick={() => { step.value = 2; }}>Next</button>
    </div>
    <HkDirectionalSwap swapKey={step.value} direction={step.value === 2 ? "forward" : "back"}>
      {step.value === 2
        ? <p>Step two: pick a region.</p>
        : <p>Step one: name the workspace.</p>}
    </HkDirectionalSwap>
    <HkDirectionalSwap swapKey="detail" direction="back" axis="vertical" travel={12}>
      <p>Vertical, back, a shorter travel.</p>
    </HkDirectionalSwap>
  </div>
);
```

`duration` est la durée de l'échange en ms (300 par défaut dans la famille) et `travel` la distance en px (24 par défaut — délibérément petite : un changement de position, pas un glisser de page). Les deux sont écrites sur l'hôte comme propriétés personnalisées en ligne (`--hk-swap-duration`, `--hk-swap-travel`), ce qui fait que les règles de la feuille et l'interpolation de hauteur lisent une seule horloge. Le second échange ci-dessus montre `axis="vertical"` avec `travel={12}`, un échange `back` sur un autre axe et un déplacement plus court ; les attributs de direction et d'axe sont ce que l'aperçu montre comme données, et le déplacement lui-même est une animation que l'aperçu ne peut pas figer.

## Hauteurs, l'interpolation de hauteur opt-in et l'événement de bascule

La grille garantit une chose et cela a un coût : la cellule garde la génération la plus **haute** pendant tout l'échange, si bien qu'un échange entre volets de hauteurs différentes saute — plus haute à l'instant où l'échange commence, plus courte à l'image où il finit. `animateHeight` (opt-in, désactivé par défaut) adoucit exactement cela : l'enveloppe est figée à la hauteur qu'elle avait avant l'insertion de la copie entrante, interpole vers la hauteur **propre** de la génération entrante sur la même durée et la même assouplissement que le déplacement, et revient à `auto` une fois que l'entrée est posée et qu'il ne reste aucune copie sortante.

Deux contrats que l'interpolation suppose de son hôte : l'hôte n'épingle pas `height` / `min-height` sur `.hk-dswap-item` (la lecture dé-étire l'élément, et un épinglage la défait — dimensionnez plutôt le volet, l'enfant de l'élément), et l'hôte est en border-box sans marge intérieure ni bordure propre (les lectures sont des chiffres de `getBoundingClientRect`, écrits dans `height`). Le mécanisme est un sandwich de mise en page forcée autour des deux écritures, sans **aucune image d'animation** — une écriture de cible conditionnée à une image meurt de faim dans les onglets d'arrière-plan.

`swap` se déclenche une fois l'échange posé, avec `{ key, previous, direction }`, pour qu'un hôte puisse donner à ses défileurs et à sa gestion du focus le même vocabulaire.

```hikari tsx
import { HkDirectionalSwap, resolveSwapDirection, type SwapDirection } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const buttons: CSSProperties = { display: "flex", gap: "8px" };
const order = ["name", "region", "review"];
const current = ref("name");
const last = ref<string | null>(null);
const previous = ref("name");

const go = (next: string) => {
  previous.value = current.value;
  current.value = next;
};

export default () => (
  <div style={frame}>
    <div style={buttons}>
      <button type="button" onClick={() => { go("region"); }}>Region</button>
      <button type="button" onClick={() => { go("review"); }}>Review</button>
    </div>
    <HkDirectionalSwap
      swapKey={current.value}
      animateHeight
      direction={resolveSwapDirection(order, previous.value, current.value)}
      onSwap={(payload: { key: string | number; previous: string | number; direction: SwapDirection }) => {
        last.value = `Settled on ${payload.key} from ${payload.previous} (${payload.direction})`;
      }}
    >
      <p>Pane: {current.value}</p>
    </HkDirectionalSwap>
    <p>{last.value ?? "No swap has settled yet."}</p>
  </div>
);
```

L'exemple garde la direction côté hôte à dessein — c'est le contrat — en mémorisant la clé précédente à côté de la courante et en remettant les deux à `resolveSwapDirection` ; la ligne de l'état posé montre ce que porte la charge utile `swap`. **Aucun exemple de cette page n'a de barrière Rust**, et aucun ne peut en avoir : `packages/components/src` ne livre aucun `DirectionalSwap`, donc il n'y a aucune forme Rust à rendre et aucune image fixe à dessiner — les seules réponses que la colonne Rust a pour ce composant sont la dissolution de [Crossfade](./crossfade.md) et la morphose de [TransitionContainer](./transition-container.md).

## La copie sortante est du contenu mort, et le mouvement réduit garde le fondu

La copie sortante est marquée `inert` + `aria-hidden` pour la durée de l'échange (rétablie si la sortie est annulée), pour qu'un duplicata figé d'un volet ne reste jamais atteignable à la tabulation ni par le curseur virtuel d'un lecteur d'écran, et la feuille la met en `pointer-events: none` pour la souris. La feuille garde aussi la seule chose que la grille ne peut pas exprimer — `overflow: clip` — pour qu'un volet plus haut que la boîte qui rétrécit glisse au travers au lieu de déborder.

Sous `prefers-reduced-motion: reduce`, le fondu est gardé et le déplacement abandonné : le composant annule `--hk-swap-travel` pour l'échange et la requête média met les deux règles `transform` à `none`, et l'interpolation de hauteur est entièrement sautée (une durée nulle est la préférence « snap », pas une interpolation cassée). Les lectures ont lieu **à chaque échange**, si bien qu'un réglage du système changé en cours de session est honoré à l'échange suivant. Le commutateur global de l'hôte `html[data-css-animations="0"]` se comporte de la même façon.

Le `<Transition>` conditionné à rAF de Vue peut s'enkyster comme autour de [Crossfade](./crossfade.md), donc ce composant porte la même forme de chien de garde : une fois la fenêtre écoulée avec un élément sortant figé, l'élément est balayé, la hauteur explicite (si une interpolation était armée) est relâchée et l'enveloppe retirée, pour que les clés s'appliquent synchroniquement à partir de là. `disabled` est la version manuelle de cette soupape. Un échange suivant plus rapide interrompt une interpolation en cours plutôt que de la redémarrer : l'interpolation reste armée à son état intermédiaire et l'échange suivant re-fige depuis là, si bien qu'aucun saut n'est visible.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `swapKey` | <code>[String, Number] as PropType&lt;string &#124; number&gt;</code> | — | ✓ |
| `direction` | `String as PropType<SwapDirection>` | `"forward"` | — |
| `axis` | <code>String as PropType&lt;"horizontal" &#124; "vertical"&gt;</code> | `"horizontal"` | — |
| `duration` | `Number` | `300` | — |
| `travel` | `Number` | `DEFAULT_TRAVEL_PX` | — |
| `disabled` | `Boolean` | `false` | — |
| `animateHeight` | `Boolean` | `false` | — |
| `tag` | `String` | `"div"` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `swap` | <code>{ key: string &#124; number; previous: string &#124; number; direction: SwapDirection }</code> |

<!-- api:end -->

## Accessibilité

- L'échange n'est annoncé par rien : c'est le contenu du volet entrant que le lecteur atteint, mais aucune région live ne se déclenche et aucun nom ne change. Si le lecteur doit savoir « vous êtes passé à l'étape trois », dites-le dans l'en-tête propre au volet ou dans la ligne de statut de l'hôte.
- Le focus **n'est pas** déplacé pour vous, et la copie sortante est inerte, si bien qu'un contrôle focalisé dans le volet qui sort perd le focus à l'instant où l'attribut tombe. Déplacez le focus dans le volet entrant avant de changer `swapKey` ; l'événement `swap` est le moment où l'échange s'est posé, pas celui où le focus doit bouger.
- Le mouvement réduit abandonne la translation mais garde le fondu, parce que la translation est ce que les lecteurs sensibles au mouvement demandent à éviter et que le fondu porte encore le changement d'état. L'interpolation de hauteur est sautée sous la même préférence : le saut **est** le contrat de mouvement réduit là.
- L'élément hôte porte `data-direction` / `data-axis` comme données. Rien n'en dépend pour le sens ; c'est une accroche de style, pas une description accessible.
- `disabled` rend un élément nu sans classes de transition, si bien que l'échange est synchrone et qu'aucun contenu n'est jamais parqué à une opacité 0 en attendant une animation qui ne tournera pas.

## Composants associés

- [Crossfade](./crossfade.md) — la dissolution à même position sans déplacement, et le pendant miré en Rust de la géométrie de ce composant.
- [TransitionContainer](./transition-container.md) — la morphose de boîte mesurée, quand l'échange change la taille du conteneur plutôt que seulement son contenu.
- [ListTransition](./list-transition.md) — le frère de liste indexée, pour des lignes plutôt que pour un volet.
- [PaneHolder](./pane-holder.md) — pour les volets qui doivent rester montés pendant qu'un autre est à l'écran, ce que cet échange indexé ne peut pas faire.
