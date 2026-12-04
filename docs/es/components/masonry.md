---
title: Masonry Mampostería
icon: brick-wall
component:
  layer: layer2
  group: scroll-layout
  order: 100
  vue: HkMasonry
---

# Masonry Mampostería

`HkMasonry` es una mampostería ligera y medida: el flujo de elementos se empaqueta en columnas flex independientes, cada tarjeta colocada en la columna actualmente **más corta** por su altura **medida**, así que cada columna se lee como una pila contigua: una tarjeta tras otra, nunca una banda de fila que espera a su vecina más alta. No posee desplazamiento ni virtualización; es un bloque simple que se dimensiona a partir de su contenido.

- El hermano virtualizado, dueño del desplazamiento y agrupado en cubos es [HkWaterfall](./waterfall.md). Recurra a este componente cuando el conjunto de tarjetas sea acotado y viva dentro de una superficie que el host ya desplaza: el cuerpo de un modal, un cajón de ajustes, una sección de página.
- Una lista de tarjetas en una sola columna es un `HkCardList`; si todas las tarjetas tienen la misma altura, una cuadrícula corriente es más simple que empaquetar.
- El componente incluye una forma de Vue y ningún espejo en Rust, así que un host de Rust en la misma superficie conserva su propia disposición.

## Importación

```tsx
import { HkMasonry, type MasonryCardSlotProps } from "@celestia-island/hikari";
```

No hay contrapartida en Rust: `packages/components/src` no lleva ningún `Masonry` ni ninguna primitiva de mampostería, así que el empaquetado existe solo en el lado de Vue.

## Empaquetado medido

Cada tarjeta está en un envoltorio que el componente observa con un `ResizeObserver`: cuando el contenido de una tarjeta cambia de altura —filas que se sustituyen en su sitio— se informa la nueva altura y todo lo que hay debajo se vuelve a empaquetar. El envoltorio es transparente a la disposición (`min-width: 0`) y existe para que el observador tenga una caja estable por clave, sea lo que sea lo que renderice la tarjeta. Un informe de altura cero (un subárbol `display: none`) se ignora, así que una tarjeta oculta conserva su última altura conocida en lugar de envenenar la tabla.

Esta es la razón de que la disposición sean columnas flex y no multicol de CSS: un equilibrador multicol fragmenta el contenido y puede quedarse obsoleto, conservando la altura de columna anterior al cambio y recortando tarjetas en el borde inferior antiguo; las columnas flex no tienen nada que fragmentar: una tarjeta se coloca entera o la disposición es incorrecta.

```hikari tsx
import { HkMasonry, HkCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

interface Note { id: string; title: string; lines: string[] }

const notes: Note[] = [
  { id: "a", title: "Short", lines: ["One line."] },
  { id: "b", title: "Tall", lines: ["First.", "Second.", "Third."] },
  { id: "c", title: "Medium", lines: ["First.", "Second."] },
  { id: "d", title: "Short", lines: ["One line."] },
];

const frame: CSSProperties = { maxWidth: "520px" };

export default () => (
  <div style={frame}>
    <HkMasonry
      items={notes}
      columns={2}
      itemKeyOf={(item) => (item as Note).id}
      ariaLabel="Notes"
      v-slots={{
        card: ({ item }: { item: unknown }) => (
          <HkCard title={(item as Note).title}>
            {(item as Note).lines.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </HkCard>
        ),
      }}
    />
  </div>
);
```

## Columnas

`columns` es un recuento o `"auto"` (el valor predeterminado); `"auto"` deriva el recuento del ancho medido de la raíz y de `columnMinWidth` (220px por defecto), nunca por debajo de uno. Como toda columna comparte `flex: 1 1 0`, una altura medida en una columna sigue siendo válida en todas las demás: ese punto fijo es la razón de que el bucle de medir y empaquetar converja tras una redistribución en lugar de oscilar.

