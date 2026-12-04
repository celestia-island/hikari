---
title: ImageLightbox Visionneuse plein écran
icon: expand
component:
  layer: layer2
  group: dialogs
  order: 70
  vue: HkImageLightbox
  rust: ImageLightbox
---

# ImageLightbox Visionneuse plein écran

`HkImageLightbox` est la visionneuse plein écran immersive pour une image — la surface derrière le clic-pour-agrandir d'une vignette. C'est un « dialogue modal spécial » entièrement bâti de pièces standard : le cadre [Modal](./modal.md), ouvert avec `closable: false`, hébergeant une visionneuse d'image plus une puce de fermeture flottante au-dessus d'une scène qui remplit la fenêtre.

- Recourez-y quand l'utilisateur a demandé à voir l'image elle-même : zoomer au-delà de la mise en page, se déplacer dans une capture d'écran. Pour une image qui est générique à toute l'application plutôt qu'à un élément, [Modal](./modal.md) est l'hôte plus explicite — il dit pourquoi l'image est là.
- La visionneuse à l'intérieur possède la caméra ; cette page ne couvre que le cadre, son habillage et son contrat de fermeture.
- Le `ImageLightbox` Rust est le même cadre sous forme de composant, rendant **sur place** — une capture peint l'état ouvert statiquement, et la caméra est une structure de props contrôlée `viewer` plutôt qu'un état interne.

## Importation

```tsx
import { HkImageLightbox } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ImageLightbox
use hikari_components::prelude::*; // ImageLightboxProps, ImageViewerProps, rsx!, VNode, EventHandler
```

La forme Rust est une fonction ordinaire, `ImageLightbox(ImageLightboxProps { … })`. Dans `rsx!`, chaque prop peut être omise ; `open` vaut `false` par défaut et une visionneuse fermée ne rend rien du tout.

## État ouvert et les deux chemins de fermeture

`modelValue` est le seul état en Vue (`open` en Rust). La puce ✕ émet `update:modelValue` avec `false` ; rien d'autre ne le fait. Contrairement à [Modal](./modal.md), le cadre est ouvert avec `closable={false}`, si bien que le masque et le gestionnaire Échap propre au cadre sont inertes — un appui égaré sur la zone sombre autour de l'image ne jettera pas la visionneuse.

Vue y associe un écouteur `keydown` au niveau de `window`, installé tant que `modelValue` est vrai et retiré à la fermeture et au démontage. Il lit `event.defaultPrevented` avant d'agir, pour qu'un contrôle imbriqué qui a déjà consommé Échap le garde — la même règle de préséance que documente [Modal](./modal.md).

**[D]** La forme Rust n'a aucun écouteur global de page : la couche de plateforme n'expose que des écouteurs limités à l'élément, et il n'y a aucun hook de démontage pour retirer un écouteur au niveau de la fenêtre. `on_close` ne porte donc que la puce ✕, et un hôte Rust ferme sur Échap depuis sa propre surface.

```hikari tsx
import { HkImageLightbox } from "@celestia-island/hikari";

export default () => (
  <HkImageLightbox
    modelValue
    src="/media/screenshot-wide.svg"
    alt="Settings panel with the theme picker open"
    onUpdate:modelValue={() => {}}
  />
);
```

```hikari rust
rsx! {
    ImageLightbox {
        open: true,
        src: "/media/screenshot-wide.svg".to_string(),
        alt: "Settings panel with the theme picker open".to_string(),
    }
}
```

Les deux cartes peignent le cadre ouvert statiquement : une capture n'exécute jamais le chemin de fermeture, donc la puce ✕ ne s'y peint que là. Dans la carte TSX, rien ne répond à la pression pendant que la capture est rendue — câblez `onUpdate:modelValue` à une `ref` (voir l'exemple d'interaction) et la puce comme Échap la ferment.

## Le cadre : largeur, mise en page immersive et puce de fermeture

Le cadre est [Modal](./modal.md) avec `contentClass="hk-image-lightbox"` (Rust : `content_class`), `width="min(96vw, 80rem)"`, sans rangée de titre et `surfaceTitle` réglé sur le « Image viewer » localisé — une surface sans en-tête a encore besoin d'un nom accessible. La feuille aplatit la chaîne de corps du dialogue modal en flex pur pour que la scène remplisse la fenêtre, et la classe de scène `hk-image-lightbox-stage` héberge la visionneuse et la puce de fermeture.

La puce porte deux jeux de classes à la fois : l'habillage partagé `.hk-window-close` et la classe de placement et d'encre propre à la visionneuse `hk-image-lightbox-close`. Son encre vient de [IconButton](./icon-button.md) (32 px, ghost) ; le glyphe est `close` à 16 px. Il n'y a pas de ✕ dans un en-tête (absent), parce que le dialogue modal n'est pas fermable.

**[D]** La forme Rust ne prend aucune jointure `class` : la classe d'habillage immersive doit passer par le cadre du dialogue modal et Vue code cela en dur aussi, si bien qu'un re-habillage passe par les variables propres à la feuille ou par les props `viewer` imbriqués, jamais par une classe d'hôte.

```hikari tsx
import { HkImageLightbox } from "@celestia-island/hikari";

export default () => (
  <HkImageLightbox
    modelValue
    src="/media/chart-quarterly.svg"
    alt="Quarterly revenue by region"
    onUpdate:modelValue={() => {}}
  />
);
```

```hikari rust
rsx! {
    ImageLightbox {
        open: true,
        src: "/media/chart-quarterly.svg".to_string(),
        alt: "Quarterly revenue by region".to_string(),
    }
}
```

