---
title: Controles de zoom (heredados)
icon: maximize-2
component:
  layer: layer3
  group: media-viewer
  order: 190
  rust: ZoomControls
---

# ZoomControls (legacy) Controles de zoom (heredados)

`ZoomControls` es el antiguo grupo de zoom del crate de Rust: un botón de alejar, una lectura de porcentaje opcional, un botón de acercar y un botón de restablecer, dispuestos en una sola fila en línea. A diferencia del actual [ZoomToolbar](./zoom-toolbar.md), mantiene el nivel de zoom **en sí mismo**, en una señal sembrada desde la prop `zoom`.

Esta página documenta una **superficie de migración heredada**. `ZoomControls` se asentó en el crate de Rust antes de que existieran las páginas de componentes y **no tiene réplica en Vue**: `packages/vue/src` no incluye ningún `HkZoomControls`, así que nada en el barrel de Vue exporta uno. El componente está documentado para que un host de Rust pueda seguir usándolo y para que un reemplazo parezca deliberado; las superficies nuevas deberían recurrir al [ZoomToolbar](./zoom-toolbar.md), que es un espejo uno a uno del componente canónico de Vue y usa la familia de tokens y los nombres de clase actuales.

- Los dos **no** son el mismo componente con otra piel. `ZoomToolbar` no tiene estado: cada intención es un evento y el host posee la cámara. `ZoomControls` tiene estado: muta su propio `use_signal`, fija el resultado por sí mismo e informa del nuevo nivel mediante `on_zoom_change`. Montar `ZoomControls` y un visor que también posee una cámara le da dos fuentes de verdad en competencia.
- Las familias de tokens también difieren. La hoja de este componente está escrita en `--hi-*` (`--hi-color-bg-elevated`, `--hi-text-secondary`, `--hi-surface`), mientras que la barra de herramientas refleja la familia `--color-*` / `--space-*` de la hoja de Vue. Un host que tematice solo una familia deja una de las dos sin estilos.
- Una superficie de desplazamiento y zoom que trae su propia cámara es [ImagePreview](./image-preview.md) o [NodeCanvas](./node-canvas.md).

## Importación

```rust
use hikari_components::*;          // ZoomControls
use hikari_components::prelude::*; // ZoomControlsProps, rsx!, VNode
```

`ZoomControls` es una función simple, `ZoomControls(ZoomControlsProps { … })`; dentro de `rsx!` la forma de elemento es `ZoomControls { … }` y toda prop puede omitirse.

## El nivel, el paso y los topes

`zoom` es un **porcentaje entero** (`100` es el nivel de reposo, y el valor predeterminado). `step` (`25`) se suma al acercar y se resta al alejar, y el resultado se fija: acercar toma `min(max_zoom)` y alejar toma `saturating_sub(step)` seguido de `max(min_zoom)`, así que ambas direcciones están a salvo de desbordamiento por defecto. `min_zoom` es `25` y `max_zoom` es `400` por defecto.

El estado deshabilitado de los botones se deriva del **valor actual de la señal**, no de la prop: `can_zoom_in` es `zoom.get() < max_zoom` y `can_zoom_out` es `zoom.get() > min_zoom`. El botón de restablecer nunca se deshabilita: siempre se renderiza, y pulsarlo escribe `100` independientemente de las bandas, así que un host que fije `min_zoom` por encima de `100` obtiene un restablecer que aterriza por debajo de su propio suelo.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;justify-items:start",
        ZoomControls {}
        ZoomControls { zoom: 400, max_zoom: 400 }
        ZoomControls { zoom: 25, min_zoom: 25 }
    }
}
```

El primer grupo está al 100% con ambos botones de paso activos. El segundo está fijado en el techo de `max_zoom`, así que su botón de acercar se renderiza deshabilitado. El tercero está en el suelo y deshabilita el alejar. El estado deshabilitado es a la vez un atributo `disabled` y la clase `hk-zoom-controls-button-disabled`.

## La lectura y la marca del deslizador

`show_percentage` (`true`) renderiza `div.hk-zoom-controls-percentage` con el valor actual como entero desnudo y un `%`. Usa cifras tabulares, va centrada y tiene un ancho mínimo de 50px para que el grupo no tiemble al cambiar los dígitos.

`show_slider` está **declarado pero no renderizado**. La hoja lleva una regla `.hk-zoom-controls-slider` y `ZoomControlsProps` expone la marca, pero la función de renderizado no emite ningún elemento deslizador, así que ponerla a `true` no cambia nada en el DOM. Trátela como peso muerto: un host que quiera un deslizador dibuje uno junto al grupo.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;justify-items:start",
        ZoomControls { zoom: 150, show_percentage: false }
        ZoomControls { zoom: 150 }
        ZoomControls { zoom: 175, step: 25, min_zoom: 50, max_zoom: 200 }
    }
}
```

