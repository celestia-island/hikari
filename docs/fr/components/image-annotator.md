---
title: ImageAnnotator
icon: brush
component:
  layer: layer3
  group: media-viewer
  order: 631
  vue: HkImageAnnotator
---

# ImageAnnotator

`HkImageAnnotator` est la moitié éditeur de la paire d'annotation d'image. Montez-le dans le slot `overlay` d'[ImageViewer](./image-viewer.md) avec le `{ width, height, zoom }` du slot et un `v-model` de formes : la visionneuse possède la caméra, l'annotateur possède les marques. Il dessine en pixels d'image, si bien que ses formes suivent l'image à travers le pan, le zoom et la glisse armée.

- Les formes sont `rect`, `ellipse` ou `arrow`, en coordonnées de pixels d'image. Leur ordre dans le tableau est le 1..N imprimé ; une forme porte un `note` optionnel que ce composant préserve sans l'afficher — la couche de marqueurs affiche et édite les notes.
- `tool` est piloté par l'hôte (`select`, `rect`, `ellipse`, `arrow`) ; `select` déplace les formes, les redimensionne par leurs poignées et désélectionne sur un appui à vide. Les autres outils dessinent une nouvelle forme au glisser.
- Les références en pixels d'écran passent par `zoom` : `strokeWidth` est la largeur écran d'un trait neuf (stockée par forme en pixels d'image), un brouillon plus court que quatre pixels d'écran est écarté, et les poignées restent à dix pixels d'écran quel que soit le zoom.
- Quand le canevas a le focus : Delete/Backspace supprime la forme sélectionnée, Escape annule un brouillon ou vide la sélection, Ctrl/Cmd+Z annule et Shift+Ctrl/Cmd+Z (ou Ctrl+Y) rétablit.
- L'hôte possède la barre d'outils : pilotez `tool`, appelez les `undo()`, `redo()`, `deleteSelected()`, `setSelectedColor(color)` et `clearSelection()` exposés, et lisez les `canUndo` / `canRedo` exposés pour les états désactivés.
- Le sélecteur de couleur est à l'hôte de l'agencer et à hikari de le nourrir : `ANNOTATION_COLOR_PRESETS` est la palette de six échantillons (rouge / vert / bleu / jaune / noir / blanc, menés par `DEFAULT_ANNOTATION_COLOR`), `annotationColorSwatch(color)` rend un échantillon pour l'`icon` d'un groupe de boutons d'icônes, et `setSelectedColor` repeint la forme sélectionnée en une seule étape d'annulation — répondant `false` quand rien n'est sélectionné, si bien que l'hôte ne garde alors la couleur que comme valeur par défaut des traits nouveaux.
- Exportez avec `exportAnnotatedImage(src, shapes, options)` (ou le synchrone `renderAnnotatedImageCanvas(image, shapes, options)`) : l'image d'origine est dessinée d'abord, les formes suivent dans l'ordre du tableau, les numéros sont dessinés en dernier au point de badge de chaque forme. L'image d'origine n'est jamais modifiée — envoyez l'original et la copie annotée côte à côte. Passez `numberOffset` pour commencer les badges à un numéro courant quand un envoi couvre plusieurs images.
- `[D]` Vue uniquement : il n'y a pas de miroir Rust pour ce composant.

## Import

```tsx
import { HkImageAnnotator } from "@celestia-island/hikari";
```

## Composition avec ImageViewer

Le slot overlay remet à l'annotateur son cadre d'espace d'image ; l'hôte garde la liste des formes et l'outil.

```hikari tsx
import { ref } from "vue";
import {
  HkImageAnnotator,
  HkImageViewer,
  type HkImageAnnotationShape,
  type HkImageAnnotationTool,
  type HkImageViewerOverlaySlotProps,
} from "@celestia-island/hikari";

const src = "https://example.com/screenshot.png";
const shapes = ref<HkImageAnnotationShape[]>([]);
const tool = ref<HkImageAnnotationTool>("rect");

export default {
  setup() {
    return () => (
      <HkImageViewer src={src} alt="Screenshot">
        {{ overlay: ({ width, height, zoom }: HkImageViewerOverlaySlotProps) => (
          <HkImageAnnotator
            width={width}
            height={height}
            zoom={zoom}
            tool={tool.value}
            modelValue={shapes.value}
            onUpdate:modelValue={(next: HkImageAnnotationShape[]) => {
              shapes.value = next;
            }}
          />
        ) }}
      </HkImageViewer>
    );
  },
};
```

Sous l'outil `select`, l'image vide est la propre surface de préhension de la visionneuse : le rectangle de contact porte `data-hk-viewer-pan` (voir [ImageViewer](./image-viewer.md)), si bien qu'un glissement sur l'espace vide panne l'image avec le curseur main de la visionneuse (`grab` avec zoom, `grabbing` pendant le pan) et désélectionne tout de même à la pression, tandis que les formes et les poignées gardent leurs propres gestes. Les outils de dessin possèdent au contraire toute la surface (un trait ne panne jamais), et un calque `readonly` n'offre aucune prise.

## Exporter l'image annotée

L'exporteur partage les aides géométriques de la surcouche vive, donc l'écran et le bitmap concordent. Les options couvrent la couleur et la largeur de repli, le rayon et les couleurs du badge de numéro, et `crossOrigin` pour les sources distantes.

```hikari tsx
import { ref } from "vue";
import { exportAnnotatedImage, type HkImageAnnotationShape } from "@celestia-island/hikari";

const src = "https://example.com/screenshot.png";
const shapes = ref<HkImageAnnotationShape[]>([]);
const annotatedUrl = ref("");

async function exportAnnotatedCopy() {
  const blob = await exportAnnotatedImage(src, shapes.value, { type: "image/png" });
  annotatedUrl.value = URL.createObjectURL(blob);
}

export default {
  setup() {
    return () => (
      <div>
        <button onClick={() => void exportAnnotatedCopy()}>Export annotated copy</button>
        {annotatedUrl.value && <img src={annotatedUrl.value} alt="Annotated copy" />}
      </div>
    );
  },
};
```

## Choisir une couleur

La palette, l'échantillon et la repeinte viennent tous de la bibliothèque ; l'hôte les câble dans un `HIconButtonGroup` et nomme les échantillons d'après les six clés de hikari elles-mêmes.

```hikari tsx
import { ref } from "vue";
import {
  ANNOTATION_COLOR_PRESETS,
  annotationColorSwatch,
  HIconButtonGroup,
  useI18n,
} from "@celestia-island/hikari";

const color = ref<string>(ANNOTATION_COLOR_PRESETS[0]);
const annotator = ref<{ setSelectedColor: (color: string) => boolean } | null>(null);
const { t } = useI18n();

// The six names travel with every hikari bundle; the key order is the palette's.
const NAMES = ["red", "green", "blue", "yellow", "black", "white"];
const palette = ANNOTATION_COLOR_PRESETS.map((hex, index) => ({
  key: hex,
  label: t(`hikari::attachment.annotate.color.${NAMES[index]}`, hex),
  icon: annotationColorSwatch(hex),
}));

// A press recolours the selection when there is one; either way it becomes
// the colour of the next stroke.
function pick(next: string | string[]) {
  const hex = Array.isArray(next) ? next[0] : next;
  if (!hex) return;
  annotator.value?.setSelectedColor(hex);
  color.value = hex;
}

export default () => (
  <HIconButtonGroup mode="single" options={palette} modelValue={color.value} onUpdate:modelValue={pick} size="sm" />
);
```

Un hôte qui veut d'autres couleurs passe sa propre liste — les préréglages sont une palette, pas une contrainte.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `modelValue` | `Array as PropType<HkImageAnnotationShape[]>` | `() => []` | — |
| `width` | `Number` | — | ✓ |
| `height` | `Number` | — | ✓ |
| `zoom` | `Number` | `1` | — |
| `tool` | `String as PropType<HkImageAnnotationTool>` | `"select"` | — |
| `color` | `String` | `DEFAULT_ANNOTATION_COLOR` | — |
| `strokeWidth` | `Number` | `DEFAULT_ANNOTATION_STROKE_WIDTH` | — |
| `readonly` | `Boolean` | `false` | — |
| `label` | `String` | `undefined` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:modelValue` | `HkImageAnnotationShape[]` |
| `select` | <code>string &#124; null</code> |

<!-- api:end -->
