---
title: Contenedor de desplazamiento
icon: scroll
component:
  layer: layer2
  group: scroll-layout
  order: 10
  vue: HkScrollContainer
---

# ScrollContainer Contenedor de desplazamiento

`HkScrollContainer` es el host de desplazamiento de la biblioteca: una caja que convierte su slot predeterminado en la única región de desplazamiento de una superficie, sustituye la barra de desplazamiento nativa por el cromo de superposición, y detecta la geometría de desplazamiento viva para que todo lo que el host cuelgue alrededor del borde —un fundido, un brillo, un acople, una señal de volver arriba— pueda reaccionar a ella. Úselo allí donde el contenido supere su caja y la disposición circundante no deba moverse.

- Para una tarjeta cuyo cuerpo se desplaza dentro de su propio cromo, use [HkCard](./card.md) con `scrollable`; la tarjeta posee allí el desplazamiento.
- Para fijar una barra de herramientas o una cabecera de pasos contra el borde mientras el contenido se desplaza bajo ellas, póngala en [HkScrollPin](./scroll-pin.md) dentro de este contenedor, no en un envoltorio posicionado absolutamente.
- Para nombrar la banda de filas visible de una lista que se desplaza, envuelva el contenido en [HkScrollProgressDock](./scroll-progress-dock.md).
- Los fundidos y brillos de borde los pinta [HkEdgeGlow](./edge-glow.md); este contenedor lo monta por usted mientras `fade` u `overflowGlow` estén activos.

## Importación

```tsx
import { HkScrollContainer } from "@celestia-island/hikari";
```

Esta página documenta solo la implementación de Vue: `packages/components/src` no incluye ningún contenedor de desplazamiento en Rust, así que todo ejemplo de abajo es TSX.

## Eje, desbordamiento y el fundido

`axis` elige la dirección de desplazamiento: `vertical` (el predeterminado), `horizontal` o `both`. El contenedor escribe el desbordamiento detectado por eje en su raíz como `data-h-overflow` / `data-v-overflow`, cada uno uno de `none` / `start` / `end` / `both`, así que un host puede estilizar un recurso de borde en CSS puro. La detección usa una zona muerta de 1px, así que una disposición subpíxel nunca informa de desbordamiento.

`fade` enmascara la ventana en los lados donde el contenido aún se oculta. `fadeDistance` (96 por defecto) es la distancia oculta en píxeles sobre la que una banda encendida se ahonda desde un corte duro hasta la banda completa, así que tirar de la tira agranda el fundido final y desplazarse de vuelta lo retrae; `0` o un valor negativo se degrada a la forma binaria en la que todo borde encendido salta directamente a la banda completa.

Un contenedor necesita una caja acotada de su contexto —un estiramiento de rejilla, una altura máxima, un padre flex—; de lo contrario no hay nada que desplazar.

```hikari tsx
import { HkScrollContainer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };
const box: CSSProperties = { maxHeight: "140px", border: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { height: "320px", padding: "8px" };
const strip: CSSProperties = { display: "flex", gap: "8px", padding: "8px", width: "900px" };

export default () => (
  <div style={column}>
    <HkScrollContainer fade style={box}>
      <div style={body}>
        <p>Line one.</p>
        <p>Line two.</p>
        <p>Line three.</p>
        <p>Line four.</p>
        <p>Line five.</p>
      </div>
    </HkScrollContainer>
    <HkScrollContainer axis="horizontal" fade style={box}>
      <div style={strip}>
        <span>One</span>
        <span>Two</span>
        <span>Three</span>
        <span>Four</span>
        <span>Five</span>
        <span>Six</span>
      </div>
    </HkScrollContainer>
  </div>
);
```

El ejemplo horizontal es el caso para el que existen la barra de desplazamiento de superposición y los fundidos del eje en línea: una tira más ancha que su caja. `align="center"` también es válido ahí y centra el contenido que cabe mientras el que desborda recurre al inicio en línea: el centrado seguro que `justify-content: center` no puede dar, porque recorta en lugar de desplazar.

## Acoples, pistas de selección y el brillo de desbordamiento

Tres opt-ins montan sobre la detección. `overflowGlow` enciende los bordes físicos que aún ocultan contenido y respira, para superficies que quitaron la barra nativa y aun así deben decir «hay más»; `selectionHint` enciende el borde superior o inferior cuando un descendiente que coincide con `selectionSelector` (por defecto `aria-current`, `aria-selected="true"` o `.is-active`) queda fuera de la banda visible. Ambos montan el pintor compartido [HkEdgeGlow](./edge-glow.md) como hijo no desplazable de la raíz, y por eso la banda nunca se va desplazándose con el contenido.

Los slots `dockTop` / `dockBottom` alojan un acople que se queda fijado mientras el contenido se desplaza: en el `dockMode="pin"` predeterminado el acople es un hermano flex no desplazable de la ventana, así que la ventana encoge por su altura y la altura de ventana sobrante se muestra bajo el contenido corto. `dockMode="ride"` monta en cambio el acople inferior dentro del flujo, tras el contenido, detrás de un espaciador de bloque de exactamente la altura medida del acople: el contenido corto arrastra el acople directamente bajo sí mismo, el contenido largo obtiene el mismo aire en el final del desplazamiento. Ride se ignora con `axis="horizontal"`, y se documenta como no soportado junto con `autoFollow`.

