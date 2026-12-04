---
title: EdgeGlow Resplandor de borde
icon: zap
component:
  layer: layer2
  group: scroll-layout
  order: 40
  vue: HkEdgeGlow
---

# EdgeGlow Resplandor de borde

`HkEdgeGlow` es el único pintor de resplandor de borde de la biblioteca: una banda de degradado difuminada dispuesta a lo largo de uno o más bordes de su padre posicionado. Las superficies de desplazamiento lo usan para decir que aún hay contenido oculto más allá de un borde; cualquier otra cosa que recorte —un gráfico, un carrusel, una cabecera fija— puede montarlo directamente en lugar de reescribir la misma receta de pseudo-elemento.

- La banda dentro de una región de desplazamiento normalmente se monta por usted: [HkScrollContainer](./scroll-container.md) la pinta para `fade` y `overflowGlow`.
- Esto no es un velo: la banda abraza un borde y se desvanece hacia dentro, nunca oscurece ni escarcha toda la superficie, así que una superposición delante de todo es otro componente.
- Una línea fina que separa dos bloques en lugar de disolver un borde es una regla, no una banda: use [HkDivider](./divider.md).

## Importación

```tsx
import { HkEdgeGlow } from "@celestia-island/hikari";
```

Esta página documenta solo la implementación de Vue: `packages/components/src` no incluye ningún resplandor de borde de Rust, así que todo ejemplo de abajo es TSX.

## Bordes

`edges` toma lados físicos —`top`, `bottom`, `left`, `right`— y nunca los lógicos en línea o de bloque. Eso es deliberado: los consumidores que necesitan un pintor son recursos de desplazamiento, y el contenedor de desplazamiento ya resuelve la dirección de escritura por sí mismo y asigna su inicio y fin percibidos en línea al lado físico en la misma pasada en que deriva las bandas, así que un borde lógico aquí haría que el componente discrepara con la geometría que pinta.

El valor predeterminado ilumina los dos bordes horizontales del flujo de lectura (`top` y `bottom`). Las bandas se renderizan en el orden canónico `top`, `bottom`, `left`, `right` sea cual sea el orden en que las enumere quien llama, así que el DOM es estable entre renderizados. Un array vacío monta la raíz inerte sin bandas, que es lo que permite a una función conmutar su banda sin montar y desmontar el pintor.

La raíz es `position: absolute; inset: 0`, así que el host debe estar posicionado. Móntela como último hijo de ese ancestro posicionado —típicamente después de la ventana de desplazamiento— para que pinte por encima del contenido.

```hikari tsx
import { HkEdgeGlow } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", maxWidth: "360px", height: "96px", overflow: "hidden", border: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { padding: "8px" };

export default () => (
  <div style={frame}>
    <div style={body}>
      <p>Content clips under the bands on both edges.</p>
      <p>The frame clips it at both edges.</p>
    </div>
    <HkEdgeGlow edges={["top", "bottom"]} />
  </div>
);
```

## Tamaño, difuminado y color

`size` es el grosor de la banda medido desde el borde hacia dentro y `feather` es cuánto se disuelven los dos extremos en línea de la banda; ambos valen por defecto el token compartido `--space-24`, y `feather: "0"` restablece extremos de banda duros. `color` es la tinta del degradado en el borde —se desvanece a transparente hacia dentro— y vale por defecto el token primario al 32%, el peso que incluye el riel de ajustes.

Cada control es una cadena simple en el espacio de valores CSS, así que la forma habitual es una variable propia del consumidor con el valor de la biblioteca como reserva: un host fija `var(--my-glow-size, var(--space-24))` y tematiza la banda desde cualquier punto del árbol. El difuminado del extremo es una máscara en lugar de un segundo degradado, lo que mantiene la geometría exacta en motores sin composición de máscaras.

