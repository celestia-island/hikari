---
title: Colapso
icon: fold-vertical
component:
  layer: layer2
  group: trees
  order: 40
  vue: HkCollapse
  rust: Collapse
---

# Collapse

`HkCollapse` en Vue y `Collapse` en Rust son un componente con dos mitades: un disclosure que pliega un bloque de contenido del host detrás de una cabecera clicable. Una sola llamada renderiza `div.hk-collapse` → un `div.hk-collapse-header` (un cheurón de texto más el contenido) → un `div.hk-collapse-content` cuyo `max-height` y `opacity` se animan entre `0` / `1000px` y `0` / `1`. Ambas mitades toman la misma superficie de cinco campos (`expanded`, `duration`, `animated`, `class`, `onExpand` / `on_expand`) alrededor del mismo contenido hijo, y ambas hacen las mismas dos cosas sorprendentes con él: los hijos se renderizan dos veces, y la marca de abierto es privada. Es un espejo de paridad heredada: existe para que una página de Rust y una página de Vue dibujen el mismo plegado, no para que las superficies nuevas lo elijan.

- El disclosure al que debería recurrir una superficie nueva es [HkExpansionPanel](./expansion-panel.md): una cabecera de botón real con `aria-expanded`, un estado abierto controlado o sembrado, y una animación `grid-template-rows` que nunca recorta.
- Plegar una carga JSON es cosa de [HkJsonTree](./json-tree.md), que posee su propio expandir/colapsar por fila en lugar de entregar un único bloque plegado.
- Un árbol cuyas filas se abren individualmente es [TreeNode](./tree-node.md): el disclosure a nivel de fila de la misma época, con su propia flecha.


## Importación

```tsx
import { HkCollapse } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Collapse, CollapseComponent
use hikari_components::prelude::*; // CollapseProps, rsx!, VNode, EventHandler
```

## La cabecera, el cheurón y la marca de abierto

En Vue la cabecera es un `div` cuyo estilo en línea la hace parecer clicable (`cursor: pointer`, una fila flex, un hueco de 8px) y cuya pulsación alterna la señal interna de abierto y después informa del **nuevo** valor mediante `onExpand`. En Rust el pliegue es **nativo**: el componente renderiza `<details class="hk-collapse" open?>` con la cabecera sobre un `<summary class="hk-collapse-header">` (W289, la misma decisión que el árbol JSON), así que cualquier host que incruste la salida estática de `render_to_html()` —las páginas de documentación incluidas— lo pliega sin runtime, teclado incluido. El `onclick` propio del summary convive con el alternado nativo y nunca lo detiene: un host con runtime sigue recibiendo `on_expand(!expanded)` y re-renderiza su fotograma controlado, mientras que una incrustación estática descarta el manejador y deja que el navegador pliegue. El cheurón es el texto literal `"›"` en `span.hk-collapse-arrow`, girado `0deg` cuando está cerrado y `90deg` cuando está abierto (Vue: un transform en línea según `duration`; Rust: la regla `details[open]` de la hoja).

La marca de abierto es privada en Vue (`ref(props.expanded)`, sembrada una vez, nunca releída) y nativa en Rust (`expanded` siembra el atributo `open`; la pulsación del usuario lo alterna en el navegador, y nada vuelve a leer la prop después). Un host puede por lo tanto fijar el estado inicial pero no puede cerrar un grupo desde fuera, no puede saber qué hizo el usuario salvo por la devolución de llamada, y no puede mantener varios grupos sincronizados. Un padre que quiera un acordeón posee el estado y no usa este componente.

`animated: false` elimina las cadenas de transición pero **no** la diferencia abierto/cerrado: la altura y la opacidad siguen cambiando, solo que cambian al instante.

```hikari tsx
import { HkCollapse } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkCollapse expanded>Deployment settings</HkCollapse>
    <HkCollapse>Worker pool</HkCollapse>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        Collapse { expanded: true, "Deployment settings" }
        Collapse { "Worker pool" }
    }
}
```

Ambos grupos son fotogramas fijos: `expanded: true` siembra el estado abierto, y en una instantánea no se ejecuta ninguna pulsación. La instantánea de Rust, al ser `<details>` nativo, *sí* se pliega en el navegador cuando el lector pulsa su summary, en **ambos** sentidos y desde cualquiera de los dos estados iniciales: el grupo abierto se cierra y el grupo cerrado por defecto se abre mostrando su contenido (el aspecto cerrado vive en la hoja de estilos, no en un style inline congelado, así que el toggle propio del navegador basta); el fotograma sigue siendo un fotograma hasta que el lector lo toca.

