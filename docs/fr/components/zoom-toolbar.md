---
title: Barre d'outils de zoom
icon: zoom-in
component:
  layer: layer3
  group: media-viewer
  order: 180
  vue: HkZoomToolbar
  rust: ZoomToolbar
---

# ZoomToolbar Barre d'outils de zoom

`HkZoomToolbar` est le groupe de zoom flottant qui repose au-dessus d'une visionneuse d'images ou de scènes : un bouton de réduction, une lecture de pourcentage, un bouton d'agrandissement et — seulement tant que la vue est hors de son état de repos — un bouton de réinitialisation. Il reflète l'état de la visionneuse par ses props et transmet les intentions par ses événements ; il n'accomplit aucun zoom lui-même.

- Recourez-y quand la visionneuse possède déjà le niveau de zoom et a simplement besoin de l'habillage que l'utilisateur clique ; le composant est sans état des deux côtés, donc la caméra reste où elle doit être.
- Le miroir Rust, `ZoomToolbar`, est un miroir un pour un de ce composant (mêmes classes, mêmes trois intentions, même barrière de rendu) et est le remplacement prévu de l'ancien [ZoomControls](./zoom-controls.md) (en miroir sur les deux moitiés, `HkZoomControls` / `ZoomControls`), qui porte son propre signal, sa propre famille de jetons `--hi-*` et une famille de classes différente.
- Une surface de caméra complète qui livre son propre déplacement et son zoom est [NodeCanvas](./node-canvas.md) ; la barre d'outils est l'habillage que vous montez par-dessus.

## Importation

```tsx
import { HkZoomToolbar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ZoomToolbar
use hikari_components::prelude::*; // ZoomToolbarProps, rsx!, VNode
```

En Vue, le composant n'est exporté que sous son nom `Hk*`. En Rust, le miroir est une fonction ordinaire, `ZoomToolbar(ZoomToolbarProps { … })` ; dans `rsx!`, la forme élément est `ZoomToolbar { … }` et chaque prop peut être omise.

## L'échelle, le pourcentage et la barrière de rendu

`zoom` est une **échelle**, pas un pourcentage : `1` vaut 100 %, et le libellé est `Math.round(zoom * 100)` suivi de `%`. Le composant ne rend rien du tout tant que la vue est à la fois non zoomée et incapable de dézoomer :

```text
if (!isZoomed && !canZoomOut) return null;
```

Cette barrière est toute la raison pour laquelle la barre peut être montée sans condition au-dessus d'une visionneuse : au repos — ajustée, ou dézoomée au maximum — il n'y a rien à défaire, donc l'habillage disparaît et l'image garde toute la surface.

```hikari tsx
import { HkZoomToolbar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "96px", background: "#111418", borderRadius: "8px" };

export default () => (
  <div style={frame}>
    <HkZoomToolbar zoom={1.5} canZoomIn={true} canZoomOut={true} isZoomed={true} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:96px;background:#111418;border-radius:8px",
        ZoomToolbar {
            zoom: 1.5,
            can_zoom_in: true,
            can_zoom_out: true,
            is_zoomed: true,
        }
    }
}
```

