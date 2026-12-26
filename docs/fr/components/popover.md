---
title: Popover
icon: speech
component:
  layer: layer2
  group: popovers
  order: 110
  vue: HkPopover
  rust: Popover
---

# Popover Popover

`HkPopover` est la surface ancrée générale de la bibliothèque : un panneau épinglé à un déclencheur, téléporté hors du flux du DOM, sur l'un des douze placements, avec un arrière-plan de page assombri derrière sur le bureau et une forme de feuille basse sur téléphone. Il possède la surface et rien d'autre — le contenu est le slot de l'hôte — si bien que c'est la brique avec laquelle se construit toute interaction « ouvrir quelque chose à côté de ce contrôle ».

- Recourez-y quand un contenu appartient à un déclencheur et doit pouvoir être écarté : un panneau de filtres depuis un bouton d'en-tête, une carte de détail depuis une ligne, un formulaire compact depuis un verbe de barre d'outils. Pour une indication au survol, utilisez [Tooltip](./tooltip.md) — une bulle qui ne peut pas contenir de contrôles ; pour une liste de choix, [SelectPanel](./select-panel.md) ou [PopupSelect](./popup-select.md).
- **C'est la charnière du groupe.** [PopupSelect](./popup-select.md) le monte pour sa couche de liste (le miroir Rust rend littéralement un `Popover` imbriqué) ; [Tooltip](./tooltip.md) est son frère léger sur les mêmes bandes du gestionnaire de popups ; [ContextMenuProvider](./context-menu-provider.md) et [SelectPanel](./select-panel.md) empruntent la *grammaire de surface* de la famille (le canevas `.hk-select-popout*` et la géométrie `position: fixed` en ligne) plutôt que ce composant. [FloatingLayer](./floating-layer.md) et [AmbientLayer](./ambient-layer.md) sont les deux bandes toujours actives, pas des surfaces ancrées.
- Le déclencheur est celui de l'hôte : ce composant ne rend jamais de bouton, ne se bascule jamais lui-même et ne décide jamais quand s'ouvrir. `modelValue` / `open` est contrôlé des deux côtés.

## Importation

```tsx
import { HkPopover } from "@celestia-island/hikari";
import type { PopupPlacement } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Popover, PopoverPlacement, PopoverSide, PopoverAlign,
                                   // PopoverAnchorRect, popover_position_style,
                                   // anchor_rect_from_element_id, popover_shields
use hikari_components::prelude::*; // PopoverProps, rsx!, VNode, EventHandler
```

La forme Rust est `Popover(PopoverProps { … })` ; le contenu est le champ `children: Element`. Dans `rsx!`, le contenu du panneau peut s'écrire **directement** comme enfants du composant (c'est le miroir du slot par défaut), et chaque prop peut être omise — sauf `open`, qui vaut `false` par défaut, si bien qu'un popover fermé ne rend rien du tout. Dans les valeurs par défaut de Rust, `backdrop` vaut `true` et `placement` vaut `bottom`.

> **Le défaut Rust de `open` est `false` ; celui de Vue est un prop obligatoire.** Vue rend `modelValue` `required: true`, donc il n'y a pas d'« état par défaut » sur lequel diverger là-bas — la divergence ne mord que sur un hôte Rust qui oublie `open: true`. Cela signifie aussi que **chaque exemple Rust de cette page passe `open: true` explicitement** : un panneau ancré est sinon invisible pour une capture, et même ouvert, le panneau est peint depuis une géométrie en ligne, pas depuis un moteur d'exécution interactif.

## Placement, géométrie et la branche feuille

L'instance expose aussi `reposition()`, qui re-mesure l'ancre et le panneau à la prochaine frame d'animation. Appelez-la après un déplacement de layout que les observateurs ne voient pas — un changement de transform d'un ancêtre, comme un zoom de visionneuse, déplace l'ancre sans la redimensionner.

Les douze placements sont `side` × `start | center | end` ; les côtés nus (`top`, `bottom`, `left`, `right`) signifient *centre*. Vue mesure l'élément d'ancre chaque fois que le panneau s'ouvre ou que la fenêtre bouge, puis retourne et borne à l'intérieur de la gouttière de fenêtre. La forme Rust prend un **rect** — `PopoverAnchorRect { x, y, width, height }`, mesuré par l'hôte avec `platform::get_bounding_client_rect` ou `anchor_rect_from_element_id("<id>")` — et la fonction pure `popover_position_style(placement, anchor, offset)` écrit `left` / `top` (ou `bottom` / `right` pour les côtés `Top*` / `Left*`) plus le `transform` d'alignement. Le décalage latéral vaut 4 px par défaut des deux côtés.

