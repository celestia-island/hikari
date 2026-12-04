---
title: Collapse (legacy) Colapso (heredado)
icon: fold-vertical
component:
  layer: layer2
  group: trees
  order: 40
  rust: Collapse
---

# Collapse (legacy) Colapso (heredado)

`Collapse` es una superficie de migración heredada: un disclosure exclusivo de Rust que pliega un bloque de contenido del host detrás de una cabecera clicable. Una llamada renderiza `div.hk-collapse` → un `div.hk-collapse-header` (un cheurón de texto y un slot de cabecera) → un `div.hk-collapse-content` cuyo `max-height` y `opacity` se animan entre `0` y `1000px` / `0` y `1`. `packages/vue/src` no incluye nada con ese nombre.

- **El contenido aparece dos veces.** El elemento `children` se renderiza en *la cabecera y* en el cuerpo: eso es lo que hace el código fuente, y es la razón principal para no construir una superficie nueva sobre este componente. Lea «Los mismos hijos, dos veces» abajo antes de usarlo.
- Las superficies nuevas se pliegan con los colapsos propios de [JsonTree](./json-tree.md) (cargas JSON), con las filas abiertas de [TreeNode](./tree-node.md), o con un simple `v-if` / `if` en el host; la biblioteca de Vue se pliega con un `<Transition>` que escribe el host.
- Una serie de grupos colapsables en un panel es aquí un patrón de host, no un componente: esto es un grupo, sin coordinación de acordeón, sin icono y sin `aria-expanded`.

## Importación

```rust
use hikari_components::*;          // Collapse, CollapseComponent
use hikari_components::prelude::*; // CollapseProps, rsx!, VNode
```

`Collapse` es una función simple, `Collapse(CollapseProps { … })`. Toda prop tiene un valor predeterminado salvo `children`, así que dentro de `rsx!` los hijos son lo único que debe pasarse: `expanded` vale `false` por defecto, `duration` `200` (milisegundos), `animated` `true`, `class` `""` y `on_expand` `None`. `CollapseProps` está en el prelude; `CollapseComponent` (el handle de la hoja de estilos) no, y una página casi nunca lo necesita.

## La cabecera, el cheurón y la marca de abierto

La cabecera es un `div` con un estilo en línea codificado que la hace parecer clicable (`cursor: pointer`, una fila flex, un hueco de 8px) y un `onclick` que alterna la señal interna de abierto y luego informa del **nuevo** valor mediante `on_expand: Option<EventHandler<bool>>`. El cheurón es el texto literal `"›"` en `span.hk-collapse-arrow`, girado `0deg` cuando está cerrado y `90deg` cuando está abierto mediante un `transform` en línea, con la duración de la rotación tomada de `duration`.

La marca de abierto es privada: `expanded` siembra una señal (`use_signal(() => props.expanded)`) y nada la vuelve a leer. Un host puede por lo tanto fijar el estado **inicial** pero no puede cerrar un grupo desde fuera, no puede saber qué hizo el usuario salvo por `on_expand`, y no puede mantener varios grupos sincronizados.

