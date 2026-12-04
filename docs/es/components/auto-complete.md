---
title: AutoComplete Autocompletado
icon: whole-word
component:
  layer: layer1
  group: text-inputs
  order: 170
  rust: AutoComplete
---

# AutoComplete Autocompletado

`AutoComplete` es una superficie de migración heredada: un campo de texto con un desplegable de sugerencias que se abre mientras el campo tiene el foco. Filtra sus propias opciones por prefijo a medida que el host le devuelve valores, e informa de cada selección mediante una única devolución de llamada. Son superficies de migración heredadas que se mantienen para las páginas existentes; el código nuevo debería preferir [Input](./input.md) con una lista de sugerencias que el propio host renderice: el crate ahora incluye primitivas de campo cuyo popup es una decisión del host en lugar de un desplegable fijo.

- Recurra a él mientras migra una página que ya usa esta forma: un valor controlado, una lista de cadenas simples y una devolución de llamada para «el usuario eligió algo».
- Su semántica de selección es deliberadamente simple: la devolución de llamada se dispara tanto en una pulsación de tecla como en una elección, así que el host puede tratarla como «el valor ha cambiado» y filtrar por su cuenta si quiere.
- Las opciones se casan por prefijo sobre el valor completo en minúsculas, así que un campo vacío lista todas las opciones.

## Importación

```rust
use hikari_components::*;          // AutoComplete
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

La forma en Rust es una función simple, `AutoComplete(AutoCompleteProps { … })`. Dentro de `rsx!` toda prop puede omitirse: una prop omitida toma su valor predeterminado. Los ejemplos de abajo omiten las importaciones que la página acaba de mostrar.

## Valor, opciones y marcador de posición

`value` es el texto del campo y `options` la reserva de sugerencias; ambas son props obligatorias, y el campo es controlado: el host guarda lo que informe `on_select` y lo devuelve. Las sugerencias visibles son las opciones de las que el valor actual es prefijo (sin distinguir mayúsculas), y todas las opciones se listan mientras el valor está vacío. El desplegable solo existe mientras el campo está abierto y tiene sugerencias.

Una instantánea no puede abrir el desplegable: el campo empieza cerrado, y solo lo abren el foco, una pulsación de tecla o una elección. El ejemplo muestra por lo tanto el estado en reposo.

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px;max-width:28rem",
        AutoComplete {
            value: "".to_string(),
            options: vec!["Ruby".to_string(), "Rust".to_string(), "Python".to_string(), "Go".to_string()],
            placeholder: "Pick a language".to_string(),
        }
        AutoComplete {
            value: "Ru".to_string(),
            options: vec!["Ruby".to_string(), "Rust".to_string(), "Python".to_string(), "Go".to_string()],
            placeholder: "Pick a language".to_string(),
        }
        AutoComplete {
            value: "".to_string(),
            options: vec!["Ruby".to_string(), "Rust".to_string()],
            placeholder: "Disabled".to_string(),
            disabled: true,
        }
    }
}
```

## Limpiar

`allow_clear` renderiza un pequeño botón de limpiar en el borde final del campo mientras el campo contiene texto y está habilitado; pulsarlo informa de una cadena vacía mediante la misma devolución de llamada y cierra el desplegable. Está desactivado por defecto.

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px;max-width:28rem",
        AutoComplete {
            value: "Rust".to_string(),
            options: vec!["Ruby".to_string(), "Rust".to_string(), "Python".to_string()],
            placeholder: "With a clear button".to_string(),
            allow_clear: true,
        }
        AutoComplete {
            value: "".to_string(),
            options: vec!["Ruby".to_string(), "Rust".to_string(), "Python".to_string()],
            placeholder: "No clear button".to_string(),
        }
    }
}
```

## Informar del valor

`on_select` es el único canal: se dispara con el valor completo del campo en cada pulsación de tecla, y con la opción elegida al hacer clic, al pulsar Enter sobre la opción resaltada, o con el botón de limpiar (como cadena vacía). `class` se añade a las clases propias del desplegable y `style` se escribe en el envoltorio antes de su regla de posicionamiento.

```hikari rust
rsx! {
    div { style: "max-width:28rem",
        AutoComplete {
            value: "Ru".to_string(),
            options: vec!["Ruby".to_string(), "Rust".to_string(), "Ruff".to_string()],
            placeholder: "Language".to_string(),
            allow_clear: true,
            on_select: EventHandler::new(|_value: String| {}),
            class: "host-dropdown".to_string(),
            style: "max-width:20rem;".to_string(),
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**Propiedades** — `AutoComplete`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `value` | `String` | `""` | — |
| `options` | `Vec<String>` | `[]` | — |
| `on_select` | `EventHandler<String>` | <code>EventHandler::new(&#124;_: String&#124; {})</code> | — |
| `placeholder` | `String` | `""` | — |
| `disabled` | `bool` | `false` | — |
| `allow_clear` | `bool` | `false` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

<!-- api:end -->

## Notas

- El campo es controlado: nunca guarda el valor que muestra, y el host tiene que devolver cada informe a través de `value`. Hasta que lo haga, el input conserva lo que el usuario escribió: una instantánea siempre muestra el `value` sembrado.
- `on_select` significa «el valor que este campo debería tener ahora», no «el usuario terminó una selección»: una pulsación de tecla también informa. Los hosts que necesiten una señal de elección distinta comparan el valor informado con la lista de opciones, o vigilan el cierre del desplegable.
- Comportamiento de teclado: Abajo y Arriba mueven el resaltado cíclicamente por las sugerencias visibles, Enter elige la resaltada y Escape cierra el desplegable. Ninguna de ellas edita el valor excepto Enter.
- El desplegable lista las mismas opciones a las que filtra el valor actual; lo cierran el desenfoque, Escape y cualquier elección.
- Las opciones se filtran una vez, a partir del valor con el que se renderizó el componente, así que el desplegable sigue al valor que el host devuelve, no al texto en crudo que hay en el campo.
- `style` se concatena a la propia regla `position: relative` del envoltorio, así que una propiedad que también fijes allí se duplica en lugar de reemplazarse.

## Accesibilidad

- El campo es un `<input type="text">` simple solo con `placeholder`: dele una etiqueta visible o programática propia, un marcador de posición no es un nombre accesible.
- El desplegable no está cableado al campo como cuadro combinado: no hay `role="listbox"`, ni `aria-expanded`, ni `aria-activedescendant`, así que el resaltado de teclado es invisible para un lector de pantalla. Trate la elección por teclado como una comodidad para usuarios de puntero.
- El botón de limpiar no tiene nombre accesible propio; cuando es la única forma de vaciar el campo, el host debería ofrecer otra ruta.
- Las opciones son texto plano: manténgalas cortas e inequívocas, ya que nada más las describe.

## Componentes relacionados

- [Input](./input.md) — el campo de texto actual, con leyenda, pista, línea de error y slots de afijos.
- [Search](./search.md) — el campo de búsqueda con un desplegable de sugerencias y un panel posicionado en un portal.
- [SearchInput](./search-input.md) — el campo de búsqueda desnudo.
