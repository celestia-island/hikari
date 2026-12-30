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

`HkImageAnnotator` es la mitad editora del par de anotación de imagen. Móntalo en el slot `overlay` de [ImageViewer](./image-viewer.md) con el `{ width, height, zoom }` del slot y un `v-model` de formas: el visor posee la cámara, el anotador posee las marcas. Dibuja en píxeles de imagen, así que sus formas siguen la imagen a través del pan, el zoom y el deslizamiento armado.

- Las formas son `rect`, `ellipse` o `arrow`, en coordenadas de píxeles de imagen. Su orden en el array es el 1..N impreso; una forma lleva un `note` opcional que este componente conserva pero no muestra — la capa de marcadores muestra y edita las notas.
- `tool` lo controla el anfitrión (`select`, `rect`, `ellipse`, `arrow`); `select` mueve formas, las redimensiona desde sus tiradores y deselecciona al pulsar en vacío. Las otras herramientas dibujan una forma nueva al arrastrar.
- Las referencias en píxeles de pantalla se convierten por `zoom`: `strokeWidth` es el ancho en pantalla de un trazo nuevo (guardado por forma en píxeles de imagen), un borrador más corto que cuatro píxeles de pantalla se descarta, y los tiradores permanecen en diez píxeles de pantalla con cualquier zoom.
- Mientras el lienzo tiene el foco: Delete/Backspace elimina la forma seleccionada, Escape cancela un borrador o limpia la selección, Ctrl/Cmd+Z deshace y Shift+Ctrl/Cmd+Z (o Ctrl+Y) rehace.
- La barra de herramientas es del anfitrión: maneja `tool`, llama a los `undo()`, `redo()`, `deleteSelected()`, `setSelectedColor(color)` y `clearSelection()` expuestos, y lee los `canUndo` / `canRedo` expuestos para los estados deshabilitados.
- El selector de color lo dispone el anfitrión y lo alimenta hikari: `ANNOTATION_COLOR_PRESETS` es la paleta de seis muestras (rojo / verde / azul / amarillo / negro / blanco, encabezada por `DEFAULT_ANNOTATION_COLOR`), `annotationColorSwatch(color)` renderiza una muestra para el `icon` de un grupo de botones de icono, y `setSelectedColor` repinta la forma seleccionada como un solo paso de deshacer — responde `false` cuando no hay nada seleccionado, así que el anfitrión entonces solo conserva el color como predeterminado para los trazos nuevos.
- Exporta con `exportAnnotatedImage(src, shapes, options)` (o el síncrono `renderAnnotatedImageCanvas(image, shapes, options)`): primero se dibuja la imagen original, luego las formas en orden del array y por último los números en el punto de insignia de cada forma. La imagen original nunca se modifica — envía el original y la copia anotada en paralelo. Pase `numberOffset` para empezar las insignias en un número corrido cuando un envío abarca varias imágenes.
- `[D]` Solo Vue: no hay espejo Rust para este componente.

## Import

```tsx
import { HkImageAnnotator } from "@celestia-island/hikari";
```

## Composición con ImageViewer

El slot overlay entrega al anotador su marco de espacio de imagen; el anfitrión conserva la lista de formas y la herramienta.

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

Bajo la herramienta `select` la imagen vacía es la propia superficie de agarre del visor: el rectángulo de impacto lleva `data-hk-viewer-pan` (véase [ImageViewer](./image-viewer.md)), así que un arrastre sobre el espacio vacío desplaza la imagen con el cursor de mano del visor (`grab` con zoom, `grabbing` mientras desplaza) y aun así deselecciona al pulsar, mientras las formas y los tiradores conservan sus propios gestos. Las herramientas de dibujo poseen en cambio toda la superficie (un trazo nunca desplaza), y una capa `readonly` no ofrece ningún agarre.

## Exportar la imagen anotada

El exportador usa las mismas ayudas geométricas que la capa viva, así que pantalla y mapa de bits coinciden. Las opciones cubren color y ancho de reserva, radio y colores de la insignia numérica, y `crossOrigin` para fuentes remotas.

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

## Elegir un color

La paleta, la muestra y el repintado vienen todos de la biblioteca; el anfitrión los cablea en un `HIconButtonGroup` y nombra las muestras con las seis claves propias de hikari.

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

Un anfitrión que quiera otros colores pasa su propia lista — los preajustes son una paleta, no una restricción.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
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

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:modelValue` | `HkImageAnnotationShape[]` |
| `select` | <code>string &#124; null</code> |

<!-- api:end -->
