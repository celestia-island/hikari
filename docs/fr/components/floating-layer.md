---
title: FloatingLayer Couche flottante
icon: picture-in-picture
component:
  layer: layer2
  group: popovers
  order: 140
  vue: HkFloatingLayer
  rust: FloatingLayer
---

# FloatingLayer Couche flottante

`HkFloatingLayer` est de l'habillage fixé à la fenêtre qui survit à la pile de fenêtres : un coin de l'écran (un pavé d'actions rapides, un cadran de date détaché) qui reste atteignable quand un dialogue modal ou un tiroir s'ouvre par-dessus la page. Il ne possède aucune interaction propre — c'est une bande positionnée et transparente au pointeur — et tout ce qui est dedans est le slot de l'hôte.

- Recourez-y pour de l'**habillage qui appartient à la page, pas à une fenêtre** : le pavé d'actions rapides de la coquille, un cadran détaché d'un dialogue modal, tout ce qui doit survivre à « quelqu'un a ouvert un dialogue ». Les actions de pied propres à un dialogue appartiennent au dialogue ; un bouton à icône dans une barre d'outils est un [IconButton](./icon-button.md).
- C'est le bas de la pile de cette vague : [Popover](./popover.md) et [Tooltip](./tooltip.md) sont des surfaces ancrées qui ont besoin d'un déclencheur, tandis que cette couche n'a besoin que d'un coin. Aucun des deux n'est bâti par-dessus — le vocabulaire partagé est l'idée de *bande* (voir la section ci-dessous), pas l'héritage.
- Côté Vue, [Fab](./fab.md) la consomme directement : `layer="top"` enveloppe le bouton dans un `HkFloatingLayer` et lui transmet les props de coin et de décalage. Le `Fab` Rust n'a pas encore une telle variante.

## Importation

```tsx
import { HkFloatingLayer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FloatingLayer, FloatingCorner, FloatingLayerEdges,
                                   // floating_layer_geometry, floating_layer_visible, floating_layer_style
use hikari_components::prelude::*; // FloatingLayerProps, VNode, Element, rsx!
```

La forme Rust est `FloatingLayer(FloatingLayerProps { … })`. Son contenu est le champ `children: Element` — le miroir du slot par défaut. Dans `rsx!`, chaque prop peut être omise : `open` vaut **`true`** par défaut (cette surface est de l'habillage, montré sauf si l'hôte le cache), `corner` bas à droite, les deux décalages et `z_index` « non écrits », et `aria_label` `""`.

## Géométrie : c'est la feuille qui possède le calcul des coins

Le coin est un attribut `data-corner` sur `div.hk-floating-layer`, plus les propriétés personnalisées facultatives `--hk-float-offset-x` / `--hk-float-offset-y`. Les retraits eux-mêmes (`max(var(--space-14), env(safe-area-inset-*))` plus le décalage de l'hôte) vivent dans la feuille de style — les deux moteurs d'exécution compilent le **même** `HkFloatingLayer.scss` vendu, donc un coin se résout à l'identique. L'aide Rust `floating_layer_geometry(corner)` énonce ce contrat sans le redériver : quel bord de fenêtre chaque axe épingle, et contre quelle variable de zone de sécurité son retrait prend le maximum.

La couche elle-même est transparente aux gestes (`pointer-events: none` sur la feuille) ; les widgets dedans attrapent leurs propres pointeurs. La règle `> .hk-fab { position: static }` de la feuille signifie qu'un fab flotté confie son ancrage à la fenêtre à cette couche, ce sur quoi `HkFab layer="top"` s'appuie exactement.

```hikari tsx
import { HkFloatingLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  position: "relative",
  height: "220px",
  border: "1px dashed #a1a1aa",
  borderRadius: "8px",
};

export default () => (
  <div style={stage}>
    <HkFloatingLayer ariaLabel="Page tools" offsetX="12px" offsetY="12px">
      <button type="button">Edit</button>
    </HkFloatingLayer>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "border:1px dashed #a1a1aa;border-radius:8px;height:220px",
        FloatingLayer {
            aria_label: "Page tools".to_string(),
            offset_x: Some("12px".to_string()),
            offset_y: Some("12px".to_string()),
            children: rsx! {
                button { "type": "button", "Edit" }
            },
        }
    }
}
```

Les deux cartes déclarent la même couche ; *où* elle atterrit diffère par construction. La carte TSX la téléporte dans `<body>` et l'épingle à la fenêtre vivante, si bien qu'elle échappe entièrement à la scène en pointillés. La carte Rust garde le contrat DOM exact — `div.hk-floating-layer[data-corner="bottom-right"]` portant `role="group"` et `aria-label="Page tools"`, avec `--hk-float-offset-x:12px;--hk-float-offset-y:12px` en ligne — mais rend **sur place**, si bien que c'est la boîte propre de la scène en pointillés qui la rogne dans la capture.

> **Manque Rust — pas de Teleport.** Vue téléporte dans `document.body`, donc aucun ancêtre transformé ou `contain`é ne peut réancrer ou rogner la couche fixe. La forme Rust n'a pas de jointure Teleport : elle rend là où elle est écrite et laisse le `position: fixed` de la feuille faire le travail. Gardez-la hors des ancêtres transformés (le même écart que documentent les miroirs `Modal` et `Drawer`).

## La bande : z, effacement et les quatre coins

En Vue, le `z-index` de la couche vient du gestionnaire de popups vivant : elle s'enregistre comme genre `"tooltip"` — non bloquante, sans titre, sans verrou de défilement, sans canal de fermeture extérieure — si bien que la bande se dérive du registre plutôt que d'une constante magique, et deux couches dans un même coin s'empilent dans l'ordre d'ouverture. Dans cette bande, une infobulle enregistrée plus tard se peint au-dessus de cet habillage ; la bibliothèque ne « corrige » pas cela par un z magique, et le code le dit.

La forme Rust n'a pas de gestionnaire. Trois conséquences, chacune une différence voulue :

- `z_index` est la surcharge de bande. Absent, la feuille garde son repli `var(--hk-overlay-z-popup, 200)` ; posé, il est écrit comme `--hk-float-z`.
- `yield_to_windows` lit un drapeau **possédé par l'hôte** : Vue demande au gestionnaire `hasLiveWindow`, le miroir prend `windows_open` de l'hôte et filtre par la fonction pure `floating_layer_visible(open, yield_to_windows, windows_open)` — `open && !(yield && windows_open)`.
- Une couche cachée ou effacée ne rend **rien du tout** (`empty_vnode()`), exactement le `return null` de Vue.

```hikari tsx
import { HkFloatingLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { position: "relative", height: "200px" };

export default () => (
  <div style={stage}>
    <HkFloatingLayer ariaLabel="Top-left tools" corner="top-left">
      <button type="button">Align</button>
    </HkFloatingLayer>
    <HkFloatingLayer ariaLabel="Bottom-left tools" corner="bottom-left" yieldToWindows>
      <button type="button">Zoom</button>
    </HkFloatingLayer>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        div { style: "border:1px dashed #a1a1aa;width:180px;height:160px",
            FloatingLayer {
                aria_label: "Top-left tools".to_string(),
                corner: FloatingCorner::TopLeft,
                children: rsx! {
                    button { "type": "button", "Align" }
                },
            }
        }
        div { style: "border:1px dashed #a1a1aa;width:180px;height:160px",
            FloatingLayer {
                aria_label: "Bottom-left tools".to_string(),
                corner: FloatingCorner::BottomLeft,
                z_index: Some(1200),
                children: rsx! {
                    button { "type": "button", "Zoom" }
                },
            }
        }
    }
}
```

Les deux cartes sont les mêmes deux coins. La carte Rust passe `z_index: Some(1200)` parce qu'un hôte sans gestionnaire de popups est celui qui décide de la bande ; la carte TSX laisse cela au registre. Seul le moteur d'exécution Vue sait si une fenêtre est ouverte, donc `yieldToWindows` ne peut être montré dans aucune des deux cartes statiques : la carte TSX démarre visible et s'efface au moment où un dialogue modal s'ouvre ; la carte Rust passerait `yield_to_windows: true, windows_open: true` pour ne peindre *rien* — un état qu'une capture ne peut rendre signifiant, et c'est pourquoi il n'est pas l'un des exemples.

`[D]` Vue enregistre la couche auprès du gestionnaire de popups sous le **genre `"tooltip"`**, c'est-à-dire la même bande qu'une bulle de survol. Elle place aussi la couche dans `readHkRuntime("popupManager")`. Le miroir Rust ne s'enregistre nulle part — c'est l'hôte qui possède la bande (`z_index`) et toute liste de débogage doit énumérer la couche elle-même.

> **Note de source (Rust).** `FloatingLayerProps::children` est un champ obligatoire sans défaut, donc chaque site d'appel Rust doit écrire `children:` (les deux exemples ci-dessus le font). Rien n'est caché par cela — `Popover` et `Tooltip` déclarent les leurs de la même façon.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `open` | `Boolean` | `true` | — |
| `corner` | `String as PropType<FloatCorner>` | `"bottom-right"` | — |
| `offsetX` | `String` | `undefined` | — |
| `offsetY` | `String` | `undefined` | — |
| `ariaLabel` | `String` | `""` | — |
| `yieldToWindows` | `Boolean` | `false` | — |

### Rust

**Propriétés** — `FloatingLayer`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `open` | `bool` | `true` | Controlled open state (Vue: `open`, default TRUE — this surface is chrome that is shown unless the host hides it). |
| `corner` | `FloatingCorner` | `FloatingCorner::BottomRight` | — |
| `offset_x` | `Option<String>` | `None` | `--hk-float-offset-x` (Vue: `offsetX`, any CSS length; unset = 0). |
| `offset_y` | `Option<String>` | `None` | `--hk-float-offset-y` (Vue: `offsetY`, any CSS length; unset = 0). |
| `aria_label` | `String` | `""` | Accessible group name for the chrome (Vue: `ariaLabel`); empty drops both `role` and `aria-label`, like Vue's `undefined`. |
| `yield_to_windows` | `bool` | `false` | Yield the screen while any window is open (Vue: `yieldToWindows`). |
| `windows_open` | `bool` | `false` | HOST-OWNED "a window / dialog is open" flag (Vue: the popup manager's live window registry, which this release does not have). |
| `z_index` | `Option<i32>` | `None` | `--hk-float-z` band override (Vue: the manager's tooltip band; unset keeps the sheet fallback `var(--hk-overlay-z-popup, 200)`). |
| `children` | `Element` | `(empty)` | The chrome widgets (Vue: the default slot). |

<!-- api:end -->

## Accessibilité

- `ariaLabel` est toute l'identité accessible de la couche : une valeur non vide émet `role="group"` **et** `aria-label` sur le div d'enveloppe ; une valeur vide (le défaut) n'émet ni l'un ni l'autre. Nommez toujours une couche qui contient plus d'un contrôle ; une couche purement décorative doit rester sans nom.
- L'enveloppe est en `pointer-events: none`, donc elle n'intercepte jamais un clic visant la page derrière. Cela signifie aussi qu'un widget dedans n'est atteignable que par sa propre zone de clic — ne comptez pas sur la voie autour.
- **Tant qu'un dialogue modal est ouvert, cet habillage reste atteignable au pointeur mais pas au clavier** (Vue) : le piège de focus du dialogue modal possède la tabulation. C'est le compromis permanent de l'habillage flottant, et un relais de focus est explicitement hors périmètre dans la source Vue. Si la page a besoin que le cadran soit opérable sous un dialogue modal, c'est le dialogue modal — pas la couche — qui doit l'exposer. La couche Rust n'a aucune gestion du focus du tout, donc son hôte possède l'ordre de tabulation dans les deux cas.
- Quand `yieldToWindows` est actif, une couche qui disparaît pendant qu'une fenêtre est ouverte emporte ses contrôles hors de l'ordre de tabulation avec elle. Toute action qui devient inatteignable ainsi doit aussi être atteignable depuis l'intérieur de la fenêtre — dites-le dans l'interface de la fenêtre elle-même, pas dans la couche.
- `[D]` Vue enregistre la couche auprès du gestionnaire de popups comme entrée de la *bande infobulle*, ce qui la place aussi dans `readHkRuntime("popupManager")`. Le miroir Rust ne s'enregistre nulle part ; un hôte qui liste les surfaces ouvertes pour le débogage doit lister celle-ci lui-même.
- `[D]` La couche Vue **garde** son emplacement de bande tant qu'elle est effacée et ne le relâche que sur `open: false` ; `hasLiveWindow` est consulté au rendu. Le miroir Rust n'a aucun emplacement à garder — `floating_layer_visible(open, yield_to_windows, windows_open)` est un prédicat pur que l'hôte peut appeler n'importe où, y compris hors du composant, pour poser la même question.

## Composants associés

- [Fab](./fab.md) — le bouton qui consomme cette couche par `layer="top"` côté Vue.
- [Modal](./modal.md) — la fenêtre que cette couche est conçue pour survivre.
- [Drawer](./drawer.md) — le même problème sur un bord latéral ; il ne flotte pas au-dessus de la pile.
- [Popover](./popover.md) — une surface ancrée, pour un contenu qui appartient à un déclencheur plutôt qu'à la page.
