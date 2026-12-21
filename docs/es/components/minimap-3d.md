---
title: Minimapa 3D
icon: map-pinned
component:
  layer: layer3
  group: canvas-visualization
  order: 661
  parent: board-3d
  vue: HkMinimap3D
  rust: Minimap3D
---

# Minimap3D Minimapa 3D

`HkMinimap3D` es el minimapa estereoscópico de esquina de [Board3D](./board-3d.md): una segunda vista pequeña de la escena que muestra el glifo de la cámara principal, el marco del plano de vista y un marcador por objeto, con una barra de zoom, un emergente de deslizador y un recurso de plegado. Pertenece al compuesto board-3d y lo monta el tablero por defecto.

La tarjeta tiene dos modos, y son instrumentos distintos. `mode="map"` es el renderizador descrito arriba. `mode="gizmo"` es un **controlador de vista**: una bola de navegación dibujada en SVG solo a partir de la pose de la cámara principal, más una columna de campo de visión, así que no queda vivo ningún segundo contexto GL; el conmutador de la barra alterna entre ellos en cualquier momento.

### Cuándo usarlo

- Rara vez lo monta usted mismo: [Board3D](./board-3d.md) lo acopla abajo a la derecha cuando está `ready` y no `failed`, y lo condiciona a su propia prop `minimap`.
- Un minimapa 2D sobre un grafo de nodos es otro componente de su familia padre: `Minimap` bajo [Board](./board.md).
- El espejo de Rust posee el cromo de la tarjeta y la matemática del controlador; la cámara del mapa, las mallas de marcador y la superficie GL son del host (véase la tercera sección).

## Importación

```tsx
import { HkMinimap3D, type Board3DEngine } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Minimap3D, Minimap3DMode, Minimap3DCamera, Minimap3DBallRect
use hikari_components::prelude::*; // Minimap3DProps, rsx!, VNode, Element, EventHandler
```

`HkMinimap3D` toma un `engine` obligatorio —el `Board3DEngine` que [Board3D](./board-3d.md) emite desde `ready`— y nada más obligatorio. Ese requisito es real: el setup lee `engine.camera`, `engine.controls` y `engine.objects()` de inmediato, así que un objeto de relleno lanza al montar. Un host que quiera la tarjeta monta un tablero y baja el motor emitido; no hay forma sin motor del componente de Vue. El espejo de Rust no toma ningún motor: el renderizador, el grafo de escena, los controles y la superficie GL son estado del host, así que la cámara del mapa llega como props controladas en su lugar.

`collapsible` hace crecer el botón de minimizar en la barra de zoom; `defaultCollapsed` monta directamente en el estado de mapa plegado, en cuyo caso el renderizador se inicializa de forma perezosa en la primera expansión: un mapa plegado al montar nunca construye una superficie GL. `defaultMode` elige el modo inicial. `zoomControls` (por defecto `true`) mantiene en la barra el trío − / porcentaje / +; un consumidor cuya vista principal sea una cámara 3D en perspectiva lo apaga, porque el porcentaje es el radio de auto-ajuste de la propia cámara del mapa y nunca sigue el zoom de la cámara principal. El botón de restablecer, el conmutador de modo y el botón de plegado se quedan en ambos modos.

```hikari tsx
import { HkBoard3D, type Board3DEngine } from "@celestia-island/hikari";
import { shallowRef } from "vue";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };
const engine = shallowRef<Board3DEngine | null>(null);

export default () => (
  <div style={stage}>
    <HkBoard3D
      minimap
      minimapCollapsible
      onReady={(next: Board3DEngine) => { engine.value = next; }}
    />
  </div>
);
```

## El modo mapa: escalera de zoom, deslizador y restablecer

La escalera de zoom va del 50% al 250% en pasos del 15%, con el 100% significando «todo cabe» y más alto significando más cerca; `zoomPercent` se fija en ese rango, y un valor no finito se lee como 100. La barra se reparte en tres asientos: el botón de restablecer y el de modo al inicio en línea, el par alejar/acercar flanqueando la etiqueta de porcentaje centrada como un solo grupo, y el botón de plegar al final en línea. Pulsar la etiqueta de porcentaje abre el emergente del deslizador, cuyos extremos se etiquetan con los límites de la escalera y cuyo deslizador es el mismo deslizador `sm` que usa el resto de la familia. Con `zoomControls={false}` la etiqueta de porcentaje y el par alejar/acercar salen de la barra; los botones de restablecer, modo y plegar se quedan.

