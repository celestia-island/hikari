---
title: Acople de progreso de desplazamiento
icon: gauge
component:
  layer: layer2
  group: scroll-layout
  order: 30
  vue: HkScrollProgressDock
---

# ScrollProgressDock Acople de progreso de desplazamiento

`HkScrollProgressDock` hace flotar una pequeña píldora sobre una lista desplazable que nombra las filas que el lector puede ver —«Rows 11 → 20 of 340»— y convierte esa píldora en un control de salto. Está activo por defecto y es autónomo: se sienta entre la región de desplazamiento y la lista, detecta la región, y describe la lista registrada que esté en pantalla sin que esa lista tenga que saber que el acople existe.

- Para la región de desplazamiento bajo la lista, use [HkScrollContainer](./scroll-container.md); una lista que quiera la píldora simplemente se renderiza dentro del subárbol del acople.
- Para fijar una barra de herramientas contra la misma ventana, use [HkScrollPin](./scroll-pin.md): es un recurso distinto, no una segunda versión de la píldora.
- Para decir que hay más contenido oculto tras un borde, eso es [HkEdgeGlow](./edge-glow.md).

## Importación

```tsx
import { HkScrollProgressDock } from "@celestia-island/hikari";
```

Esta página documenta solo la implementación de Vue: `packages/components/src` no incluye ningún acople de progreso de desplazamiento en Rust, así que todo ejemplo de abajo es TSX.

## Dónde vive la píldora

`HkScrollContainer` aporta su ventana y su elemento host incondicionalmente, así que un acople dentro de un contenedor detecta esa ventana y teletransporta su píldora al host: absoluta, abajo al centro, nunca se va desplazándose con el contenido. Autónomo, fuera de cualquier contenedor, el acople no tiene nada que detectar y sigue perezoso hasta que se le entrega una `viewport`: un elemento no nulo gana sobre el aportado, y una omitida o un `null` explícito se remiten a cualquier contenedor que haya encima. El propio ámbito del acople no tiene ninguna caja, así que un consumidor autónomo posiciona la píldora él mismo; los ejemplos de abajo ponen por lo tanto un acople dentro de un contenedor, donde el teletransporte aterriza en un host relativo.

La píldora aparece solo cuando se cumplen tres precondiciones: algo registrado con el acople, que la ventana desborde de verdad verticalmente, y que la lista activa tenga al menos una fila. La banda es el rango de filas visible contando las filas parciales; el denominador es el total registrado, o el recuento de filas vivo del DOM siempre que falte el total declarado, no sea finito, sea menor que uno, o sea menor que las filas realmente presentes, así que una lista que cargó más filas de las que declaró no puede mostrar nunca una banda más allá de su propio final.

```hikari tsx
import { HkScrollContainer } from "@celestia-island/hikari";
import { HkScrollProgressDock } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const box: CSSProperties = { maxHeight: "200px", maxWidth: "360px", border: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { height: "480px", padding: "8px" };

export default () => (
  <HkScrollContainer style={box}>
    <HkScrollProgressDock>
      <div style={body}>
        <p>Row one.</p>
        <p>Row two.</p>
        <p>Row three.</p>
        <p>Row four.</p>
        <p>Row five.</p>
        <p>Row six.</p>
        <p>Row seven.</p>
        <p>Row eight.</p>
      </div>
    </HkScrollProgressDock>
  </HkScrollContainer>
);
```

La píldora de ese ejemplo sigue oculta en un primer renderizado: una píldora necesita una lista registrada, y un slot desnudo no registra nada. También empieza oculta aunque haya una lista registrada, y se enciende solo mientras el desplazamiento está cambiando, desvaneciéndose durante la ventana de inactividad posterior; sigue siendo alcanzable con hover cuando está inactiva, así que la superficie de salto es alcanzable sin un desplazamiento previo.

El ejemplo de abajo describe por lo tanto sus filas con el `selector` del acople: cualquier componente de lista incluye un cableado más rico (inyecta el registrador que aporta el acople y entrega un asa con su elemento raíz y un total autoritativo), que es exactamente lo que hace `HkTable`. Un slot desnudo no tiene tal infraestructura, pero la gramática de selector basta para una plantilla hecha a mano.

## Filas, totales y el selector

Dos perillas deciden qué es una fila. `selector` (`tbody tr` por defecto) elige los descendientes que cuentan para la banda y para el total de reserva; el predeterminado coincide deliberadamente solo con filas de cuerpo, porque un `tr` simple contaría la fila de cabecera como fila uno y desviaría cada índice. Una lista que posea su propia gramática de fila entrega al acople un asa con `getRows()` en su lugar, que gana sobre el selector y acepta `undefined` para recurrir a él: así es como una tabla cuyas bandas de sección son `<tr>`s de cuerpo, pero no filas de datos, se mantiene honesta. El registro y el desregistro también surten efecto de inmediato, así que una lista que monta en una ventana desbordada pasa a ser describible sin esperar a un desplazamiento.

```hikari tsx
import { ref } from "vue";
import { HkScrollContainer } from "@celestia-island/hikari";
import { HkScrollProgressDock } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const box: CSSProperties = { maxHeight: "200px", maxWidth: "360px", border: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { display: "grid", gap: "4px", padding: "8px" };
const row: CSSProperties = { padding: "8px", border: "1px solid var(--hi-color-border)" };

const list = ref<HTMLElement | null>(null);
const total = 340;

export default () => (
  <HkScrollContainer style={box}>
    <HkScrollProgressDock selector=".roster-row" idle={1200}>
      <div ref={list} style={body}>
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index} class="roster-row" style={row}>
            Card {index + 1} of {total}
          </div>
        ))}
      </div>
    </HkScrollProgressDock>
  </HkScrollContainer>
);
```

