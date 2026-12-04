---
title: PillToggleGroup Grupo de píldoras alternables
icon: pill
component:
  layer: layer1
  group: choice-controls
  order: 70
  vue: HkPillToggleGroup
---

# PillToggleGroup Grupo de píldoras alternables

`HkPillToggleGroup` es la pista de píldoras segmentadas: una fila de pequeños botones de alternancia que comparten un cromo, donde cada píldora puede estar activa a la vez. Es la contrapartida multiselección de una tira de pestañas: el indicador deslizante de una pestaña dice «una de estas», mientras que el propio tinte de una píldora dice «esta está activa, y puede que sus vecinas también». Recurra a él cuando se conmutan juntas unas cuantas facetas independientes: una barra de filtros, un conjunto de columnas de visualización, las superposiciones de una vista.

- Una elección entre una lista corta es un grupo [HkRadio](./radio.md), o un control segmentado; cinco o más opciones que deban abrir una lista pertenecen a [HkSelect](./select.md).
- Un activado/desactivado independiente que necesite una leyenda pertenece a [HkCheckbox](./checkbox.md); uno que sea un conmutador simple en una fila de formulario es un [HkSwitch](./switch.md).
- Un valor único a lo largo de una pista es un [HkSlider](./slider.md).

## Importación

```tsx
import { HkPillToggleGroup, type HkPillToggleGroupOption, type HkPillTone } from "@celestia-island/hikari";
```

El grupo es deliberadamente fino: `selected` es la única fuente de verdad y el componente nunca la muta: una pulsación informa `toggle(value)`, y su estado vuelve a escribir el nuevo conjunto. La píldora inicial opcional informa `all()` y el host decide qué significa: limpiar el filtro, o elegirlo todo.

## Selección y la píldora «todas»

`options` es la lista, cada entrada un `value`, un `label` y, opcionalmente, un `icon` (un componente o un vnode preconstruido) y un `tone`. `selected` es un `Set` de los valores elegidos; una píldora está activa cuando su valor está en él, y la píldora `allLabel` está activa exactamente cuando no hay nada elegido, que es lo que necesita una faceta que significa «sin restricción». Omita `allLabel` y la píldora inicial no se renderiza en absoluto.

```hikari tsx
import { defineComponent, ref } from "vue";
import { HkPillToggleGroup, type HkPillToggleGroupOption } from "@celestia-island/hikari";
import { Box, Circle, Triangle } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

const facets: HkPillToggleGroupOption[] = [
  { value: "solid", label: "Solid", icon: Box },
  { value: "outline", label: "Outline", icon: Circle },
  { value: "hidden", label: "Hidden", icon: Triangle },
];

export default defineComponent({
  setup() {
    const picked = ref(new Set<string>(["solid"]));

    return () => (
      <div style={column}>
        <HkPillToggleGroup
          label="Layers"
          options={facets}
          selected={picked.value}
          allLabel="All"
          onToggle={(value: string) => {
            const next = new Set(picked.value);
            if (next.has(value)) {
              next.delete(value);
            } else {
              next.add(value);
            }
            picked.value = next;
          }}
          onAll={() => {
            picked.value = new Set<string>();
          }}
        />
        <HkPillToggleGroup label="Layers" options={facets} selected={picked.value} />
      </div>
    );
  },
});
```

## Tonos

`tone` decide el tinte que lleva una píldora mientras está activa. Omítalo —o diga `primary`— para el lavado primario predeterminado; `success`, `secondary`, `warning`, `error` y `muted` retiñen solo la píldora activa, así que una barra de filtros puede mantener la identidad de color propia de cada faceta mientras todas las píldoras comparten el mismo cromo. Una píldora inactiva sigue atenuada diga lo que diga su tono, lo que mantiene legible la pista cuando la mitad está activa.

```hikari tsx
import { HkPillToggleGroup, type HkPillTone, type HkPillToggleGroupOption } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

const lanes: HkPillToggleGroupOption[] = [
  { value: "ok", label: "Healthy", tone: "success" },
  { value: "slow", label: "Slow", tone: "warning" },
  { value: "down", label: "Down", tone: "error" },
  { value: "idle", label: "Idle", tone: "muted" },
];

export default () => (
  <div style={column}>
    <HkPillToggleGroup label="Lane status" options={lanes} selected={new Set(["ok", "slow"])} />
    <HkPillToggleGroup
      label="Lane status"
      options={lanes}
      selected={new Set(["down"])}
      disabled
    />
  </div>
);
```

