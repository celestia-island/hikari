---
title: Ancrage de saisie distante
icon: gamepad-2
component:
  layer: layer3
  group: window-desktop
  order: 140
  vue: HkRemoteInputDock
---

# RemoteInputDock Ancrage de saisie distante

`HkRemoteInputDock` est le cadran de télécommande : un bouton flottant épinglé dans un coin au-dessus d'une surface de session distante qui s'étend en carte de contrôle d'entrée distante — une bascule de mode de pointeur (contact direct ou souris virtuelle), un pavé de boutons de maintien gauche / milieu / droit, des tapes molette haut et molette bas, et un slot pour les contrôles de vue propres à l'hôte.

C'est la réponse téléphone-et-bureau à une seule interaction : maintenir un bouton du pavé d'un pouce pendant que l'autre travaille le canevas. L'ancrage ne possède aucun état de pointeur et aucun transport — elle rapporte les bits de bouton et les crans de molette dans un objet `actions` que fournit l'hôte, et c'est l'hôte qui décide de leur sens.

- Recourez-y chaque fois que la surface sous l'ancrage est un écran distant piloté par une session : un bureau distant, une console de nœud, un panneau média avec un pointeur.
- L'ancrage est une surface de contrôle, pas une session : rien ici n'ouvre de connexion ni ne rend une image.
- Ce composant est **Vue uniquement** — la crate Rust n'a aucune surface d'entrée distante.
- Le même composant porte une SECONDE forme, la barre de dock : passez `items` et le cadran flottant devient une rangée de sièges d'icônes en bas, chacun ouvrant un popover ancré dont le contenu est un slot nommé. Passez `collapsed` et l'une ou l'autre forme se replie en une fine poignée au bord inférieur de l'hôte — l'état d'une session distante retenue.

## Importation

```tsx
import {
  HkRemoteInputDock,
  MASK_LEFT,
  MASK_MIDDLE,
  MASK_RIGHT,
  type RemoteButtonActions,
} from "@celestia-island/hikari";
```

`HkRemoteInputDock` prend huit props et trois v-models :

- `mode` (`"direct"` ou `"virtual"`, `"direct"` par défaut) est `v-model:mode` — le composant émet `update:mode` et ne le change jamais lui-même ;
- `actions` (`RemoteButtonActions | null`, `null` par défaut) est la fermeture de transport de l'hôte. Quand elle est absente, le pavé se rend **désactivé** ;
- `hidden` (`false` par défaut) cache tout le cadran, par exemple quand il n'y a aucune session vivante.
- `items` (`HkRemoteDockItem[]`, `[]` par défaut) est la liste des sièges de la barre de dock. Une liste vide garde la forme cadran, donc un consommateur existant n'est pas touché ;
- `collapsed` (`false` par défaut) est `v-model:collapsed` — l'état replié. Se déployer depuis la poignée émet `false` ; Escape ou un pointerdown extérieur émet `true` ;
- `sheetOnMobile` (`false` par défaut) est transmis au `HkPopover` de chaque siège : sur les largeurs mobiles (<768px), le panneau ouvert du siège s'ancre en feuille inférieure — voile cliquable, panneau `aria-modal`, bande de titre avec fermeture — au lieu du popover ancré. Les largeurs de bureau et la carte du cadran v1 restent inchangées.
- `open` (`undefined` par défaut) est `v-model:open` — la clé du siège ouvert appartenant à l'hôte. Omis, le dock garde son état interne de siège ouvert unique ; fourni (y compris `null`), le dock suit la prop et les actions utilisateur émettent `update:open` au lieu de muter, si bien qu'un hôte peut ouvrir automatiquement un siège comme le clavier à la connexion ;
- `popPadding` (`undefined` par défaut) transmet un palier de marge intérieure partagé au `HkPopover` (`padding`) de chaque siège. Non défini, il conserve exactement l'inset propre du popover ; n'importe quel palier `HkPad` (`"none"`, `"xs"`, `"sm"`, `"md"`, `"lg"`) donne au corps du panneau ce cadre de contenu standard sans surcharge CSS de l'hôte.

