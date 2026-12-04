---
title: TagDotRow Fila de puntos de etiqueta
icon: rainbow
component:
  layer: layer1
  group: data-display
  order: 80
  vue: HkTagDotRow
  rust: TagDotRow
---

# TagDotRow Fila de puntos de etiqueta

`HkTagDotRow` es una tira horizontal de puntos de color alternables: un punto por etiqueta, la leyenda debajo, una pulsación alterna: el selector de etiquetas del Finder como control. Las etiquetas son ternas `{ key, color, label }` sin dominio: el host posee el vocabulario y sus traducciones, la fila solo posee la geometría y los estados. Habla la especificación unificada de elemento de menú, así que la tira conserva el ritmo de menú dentro de los slots de cabecera y pie de `HkMenu`, en `HkMenuPanel` o en un popover, y crece con los tokens de esa hoja dentro de una hoja móvil.

- Una pulsación solo emite `toggle` con la clave de la etiqueta: nunca cierra un menú circundante, así que varias etiquetas pueden alternarse en una sola visita. El host decide qué significa la alternancia.
- Una etiqueta *aplicada* lleva `data-active`, `aria-pressed="true"` y un anillo suave de su propio color; una no aplicada retrocede al 40% de opacidad en lugar de desaparecer.
- Cuando la lista de etiquetas es larga, consultable o debe crearse en línea, una tira de puntos es el control equivocado: recurra a un selector de etiquetas con su propio campo de búsqueda. Una única etiqueta de solo lectura sobre un contenido es [Tag](./tag.md).

## Importación

```tsx
import { HkTagDotRow, type HkTagDot } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TagDotRow, HkTagDot, EventHandler
use hikari_components::prelude::*; // rsx!, VNode
```

## Etiquetas y sus estados

Cada entrada de `tags` lleva una `key` estable (el valor que devuelve `toggle`), un `color` (cualquier color CSS: hex, `rgb()`, una referencia `var()`; se escribe tal cual en el `--hk-tag-color` del punto), un `label` opcional y las dos marcas `active` / `disabled`. Un punto sin etiqueta renderiza solo el disco; un punto deshabilitado se atenúa mediante el atributo nativo `disabled` y nunca alterna.

```hikari tsx
import { HkTagDotRow, type HkTagDot } from "@celestia-island/hikari";

const tags: HkTagDot[] = [
  { key: "red", color: "#ef4444", label: "Red", active: true },
  { key: "amber", color: "#f59e0b", label: "Amber" },
  { key: "green", color: "#22c55e", label: "Green" },
  { key: "blue", color: "#3b82f6", label: "Blue", disabled: true },
  { key: "violet", color: "var(--hk-color-primary, #8b5cf6)" },
];

export default () => <HkTagDotRow tags={tags} label="Tags" />;
```

```hikari rust
rsx! {
    TagDotRow {
        label: Some("Tags".to_string()),
        tags: vec![
            HkTagDot { key: "red".to_string(), color: "#ef4444".to_string(), label: Some("Red".to_string()), active: true, ..Default::default() },
            HkTagDot { key: "amber".to_string(), color: "#f59e0b".to_string(), label: Some("Amber".to_string()), ..Default::default() },
            HkTagDot { key: "green".to_string(), color: "#22c55e".to_string(), label: Some("Green".to_string()), ..Default::default() },
            HkTagDot { key: "blue".to_string(), color: "#3b82f6".to_string(), label: Some("Blue".to_string()), disabled: true, ..Default::default() },
            HkTagDot::new("violet", "var(--hk-color-primary, #8b5cf6)"),
        ],
    }
}
```

La tira de Vue de abajo está en vivo: pulsar un punto cambia su marca `active` en el estado local, así que el anillo aplicado y los discos atenuados se mueven con sus pulsaciones. El fence de Rust de arriba es la misma tira como foto fija: la instantánea muestra una etiqueta aplicada, dos vivas y una deshabilitada, y nada se mueve en ella hasta que el host vuelva a renderizar con nuevas marcas `active`.

## Alternar