## La tira desplazable

La pista es una línea que abraza sus píldoras y se desplaza cuando desbordan: la rueda la mueve de lado (una muesca vertical se traduce al eje horizontal), un arrastre con ratón la desplaza, un deslizamiento táctil la desplaza de forma nativa. Cuando la tira desborda levanta un marcador `data-h-overflow` para que el host lo estilice: el componente en sí no incluye ningún difuminado de borde. Una pulsación solo se convierte en desplazamiento cuando el puntero se desvía 5px, así que un clic simple sigue alternando, y el clic que deja un desplazamiento se traga exactamente una vez, así que arrastrar nunca conmuta una faceta por accidente. En teléfonos la pista se relaja de vuelta a un grupo envolvente, donde el desplazamiento no es necesario.

La pista abraza sus píldoras en lugar de llenar el carril, así que un grupo de dos opciones dentro de una celda de tabla estrecha enmarca su propio ancho en lugar de una caja vacía con borde. `disabled` deja inertes todas las píldoras, la de «todas» incluida: un editor deshabilitado no debería ofrecer un conmutador que su host rechazaría.

`renderTrailing` añade su propio nodo después de la etiqueta de una píldora: una llamada por píldora renderizada, con `null` para la de «todas» y el `value` de la opción para el resto. Se reevalúa en cada renderizado, así que el nodo sigue al estado que tenga el host: una flecha de dirección de ordenación, un recuento, una pequeña insignia.

```hikari tsx
import { HkPillToggleGroup, type HkPillToggleGroupOption } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const lane: CSSProperties = { maxWidth: "240px" };

const regions: HkPillToggleGroupOption[] = [
  { value: "north", label: "North" },
  { value: "south", label: "South" },
  { value: "east", label: "East" },
  { value: "west", label: "West" },
  { value: "central", label: "Central" },
  { value: "remote", label: "Remote" },
];

export default () => (
  <div style={lane}>
    <HkPillToggleGroup label="Regions" options={regions} selected={new Set(["east", "west"])} />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `label` | `String` | — | ✓ |
| `options` | `Array as PropType<HkPillToggleGroupOption[]>` | `() => []` | — |
| `selected` | `Object as PropType<Set<string>>` | `() => new Set<string>()` | — |
| `allLabel` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `renderTrailing` | <code>Function as PropType&lt;(value: string &#124; null) =&gt; VNode &#124; undefined&gt;</code> | `undefined` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `toggle` | `string` |
| `all` | — |

<!-- api:end -->

## Accesibilidad

- La pista es un `role="group"` cuyo nombre accesible es `label`, obligatorio, porque un grupo de píldoras sin etiqueta no dice nada sobre qué conmuta.
- Cada píldora es un `<button type="button">` nativo y publica `aria-pressed`, así que su estado activado/desactivado se anuncia en lugar de inferirse del tinte; la píldora de «todas» es una alternancia en el mismo sentido, pulsada mientras no hay nada elegido.
- Cada píldora es alcanzable con Tab y se activa con Enter o Espacio; la pista misma no toma el foco, y el desplazamiento es un gesto de puntero que nunca quita una píldora del orden de tabulación.
- Los iconos son adiciones decorativas a la etiqueta: el nombre de una píldora es siempre su texto, así que una opción solo de icono no es expresable: dé a toda opción un `label`.
- `disabled` fija el atributo nativo `disabled` en todas las píldoras, lo que las quita del orden de tabulación y dice a la tecnología de asistencia que no están disponibles.

## Componentes relacionados

- [HkCheckbox](./checkbox.md) — elecciones independientes, cada una con su leyenda.
- [HkRadio](./radio.md) — una elección entre una lista corta.
- [HkSwitch](./switch.md) — un único activado/desactivado en una fila de formulario.
- [HkSlider](./slider.md) — un valor a lo largo de una pista continua.
- [HkSelect](./select.md) — una lista más larga que abre una superficie.
- [HkButton](./button.md) — una tira de acciones donde cada botón dispara una acción en lugar de retener estado.
