---
title: TouchHintBar Barra de sugerencias táctiles
icon: hand
component:
  layer: layer2
  group: popovers
  order: 220
  rust: TouchHintBar
---

# TouchHintBar Barra de sugerencias táctiles

`TouchHintBar` es la mitad exclusiva de Rust de la historia de sugerencias táctiles de la biblioteca: una barra de sugerencia acoplada en el centro superior de la ventana, lejos del dedo, que muestra qué significa una pulsación larga sobre un elemento. Un dedo no puede pasar por encima, así que donde un ratón recibe una burbuja anclada el usuario táctil recibe esta barra: nunca cubre el elemento que explica, y no persigue un punto de contacto tembloroso.

**No hay componente de Vue en este lado.** La biblioteca de Vue tiene la misma barra como **API en tiempo de ejecución**, no como componente: `installHkTouchHintBridge()` instala un reconocedor de pulsación larga de toque/lápiz a nivel de documento sobre los elementos `[title]`, `showHkTouchHintBar(text)` presenta la barra de forma imperativa, y `armTouchHint(el, text, opts)` arma el reconocedor para un elemento conocido (el traspaso que realiza `HkTooltip`). Los tres crean el DOM de la barra por sí mismos, y el marcado y la hoja `.hk-touch-hint-bar` incluidos están en `runtime/touchHint.ts` / `runtime/touchHint.scss`. Por eso esta página documenta solo el componente de Rust: no hay ningún `HkTouchHintBar` que importar, y la fila de Vue de arriba sería un nombre inventado.

- Recurra al componente de Rust en un host que ya sabe qué pulsación fue larga y qué dice la sugerencia: es un **presentador controlado** (`visible` + `text`), no un reconocedor.
- La temporización del reconocedor se exporta como valores y un predicado puro, así que un host que posee el gesto puede reproducir exactamente la sensación de Vue: `TOUCH_HINT_HOLD_MS` (450), `TOUCH_HINT_SLOP_PX` (10.0), `TOUCH_HINT_LINGER_MS` (2200) y `touch_hint_move_cancels(origin, point, slop)`.
- Una burbuja de hover anclada es otro componente ([Tooltip](./tooltip.md)); esta página es la ruta del dedo.

## Importación

```rust
use hikari_components::*;          // TouchHintBar, TouchHintBarComponent, touch_hint_bar_classes,
                                   // touch_hint_move_cancels, TOUCH_HINT_HOLD_MS, TOUCH_HINT_SLOP_PX,
                                   // TOUCH_HINT_LINGER_MS, TOUCH_HINT_BAR_CLASS, TOUCH_HINT_ON_CLASS,
                                   // TOUCH_HINT_ROLE, TOUCH_HINT_ARIA_LIVE
use hikari_components::prelude::*; // TouchHintBarProps, rsx!, VNode
```

La forma en Rust es `TouchHintBar(TouchHintBarProps { … })`; dentro de `rsx!` toda prop —`text`, `visible`, `class`— puede omitirse, y un `text` omitido renderiza una barra vacía.

## Mostrada y oculta

La barra es un único `div` con `role="status"` y `aria-live="polite"`, que contiene el texto de la sugerencia solo como nodos de texto (una sugerencia nunca es marcado). `visible` es el estado mostrado: añade `is-on`, la clase que la hoja anima y que el presentador de Vue conmuta. Una barra oculta sigue en el documento: el `opacity: 0` de la hoja la oculta visualmente, y el texto permanece dentro de una región viva de aspecto vacío hasta que el host lo limpie.

```hikari rust
rsx! {
    div {
        TouchHintBar { text: "Hold to inspect".to_string(), visible: true }
    }
}
```

## El gesto que el host debe a la barra

El componente **no tiene reconocedor ni escuchas a nivel de página**: las escuchas de captura a nivel de documento de Vue para `pointerdown` / `pointermove` / `pointerup` / `pointercancel` / `scroll` / `keydown` / `contextmenu` no son alcanzables desde el artefacto wasm publicado, así que el host decide qué pulsación es una pulsación larga y entrega el texto. Tres constantes y un predicado mantienen honesto a ese host:

