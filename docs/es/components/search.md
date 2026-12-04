---
title: Search Búsqueda
icon: text-search
component:
  layer: layer1
  group: text-inputs
  order: 180
  rust: Search
---

# Search Búsqueda

`Search` es una superficie de migración heredada: un campo de búsqueda con borde, una lupa inicial, una acción final y un desplegable de sugerencias para las consultas que le dé. Es dueño de su texto, filtra las sugerencias por subcadena y abre el desplegable desde un portal para que el panel no se recorte por el contenedor del campo. Son superficies de migración heredadas que se mantienen para las páginas existentes; el código nuevo debería preferir [SearchInput](./search-input.md), el campo de búsqueda desnudo que deja el panel de sugerencias al host.

- Recurra a él mientras migra una página que ya usa esta forma: una caja de búsqueda que filtra su propia lista de sugerencias y abre un panel de portal al enfocar.
- El campo no es controlado: guarda lo que se escribe, y cada pulsación de tecla se informa a `on_search`, así que un host también puede filtrar por fuera.
- Para una caja de búsqueda simple, [SearchInput](./search-input.md) incluye el mismo glifo inicial y el mismo recurso de limpiar sin desplegable.

## Importación

```rust
use hikari_components::*;          // Search
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

La forma en Rust es una función simple, `Search(SearchProps { … })`. Dentro de `rsx!` toda prop puede omitirse salvo las tres obligatorias: `value`, `placeholder` y `suggestions`. Los ejemplos de abajo omiten las importaciones que la página acaba de mostrar.

## Valor, marcador de posición y sugerencias

`value` siembra el campo, `placeholder` lo etiqueta mientras está vacío, y `suggestions` es la reserva de consultas. Las sugerencias se filtran por subcadena, sin distinguir mayúsculas, contra lo que el campo contiene en ese momento; mientras el campo está vacío el desplegable permanece cerrado (y la reserva no se muestra en absoluto). Una instantánea no puede abrir el desplegable: se abre al enfocar, así que los ejemplos muestran el campo en reposo.

```hikari rust
let entries = use_signal(Vec::new);
provide_context(crate::portal::PortalContext {
    entries: entries.inner().clone(),
    add_entry: Callback::new(|_entry: crate::portal::PortalEntry| {}),
    remove_entry: Callback::new(|_id: String| {}),
    clear_all: Callback::new(|_unit: ()| {}),
});
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px;max-width:28rem",
        Search {
            value: "".to_string(),
            placeholder: "Search documents".to_string(),
            suggestions: vec!["Rust".to_string(), "Ruby".to_string(), "Python".to_string()],
        }
        Search {
            value: "ru".to_string(),
            placeholder: "Search documents".to_string(),
            suggestions: vec!["Rust".to_string(), "Ruby".to_string(), "Python".to_string()],
        }
        Search {
            value: "".to_string(),
            placeholder: "Disabled".to_string(),
            suggestions: vec!["Rust".to_string(), "Ruby".to_string()],
            disabled: true,
        }
    }
}
```

## Acción final: limpiar, enviar, cargando

El slot final contiene siempre exactamente un control. Mientras el campo tiene texto y está habilitado es el botón de limpiar (`allow_clear`, activo por defecto); cuando el campo está vacío es la flecha de envío, que informa del valor a `on_search`; mientras `loading` está definido es un glifo de indicador y ambas acciones se apartan; y con `allow_clear` desactivado un campo no vacío conserva también la flecha de envío.

```hikari rust
let entries = use_signal(Vec::new);
provide_context(crate::portal::PortalContext {
    entries: entries.inner().clone(),
    add_entry: Callback::new(|_entry: crate::portal::PortalEntry| {}),
    remove_entry: Callback::new(|_id: String| {}),
    clear_all: Callback::new(|_unit: ()| {}),
});
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px;max-width:28rem",
        Search {
            value: "rust".to_string(),
            placeholder: "Search documents".to_string(),
            suggestions: vec!["Rust".to_string()],
        }
        Search {
            value: "python".to_string(),
            placeholder: "Tap the arrow to submit".to_string(),
            suggestions: vec!["Rust".to_string()],
            allow_clear: false,
        }
        Search {
            value: "rust".to_string(),
            placeholder: "Loading".to_string(),
            suggestions: vec!["Rust".to_string()],
            loading: true,
        }
    }
}
```

## Informar consultas y elecciones

`on_search` se dispara con el valor completo del campo en cada pulsación de tecla, con la flecha de envío, y con la sugerencia elegida cuando se hace clic en una sugerencia del desplegable; `on_suggestion_click` se dispara con esa misma sugerencia justo antes, y `on_clear` se dispara cuando el botón de limpiar vacía el campo. `glow` alterna el resalte del campo (activo por defecto), y `class` / `style` recaen en el envoltorio externo.

Los ejemplos de esta página construyen la superficie de portal que necesita el desplegable antes del árbol: `Search` lee un contexto de portal de sus ancestros, así que un `Search` pelado sin uno entra en pánico. Un host real pone un proveedor de portal alrededor de toda la página; el fragmento de abajo es el sustituto mínimo para una instantánea.

```hikari rust
let entries = use_signal(Vec::new);
provide_context(crate::portal::PortalContext {
    entries: entries.inner().clone(),
    add_entry: Callback::new(|_entry: crate::portal::PortalEntry| {}),
    remove_entry: Callback::new(|_id: String| {}),
    clear_all: Callback::new(|_unit: ()| {}),
});
rsx! {
    div { style: "max-width:28rem",
        Search {
            value: "ru".to_string(),
            placeholder: "Search documents".to_string(),
            suggestions: vec!["Rust".to_string(), "Ruby".to_string(), "Python".to_string()],
            on_search: EventHandler::new(|_query: String| {}),
            on_clear: Some(EventHandler::new(|_unit: ()| {})),
            on_suggestion_click: Some(EventHandler::new(|_suggestion: String| {})),
            allow_clear: true,
            glow: false,
            class: "host-search".to_string(),
            style: "max-width:20rem".to_string(),
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**Propiedades** — `Search`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `value` | `String` | `""` | — |
| `placeholder` | `String` | `""` | — |
| `disabled` | `bool` | `false` | — |
| `loading` | `bool` | `false` | — |
| `allow_clear` | `bool` | `true` | — |
| `suggestions` | `Vec<String>` | `[]` | — |
| `on_search` | `EventHandler<String>` | <code>EventHandler::new(&#124;_&#124; {})</code> | — |
| `on_clear` | `Option<EventHandler<()>>` | `None` | — |
| `on_suggestion_click` | `Option<EventHandler<String>>` | `None` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `glow` | `bool` | `true` | — |

<!-- api:end -->

## Notas

- El campo no es controlado: se siembra desde `value` y conserva su propio texto después. Cambiar `value` desde el host no devuelve el caret atrás: lea el campo mediante `on_search` y trate `value` como valor inicial.
- El desplegable es una entrada de portal posicionada bajo el campo, así que escapa al recorte propio del campo; `Search` requiere un contexto de portal por encima en el árbol y entra en pánico sin él. El desplegable se cierra con Escape (mientras el campo tiene el foco), al elegir una sugerencia y con el botón de limpiar.
- Elegir una sugerencia fija el campo en esa sugerencia y después la informa a `on_suggestion_click` (si se da) y a `on_search`.
- Las sugerencias solo se ofrecen mientras el campo tiene texto, así que un campo vacío no abre nada: la flecha de envío es la acción del estado vacío.
- `glow` alterna el preestablecido de resalte que lleva el envoltorio del campo; el desenfoque, la intensidad y el color de ese preestablecido los fija este componente, no las props.

## Accesibilidad

- El campo es un `<input type="search">`: lleva las semánticas de búsqueda propias de la plataforma, y `placeholder` es su única etiqueta, así que dé a la página una etiqueta visible o un `aria-label` propio.
- Los controles finales de limpiar y enviar son botones de icono sin `aria-label`; un usuario de lector de pantalla no puede distinguirlos por sus glifos. Cuando la acción importe, refléjela en el cromo visible.
- Teclado: Escape cierra el desplegable de sugerencias mientras el campo tiene el foco; Enter es cosa del navegador: el componente no lo intercepta.
- El desplegable no tiene roles de listbox, así que sus sugerencias son solo de puntero en la práctica; dé una vía visible equivalente para todo lo importante.

## Componentes relacionados

- [SearchInput](./search-input.md) — el campo de búsqueda desnudo: glifo inicial, recurso de limpiar, sin desplegable.
- [AutoComplete](./auto-complete.md) — un campo de sugerencias cuyo desplegable es en línea en lugar de estar en un portal.
- [Input](./input.md) — el campo de texto general, con leyenda, pista y línea de error.