Le slot par défaut, ce sont les contrôles de vue propres à l'hôte (ajuster / remplir, un verrouillage en paysage), rendus comme une rangée dans la carte sous le pavé — et, dans la forme barre de dock, comme le siège de tête de la barre.

## Le contrat de transport

`RemoteButtonActions` a exactement deux méthodes, et les deux sont délibérément naïves :

- `setButtons(padHeldMask)` reçoit les **bits tenus par le pavé lui-même** — le masque absolu de ce que le pavé tient maintenant — à chaque transition. Ce n'est *pas* l'ensemble global des boutons pressés. Un hôte doit l'unir avec tout autre détenteur (l'état tenu propre à un pointeur virtuel, le maintien d'une autre surface) avant d'envoyer une image sur le fil ; le transmettre tel quel relâche le bit d'un détenteur cohabitant.
- `wheel(units)` reçoit des crans verticaux à la position de pointeur courante de l'hôte ; positif défile vers le haut, en s'éloignant de l'opérateur.

La convention de masque est le masque d'interface que parle déjà le canevas de la console de nœud : bit 0 gauche, bit 1 **milieu**, bit 2 droite — exportés comme `MASK_LEFT` / `MASK_MIDDLE` / `MASK_RIGHT`. Ce n'est délibérément *pas* le masque VNC (où le bit 1 est la droite) ; un hôte qui chevauche un transport de forme VNC remappe à sa propre frontière.

```hikari tsx
import { HkRemoteInputDock, MASK_LEFT, MASK_MIDDLE, MASK_RIGHT, type RemoteButtonActions } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const wire = ref("idle");
const actions: RemoteButtonActions = {
  setButtons: (mask: number) => {
    const held = [MASK_LEFT, MASK_MIDDLE, MASK_RIGHT].filter((bit) => (mask & bit) !== 0).length;
    wire.value = `${held} button(s) held (mask ${mask})`;
  },
  wheel: (units: number) => { wire.value = `wheel ${units > 0 ? "up" : "down"}`; },
};

const surface: CSSProperties = { position: "relative", height: "280px", border: "1px solid #ccc", borderRadius: "8px", background: "#0d1117" };

export default () => (
  <div style={surface}>
    <p style={{ color: "#e6edf3", margin: "12px" }}>{wire.value}</p>
    <HkRemoteInputDock actions={actions} />
  </div>
);
```

L'exemple peint une « surface de session » sombre et délibérément sans dimensions parce que l'ancre se positionne en `absolute` par rapport à son bloc conteneur : c'est la boîte en `position: relative` à laquelle elle s'ancre, et sans une telle boîte elle s'envolerait vers le plus proche ancêtre positionné.

## Sémantique du maintien : le pavé, la molette et la fermeture

Les trois boutons du pavé ne répondent qu'au pointeur : `pointerdown` presse, et `pointerup`, `pointerleave` et `pointercancel` relâchent tous. Chaque transition envoie le masque tenu courant du pavé par `setButtons`, si bien qu'un déplacement hors du bouton le relâche — le distant ne garde jamais un bouton verrouillé parce que le pointeur a quitté l'élément.

Maintenir une touche du pavé garde la carte ouverte : la fermeture sur `pointerdown` extérieur **s'efface** tant qu'un bit du pavé est tenu. C'est le flux téléphone emblématique — un pouce maintient, l'autre travaille le canevas — et c'est pourquoi la fermeture n'est pas un simple gestionnaire de `click` extérieur.

Chaque chemin de démontage force la relâche : Échap, le passage de `hidden` à vrai alors que la carte est ouverte, et le démontage mettent tous les bits tenus à zéro et envoient `setButtons(0)`. Un bouton retiré ne peut donc jamais laisser le distant verrouillé. L'objet `actions` qui disparaît en plein geste (une session perdue) relâche aussi, parce que le pavé désactivé avalerait sinon le `pointerup` qui termine le maintien.

Les boutons de molette sont des clics ordinaires : `↑` envoie `wheel(1)` et `↓` envoie `wheel(-1)`.

