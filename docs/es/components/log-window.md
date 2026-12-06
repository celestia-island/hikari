---
title: Ventana de registro
icon: logs
component:
  layer: layer3
  group: window-desktop
  order: 460
  vue: HkLogWindow
  rust: LogWindow
---

# LogWindow Ventana de registro

`HkLogWindow` es un visor de registros de servicio con pestañas: una tira de pestañas sobre búferes de líneas independientes, un conmutador de pausa, un conmutador de autodesplazamiento, un control de copiar y un control de limpiar, dentro de un cuerpo desplazable de altura fija. **Las líneas son props**: quien llama sigue añadiéndolas, y el componente nunca posee el búfer: limpiar emite `clearTab(key)` para que el host reinicie esa pestaña, y copiar lee las líneas unidas de la pestaña actual.

En el lado de Vue el visor *es* un modal: renderiza `HModal` alrededor del cuerpo y toma `modelValue` / `title` / `width` del host. La forma de Rust renderiza solo el cuerpo y deja el cromo de ventana a quien llama: el cuerpo es idéntico, el marco no.

- Una cola en vivo única sin pestañas, sin controles y sin modal es el `InfiniteTail` de Rust / [Terminal](./terminal.md); un visor de registros quiere pestañas y controles.
- Un terminal que *es* la superficie (xterm, entrada de teclado, protocolos de imagen) es [HkTerminal](./terminal.md): este componente es un visor de solo lectura de líneas ya recogidas.
- Una entrada coloreada que se clasifica ella misma no es tarea de este componente: solo clasifica lo que pinta (véase abajo).

## Importación

```tsx
import { HkLogWindow, type HLogTab } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // LogWindow, LogTab, LogLevel
use hikari_components::prelude::*; // LogWindowProps, rsx!, VNode
```

`HkLogWindow` es una exportación con nombre del barrel (como el alias heredado `HLogWindow` y el tipo `HLogTab`). La forma en Rust es una función simple, `LogWindow(LogWindowProps { … })`; `LogTab` y `LogLevel` son nombres de la raíz del crate que **no** están en el prelude, mientras que `LogWindowProps` sí.

## Pestañas, la pestaña activa y la clase de nivel

`tabs` es una lista ordenada de `{ key, title, lines }`: una prop de array en Vue, un `Vec<LogTab>` en Rust. La pestaña activa es un **local cerrado** en Vue (un `ref<string>`) con un watcher que la reinicia a la primera pestaña siempre que la lista ya no la contenga, y a nada cuando la lista se vacía. Ese watcher corre de inmediato, así que la primera pestaña está activa desde el primer renderizado. Cambiar de pestaña salta al final del nuevo búfer, porque es para lo que está un visor de registros.

La gravedad de la línea se deriva, no se aporta: `levelOf` pasa la línea a mayúsculas y elige la primera coincidencia —`ERROR` → `error`, `WARN` → `warn`, `DEBUG` o `TRACE` → `debug`, cualquier otra cosa → `info`— y la entrada recibe `s-log-entry s-log-entry-{level}`. El espejo porta el mismo clasificador como `log_level_of`, en el mismo orden.

**[D] el espejo añade un filtro.** `levels: Option<Vec<LogLevel>>` conserva solo los niveles listados; `None` o una lista vacía lo conserva todo (un selector vaciado nunca deja la ventana en blanco). Vue no tiene tal prop: clasifica una línea sin llegar a ocultar ninguna. En el lado de Rust una vista filtrada pinta por lo tanto menos filas `s-log-entry` de las que tiene el búfer de la pestaña, y la carga de la copia sigue viniendo del búfer **sin filtrar** (`log_copy_text(active_lines)`), que es el comportamiento honesto para «copiar esta pestaña» pero conviene saberlo antes de construir una interfaz de filtro de registros encima.