La branche feuille se déclenche sur `sheet_on_mobile` + la largeur de fenêtre courante (`< 768px`) en Rust et sur `useBreakpoint().isMobile` en Vue. Sur la branche feuille, le panneau porte `role="dialog"`, `aria-modal="true"`, `tabindex="-1"`, une poignée, une bande de titre et un bouton de fermeture ; la branche ancrée n'a que `role="dialog"` et rien de modal.

```hikari tsx
import { HkPopover } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "220px" };
const anchor = ref<HTMLElement | null>(null);
const open = ref(true);

export default () => (
  <div style={frame}>
    <button ref={anchor} type="button" onClick={() => { open.value = !open.value; }}>
      Details
    </button>
    <HkPopover
      modelValue={open.value}
      anchorRef={anchor.value}
      placement="bottom-start"
      title="Details"
      onUpdate:modelValue={(next: boolean) => { open.value = next; }}
    >
      <div>Opened from the toolbar.</div>
    </HkPopover>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:220px;padding-top:40px",
        // The trigger a host renders itself; the popover only needs its rect.
        div { style: "position:absolute;left:0;top:40px;right:0;height:0",
            Popover {
                open: true,
                placement: PopoverPlacement::BottomStart,
                offset: 4.0,
                backdrop: false,
                title: "Details".to_string(),
                anchor: Some(PopoverAnchorRect { x: 0.0, y: 40.0, width: 120.0, height: 32.0 }),
                on_open_change: Some(event_handler(move |_open: bool| {})),
                div { "Opened from the toolbar." }
            }
        }
    }
}
```

`padding` prend l'énumération de retrait partagée de la crate — la même échelle `HkPad` que lit chaque conteneur. Elle vit dans `hikari_components::utils`, **pas** dans le prelude ni dans la racine de la crate, donc la seconde barrière Rust ci-dessus porte sa propre ligne `use hikari_components::utils::HkPad;` : l'enveloppe de barrière du moteur n'importe que le glob de la racine et le prelude. Omettez `padding` et vous n'aurez jamais besoin de cette ligne.

Les deux cartes peignent le même panneau ouvert avec les mêmes modificateurs : `div.hk-popover-panel.hk-popover-bottom-start.hii-dropdown-content` avec `role="dialog"` et `aria-label="Details"`. La carte TSX se comporte comme un vrai popover — pressez le déclencheur, cliquez ailleurs, appuyez sur Échap ; la carte Rust est un énoncé statique du cadre ouvert, avec `backdrop: false` parce qu'elle repose dans une scène bordée qui, autrement, assombrirait toute la carte.

> **Note de capture.** Un popover Vue ne se monte qu'après son arête d'ouverture (`machine.mounted`), donc il n'apparaît dans une capture statique que parce que `open` y vaut `true` au départ. Le miroir Rust rend dès la première peinture dès que `open: true` — il n'y a aucune machine d'animation à attendre, et c'est aussi pourquoi la carte Rust ne peut pas montrer de transition de sortie.

`[D]` **Ni retournement automatique ni bornage en Rust.** Le miroir utilise le côté et l'alignement placés tels quels — c'est le chemin `autoFlip: false` de Vue — parce que le retournement et le bornage ont besoin de la boîte *mesurée* du panneau, et que la crate n'a pas de couplage ref + mesure. En pratique : un panneau Rust proche d'un bord de fenêtre peut déborder ; l'hôte choisit un placement qui tient.

## Fermeture : le bouclier, l'hôte, et ce qui n'est pas là

Vue installe un écouteur de clic sur `document` en phase de capture tant que le panneau est ouvert ; `closeOnBackdrop` le conditionne, et il s'applique que l'arrière-plan assombrisse la page ou non. Il épargne aussi l'ancre (`anchorRef.contains(target)`) et — c'est crucial — épargne une couche de popup *supérieure*, pour que choisir une option dans un panneau imbriqué ne claque pas le panneau parent.

Le miroir Rust garde la même règle et réutilise le bouclier de clic extérieur à l'échelle de la page de la crate (`overlay::outside_click`) : tant que la branche ancrée est ouverte, un clic hors de l'hôte de couche et hors de `anchor_selector` demande à l'hôte de fermer par `on_open_change(false)`. **Passez le sélecteur du déclencheur dans `anchor_selector`** — sinon un clic sur le déclencheur ferme le panneau avant que sa propre bascule ne s'exécute, et la bascule le rouvre.

