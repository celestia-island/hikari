---
title: InputWrapper Contenedor de campo
icon: text-wrap
component:
  layer: layer1
  group: text-inputs
  order: 150
  rust: InputWrapper
---

# InputWrapper Contenedor de campo

`InputWrapper` es una superficie de migración heredada: una cáscara de campo con borde que dispone el elemento de input propio de quien llama entre un grupo izquierdo y otro derecho de recursos de icono. No posee un valor, una etiqueta ni un estado de validación: solo dibuja la caja, los dos grupos laterales y el resalte que sigue al estado del bus. Son superficies de migración heredadas que se mantienen para las páginas existentes; el código nuevo debería preferir [Input](./input.md), cuya caja, leyenda, pista, línea de error y slots de afijo cubren el mismo terreno con la hoja actual.

- Recurra a él mientras migra una página que ya compone su campo de esta forma: el contenedor toma un elemento `input` arbitrario y cualquier mezcla de botones de icono y glifos simples a cada lado.
- Para un campo que construiría hoy, use [Input](./input.md); para un campo numérico, use [NumberInput](./number-input.md), que lleva la misma columna de pasos al final.
- El resalte es un paquete preestablecido, no una máquina de estados: `glow`, `glow_blur`, `glow_intensity` y `glow_color` se fijan en el renderizado.

## Importación

```rust
use hikari_components::*;          // InputWrapper, InputWrapperItem, InputWrapperSize, GlowBlur, GlowColor, GlowIntensity
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, Icon, MdiIcon
```

La forma en Rust es una función simple, `InputWrapper(InputWrapperProps { … })`. Dentro de `rsx!` toda prop puede omitirse: una prop omitida toma su valor predeterminado. Los ejemplos de abajo omiten las importaciones que la página acaba de mostrar.

## Tamaños y estado

`size` fija el escalón de la caja (`InputWrapperSize::Small`, `Medium` —el predeterminado— y `Large`) y, con él, la caja de los botones de glifo: 24, 32 y 40 píxeles. `disabled` añade el marcador de deshabilitado del contenedor, lo atenúa y deshabilita todos los botones de glifo de dentro.

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:12px;max-width:28rem",
        InputWrapper {
            left: vec![InputWrapperItem::icon(MdiIcon::Account)],
            input: Some(rsx! { input { placeholder: "Small", style: "border:none;background:transparent;outline:none;width:100%" } }),
            size: InputWrapperSize::Small,
        }
        InputWrapper {
            left: vec![InputWrapperItem::icon(MdiIcon::Account)],
            input: Some(rsx! { input { placeholder: "Medium", style: "border:none;background:transparent;outline:none;width:100%" } }),
        }
        InputWrapper {
            left: vec![InputWrapperItem::icon(MdiIcon::Account)],
            input: Some(rsx! { input { placeholder: "Large", style: "border:none;background:transparent;outline:none;width:100%" } }),
            size: InputWrapperSize::Large,
        }
        InputWrapper {
            left: vec![InputWrapperItem::icon(MdiIcon::Account)],
            input: Some(rsx! { input { placeholder: "Disabled", disabled: true, style: "border:none;background:transparent;outline:none;width:100%" } }),
            disabled: true,
        }
    }
}
```

## Grupos laterales

`left` y `right` son listas de `InputWrapperItem`. Cada entrada es una de:

- `InputWrapperItem::icon(icon)`: una visualización de glifo simple, siempre renderizada como un botón de icono deshabilitado con el resalte predeterminado.
- `InputWrapperItem::button(icon, on_click)`: un botón de icono vivo; `button_with_color` añade una tinta, `button_disabled` lo renderiza muerto.
- `InputWrapperItem::custom(element)`: cualquier nodo propio, como un prefijo de texto o una insignia.

Las entradas conservan su orden, y un grupo solo se renderiza cuando tiene algo dentro.

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:12px;max-width:28rem",
        InputWrapper {
            left: vec![InputWrapperItem::icon(MdiIcon::Magnify)],
            right: vec![
                InputWrapperItem::button(MdiIcon::Close, EventHandler::new(|_event: MouseEvent| {})),
                InputWrapperItem::custom(rsx! { span { class: "host-badge", "3" } }),
            ],
            input: Some(rsx! { input { placeholder: "With affordances", style: "border:none;background:transparent;outline:none;width:100%" } }),
        }
        InputWrapper {
            left: vec![InputWrapperItem::custom(rsx! { span { class: "host-prefix", "$" } })],
            right: vec![
                InputWrapperItem::button_with_color(MdiIcon::Check, EventHandler::new(|_event: MouseEvent| {}), "var(--hi-color-success-fg)".to_string()),
                InputWrapperItem::button_disabled(MdiIcon::ArrowRight),
            ],
            input: Some(rsx! { input { placeholder: "Amount", style: "border:none;background:transparent;outline:none;width:100%" } }),
        }
    }
}
```