El botón de restablecer es un control, no un miembro del trío de zoom: permanece en la barra en ambos modos y con `zoomControls={false}`. Nivela el horizonte (inclinación a 0°), restaura el objetivo con el que se montó la tarjeta —incluso uno fuera de la escala 10°–120° del controlador, ya que el recorte pertenece al `applyCameraConfig` del host—, cierra el emergente del deslizador, devuelve la escalera de zoom al 100 %, resiembra el ojo del mapa y después llama al `onReset` del host. Un objetivo montado fuera de (0°, 180°) no se puede restaurar de forma útil: cae al valor por defecto de 45°. Una tarjeta de solo lectura (`controls.enabled === false`) nunca se escribe, pero la devolución de llamada del host se ejecuta igual; el pickup de SCADA 3D conecta allí su ajuste de cámara.

La cámara del mapa orbita en una esfera alrededor de la cámara principal, sembrada para que el primer fotograma ya muestre un ángulo útil; un arrastre la barre, y un reajuste está limitado a 300 ms para que una escena en movimiento no se reajuste en cada fotograma. El glifo de la cámara principal y el marco del plano de vista cabalgan una capa auxiliar, así que los marcadores resuelven contra la escena mientras los glifos se mantienen legibles por encima.

`[D]` La **rueda no avanza la escalera** en el lado de Rust aunque el evento esté tipado y lleve un `deltaY` real: el enlace solo existe para detener el desplazamiento de la página y mantener el gesto fuera del tablero. El host impulsa el zoom mediante `zoom_percent` y `on_zoom_to`, y los botones y el deslizador sí lo avanzan. `[D]` El botón de restablecer informa de los tres hechos de Vue como tres llamadas: `on_reset`, `on_zoom_to(100)` y `on_slider_open_change(false)`.

```hikari tsx
import { HkBoard3D, type Board3DEngine } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };

export default () => (
  <div style={stage}>
    <HkBoard3D
      minimap
      minimapDefaultCollapsed
      onReady={(engine: Board3DEngine) => { void engine; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:320px",
        Minimap3D {
            canvas: None,
            zoom_percent: 100.0,
            collapsible: true,
        }
    }
}
```

## El modo gizmo: la bola de navegación y la columna de FOV

El controlador es una bola con un anillo, un contorno, tres ejes y seis asas —una por extremo de eje, pintadas de atrás hacia delante— más un punto de balanceo. Las asas son `role="button"` con `aria-disabled` y un nombre accesible; el anillo es una superficie de arrastre para el balanceo del horizonte. Un extremo al que la placa en realidad no puede volar — una ventana polar que no llega a esa vista, como un globo de mesa giratoria que no tiene vistas de polo — lleva `data-reachable="false"`, se atenúa, sale del orden de tabulación y se anuncia como deshabilitado: un control que parece vivo y no hace nada se lee como averiado, así que la tarjeta declara qué vistas tiene la escena. Dos arcos se reflejan mutuamente alrededor de la bola en una misma superficie de dibujo de 200×110: el arco de campo de visión en el lado final en línea (su columna lee la lente en grados) y el arco de balanceo en el lado inicial en línea (su columna lee el balanceo del horizonte). Ambos son raíles `role="slider"` con una columna de valor, un contrato de teclado y un arrastre absoluto. La forma de la barra es ahora la misma en ambos modos: el antiguo trío de balanceo del controlador desapareció, y el botón de modo pasa a «Show minimap».

El arco de balanceo es una escalera absoluta de −180° a +180° que nombra el ángulo sin rodeos: una pulsación o un arrastre fija el balanceo directamente en el fotograma en que ocurre (el controlador impulsa la actualización de los propios controles del anfitrión mediante `applyCameraConfig`, así que un anfitrión que renderiza por demanda repinta de inmediato en vez de esperar al siguiente cambio ajeno), el teclado avanza 1° / 4° con Home / End en los extremos, y la lectura en la costura ±180° conserva el signo al que caminó el usuario, porque son la misma pose. `steerable` es lo que refleja la bola: cuando el tablero no acepta conducción, el controlador se degrada a una lectura: sin gestos, sin zona de agarre del anillo, ambos arcos deshabilitados.

`[D]` La conducción se **informa, nunca se realiza**: Vue muta el `OrbitControls` propio del tablero, el `camera.up` y los vuelos del motor en su sitio; el espejo emite los números ya resueltos que tomaría la llamada de los controles (`on_steer` para `rotateLeft` / `rotateUp`, `on_dolly` para la rueda, `on_fov` para `applyCameraConfig`, `on_axis_view` para un toque de extremo de eje, `on_roll` / `on_roll_to` para el anillo y el arco de balanceo). El host mantiene la ventana polar y decide si una vista de eje es alcanzable. El espejo no tiene ventana polar que leer, así que no puede hacerse esa pregunta: mientras la placa sea dirigible **y haya un manejador `on_axis_view` conectado**, cada extremo que pinta lleva `data-reachable="true"`, y de lo contrario los seis llevan `false`: reporta el toque por `on_axis_view` y deja decidir al host; el mismo booleano gobierna su `tabindex` / `aria-disabled`. Un host de Vue que se hace cargo del ajuste define `engine.axisView(axis, sign)`: con el gancho presente toma los seis extremos. El controlador nivela el horizonte, entrega la pulsación sin emitir su propio vuelo de ajuste (solo se ejecuta la cancelación de vuelo `flyTo(..., 0)` que hace toda pulsación) y marca todos los extremos como alcanzables, porque el host ha tomado la pregunta (un runtime que ensancha su propia ventana polar para el vuelo puede ajustarse a vistas que la ventana por sí sola llama inalcanzables).

