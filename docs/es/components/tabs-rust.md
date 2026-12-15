---
title: Pestañas (Rust)
icon: panel-top-bottom-dashed
component:
  layer: layer2
  group: menus-tabs
  order: 20
  rust: Tabs
  rust_parts: [TabPane]
---

# Tabs (Rust) Pestañas (Rust)

`Tabs` es el contenedor de pestañas más antiguo del crate de Rust: una caja `.hk-tabs` cuyo `.hk-tabs-nav` contiene los disparadores y una barra de tinta, y cuyo `.hk-tabs-content` contiene los paneles. `TabPane` es el hijo que aporta un disparador y un panel. Esta página documenta un **componente nativo del crate de Rust (el original anterior al espejo)**: mantiene compilando las páginas de Rust existentes; las nuevas superficies deberían usar la franja de Vue, [HkTabs](./tabs.md).

`TabPane` no tiene página propia: se documenta aquí, con el contenedor que lo gobierna.

- El nombre compartido es la trampa. [HkTabs](./tabs.md) y su espejo de Rust `SegmentedTabs` son la pareja actual (semánticas `tablist` / `tabpanel`, un indicador de píldora deslizante, navegación con teclas de flecha). Este `Tabs` es un componente de Rust antiguo y sin relación, y **nada en Vue lo refleja**: no hay ninguna variante de `HkTabs` que renderice esta forma.
- Las variantes `TabPosition` declaradas pero vacías (`Right` / `Bottom` / `Left`) solo cambian un nombre de clase, y `on_change` nunca se llama: la superficie es un contenedor estático, no un conmutador operativo. Lea la segunda y la tercera secciones antes de confiar en cualquiera de las dos.
- Recurra a él mientras migra una página de Rust que ya renderiza esta forma; la pareja nueva es [HkTabs](./tabs.md) en el lado de Vue, cuyo espejo de Rust `SegmentedTabs` cubre solo la variante segmentada.

## Importación

```rust
use hikari_components::*;          // Tabs, TabPane, TabPosition
use hikari_components::prelude::*; // TabsProps, TabPaneProps, rsx!, VNode
```

Ambos son funciones simples, `Tabs(TabsProps { … })` y `TabPane(TabPaneProps { … })`. `TabsProps` y `TabPaneProps` están en el prelude; `TabPosition` no. Dentro de `rsx!` toda prop puede omitirse: `default_active` vale `""` por defecto, `tab_position` `TabPosition::Top`, `animated` `true`, y `class` / `children` la cadena vacía / el vnode vacío. Los dos slots de elemento son obligatorios en la práctica: `Tabs` no tiene `#[default]` en `children`, así que dele un bloque de hijos `rsx!`, escrito **desnudo** (`children: rsx! { … }`), no envuelto en `Some(…)`.

**Los ejemplos de Rust de este componente no pueden pasar el control de la documentación.** `Tabs` renderiza `props.children` **dos veces** (una dentro de `.hk-tabs-nav-list`, otra dentro de `.hk-tabs-content`), y cada `TabPane` lee su indicador de activo de un contexto que `Tabs` provee. Un fence se envuelve en un cuerpo de componente seguido de un único `render_to_html()`; el `TabPane` que el fence construye se construye antes de que `Tabs` provea el contexto —`#[component]` ejecuta su cuerpo cuando se construye el VNode— y por eso entra en pánico:

```
thread 'main' panicked at packages/components/src/navigation/tabs.rs:134:54:
TabsContext not found
```
El `:134:54` de ese informe es salida del propio rustc: la columna apunta al inicio de la llamada `expect(`, no a la cadena del mensaje.


Las dos mitades se renderizan por separado —`Tabs` con un hijo vacío y un `TabPane` con un `provide_context(Signal::new(…))` sembrado a mano—, pero un fence solo puede anidarlas sembrando a mano la señal antes de construir el hijo — una forma que el flujo propio del componente nunca produce. Por eso esta página **no incluye ningún fence** para el componente nativo del crate: la forma de llamada y el marcado producido se describen en prosa y en código en línea más abajo.

## Qué renderiza el contenedor

`Tabs` escribe una lista de clases en la raíz —`hk-tabs`, la clase de posición (`hk-tabs-top` / `hk-tabs-right` / `hk-tabs-bottom` / `hk-tabs-left`), `hk-tabs-animated` cuando `animated` es verdadero, y después `class`— y nada más se deriva de las props.

Dentro hay dos hijos en un orden fijo:

- `.hk-tabs-nav` contiene `.hk-tabs-nav-list[role="tablist"]`, cuyos hijos son `props.children` **otra vez**, y `.hk-tabs-ink-bar`. La barra de tinta lleva un `transform: translateX(...)` literal: la cadena de marcador de posición se pasa sin cambios, así que no coloca nada; no hay ninguna pasada de medición en Rust.
- `.hk-tabs-content` lleva `role="tabpanel"` y `props.children` una vez más.

Como la región de contenido es la misma lista de hijos que la navegación, un `Tabs` cuyos paneles son `TabPane`s tiene el par de disparadores de todos los paneles y el cuerpo de todos los paneles en **ambas** regiones. No hay ninguna regla de visibilidad por panel dentro del contenedor: lo único que decide el estado abierto de un panel es el `aria-hidden` / la clase activa del propio `TabPane`, y la región de contenido renderiza lo que produzcan los `children`. Disponga usted mismo las dos regiones si necesita que se vea exactamente un panel.

## `TabPane`, y el contexto que necesita

`TabPane` no es autosuficiente. Llama a `use_context::<Signal<String>>()` y **entra en pánico** cuando nada se lo ha provisto:

```
thread 'main' panicked at packages/components/src/navigation/tabs.rs:134:54:
TabsContext not found
```

Solo `Tabs` provee ese contexto, y solo mientras `Tabs` mismo está renderizando; por lo tanto, la forma de llamada prevista es un `TabPane` como hijo directo de un `Tabs` que está renderizando, nunca un `TabPane` solo y nunca un `TabPane` evaluado antes del propio renderizado del contenedor. `Tabs` siembra la señal desde `default_active` y nunca la vuelve a escribir, así que el panel activo es una **constante del montaje**: no hay forma de cambiar la pestaña visible desde fuera, y ningún evento informa de un cambio.

Un panel renderiza dos nodos en un fragmento:

- un `div.hk-tabs-tab[role="tab"]` con `data-key` = `item_key`, `aria-selected` = activo, `aria-disabled` = `disabled`, las clases `hk-tab-active` / `hk-tab-disabled` según corresponda, un `span.hk-tabs-tab-icon` opcional en torno a `icon`, y un `span.hk-tabs-tab-label` que contiene `tab`;
- un `div.hk-tabs-tabpane[role="tabpanel"]` con `data-key`, `aria-hidden` = `"true"` cuando no está activo, la clase `hk-tabpane-active` / `hk-tabpane-inactive`, y sus `children` renderizados **solo mientras está activo** (el cuerpo de un panel inactivo es el vnode vacío dentro del elemento).

`item_key` se compara con el `default_active` del contenedor como una cadena simple: es también la única identidad del panel, de modo que dos paneles que comparten clave están activos a la vez.

La forma de llamada prevista es el contenedor con sus props (`default_active`, `tab_position`, `animated`, `class`, `on_change`) y un bloque `children` **desnudo** que contenga los paneles, cada panel con `item_key`, `tab`, `disabled`, `icon`, un bloque `children` desnudo y `class`.

## Las props que no se mueven

`TabPosition::Right` / `Bottom` / `Left` solo cambian la clase de posición de la raíz. La navegación es lo que la hoja de estilos haga con la clase de posición, la barra de tinta está siempre vacía, y la región de contenido siempre sigue a la navegación, así que las tres variantes difieren en el nombre de clase, no en el diseño.

`animated` igualmente solo añade o quita `hk-tabs-animated`; ningún código de Rust aquí lee la barra de tinta ni mide un panel. `on_change` se declara y nunca se invoca: ninguno de los dos componentes lo conecta a nada, y la selección no puede cambiar de todos modos (véase arriba).

`TabPane::icon` es un `Element` de forma libre, envuelto en la celda de icono de unos 16px tal como se da; renderice el glifo al tamaño que quiera. `disabled` llega a `aria-disabled` y a una clase, pero no a un atributo `disabled` real: el disparador es un `div`, así que sigue enfocable y con aspecto clicable y nada suprime una pulsación.

<!-- api:start -->
## API

### Rust

**Propiedades** — `Tabs`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `default_active` | `String` | `""` | — |
| `tab_position` | `TabPosition` | `TabPosition::Top` | — |
| `animated` | `bool` | `true` | — |
| `class` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |
| `on_change` | `Option<EventHandler<String>>` | `None` | — |


**Propiedades** — `TabPane`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `item_key` | `String` | `""` | — |
| `tab` | `String` | `""` | — |
| `disabled` | `bool` | `false` | — |
| `icon` | `Option<Element>` | `None` | — |
| `children` | `Element` | `(empty)` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## Accesibilidad

- Los dos roles son la buena parte de esta superficie: la navegación lleva `role="tablist"`, cada `TabPane` aporta un `role="tab"` con `data-key` y `aria-selected`, y su cuerpo es un `role="tabpanel"` con `aria-hidden` mientras está inactivo. Un lector de pantalla recibe por lo tanto el patrón aunque el estado visual no lo gobierne el contenedor.
- **Faltan los nombres.** La tablist no tiene `aria-label` y cada pestaña no tiene `id` / `aria-controls`; el panel no tiene `aria-labelledby`. Ninguno de los dos lados vincula una pestaña a su panel, así que la tecnología de asistencia no puede conectar las dos mitades del patrón, y una página con varias franjas da varias `tablist` sin nombre.
- **Deshabilitado no es deshabilitado.** `disabled` escribe `aria-disabled` en un `div[role="tab"]`; no hay `disabled` nativo, ni gestión de `tabindex`, ni manejador, así que el estado se anuncia pero no se aplica.
- **Nada es operable con teclado.** Los `div`s con un rol no llevan activación nativa; no hay recorrido con teclas de flecha, ni `tabindex` móvil, ni gestión de foco. La franja es inerte salvo que el host añada comportamiento, y un host no puede añadirlo sin un modelo de selección operativo, que este componente no tiene.
- **Contenido duplicado.** Como los mismos hijos se dibujan en ambas regiones, los paneles están presentes dos veces en el documento cuando el contenedor se usa como está diseñado. Cuente las pestañas y los paneles en el DOM antes de publicar una página construida sobre él.

## Componentes relacionados

- [HkTabs](./tabs.md) — la franja actual, del lado de Vue, y su espejo de Rust `SegmentedTabs` para la variante segmentada.
- [Menu (Rust)](./menu-rust.md) — el contenedor nativo hermano de la misma familia: misma época, misma deriva respecto a su apodo de Vue.
- [AdaptiveTabs](./adaptive-tabs.md) — la respuesta actual para una barra de pestañas que debe mantener sus opciones alcanzables en una pantalla estrecha.
