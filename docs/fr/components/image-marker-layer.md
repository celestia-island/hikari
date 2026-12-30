---
title: ImageMarkerLayer
icon: message-square-dot
component:
  layer: layer3
  group: media-viewer
  order: 632
  vue: HkImageMarkerLayer
---

# ImageMarkerLayer

`HkImageMarkerLayer` est la moitié danmaku de l'annotation d'image : chaque forme portant un `note` reçoit un marqueur à son point de badge — le point même que l'exporteur numérote — réduit à un point jusqu'au survol ou au tap. Le marqueur ouvert montre la note dans une [Popover](./popover.md) : ancrée à côté du point sur ordinateur, montant en feuille inférieure sur téléphone, le corps de la note dans un conteneur défilant à hauteur limitée. Le slot `editor` est où l'hôte monte sa propre entrée ; la couche ne possède que l'état ouvert et l'aller-retour `update`.

- Les marqueurs sont des `<circle>` en pixels d'image dans le slot `overlay` de la visionneuse ; le point garde une taille écran constante grâce à `zoom`. Une forme sans note n'a pas de marqueur — la note est le marqueur.
- Un clic, Entrée ou Espace bascule le marqueur ; `openOnHover` (défaut ordinateur) l'ouvre au survol après un court délai ; Échap, le fond ou un clic extérieur le ferment. Le point ouvert grandit à 18 pixels écran (ou garde `dotSize` si l'hôte le fait plus grand) et change de couleur.
- Le titre de la popover est le numéro imprimé de la forme (ordre du tableau), si bien que la note se lit avec le même numéro que le bitmap exporté.
- La popover porte un retrait de contenu — `popoverPadding`, le pas de retrait de conteneur partagé, `sm` (8px) par défaut —, pas le retrait de menu de 4 px de l'habillage de verre : le slot `editor` est typiquement une boîte de saisie bordée, et à 4 px ses coins entraient en collision avec ceux du panneau, tandis que 12 px se lisait comme un jeu flou autour (retour utilisateur 2026-12-30). L'hôte réaccorde le pas par instance.
- Le corps de la note défile dans `HkScrollContainer` (ordinateur : limité à `min(40vh, 14rem)` ; la forme feuille est limitée par le max-height de la popover). Les notes plus longues que `maxNoteLength` sont tronquées avec des points de suspension.
- Le slot `editor` reçoit `{ shape, note, commit, close }` : appelez `commit(text)` pour émettre `update(id, text)` ; une note vide demande à l'hôte de l'effacer — le marqueur se ferme une fois la note vide réécrite par l'hôte. Le tableau de formes appartient à l'hôte, qui applique la mise à jour.
- Un marqueur dont la forme disparaît ou perd sa note se ferme de lui-même — y compris pendant le délai de survol ; un redimensionnement de l'image (`width` / `height`) ferme la couche. Un changement de zoom ré-ancre la popover ouverte sur la nouvelle position de son point (l'hôte ne voit aucune paire fermer/ouvrir).
- Le nom accessible de la popover (et le titre de la feuille téléphone) est le numéro imprimé, ou ce que `markerTitle(index, note)` renvoie — la couche ne porte aucun texte. Le nom accessible d'un point est la première ligne de la note, tronquée à `ariaExcerptLength`.
- Montée à côté de son éditeur frère dans la même surcouche de visionneuse, la couche de marqueurs cède le pointeur tant que l'éditeur garde une sélection (`.hk-image-viewer-overlay:has(.hk-image-annotator.is-selecting) .hk-image-marker { pointer-events: none }`), si bien qu'un coin portant à la fois un point et une poignée reste déplaçable ; le marqueur redevient cliquable dès que la sélection se vide. Le sélecteur `:has()` demande un moteur evergreen (Chrome/Edge 105+, Firefox 121+, Safari 15.4+), le même plancher que les autres feuilles `:has()` de hikari.
- L'instance expose `open(id)` (s'ancre au point de cette forme ; une forme sans note est refusée, de même qu'une forme dont le point n'est pas encore rendu — appelez après le rendu), `close()` et `openId` pour un hôte qui pilote la couche depuis sa propre barre d'outils.
- `[D]` Vue uniquement : il n'y a pas de miroir Rust pour ce composant.