```hikari tsx
import { HkScrollContainer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const box: CSSProperties = { maxHeight: "180px", maxWidth: "360px", border: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { height: "320px", padding: "8px" };
const dock: CSSProperties = { padding: "8px", borderTop: "1px solid var(--hi-color-border)" };

export default () => (
  <HkScrollContainer
    style={box}
    overflowGlow
    v-slots={{
      dockBottom: () => <div style={dock}>12 rows · pinned dock</div>,
      default: () => (
        <div style={body}>
          <p>Line one.</p>
          <p>Line two.</p>
          <p>Line three.</p>
          <p>Line four.</p>
          <p>Line five.</p>
        </div>
      ),
    }}
  />
);
```

Un acople fijado es un hermano flex: la caja que dé al contenedor es toda la superficie, el acople toma su propia altura de ella, y el contenido se desplaza en lo que queda. `dockFade` está activo por defecto y se aplica a un acople fijado: el borde inferior se disuelve bajo él a mitad de desplazamiento, y después la banda se retira una vez que la última fila está al ras, así que una lista aparcada no queda permanentemente sombreada.

## Teclado, nombrado y la API expuesta

`keyboardScroll` (activo por defecto) hace la ventana enfocable con `tabindex="0"` y maneja flechas, PageUp / PageDown, Inicio y Fin, pero solo mientras la propia ventana tiene el foco, así que un input o botón interno conserva sus propias teclas. Un modificador pulsado aborta, así que el IME y el zoom del navegador quedan intactos. `scrollRole` y `scrollLabel` nombran la ventana; use un rol no vivo como `region` para contenido en streaming, porque `log` y `feed` anuncian cada línea añadida.

El componente expone una superficie imperativa: `scrollTo`, `scrollToElement`, `scrollToEnd`, `scrollToStart`, `getScrollElement`, `getScrollTop`, `refresh`, `getOverflow`, `isNearEnd`, `recheck` y un ref `backTopVisible`. `approachEnd` más `approachDistance` emiten `approachEnd` cuando la ventana llega dentro del umbral de su final vertical: el gancho de carga infinita. Ambas son funciones interactivas, así que no tienen ningún ejemplo fijo aquí.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `as` | `String` | `"div"` | — |
| `axis` | `String as PropType<ScrollAxis>` | `"vertical"` | — |
| `mode` | `String as PropType<ScrollMode>` | `"traditional"` | — |
| `scrollbar` | `Boolean` | `true` | — |
| `markers` | `Array as PropType<OverlayScrollbarMarker[]>` | `() => []` | — |
| `markersWidth` | `Number` | `undefined` | — |
| `mapSegments` | `Array as PropType<OverlayScrollMapSegment[]>` | `undefined` | — |
| `autoFollow` | `Boolean` | `false` | — |
| `keyboardScroll` | `Boolean` | `true` | — |
| `scrollRole` | `String` | `undefined` | — |
| `scopeRole` | `String as PropType<ScrollRole>` | `undefined` | — |
| `scrollLabel` | `String` | `undefined` | — |
| `overscanScreens` | `Number` | `1` | — |
| `align` | `String as PropType<ScrollAlign>` | `"start"` | — |
| `anchor` | <code>String as PropType&lt;"start" &#124; "end"&gt;</code> | `"start"` | — |
| `fade` | `Boolean` | `false` | — |
| `fadeDistance` | `Number` | `96` | — |
| `overflowGlow` | `Boolean` | `false` | — |
| `followAffordance` | `Boolean` | `false` | — |
| `approachEnd` | `Boolean` | `false` | — |
| `approachDistance` | `Number` | `160` | — |
| `dockFade` | `Boolean` | `true` | — |
| `dockTailClearance` | `Boolean` | `false` | — |
| `dockMode` | <code>String as PropType&lt;"pin" &#124; "ride"&gt;</code> | `"pin"` | — |
| `backTopShow` | `Number` | `undefined` | — |
| `backTopHide` | `Number` | `undefined` | — |
| `selectionHint` | `Boolean` | `false` | — |
| `selectionSelector` | `String` | `'[aria-current]:not([aria-current="false"]), [aria-selected="true"], .is-active'` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `approachEnd` | — |
| `update:backTopVisible` | `boolean` |

<!-- api:end -->

## Accesibilidad

- La ventana es enfocable por defecto (`keyboardScroll`), que es lo que permite a un usuario de teclado alcanzar la región de desplazamiento; desactivarlo cambia cumplimiento por una parada de tabulación menos.
- `scrollRole` y `scrollLabel` son la superficie aria de la ventana. Una región desplazable sin ninguno de los dos queda sin nombre: dé a una región de desplazamiento que contenga contenido distinto `scrollRole="region"` y un `scrollLabel` para que aparezca en la lista de referentes de un lector de pantalla.
- Prefiera un rol no vivo para contenido que sigue creciendo. `log` y `feed` llevan semántica viva implícita y leerían cada línea añadida según llega.
- Inicio y Fin saltan al principio y al final de la ventana sin cambiar el foco, así que la posición de desplazamiento puede moverse mientras el foco de teclado se queda quieto.
- La barra de desplazamiento de superposición es cromo; el desplazamiento de la región sigue siendo el propio del navegador, así que un usuario de teclado o de lector de pantalla nunca queda bloqueado por la barra pintada.

## Componentes relacionados

- [HkScrollPin](./scroll-pin.md) — contenido fijado dentro de la ventana de este contenedor, con un contrato de espacios en blanco.
- [HkScrollProgressDock](./scroll-progress-dock.md) — la píldora que nombra la banda de filas visible de una lista dentro de la ventana.
- [HkEdgeGlow](./edge-glow.md) — el pintor de bordes compartido que este contenedor monta para `fade` y `overflowGlow`.
- [HkCard](./card.md) — una superficie más pequeña que desplaza su propio cuerpo.
