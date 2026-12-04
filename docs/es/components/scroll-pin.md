---
title: ScrollPin Fijación de desplazamiento
icon: pin
component:
  layer: layer2
  group: scroll-layout
  order: 20
  vue: HkScrollPin
---

# ScrollPin Fijación de desplazamiento

`HkScrollPin` es contenido fijo con un contrato de espacio en blanco: el slot va en uno de los bordes del host de desplazamiento marcado más cercano y nunca se desplaza fuera, y el relleno del host viaja con él, así que una barra de herramientas o una cabecera de pasos fijadas conservan su aire en lugar de quedar pegadas a la cabecera de arriba. Es un envoltorio simple de `position: sticky`: eso es todo lo que renderiza, más el contrato que decide de dónde viene el espacio en blanco.

- Para la región de desplazamiento en sí, use [HkScrollContainer](./scroll-container.md); este componente es lo que se pone dentro de ella.
- Para flotar una píldora o un dock sobre una lista que se desplaza, eso es [HkScrollProgressDock](./scroll-progress-dock.md), no una fijación.
- Para una cabecera que pertenece a una tarjeta en lugar de a una región de desplazamiento, el propio slot de cabecera de la tarjeta es el lugar correcto.

## Importación

```tsx
import { HkScrollPin } from "@celestia-island/hikari";
```

Esta página documenta solo la implementación de Vue: `packages/components/src` no incluye ninguna fijación de desplazamiento de Rust, así que todo ejemplo de abajo es TSX.

## Lados

`side` es el borde del host de desplazamiento contra el que fijar: `top` (el valor predeterminado), `bottom`, `left` o `right`. Un desplazador vertical fija arriba y abajo, uno horizontal izquierda y derecha; un lado que contradice el eje declarado del host dibuja una advertencia de desarrollo en lugar de un error en tiempo de ejecución, así que un desajuste sigue visible mientras se construye.

La fijación tiene que estar dentro del flujo de desplazamiento del host: no dentro de un ancestro `position: absolute` o `position: fixed`, ni detrás de un ancestro `overflow: hidden` entre ella y el host, lo que rompería la adherencia. El apilamiento está resuelto: la fijación flota sobre el contenido que se desplaza, y un host puede reajustar la capa mediante `--hk-scroll-pin-z` o la prop `z`.

```hikari tsx
import { HkScrollContainer } from "@celestia-island/hikari";
import { HkScrollPin } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const box: CSSProperties = { maxHeight: "200px", maxWidth: "360px", border: "1px solid var(--hi-color-border)" };
const top: CSSProperties = { padding: "8px", background: "var(--hi-color-surface)", borderBottom: "1px solid var(--hi-color-border)" };
const bottom: CSSProperties = { padding: "8px", background: "var(--hi-color-surface)", borderTop: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { height: "320px", padding: "8px" };

export default () => (
  <HkScrollContainer style={box}>
    <HkScrollPin side="top">
      <div style={top}>Inbox</div>
    </HkScrollPin>
    <div style={body}>
      <p>Line one.</p>
      <p>Line two.</p>
      <p>Line three.</p>
      <p>Line four.</p>
      <p>Line five.</p>
    </div>
    <HkScrollPin side="bottom">
      <div style={bottom}>5 threads</div>
    </HkScrollPin>
  </HkScrollContainer>
);
```

## Estrategias

`strategy` decide quién posee el espacio en blanco que el host reserva para el contenido:

- `auto` (el valor predeterminado) lee el host: un host que pinta sus propias canaletas (lleva un atributo `data-pad-cover` y declara el valor `--hk-scroll-pad-*` correspondiente) se resuelve a `offset`; cualquier otro host se resuelve a `bleed`.
- `offset` se detiene en la línea de canaleta declarada del host y deja que el host pinte la zona por encima o por debajo de la fijación, así que el contenido desplazado desaparece bajo el espacio en blanco en lugar de mostrarse por un hueco.
- `bleed` absorbe el relleno en flujo del host dentro de la propia fijación (relleno más un margen negativo), así que el fondo de la fijación pinta sobre la zona de relleno y el espacio en blanco viaja con el contenido fijado. Eso solo es seguro para una fijación de límite —una fijación superior bleed debe ser el primer elemento del contenido que se desplaza, una inferior bleed el último—, porque de lo contrario el margen negativo solaparía a un hermano anterior.
- `none` es un elemento sticky simple pegado al borde, para un host sin relleno declarado o un consumidor que opta por salir del contrato.

