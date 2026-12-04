---
title: PaneHolder Contenedor de panel
icon: square-stack
component:
  layer: layer2
  group: motion
  order: 190
  vue: HkPaneHolder
  rust: PaneHolder
---

# PaneHolder Contenedor de panel

`HkPaneHolder` es el hueco de panel de **montaje permanente**: cada panel se queda en el árbol, y el contenedor alterna la alcanzabilidad en lugar de intercambiar el contenido. El panel inactivo es `display: none` —fuera de la disposición, inerte, ilegible para la tecnología de asistencia—, pero sus instancias de componente, su estado y sus watchers siguen todos vivos; el activo vuelve al flujo con una aparición de opacidad de un solo uso.

- Recurra a él para contenido que las primitivas de disolución por clave no pueden servir: un **almacén de borradores** cuyo estado de editor sin guardar vive en el componente, un lienzo o escenario WebGL demasiado caro de reconstruir, un socket que no debe desconectarse. [Crossfade](./crossfade.md) y [TransitionContainer](./transition-container.md) intercambian por clave, así que la generación saliente **se desmonta** cuando el intercambio termina: exactamente lo incorrecto para cualquiera de esos casos.
- `active` es un **booleano, no una clave**: un contenedor es un panel. Una superficie de pestañas renderiza un contenedor por panel persistente, junto a los huecos de panel corrientes que ya tiene.
- La aparición es pura opacidad a `--duration-normal`, a juego con el lenguaje de disolución —sin movimiento, nunca— y **no hay animación de salida**: el panel saliente simplemente se oculta, porque normalmente lo está cubriendo un panel corriente entrante cuyo propio fundido es el intercambio visible.

## Importación

```tsx
import { HkPaneHolder } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PaneHolder, PaneHolderTag
use hikari_components::prelude::*; // PaneHolderProps, rsx!, VNode
```

`PaneHolder` es una función simple, `PaneHolder(PaneHolderProps { … })`; dentro de `rsx!` toda prop puede omitirse: `active` vale `false` por defecto, así que un contenedor sin props renderiza un panel oculto, que es lo que debería ser un contenedor para un panel no activo. El `active` de Vue no tiene valor predeterminado: es un booleano obligatorio, así que `<HkPaneHolder>` sin él es un error de tipo en lugar de un panel oculto. `PaneHolderTag` está en `hikari_components`, no en el prelude.

## Activo, inactivo y lo que sigue vivo

El componente renderiza `<Tag class="hk-pane-holder" data-active={active || undefined}>` alrededor del slot. El atributo es una marca de **presencia**, no una bandera booleana: cuando está activo se escribe (`data-active`, `"true"` en el espejo, un atributo desnudo en Vue), y cuando está inactivo no se escribe en absoluto, porque las reglas de la hoja van por `[data-active]` y un `data-active="false"` las haría coincidir y mostraría el panel.

La hoja hace el resto: `.hk-pane-holder` es `display: none`, y `[data-active]` lo cambia a `display: block` y añade la animación de opacidad de un solo uso `hk-pane-holder-in`. No se desmonta nada en ninguna rama: el espejo es explícito en no poseer **ningún** estado (ni señal local, ni registro, ni escritura en el DOM), porque el invariante de keep-alive es enteramente el árbol del host más las dos reglas de la hoja.

`tag` elige el elemento host. El propio tipo de Vue permite `"div"` y `"section"` (`div` por defecto); el espejo lo convierte en un enum cerrado, `PaneHolderTag::Div` / `::Section`, para que nunca se renderice por accidente un nombre de elemento arbitrario.

```hikari tsx
import { HkPaneHolder } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "380px" };
const buttons: CSSProperties = { display: "flex", gap: "8px" };
const active = ref("draft");
const panes = ["draft", "preview"];

export default () => (
  <div style={frame}>
    <div style={buttons}>
      {panes.map((pane) => (
        <button type="button" key={pane} onClick={() => { active.value = pane; }}>{pane}</button>
      ))}
    </div>
    <HkPaneHolder active={active.value === "draft"}>
      <p>Draft editor — stays mounted, keeps its unsaved text.</p>
    </HkPaneHolder>
    <HkPaneHolder tag="section" active={active.value === "preview"}>
      <p>Preview — the same draft, rendered.</p>
    </HkPaneHolder>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:380px",
        div { style: "display:flex;gap:8px",
            button { "draft" }
            button { "preview" }
        }
        PaneHolder {
            active: true,
            children: rsx! { p { "Draft editor — stays mounted, keeps its unsaved text." } },
        }
        PaneHolder {
            tag: PaneHolderTag::Section,
            children: rsx! { p { "Preview — the same draft, rendered." } },
        }
    }
}
```

**La instantánea muestra las dos ramas, y ese es todo el contrato.** El primer contenedor lleva `data-active` y se lee como visible; el segundo no tiene `data-active` y es `display: none`, pero su marcado, su contenido y por lo tanto su instancia montada siguen todos ahí. La aparición de opacidad es la única parte que una instantánea no puede llevar: es la animación de la hoja sobre el contenedor activo, disparada por un tiempo de ejecución.

## Alternar, y las dos exenciones de la hoja

La aparición es una **animación declarada en la hoja**, no una duración en línea, así que a diferencia del morfismo de [TransitionContainer](./transition-container.md), tanto una consulta de medios como el interruptor global pueden alcanzarla, y ninguna necesita código en el componente:

