---
title: PlaceholderMarquee Marquesina de marcador de posición
icon: type-outline
component:
  layer: layer1
  group: text-inputs
  order: 120
  vue: HkPlaceholderMarquee
---

# PlaceholderMarquee Marquesina de marcador de posición

`HkPlaceholderMarquee` es la estrategia de desbordamiento para un marcador de posición que no cabe en su input. En modo `marquee` la superposición permanece en el DOM como una sonda de medición invisible mientras el texto cabe, y el input del host muestra su marcador de posición nativo; una vez que el texto desborda, la superposición se hace visible, renderiza el texto tres veces lado a lado dentro de una ventana de recorte y desplaza la tira en bucle. El modo `truncate` corta el texto en seco en el borde del contenedor.

No hay espejo de este componente en Rust; es solo de Vue.

- Un presupuesto de tokens con un selector de unidad es [HkTokenInput](./token-input.md); un campo de etiquetas es [HkTagInput](./tag-input.md).
- Un importe monetario es [HkMoneyInput](./money-input.md).

## Importación

```tsx
import { HkPlaceholderMarquee, type PlaceholderVariant } from "@celestia-island/hikari";
```

El componente renderiza solo la superposición; el host posee el input, escucha `overflowChange` y cambia su marcador de posición nativo por esta superposición en ese umbral.

## Marquesina y recorte

`variant="marquee"` (el valor predeterminado) desplaza el desbordamiento; `variant="truncate"` lo recorta con puntos suspensivos. `text` es la cadena del marcador de posición, y un `text` vacío no renderiza absolutamente nada.

```hikari tsx
import { type CSSProperties } from "vue";
import { HkPlaceholderMarquee } from "@celestia-island/hikari";

const stage: CSSProperties = {
  display: "grid",
  gap: "8px",
  padding: "12px 0",
  maxWidth: "240px",
  border: "1px solid #d4d4d8",
  borderRadius: "8px",
  color: "#71717a",
  overflow: "hidden",
};

export default () => (
  <div style={stage}>
    <HkPlaceholderMarquee text="Search across every indexed document" />
    <HkPlaceholderMarquee text="Search across every indexed document" variant="truncate" />
  </div>
);
```

## Velocidad y dirección

`speed` es el recorrido de la tira en píxeles por segundo y vale 24 por defecto. Una velocidad negativa desplaza hacia la derecha (el bucle se reproduce al revés), y una velocidad cero deja la tira quieta como texto estático, igual que una velocidad no finita, que recurre a la tasa predeterminada. El movimiento es CSS puro: una animación de keyframes infinita registrada cuya distancia de bucle y duración viven en propiedades personalizadas en línea, medidas una vez por cambio de geometría y no por fotograma.

```hikari tsx
import { type CSSProperties } from "vue";
import { HkPlaceholderMarquee } from "@celestia-island/hikari";

const stage: CSSProperties = {
  display: "grid",
  gap: "6px",
  padding: "12px 0",
  maxWidth: "200px",
  border: "1px solid #d4d4d8",
  borderRadius: "8px",
  color: "#71717a",
  overflow: "hidden",
};

export default () => (
  <div style={stage}>
    <HkPlaceholderMarquee text="Slow, left to right" speed={8} />
    <HkPlaceholderMarquee text="Fast, right to left" speed={-64} />
    <HkPlaceholderMarquee text="Parked in place" speed={0} />
  </div>
);
```

## Alojarla en un input

La superposición reacciona a la geometría, no a la escritura: un `ResizeObserver` sobre el elemento del host vuelve a medir en cada cambio de tamaño, y los cambios de `text` vuelven a medir tras el siguiente pintado. El umbral propio de la superposición está medio píxel más allá del host —el épsilon mantiene estático un encaje exacto— y expone `setActive(active)` para que el host detenga la tira mientras su input tiene el foco, y `measure()` para forzar una pasada. La superposición es `aria-hidden`, así que nunca compite con el nombre accesible propio del input.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `text` | `String` | `""` | — |
| `variant` | `String as PropType<PlaceholderVariant>` | `"marquee"` | — |
| `speed` | `Number` | `24` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `overflowChange` | `boolean` |

<!-- api:end -->

## Accesibilidad

- La superposición es `aria-hidden="true"`: el marcador de posición superpone texto, nunca llega a ser el nombre ni la descripción del campo.
- La tira desplazante es solo un recurso visual; un usuario de puntero o de teclado lee el `placeholder` / `aria-label` del campo exactamente como antes.
- La animación vive en el compositor y el componente la detiene mientras el input del host tiene el foco, así que no corre bajo un caret activo; el conmutador de contexto de animación (`html[data-css-animations="0"]` y movimiento reducido) también la detiene.

## Componentes relacionados

- [HkMoneyInput](./money-input.md) — un importe monetario sobre texto decimal canónico.
- [HkTokenInput](./token-input.md) — un presupuesto de tokens con un selector de unidad.
- [HkTagInput](./tag-input.md) — un campo de etiquetas ordenado con un catálogo consultable.
- [HkTemplateField](./template-field.md) — el editor para plantillas de relleno `{{ token }}`.