`selector` es todo el opt-in para un slot desnudo: apúntelo al elemento que es una fila, y el acople cuenta, hace bandas y salta sobre esos elementos; la píldora solo aparece una vez que una lista se registra, así que empareje esto con un componente de lista que registre, o con un asa propia.

El acople también se aparta en lugar de competir con otro: `disabled` lo apaga, un shell que cerró el interruptor permitido apaga todos los acoples de la cara, y un acople anidado bajo uno habilitado renderiza su slot como un fragmento desnudo, sin aportar nada y sin instalar escucha alguna. De una cadena de acoples, el más externo habilitado sirve el subárbol, así que por defecto existe exactamente una píldora; y una composición hecha a mano mantiene un acople por subárbol por la misma razón.

`takeover` es la única excepción autorizada, para una zona de desplazamiento INTERNA y ACOTADA. Con `takeover: true`, un acople sirve su propio subárbol incluso cuando un acople exterior está activo: el acople de respaldo del armazón de documento sigue describiendo la página, este describe la región de altura fija que envuelve, y cada uno pinta su propia píldora. Es opt-in y está limitado al subárbol — [`HkDataTable`](./data-table.md) lo pone para una ventana `scrollDock` — y nunca omite el interruptor permitido ni el `disabled` del armazón: una cara que apagó el acople sigue sin mostrar ninguno.

## La superficie de salto

La píldora es un control real, no decoración: lleva `role="button"`, un nombre accesible localizado y el cableado de popover. Un puntero capaz de hover abre el panel al pasar por encima sin retardo; un clic o toque lo abre fijado, así que sobrevive a que el puntero se vaya. `Esc`, un clic exterior, una segunda pulsación de la píldora o un salto comprometido lo descartan. En ventanas de móvil la misma superficie sube desde el borde inferior como hoja en lugar de anclarse sobre la píldora.

El panel muestra la banda actual, un deslizador de barrido cuya cada muesca salta en vivo, y un campo de fila con un botón Go. Un salto pone la fila N en la parte superior de la banda de la ventana. Está fijado a las filas cargadas —un total declarado mayor que las filas entregadas no puede alcanzarse hasta que sus filas existan— y es instantáneo en lugar de suave, porque el barrido emite en cada muesca y el desplazamiento suave iría por detrás del gesto.

```hikari tsx
import { ref } from "vue";
import { HkButton } from "@celestia-island/hikari";
import { HkScrollProgressDock } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const box: CSSProperties = { maxHeight: "200px", maxWidth: "360px", border: "1px solid var(--hi-color-border)" };
const column: CSSProperties = { display: "grid", gap: "8px", maxWidth: "360px" };
const body: CSSProperties = { display: "grid", gap: "4px", padding: "8px" };

export default () => {
  const page = ref(0);
  return (
    <div style={column}>
      <HkScrollProgressDock viewport={null} idle={600}>
        <div style={box}>
          <div style={body}>
            <p>Rows of page {page.value + 1} scroll under the pill.</p>
            <p>Row two.</p>
            <p>Row three.</p>
            <p>Row four.</p>
            <p>Row five.</p>
            <p>Row six.</p>
            <p>Row seven.</p>
            <p>Row eight.</p>
            <p>Row nine.</p>
            <p>Row ten.</p>
          </div>
        </div>
      </HkScrollProgressDock>
      <HkButton size="sm" onClick={() => { page.value += 1; }}>
        Load the next page
      </HkButton>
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
| `takeover` | `Boolean` | `false` | — |
| `viewport` | <code>Object as PropType&lt;HTMLElement &#124; null&gt;</code> | `undefined` | — |
| `idle` | `Number` | `900` | — |
| `selector` | `String` | `"tbody tr"` | — |

<!-- api:end -->

## Accesibilidad

- Los dígitos de la banda son spans decorativos dentro de la píldora: el nombre accesible del disparador es la etiqueta localizada «Jump to row», no los números, así que un lector de pantalla anuncia un botón en lugar de una cadena de dígitos.
- La píldora es un botón enfocable: `Enter` y `Espacio` alternan el panel desde el teclado, y `Esc` lo cierra. El panel informa de su propio estado mediante `aria-haspopup` y `aria-expanded` en el disparador.
- El panel de salto informa de la banda actual por una región viva cortés, así que un barrido o un salto lee en voz alta el nuevo rango en lugar de dejar al usuario adivinando dónde aterrizó.
- El deslizador lleva su propia etiqueta accesible, y el campo numérico lleva una etiqueta de campo, así que ambos controles del panel tienen nombre.
- El salto de la píldora mueve el desplazamiento sin mover el foco, así que un usuario de teclado que salta conserva el control que estaba operando.

## Componentes relacionados

- [HkScrollContainer](./scroll-container.md) — aporta la ventana y el host que el acople detecta y sobre el que teletransporta.
- [HkScrollPin](./scroll-pin.md) — contenido fijado en el mismo borde de la ventana, cuando el contenido debe quedarse en lugar de ser descrito.
- `HkTable` — un componente de lista grande que registra su propia gramática de fila con el acople.