`popover_shields(close_on_backdrop, sheet_branch)` est l'énoncé pur de la barrière : la branche ancrée seulement, et seulement quand `closeOnBackdrop` l'autorise. La branche feuille se ferme par son voile.

```hikari tsx
import { HkPopover } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "240px" };
const anchor = ref<HTMLElement | null>(null);
const open = ref(true);

export default () => (
  <div style={frame}>
    <button ref={anchor} id="details-trigger" type="button" onClick={() => { open.value = !open.value; }}>
      Details
    </button>
    <HkPopover
      modelValue={open.value}
      anchorRef={anchor.value}
      placement="bottom-start"
      backdrop={false}
      closeOnBackdrop={false}
      glass={false}
      padding="md"
      onUpdate:modelValue={(next: boolean) => { open.value = next; }}
    >
      <div>Closes only on Escape.</div>
    </HkPopover>
  </div>
);
```

```hikari rust
use hikari_components::utils::HkPad;

rsx! {
    div { style: "position:relative;height:240px;padding-top:40px",
        div { style: "position:absolute;left:0;top:40px;right:0;height:0",
            Popover {
                open: true,
                placement: PopoverPlacement::BottomStart,
                backdrop: false,
                close_on_backdrop: false,
                glass: false,
                padding: Some(HkPad::Md),
                anchor: Some(PopoverAnchorRect { x: 0.0, y: 40.0, width: 120.0, height: 32.0 }),
                anchor_selector: Some("#details-trigger".to_string()),
                on_open_change: Some(event_handler(move |_open: bool| {})),
                div { "Closes only on Escape." }
            }
        }
    }
}
```

Les deux cartes montrent la forme « l'hôte possède la fermeture » : côté TSX par `backdrop={false}` (aucun assombrissement de page) — puis cliquez hors du panneau ouvert et regardez-le se fermer, parce qu'un popover sans arrière-plan se ferme encore sur un clic extérieur sauf si `closeOnBackdrop` dit le contraire. La carte Rust désactive ce chemin purement et simplement et passe en plus `anchor_selector`, la *seule* façon de lui dire quel élément est le déclencheur. La carte Rust ne rend jamais `#details-trigger` : une capture n'a aucun déclencheur à dessiner, et le sélecteur est inerte sans page pour écouter (voir la note suivante).

> **Ce qu'une capture ne peut pas montrer (Rust).** `outside_click::arm` renvoie `false` sur la plateforme serveur/native — il n'y a aucun document à écouter — donc l'hôte de couche ne porte simplement **aucun** attribut `data-hk-outside` dans une capture rendue. Le comportement existe dans la compilation navigateur ; le balisage montré ici est le cadre statique honnête. Ne lisez pas l'attribut manquant comme « le bouclier ne marche pas ».

> **Défaut de la source (Rust).** La gestion d'Échap de `Popover` n'a pas de garde `defaultPrevented`, contrairement au `onPanelKeydown` de Vue — Vue cède délibérément la touche à un contrôle du slot qui l'a déjà consommée (la règle de préséance `HkModal` / `HkDrawer`), et le miroir Rust ferme sans condition. Un panneau hébergeant sa propre gestion d'Échap (un sélecteur imbriqué, une saisie assistée) fermera le popover *et* exécutera le gestionnaire interne sur la même pression. Tant que ce n'est pas corrigé, évitez d'imbriquer des contrôles possesseurs d'Échap un niveau à l'intérieur d'un `Popover` Rust.