## Los hijos, dos veces

`children` —el slot predeterminado en Vue— se renderiza en el slot de cabecera (`span.hk-collapse-header-content`) **y** en el cuerpo (`div.hk-collapse-inner`). Con un único hijo de texto eso se lee aceptablemente por accidente: las mismas palabras aparecen como título de cabecera y otra vez como cuerpo. Con cualquier contenido estructurado el bloque se duplica —dos copias de cada control, dos de cada título, dos conjuntos de ids— y la cabecera crece y se encoge con el cuerpo, así que un grupo cerrado anuncia el texto de su propio cuerpo como título.

Ninguna de las dos mitades tiene una prop de cabecera separada, así que un host no puede pasar «un título aquí, un cuerpo allá». El espejo mantiene la forma deliberadamente: cambiarla haría de `HkCollapse` un componente distinto de `Collapse`, y la paridad es el punto de esta superficie.

```hikari tsx
import { HkCollapse } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "420px" };
const rows: CSSProperties = { display: "grid", gap: "4px" };

export default () => (
  <div style={column}>
    <HkCollapse class="host-collapse" expanded>
      <div style={rows}>
        <span>Replicas</span>
        <span>3</span>
      </div>
    </HkCollapse>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        Collapse {
            expanded: true,
            class: "host-collapse".to_string(),
            div { style: "display:grid;gap:4px",
                span { "Replicas" }
                span { "3" }
            }
        }
    }
}
```

La tarjeta muestra la duplicación con claridad: el bloque de dos filas aparece una vez como cabecera y una vez como cuerpo.

## Temporización, el recorte y las dos hojas

`max-height` es el canal de la animación y está codificado en `1000px` cuando el grupo está abierto, en ambas mitades. El contenido más alto que eso se recorta, y el contenido mucho más bajo pasa la mayor parte de la transición invisible, porque la altura se anima a lo largo de los `1000px` completos mientras la rampa de opacidad hace el trabajo visible. `duration` mueve a la vez la transición de altura, la de opacidad y la rotación del cheurón; no hay prop de easing, ambas mitades codifican `ease-in-out`.

Las dos mitades compilan la misma hoja: el `styles()` de Rust consume la copia vendida de `HkCollapse.scss` — exactamente la hoja que importa la mitad de Vue — así que el relleno de la cabecera, el tamaño del cheurón y todos los demás números son idénticos por construcción. Una hoja estática legada, `styles/components/collapse.scss`, pintaba antes una tercera copia con otros números (relleno de `8px 12px`, velo al pasar y al estar activo, cheurón de 16px); queda retirada con este cableado. Ninguna de las dos hojas tiene regla para la clase collapsed: el aspecto cerrado viene del todo de la regla base compartida `.hk-collapse-content { opacity: 0 }` más el `max-height: 0` en línea, así que las dos clases de estado no son simétricas y solo la abierta cambia algo.

`class` aterriza en la raíz externa `hk-collapse`: Vue la añade cuando no está vacía, Rust la formatea dentro con un espacio literal incluso cuando está vacía, así que un skin de host sigue teniendo que entrar mediante un selector de descendiente en cualquiera de los dos lados.

```hikari tsx
import { HkCollapse } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkCollapse expanded>Default fold</HkCollapse>
    <HkCollapse expanded duration={600}>Slow fold</HkCollapse>
    <HkCollapse expanded animated={false}>No transition</HkCollapse>
    <HkCollapse expanded duration={0}>Instant fold</HkCollapse>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        Collapse { expanded: true, "Default fold" }
        Collapse { expanded: true, duration: 600, "Slow fold" }
        Collapse { expanded: true, animated: false, "No transition" }
        Collapse { expanded: true, duration: 0, "Instant fold" }
    }
}
```

`animated: false` y `duration: 0` se parecen en un fotograma fijo y se comportan de forma distinta en un navegador: el primero descarta la transición por completo, el segundo anima a través de una de longitud cero.

## Un espejo, no el disclosure nuevo