## Resalte

Por defecto la caja lleva el resalte predeterminado del host (`glow: true`). Poner `glow: false` lo quita y deja la caja simple con borde; en caso contrario `glow_blur`, `glow_intensity` y `glow_color` eligen el preestablecido. `class` y `style` recaen en la caja misma, después de la familia de clases fija.

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:12px;max-width:28rem",
        InputWrapper {
            input: Some(rsx! { input { placeholder: "No highlight", style: "border:none;background:transparent;outline:none;width:100%" } }),
            glow: false,
        }
        InputWrapper {
            input: Some(rsx! { input { placeholder: "Primary, heavy", style: "border:none;background:transparent;outline:none;width:100%" } }),
            glow_blur: GlowBlur::Heavy,
            glow_color: GlowColor::Primary,
            glow_intensity: GlowIntensity::Bright,
        }
        InputWrapper {
            input: Some(rsx! { input { placeholder: "Ghost, light", style: "border:none;background:transparent;outline:none;width:100%" } }),
            glow_blur: GlowBlur::Light,
            glow_color: GlowColor::Ghost,
            glow_intensity: GlowIntensity::Soft,
            style: "max-width:24rem".to_string(),
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**Propiedades** — `InputWrapper`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `left` | `Vec<InputWrapperItem>` | `[]` | — |
| `right` | `Vec<InputWrapperItem>` | `[]` | — |
| `input` | `Option<Element>` | `None` | — |
| `size` | `InputWrapperSize` | `InputWrapperSize::Medium` | — |
| `disabled` | `bool` | `false` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `glow` | `bool` | `true` | — |
| `glow_blur` | `GlowBlur` | `GlowBlur::Medium` | — |
| `glow_intensity` | `GlowIntensity` | `GlowIntensity::Soft` | — |
| `glow_color` | `GlowColor` | `GlowColor::Ghost` | — |

<!-- api:end -->

## Notas

- El contenedor es una cáscara, no un campo: no guarda un valor, no emite cambios y no valida nada. El estado que muestre su campo tiene que vivir en el elemento que pase como `input`.
- Toda entrada se renderiza como botón de icono, incluidas las entradas `icon`, que siempre van deshabilitadas para que se lean como glifos de solo visualización.
- `disabled` se propaga: el contenedor se marca a sí mismo y deshabilita cada botón de glifo que renderiza; el elemento `input` que pase es cosa suya deshabilitarlo.
- Las entradas `custom` se insertan tal cual y no participan en la semántica de botón ni en el dimensionado del contenedor.
- Los ejemplos pasan su propio `<input>` sin estilos: el contenedor no estiliza el elemento que le entrega.

## Accesibilidad

- El contenedor no añade semántica propia; el nombre accesible del campo tiene que venir del elemento que pase o de una leyenda fuera del contenedor.
- Los botones de icono necesitan un nombre: esta superficie renderiza sus botones de glifo sin `aria-label`, así que un host que dependa de lectores de pantalla debería envolver sus acciones en entradas `custom` con etiquetas explícitas, o pasarse a los slots de afijo de [Input](./input.md).
- Las entradas `icon` son botones deshabilitados: son decoración con rol de botón, así que manténgalas fuera del significado: prefiera un elemento `custom` para un glifo verdaderamente no interactivo.
- `disabled` en el contenedor atenúa la caja pero solo alcanza a los botones de glifo; un `input` pasado conserva su propio estado habilitado salvo que lo deshabilite usted.

## Componentes relacionados

- [Input](./input.md) — el campo de texto actual: caja, leyenda, pista, línea de error y slots de afijo.
- [NumberInput](./number-input.md) — el campo numérico con la columna de pasos al final.
- [SearchInput](./search-input.md) — el campo de búsqueda desnudo.
