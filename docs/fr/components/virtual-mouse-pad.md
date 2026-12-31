---
title: Pavé tactile virtuel
icon: mouse
component:
  layer: layer3
  group: window-desktop
  order: 170
  vue: HkVirtualMousePad
---

# VirtualMousePad

`HkVirtualMousePad` est la surface tactile de la souris virtuelle : un glissement dessus déplace le pointeur que l'hôte possède déjà, et les trois boutons de souris voyagent soit à côté du pointeur, soit dans le dock de l'hôte. Il ne crée jamais d'état de pointeur : l'hôte passe l'unique instance `useVirtualPointer` qu'il pilote déjà, et le pad transforme les gestes en transitions de cet état.

- Utilisez-le quand l'écran distant est piloté par un pointeur qui BOUGE avec le doigt au lieu d'ÊTRE le doigt (le modèle souris virtuelle, pas le toucher direct).
- C'est une surface de gestes et un siège de boutons, rien de plus : pas de session, pas de transport, pas de trame.
- Ce composant est **Vue uniquement** — la crate Rust n'a pas de surface de saisie distante.

## Importation

```tsx
import { HkVirtualMousePad, useVirtualPadGestures, useVirtualPointer, type VirtualPadGestureOptions } from "@celestia-island/hikari";
```

`HkVirtualMousePad` prend cinq props et un événement :

- `mode` (`"follow"` ou `"planar"`, requis) choisit le modèle d'interaction ;
- `pointer` (un `UseVirtualPointer`, requis) est l'UNIQUE machine d'état de pointeur de l'hôte ;
- `viewport` (un `RemoteViewport`, requis) est l'espace en pixels distants où vit le pointeur ;
- `buttonsTarget` (un `HTMLElement`, facultatif) est l'endroit où se rend le siège à trois boutons d'un pad planar — typiquement un siège de la barre de dock.
- `gestures` ("move" ou "full", par défaut "move") choisit la grammaire de gestes : "move" est la surface de déplacement seul décrite plus haut, "full" ajoute le tap, le maintien, le glissement après maintien et le glisser à la souris ;
- `activity` est émis à chaque pointerdown à l'intérieur de la racine du pad (dans les deux modes), y compris les lobes en ligne ; un siège téléporté par `buttonsTarget` se trouve hors de la racine et ne l'émet jamais.

## Les deux modèles

**follow** compose `HkVirtualCursor` et active son lobe central optionnel : les trois boutons voyagent juste à côté du pointeur, là où le pouce se trouve déjà.

**planar** est en déplacement seul partout : toute la surface glisse le pointeur et les boutons sont exposés par le slot **scopé** `buttons`. Le slot remet à l'hôte `press(mask, down, pointerId?)`, `held` (le masque courant) et `pressed` (les bits que ce pad a pressés) ; `press` passe par le chemin « un détenteur par bit » du pad et n'accepte que `MASK_LEFT` / `MASK_MIDDLE` / `MASK_RIGHT` — tout autre bit est ignoré. Passez `buttonsTarget` — l'élément du siège que l'hôte garde dans sa barre de dock — et le siège y est téléporté ; sans cible les boutons se rendent en ligne et une démo autonome reste utilisable. Un retour à `follow`, une cible vidée ou un élément cible qui quitte le document libère les bits que le pad tient encore : un siège disparu ne peut pas laisser un bouton distant enfoncé. Avec le `pointerId` d'origine, le pointerup/cancel fenêtre du pad libère aussi un bouton d'hôte retiré en pleine pression ; sans lui, cette libération revient à l'hôte.

```tsx
import { MASK_LEFT, type HkVirtualMousePadButtonsSlot } from "@celestia-island/hikari";

// A host button styled through the seat slot:
const seatSlot = (slot: HkVirtualMousePadButtonsSlot) => (
  <button
    type="button"
    aria-pressed={(slot.pressed & MASK_LEFT) !== 0}
    onPointerdown={(event) => slot.press(MASK_LEFT, true, event.pointerId)}
    onPointerup={() => slot.press(MASK_LEFT, false)}
  >
    left
  </button>
);
```