Le groupe est en `position: absolute` dans sa feuille (en haut à droite, en retrait du jeton d'espacement de la surface), donc il demande un ancêtre positionné — un cadre `position: relative`, ou l'enveloppe de canevas propre à la visionneuse. Monté contre le corps de la page, il s'épingle au coin haut droit du document à la place.

## Les trois boutons, leurs gardes et la barrière de réinitialisation

Les boutons, dans l'ordre de la feuille :

| Slot | Glyphe | Classe | `disabled` quand |
| --- | --- | --- | --- |
| Réduction | lucide `zoom-out` à 14 px | `hk-zoom-btn` | `!canZoomOut` |
| Lecture | — | `hk-zoom-label` | (pas un contrôle) |
| Agrandissement | lucide `zoom-in` à 14 px | `hk-zoom-btn` | `!canZoomIn` |
| Réinitialisation | lucide `rotate-ccw` à 14 px | `hk-zoom-btn hk-zoom-reset-btn` | jamais — il est rendu ou absent |

`isZoomed` sert à deux choses : c'est une moitié de la barrière du composant ci-dessus **et** la barrière de rendu du bouton de réinitialisation. Les deux boutons de pas existent toujours tant que le groupe existe ; ils sont désactivés plutôt que retirés, pour que le groupe garde sa largeur et que l'utilisateur voie qu'une limite est atteinte au lieu de voir un bouton disparaître. Le bouton de réinitialisation se sépare des boutons de pas par une bordure inline-start, et c'est pourquoi l'ordre réduire → libellé → agrandir → réinitialiser est fixe plutôt qu'une préférence de style.

```hikari tsx
import { HkZoomToolbar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = {
  position: "relative",
  height: "128px",
  background: "#111418",
  borderRadius: "8px",
  display: "grid",
  gap: "8px",
  alignContent: "start",
};

export default () => (
  <div style={frame}>
    <HkZoomToolbar zoom={4} canZoomIn={false} canZoomOut={true} isZoomed={true} />
    <HkZoomToolbar zoom={0.25} canZoomIn={true} canZoomOut={false} isZoomed={false} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:128px;background:#111418;border-radius:8px;display:grid;gap:8px;align-content:start",
        ZoomToolbar {
            zoom: 4.0,
            can_zoom_in: false,
            can_zoom_out: true,
            is_zoomed: true,
        }
        ZoomToolbar {
            zoom: 0.25,
            can_zoom_in: true,
            can_zoom_out: false,
            is_zoomed: false,
        }
    }
}
```

Le premier groupe est au plafond — agrandissement grisé, réinitialisation présente. Le second est au plancher : il est non zoomé mais peut encore dézoomer, donc le groupe se rend avec réduction grisée et **aucun bouton de réinitialisation**. Notez que les deux groupes sont en position absolue dans le même cadre, donc dans l'aperçu ils se chevauchent ; c'est le positionnement de la feuille, pas un bug d'empilement.

## Arrondi du libellé et le cas non fini

Vue arrondit avec `Math.round(zoom * 100)`, qui arrondit la moitié **vers le haut** vers +∞ : `1.005` se lit `101%`, `0.995` se lit `100%`, et `-0.004` se lit `0%` — JavaScript n'imprime jamais `-0`. Le miroir Rust reproduit cela avec son propre `js_round` plutôt qu'avec `f64::round` (qui envoie les égalités loin de zéro et divergerait exactement à `x.5`), et ajoute un cas auquel Vue n'a pas de réponse : un `zoom` non fini (un `NaN` issu d'un calcul de caméra échoué) se résout en `0` dans le miroir, là où JavaScript imprimerait `NaN%`. Toute autre valeur se rend à l'identique octet pour octet.

Le miroir porte aussi les mêmes clés i18n pour ses trois `aria-label` (`components.hk.zoomToolbar.zoomOut` / `.zoomIn` / `.reset`, avec les littéraux anglais en repli) ; Vue lit `hikari::zoomToolbar.*` avec les mêmes replis, si bien que le DOM anglais est identique des deux côtés.

```hikari rust
rsx! {
    div { style: "position:relative;height:120px;background:#111418;border-radius:8px",
        ZoomToolbar {
            zoom: 1.005,
            can_zoom_in: true,
            can_zoom_out: true,
            is_zoomed: true,
        }
    }
}
```

```hikari tsx
import { HkZoomToolbar } from "@celestia-island/hikari";

export default () => (
  <div style={{ position: "relative", height: "120px", background: "#111418", borderRadius: "8px" }}>
    <HkZoomToolbar zoom={1.005} canZoomIn canZoomOut isZoomed />
  </div>
);
```

## Interaction

Les deux formes sont sans état : chaque pression émet une intention et n'écrit rien en retour. Il n'y a pas d'`update:zoom` — un hôte qui ignore un événement voit le libellé rester en place pendant que la caméra bouge, donc câbler les intentions est obligatoire, pas facultatif.