- Una pulsación se convierte en sugerencia tras `TOUCH_HINT_HOLD_MS`; cualquier movimiento más allá de `TOUCH_HINT_SLOP_PX` la cancela: la comparación es estricta, así que un recorrido exactamente igual al margen sigue contando como pulsación mantenida. `touch_hint_move_cancels` es esa aritmética, y es euclidiana, no por eje.
- Después de que el dedo se levanta, la barra permanece `TOUCH_HINT_LINGER_MS`; una nueva pulsación, un desplazamiento, Escape o la pérdida de foco de la ventana la ocultan de inmediato. Esas son las escuchas que debe vincular el host.
- Vue además protege el `user-select` / `-webkit-touch-callout` en línea del anclaje durante la pulsación, y se traga exactamente un `contextmenu` de pulsación larga de Android. Ambas son tareas del host aquí; el componente no escribe ningún estilo en línea en el anclaje de nadie.

```hikari rust
rsx! {
    div {
        TouchHintBar {
            text: "Open details".to_string(),
            visible: true,
            class: "page-hint".to_string(),
        }
    }
}
```

`class` se añade después de la clase base y de `is-on`, así que el renderizado dice `hk-touch-hint-bar is-on page-hint`: el gancho propio del host, al final, exactamente como la fusión de atributos de fallthrough de Vue.

## Deltas frente al tiempo de ejecución de Vue

> **Deltas, declarados en el código fuente.** Vue crea la barra en la primera aparición; el espejo la renderiza desde el primer pintado porque un componente de Rust no puede montar un elemento desde una vía lateral imperativa: nada se anuncia antes de que el host aporte texto, ya que `text` vale `""` por defecto y una región viva vacía no tiene nada que leer. Vue registra la barra en el gestor de popups y escribe en línea la z de la banda; el crate no tiene gestor de popups, así que la reserva `--hk-overlay-z-tooltip` de la hoja es toda la historia de apilamiento. Y la clase del host llega como prop `class` en lugar de como atributo de fallthrough de Vue.

`touch_hint_bar_classes(visible, host_class)` se exporta para un host que compone la cadena de clases por sí mismo; devuelve el mismo orden de tres partes que emite el componente.

<!-- api:start -->
## API

### Rust

**Propiedades** — `TouchHintBar`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `text` | `String` | `""` | The hint text. |
| `visible` | `bool` | `false` | Show the bar (Vue: the `is-on` class the presenter adds / removes). |
| `class` | `String` | `""` | Extra class appended after `hk-touch-hint-bar` (host fallthrough). |

<!-- api:end -->

## Accesibilidad

- La barra es `role="status"` + `aria-live="polite"`: se anuncia una vez, sin interrumpir, sustituyendo para los usuarios táctiles a una información sobre herramientas nativa ilegible.
- No está anclada al dedo ni es un popup: no se crea ninguna relación `aria-describedby` con el anclaje, así que el anuncio es una frase suelta que un usuario de lector de pantalla debe conectar con el elemento que pulsó. Mantenga la sugerencia autosuficiente («Hold to archive» en lugar de «This action…»).
- Una barra oculta conserva su texto en el DOM; el propio presentador de Vue hace lo mismo. Limpie `text` cuando la sugerencia se retira, si una frase obsoleta en una región viva podría confundir.
- La barra no es enfocable y no acepta entrada de teclado: Escape lo maneja la escucha propia del host, no el componente.
- Solo texto: pase una frase, nunca marcado, y evite cargar la sugerencia práctica con información que también requiera un color o un icono para interpretarse.

## Componentes relacionados

- [Tooltip](./tooltip.md) — la burbuja de hover anclada para punteros que pueden pasar por encima.
- [Toast](./toast.md) — la pila de esquina, para mensajes que la aplicación levanta en lugar de gestos.
- [PortalProvider](./portal-provider.md) — el host de capa de superposición de Rust, si la barra debe situarse dentro de una raíz de portal en lugar de la página.
