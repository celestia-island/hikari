---
title: Kbd Tecla
icon: keyboard
component:
  layer: layer1
  group: typography
  order: 40
  vue: HkKbd
  rust: Kbd
---

# Kbd Tecla

`HkKbd` representa un atajo de teclado: la cadena `Ctrl+K` se convierte en un `<kbd>` que contiene un `<span>` por tecla con un separador `+` entre ellos, de modo que un host puede dar estilo a cada tecla y al separador de forma independiente. Es el único componente de la biblioteca que **no incluye hoja de estilos**: `.hk-kbd`, `.hk-kbd-{size}`, `.hk-kbd-sep` y `.hk-kbd-key` son ganchos semánticos, y el cromo (borde, radio, fondo, la sombra de la tecla) corresponde al host.

- Una pista de atajo al final de una fila de comando es este componente; la fila en sí es cromo de navegación, no un componente de tipografía.
- Un único glifo que sustituye a una tecla es [HkIcon](./icon.md) con `aria-hidden`, el mismo modelo de visibilidad que usa este componente.
- Un chip tipo etiqueta que nombra un token en lugar de una tecla es [Tag](./tag.md).

## Importación

```tsx
import { HkKbd } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Kbd, KbdSize
use hikari_components::prelude::*; // rsx!, VNode
```

La forma en Rust es una función simple, `Kbd(KbdProps { … })`, y renderiza el mismo árbol: `kbd.hk-kbd.hk-kbd-{size}` con `aria-hidden="true"`, un span por tecla, un `span.hk-kbd-sep` antes de cada tecla salvo la primera, y un `span.hk-kbd-key` por tecla. Como la forma en Vue, incluye una hoja de estilos vacía, así que ambas necesitan el CSS del host para el aspecto de la tecla.

Ambas formas están en la raíz del crate y en el prelude, así que los ejemplos compilan con las importaciones glob de la propia biblioteca y sin línea de importación adicional.

## Tamaños

Dos escalones: `sm` y `md` (el valor predeterminado). Son solo una clase y nada más: `HkKbd` no tiene hoja de estilos a la que asociar un tamaño, así que `hk-kbd-sm` y `hk-kbd-md` son los dos ganchos en los que un host basa sus propias reglas de tamaño.

```hikari tsx
import { HkKbd } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkKbd keys="Ctrl+K" size="sm" />
    <HkKbd keys="Ctrl+K" />
    <HkKbd keys="Ctrl+Shift+K" size="sm" />
    <HkKbd keys="Ctrl+Shift+K" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center;flex-wrap:wrap",
        Kbd { keys: "Ctrl+K".to_string(),
            size: KbdSize::Sm
        }
        Kbd { keys: "Ctrl+K".to_string() }
        Kbd { keys: "Ctrl+Shift+K".to_string(),
            size: KbdSize::Sm
        }
        Kbd { keys: "Ctrl+Shift+K".to_string() }
    }
}
```

## División y el separador

`keys` se divide por `+` y cada fragmento se recorta, así que `"Ctrl+K"` y `"Ctrl + K"` se renderizan de forma idéntica (dos teclas), mientras que `"Ctrl+Shift+K"` produce tres. Un fragmento vacío se conserva: `"A++B"` renderiza una tecla vacía entre `A` y `B` —un `+` doble perdido en una cadena de atajo se ve en lugar de tragarse en silencio—. El separador lo dibuja el componente (`+`, en `span.hk-kbd-sep`), nunca se escribe dentro de `keys`.

```hikari tsx
import { HkKbd } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", justifyItems: "start" };

export default () => (
  <div style={column}>
    <HkKbd keys="Ctrl+K" />
    <HkKbd keys="Ctrl + K" />
    <HkKbd keys="Ctrl+Shift+K" />
    <HkKbd keys="Esc" />
    <HkKbd keys="Cmd+Space" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;justify-items:start",
        Kbd { keys: "Ctrl+K".to_string() }
        Kbd { keys: "Ctrl + K".to_string() }
        Kbd { keys: "Ctrl+Shift+K".to_string() }
        Kbd { keys: "Esc".to_string() }
        Kbd { keys: "Cmd+Space".to_string() }
    }
}
```

Los dos primeros bloques difieren byte a byte y renderizan el mismo árbol: el recorte es lo que hace que una cadena de atajo procedente de un archivo de configuración o de un catálogo de traducciones sea segura de pasar sin cambios.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `keys` | `String` | — | ✓ |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |

### Rust

**Propiedades** — `Kbd`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `keys` | `String` | `""` | The shortcut, `+`-separated (Vue: `keys`, required). |
| `size` | `KbdSize` | `KbdSize::Md` | — |

<!-- api:end -->

## Accesibilidad

- Todo el `<kbd>` lleva `aria-hidden="true"`. El atajo se trata como un recurso **visual** que repite algo que la interfaz circundante ya dice: una fila de menú cuyo nombre accesible es el comando, una información sobre herramientas cuyo texto nombra el gesto. No confíe en que un `HkKbd` anuncie nada.
- Como está oculto a la tecnología de asistencia, el componente es el lugar equivocado para la *única* copia de una pulsación requerida. Si una ruta solo de teclado es la única forma de hacer algo, dígalo en texto (o en la descripción accesible del control), no solo en teclas.
- No hay nada enfocable dentro: las teclas son spans, y el componente no acepta manejadores. Un recurso de «pulsa esta tecla» que deba ser operable es un botón, y su etiqueta puede mencionar el atajo.
- El recorte es una comodidad de renderización, no un normalizador: mantenga `keys` en un único orden canónico (`Ctrl+Shift+K`, modificadores primero) para que dos grafías del mismo gesto no se vean distintas en dos pantallas.

## Componentes relacionados

- [HkIcon](./icon.md) — un único glifo, también compatible con `aria-hidden` y también sin estilos por defecto.
- [Label](./label.md) — el envoltorio de texto compartido para la fila al final de la cual se sitúa un atajo.
- [Tag](./tag.md) — un chip para un token, un filtro o una palabra clave de tema en lugar de una pulsación.