Les événements de Vue sont `zoomIn`, `zoomOut` et `reset`, tous sans charge. L'hôte est censé déplacer sa propre échelle, recalculer `canZoomIn` / `canZoomOut` / `isZoomed` à partir d'elle, et les renvoyer. Parce que les gardes sont des props, un hôte qui oublie de les recalculer laisse des boutons vivants qui ne font rien ou morts qui devraient marcher — le composant ne dérive jamais les gardes lui-même.

```hikari tsx
import { HkZoomToolbar } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "96px", background: "#111418", borderRadius: "8px" };
const step = 1.25;
const zoom = ref(1);

export default () => {
  const apply = (next: number) => {
    zoom.value = Math.min(4, Math.max(0.25, Math.round(next * 100) / 100));
  };
  return (
    <div style={frame}>
      <HkZoomToolbar
        zoom={zoom.value}
        canZoomIn={zoom.value < 4}
        canZoomOut={zoom.value > 0.25}
        isZoomed={zoom.value !== 1}
        onZoomIn={() => apply(zoom.value * step)}
        onZoomOut={() => apply(zoom.value / step)}
        onReset={() => apply(1)}
      />
    </div>
  );
};
```

Il n'y a délibérément aucune barrière Rust pour celui-ci : le seul état du miroir, ce sont les props, donc la capture de l'échantillon interactif serait la même image fixe que la première section. Un hôte Rust écrit lui-même les intentions — lis la nouvelle échelle depuis un événement, re-dérive les trois gardes, les repasse comme `zoom` / `can_zoom_in` / `can_zoom_out` / `is_zoomed`.

Le chemin tactile, ce sont les trois mêmes boutons — il n'y a aucun geste sur la barre elle-même, ni double-tape, ni appui long. Molette et pincement appartiennent à la visionneuse dessous, et c'est pourquoi la barre ne porte aucun gestionnaire de geste.

## Rust : une caméra contrôlée, et ce que le miroir laisse de côté

Le miroir est une fonction pure de ses props. `zoom` vaut `1.0` par défaut (Vue le marque obligatoire ; un prop Rust doit être constructible par `Default`), les trois gardes valent `false` par défaut, et les trois intentions sont `on_zoom_in` / `on_zoom_out` / `on_reset` de type `Option<EventHandler<MouseEvent>>`. Les boutons sont le `Button` miré à `variant: ghost, size: sm`, exactement comme Vue rend `HButton` — la règle `.hk-zoom-btn.hk-btn` de la feuille ne correspond que quand les deux familles de classes atterrissent sur un seul élément, donc des éléments bouton fabriqués à la main perdraient le dimensionnement 24×24.

Les écarts que documente l'en-tête de la source :