```hikari tsx
import { HkBoard3D, type Board3DEngine } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };

export default () => (
  <div style={stage}>
    <HkBoard3D
      minimap
      minimapDefaultMode="gizmo"
      onReady={(engine: Board3DEngine) => { void engine; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:320px",
        Minimap3D {
            canvas: None,
            mode: Minimap3DMode::Gizmo,
            steerable: true,
            roll_deg: 0.0,
        }
    }
}
```

## Plegado, el contrato de cromo y la superficie del host

El plegado renderiza un pequeño botón de icono de mapa en el sitio de la tarjeta; pulsarlo la expande. La barra se oculta mientras un arrastre está en curso, y el cromo de zoom marca sus propios gestos para que una pulsación en la barra nunca arme una órbita.

`[D]` Toda API 3D es del host, una por una: la segunda `PerspectiveCamera` (fov 48, cerca 0.1, lejos 10000), los glifos de la capa auxiliar, el marco del plano de vista, las mallas de marcador por objeto y su color, `addPostRender` / `removePostRender`, y el `dispose()` más `forceContextLoss()` al desmontar. El espejo renderiza el shell desnudo `canvas.hk-minimap3d-canvas` de Vue con los mismos atributos `width`/`height` cuando el host no inyecta ningún lienzo, así que un host que resuelva el elemento por clase lo sigue encontrando.

`[D]` Las etiquetas difieren en origen pero no en redacción: Vue codifica los literales `zoomToolbar.*`, mientras el espejo lee `components.hk.minimap3d.*` y `components.hk.zoomToolbar.resetView` mediante `t()` con esas mismas palabras como reservas, así que el DOM en inglés es idéntico. `[D]` No hay descarte de popup a nivel de documento ni captura de puntero en el lado de Rust: Escape y el clic exterior del emergente del deslizador pertenecen al host, y un arrastre que sale de la tarjeta se detiene hasta que el puntero vuelve.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:320px",
        Minimap3D { canvas: None, collapsed: true, collapsible: true }
        Minimap3D { canvas: None, slider_open: true, zoom_percent: 115.0 }
    }
}
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `engine` | `Object as PropType<Minimap3DEngine>` | — | ✓ |
| `collapsible` | `Boolean` | `false` | — |
| `defaultCollapsed` | `Boolean` | `false` | — |
| `defaultMode` | `String as PropType<Minimap3DMode>` | `"map"` | — |
| `zoomControls` | `Boolean` | `true` | — |
| `onReset` | `Function as PropType<() => void>` | `undefined` | — |

### Rust

