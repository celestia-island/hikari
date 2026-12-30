---
title: Controles de ventana
icon: app-window-mac
component:
  layer: layer3
  group: window-desktop
  order: 450
  vue: HkWindowControls
  rust: WindowControls
---

# WindowControls Controles de ventana

`HkWindowControls` es el grupo minimizar / maximizar / cerrar para un host que ya posee su propio cromo de ventana. Renderiza tres botones de icono sin borde dentro de un `div` `.hk-window-controls`, pide al shell que realice la acción y vuelve a leer el estado maximizado del shell para que el glifo central siga a la ventana real en lugar de a una suposición local.

El modo es **deliberadamente explícito**: `variant` es una prop obligatoria sin valor predeterminado, y con uno de exactamente dos valores. `standard` son tres botones fantasma al escalón de tamaño del cromo de cabecera, para cabeceras de altura de contenido: el host mantiene el sangrado canónico del borde derecho. `flush` son cuadrados pegados al borde que llenan la altura del host, para barras de título realmente finas cuyo botón de cerrar debe tocar el marco. Omita la variante y no se renderiza nada.

- Una **barra de título** con un título, un subtítulo y estos botones en una sola franja es [TitleBar](./title-bar.md); las dos son hermanas y ninguna monta a la otra.
- El grupo asume un shell de escritorio. `resolveWindowApi()` encuentra la API de ventana `__TAURI__` de Tauri o su superficie IPC `__TAURI_INTERNALS__`; sin shell, en plataformas Apple o con una variante inválida el componente renderiza `null`.
- La forma en Rust, `WindowControls`, mantiene dos de esas tres barreras como prop y explicita la diferencia: véase «Deltas».

## Importación

```tsx
import { HkWindowControls, isApplePlatform, type WindowControlsVariant } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // WindowControls, WindowControlsVariant, WindowControlAction, WindowControlWiring
use hikari_components::prelude::*; // WindowControlsProps, rsx!, VNode
```

`HkWindowControls` es la exportación predeterminada de su módulo y también se exporta desde el barrel, junto con `isApplePlatform` (la prueba de Apple sobre la que se basan las condiciones del renderizado) y el alias de tipo `WindowControlsVariant`. La forma en Rust es una función simple, `WindowControls(WindowControlsProps { … })`, y `WindowControlsVariant` / `WindowControlAction` / `WindowControlWiring` son nombres de la raíz del crate que **no** están en el prelude: impórtelos desde `hikari_components::*`.

## Los dos modos

`standard` renderiza tres `button.hk-window-controls__btn` con glifos Lucide de 16px (el glifo de restaurar es más pequeño, 14px), huecos cómodos y un pequeño lavado rojo redondeado al pasar por encima del botón de cerrar. `flush` añade el modificador `hk-window-controls--flush`, quita el radio, estira cada botón a la altura del host y encoge los glifos a 14 / 12 / 14px. Solo `flush` produce alguna vez una clase modificadora: no hay `--standard`. El mismo lavado de salida es un modificador estándar que la barra de título de un host puede poner en un `HkIconButton`: `hk-window-close--exit`, junto a la clase compartida `hk-window-close`, pinta el fondo rojo y un glifo blanco desde el único par de tokens `--hk-window-close-exit-*` que este clúster y el botón de cerrar de la barra de título también leen.

La raíz lleva `data-tauri-drag-region="false"`, que es lo que impide que los clics propios del grupo se traguen como arrastres de ventana por la barra de título circundante.

```hikari tsx
import { HkWindowControls } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "flex", gap: "16px", alignItems: "center" };

export default () => (
  <div style={frame}>
    <span>Rendered only inside a desktop shell.</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center",
        WindowControls { variant: Some(WindowControlsVariant::Standard) }
        WindowControls { variant: Some(WindowControlsVariant::Flush), maximized: true }
        WindowControls { variant: None }
    }
}
```

Esta es la única tarjeta de la página sin gemela de Rust visible, y la razón es un hecho y no una omisión: **el componente de Vue no puede renderizar en una pestaña de navegador.** Su condición de renderizado es `isApplePlatform()` → `resolveWindowApi()` → comprobación de variante, y en una página corriente `resolveWindowApi()` no devuelve nada, así que el ejemplo TSX montaría `null`. El espejo de Rust no tiene tal sonda: renderiza lo que describa el host, así que su tarjeta muestra los tres casos: standard, un grupo flush maximizado y el `variant: None` explícito, que no pinta nada (la tercera ranura vacía del marco).

Esa asimetría es lo más importante de esta página: **el componente de Vue es una integración con el shell, el componente de Rust es una representación del estado del shell.** Un host que previsualiza páginas en un navegador no obtiene controles de Vue y sí un grupo completo de Rust.

## Estado maximizado y el cableado

`maximized` es donde las dos implementaciones toman caminos opuestos. Vue lo posee: un `ref` local se alimenta de `watchMaximizedState(win, …)`, el ayudante compartido de tiempo de ejecución que lee el shell una vez, vuelve a leer en cada evento de redimensionado y recurre a un sondeo acotado solo cuando el shell nunca publica eventos. Ese watcher es la única vía de lectura, y `toggleMaximize` vuelve a leer `isMaximized()` después de la llamada para que el glifo nunca mienta aunque el shell dispare un redimensionado obsoleto. El espejo toma `maximized` como prop e informa de las tres intenciones mediante `on_minimize` / `on_toggle_maximize` / `on_close`, porque tairitsu no tiene API de ventana ni estado de señales.

