---
title: Curseur virtuel
icon: mouse-pointer-2
component:
  layer: layer3
  group: window-desktop
  order: 150
  vue: HkVirtualCursor
---

# VirtualCursor Curseur virtuel

`HkVirtualCursor` est la moitié rendue d'une souris distante : une surcouche de pointeur qui repose au-dessus de la boîte d'affichage d'un écran distant et dessine le glyphe de pointeur aux coordonnées **distantes** du pointeur, plus deux vraies cibles tactiles — les lobes des boutons gauche et droit — qui permettent de cliquer sur un téléphone sans boutons de souris.

- Recourez-y quand un hôte possède l'état du pointeur (une boucle `useVirtualPointer`, ou l'ancre entière qu'assemble une page de télécommande) et a besoin qu'il soit peint sur la surface distante ; le composant lui-même n'est que de la présentation plus des lobes, et il ne parle jamais à un transport.
- Les coordonnées sont des pourcentages de la fenêtre, si bien que les transformations de letterbox ou de remplissage du canevas sous-jacent portent le glyphe avec les pixels ; les positions arrivent en pixels distants et le mapping appartient au composant.
- Une barre de télécommande entière — pavé de flèches, cran de molette, bascule clavier — c'est l'ancrage, `HkRemoteInputDock` ; cette page ne couvre que la surface du curseur.

## Importation

```tsx
import { HkVirtualCursor, MASK_LEFT, MASK_MIDDLE, MASK_RIGHT } from "@celestia-island/hikari";
import type { RemoteViewport, VirtualCursorSize } from "@celestia-island/hikari";
```

`MASK_LEFT` (`0b001`), `MASK_MIDDLE` (`0b010`) et `MASK_RIGHT` (`0b100`) sont le même masque de bouton que celui du fil distant ; `buttons` prend le masque vivant et `press` rapporte un seul bit qui descend ou remonte.

## Position et le mapping en pourcentage

`x` et `y` sont obligatoires et sont des **pixels distants**, pas des pixels CSS. Le glyphe est placé avec des pourcentages `left` / `top` de la boîte de surcouche :

```text
left% = viewport.width  > 0 ? (x / viewport.width)  * 100 : 0
top%  = viewport.height > 0 ? (y / viewport.height) * 100 : 0
```

Une `viewport` de largeur ou de hauteur nulle réduit les deux à `0%` au lieu de diviser par zéro, donc passez la vraie taille de l'écran distant (`{ width, height }`) et non la boîte de la page. La surcouche elle-même est en `position: absolute; inset: 0` sur ce dans quoi elle est montée, avec `pointer-events: none` — la surface sous le pointeur continue de recevoir ses propres gestes.

```hikari tsx
import { HkVirtualCursor } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  position: "relative",
  width: "320px",
  height: "180px",
  background: "#0b0d12",
  borderRadius: "8px",
};
const viewport = { width: 1280, height: 720 };

export default () => (
  <div style={stage}>
    <HkVirtualCursor x={640} y={360} viewport={viewport} label="Remote pointer" />
  </div>
);
```

Le glyphe pend vers le bas et la droite du point chaud : la feuille dessine une flèche de 18×27 et décale la boîte d'un pixel dans chaque direction, si bien qu'un pointeur exactement au centre de l'écran distant se peint un peu en bas à droite du centre. C'est la forme réelle du pointeur, pas un mauvais placement. La flèche est délibérément d'encre claire fixe avec un contour sombre plutôt que d'encre de thème, parce que la surface distante est sombre dans tous les thèmes d'application — la même doctrine que le terminal, où un canevas distant ne suit pas la palette de la page.

## Les deux lobes et l'état pressé

Les deux lobes sont de vrais éléments bouton (`type="button"`) sous la queue de la flèche — focalisables, pressables et annulables. Un lobe se rend comme tenu (`data-held`) chaque fois que **son bit est posé dans `buttons`**, que cette surface l'ait pressé ou qu'une autre l'ait fait :

```text
leftHeld  = (buttons & MASK_LEFT)  !== 0
rightHeld = (buttons & MASK_RIGHT) !== 0
```

Le masque de l'hôte est donc la seule vérité sur l'*apparence* du curseur. Le style tenu de la coquille repeint le lobe dans l'accent de marque, ce qui est la façon dont un utilisateur voit qu'un glisser est en vol.

```hikari tsx
import { HkVirtualCursor, MASK_LEFT, MASK_RIGHT } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  position: "relative",
  width: "320px",
  height: "180px",
  background: "#0b0d12",
  borderRadius: "8px",
  overflow: "hidden",
};
const viewport = { width: 1280, height: 720 };

export default () => (
  <div style={stage}>
    <HkVirtualCursor
      x={300}
      y={200}
      viewport={viewport}
      buttons={MASK_LEFT | MASK_RIGHT}
      label="Remote pointer, both buttons held"
    />
  </div>
);
```

Les deux lobes se rendent allumés dans l'exemple parce que les deux bits sont dans le masque. Une valeur `buttons` hors limites (un masque périmé, une valeur de fil avec des bits que cette surface ne pose jamais) n'allume rien de plus en silence — seuls les deux bits ci-dessus sont lus ; le bit du milieu n'est jamais consulté ici.

## Propriété des pressions, l'événement et le démontage

