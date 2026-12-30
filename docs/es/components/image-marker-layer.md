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

`HkImageMarkerLayer` es la mitad danmaku de la anotación de imagen: cada forma que lleva un `note` recibe un marcador en su punto de insignia —el mismo punto que el exportador numera—, plegado en un punto hasta que el usuario lo pasa o toca. El marcador abierto muestra la nota en un [Popover](./popover.md): anclado junto al punto en un escritorio, subiendo como hoja inferior en un teléfono, con el cuerpo de la nota en un contenedor desplazable de altura limitada. El slot `editor` es donde el anfitrión monta su propia entrada; la capa solo posee el estado abierto y el ida y vuelta de `update`.

- Los marcadores son `<circle>` en píxeles de imagen dentro del slot `overlay` del visor; el punto mantiene un tamaño de pantalla constante mediante `zoom`. Una forma sin nota no tiene marcador — la nota es el marcador.
- Un clic, Enter o Espacio alterna el marcador; `openOnHover` (predeterminado en escritorio) lo abre al pasar tras una breve demora; Escape, el fondo o un clic fuera lo cierran. El punto abierto crece a 18 píxeles de pantalla (o mantiene `dotSize` si el anfitrión lo hace mayor) y cambia de color.
- El título de la popover es el número impreso de la forma (orden del array), de modo que la nota se lee con el mismo número que el mapa de bits exportado.
- La popover lleva un relleno de contenido — `popoverPadding`, el paso de relleno de contenedor compartido, `sm` (8px) por defecto —, no el relleno de menú de 4px del cromo de cristal: el slot `editor` suele ser una caja de entrada con borde, y a 4px sus esquinas chocaban con las del panel, mientras que 12px se leía como un hueco suelto alrededor (informe del usuario 2026-12-30). El anfitrión reajusta el paso por instancia.
- El cuerpo de la nota se desplaza dentro de `HkScrollContainer` (escritorio: limitado a `min(40vh, 14rem)`; la forma hoja la limita el max-height de la propia popover). Las notas más largas que `maxNoteLength` se truncan con puntos suspensivos.
- El slot `editor` recibe `{ shape, note, commit, close }`: llame a `commit(text)` para emitir `update(id, text)`; una nota vacía pide al anfitrión que la borre — el marcador se cierra cuando el anfitrión reescribe la nota vacía. El array de formas pertenece al anfitrión, que aplica la actualización.
- Un marcador cuya forma desaparece o pierde su nota se cierra solo — también dentro del retardo de hover; cambiar el tamaño de la imagen (`width` / `height`) cierra la capa. Un cambio de zoom re-ancla la popover abierta a la nueva posición de su punto (el anfitrión no ve ningún par cerrar/abrir).
- El nombre accesible de la popover (y el título de la hoja en teléfono) es el número impreso, o lo que devuelva `markerTitle(index, note)` — la capa no lleva texto propio. El nombre accesible de un punto es la primera línea de la nota, recortada a `ariaExcerptLength`.
- Montada junto a su editor hermano dentro de la misma capa del visor, la capa de marcadores cede el puntero mientras el editor mantiene una selección (`.hk-image-viewer-overlay:has(.hk-image-annotator.is-selecting) .hk-image-marker { pointer-events: none }`), así que una esquina que lleva punto y tirador sigue pudiendo arrastrarse; el marcador vuelve a ser clicable en cuanto se limpia la selección. El selector `:has()` requiere un motor evergreen (Chrome/Edge 105+, Firefox 121+, Safari 15.4+), el mismo suelo que asumen las demás hojas `:has()` de hikari.
- La instancia expone `open(id)` (se ancla al punto de esa forma; se rechaza una forma sin nota y también una cuyo punto aún no se ha renderizado — llame tras el render), `close()` y `openId` para que un anfitrión impulse la capa desde su propia barra de herramientas.
- `[D]` Solo Vue: no hay espejo Rust para este componente.

## Import

```tsx
import { HkImageMarkerLayer } from "@celestia-island/hikari";
```

## Composición con el visor

El slot overlay entrega a la capa su marco de espacio de imagen; el anfitrión conserva la lista de formas y reescribe las notas.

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

## Editar la nota en la entrada del anfitrión

El slot editor es sin opinión: aquí un textarea y dos botones, en chest el compositor de conversación (voz incluida).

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

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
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

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update` | `string, string` |
| `open` | <code>string &#124; null</code> |

<!-- api:end -->
