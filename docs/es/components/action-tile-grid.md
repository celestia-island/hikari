---
title: Cuadrícula de tejas de acción
icon: layout-grid
component:
  layer: layer3
  group: window-desktop
  order: 155
  vue: HkActionTileGrid
---

# ActionTileGrid

`HkActionTileGrid` es una cuadrícula de tejas de acción: botones pulsables con un icono sobre una etiqueta y una descripción opcional, para acciones remotas puntuales como «cambiar orientación», «mostrar todas las ventanas» y «mostrar escritorio». No guarda estado de selección: cada pulsación emite `action(item)` y el host realiza el trabajo.

- Úsala para un grupo de comandos puntuales en una superficie remota, dispuestos en una cuadrícula CSS fija o adaptativa.
- No es una cuadrícula de selección: ninguna teja queda seleccionada ni se dibuja celda de marca. Para elegir un valor de un conjunto usa `HkSelectionGrid`; para añadir o soltar elementos usa [AddTile](./add-tile.md).
- Este componente es **solo Vue** — no tiene espejo Rust.

## Importación

```tsx
import { HkActionTileGrid, type HkActionTileItem } from "@celestia-island/hikari";
```

`HkActionTileGrid` recibe `items` (obligatorio), `label` (obligatorio), `columns` (`2`, `3` o `4`, por defecto `2`), `minItemWidth` y `dense` (por defecto `false`), y emite `action(item)`.

## Ejemplo en vivo

Cada teja informa de su propio elemento al pulsarse; el host decide si eso significa un bloqueo de orientación, una acción de nodo u otra cosa.

```hikari tsx
import { HkActionTileGrid, type HkActionTileItem } from "@celestia-island/hikari";
import { ref } from "vue";

const items: HkActionTileItem[] = [
  { key: "rotate", label: "Switch orientation", description: "Lock landscape" },
  { key: "windows", label: "Show all windows" },
  { key: "desktop", label: "Show desktop", tone: "danger" },
  { key: "lock", label: "Lock screen", disabled: true },
];
const log = ref<string[]>([]);

export default () => (
  <div>
    <HkActionTileGrid
      label="Remote actions"
      items={items}
      columns={2}
      onAction={(item: HkActionTileItem) => {
        log.value = [...log.value, item.label].slice(-4);
      }}
    />
    <p>{log.value.join(" · ") || "No action yet."}</p>
  </div>
);
```

La teja **Lock screen** deshabilitada se ve pero no se puede pulsar, mientras que la teja **Show desktop** en tono danger emite como las demás.

## Disposición y comportamiento

Cada teja es un `button.hk-action-tile` de ancho completo con el icono sobre la etiqueta y la descripción opcional debajo. `columns` fija una cuadrícula CSS de `2`, `3` o `4` pistas iguales; definir `minItemWidth` cambia a pistas adaptativas donde cada una mide al menos ese ancho (limitado al ancho del contenedor) y tiene prioridad sobre `columns`. `dense` aprieta el relleno y el espacio. Por debajo de 640 px, las rejillas fijas de 3 y 4 columnas se reducen a dos columnas, y por debajo de 420 px, toda rejilla fija se reduce a una sola columna.

El `disabled` de un elemento se reenvía al atributo nativo del botón y suprime `action`. `tone: "danger"` pinta la teja con los tokens danger existentes sin añadir colores; el campo `icon` acepta un componente o un VNode de Vue y se renderiza con `aria-hidden`.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `items` | `Array as PropType<HkActionTileItem[]>` | — | ✓ |
| `columns` | `Number as PropType<ActionTileGridColumns>` | `2` | — |
| `minItemWidth` | `Number` | `undefined` | — |
| `label` | `String` | — | ✓ |
| `dense` | `Boolean` | `false` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `action` | `HkActionTileItem` |

<!-- api:end -->

## Accesibilidad

- La raíz es un `role="group"` nombrado por el `label` obligatorio; el host localiza esa cadena.
- Cada teja es un `<button type="button">` nativo cuyo nombre accesible es la etiqueta, así que el foco, el orden de tabulación y la activación con Intro/Espacio vienen de la plataforma.
- El envoltorio del icono es `aria-hidden`, así que la tecnología asistiva lee la etiqueta una vez, nunca un nombre de icono duplicado.
- La cuadrícula no expone `aria-pressed` ni estado de selección: son acciones, no conmutadores. Una teja deshabilitada usa el atributo nativo `disabled` y no emite `action`.

## Componentes relacionados

- [ShortcutBar](./shortcut-bar.md) — la tira de chips de atajos sobre el teclado remoto.
- [AddTile](./add-tile.md) — la teja de añadir / soltar para hacer crecer una lista.
- [SectionCard](./section-card.md) — el envoltorio de sección que suele agrupar una fila de tejas de acción.