```hikari tsx
import { HkVirtualMousePad, useVirtualPointer } from "@celestia-island/hikari";
import { defineComponent, ref } from "vue";
import type { CSSProperties } from "vue";

export default defineComponent({
  name: "VirtualMousePadDemo",
  setup() {
    const viewport = ref({ width: 1280, height: 720 });
    const readout = ref("no frames yet");
    const pointer = useVirtualPointer(viewport, {
      pointer: (x: number, y: number, buttons: number) => {
        readout.value = `${x}, ${y} · buttons ${buttons}`;
      },
      wheel: () => {},
    });
    const surface: CSSProperties = { position: "relative", height: "280px", border: "1px solid #ccc", borderRadius: "8px", background: "#0d1117" };
    return () => (
      <div>
        <div style={surface}>
          <HkVirtualMousePad mode="follow" pointer={pointer} viewport={viewport.value} />
        </div>
        <p>{readout.value}</p>
      </div>
    );
  },
});
```

L'exemple peint une « surface de session » sans dimensions avec `position: relative` parce que le pad est un overlay absolu : il couvre son bloc conteneur, et c'est cette boîte qui met à l'échelle chaque glissement.

## Gestes du pointeur

`gestures="full"` ajoute la grammaire complète partagée par les pads de bureau distant ; le pad l'implémente avec le composable exporté `useVirtualPadGestures`, qui pilote le même état `useVirtualPointer` :

- un TAP tactile — relâché dans `TAP_MAX_MS` et avec moins de `TAP_MAX_TRAVEL_PX` de déplacement — envoie une paire transitoire de clic GAUCHE via `pointer.click` ;
- un MOUVEMENT tactile qui franchit le seuil de déplacement avant la fin du maintien est le déplacement tactile : il glisse le pointeur sans bit de bouton ;
- un maintien immobile de `LONG_PRESS_MIN_MS` puis relâché envoie une paire transitoire de clic DROIT ;
- un maintien qui bouge après `LONG_PRESS_MIN_MS` devient un glisser au bouton GAUCHE : le pad presse GAUCHE une fois, glisse avec le bit maintenu et le relâche sur pointerup ou pointercancel ;
- un appui principal de souris physique démarre un glisser au bouton GAUCHE immédiatement, et le relâchement d'un bouton secondaire ne l'arrête pas.

La propriété et l'identité suivent la règle « un détenteur par bit » : le reconnaisseur ne presse un bit que si aucune autre surface ne le tient déjà, ne relâche que les bits qu'il a pressés et associe le geste à son `pointerId`, si bien qu'un second doigt ne rejoint ni ne termine jamais le premier glisser. Le blur de fenêtre, un document masqué, `lostpointercapture`, `pointercancel` et un changement de mode de geste relâchent uniquement les bits du reconnaisseur et abandonnent le geste ; un appui sur un bouton reste à ce bouton. L'événement `activity` se déclenche à chaque pointerdown à l'intérieur de la racine du pad dans les deux modes — lobes en ligne inclus, siège téléporté par `buttonsTarget` exclu — pour que l'hôte rende le focus clavier à son canevas.

La signature du composable est `useVirtualPadGestures(host, pointer, enabled, opts?)` : `host` est la ref de l'élément du pad, `pointer` est le `UseVirtualPointer` de l'hôte ou un getter qui le renvoie (résolu au début de chaque geste, donc une prop pointer remplacée est suivie), `enabled` active ou coupe la grammaire, et les seuils optionnels `{ longPressMs, tapMaxMs, travelPx }` valent par défaut les constantes partagées `LONG_PRESS_MIN_MS`, `TAP_MAX_MS` et `TAP_MAX_TRAVEL_PX`. Il renvoie `{ reset() }`, qui abandonne un geste en cours et relâche ses bits.

## Un seul état de pointeur, un seul détenteur par bit

