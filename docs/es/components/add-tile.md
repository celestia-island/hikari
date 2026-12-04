---
title: AddTile Mosaico de añadir
icon: square-dashed
component:
  layer: layer1
  group: buttons
  order: 50
  vue: HkAddTile
---

# AddTile Mosaico de añadir

`HkAddTile` es el mosaico discontinuo que invita a una acción: el estado vacío de una lista o un panel, la fila de «añadir uno más» al final de una lista, la zona de soltada de archivos. Es un único elemento con tres formas: el bloque centrado (el predeterminado), la fila delgada `compact` y la zona `droppable` que también acepta arrastres de archivos.

- La acción principal de la página es un [Button](./button.md) o un [HkFab](./fab.md); el mosaico de añadir es para hacer crecer el contenido que ya está en pantalla.
- Para un menú con varias cosas que añadir, use un botón con un menú; el mosaico lleva una sola acción.

## Importación

```tsx
import { HkAddTile } from "@celestia-island/hikari";
```

Este componente solo se incluye en la biblioteca de Vue; no tiene espejo en Rust.

## Estado vacío

El mosaico predeterminado es un bloque centrado —glifo encima de la leyenda— y todo el mosaico es el objetivo de clic. `disabled` lo desactiva por completo.

```hikari tsx
import { HkAddTile } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" };

export default () => (
  <div style={row}>
    <HkAddTile>Add your first source</HkAddTile>
    <HkAddTile disabled>Unavailable in read-only mode</HkAddTile>
  </div>
);
```

## Final de lista

`compact` convierte el mosaico en una fila delgada alineada al inicio que se lee como el último miembro de una lista en lugar de como un botón flotando debajo.

```hikari tsx
import { HkAddTile } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const item: CSSProperties = { padding: "8px 12px", border: "1px solid #e4e4e7", borderRadius: "6px" };
const list: CSSProperties = { display: "flex", flexDirection: "column", gap: "8px", maxWidth: "360px" };

export default () => (
  <div style={list}>
    <div style={item}>Field: Title</div>
    <div style={item}>Field: Owner</div>
    <HkAddTile compact>Add another field</HkAddTile>
  </div>
);
```

## Interacción

`click` se dispara desde todo el mosaico. El ejemplo añade una fila en cada pulsación.

```hikari tsx
import { ref } from "vue";
import { HkAddTile } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const item: CSSProperties = { padding: "8px 12px", border: "1px solid #e4e4e7", borderRadius: "6px" };
const list: CSSProperties = { display: "flex", flexDirection: "column", gap: "8px", maxWidth: "360px" };

export default () => {
  const fields = ref(["Title", "Owner"]);
  return (
    <div style={list}>
      {fields.value.map((field, index) => (
        <div key={index} style={item}>
          Field: {field}
        </div>
      ))}
      <HkAddTile
        compact
        onClick={() => {
          fields.value.push(`Field ${fields.value.length + 1}`);
        }}
      >
        Add another field
      </HkAddTile>
    </div>
  );
};
```

## Zona de soltada

`droppable` acepta arrastres de archivos: el mosaico adopta el lavado de arrastre por encima mientras hay archivos sobre él, y una soltada con al menos un archivo emite `drop-files` con el `File[]` y el evento nativo. Las soltadas de cualquier cosa que no sean archivos se ignoran, así que el evento siempre lleva al menos un archivo. El host decide qué significan los archivos. Note el nombre del manejador: el evento se declara `drop-files`, así que en TSX su prop es `onDrop-files`.

```hikari tsx
import { ref } from "vue";
import { HkAddTile } from "@celestia-island/hikari";

export default () => {
  const names = ref<string[]>([]);
  return (
    <div>
      <HkAddTile
        droppable
        onDrop-files={(files) => {
          names.value = files.map((file) => file.name);
        }}
      >
        Drop files here, or click to browse
      </HkAddTile>
      <p>{names.value.length === 0 ? "No files yet." : `Dropped: ${names.value.join(", ")}`}</p>
    </div>
  );
};
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `disabled` | `Boolean` | `false` | — |
| `droppable` | `Boolean` | `false` | — |
| `compact` | `Boolean` | `false` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `click` | `MouseEvent` |
| `drop-files` | `File[], DragEvent` |

<!-- api:end -->

## Accesibilidad

- El mosaico es un `<button type="button">` real: es enfocable y reacciona a Enter y Espacio; la leyenda es su nombre accesible.
- Un mosaico deshabilitado rechaza los arrastres además de los clics: nunca cancela `dragover`, así que el navegador no permite la soltada.
- `icon` toma un componente (estilo lucide); un slot `icon` sustituye el glifo predeterminado por cualquier nodo renderizable.

## Componentes relacionados

- [Button](./button.md) — una acción que no está atada a una lista.
- [HkFab](./fab.md) — la acción de «crear» de toda la página.
