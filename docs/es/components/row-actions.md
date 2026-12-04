---
title: RowActions Acciones de fila
icon: ellipsis
component:
  layer: layer2
  group: tables-lists
  order: 50
  vue: HkRowActions
---

# RowActions Acciones de fila

`HkRowActions` es el `⋯` estándar de la biblioteca en el borde final de una fila de datos. Es un botón de icono fantasma al escalón de tamaño de la plantilla con un nombre accesible localizado, y viene en dos modos: un **disparador** que solo informa de la pulsación (`open`, llevando el propio botón para que una ventana pueda devolverle el foco al cerrarse), y un **menú** que aloja un popup `HkMenu` sobre los elementos que le dé e informa de la elección. El componente existe porque el mismo `HkIconButton` más `MoreHorizontal` se hacía a mano vista tras vista; lo que estandariza es el glifo, el escalón de tamaño, la etiqueta y el aislamiento del clic.

- Recurra a él cuando el menú de opciones de una fila deba abrirse junto a la fila a la que pertenece: filas de tabla, filas de panel, cualquier lista que no sea una lista de tarjetas.
- Posee el recurso, nunca el destino. En modo disparador el consumidor decide qué se abre; en modo menú el popup es el propio de la biblioteca, así que una fila que necesite una ventana en lugar de un menú quiere el modo disparador.
- La pulsación se detiene antes de alcanzar a los ancestros, así que un disparador colocado dentro de una celda o fila clicable abre solo lo suyo. Es el mismo contrato que sigue [CopyBadge](./copy-badge.md), y la razón de que un recorrido a nivel de fila nunca se dispare dos veces.
- **Solo de Vue.** No hay forma en Rust: `packages/components/src` no incluye ningún `RowActions`, y las filas de lista de tarjetas del espejo expresan sus controles por fila mediante el propio array `actions` de [ListRow](./list-row.md). Una página de Rust renderiza su propio botón `⋯` y su menú.

## Importación

```tsx
import { HkRowActions } from "@celestia-island/hikari";
import type { HkMenuItem } from "@celestia-island/hikari";
```

El componente es un único export por defecto del barrel, así que una sola ruta de importación cubre tanto el componente como el tipo de elemento que toma su prop `items`.

## Los dos modos

`label` es el nombre accesible del disparador y, en modo menú, el título del popup. Omitida, recurre al «Row actions» localizado de la biblioteca (`hikari::table.rowActions`), así que un kebab sin nombre nunca llega a la página.

`size` elige un escalón de la escalera de `HkIconButton`: `16 | 24 | 28 | 32 | 36 | 40`, predeterminado `28`, el escalón de plantilla que estandarizó el patrón de gestión de filas. El glifo sigue a la caja: 14 unidades hasta `28`, 16 desde `32`, así que un disparador grande no es un kebab pequeño dentro de un anillo grande. `disabled` atenúa el disparador, se traga la pulsación y le impide abrir el menú.

```hikari tsx
import { HkRowActions } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const page: CSSProperties = { display: "grid", gap: "12px", width: "380px" };
const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px" };
const step: CSSProperties = { display: "flex", alignItems: "center", gap: "12px" };
const name: CSSProperties = { flex: "1 1 auto" };
const opened: string[] = [];

export default () => (
  <div style={page}>
    <div style={row}>
      <span style={name}>api-prod-01</span>
      <HkRowActions
        label="Actions for api-prod-01"
        onOpen={(opener: HTMLElement) => { opened.push(opener.tagName); }}
      />
    </div>
    <div style={step}>
      <HkRowActions size={24} label="Small" />
      <HkRowActions size={28} label="Default" />
      <HkRowActions size={32} label="Medium" />
      <HkRowActions size={40} label="Large" />
      <HkRowActions disabled label="Unavailable" />
    </div>
  </div>
);
```

En ese ejemplo el `opened` es el propósito del modo disparador: la carga de `open` es el propio elemento `<button>` del disparador, así que quien llama puede entregarlo a una ventana de gestión como el elemento al que devolver el foco cuando la ventana se cierre. Nunca es `null`: el componente recurre al elemento clicado si su propio ref no ha aterrizado.

## Modo menú

Pase `items` y el mismo botón pasa a ser el ancla del menú: `aria-haspopup="menu"` y `aria-expanded` aparecen en el disparador, una pulsación alterna el popup, y una fila elegida emite `select` con el `HkMenuItem` entero (después de que el popup se cierre a sí mismo). Todo campo de `HkMenuItem` está disponible —`key`, `label`, `icon`, `danger`, `disabled`, `checked`, `badge`, `children` anidados— porque el popup es el `HkMenu` real y no una copia reducida de él.