Le composant possède exactement une chose de plus que ses props : `pressedHere`, l'ensemble des bits que **cette surface** a posés. La règle est qu'un lobe ne relâche qu'un bouton qu'il a pressé, pour qu'un glisser tenu par une autre surface (le pavé de l'ancrage, un maintien côté hôte) survive à un `pointerleave` ici.

- `lobeDown(mask)` — sans effet si le bit est déjà tenu par quelqu'un d'autre (`(buttons & mask) !== 0 && (pressedHere & mask) === 0`) ; sinon il réclame le bit et émet `press(mask, true)`. Un lobe ne prend jamais le dessus sur un bit qu'un autre détenteur possède : son relâchement ne pourrait pas savoir que l'autre détenteur reste, et une relâche prématurée ferait tomber un glisser en vol.
- `lobeUp(mask)` — sans effet sauf si cette surface possède le bit ; il l'efface alors et émet `press(mask, false)`.

`pointerup`, `pointerleave` et `pointercancel` sur un lobe le relâchent tous, et le `pointerdown` de chaque lobe appelle `preventDefault()` pour que le glisser ou la sélection propre au navigateur ne puisse pas avaler la pression. Au démontage (`onBeforeUnmount`), les deux bits sont relâchés par le même `lobeUp`, pour qu'une bascule de mode ou une session perdue ne puisse jamais laisser un bouton distant verrouillé.

```hikari tsx
import { HkVirtualCursor, MASK_LEFT, MASK_RIGHT } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  position: "relative",
  width: "320px",
  height: "180px",
  background: "#0b0d12",
  borderRadius: "8px",
  overflow: "hidden",
};
const viewport = { width: 1280, height: 720 };
const mask = ref(0);
const log = ref<string[]>([]);

const column: CSSProperties = { display: "grid", gap: "12px" };

export default () => (
  <div style={column}>
    <div style={stage}>
      <HkVirtualCursor
        x={420}
        y={260}
        viewport={viewport}
        buttons={mask.value}
        label="Remote pointer, interactive"
        onPress={(button: number, down: boolean) => {
          mask.value = down ? mask.value | button : mask.value & ~button;
          const name = button === MASK_LEFT ? "left" : button === MASK_RIGHT ? "right" : "other";
          log.value = [...log.value.slice(-3), `${name} ${down ? "down" : "up"}`];
        }}
      />
    </div>
    <p>{log.value.length === 0 ? "Hold a lobe to press that remote button." : log.value.join(" · ")}</p>
  </div>
);
```

L'échantillon est l'interactif : maintenez un lobe et le masque fait l'aller-retour par l'hôte, si bien que le lobe reste allumé pendant le maintien — et un lobe relâché ailleurs sur la page (un `pointerleave` pendant la pression) émet son propre `false`. Relâcher le bit gauche ne touche pas au droit.
<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `x` | `Number` | — | ✓ |
| `y` | `Number` | — | ✓ |
| `viewport` | `Object as PropType<RemoteViewport>` | — | ✓ |
| `buttons` | `Number` | `0` | — |
| `label` | `String` | `""` | — |
| `middle` | `Boolean` | `false` | — |
| `size` | `[String, Number] as PropType<VirtualCursorSize>` | `"md"` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `press` | `number, boolean` |

<!-- api:end -->

## Taille du curseur

`size` règle l'échelle du curseur : « sm », « md » (par défaut), « lg », ou un nombre utilisé comme multiplicateur de la géométrie md (1 = md, donc 1.5 vaut une fois et demie plus grand). La base md est la flèche historique 18×27 sur des lobes 30×24 ; le défaut md ne change aucun pixel rendu.

Le composant n'écrit une propriété personnalisée `--hk-virtual-cursor-scale` sur le glyphe que lorsque l'échelle résolue diffère de md (la feuille de style retombe sur 1), et la flèche comme ses lobes multiplient leurs dimensions, le texte de légende et le rayon des lobes par celle-ci, si bien que le pointeur entier s'échelonne d'un bloc. Un nombre non fini ou non positif retombe sur md au lieu d'écraser le curseur.

## Accessibilité

- Les lobes sont de vrais éléments bouton avec des `aria-label` pris de la table i18n (`hikari::remoteInput.btn.left` / `.right`, avec « left button » / « right button » en repli), si bien qu'ils sont atteignables à la tabulation et annoncés par leur nom. Ce sont les seules parties focalisables de la surface — le glyphe est de la décoration.
- La racine de la surcouche porte `role="presentation"` et `aria-label={label}`. Un rôle de présentation retire le nom de l'arbre d'accessibilité, si bien que le prop `label` ne devient le nom accessible de rien : nommez la chose autour du curseur (la région de l'écran distant) si la surface a besoin d'un nom. Passer `label` est inoffensif mais ne libelle pas la surcouche.
- Le svg de la flèche est `aria-hidden="true"`, et les lobes ne portent aucun texte visible, donc ni l'un ni l'autre n'introduit de bruit.
- Au tactile il n'y a pas de survol : un `pointerleave` se déclenche quand le doigt glisse hors d'un lobe, ce qui relâche le bouton — délibérément, parce qu'un bouton distant verrouillé que l'utilisateur ne peut pas voir est pire qu'un glisser perdu.
- Le démontage relâche les boutons tenus, donc naviguer ailleurs ne laisse jamais le distant coincé en plein glisser.

## Composants associés

- [ImagePreview](./image-preview.md) — la tuile d'image résistante au chargement, quand ce qui repose sous le curseur est une seule image plutôt qu'un écran distant entier.