- **Aucun contrôle d'ajustement.** La source canonique a exactement trois intentions (réduire / agrandir / réinitialiser). Il n'y a aucun bouton « ajuster » et aucune échelle ici : le niveau de zoom appartient à la visionneuse qui nourrit `zoom`, et les seules mathématiques de niveau du composant sont le libellé de pourcentage. Les échelles ±5 % / ±15 % vivent dans la famille de mini-carte, pas ici.
- **Les glyphes sont du balisage statique de confiance.** Le miroir monte les données de chemin de lucide par `dangerous_inner_html` sur son propre hôte `display:contents` (un enfant `svg {}` de `rsx!` serait créé dans l'espace de noms HTML et ne peindrait jamais). Chaque enveloppe porte les `class="lucide lucide-{name}-icon lucide-{name}"` propres à lucide plus `aria-hidden="true"`, pour que l'`aria-label` du bouton reste le nom accessible dans les deux formes.
- **Les libellés viennent de clés i18n.** Le miroir lit `components.hk.zoomToolbar.*` là où Vue code en dur les littéraux anglais dans sa fonction de rendu ; les replis sont les mêmes mots, donc le DOM anglais est identique et seule une build localisée diffère.
- **`zoom` a un défaut.** Le marqueur `required` de Vue n'a pas d'équivalent Rust sur une structure de props constructible par `Default`, donc un `zoom` omis rend `100%` au lieu d'échouer à la construction.

Une conséquence de ce dernier point se voit dans la capture elle-même : `zoom` est le seul prop qui diffère entre les deux formes au site d'appel d'une façon qui change des pixels **quand il est omis**, et ce sont les gardes qui conditionnent les boutons — donc passez toujours les quatre explicitement et les deux aperçus correspondent.

Les captures n'exécutent jamais de gestionnaire d'événement, donc le côté Rust de chaque exemple ci-dessus est une image fixe : les boutons portent leur attribut `disabled` ou le bouton de réinitialisation est absent, et rien ne peut être pressé.

*Note sur la capture Rust :* la carte montre le HTML statique que le miroir émet — attribut pour attribut ce que Vue rend avant l'interactivité, pas un widget vivant.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `zoom` | `Number` | — | ✓ |
| `canZoomIn` | `Boolean` | — | ✓ |
| `canZoomOut` | `Boolean` | — | ✓ |
| `isZoomed` | `Boolean` | — | ✓ |

**Événements**

| Événement | Argument |
| --- | --- |
| `zoomIn` | — |
| `zoomOut` | — |
| `reset` | — |

### Rust

**Propriétés** — `ZoomToolbar`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `zoom` | `f64` | `1.0` | The viewer's zoom SCALE (Vue: `zoom`, required there; `1.0` here because Rust props need a `Default`). |
| `can_zoom_in` | `bool` | `false` | Gate for the zoom-in button (Vue: `canZoomIn`, required). |
| `can_zoom_out` | `bool` | `false` | Gate for the zoom-out button AND half of the component gate (Vue: `canZoomOut`, required). |
| `is_zoomed` | `bool` | `false` | Half of the component gate and the reset button's render gate (Vue: `isZoomed`, required). |
| `on_zoom_in` | `Option<EventHandler<MouseEvent>>` | `None` | Zoom-in intent (Vue: `emit("zoomIn")`). |
| `on_zoom_out` | `Option<EventHandler<MouseEvent>>` | `None` | Zoom-out intent (Vue: `emit("zoomOut")`). |
| `on_reset` | `Option<EventHandler<MouseEvent>>` | `None` | Reset intent (Vue: `emit("reset")`). |

<!-- api:end -->

## Accessibilité

- Le nom accessible de chaque bouton est son `aria-label` — « Zoom out », « Zoom in », « Reset zoom » — et les glyphes sont de la décoration en `aria-hidden`. Rien n'est annoncé depuis le glyphe, donc les libellés sont tout le contrat.
- La lecture de pourcentage est un span ordinaire avec `user-select: none`. Ce n'est pas un `role="status"` et elle ne s'annonce pas : un hôte qui veut que le nouveau niveau soit prononcé doit l'annoncer, parce qu'une lecture qui change en silence est invisible pour un lecteur d'écran.
- `disabled` retire un bouton de pas de l'ordre de tabulation seulement pendant la durée de la limite — c'est un bouton natif désactivé, donc le navigateur gère la perte de focus ; le bouton de réinitialisation n'est jamais désactivé, il est absent, ce qui est la bonne forme pour « il n'y a rien à réinitialiser ».
- Le groupe est en `position: absolute` et ne porte aucun rôle propre : ce n'est pas un repère de barre d'outils, donc il n'apparaît pas dans la liste des repères. Mettez-le à l'intérieur du libellé propre à la visionneuse quand celle-ci doit être navigable comme un groupe.
- Contraste : la lecture utilise le jeton d'encre atténuée sur une surface à 85 % d'opacité avec un flou d'arrière-plan. Sur une photographie chargée, c'est le flou qui la garde lisible ; un hôte qui retire le filtre d'arrière-plan (un navigateur sans prise en charge) obtient de l'encre atténuée simple sur un panneau semi-transparent.

## Composants associés

- [ZoomControls](./zoom-controls.md) — l'ancien groupe de zoom, en miroir sur les deux moitiés (`HkZoomControls` / `ZoomControls`), avec son propre signal et sa propre famille de jetons ; préférez ce composant pour les nouvelles surfaces.
