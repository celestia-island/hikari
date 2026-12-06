---
title: Barra de título
icon: panel-top
component:
  layer: layer3
  group: window-desktop
  order: 440
  vue: HkTitleBar
  rust: TitleBar
---

# TitleBar Barra de título

`HkTitleBar` es la barra de título de la ventana de un shell híbrido: un marco con título personalizado de Tauri o un marco sin bordes de Electron. Renderiza un icono de aplicación, un título y un subtítulo a la izquierda, un espaciador, y un conjunto de botones de título a la derecha (acciones personalizadas opcionales, después minimizar, maximizar / restaurar y cerrar), y **emite** las tres intenciones en lugar de tocar una API de shell. Hikari se mantiene sin dependencias: el host cablea `minimize` / `toggle-maximize` / `close` a su propia ventana.

El arrastre es CSS puro (`app-region: drag` en la barra) más el atributo `data-tauri-drag-region` al que se engancha el manejador inyectado de Tauri. La barra se marca con la región de arrastre profunda de hikari para que toda la superficie arrastre y maximice con doble clic, mientras los hijos interactivos conservan su propia semántica de puntero.

- Un conjunto desnudo de los tres botones, sin título, es [WindowControls](./window-controls.md): los dos son hermanos, no un compuesto: este componente dibuja sus propios botones y no monta aquel.
- Una cabecera dentro de la aplicación, dentro de una página, es `AdminHeader` / `PageHeader`; una barra de título es cromo de ventana y solo aplica donde el host posee el marco.
- La forma de Rust, `TitleBar`, espeja el mismo DOM y los mismos tres botones de título; sus deltas documentados son el tema de la última sección.

## Importación

```tsx
import { HkTitleBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TitleBar, TitleBarAction
use hikari_components::prelude::*; // TitleBarProps, rsx!, VNode
```

`HkTitleBar` es la exportación por defecto del barrel (el alias heredado `HTitleBar` apunta al mismo módulo); las cadenas de los botones resuelven por el contexto de i18n de la biblioteca, no por props. `TitleBar` es una función simple en la raíz del crate —`TitleBar(TitleBarProps { … })`— y `TitleBarAction` (el registro de acción personalizada) también está en la raíz del crate, **no** en el prelude, mientras que `TitleBarProps` sí.

## Título, subtítulo, icono y slots

`title` y `subtitle` son dos spans de texto en el bloque izquierdo; `subtitle` solo se renderiza cuando es veraz. `icon` es una **URL de `<img src>`**, no un nodo: renderiza `.hk-titlebar-icon` con `alt=""` (el icono es decoración, el nombre viene del texto a su lado). Un `icon` vacío no renderiza ningún `<img>`.

El slot `left` **sustituye** todo el bloque de título predeterminado en lugar de aumentarlo: esa es la vía de escape para un host que quiera migajas o una luz de estado en la barra de título. El slot `actions` se renderiza dentro de `.hk-titlebar-actions` *antes* de los botones de acción personalizada y de los botones de título, así que un control aportado por el host se sienta a la izquierda de los tres botones de ventana.

```hikari tsx
import { HkTitleBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "520px" };

export default () => (
  <div style={frame}>
    <HkTitleBar title="Shittim Chest" subtitle="admin" />
    <HkTitleBar title="Maximized" maximized />
    <HkTitleBar title="Only close" showMinimize={false} showMaximize={false} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:520px",
        TitleBar { title: "Shittim Chest".to_string(), subtitle: "admin".to_string() }
        TitleBar { title: "Maximized".to_string(), maximized: true }
        TitleBar { title: "Only close".to_string(), show_minimize: false, show_maximize: false }
    }
}
```