La estrategia resuelta se escribe en la raíz como `data-strategy`, así que la hoja de estilos tiene un único conmutador en el que basarse. La resolución se ejecuta una vez, al montar: un consumidor tiene que volver a marcar (re-key) una fijación que cambie de host.

```hikari tsx
import { HkScrollContainer } from "@celestia-island/hikari";
import { HkScrollPin } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const box: CSSProperties = { maxHeight: "200px", maxWidth: "360px", border: "1px solid var(--hi-color-border)" };
const bar: CSSProperties = { padding: "8px", background: "var(--hi-color-surface)" };
const barTop: CSSProperties = { padding: "8px", background: "var(--hi-color-surface)", borderBottom: "1px solid var(--hi-color-border)" };
const barBottom: CSSProperties = { padding: "8px", background: "var(--hi-color-surface)", borderTop: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { height: "320px", padding: "8px" };

export default () => (
  <HkScrollContainer style={box}>
    <HkScrollPin side="top" strategy="bleed">
      <div style={barTop}>Filters</div>
    </HkScrollPin>
    <div style={body}>
      <p>Line one.</p>
      <p>Line two.</p>
      <p>Line three.</p>
      <p>Line four.</p>
      <p>Line five.</p>
    </div>
    <HkScrollPin side="bottom" strategy="bleed">
      <div style={barBottom}>Summary</div>
    </HkScrollPin>
  </HkScrollContainer>
);
```

Ambas fijaciones de arriba están en un límite del contenido que se desplaza, que es lo que legitima `bleed` —la estrategia a la que `auto` resuelve en un host que no pinta ninguna canaleta propia— para ellas. A una barra de herramientas en mitad del flujo se le debería dar `strategy="none"`.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `side` | `String as PropType<ScrollPinSide>` | `"top"` | — |
| `strategy` | `String as PropType<ScrollPinStrategy>` | `"auto"` | — |
| `z` | `Number` | `undefined` | — |

<!-- api:end -->

## Accesibilidad

- La fijación no añade rol, ni nombre, ni parada de tabulación propia: es un envoltorio. Lo que caiga dentro conserva su propia semántica, así que una barra de herramientas en una fijación sigue siendo una barra de herramientas, y el contenido fijado sigue siendo alcanzable en el orden de lectura.
- El contenido fijo se queda donde lo pone la disposición, así que el orden del DOM es el orden de lectura: una fijación que es el primer hijo del contenido que se desplaza precede a todo aquello sobre lo que flota, en el árbol de accesibilidad y también en pantalla.
- Una fila fijada que cubre contenido cuando se adhiere es solo una superposición visual; bajo ella el contenido real sigue presente en el árbol, así que un usuario de lector de pantalla lee la lista completa sin tener que desplazarse.
- El componente advierte en desarrollo cuando el host no está marcado o el lado contradice el eje del host. Ambas advertencias apuntan a un fallo real de usabilidad: una fijación sin contrato de espacio en blanco queda pegada, y una fijación horizontal en un desplazador vertical nunca se adhiere.
- Nada aquí guarda un escucha, así que desmontar no necesita desmontaje y la fijación no deja estado detrás.

## Componentes relacionados

- [HkScrollContainer](./scroll-container.md) — el host de desplazamiento marcado dentro de cuya ventana se adhiere esta fijación.
- [HkScrollProgressDock](./scroll-progress-dock.md) — la píldora de banda de fila acoplada al borde de la ventana.
- [HkEdgeGlow](./edge-glow.md) — la banda de borde pintada, para contenido que se oculta en lugar de quedarse.
- [HkCard](./card.md) — la tarjeta cuya propia cabecera es una fila fija sobre un cuerpo desplazable.
