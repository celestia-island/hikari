---
title: NumberSteppers Pasos numéricos
icon: chevrons-up-down
component:
  layer: layer1
  group: text-inputs
  order: 140
  rust: NumberSteppers
---

# NumberSteppers Pasos numéricos

`NumberSteppers` es la columna de pasos de dos botones compartida que los campos numéricos de hikari renderizan en su borde final: un cheurón hacia arriba y uno hacia abajo en una sola pila, dimensionada con el campo. No tiene estado —el host posee el valor— y su única salida es una intención de paso.

- Móntela usted mismo cuando construya un campo numérico y quiera el mismo recurso que usa el propio campo numérico del crate.
- Ambos botones quedan fuera del orden de tabulación (`tabindex="-1"`): los usuarios de teclado dan pasos con las teclas de flecha nativas del campo, la columna es el recurso de puntero.
- El código fuente en Vue de este componente se publica sin exportar del barrel del paquete, así que esta página documenta solo la forma de Rust.

## Importación

```rust
use hikari_components::*;          // NumberSteppers, NumberInputSize, NumberStepperDirection
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

La forma en Rust es una función simple, `NumberSteppers(NumberSteppersProps { … })`. Dentro de `rsx!` toda prop puede omitirse: una prop omitida toma su valor predeterminado.

## Tamaños

`size` viaja en la raíz de la pila como modificador y coincide con los escalones propios del campo numérico: `NumberInputSize::Small`, `Medium` (el valor predeterminado) y `Large`. Los cheurones siempre se pintan a 14px; las reglas por tamaño de la hoja fijan la caja de los botones.

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { size: NumberInputSize::Small }
            span { "Small" }
        }
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { size: NumberInputSize::Medium }
            span { "Medium" }
        }
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { size: NumberInputSize::Large }
            span { "Large" }
        }
    }
}
```

## Límites

`can_up` y `can_down` (ambos `true` por defecto) dicen si una dirección aún tiene margen. Una dirección cuyo límite está desactivado renderiza su botón deshabilitado, y pulsarlo no emite nada; `disabled` en la columna atenúa ambos. Cada dirección lee solo su propio límite.

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { can_up: false }
            span { "At the maximum" }
        }
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { can_down: false }
            span { "At the minimum" }
        }
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { disabled: true }
            span { "Disabled" }
        }
    }
}
```

## Pasos y cadencia de mantenimiento

`on_step` se dispara con un `NumberStepperDirection` —`Up` o `Down`— una vez por clic. Pulsar y mantener más allá de un retardo de armado de 300 ms hace que la columna repita cada 50 ms; un mantenimiento que llegó a la fase de repetición se traga su clic de liberación, así que una tirada mantenida entrega el mismo número de pasos que marcó, sin uno extra. Un mantenimiento también muere en el momento en que el límite de su dirección se agota a mitad del mantenimiento. Solo el botón primario arma un mantenimiento, y salir del botón lo cancela.

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { on_step: Some(EventHandler::new(|_direction: NumberStepperDirection| {})) }
            span { "Emits up / down" }
        }
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers {
                size: NumberInputSize::Large,
                on_step: Some(EventHandler::new(|_direction: NumberStepperDirection| {})),
            }
            span { "Large, emits up / down" }
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**Propiedades** — `NumberSteppers`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `can_up` | `bool` | `true` | Vue: `canUp`, default `true`. |
| `can_down` | `bool` | `true` | Vue: `canDown`, default `true`. |
| `disabled` | `bool` | `false` | — |
| `size` | `NumberInputSize` | `NumberInputSize::Medium` | Size step (`hk-number-input-steppers-{size}`), Vue default `md`. |
| `on_step` | `Option<EventHandler<NumberStepperDirection>>` | `None` | Vue: the `step` emit — once per click, once per repeat tick. |
| `class` | `String` | `""` | Vue attribute fallthrough, appended after the fixed class family. |

<!-- api:end -->

## Notas

- La columna es controlada: nunca guarda un valor y nunca lo fija. El host numera el valor, decide si una dirección aún tiene margen (para eso están `can_up` / `can_down`) y vuelve a renderizar.
- Los dos botones se nombran a sí mismos en el espejo de Rust (`aria-label="Increase"` / `"Decrease"`); los glifos siguen `aria-hidden`. Es una mejora documentada frente a la forma de Vue, cuyos dos botones no tienen etiqueta (el svg de lucide es `aria-hidden`), así que allí un lector de pantalla anuncia dos botones sin nombre.
- Solo hay un mantenimiento a la vez, porque un puntero mantiene un botón. La marca de paso repetido es compartida por ambas direcciones, igual que la marca por instancia de la forma de Vue.
- Un host sin operaciones de temporizador simplemente no obtiene cadencia: un clic sigue dando un paso, así que el recurso se degrada a solo clic en lugar de colgarse.
- El código fuente en Vue de este componente se publica sin exportar del barrel del paquete, así que esta página no tiene pestaña de Vue.

## Accesibilidad

- Los botones son `<button type="button">` con nombres accesibles explícitos, así que un lector de pantalla anuncia un propósito en lugar de dos botones sin nombre.
- Ambos botones llevan `tabindex="-1"`: la ruta de teclado son las flechas arriba/abajo propias del campo, que todo host mantiene como semántica numérica real.
- Una dirección en su límite renderiza el atributo nativo `disabled`, así que la tecnología de asistencia lee el tope en lugar de que la pulsación se descarte en silencio.

## Componentes relacionados

- [NumberInput](./number-input.md) — el campo numérico en caja, con la columna de pasos ya montada.
- [Input](./input.md) — el campo de texto general y el modo numérico.
- [PasswordSurface](./password-surface.md) — la otra superficie de campo con un recurso final.