```hikari tsx
import { HkLogWindow, type HLogTab } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const paused = ref(false);
const tabs = ref<HLogTab[]>([
  { key: "api", title: "api", lines: ["INFO ready", "WARN slow"] },
]);

export default () => (
  <HkLogWindow
    v-model={open.value}
    v-model:paused={paused.value}
    tabs={tabs.value}
    height="180px"
    onClearTab={(key: string) => {
      tabs.value = tabs.value.map((tab) => (tab.key === key ? { ...tab, lines: [] } : tab));
    }}
  />
);
```

```hikari rust
let tabs = vec![
    LogTab { key: "api".to_string(), title: "api".to_string(), lines: vec!["INFO ready".to_string(), "WARN slow".to_string()] },
];
rsx! {
    LogWindow { model_value: true, tabs, height: "180px".to_string() }
}
```

Lo único que esta tarjeta no puede mostrar honestamente es el modal de Vue: en la vista previa la forma TSX se renderiza dentro de `HModal`, así que la tarjeta se abre como una *ventana* de registro completa con barra de título y un ancho, mientras la tarjeta de Rust es el `div.s-log-viewer` desnudo a 180px. Mismo cuerpo, distinto marco: ese es el primer delta de esta página.

## Autodesplazamiento, seguimiento y el conmutador de pausa

`autoscroll` es un `ref(true)` local en Vue y un `bool` controlado (`true` por defecto) en el espejo. Los dos no son el mismo cableado: la prop `autoFollow` de Vue es `autoscroll && !paused`, y su `HScrollContainer` implementa la fijación: mientras el usuario se queda cerca del fondo la ventana cabalga la línea más nueva, y pausar levanta la fijación. El espejo no tiene motor de desplazamiento, así que calcula la misma regla de armado (`log_follow_active`) y la expone como `data-follow="true" | "false"` en la región de desplazamiento; cuando `max_lines` acota la lista también pinta solo la ventana de cola, así que un visor en seguimiento sigue mostrando las líneas más nuevas sin ningún efecto de desplazamiento.

`paused` es **opcionalmente controlada** en el lado de Vue: la prop siembra un ref local, un watcher se resincroniza desde ella, y el conmutador emite `update:paused` con el siguiente valor y escribe el ref él mismo. En el espejo `paused: bool` es el estado: el conmutador informa del siguiente valor mediante `on_pause_toggle` y quien llama posee el volteo. En pausa, el control de pausa lleva `data-active="true"` y su título cambia de «Pause» a «Resume»; el autodesplazamiento conserva su propio `data-active`.

```hikari tsx
import { HkLogWindow, type HLogTab } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const paused = ref(true);
const tabs: HLogTab[] = [
  {
    key: "engine",
    title: "engine",
    lines: [
      "INFO boot: 12 modules",
      "DEBUG loading uuid=8c1a",
      "WARN retry 2/3 in 400ms",
      "ERROR upstream 503",
    ],
  },
];

export default () => (
  <HkLogWindow
    v-model={open.value}
    v-model:paused={paused.value}
    tabs={tabs}
    height="150px"
    title="Service logs"
    width="34rem"
  />
);
```

```hikari rust
let tabs = vec![LogTab {
    key: "engine".to_string(),
    title: "engine".to_string(),
    lines: vec![
        "INFO boot: 12 modules".to_string(),
        "DEBUG loading uuid=8c1a".to_string(),
        "WARN retry 2/3 in 400ms".to_string(),
        "ERROR upstream 503".to_string(),
    ],
}];
rsx! {
    LogWindow {
        model_value: true,
        tabs,
        paused: true,
        autoscroll: true,
        height: "150px".to_string(),
    }
}
```

Este par está deliberadamente **en pausa en ambos lados**, para que la instantánea sea estable en lugar de una cola en movimiento: la tarjeta de Rust muestra el control de pausa con `data-active="true"`, el control de autodesplazamiento activo, y la región llevando `data-follow="false"` (`follow` es `autoscroll && !paused`). Los cuatro tipos de entrada son visibles en ambos: `s-log-entry-info`, `-debug`, `-warn` y `-error` de las cuatro líneas, clasificadas por la misma regla de primera coincidencia.