```hikari tsx
import { HkEdgeGlow } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", maxWidth: "360px", height: "96px", overflow: "hidden", border: "1px solid var(--hi-color-border)" };
const wide: CSSProperties = { position: "relative", maxWidth: "360px", height: "96px", marginTop: "16px", overflow: "hidden", border: "1px solid var(--hi-color-border)" };
const inset: CSSProperties = { padding: "8px" };

export default () => (
  <>
    <div style={frame}>
      <p style={inset}>A thinner, harder band.</p>
      <HkEdgeGlow edges={["bottom"]} size="var(--space-8)" feather="0" />
    </div>
    <div style={wide}>
      <p style={inset}>The shipped weight, on one side only.</p>
      <HkEdgeGlow edges={["bottom"]} color="rgb(var(--color-primary) / 24%)" />
    </div>
  </>
);
```

## Animar y apilar

`animate` añade el respiro compartido: la opacidad oscila entre 0.62 y 1 y vuelve a lo largo de 2.6 segundos, un bucle CSS infinito. Se mantiene desactivado por defecto a propósito: una banda estática es una pista de estado («la fila seleccionada está más allá de este borde»), y una pista que pulsa llama la atención sobre lo que no debe; una banda animada es cromo ambiental («hay más contenido más allá de este borde mientras la tira se desplaza»).

El pintor es solo decoración: es `aria-hidden`, `pointer-events: none`, no contiene contenido enfocable y no tiene disposición propia. Su `z-index: 2` lo mantiene bajo el cromo de la barra de desplazamiento de superposición (10) y el botón de volver arriba (11), que deben seguir siendo interactivos, y el bucle está registrado en el bus de animaciones del host, así que un conmutador global de animaciones lo pausa, igual que `prefers-reduced-motion: reduce`.

```hikari tsx
import { HkEdgeGlow } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", maxWidth: "360px", height: "96px", overflow: "hidden", border: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { padding: "8px" };

export default () => (
  <div style={frame}>
    <div style={body}>
      <p>Ambient chrome: the band breathes while content hides past it.</p>
    </div>
    <HkEdgeGlow edges={["top", "bottom", "left", "right"]} animate size="var(--space-16)" />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `edges` | `Array as PropType<EdgeGlowEdge[]>` | `() => ["top", "bottom"] as EdgeGlowEdge[]` | — |
| `animate` | `Boolean` | `false` | — |
| `size` | `String` | `"var(--space-24)"` | — |
| `feather` | `String` | `"var(--space-24)"` | — |
| `color` | `String` | `"rgb(var(--color-primary) / 32%)"` | — |

<!-- api:end -->

## Accesibilidad

- El pintor es `aria-hidden="true"` en su propio marcado, así que no aporta nada al árbol de accesibilidad: ni nombre, ni rol, ni anuncio. A un usuario de lector de pantalla nunca se le dice que hay contenido oculto más allá de un borde.
- Eso significa que la información que el resplandor transmite visualmente no tiene gemela accesible. Si «hay más» importa a un usuario de teclado o de lector de pantalla, la propia superficie aria de la región de desplazamiento es el lugar donde llevarla: una región con nombre de [HkScrollContainer](./scroll-container.md), o una línea de estado que renderice el host.
- `pointer-events: none` impide que la banda se trague los clics sobre lo que solape, así que una banda de borde nunca se convierte en zona muerta para el contenido que hay debajo.
- El bucle de respiro está desactivado bajo `prefers-reduced-motion: reduce` y por el conmutador global de animaciones del host; el valor predeterminado estático nunca se mueve.

## Componentes relacionados

- [HkScrollContainer](./scroll-container.md) — monta este pintor para el fundido, la pista de selección y el resplandor de desbordamiento.
- [HkScrollPin](./scroll-pin.md) — el otro recurso de borde: contenido que se queda en lugar de disolverse.
- [HkDivider](./divider.md) — la regla fina, para una separación dura.
- [HkCard](./card.md) — la superficie con borde en la que suele estar un marco recortado.