`toggle` se dispara con la `key` de la etiqueta: una vez por pulsación, solo en puntos vivos. La fila no guarda estado propio: vuelve a renderizarse a partir de las `tags` que devuelva, así que un host que descarte el evento renderiza una tira que nunca cambia. En el ejemplo de Vue la clave pulsada se alterna en un array local; el espejo de Rust toma un manejador y renderiza la misma tira fija, porque la puerta corre sin navegador.

```hikari tsx
import { ref } from "vue";
import { HkTagDotRow, type HkTagDot } from "@celestia-island/hikari";

const palette: HkTagDot[] = [
  { key: "urgent", color: "#ef4444", label: "Urgent" },
  { key: "review", color: "#f59e0b", label: "Review" },
  { key: "shipped", color: "#22c55e", label: "Shipped" },
];
const applied = ref<string[]>([]);

const onToggle = (key: string) => {
  applied.value = applied.value.includes(key)
    ? applied.value.filter((entry) => entry !== key)
    : [...applied.value, key];
};

export default () => (
  <HkTagDotRow
    label="Tags"
    tags={palette.map((tag) => ({ ...tag, active: applied.value.includes(tag.key) }))}
    onToggle={onToggle}
  />
);
```

```hikari rust
rsx! {
    TagDotRow {
        label: Some("Tags".to_string()),
        tags: vec![
            HkTagDot { key: "urgent".to_string(), color: "#ef4444".to_string(), label: Some("Urgent".to_string()), active: true, ..Default::default() },
            HkTagDot { key: "review".to_string(), color: "#f59e0b".to_string(), label: Some("Review".to_string()), ..Default::default() },
            HkTagDot { key: "shipped".to_string(), color: "#22c55e".to_string(), label: Some("Shipped".to_string()), ..Default::default() },
        ],
        on_toggle: Some(EventHandler::new(|_key: String| {})),
    }
}
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `tags` | `Array as PropType<HkTagDot[]>` | — | ✓ |
| `label` | `String` | `undefined` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `toggle` | — |

### Rust

**Propiedades** — `TagDotRow`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `tags` | `Vec<HkTagDot>` | `[]` | The tags in render order (Vue: `tags`, required there; the Rust default is the empty strip, which renders the group shell only). |
| `label` | `Option<String>` | `None` | Accessible name for the whole group (Vue: `label`; absent → no `aria-label` attribute, exactly like Vue's undefined). |
| `on_toggle` | `Option<EventHandler<String>>` | `None` | A dot was pressed; carries the tag `key` (Vue: the `toggle` emit). |

<!-- api:end -->

## Accesibilidad

- La raíz es un `div` con `role="group"`; `label` pasa a ser su `aria-label`. Sin ella el grupo no tiene nombre propio: los botones individuales sí.
- Cada punto es un `<button type="button">` real cuyo nombre accesible es su `label`, o su `key` cuando la etiqueta no tiene leyenda. El color nunca es el único canal: un punto aplicado es además `aria-pressed="true"`.
- `aria-pressed` está siempre presente (nunca se omite), así que un lector de pantalla anuncia tanto el estado activado como el desactivado, a diferencia del marcador `data-active`, que solo indica presencia y que la hoja usa para el anillo.
- Una etiqueta deshabilitada lleva el atributo nativo `disabled`, así que el orden de tabulación la salta y se anuncia como no disponible en lugar de ignorar la pulsación en silencio.
- El `title` nativo es una separación deliberada: Vue lo omite a propósito (el span de leyenda ya muestra la etiqueta, y `aria-label` cubre el caso de solo punto), mientras el espejo de Rust emite `title={label}` siempre que haya leyenda, así que la información sobre herramientas de puntero solo existe allí.

## Componentes relacionados

- [Tag](./tag.md) — una única etiqueta de solo lectura para un contenido.
- [HkIconChip](./icon-chip.md) — un glifo inicial decorativo, cuando la marca es un icono en lugar de un color.
- [HkStatusPill](./status-pill.md) — una lectura de estado compacta que no es un control.