Ambas tarjetas son las mismas tres barras, y la instantánea muestra exactamente lo que promete el contrato de marcado: la segunda barra lleva `data-maximized="true"` y su segundo botón lee `aria-label="Restore"` con el glifo de rectángulos apilados; la tercera lleva solo minimizar y cerrar. Note que la **etiqueta del botón de maximizar sigue a `maximized`** en ambas formas: el estado es una prop controlada en cada lado, así que el host la voltea cuando el shell informa de un cambio de tamaño.

## Botones de título y acciones personalizadas

`showMinimize` / `showMaximize` / `showClose` son tres booleanos independientes, todos `true` por defecto; el orden de renderizado es acciones personalizadas, minimizar, maximizar/restaurar, cerrar, y nunca se reordena: el radio de esquina `:last-child` de la hoja depende de que cerrar sea el último. Solo el botón de cerrar lleva la clase extra `hk-titlebar-btn-close` (la esquina de ventana recta).

`customActions` es un array de `{ id, label, icon? }`: cada uno renderiza un `button.hk-titlebar-btn` a la **izquierda de minimizar**, con `label` usado a la vez como `title` y `aria-label`, y una pulsación emite `action` con ese `id`. El icono se renderiza como nodo, así que el host pasa el glifo que quiera. Cada botón llama a `stopPropagation` antes de emitir, así que una pulsación de botón de título nunca llega a los gestos propios de la barra.

```hikari tsx
import { HkTitleBar } from "@celestia-island/hikari";
import { Copy } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };

export default () => (
  <div style={frame}>
    <HkTitleBar
      title="Console"
      customActions={[
        { id: "copy-link", label: "Copy session link", icon: <Copy size={14} /> },
      ]}
      onAction={(id: string) => { void id; }}
    />
  </div>
);
```

```hikari rust
let custom = vec![TitleBarAction {
    id: "copy-link".to_string(),
    label: "Copy session link".to_string(),
    icon: None,
}];

rsx! {
    div { style: "width:520px",
        TitleBar { title: "Console".to_string(), custom_actions: custom }
    }
}
```

La acción personalizada es donde las dos formas difieren visiblemente: Vue renderiza `a.icon` como nodo dentro del botón, el espejo toma un `Option<Element>` y aquí pasa `None`, así que el botón de Rust está vacío aparte de su `aria-label`. Ninguna implementación incluye un glifo predeterminado para una acción personalizada: aporte uno, o el botón es un rectángulo que parece sin etiqueta con una información sobre herramientas.

**[D] dos deltas deliberados.** Primero, las informaciones sobre herramientas de los botones: Vue lee las claves `hikari::titleBar.*` de su bundle preestablecido; el espejo lee `components.hk.titleBar.{minimize,maximize,restore,close}` mediante `hikari_i18n::t` con las palabras inglesas de Vue como reserva. Hasta que un bundle de locale lleve esas cuatro claves, todos los locales renderizan los botones en inglés, que son las palabras que muestra Vue: así que el DOM en inglés es idéntico y un bundle que añada las claves localiza el espejo. Segundo, una `class` del host se añade tras `hk-titlebar` por el espejo, donde Vue fusiona él mismo la clase de caída; la lista de clases renderizada acaba siendo la misma.

Un delta más que conviene decir claramente, porque parece un fallo en una instantánea: **un botón de título cuya devolución de llamada falta se renderiza habilitado y no hace nada** en ambas formas. Eso es el `emit` de Vue sin escucha, y el espejo lo copia a propósito: ocultar es tarea de las props `show_*`. (Su hermano [WindowControls](./window-controls.md) toma la decisión opuesta y deshabilita lo que no puede cablear.)

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `title` | `String` | `""` | — |
| `subtitle` | `String` | `""` | — |
| `icon` | `String` | `""` | — |
| `maximized` | `Boolean` | `false` | — |
| `showMinimize` | `Boolean` | `true` | — |
| `showMaximize` | `Boolean` | `true` | — |
| `showClose` | `Boolean` | `true` | — |
| `customActions` | `Array as () => { id: string; label: string; icon?: unknown }[]` | `() => []` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `minimize` | — |
| `toggle-maximize` | — |
| `close` | — |
| `action` | `string` |