## Import

```tsx
import { HkImageMarkerLayer } from "@celestia-island/hikari";
```

## Composition avec la visionneuse

Le slot overlay remet à la couche son cadre d'espace d'image ; l'hôte garde la liste des formes et réécrit les notes.

```hikari tsx
import { ref } from "vue";
import {
  HkImageMarkerLayer,
  HkImageViewer,
  type HkImageAnnotationShape,
  type HkImageViewerOverlaySlotProps,
} from "@celestia-island/hikari";

const src = "https://example.com/screenshot.png";
const shapes = ref<HkImageAnnotationShape[]>([
  { id: "s1", kind: "rect", x: 120, y: 80, width: 300, height: 200, color: "#e11d48", strokeWidth: 3, note: "This total does not add up" },
]);

export default {
  setup() {
    return () => (
      <HkImageViewer src={src} alt="Screenshot">
        {{ overlay: ({ width, height, zoom }: HkImageViewerOverlaySlotProps) => (
          <HkImageMarkerLayer
            width={width}
            height={height}
            zoom={zoom}
            shapes={shapes.value}
            onUpdate={(id: string, note: string) => {
              shapes.value = shapes.value.map((shape) => (shape.id === id ? { ...shape, note } : shape));
            }}
          />
        ) }}
      </HkImageViewer>
    );
  },
};
```

## Éditer la note dans l'entrée de l'hôte

Le slot editor est sans avis : ici un textarea et deux boutons, dans chest le compositeur de conversation (voix incluse).

```hikari tsx
import { ref } from "vue";
import { HkButton, HkImageMarkerLayer, HkTextarea } from "@celestia-island/hikari";
import type { HkImageAnnotationShape } from "@celestia-island/hikari";

const shapes = ref<HkImageAnnotationShape[]>([]);
const draft = ref("");

export default {
  setup() {
    return () => (
      <div style={{ position: "relative", width: "800px", height: "600px" }}>
        <HkImageMarkerLayer
          width={800}
          height={600}
          shapes={shapes.value}
          onUpdate={(id: string, note: string) => {
            shapes.value = shapes.value.map((shape) => (shape.id === id ? { ...shape, note } : shape));
          }}
        >
          {{
            editor: ({ note, commit, close }: { note: string; commit: (next: string) => void; close: () => void }) => (
              <div>
                <HkTextarea modelValue={note} onUpdate:modelValue={(v: string) => (draft.value = v)} rows={3} />
                <HkButton size="sm" variant="primary" onClick={() => commit(draft.value)}>Save</HkButton>
                <HkButton size="sm" variant="ghost" onClick={close}>Cancel</HkButton>
              </div>
            ),
          }}
        </HkImageMarkerLayer>
      </div>
    );
  },
};
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `shapes` | `Array as PropType<HkImageAnnotationShape[]>` | `() => []` | — |
| `width` | `Number` | — | ✓ |
| `height` | `Number` | — | ✓ |
| `zoom` | `Number` | `1` | — |
| `dotSize` | `Number` | `14` | — |
| `maxNoteLength` | `Number` | `2000` | — |
| `label` | `String` | `undefined` | — |
| `openOnHover` | `Boolean` | `true` | — |
| `markerTitle` | `Function as PropType<(index: number, note: string) => string>` | `undefined` | — |
| `ariaExcerptLength` | `Number` | `80` | — |
| `popoverPadding` | `String as PropType<HkPad>` | `"sm"` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update` | `string, string` |
| `open` | <code>string &#124; null</code> |

<!-- api:end -->