Los elementos recorren **primero → último** hacia la columna actualmente más corta, así que el empaquetado conserva el orden de lectura en la medida en que las alturas lo permiten. Una altura que los observadores aún no han informado cuenta como **una unidad** en lugar de cero: con ceros simples todos los totales seguirían iguales y el recorrido dejaría todo el flujo atascado en la primera columna, así que un flujo sin medir se empaqueta de forma codiciosa por recuento y se corrige en la primera pasada de observación.

Las columnas se separan con márgenes entre hermanos, nunca con un `gap` de contenedor, así que una columna vacía colapsada no cuesta separación en ninguno de sus bordes: una columna sin tarjetas (menos elementos que columnas) colapsa a ancho cero en lugar de dejar a la superviviente a medio ancho junto a un fantasma. Los hosts ajustan la densidad con la propiedad personalizada `--hk-masonry-gap`, que gobierna tanto la separación vertical entre tarjetas como el margen horizontal entre hermanos.

```hikari tsx
import { HkMasonry, HkCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const labels = ["A", "B", "C", "D", "E", "F"];

const frame: CSSProperties = { maxWidth: "560px", ["--hk-masonry-gap" as string]: "16px" };

export default () => (
  <div style={frame}>
    <HkMasonry
      items={labels}
      columns="auto"
      columnMinWidth={160}
      itemKeyOf={(item) => String(item)}
      ariaLabel="Cards"
      v-slots={{ card: ({ item }: { item: unknown }) => <HkCard title={String(item)}><p>Body</p></HkCard> }}
    />
  </div>
);
```

## Vacío y claves

`itemKeyOf` aporta la identidad estable por la que se indexan la tabla de alturas y los movimientos entre columnas; sin él, el índice posicional indexa el flujo, que sigue renderizándose pero vuelve a medir cada envoltorio cada vez que se quita un elemento del medio. Un array `items` vacío renderiza el slot `empty` en lugar de las columnas, dentro de la misma raíz.

```hikari tsx
import { HkMasonry, HkEmptyState } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { maxWidth: "480px" };

export default () => (
  <div style={frame}>
    <HkMasonry
      items={[]}
      ariaLabel="Notes"
      v-slots={{ empty: () => <HkEmptyState title="Nothing pinned yet" description="Pin a note to see it here." /> }}
    />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `items` | `Array as PropType<readonly unknown[]>` | — | ✓ |
| `itemKeyOf` | `Function as PropType<(item: unknown, index: number) => string>` | `undefined` | — |
| `columns` | <code>[Number, String] as PropType&lt;number &#124; "auto"&gt;</code> | `"auto"` | — |
| `columnMinWidth` | `Number` | `220` | — |
| `ariaLabel` | `String` | `undefined` | — |

<!-- api:end -->

## Accesibilidad

- La raíz toma su nombre de `ariaLabel`; sin él la mampostería es un `div` sin nombre y un usuario de lector de pantalla se encuentra sus tarjetas sin ninguna región por la que saltar.
- El orden de lectura es el orden del DOM de las columnas, y el empaquetado recorre el flujo primero → último por columna más corta, así que la posición en el DOM de una tarjeta no es su posición en `items`. Cuando el orden del flujo importe, dé a cada tarjeta su propio título y deje que el título sea la unidad navegable.
- El envoltorio medido es transparente a la disposición y no lleva semántica propia, así que el nombre accesible propio de la tarjeta sigue siendo el de la tarjeta.
- El componente no añade manejo de teclado: cualquier parada de foco es del contenido, en el orden normal del documento.

## Componentes relacionados

- [Waterfall](./waterfall.md) — el hermano virtualizado, dueño del desplazamiento y agrupado en cubos, para flujos de chat.
- `CardList` — la lista de tarjetas de una sola columna con paginación y estado vacío.
- [Card](./card.md) — la tarjeta que suele renderizar el slot `card`.
- [EmptyState](./empty-state.md) — el panel que suele renderizar el slot `empty`.