Le cadre est identique dans les deux cartes — une scène sombre plein écran avec l'image ajustée et la puce de fermeture flottant près du coin supérieur de fin en ligne. Ce que fait la caméra dedans est la section suivante.

## La visionneuse sous le cadre, et qui possède la caméra

Vue code en dur `<HImageViewer src alt />` et laisse la visionneuse posséder sa caméra : le zoom, le déplacement et l'état de chargement y vivent. Le miroir Rust ne peut pas faire cela — un composant de cette version n'a pas d'état par instance — donc `ImageViewerProps` voyage comme **prop contrôlé**. `ImageLightboxProps.viewer` porte la caméra (`scale`, décalages, drapeau de glisser), les drapeaux de chargement et les passations de gestes ; la visionneuse plein écran monte la visionneuse avec ses propres `src` / `alt` injectés par-dessus, pour que la visionneuse plein écran reste la source unique de l'image même si la structure imbriquée détient encore un chemin périmé.

Cela signifie aussi que le miroir ne peut pas recharger l'image lui-même : `viewer.loading` vaut `true` par défaut (l'état avant chargement de Vue), et un hôte qui veut l'indicateur disparu écrit `viewer: ImageViewerProps { loading: false, ..Default::default() }`. Une capture montre l'état que décrivent les props — la première carte ci-dessus est avant chargement, celle du dessous est une image chargée et zoomée.

```hikari tsx
import { HkImageLightbox } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);

export default () => (
  <div>
    <button type="button" onClick={() => { open.value = true; }}>Open viewer</button>
    <HkImageLightbox
      modelValue={open.value}
      src="/media/floor-plan.svg"
      alt="Floor plan of the second storey"
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    ImageLightbox {
        open: true,
        src: "/media/floor-plan.svg".to_string(),
        alt: "Floor plan of the second storey".to_string(),
        viewer: ImageViewerProps {
            loading: false,
            ..Default::default()
        },
    }
}
```

La carte TSX ouvre une vraie visionneuse (pressez « Open viewer », puis le ✕ ou Échap la ferme) ; sa visionneuse charge l'image elle-même et possède le zoom. La carte Rust déclare le même cadre dans son état chargé et laisse la caméra à l'ajustement au repos — la surface de props propre à la visionneuse (caméra, décalages, drapeaux de chargement) est documentée dans `packages/components/src/display/image_viewer.rs`.

## Interaction

L'exemple interactif garde le drapeau d'ouverture dans une `ref` ; `update:modelValue` est le seul canal qui sort du composant, donc c'est toujours l'hôte qui décide si l'image est à l'écran. Le côté Rust de cette carte est la forme déclarative ci-dessus : une capture n'exécute aucun gestionnaire.

```hikari tsx
import { HkImageLightbox } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const open = ref(false);
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <button type="button" onClick={() => { open.value = true; }}>Enlarge</button>
    <span>Click the ✕ or press Escape to return.</span>
    <HkImageLightbox
      modelValue={open.value}
      src="/media/poster.svg"
      alt="Launch poster"
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `src` | `String` | — | ✓ |
| `alt` | `String` | `""` | — |
| `modelValue` | `Boolean` | — | ✓ |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:modelValue` | `boolean` |

### Rust

**Propriétés** — `ImageLightbox`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `src` | `String` | `""` | Image URL (Vue: `src`, required there; empty string = unset). |
| `alt` | `String` | `""` | Alternate text (Vue default `""`). |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `viewer` | `ImageViewerProps` | `Default::default()` | The bundled viewer's props (camera, load flags, gesture pass-throughs). |
| `on_close` | `Option<EventHandler<()>>` | `None` | The user asked to close (✕). |

<!-- api:end -->

## Accessibilité

- Le cadre est `role="dialog"` avec `aria-modal="true"` et son `aria-label` est le « Image viewer » localisé (`surfaceTitle` en Vue, la même chaîne en Rust) — une visionneuse plein écran n'a pas de titre visible, donc ce libellé est le seul nom.
- La puce de fermeture est un vrai bouton avec `aria-label` « Close » (localisé). C'est le seul verbe atteignable au clavier dans le cadre ; [IconButton](./icon-button.md) lui donne l'anneau de focus.
- Le masque est inerte par construction : avec `closable={false}`, ce n'est pas un chemin de fermeture, si bien qu'un appui de pointeur autour de l'image ne fait rien, autant pour les utilisateurs au clavier que pour ceux au pointeur.
- Le focus de tabulation entre dans le cadre à l'ouverture et revient à l'ouvreur à la fermeture — c'est le piège de focus de [Modal](./modal.md), pas du code propre à ce composant. En Rust il n'y a ni piège ni gestion du focus : c'est l'hôte qui place le focus et le restaure.
- `alt` est obligatoire en Vue et vaut `""` par défaut en Rust. Passez la phrase qu'un lecteur voyant tirerait de l'image ; un `alt` vide n'est juste que pour une image purement décorative — et une visionneuse plein écran ouverte directement depuis une vignette a normalement le texte alternatif de la vignette à réutiliser.

## Composants associés

- [Modal](./modal.md) — le cadre sur lequel cette surface est bâtie, avec le piège de focus et le bandeau z.
- [Image](./image.md) — l'image en ligne, et le point d'entrée des props propres à la visionneuse.
- [IconButton](./icon-button.md) — l'habillage et l'encre de la puce de fermeture.
- [Drawer](./drawer.md) — l'alternative amarrée au bord quand la visionneuse ne doit pas couvrir la page.