```hikari tsx
import { HkRemoteInputDock, type RemoteButtonActions } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const live = ref(true);
const log = ref<string[]>([]);
const actions = ref<RemoteButtonActions | null>({
  setButtons: (mask: number) => { log.value = [...log.value, `buttons ${mask}`]; },
  wheel: (units: number) => { log.value = [...log.value, `wheel ${units}`]; },
});

const surface: CSSProperties = { position: "relative", height: "300px", border: "1px solid #ccc", borderRadius: "8px", background: "#0d1117" };

export default () => (
  <div style={surface}>
    <button type="button" style={{ margin: "12px" }} onClick={() => { live.value = !live.value; actions.value = live.value ? actions.value : null; }}>
      {live.value ? "drop the session" : "restore the session"}
    </button>
    <p style={{ color: "#e6edf3", margin: "12px" }}>{log.value.join(" · ") || "nothing wired yet"}</p>
    <HkRemoteInputDock actions={actions.value} />
  </div>
);
```

Perdre la session met `actions` à null ; le pavé passe en désactivé et tout maintien est relâché avec un `buttons 0` final dans le journal. C'est le chemin d'échec de session vivante, rendu visible.

## Modes, le cadran caché et le slot d'hôte

La bascule de mode est un vrai `radiogroup` : deux boutons avec `role="radio"`, `aria-checked`, un tabindex mobile (seul l'actif est une étape de tabulation) et une gestion des flèches — Gauche et Droite basculent entre les deux modes et appellent `update:mode`. Le composant ne stocke jamais le choix, donc le `v-model` de l'hôte est la vérité.

`hidden` ne rend rien du tout (le composant renvoie `null`), et le basculer à vrai alors que la carte est ouverte ferme d'abord la carte — en relâchant chaque bit tenu et en désarmant les écouteurs de document, pour qu'un ancrage invisible ne puisse pas continuer d'avaler Échap pour toute l'application.

Les écouteurs d'`Escape` et de `pointerdown` extérieur sont sur `document` en phase de **capture**, ce qui permet à l'ancrage de se fermer avant qu'un ancêtre modal ne réagisse ; Échap appelle `preventDefault` et `stopPropagation` tant que l'ancrage est ouverte et non cachée.

Le slot par défaut se rend dans la rangée propre à la carte, sous le pavé — la place pour ajuster / remplir, un verrouillage en paysage ou tout autre contrôle de vue que la surface propriétaire ajoute.

```hikari tsx
import { HkRemoteInputDock, type RemoteButtonActions } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const mode = ref<"direct" | "virtual">("direct");
const actions: RemoteButtonActions = { setButtons: () => {}, wheel: () => {} };
const surface: CSSProperties = { position: "relative", height: "300px", border: "1px solid #ccc", borderRadius: "8px", background: "#0d1117" };

export default () => (
  <div style={surface}>
    <p style={{ color: "#e6edf3", margin: "12px" }}>mode: {mode.value}</p>
    <HkRemoteInputDock
      actions={actions}
      mode={mode.value}
      onUpdate:mode={(next: "direct" | "virtual") => { mode.value = next; }}
    >
      <button type="button" style={{ fontSize: "12px" }}>Fit</button>
    </HkRemoteInputDock>
  </div>
);
```

## La barre de dock (`items`) et la poignée repliée (`collapsed`)

Les sièges de la barre de dock sont le vocabulaire de l'hôte — le dock sait COMMENT être un dock et rien de ce que fait un siège :

- `key` — l'identité stable du siège ;
- `icon` — un composant (lucide-vue-next fournit la panoplie) ;
- `label` — le nom accessible du siège et le titre de son popover (l'hôte le localise) ;
- `disabled` — facultatif ; le siège ne peut pas ouvrir son popover ;
- `popover` — le NOM DU SLOT que le dock rend dans le popover de ce siège.
- `active` — facultatif ; surlignage sélectionné persistant (le siège ouvert compte aussi comme actif) ;
- `badge` — badge de comptage en coin facultatif `{ count, max?, label? }` rendu via `HkCornerBadge` ; décoratif sauf si l'hôte fournit `label`.

Le dock rend un `HkPopover` par siège, ancré au-dessus du bouton (`placement="top"`), et n'en garde qu'un ouvert à la fois. Le composant n'embarque aucun panneau : sélecteur de mode, historique du presse-papiers, navigateur de fichiers — chaque panneau est du contenu d'hôte, et le motif maison pour un sélecteur de mode dans l'un de ces popovers est `HkTabs variant="segmented"` (un radiogroup segmenté), jamais un nouveau contrôle.
Chaque siège est un `HkIconButton` enveloppé dans le `HkTooltip` standard dont le texte est le `label` du siège, et le cadran v1 porte la même infobulle comme nom accessible. Le contenu du panneau ouvert est borné à l'intérieur du popover (`max-height: min(60dvh, 32rem)`, `overflow-y: auto`, `overscroll-behavior: contain`), de sorte qu'un panneau haut — le clavier virtuel avec ses zones supplémentaires, un long historique — défile en interne au lieu de déborder sur l'écran ; le panneau de `HkPopover` lui-même reste intact pour les autres consommateurs.

`collapsed` replie l'une ou l'autre forme en une bande d'environ 6px au bord inférieur de l'hôte, sur toute sa largeur, étiquetée « Show remote tools ». Presser cette bande (souris, stylet ou toucher indifféremment) déploie le dock et émet `update:collapsed(false)` ; la survoler ne fait qu'éclaircir la barre (la barre des tâches de la machine distante partage ce bord, donc une ouverture au survol masquerait l'image) ; Escape ou un pointerdown extérieur replie la prise et émet `update:collapsed(true)`. Un dock replié ne se déploie jamais sur une interaction sans rapport — c'est la poignée qui l'ouvre ; le focus clavier sur la poignée est le second ouvreur documenté et déplace le focus vers le premier contrôle. Le dock n'avale Escape que lorsque la touche vise le dock ou son panneau de siège ouvert ; une touche pressée ailleurs continue sa route, donc une prise ne vole jamais Escape au distant focalisé.

L'exemple ci-dessous est la nouvelle forme de bout en bout : deux sièges avec leur panneau en slot, et une poignée repliée que le lecteur peut déployer.

```hikari tsx
import { HkRemoteInputDock, type HkRemoteDockItem } from "@celestia-island/hikari";
import { Keyboard, Mouse } from "lucide-vue-next";
import { h, ref } from "vue";
import type { CSSProperties } from "vue";

const items: HkRemoteDockItem[] = [
  { key: "keyboard", icon: Keyboard, label: "Keyboard", popover: "keyboard-panel" },
  { key: "pointer", icon: Mouse, label: "Pointer", popover: "pointer-panel" },
];
const collapsed = ref(true);
const panel: CSSProperties = { display: "grid", gap: "6px", fontSize: "12px" };
const surface: CSSProperties = { position: "relative", height: "260px", border: "1px solid #ccc", borderRadius: "8px", background: "#0d1117" };

export default () => (
  <div style={surface}>
    {h(
      HkRemoteInputDock,
      {
        items,
        collapsed: collapsed.value,
        "onUpdate:collapsed": (next: boolean) => { collapsed.value = next; },
      },
      {
        "keyboard-panel": () => h("div", { style: panel }, "keyboard panel"),
        "pointer-panel": () => h("div", { style: panel }, "pointer panel"),
      },
    )}
  </div>
);
```
<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `mode` | <code>String as PropType&lt;"direct" &#124; "virtual"&gt;</code> | `"direct"` | — |
| `actions` | <code>Object as PropType&lt;RemoteButtonActions &#124; null&gt;</code> | `null` | — |
| `hidden` | `Boolean` | `false` | — |
| `items` | `Array as PropType<HkRemoteDockItem[]>` | `() => []` | — |
| `collapsed` | `Boolean` | `false` | — |
| `sheetOnMobile` | `Boolean` | `false` | — |
| `open` | <code>String as PropType&lt;string &#124; null&gt;</code> | `undefined` | — |
| `popPadding` | `String as PropType<HkPad>` | `undefined` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:mode` | <code>"direct" &#124; "virtual"</code> |
| `update:collapsed` | `boolean` |
| `update:open` | <code>string &#124; null</code> |

<!-- api:end -->

## L'état d'un siège : active, badge et l'open contrôlé

`active` marque un siège comme sélectionné de façon persistante, et la variante primaire du siège suit ce drapeau ou un popover ouvert — un siège est actif tant que son panneau est ouvert et garde le surlignage après sa fermeture lorsque l'hôte pose `active`. Un siège actif rend `data-active="true"` et `aria-current="true"`, car le siège ouvre un panneau et la sémantique de destination courante convient.

`badge` rend une marque de comptage en coin standard via la primitive `HkCornerBadge` : la marque plafonne à `max` (« 9+ ») et disparaît à zéro. Elle reste décorative (aria-hidden) sauf si l'hôte fournit `label`, qui nomme le comptage pour les technologies d'assistance.

`open` est `v-model:open` : omis, le dock garde son état interne de siège ouvert unique, tandis qu'un `open` lié suit la prop et les appuis sur les sièges, Escape et la fermeture extérieure émettent `update:open` (une fermeture émet `null`). `popPadding` transmet un palier de marge intérieure partagé (`none`, `xs`, `sm`, `md`, `lg`) à chaque popover de siège, et sur les largeurs téléphone (<768px) la barre tient sur une ligne avec des sièges compacts de 32px, un défilement horizontal et une barre de défilement masquée.

## Accessibilité

- Le cadran est un `<button>` avec `aria-expanded` et le nom accessible « Remote input ». Les boutons de mode ne portent que `aria-checked` (le contrat `role="radio"`), donc le nom du mode choisi atteint les technologies d'assistance par le radiogroup (« Pointer mode »), pas par une ligne de statut séparée.
- Le radiogroup de mode annonce un comportement aux flèches Gauche / Droite mais n'implémente ni Début / Fin ni de gestion de touche au-delà de la bascule ; les deux touches se contentent de basculer le mode courant.
- Les boutons du pavé ne répondent **qu'au pointeur** : ils réagissent à `pointerdown` / `pointerup`, pas à un `click` ni à une pression clavier. Un utilisateur au clavier peut les focaliser (ce sont de vrais boutons) mais l'activation ne fait rien, ce qui est une limite honnête d'un geste de maintien plutôt qu'un oubli. Les boutons de molette, en revanche, sont des gestionnaires `onClick` ordinaires et fonctionnent au clavier.
- Le pavé et le groupe de mode sont deux `group` libellés dans la carte, si bien que la carte annonce « Remote input controls » et ses deux groupes avec leurs propres noms.
- Quand `actions` est absent, les boutons du pavé sont `disabled`, ce qui les retire de l'ordre de tabulation et les annonce comme indisponibles — l'ancrage n'a pas seulement l'air inerte.
- Chaque siège à icône et le cadran sont enveloppés dans le `HkTooltip` standard (le modèle `HkIconButtonGroup`), si bien que le `label` accessible du siège est aussi son infobulle au survol ; le `aria-label` propre au siège reste le nom accessible.
- Échap ferme la carte et appelle `preventDefault` + `stopPropagation` tant que l'écouteur d'arrière-plan est armé ; une ancre cachée n'avale rien. Le chemin de focus est celui du navigateur par défaut : rien n'est piégé et rien n'est restauré.
- L'ancrage est en `position: absolute` avec un z-index de 3, au-dessus de la surface de session et au-dessus du curseur virtuel — c'est de l'habillage par-dessus la surface, donc elle prend les événements de pointeur qui, sinon, piloteraient la session sous sa propre zone.

## Composants associés

- [DockBar](./dock-bar.md) — la barre d'outils flottante générale d'une surface de session, quand les contrôles ne sont pas un pavé d'entrée distante.
- [VirtualKeyboard](./virtual-keyboard.md) — le clavier à l'écran qu'un siège de dock ouvre généralement dans son popover.
- [VirtualMousePad](./virtual-mouse-pad.md) — la surface pointeur dont les boutons planars se posent dans cette barre.
- [Fab](./fab.md) — la grammaire de bouton d'action flottant que suit le cadran de cette ancre.
