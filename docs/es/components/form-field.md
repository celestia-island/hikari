---
title: FormField Campo de formulario
icon: form
component:
  layer: layer1
  group: text-inputs
  order: 160
  rust: FormField
---

# FormField Campo de formulario

`FormField` es una superficie de migración heredada: una columna que apila una leyenda, cualquier control que se pase como hijos y una línea de texto de cierre —texto de ayuda o un mensaje de error—. También pinta la leyenda con una tinta de estado. Son superficies de migración heredadas que se mantienen para las páginas existentes; el código nuevo debería preferir [Input](./input.md), cuyas props `label`, `hint`, `error` y `required` llevan el mismo trío de leyenda, mensaje y marcador de obligatorio dentro del propio campo.

- Recurra a él mientras migra una página que envuelve varios controles distintos en una sola cáscara de leyenda y mensaje: los hijos pueden ser cualquier nodo, no solo un campo de texto.
- Para un campo de texto o numérico simple, [Input](./input.md) y [NumberInput](./number-input.md) ya renderizan su propia leyenda y su propia línea de mensaje.
- El estado no valida nada: `status` solo elige la tinta de la leyenda y de la caja; lo fija usted a partir de su propia validación.

## Importación

```rust
use hikari_components::*;          // FormField, FormFieldStatus
use hikari_components::prelude::*; // rsx!, VNode
```

La forma en Rust es una función simple, `FormField(FormFieldProps { … })`. Dentro de `rsx!` toda prop puede omitirse: una prop omitida toma su valor predeterminado. Los hijos son el slot predeterminado del campo. Los ejemplos de abajo omiten las importaciones que la página acaba de mostrar.

## Leyenda, marcador de obligatorio y texto de ayuda

`label` renderiza la leyenda; una cadena vacía significa «ninguna leyenda». `required` añade a ella un asterisco rojo. `help_text` renderiza una línea bajo el control. Los hijos son lo que se ponga entre medias.

```hikari rust
rsx! {
    div { style: "max-width:28rem",
        FormField {
            label: "Email".to_string(),
            required: true,
            help_text: Some("We only use it for sign-in.".to_string()),
            children: rsx! {
                input { placeholder: "name@example.com", style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:8px;font-size:14px" }
            },
        }
        FormField {
            label: "Nickname".to_string(),
            children: rsx! {
                input { placeholder: "Optional", style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:8px;font-size:14px" }
            },
        }
    }
}
```

## Estado y la línea de error

`status` pinta la leyenda y el envoltorio con una de cuatro tintas: `FormFieldStatus::Default` (el predeterminado), `Error`, `Warning` y `Success`. La línea de mensaje muestra `help_text` siempre que está definido; solo cuando `help_text` no está definido muestra `error_message` (una tinta de error por sí sola nunca suprime el texto de ayuda). Con `show_status` en su valor predeterminado (`true`), esa línea aparece siempre que `error_message` está definido; desactivarlo oculta la línea conservando la tinta. El ejemplo pasa `help_text: None` para que cada veredicto sea el que habla.

```hikari rust
rsx! {
    div { style: "max-width:28rem",
        FormField {
            label: "Password".to_string(),
            status: FormFieldStatus::Error,
            help_text: None,
            error_message: Some("Must be at least 8 characters.".to_string()),
            children: rsx! {
                input { style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:8px;font-size:14px" }
            },
        }
        FormField {
            label: "Storage path".to_string(),
            status: FormFieldStatus::Warning,
            help_text: None,
            error_message: Some("This path is on a slow volume.".to_string()),
            children: rsx! {
                input { style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:8px;font-size:14px" }
            },
        }
        FormField {
            label: "API key".to_string(),
            status: FormFieldStatus::Success,
            help_text: None,
            error_message: Some("Key verified.".to_string()),
            children: rsx! {
                input { style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:8px;font-size:14px" }
            },
        }
    }
}
```

## Texto de ayuda frente a mensaje, y cualquier control como hijo

`help_text` gana sobre `error_message`: cuando ambos están definidos, solo se renderiza la línea de ayuda. Eso convierte el texto de ayuda en el sitio de las instrucciones permanentes y la línea de mensaje en el del veredicto actual, y significa que hay que vaciar el texto de ayuda cuando se quiere que el veredicto hable. Los hijos son un slot, así que un campo puede contener un conmutador, una casilla, una lista: lo que sea.

```hikari rust
rsx! {
    div { style: "max-width:28rem",
        FormField {
            label: "Display name".to_string(),
            help_text: Some("Shown to other people.".to_string()),
            error_message: Some("This line never renders while the help text is set.".to_string()),
            children: rsx! {
                input { style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:8px;font-size:14px" }
            },
        }
        FormField {
            label: "Notifications".to_string(),
            children: rsx! {
                div { style: "display:flex;gap:12px;align-items:center",
                    Checkbox { checked: true, "Email me about releases" }
                }
            },
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**Propiedades** — `FormField`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `label` | `String` | `""` | — |
| `required` | `bool` | `false` | — |
| `help_text` | `Option<String>` | `None` | — |
| `error_message` | `Option<String>` | `None` | — |
| `status` | `FormFieldStatus` | `FormFieldStatus::Default` | — |
| `show_status` | `bool` | `true` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## Notas

- La línea de cierre contiene un mensaje, no dos: el texto de ayuda y el mensaje de error comparten el slot, y el texto de ayuda siempre gana. Un campo que deba mostrar ambos a la vez necesita su propia segunda línea.
- `status` es presentacional. Nada en este componente inspecciona los hijos ni decide si el valor es válido.
- `show_status` solo condiciona la línea de mensaje; la tinta de estado se queda en la leyenda en cualquier caso, y `help_text` sigue ganando mientras esté definido.
- La línea de mensaje siempre lleva la clase `hk-form-field-error-msg`, sea cual sea el estado: la tinta de la leyenda distingue advertencia y éxito, la línea misma no.
- Los hijos se renderizan tal cual: no se asocia ninguna leyenda con ellos programáticamente, y no se genera ningún id.
- `class` y `style` recaen en el envoltorio.

## Accesibilidad

- La leyenda es un elemento `<label>` sin `for`, así que no está vinculada al control hijo. Dé al hijo su propio `id` y una asociación explícita, o use `aria-labelledby`, o un control que se nombre a sí mismo.
- El marcador de obligatorio es un glifo `*`: es solo visual. Fije `required` en el control mismo para que la tecnología de asistencia lo sepa.
- La línea de mensaje no está cableada al control como descripción; cuando importe, conéctela con `aria-describedby` en el hijo.
- La tinta de estado es solo color: el texto del mensaje también tiene que decir qué está mal.

## Componentes relacionados

- [Input](./input.md) — el campo de texto actual con su propia leyenda, pista, línea de error y marcador de obligatorio.
- [NumberInput](./number-input.md) — el campo numérico con la columna de pasos al final.