## Copiar, limpiar y la respuesta honesta

Tanto copiar como limpiar están **deshabilitados cuando la pestaña activa no tiene líneas** (`disabled=""` en el botón, en ambas formas). Copiar une las líneas con `"\n"` y las entrega al portapapeles; limpiar emite la clave de la pestaña activa y nada más. Un cambio en el recuento de líneas reevalúa ambos botones, así que un host que limpie su búfer los ve pasar a deshabilitados sin ningún cableado extra.

La respuesta de la copia es donde las dos formas difieren de verdad, y es un hecho del tiempo de ejecución, no una decisión de estilo: Vue copia mediante `useClipboardWithToast(useToast())`, así que la información sobre herramientas del control de copiar **nunca** cambia a «Copied»: el toast es la única señal (un control de copia de dos señales se retiró a propósito). El espejo no tiene API de portapapeles, así que `on_copy` entrega el texto unido al host y la cara se queda constante. Un host de Rust que quiera respuesta renderiza el `ToastComponent` de la familia y muestra el resultado él mismo.

```hikari tsx
import { HkLogWindow, type HLogTab } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const tabs = ref<HLogTab[]>([
  { key: "worker", title: "worker", lines: [] },
  { key: "cron", title: "cron", lines: ["INFO tick 12:04", "INFO tick 12:05"] },
]);

export default () => (
  <HkLogWindow v-model={open.value} tabs={tabs.value} height="140px" width="32rem" />
);
```

```hikari rust
let tabs = vec![
    LogTab { key: "worker".to_string(), title: "worker".to_string(), lines: Vec::new() },
    LogTab { key: "cron".to_string(), title: "cron".to_string(), lines: vec!["INFO tick 12:04".to_string(), "INFO tick 12:05".to_string()] },
];
rsx! {
    LogWindow { model_value: true, tabs, height: "140px".to_string(), max_lines: 200 }
}
```

La primera pestaña está vacía a propósito. En la tarjeta de Rust la pestaña activa es la primera, así que copiar y limpiar salen `disabled=""` y la región de desplazamiento renderiza `div.s-log-empty` con «No log lines yet»; en la tarjeta TSX el mismo estado se alcanza pulsando la pestaña «worker». Seleccionar la segunda pestaña vuelve a habilitar ambos controles y pinta dos filas `s-log-entry-info`.

Dos deltas más que merecen decirse:

- **`model_value` condiciona todo el componente.** El espejo devuelve un nodo vacío cuando `model_value` es falso, igual que «la ventana no está en pantalla». En Vue la puerta es el `modelValue` de `HModal`, así que el *cuerpo* sigue existiendo en el árbol mientras el modal está cerrado; el retorno temprano del espejo es la lectura más estricta.
- **Iconos.** Vue usa los Pause / Play / ScrollText / Copy / Eraser de Lucide; el espejo los mapea a `MdiIcon::{Pause, Play, List, ContentCopy, Close}` porque el conjunto mínimo no incluye glifo de texto con desplazamiento ni de goma. El botón de autodesplazamiento lleva por lo tanto un glifo de lista y el de limpiar una ✕: mismas posiciones, mismos títulos, distintas imágenes.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `false` | — |
| `tabs` | `Array as PropType<HLogTab[]>` | — | ✓ |
| `paused` | `Boolean` | `false` | — |
| `height` | `String` | `"55vh"` | — |
| `title` | `String` | `undefined` | — |
| `width` | `String as PropType<ModalWidth>` | `"60rem"` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:modelValue` | `boolean` |
| `update:paused` | `boolean` |
| `clearTab` | `string` |

### Rust

**Propiedades** — `LogWindow`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `model_value` | `bool` | `false` | Window open state (Vue `modelValue`); closed renders nothing. |
| `tabs` | `Vec<LogTab>` | `[]` | The tabs, each an ordered list of log lines (Vue: required). |
| `active_tab` | `Option<String>` | `None` | Controlled active tab key; unknown keys fall back to the first tab. |
| `paused` | `bool` | `false` | Controlled pause state (suppresses follow while armed). |
| `autoscroll` | `bool` | `true` | Autoscroll toggle (Vue's internal `autoscroll` ref, default true). |
| `levels` | `Option<Vec<LogLevel>>` | `None` | Level allow-list; `None` (or an empty list) keeps every line. |
| `max_lines` | `usize` | `0` | Tail-window bound while following; `0` paints every line. |
| `height` | `String` | `String::from(LOG_WINDOW_DEFAULT_HEIGHT)` | Body height as a CSS length (Vue default `55vh`). |
| `on_tab_select` | `Option<EventHandler<String>>` | `None` | A tab was clicked (next active key). |
| `on_pause_toggle` | `Option<EventHandler<bool>>` | `None` | The pause control was toggled (next `paused` value). |
| `on_autoscroll_toggle` | `Option<EventHandler<bool>>` | `None` | The autoscroll control was toggled (next `autoscroll` value). |
| `on_clear` | `Option<EventHandler<String>>` | `None` | The clear control was pressed (the active tab key). |
| `on_copy` | `Option<EventHandler<String>>` | `None` | The copy control was pressed (the joined lines). |
| `class` | `String` | `""` | — |

<!-- api:end -->

## Accesibilidad

- La región de desplazamiento es una `region` con nombre en el lado de Vue: `HScrollContainer` recibe `scrollRole="region"` y un `scrollLabel` que vale por defecto el título de la ventana («Logs»), así que el cuerpo del registro es alcanzable por navegación de referentes y se anuncia por su nombre. El `div.s-log-viewer-scroll` del espejo lleva el estado de seguimiento como `data-follow` pero **ningún rol y ningún nombre**: un usuario de teclado o de lector de pantalla encuentra ahí una caja de desbordamiento sin nombre. Los hosts que necesiten paridad envuelven la salida del espejo en una región etiquetada.
- Los cuatro disparadores de pestaña son elementos `<button>` simples con el título visible como su único texto: no hay `role="tablist"`, ni `role="tab"`, ni `aria-selected`, ni `aria-controls`. La pestaña activa se marca solo con `data-active="true"`, que la tecnología de asistencia no ve. Un usuario de lector de pantalla puede pulsar cada pestaña pero no se le dice cuál es la actual; ponga el nombre de la pestaña activa en el título circundante, o añada `aria-pressed` en el marcado que impulse el CSS del host, si esa distinción importa.
- Pausa / autodesplazamiento, copiar y limpiar son botones solo de icono: cada uno lleva un `title` («Pause» / «Resume», «Autoscroll», «Copy», «Clear») y el glifo de dentro es un detalle de renderizado. Un `title` se anuncia como descripción, no como nombre, y no se expone en táctil: estos cuatro son los nombres más débiles del componente. Sus claves de i18n son `hikari::log.*` en Vue y `components.hk.log_window.*` en el espejo, con las mismas reservas inglesas.
- El estado deshabilitado de copiar / limpiar es un atributo `disabled` real, así que ambos se saltan en el orden de tabulación y se anuncian como no disponibles en lugar de no hacer nada en silencio.
- Cambiar de pestaña no mueve el foco a ningún sitio ni anuncia nada: las filas del nuevo búfer simplemente aparecen. Si un host necesita que el cambio se anuncie, la actualización de la región viva pertenece al host.
- El estado vacío es texto dentro de la región de desplazamiento («No log lines yet»), así que una pestaña vacía se lee como vacía en lugar de como un widget roto.

## Componentes relacionados

- [Terminal](./terminal.md) — la superficie xterm interactiva, para flujos que necesitan entrada de teclado y manejo de secuencias de escape en lugar de una lista de líneas recogidas.