Le pad produit trois sortes de transitions, toutes via le pointeur que l'hôte passe : `state` est lu (position et bits tenus), `nudge` est appelé par un glissement, et `press` par un lobe de bouton. Les sinks de l'hôte voient donc chaque trame — une seconde machine d'état partielle diviserait la vérité, c'est pourquoi le pad prend `pointer` en prop au lieu d'appeler lui-même le composable.

Le pad ne prend jamais un bit qu'une autre surface tient déjà : un appui n'est émis que si l'ensemble `pressedHere` du pad est vide pour ce bit (une autre surface le tient), et un relâchement n'est émis que pour un bit que ce pad a réellement pressé. Le contrat `RemoteButtonActions` côté hôte réunit tous les détenteurs avant d'envoyer une trame — un détenteur par bit.


Le slot `buttons` est **scopé** : `press` passe par le chemin « un détenteur par bit » du pad et alimente le même état de pointeur. Le troisième argument, le `pointerId` d'origine, permet au pointerup/cancel fenêtre du pad de libérer aussi un bouton retiré par l'hôte en pleine pression ; sans lui, cette libération revient à l'hôte. Un changement de mode/cible ou le démontage libère les bits du pad. `press` n'accepte que `MASK_LEFT` / `MASK_MIDDLE` / `MASK_RIGHT` (les autres bits sont ignorés) ; le type de la charge du slot est `HkVirtualMousePadButtonsSlot`, exporté.

```hikari tsx
import { HkVirtualMousePad, useVirtualPointer } from "@celestia-island/hikari";
import { defineComponent, ref } from "vue";
import type { CSSProperties } from "vue";

export default defineComponent({
  name: "PlanarPadDemo",
  setup() {
    const seat = ref<HTMLElement | null>(null);
    const viewport = ref({ width: 1280, height: 720 });
    const readout = ref("no frames yet");
    const pointer = useVirtualPointer(viewport, {
      pointer: (x: number, y: number, buttons: number) => {
        readout.value = `${x}, ${y} · buttons ${buttons}`;
      },
      wheel: () => {},
    });
    const surface: CSSProperties = { position: "relative", height: "260px", border: "1px solid #ccc", borderRadius: "8px", background: "#0d1117" };
    const bar: CSSProperties = { display: "flex", gap: "6px", marginTop: "8px" };
    return () => (
      <div>
        <div style={surface}>
          <HkVirtualMousePad
            mode="planar"
            pointer={pointer}
            viewport={viewport.value}
            buttonsTarget={seat.value}
          />
        </div>
        <div style={bar} ref={seat} />
        <p>{readout.value}</p>
      </div>
    );
  },
});
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `mode` | <code>String as PropType&lt;"follow" &#124; "planar"&gt;</code> | — | ✓ |
| `pointer` | `Object as PropType<UseVirtualPointer>` | — | ✓ |
| `viewport` | `Object as PropType<RemoteViewport>` | — | ✓ |
| `buttonsTarget` | <code>Object as PropType&lt;HTMLElement &#124; null&gt;</code> | `null` | — |
| `gestures` | <code>String as PropType&lt;"move" &#124; "full"&gt;</code> | `"move"` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `activity` | — |

<!-- api:end -->

## Accessibilité

- La racine du pad est un `group` nommé (« Virtual mouse pad »).
- Un glissement est réservé au pointeur, et c'est honnête : les utilisateurs de clavier pilotent le pointeur distant via les contrôles focusables de l'hôte, pas via une surface tactile.
- Les trois boutons de siège sont de vrais boutons avec des noms accessibles localisés, et un bouton tenu expose `data-held`, donc l'état pressé ne dépend pas de la couleur seule.
- En mode `planar`, les boutons sont le siège du dock de l'hôte : leur ordre de focus suit celui du dock, pas celui du pad.

## Composants associés

- [VirtualCursor](./virtual-cursor.md) — le pointeur rendu que le mode follow compose.
- [RemoteInputDock](./remote-input-dock.md) — la barre de dock dont le siège héberge les boutons planars.
- [VirtualKeyboard](./virtual-keyboard.md) — la moitié touches de la même surface de contrôle distant.