`placement` posiciona el emergente de escritorio: `bottom-end` por defecto, porque las filas están en el borde final de la tabla y un panel `bottom-start` colgaría fuera de la pantalla. Bajo el punto de ruptura de 768px de toda la biblioteca el mismo popup se acopla como hoja inferior móvil sobre la superficie de panel compartida, y el posicionamiento deja de aplicarse.

Una segunda pulsación sobre el mismo `⋯` cierra el menú. Eso es deliberado: los pares hechos a mano de kebab más menú que este componente reemplaza alternaban al volver a hacer clic, y la contención de impacto del ancla dentro del popup se tragaría la pulsación de otro modo.

```hikari tsx
import { HkCardList, HkListRow, HkRowActions } from "@celestia-island/hikari";
import type { HkMenuItem } from "@celestia-island/hikari";
import { ExternalLink, KeyRound, Trash2 } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "560px" };
const picked = ref("nothing yet");

const servers = [
  { name: "api-prod-01", address: "10.0.0.11", state: "Running" },
  { name: "api-prod-02", address: "10.0.0.12", state: "Degraded" },
];

const itemsFor = (name: string): HkMenuItem[] => [
  { key: "open", label: `Open ${name}`, icon: ExternalLink },
  { key: "rotate", label: "Rotate key", icon: KeyRound },
  { key: "delete", label: "Delete", icon: Trash2, danger: true },
];

export default () => (
  <div style={frame}>
    <HkCardList>
      {servers.map((server) => (
        <HkListRow
          key={server.name}
          title={server.name}
          subtitle={`${server.address} · ${server.state}`}
          v-slots={{
            trailing: () => (
              <HkRowActions
                label={`Actions for ${server.name}`}
                items={itemsFor(server.name)}
                onSelect={(item: HkMenuItem) => { picked.value = `${server.name}: ${item.label}`; }}
              />
            ),
          }}
        />
      ))}
    </HkCardList>
    <p>Picked: {picked.value}</p>
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `label` | `String` | `undefined` | — |
| `size` | <code>Number as PropType&lt;16 &#124; 24 &#124; 28 &#124; 32 &#124; 36 &#124; 40&gt;</code> | `28` | — |
| `disabled` | `Boolean` | `false` | — |
| `items` | `Array as PropType<HkMenuItem[]>` | `undefined` | — |
| `placement` | <code>String as PropType&lt; "bottom-start" &#124; "bottom-end" &#124; "top-start" &#124; "top-end" &#124; "right-start" &#124; "left-start" &gt;</code> | `"bottom-end"` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `open` | `HTMLElement` |
| `select` | `HkMenuItem` |

<!-- api:end -->

## Accesibilidad

- El disparador es un `<button type="button">` real de `HkIconButton` con `aria-label` de `label` (o del «Row actions» localizado), así que un `⋯` sin texto visible tiene aun así un nombre. Déle una etiqueta por fila («Actions for api-prod-01») cuando haya varias filas en pantalla: «Row actions» repetido veinte veces no nombra nada.
- En modo menú el disparador lleva `aria-haspopup="menu"` y un `aria-expanded` vivo, así que el estado abierto se anuncia y el popup se identifica antes de abrirse. El popup mismo se nombra con `label` (la cabecera de la hoja en móvil, la etiqueta del emergente en escritorio), y sus filas son botones simples alcanzados con Tab en lugar de una estructura `role="menu"`: el contrato completo está en [Menu](./menu.md).
- `disabled` pone el atributo nativo `disabled` en el `<button>` del disparador (a través de `HkIconButton`), así que se anuncia como no disponible y se salta la activación en lugar de tragarse una pulsación en silencio. Use el `disabled` por elemento propio del menú cuando el disparador deba seguir siendo alcanzable y solo algunas entradas estén no disponibles.
- El disparador impide que su clic se propague, lo que evita que una acción de fila dispare además una navegación de fila. No detiene los eventos de teclado: una fila que escuche Enter en su propio manejador `keydown` seguirá viendo la tecla; dé a esa fila la comprobación de objetivo que documenta [ListRow](./list-row.md).
- El glifo es decoración dentro de un botón con nombre; nada se anuncia por él, y ningún estado depende de la forma del glifo.

## Componentes relacionados

- [ListRow](./list-row.md) — la fila de lista de tarjetas, cuyo propio array `actions` es la versión en forma de lista de este recurso.
- [Table](./table.md) — el contenedor donde un disparador `RowActions` es la celda final habitual.
- [Menu](./menu.md) — el popup que monta el modo menú, con sus elementos, posicionamiento y contrato de teclado.
- [IconButton](./icon-button.md) — el botón que compone este componente; úselo directamente cuando el control de fila no sea un `⋯`.
- [CopyBadge](./copy-badge.md) — el otro elemento interactivo que sigue la misma regla de «detener la pulsación» dentro de una celda.