```hikari tsx
import { HkWindowControls } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkWindowControls variant="flush" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center",
        WindowControls {
            variant: Some(WindowControlsVariant::Standard),
            on_minimize: Some(event_handler(|_event: MouseEvent| {})),
            on_toggle_maximize: Some(event_handler(|_event: MouseEvent| {})),
        }
        WindowControls {
            variant: Some(WindowControlsVariant::Standard),
            on_close: Some(event_handler(|_event: MouseEvent| {})),
        }
    }
}
```

Lea los dos grupos de Rust como la regla de derivación de deshabilitado hecha visible (verificado renderizándolos: el marcado capturado lleva `disabled=""` exactamente en el botón de cerrar del primer grupo y en minimizar más maximizar del segundo). **[D]** el espejo deshabilita un botón cuyo callback es `None`: el primer grupo tiene un minimizar vivo y un maximizar vivo, y un **cerrar `disabled`**; el segundo tiene un cerrar vivo y minimizar + maximizar deshabilitados. Esa es la única adición de comportamiento del espejo, y existe porque el propio código fuente de Vue dice que una llamada rechazada por el shell «nunca debe parecer un botón operativo»: un glifo sin cableado conserva su forma pero no debe leerse como vivo. Vue, en cambio, declara siempre tres manejadores vivos y se traga un rechazo en `ignore(pending)`: una llamada rechazada por el shell deja el botón habilitado y el glifo que tenía.

Un grupo completamente cableado es idéntico byte a byte entre los dos: con los tres callbacks presentes el espejo no emite ningún atributo `disabled`, y los tamaños de glifo, los `aria-label`s y los pares de clases son el mismo marcado Lucide.

La tarjeta TSX de arriba es la forma honesta más breve: un grupo flush, en un shell en el que renderizará.

## Deltas

- **[D] la derivación de deshabilitado** (arriba) es la única diferencia de comportamiento.
- **[D] las etiquetas se leen de i18n.** Vue codifica los literales ingleses `Minimize` / `Maximize` / `Restore` / `Close`; el espejo resuelve `components.hk.windowControls.{minimize,maximize,restore,close}` con esas mismas palabras inglesas como reservas, así que el DOM inglés es idéntico y un bundle que lleve las cuatro claves localiza el grupo.
- **[D] `class`** la añade al final el espejo; Vue fusiona él mismo la clase de fallthrough.
- Los tres hechos del host —plataforma Apple, variante inválida, sin shell— se colapsan en una prop en el espejo: `variant: Option<WindowControlsVariant>`, donde `None` devuelve un nodo vacío. Pase `None` en macOS (el sistema posee los semáforos) y en cualquier vista previa sin shell.
- El espejo expone las funciones de decisión puras que un host podría querer reflejar: `window_controls_button_disabled`, `window_controls_label`, `window_controls_buttons` y `window_controls_root_classes`. El lado de Vue conserva el mismo conocimiento dentro de la función de renderizado, excepto `isApplePlatform()`, que se exporta.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `variant` | `String as PropType<WindowControlsVariant>` | — | ✓ |

### Rust

**Propiedades** — `WindowControls`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `variant` | `Option<WindowControlsVariant>` | `None` | REQUIRED — no default. |
| `maximized` | `bool` | `false` | Controlled maximized state (Vue: the local ref fed by `isMaximized` / `onResized`). |
| `class` | `String` | `""` | Extra class appended to the root. |
| `on_minimize` | `Option<EventHandler<MouseEvent>>` | `None` | Minimize intent (Vue: `win.minimize()`). |
| `on_toggle_maximize` | `Option<EventHandler<MouseEvent>>` | `None` | Maximize/restore intent (Vue: `win.toggleMaximize()` + an `isMaximized` re-read, which the host performs to keep `maximized` truthful). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Close intent (Vue: `win.close()`). |

<!-- api:end -->

## Accesibilidad

- Cada control es un `<button type="button">` con un `aria-label` —«Minimize», «Maximize» / «Restore», «Close»— y el glifo de dentro es `aria-hidden="true"`, así que el nombre es la etiqueta y solo la etiqueta. En un tiempo de ejecución con un bundle de idioma, los nombres del espejo son las traducciones de ese bundle, no el inglés.
- El nombre del botón central cambia con el estado controlado: una ventana maximizada anuncia «Restore», no «Maximize». Ambas implementaciones fijan eso en la misma prop, así que un host que se olvide de alternar `maximized` también deja la etiqueta mal: la etiqueta es el informe honesto de lo que dice la prop.
- Un control `disabled` (el estado derivado del espejo) lo salta el orden de tabulación y se anuncia como `button` no disponible; conserva su nombre, así que un usuario de lector de pantalla oye que cerrar existe pero no está disponible en lugar de no encontrar nada.
- No se expone ningún glifo: el grupo aporta tres nombres y nada más al árbol de accesibilidad. No hay rol de grupo ni `aria-label` en la raíz, así que los tres botones no se anuncian como un conjunto: es el contexto de la barra de título circundante lo que los hace leerse como cromo de ventana.
- El orden de foco es de izquierda a derecha en el orden de renderizado (minimizar, maximizar/restaurar, cerrar), lo que deja cerrar al final: la convención del sistema. El componente no añade tabindex móvil ni trampa de teclado.
- La raíz lleva `data-tauri-drag-region="false"`, así que una pulsación en cualquier parte de un botón es una pulsación y nunca un arrastre de ventana; eso importa para el táctil y para los usuarios que hacen clic justo en el borde del marco.

## Componentes relacionados

- [TitleBar](./title-bar.md) — la barra de título que dibuja sus propios tres botones y un título, cuando el host no tiene ya una fila de título.
