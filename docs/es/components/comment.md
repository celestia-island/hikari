---
title: Comment Comentario
icon: message-square
component:
  layer: layer1
  group: data-display
  order: 180
  rust: Comment
---

# Comment Comentario

`Comment` es el bloque de comentario exclusivo de Rust: una cabecera que lleva un avatar opcional, un autor opcional y una marca de tiempo opcional, un cuerpo de texto, una fila de acciones opcional y un bloque anidado opcional. Es la tarjeta en la que se dibuja un único mensaje de un hilo.

Esta página documenta una **superficie de migración heredada**. `Comment` es uno de los componentes que se asentaron en el crate de Rust antes de que existieran las páginas de componentes, y el sistema de diseño no tiene una réplica en Vue para él: `packages/vue/src` no incluye ningún `HkComment`, así que nada en el barrel de Vue exporta uno y el espejo de hoja de estilos compartida que describen las demás páginas no tiene contraparte aquí. El componente está documentado para que un host de Rust pueda seguir usándolo y para que el reemplazo definitivo tenga un contrato explícito del que migrar; trate su forma como congelada, no como el patrón de la casa para nuevas interfaces de comentarios.

- El bloque es una foto fija: `content` es texto, y las partes que lo rodean (`actions`, `nested`) son elementos que construye el host, así que un control de colapso o un disparador de «cargar respuestas» es marcado del host, no del componente. Su hoja está escrita en la familia de variables `--hi-*` y nada aquí lo vincula a un proveedor de temas: en un host que solo cablea la familia `--color-*` la tarjeta conserva su diseño pero no toma tinta del tema circundante.
- El identificador del autor de un comentario suele ser un [HkCopyBadge](./copy-badge.md) en `actions`, y una cifra citada en el cuerpo puede ser un [HkPrice](./price.md) o un [HkShareBar](./share-bar.md).
- Un recuento en vivo junto a un hilo (por ejemplo, un total de respuestas que rueda) es [HkRollingNumber](./rolling-number.md); este bloque no lleva cifras propias.

## Importación

```rust
use hikari_components::*;          // Comment, CommentProps
use hikari_components::prelude::*; // rsx!, VNode
```

`Comment` es una función simple, `Comment(CommentProps { … })`; dentro de `rsx!` la forma de elemento es `Comment { … }` y toda prop puede omitirse. `content` es el único campo sin valor predeterminado, y su propio `Default` es la cadena vacía, así que un cuerpo omitido renderiza una fila de contenido vacía en lugar de nada.

## Autor, avatar y marca de tiempo

`avatar` es una URL de imagen y se convierte en un `<img>` con el texto alternativo fijo «Avatar»; solo se renderiza cuando está presente. `author` y `datetime` son dos spans de texto apilados en la columna meta: el componente no analiza la marca de tiempo, así que pásela ya formateada y ya localizada. Sin avatar la cabecera muestra solo la columna meta; sin autor ni marca de tiempo la cabecera es una fila vacía, así que pase al menos uno de los dos.

```hikari rust
rsx! {
    Comment {
        avatar: Some("https://example.com/avatars/ada.png".to_string()),
        author: Some("Ada".to_string()),
        datetime: Some("2 hours ago".to_string()),
        content: "The export finished — the totals match the ledger.".to_string(),
    }
}
```

## Contenido, acciones y anidamiento

`content` se renderiza como texto en su propia fila, ajusta en los límites de palabra y mantiene los saltos de línea a `1.6`. `actions` es un slot de elemento renderizado bajo el cuerpo —una fila de botones, una insignia de copia, un enlace— y `nested` es un slot de elemento renderizado bajo ese dentro del bloque, sangrado y con línea en el borde de inicio en línea: monte ahí un `Comment` hijo para una respuesta de un nivel. Profundizar más allá es marcado del host, no del componente.

`class` se añade a la lista de clases del contenedor y `style` se escribe en el contenedor, así que un host puede tematizar una sola instancia sin bifurcar la hoja.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        Comment {
            avatar: Some("https://example.com/avatars/ada.png".to_string()),
            author: Some("Ada".to_string()),
            datetime: Some("2 hours ago".to_string()),
            content: "The export finished — the totals match the ledger.".to_string(),
            actions: Some(rsx! {
                button { "Reply" }
            }),
            nested: Some(rsx! {
                Comment {
                    author: Some("Grace".to_string()),
                    datetime: Some("1 hour ago".to_string()),
                    content: "Re-checked the third page, it agrees.".to_string(),
                }
            }),
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**Propiedades** — `Comment`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `author` | `Option<String>` | `None` | — |
| `avatar` | `Option<String>` | `None` | — |
| `content` | `String` | `""` | — |
| `datetime` | `Option<String>` | `None` | — |
| `actions` | `Option<Element>` | `None` | — |
| `nested` | `Option<Element>` | `None` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

<!-- api:end -->

## Accesibilidad

- La estructura no tiene títulos: el autor es un `<span>`, no un título, así que un hilo de comentarios no añade entradas de esquema a la página. Si un mensaje debe ser un referente, el host lo envuelve.
- El avatar es un `<img>` con el texto alternativo constante «Avatar»: no nombra nada. Cuando el avatar es lo único que identifica al autor, ponga el nombre también en `author`.
- `actions` y `nested` son contenedores simples: el orden de foco, los nombres y los roles vienen todos de los elementos que el host ponga dentro.
- La marca de tiempo es texto estático; el componente nunca anuncia actualizaciones. Para un aviso de «nueva respuesta», ponga una región viva en el host, no aquí.
- Nada del bloque es interactivo por sí mismo, así que no añade ninguna parada al orden de tabulación.

## Componentes relacionados

- [HkCopyBadge](./copy-badge.md) — la etiqueta interactiva, típicamente el identificador del autor en `actions`.
- [HkShareBar](./share-bar.md) — la fila de proporción, cuando un mensaje cita un desglose.
- [HkPrice](./price.md) — una cifra monetaria citada en el cuerpo.
- [HkRollingNumber](./rolling-number.md) — una cifra en vivo junto a un hilo.
- [HkQrCode](./qr-code.md) — un objetivo de escaneo compartido en un mensaje.
