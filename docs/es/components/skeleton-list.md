---
title: SkeletonList Lista de esqueletos
icon: list-start
component:
  layer: layer1
  group: feedback
  order: 70
  vue: HkSkeletonList
---

# SkeletonList Lista de esqueletos

`HkSkeletonList` es el marcador de carga apilado: un bloque con forma de lista de filas, todas de la misma altura y separadas por un único hueco, dibujado mientras las filas reales siguen en camino. Es la comodidad del lado de Vue construida a partir de [HkSkeleton](./skeleton.md), así que una página de lista necesita un componente en lugar de un bucle de átomos.

- Una sola barra, un avatar o un marcador de posición de tamaño arbitrario es un [HkSkeleton](./skeleton.md): este componente solo dibuja filas de ancho completo.
- Una espera cuya forma no es una lista —un gráfico, una tarjeta, una página entera— corresponde a un [HkSpinner](./spinner.md) o a un conjunto de bloques esqueleto colocados a mano.
- Una vez que la petición termina sin ninguna fila, el marcador de posición cede el paso a un [HkEmptyState](./empty-state.md).

## Importación

```tsx
import { HkSkeletonList } from "@celestia-island/hikari";
```

Este componente no tiene contraparte en Rust: el crate espejo solo incluye el átomo [HkSkeleton](./skeleton.md), cuya prop `rows` cubre el mismo caso en el lado de Rust.

## Cantidad, altura y hueco

`count` es cuántas filas dibujar (predeterminado `3`), `itemHeight` la altura de cada una (predeterminado `"40px"`, la altura de una fila de lista típica) y `gap` el espacio entre ellas (predeterminado `"8px"`). Ajuste `count` a las filas que caben sobre el pliegue y no al tamaño de página: una lista de marcadores de posición más larga que la ventana se desplaza sin terminar, que nunca es la impresión que se busca.

```hikari tsx
import { HkSkeletonList } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px" };

export default () => (
  <div style={column}>
    <HkSkeletonList />
    <HkSkeletonList count={5} itemHeight="56px" gap="12px" />
  </div>
);
```

## Tono

`tone` se pasa directamente a los átomos: `primary` (el valor predeterminado) o `muted`, el gris más calmado para una lista que se apoya en un panel tintado. Todas las filas de una misma lista comparten el tono, porque una lista de filas unas claras y otras oscuras se lee como datos y no como un marcador de posición.

```hikari tsx
import { HkSkeletonList } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const panel: CSSProperties = {
  padding: "16px",
  border: "1px solid #e4e4e7",
  borderRadius: "8px",
  background: "#fafafa",
};

export default () => (
  <div style={panel}>
    <HkSkeletonList count={4} itemHeight="48px" tone="muted" />
  </div>
);
```

## Accesibilidad

- La lista lleva `aria-hidden` y cada fila de dentro también: aquí no hay contenido, y un lector de pantalla no debe recorrer una columna de filas vacías.
- El estado de carga corresponde a la región que posee la lista: ponga `aria-busy="true"` en ella mientras se obtienen las filas y retírelo cuando lleguen.
- Mantenga la geometría del marcador de posición cerca de la de las filas reales (altura y hueco): lo importante es reservar el diseño, y una discrepancia produce justo el salto que el esqueleto existe para evitar.
- Como las filas no tienen nombre, la región también necesita su propio texto o título de ocupado; el marcador de posición por sí solo no dice nada a la tecnología de asistencia.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `count` | `Number` | `3` | — |
| `itemHeight` | `String` | `"40px"` | — |
| `gap` | `String` | `"8px"` | — |
| `tone` | `String as PropType<SkeletonTone>` | `"primary"` | — |

<!-- api:end -->

## Componentes relacionados

- [HkSkeleton](./skeleton.md) — el átomo de marcador de posición del que se compone esta lista.
- [HkEmptyState](./empty-state.md) — el panel que mostrar cuando la carga no devuelve nada.
- [HkSpinner](./spinner.md) — el indicador de ocupado para una espera cuyo diseño no es una lista.
- [HkLoadingVeil](./loading-veil.md) — una superposición de bloqueo cuando toda la superficie está esperando.