> **Défaut de la source (Rust).** Le `aria-modal="true"` du mode feuille est émis par le miroir exactement comme Vue l'émet, mais rien dans le miroir Rust ne piège le focus ni ne le déplace dans la feuille (`tabindex="-1"` est imprimé, le focus n'est jamais placé). Une surface marquée dialogue dont le focus reste sur le déclencheur est une contradiction qu'un utilisateur de technologie d'assistance remarquera. La forme Vue focalise le panneau à l'ouverture ; l'hôte Rust doit le faire.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | — | ✓ |
| `placement` | `String as PropType<PopupPlacement>` | `"bottom"` | — |
| `offset` | `Number` | `4` | — |
| `autoFlip` | `Boolean` | `true` | — |
| `backdrop` | `Boolean` | `true` | — |
| `closeOnBackdrop` | `Boolean` | `true` | — |
| `closeOnEscape` | `Boolean` | `true` | — |
| `glass` | `Boolean` | `true` | — |
| `padding` | `String as PropType<HkPad>` | `undefined` | — |
| `anchorRef` | <code>Object as PropType&lt;HTMLElement &#124; null&gt;</code> | `null` | — |
| `sheetOnMobile` | `Boolean` | `false` | — |
| `title` | `String` | `""` | — |
| `aboveChrome` | `Boolean` | `false` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:modelValue` | `boolean` |
| `registered` | `PopupHandle` |
| `closed` | — |
| `mouseenter` | `MouseEvent` |
| `mouseleave` | `MouseEvent` |

### Rust

**Propriétés** — `Popover`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `placement` | `PopoverPlacement` | `PopoverPlacement::Bottom` | — |
| `offset` | `f64` | `4.0` | Side gap in px (Vue default 4). |
| `backdrop` | `bool` | `true` | Dim/detach the page behind the anchored panel (Vue default true). |
| `close_on_backdrop` | `bool` | `true` | Backdrop / scrim click closes (Vue default true). |
| `close_on_escape` | `bool` | `true` | Escape closes (Vue default true). |
| `glass` | `bool` | `true` | Glass chrome (adds `.hii-dropdown-content`; Vue default true). |
| `padding` | `Option<HkPad>` | `None` | Panel content-inset override (`--hk-pad`; see `utils::pad`). |
| `anchor` | `Option<PopoverAnchorRect>` | `None` | The trigger rect to anchor against (see `anchor_rect_from_element_id`); without it the panel keeps the sheet's fixed default position. |
| `anchor_selector` | `Option<String>` | `None` | A CSS selector for the trigger this popover anchors against (Vue: `anchorRef`). |
| `sheet_on_mobile` | `bool` | `false` | Dock as a bottom sheet on mobile-width viewports (&lt;768px), exactly like Vue's `sheetOnMobile`. |
| `title` | `String` | `""` | i18n-resolved surface name (sheet heading + `aria-label`). |
| `class` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: `update:modelValue`). |

<!-- api:end -->

## Accessibilité

- Le panneau ancré est un `role="dialog"` avec le `title` comme `aria-label` (Vue passe `title || undefined`, Rust écarte un titre vide). Il est **non modal** : `aria-modal` et `tabindex` ne sont ajoutés que sur la branche feuille. Donnez-lui un titre — un popover sans titre n'a aucun nom accessible.
- La branche feuille ajoute `aria-modal="true"` et prend le focus (`tabindex="-1"`), une poignée qui la ferme, et une rangée de titre avec un bouton ✕ libellé par le « Close » localisé. Sur mobile, le popover *est* une couche de fenêtre ; n'y placez pas un second dialogue. En Rust, la moitié focus n'a pas lieu — voir le défaut de la source ci-dessus.
- `closeOnBackdrop` régit un *geste de fermeture* accidentel, pas la fermabilité : Vue ne le consulte jamais quand le fil d'Ariane de la pile de dialogues ferme la feuille, et la feuille rend toujours son propre ✕. Ne le détournez pas en commutateur « modal ».
- Échap ferme le panneau **sauf si un contrôle à l'intérieur a consommé la touche d'abord** (Vue vérifie `defaultPrevented`). Cette préséance est ce qui permet à un sélecteur imbriqué de se fermer seul.
- Le popover supprime les infobulles natives `title` sur l'ancre et ses descendants tant qu'il est ouvert (Vue), pour qu'une indication de survol ne puisse pas se déclencher par-dessus la surface ouverte. Les titres ajoutés au sous-arbre *après* l'ouverture ne sont pas supprimés — ils sont du contenu voulu.
- Rust : il n'y a aucune gestion du focus. L'hôte doit déplacer le focus dans le panneau à l'ouverture, le rendre au déclencheur à la fermeture, et fermer le panneau sur Échap quand il héberge la surface dans une fenêtre plus grande.
- `[D]` Les émissions `mouseenter` / `mouseleave` de Vue se déclenchent sur tout le panneau, pour qu'un hôte puisse implémenter un parcours d'intention au survol entre déclencheur et panneau sans la boucle ouvrir → sortir → fermer → entrer. Le miroir Rust n'a pas un tel couple.

## Composants associés

- [PopupSelect](./popup-select.md) — le sélecteur bâti sur cette couche.
- [Tooltip](./tooltip.md) — le frère réservé au survol pour les indications textuelles.
- [SelectPanel](./select-panel.md) — la surface déroulante qui emprunte le même canevas et la même géométrie.
- [FilterTrigger](./filter-trigger.md) — une affordance d'en-tête qui héberge un panneau dans un popover.
- [FloatingLayer](./floating-layer.md) — l'habillage de page qui survit à la pile de fenêtres, au lieu du panneau d'un déclencheur.