- `html[data-css-animations="0"] .hk-pane-holder[data-active]` quita la animación del todo;
- `prefers-reduced-motion: reduce` la acorta a `--duration-fast` (0.15s).

El espejo no lleva por lo tanto ninguna prop de movimiento reducido: la hoja es el mismo archivo en ambas formas y el comportamiento es idéntico, dadas las mismas dos realidades en el documento del host.

Dos asimetrías menores, ambas aditivas en Rust: `class` es una prop explícita añadida tras `.hk-pane-holder` (Vue la fusiona por caída de atributos, que sale en el mismo orden), y no hay prop `style` en ninguna de las dos formas. El enum de etiqueta sustituye el cast de cadena de Vue, así que `PaneHolderTag::from_name` devuelve `Option` y un host que lea una etiqueta de la configuración debe manejar `None` en lugar de fiarse de la cadena.

```hikari tsx
import { HkPaneHolder } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "380px" };

export default () => (
  <div style={frame}>
    <HkPaneHolder active class="draft-pane">
      <p>A single active pane with a host class — the reveal runs once on becoming active.</p>
    </HkPaneHolder>
    <HkPaneHolder active={false} aria-label="Hidden but mounted">
      <p>The inactive branch: no data-active at all, still in the tree.</p>
    </HkPaneHolder>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:380px",
        PaneHolder {
            active: true,
            class: "draft-pane".to_string(),
            children: rsx! { p { "A single active pane with a host class — the reveal runs once on becoming active." } },
        }
        PaneHolder {
            children: rsx! { p { "The inactive branch: no data-active at all, still in the tree." } },
        }
    }
}
```

La `class` recae **después** de la clase propia del componente (`hk-pane-holder draft-pane`), así que una regla del host puede redirigir una instancia sin bifurcar la hoja; en Rust eso es la prop explícita `class`, en Vue es el atributo simple que cae a la raíz.

## Lo que esto no es

- **No es un montaje perezoso.** Ambas ramas se renderizan en los dos lenguajes: un contenedor inactivo construye igualmente el árbol de elementos de su slot. Un panel caro de *construir* (no solo de disponer) debería montarlo el host de forma perezosa y entregarlo al contenedor una vez.
- **No es un contenedor de desplazamiento.** El contenedor ni desplaza ni conserva la posición de desplazamiento por sí mismo; `display: none` descarta el desplazamiento de todo lo que hay dentro, así que un panel que deba recordar dónde estaba el lector tiene que guardarlo y restaurarlo.
- **No es un desplegable.** No hay disparador, ni estado expandido, ni asociación a un control: la tira de pestañas del host (por ejemplo [Tabs](./tabs.md) con `renderPanels` desactivado, o sus propios botones) posee la elección y define `active`.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `active` | `Boolean` | — | ✓ |
| `tag` | `String` | `"div"` | — |

### Rust

**Propiedades** — `PaneHolder`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `active` | `bool` | `false` | Whether THIS pane is the active one (Vue: required `active`). |
| `tag` | `PaneHolderTag` | `PaneHolderTag::Div` | The host element (Vue default `div`). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root element. |
| `children` | `Element` | `(empty)` | The pane's content (Vue: the default slot). |

<!-- api:end -->

## Accesibilidad

- Un panel inactivo queda **fuera del árbol de accesibilidad** —`display: none` lo quita del árbol de cajas y por lo tanto del árbol de accesibilidad— mientras su estado sobrevive. Esa es la combinación exacta que las primitivas de disolución no pueden dar: oculto para el lector, vivo para la aplicación.
- No se anuncia nada cuando un panel pasa a activo: ni región viva, ni `aria-selected`, ni atributo de estado que un lector de pantalla pronuncie. La tira de pestañas o el botón que lo cambió poseen ese trabajo, y el título propio del panel debería decir qué está viendo ahora el lector.
- El foco **no** se mueve ni se atrapa: el foco dentro de un panel que pasa a inactivo se pierde con el subárbol oculto, así que un host que alterne desde dentro de un panel debe sacar antes el foco. Es el mismo cuidado que pide la familia de disolución, por la misma razón.
- Una `class` u otro atributo pasado al host recae en el contenedor visible; el host no debería poner `aria-hidden` en un contenedor que piensa activar después, porque el `display: none` de la hoja ya lo quita y un `aria-hidden="false"` explícito no desharía eso.
- El movimiento reducido y el interruptor global de animaciones los maneja la hoja por completo (la aparición es una animación `@keyframes`, no una duración en línea), así que el contenedor nunca anima para un lector que lo ha desactivado, en ninguno de los dos lenguajes.

## Componentes relacionados

- [Crossfade](./crossfade.md) — la disolución por clave, para paneles que *sí* deben desmontarse al salir de escena.
- [TransitionContainer](./transition-container.md) — el morfismo medido, cuando el intercambio cambia también el contenedor.
- [DirectionalSwap](./directional-swap.md) — desplazamiento direccional de paneles, también por clave y por lo tanto también desmontando.
- [Tabs](./tabs.md) — la tira que normalmente elige qué contenedor está activo.
- [ListTransition](./list-transition.md) — muchas filas con clave en lugar de unos pocos paneles persistentes.
