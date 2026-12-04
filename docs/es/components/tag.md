---
title: Tag Etiqueta
icon: tag
component:
  layer: layer1
  group: data-display
  order: 40
  vue: HkTag
---

# Tag Etiqueta

`HkTag` es el chip de Vue: una etiqueta compacta codificada por tono para un token, un filtro o una selección, con un glifo inicial opcional y un botón de cerrar opcional cuya × la quita. El botón de cerrar es el botón de icono estándar de la biblioteca en su escalón de 16px, así que el chip y el resto del cromo comparten una sola gramática de botón. Recurra a él cuando el usuario pueda ver —o descartar— una entidad adjunta a algo.

- Solo de Vue: la raíz del crate no tiene espejo de esta página. Un componente de Rust con el mismo nombre, `Tag`, es la superficie de migración más antigua con un marcado distinto; está documentado en [Tag (legacy)](./tag-legacy.md), y los dos **no** son espejos uno del otro.
- Un estado estático que no puede descartarse es un [Badge](./badge.md).
- Un campo que recoge varias etiquetas en un valor de array es [HkTagInput](./tag-input.md); compone chips como este dentro del campo.

## Importación

```tsx
import { HkTag } from "@celestia-island/hikari";
```

El nombre de Vue se exporta tanto como `HkTag` como con el alias corto `HTag`; los ejemplos usan `HkTag`. El elemento es un `<span>`, así que una etiqueta que también sea un botón o un enlace es una composición que construye el host, no una prop.

## Variantes

Seis tonos: `default`, `primary`, `success`, `warning`, `danger` e `info`. Cada uno fija el tinte, la tinta y el borde del chip desde la paleta del tema.

```hikari tsx
import { HkTag } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkTag>Default</HkTag>
    <HkTag variant="primary">Primary</HkTag>
    <HkTag variant="success">Success</HkTag>
    <HkTag variant="warning">Warning</HkTag>
    <HkTag variant="danger">Danger</HkTag>
    <HkTag variant="info">Info</HkTag>
  </div>
);
```

## Tamaños y un glifo inicial

`size` tiene dos escalones, `sm` y `md` (el predeterminado). El slot `#icon` se renderiza en un `span.hk-tag-icon` antes del texto, con opacidad reducida, y se dimensiona con el glifo que se le ponga: el chip mismo no tiene prop de icono.

```hikari tsx
import { HkTag } from "@celestia-island/hikari";
import { HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkTag size="sm">Small</HkTag>
    <HkTag>Medium</HkTag>
    <HkTag variant="primary" v-slots={{ icon: () => <HkIcon name="Star" size={16} /> }}>
      Starred
    </HkTag>
    <HkTag variant="info" v-slots={{ icon: () => <HkIcon name="Info" size={16} /> }}>
      Info
    </HkTag>
  </div>
);
```

## Cerrable

`closable` añade el botón de cerrar, que emite `close` al pulsar y no hace nada más por sí mismo: el chip no se quita a sí mismo de la página, así que el host posee la lista y descarta la entrada. `closeLabel` pasa a ser el `aria-label` de ese botón; dejarlo sin definir conserva el marcado previo a la prop byte a byte, lo cual importa porque el botón carece de nombre de otro modo.

El ejemplo de abajo mantiene su propia lista para que la eliminación sea visible: pulsar una × descarta la etiqueta, y las etiquetas vuelven al recargar el ejemplo.

```hikari tsx
import { ref } from "vue";
import { HkTag } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => {
  const topics = ref(["design", "widgets", "release"]);
  return (
    <div style={row}>
      {topics.value.map((topic) => (
        <HkTag
          key={topic}
          variant="primary"
          closable
          closeLabel={`Remove ${topic}`}
          onClose={() => {
            topics.value = topics.value.filter((entry) => entry !== topic);
          }}
        >
          {topic}
        </HkTag>
      ))}
      <HkTag closable={false}>{topics.value.length} left</HkTag>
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
| `variant` | `String as PropType<TagVariant>` | `"default"` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |
| `closable` | `Boolean` | `false` | — |
| `closeLabel` | `String` | `undefined` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `close` | — |

<!-- api:end -->

## Accesibilidad

- El chip es un `<span>` sin rol: no es enfocable y no añade nada al orden de tabulación. Solo es alcanzable el botón de cerrar, y es el botón de icono, así que toma el foco como el resto del cromo.
- El botón de cerrar no tiene texto visible, así que su nombre debe venir de `closeLabel`. Sin él el botón se anuncia como un botón sin nombre; un usuario de lector de pantalla no puede distinguir «Remove release» de «Remove widgets».
- No ponga contenido interactivo que no sea el botón de cerrar dentro de una etiqueta: un enlace o botón anidado dentro de un chip no interactivo se lee como un control suelto.
- El texto es la etiqueta; el tono nunca es el mensaje, así que mantenga el significado en palabras.

## Componentes relacionados

- [Tag (legacy)](./tag-legacy.md) — la superficie de migración de Rust con el mismo nombre, que no es un espejo de este chip.
- [Badge](./badge.md) — una etiqueta estática codificada por tono sin botón de cerrar.
- [HkTagInput](./tag-input.md) — el campo que convierte una lista de etiquetas en un valor de array.
- [HkCornerBadge](./corner-badge.md) — una marca anclada a la esquina de otro elemento.