### Rust

**Propiedades** — `TitleBar`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `title` | `String` | `""` | Caption text (Vue default `""`). |
| `subtitle` | `String` | `""` | Secondary caption text (Vue default `""`; empty omits the span). |
| `icon` | `String` | `""` | App icon URL rendered left of the title (Vue: `icon` is the `<img>` `src`, NOT a node). |
| `maximized` | `bool` | `false` | Controlled maximized state (Vue: the `maximized` prop). |
| `show_minimize` | `bool` | `true` | Render the minimize caption (Vue default true). |
| `show_maximize` | `bool` | `true` | Render the maximize/restore caption (Vue default true). |
| `show_close` | `bool` | `true` | Render the close caption (Vue default true). |
| `custom_actions` | `Vec<TitleBarAction>` | `[]` | Extra icon buttons rendered left of minimize; each reports its id through `on_action` (Vue: `customActions`). |
| `class` | `String` | `""` | Extra class appended to the root. |
| `left` | `Option<Element>` | `None` | Replaces the default title block entirely (Vue: the `left` slot). |
| `actions` | `Option<Element>` | `None` | Content rendered BEFORE the custom actions (Vue: the `actions` slot). |
| `on_minimize` | `Option<EventHandler<MouseEvent>>` | `None` | Minimize request (Vue: the `minimize` emit). |
| `on_toggle_maximize` | `Option<EventHandler<MouseEvent>>` | `None` | Maximize/restore request (Vue: the `toggle-maximize` emit). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Close request (Vue: the `close` emit). |
| `on_action` | `Option<EventHandler<String>>` | `None` | A custom action button was clicked; carries its id (Vue: the `action` emit). |

<!-- api:end -->

## Accesibilidad

- Cada botón de título es un `<button type="button">` real que lleva tanto un `title` como un `aria-label` con la misma cadena, así que la información sobre herramientas y el nombre accesible nunca discrepan: «Minimize», «Maximize» o «Restore», «Close». La etiqueta sigue a la prop controlada `maximized`, así que el botón central de una ventana maximizada anuncia «Restore».
- Los glifos son decoración: se inyectan como marcado estático de confianza en un host `style="display:contents"` con `aria-hidden="true"` en el `<svg>`, así que no añaden nada al nombre ni ocupan caja en la disposición.
- El icono de aplicación es `<img alt="">`, explícitamente decorativo. Una ventana cuya única identidad sea el icono necesita la prop `title`, o un slot `left` con texto real.
- El nombre de una acción personalizada es su `label`, usado para `title` y `aria-label`. Una `label` vacía deja el botón sin nombre, y el caso `icon: None` del espejo lo deja también sin contenido visible.
- La raíz de la barra es un `<div>` sin rol: no es una barra de herramientas ni gestiona el foco. El orden de Tab recorre los botones en orden de renderizado (acciones personalizadas, minimizar, maximizar, cerrar), y el botón de cerrar es la última parada antes de la siguiente región de la página, que es lo que un usuario espera en la esquina superior derecha.
- El comentario propio del código fuente de la barra dice que la selección de texto está desactivada en toda la superficie (los botones de título son cromo, no contenido), así que no confíe en seleccionar el texto del título; el espejo copia la misma regla por la hoja compartida.
- El arrastre es un gesto de puntero sin equivalente de teclado; los atajos propios del shell del host (y los tres botones) son la vía de teclado. El espejo renderiza el mismo marcador `data-drag-region` pero no añade lógica JS de arrastre: la región de arrastre CSS de la plataforma es todo el mecanismo en ambos lados.

## Componentes relacionados

- [WindowControls](./window-controls.md) — el conjunto desnudo de minimizar / maximizar / cerrar, cuando la ventana no tiene título que mostrar.