`animated: false` elimina la cadena de transición pero **no** la diferencia abierto/cerrado: la altura y la opacidad siguen cambiando, solo que cambian al instante.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        Collapse { expanded: true, "Deployment settings" }
        Collapse { "Worker pool" }
    }
}
```

La instantánea es una foto fija: `expanded: true` dibuja el estado abierto y el manejador de pulsación nunca se ejecuta.

## Los mismos hijos, dos veces

`props.children` se clona en el slot de cabecera (`span.hk-collapse-header-content`) **y** en el cuerpo (`div.hk-collapse-inner`). Con un único hijo de texto eso se lee aceptablemente por accidente —las mismas palabras aparecen como título de cabecera y otra vez como cuerpo—, pero con cualquier contenido estructurado el bloque se duplica: dos copias de cada control, dos de cada título, dos conjuntos de ids. El componente no ofrece una prop de cabecera separada, así que un host no puede pasar «un título aquí, un cuerpo allá».

Leído junto con el plegado, esto también significa que la cabecera crece y se encoge con el cuerpo: un grupo cerrado muestra su contenido como título. Si hereda una página que usa `Collapse`, cuente con reemplazarlo por una cabecera a nivel de host más un cuerpo condicional corriente, en lugar de parchearlo.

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

## Dimensionado, temporización y la hoja de estilos

`max-height` es el canal de animación y está **codificado en `1000px`** cuando está abierto: el contenido más alto que eso se recorta, y el contenido mucho más bajo pasa la mayor parte de la transición invisible porque la altura se anima a lo largo de los `1000px` completos mientras la rampa de opacidad hace el trabajo visible. `duration` mueve tanto la transición de altura y opacidad como la rotación del cheurón; no hay prop de easing (los estilos en línea usan `ease-in-out`).

Existen dos hojas de estilos y sus números difieren: la `CollapseComponent::styles()` del propio componente escribe un relleno de fila de 0.5rem y una flecha pequeña con una rotación de `0.2s`, mientras que la hoja del registro que el crate importa de verdad (`styles/components/collapse.scss`, a través de `styles/index.scss`) escribe un relleno de `8px 12px`, una flecha de 16px con un velo al pasar por encima y los mismos `0.2s`. La lista de clases dice más de lo que las hojas usan: el componente emite `hk-collapse-collapsed` para el estado cerrado y `hk-collapse-expanded` para el abierto, pero **ninguna de las dos hojas tiene regla para la clase collapsed**: el aspecto cerrado viene del todo de la regla base compartida `.hk-collapse-content { max-height: 0; opacity: 0 }`, así que las dos clases de estado no son simétricas y solo la abierta cambia algo. `class` se añade solo al `hk-collapse` externo (se renderiza como `hk-collapse <class>`, con un espacio literal incluso vacío), así que un skin de host tiene que entrar mediante un selector de descendiente.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        Collapse { expanded: true, duration: 0, "Instant fold" }
        Collapse { expanded: true, animated: false, duration: 200, "No transition" }
        Collapse { expanded: true, duration: 600, "Slow fold" }
    }
}
```

<!-- api:start -->
## API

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

## Accesibilidad

- **La cabecera es un `div`**, no un `<button>` ni un `<summary>`: no es enfocable, no tiene rol y no es operable desde el teclado en absoluto. La única forma de plegar un grupo es una pulsación de puntero.
- Nada anuncia el estado abierto. No hay `aria-expanded`, no hay `aria-controls`, y el cheurón es un `›` de texto en un span simple sin etiqueta, así que un lector de pantalla que recorre la página no puede saber qué grupos están abiertos, y el glifo girado se lee como un signo de puntuación suelto.
- El contenido **no queda oculto** al cerrarse en el árbol de accesibilidad: solo recibe `max-height: 0` y `opacity: 0` por CSS, ambos mantienen el contenido en el DOM y por lo tanto en el orden de lectura. El contenido de un grupo cerrado se sigue anunciando (dos veces, según la duplicación de arriba), y cualquier control enfocable de dentro sigue siendo alcanzable por Tab aunque sea invisible. Eso es un defecto genuino, no un compromiso.
- Como los hijos se renderizan también en la cabecera, un grupo cerrado anuncia el texto de su cuerpo como etiqueta de la cabecera.
- Un grupo con `duration: 0` o `animated: false` sigue siendo un control solo de puntero: la falta de ruta de teclado no es un problema de temporización.

## Componentes relacionados

- [TreeNode](./tree-node.md) — el nodo heredado con su propia flecha; la misma idea de disclosure, aplicada a filas.
- [JsonTree](./json-tree.md) — el visor plegable soportado, con una raíz real `role="tree"`.
- [Tree](./tree.md) — el árbol soportado, que posee la apertura y el cierre sin un componente de disclosure separado.
- [DragDropTree](./drag-drop-tree.md) — la otra superficie de árbol heredada de este grupo.