## Informar un cambio, y `class`

`on_zoom_change` es `Option<EventHandler<u32>>` y se dispara **después** de escribir la señal, con el nuevo valor ya fijado. Se llama desde los tres manejadores, que es lo que permite a un host reflejar el nivel en su propio modelo. El componente sigue conservando su propia copia —la prop es una semilla, no un valor controlado—, así que un host que vuelva a escribir en `zoom` debería esperar que la señal interna gane hasta que el componente se remonte.

`class` se añade a la lista de clases del contenedor después de `hk-zoom-controls`. No hay prop `style`.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;justify-items:start",
        ZoomControls {
            zoom: 100,
            class: "host-zoom-cluster".to_string(),
            step: 10,
            min_zoom: 50,
            max_zoom: 150,
        }
    }
}
```

## Notas del código fuente: lo que una migración no debe heredar

- **Una prop semilla sin vía de escritura de vuelta.** `zoom` siembra `use_signal` una vez; nada la resincroniza cuando cambia la prop. Un host que posee una cámara no puede hacer que este componente la siga: esa es la razón estructural por la que el reemplazo se escribió sin estado.
- **Restablecer ignora las bandas.** `handle_reset` escribe `100` incondicionalmente, incluso cuando `min_zoom > 100` o `max_zoom < 100`, así que restablecer puede aterrizar fuera del rango que imponen los dos botones de paso.
- **`show_slider` no hace nada**, como se describe arriba.

Ninguna de estas es un fallo con el que trabajar en código nuevo; son las razones para preferir [ZoomToolbar](./zoom-toolbar.md).

<!-- api:start -->
## API

### Rust

**Propiedades** — `ZoomControls`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `zoom` | `u32` | `100` | — |
| `min_zoom` | `u32` | `25` | — |
| `max_zoom` | `u32` | `400` | — |
| `step` | `u32` | `25` | — |
| `show_percentage` | `bool` | `true` | — |
| `show_slider` | `bool` | `false` | — |
| `class` | `String` | `""` | — |
| `on_zoom_change` | `Option<EventHandler<u32>>` | `None` | — |

<!-- api:end -->

## Accesibilidad

- Los tres botones son elementos button nativos. Los botones de alejar y acercar **no tienen nombre accesible**: solo contienen un icono, y el único texto del botón de restablecer es su `title="Reset to 100%"`, que el navegador usa como nombre de reserva. Un usuario de lector de pantalla oye «button, button, Reset to 100%», así que ponga un `aria-label` en el envoltorio del grupo, o envuelva cada botón con su propio control etiquetado.
- Los iconos son `Icon { icon: MdiIcon::Minus | MagnifyPlus | Magnify }` a 18px. No están marcados como `aria-hidden`, así que un lector de pantalla puede detenerse en el SVG en línea; el conjunto de iconos no añade texto de título propio.
- La lectura cambia en silencio. No hay `role="status"` ni región viva, así que un usuario de teclado que pulse acercar dos veces no oye nada: el nuevo nivel solo es visible.
- `disabled` es nativo, así que un límite quita el botón del orden de tabulación en lugar de atenuarlo en su sitio.

## Componentes relacionados

- [ZoomToolbar](./zoom-toolbar.md) — el espejo sin estado del grupo canónico de Vue; el reemplazo de este componente en superficies nuevas.