La biblioteca de Vue tuvo un `HCollapse` y lo retiró: su hoja de estilos y su animación de `max-height` nunca alcanzaron el listón, y el barrel (`packages/vue/src/index.ts`) todavía lleva el comentario lápida que lo dice, junto con la decisión de que la ortografía antigua no vuelve. `HkCollapse` no es por lo tanto un resurgir de aquel componente: es el `Collapse` de Rust espejado campo por campo, una superficie de paridad heredada **sin alias `HCollapse`**. Una página que quiera un disclosure debería abrir [HkExpansionPanel](./expansion-panel.md): una cabecera `<button>` con `aria-expanded`, un cuerpo que se anima sobre una pista de cuadrícula en lugar de un `max-height` conjeturado, un slot de acción final y una línea de subtítulo.

El ejemplo pone los dos lado a lado. Ambos son grupos plegados; solo el segundo se anuncia, es operable por teclado y es seguro con contenido alto.

```hikari tsx
import { HkCollapse, HkExpansionPanel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkCollapse expanded>Worker pool</HkCollapse>
    <HkExpansionPanel title="Worker pool" subtitle="Four workers, two spare" defaultOpen>
      <p style="margin:0">Scaling is capped at six workers per queue.</p>
    </HkExpansionPanel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        Collapse { expanded: true, "Worker pool" }
        ExpansionPanel {
            open: true,
            title: "Worker pool".to_string(),
            subtitle: Some("Four workers, two spare".to_string()),
            p { style: "margin:0", "Scaling is capped at six workers per queue." }
        }
    }
}
```

## Accesibilidad

- **En Vue la cabecera es un `div`**, no un `<button>`: no es enfocable, no tiene rol y no es operable desde el teclado en absoluto; una pulsación de puntero es la única forma de plegar un grupo. **En Rust la cabecera es un `<summary>` nativo**: enfocable, operable con Enter / Espacio, y el navegador anuncia el estado abierto desde la semántica propia del elemento `<details>` (el espejo también lleva `aria-expanded` en el summary, sembrado desde `expanded`; una incrustación estática no vuelve a sincronizar ese atributo cuando el usuario pliega —el anuncio nativo del disclosure es el autoritario—).
- En Vue nada anuncia el estado abierto: no hay `aria-expanded`, no hay `aria-controls`. El cheurón es un `›` de texto en un span simple sin etiqueta, así que un lector de pantalla no puede saber qué grupos están abiertos y lee el glifo como un signo de puntuación suelto. En Rust el `<details>` cerrado oculta el cuerpo de forma nativa, así que el defecto de abajo («grupo cerrado aún anunciado / enfocable aunque invisible») es solo de Vue.
- En Vue el cuerpo cerrado **no queda oculto** al árbol de accesibilidad —solo recibe `max-height: 0` y `opacity: 0`—, así que el contenido de un grupo cerrado se sigue anunciando (dos veces, según la duplicación de arriba), y cualquier control enfocable de dentro sigue siendo alcanzable por Tab aunque sea invisible. Eso es un defecto, no un compromiso. En Rust el elemento `<details>` cerrado oculta su contenido de forma nativa, así que este defecto no ocurre allí.
- Como los hijos se renderizan también en la cabecera, un grupo cerrado anuncia el texto de su cuerpo como etiqueta de su cabecera.
- `duration: 0` y `animated: false` no cambian nada de esto: la falta de ruta de teclado no es un problema de temporización.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `expanded` | `Boolean` | `false` | — |
| `duration` | `Number` | `200` | — |
| `animated` | `Boolean` | `true` | — |
| `class` | `String` | `""` | — |
| `onExpand` | `Function as PropType<(expanded: boolean) => void>` | `undefined` | — |

### Rust

**Propiedades** — `Collapse`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `expanded` | `bool` | `false` | — |
| `duration` | `u64` | `200` | — |
| `animated` | `bool` | `true` | — |
| `class` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |
| `on_expand` | `Option<EventHandler<bool>>` | `None` | — |

<!-- api:end -->

## Componentes relacionados

- [HkExpansionPanel](./expansion-panel.md) — el disclosure que deberían usar las superficies nuevas.
- [HkJsonTree](./json-tree.md) — el visor plegable soportado, con una raíz real `role="tree"`.
- [TreeNode](./tree-node.md) — el disclosure de fila heredado con su propia flecha.
- [HkTree](./tree.md) — el árbol soportado, que posee la apertura y el cierre sin un componente de disclosure separado.
- [HkSectionCard](./section-card.md) — una sección con título que no se pliega.