**Propiedades** — `Minimap3D`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `canvas` | `Option<Element>` | `None` | The HOST's render canvas (see the header). |
| `collapsed` | `bool` | `false` | The folded state (Vue: the local `collapsed` ref seeded by `defaultCollapsed`); controlled here. |
| `collapsible` | `bool` | `false` | Grow the minimize button in the zoom bar (Vue: `collapsible`). |
| `slider_open` | `bool` | `false` | Whether the slider pop is open (Vue's local `sliderOpen`); controlled here (see the header). |
| `zoom_percent` | `f64` | `MINIMAP_3D_DEFAULT_ZOOM_PERCENT (100.0)` | The map ladder's current rung (Vue's local `zoomPercent` ref). |
| `theta` | `f64` | `0.0` | The map eye's azimuth on the sphere centred on the main camera (Vue's local `theta`; seed it with `minimap_3d_seed_angles`). |
| `phi` | `f64` | `MINIMAP_3D_DEFAULT_POLAR (1.1)` | The map eye's polar angle (Vue's local `phi`, seeded at `1.1`). |
| `on_zoom_to` | `Option<EventHandler<f64>>` | `None` | Zoom request with an already clamped percent (Vue: the wheel / ± / slider writes into `zoomPercent`). |
| `on_orbit` | `Option<EventHandler<(f64, f64)>>` | `None` | Orbit request with the running `(theta, phi)` (Vue: the drag mutation). |
| `on_reset` | `Option<EventHandler<MouseEvent>>` | `None` | Reset intent (user ruling 2026-12-20: the button is a control in BOTH modes). |
| `on_collapsed_change` | `Option<EventHandler<bool>>` | `None` | Collapse intent (Vue's `toggleCollapsed`). |
| `on_slider_open_change` | `Option<EventHandler<bool>>` | `None` | Slider-pop open/close intent (Vue's local `sliderOpen` writes). |
| `mode` | `Minimap3DMode` | `Minimap3DMode::Map` | Which form the card is in (Vue's local `mode` ref, seeded by `defaultMode`); controlled here — echo `on_mode_change` back. |
| `on_mode_change` | `Option<EventHandler<Minimap3DMode>>` | `None` | Mode-switch intent with the mode being switched TO (Vue's `toggleMode`). |
| `camera` | `Minimap3DCamera` | `Default::default()` | The main camera's pose — the controller draws the ball and the FOV read-out from it (Vue reads `engine.camera` every frame). |
| `steerable` | `bool` | `true` | Whether the board accepts steering (Vue: `controls.enabled !== false`). |
| `roll_deg` | `f64` | `0.0` | The horizon roll in degrees, as the bar prints it. |
| `ball_rect` | `Option<Minimap3DBallRect>` | `None` | The navigation ball's client rect, so a press maps into ball units (Vue: `ballRef.getBoundingClientRect()`). |
| `on_steer` | `Option<EventHandler<(f64, f64)>>` | `None` | A ball drag, in CSS px (Vue: `controls.rotateLeft` / `rotateUp` via `minimap_3d_gizmo_orbit_angles`). |
| `on_roll` | `Option<EventHandler<f64>>` | `None` | A ring drag's swept angle in degrees, already wrapped (Vue: `rollBy`). |
| `on_roll_to` | `Option<EventHandler<f64>>` | `None` | An absolute roll target, already clamped to the ladder (Vue: the roll arc's `pickRoll`). |
| `on_axis_view` | `Option<EventHandler<(u8, i8)>>` | `None` | An axis-end tap: <code>(axis 0&#124;1&#124;2, sign ±1)</code>. |
| `on_fov` | `Option<EventHandler<f64>>` | `None` | A clamped field-of-view target (Vue: `applyCameraConfig({ fov })`). |
| `on_dolly` | `Option<EventHandler<GizmoDollyRequest>>` | `None` | A wheel dolly request (Vue: `controls.dollyIn` / `dollyOut`). |
| `on_cancel_flight` | `Option<EventHandler<()>>` | `None` | The engine's tween cancel, fired once per press (Vue: `cancelFlight` — `flyTo(current pose, 0)`). |

<!-- api:end -->

## Accesibilidad

- Cada botón de la barra lleva un nombre accesible y un `title` que coincide, y el botón de modo lee «Show view controller» o «Show minimap» según lo que traiga una pulsación; el botón de restablecer conserva «Reset view», los controles de zoom solo del mapa conservan «Zoom out» / «Zoom in» / «Zoom level», y los dos arcos del controlador llevan sus propios nombres de deslizador («Roll», «Field of view»).
- La etiqueta de porcentaje es un botón con `aria-haspopup="dialog"` y `aria-expanded` que sigue al emergente del deslizador, así que el emergente se anuncia como un desplegable en lugar de aparecer de la nada.
- Las etiquetas de escala del emergente del deslizador en ambos extremos son `aria-hidden`, porque el deslizador mismo lleva el valor y el rango; son solo contexto visual.
- El estado congelado es un único botón llamado «Show minimap»: hay exactamente un control en ese estado, y hace una sola cosa.
- La bola de navegación emite por asa `role="button"`, `tabindex` y `aria-disabled`, así que los extremos de eje se exponen a la tecnología de asistencia. `[D]` **No son activables por teclado en el lado de Rust**: la bola llega como una única cadena de marcado de confianza, así que no puede engancharse ninguna escucha de tecla por nodo. Una pulsación y suelta dentro del margen del asa dispara `on_axis_view`; un host que quiera paridad de teclado posee el manejo de teclas de un SVG que reemita.
- Desplazar la visión general, arrastrar la bola y arrastrar el anillo son gestos de arrastre sin equivalente de teclado en ninguno de los dos lados; los botones de la barra son el subconjunto alcanzable con teclado, y por eso llevan nombre.
- La tarjeta es un instrumento de puntero dentro de un instrumento de puntero más grande: el tablero mismo no es enfocable, así que nada de aquí es alcanzable sin puntero salvo que el host aporte sus propios controles en la superposición del tablero.

## Componentes relacionados

- [Board3D](./board-3d.md) — la superficie de escena a la que pertenece este minimapa, y el componente que lo acopla por defecto.
