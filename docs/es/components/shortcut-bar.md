---
title: Barra de atajos
icon: command
component:
  layer: layer3
  group: window-desktop
  order: 145
  vue: HkShortcutBar
---

# ShortcutBar

`HkShortcutBar` es la tira de botones de atajos que se sitúa sobre un teclado en pantalla en una sesión remota: una fila desplazable horizontalmente de botones de acción, cada uno con una etiqueta y un acorde `HkKbd` opcional. No posee estado de teclado ni transporte: al pulsar un botón emite `action(item)` y el host asocia ese elemento a una secuencia de teclas o a la acción que nombre.

- Úsala para la tira de acordes habituales sobre el teclado remoto (la fila «Space / Ctrl+f / flechas»): una pulsación, una acción del host.
- Los botones son botones de **acción**, no chips de filtro o conmutación: nada queda seleccionado. Cuando la tira elige un valor o alterna filtros, usa [Tabs](./tabs.md) o [PillToggleGroup](./pill-toggle-group.md).
- Este componente es **solo Vue** — no tiene espejo Rust.

## Importación

```tsx
import { HkShortcutBar, type HkShortcutBarItem } from "@celestia-island/hikari";
```

`HkShortcutBar` recibe `items` (obligatorio), `ariaLabel` (obligatorio) y `disabled` (por defecto `false`), y emite `action(item)`.

## Ejemplo en vivo

La tira informa del elemento pulsado y deja al host el significado del atajo. Aquí el manejador solo registra la etiqueta y el acorde recibidos.

```hikari tsx
import { HkShortcutBar, type HkShortcutBarItem } from "@celestia-island/hikari";
import { ref } from "vue";

const items: HkShortcutBarItem[] = [
  { key: "copy", label: "Copy", chord: "Ctrl+C" },
  { key: "paste", label: "Paste", chord: "Ctrl+V" },
  { key: "save", label: "Save", chord: "Ctrl+S" },
  { key: "undo", label: "Undo", chord: "Ctrl+Z", disabled: true },
];
const last = ref("No shortcut pressed.");

export default () => (
  <div>
    <HkShortcutBar
      ariaLabel="Common shortcuts"
      items={items}
      onAction={(item: HkShortcutBarItem) => {
        last.value = `${item.label} (${item.chord ?? "no chord"})`;
      }}
    />
    <p>{last.value}</p>
  </div>
);
```

Un elemento deshabilitado o una tira deshabilitada nunca emiten; el ejemplo mantiene **Undo** deshabilitado mientras los otros tres botones siguen activos.

## Disposición y comportamiento

La tira coloca sus botones en una sola fila sin salto de línea que se desplaza horizontalmente cuando supera su pista; la barra de desplazamiento se oculta y el sobredesplazamiento horizontal queda contenido. Cada botón es `flex: none`, de modo que una tira larga se desplaza en vez de aplastar las etiquetas. Cada elemento renderiza un icono decorativo opcional, la etiqueta y, cuando `chord` está definido, una secuencia de teclas `HkKbd`.

`disabled` en la tira deshabilita todos los botones, mientras que `disabled` en un elemento retira solo ese elemento. Ambos estados se reenvían al atributo nativo `disabled` y ninguno emite `action`. El campo `icon` acepta un componente o un VNode de Vue y siempre se renderiza con `aria-hidden`.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `items` | `Array as PropType<HkShortcutBarItem[]>` | — | ✓ |
| `ariaLabel` | `String` | — | ✓ |
| `disabled` | `Boolean` | `false` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `action` | `HkShortcutBarItem` |

<!-- api:end -->

## Accesibilidad

- La raíz es un `role="group"` nombrado por el `ariaLabel` obligatorio; el host localiza esa cadena.
- Cada elemento es un `<button type="button">` nativo cuyo nombre accesible es la etiqueta, así que el orden de tabulación, el foco y la activación con Intro/Espacio vienen de la plataforma.
- El acorde se renderiza con `HkKbd`, que es `aria-hidden` por contrato; un atajo que deba anunciarse pertenece a la etiqueta del elemento o a la descripción del host.
- La tira nunca expone `aria-pressed` ni estado de selección: sus elementos son acciones, no conmutadores. Los elementos deshabilitados usan el atributo nativo `disabled`.

## Componentes relacionados

- [VirtualKeyboard](./virtual-keyboard.md) — el teclado en pantalla sobre el que suele colocarse esta tira.
- [RemoteInputDock](./remote-input-dock.md) — la barra de acople que aloja el panel de teclado.
- [ActionTileGrid](./action-tile-grid.md) — la cuadrícula de tejas de acción para comandos remotos puntuales.
