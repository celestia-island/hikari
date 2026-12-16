---
title: Decoración de tema
icon: shapes
component:
  layer: layer3
  group: window-desktop
  order: 360
  vue: HkThemeDecor
  rust: ThemeDecor
---

# ThemeDecor Decoración de tema

`HkThemeDecor` resuelve un **slot** de decoración contra el tema ambiental y renderiza lo que ese tema —o la reserva `"*"`, o el suelo incorporado de hikari— haya registrado para él, y nada más. Su contrato entero es *contenido, nunca colocación*: **no renderiza ningún elemento envoltorio** (la raíz del componente resuelto es el nodo que ve su disposición) y nunca define `position` por sí mismo.

- Recurra a él cuando una página tenga un hueco cuyo contenido sea una decisión de tema —una bandeja de estado en un pie, un marcador de sección, un fondo— para que el tema pueda llenarlo sin que el host importe los widgets de cada tema.
- `size` se reenvía **solo** a una decoración que declare una prop `size`; la escalera es la del contrato (`xs` / `sm` / `md` / `lg`), y la bandeja del tema predeterminado solo implementa `sm` / `md` / `lg`.
- Un slot no registrado no renderiza nada en absoluto: ni marcador de posición, ni lanzamiento. «Este tema no tiene bandeja» es un estado legítimo, y uno silencioso. No obstante, el piso integrado de hikari registra `placeholder.screen`, `placeholder.section`, `empty`, `divider` y `emergency.icon` (el glifo de la banda de emergencia — véase [EmergencyAlert](./emergency-alert.md)). La banda además pinta ese glifo como respaldo, así que está ahí incluso sin `initTheme()`.
- Un fondo de pantalla que cubre la página es [WallpaperBackdrop](./wallpaper-backdrop.md), que es él mismo el componente que los hosts registran en el slot `backdrop`.

## Importación

```tsx
import { HkThemeDecor, type HkThemeDecorSize } from "@celestia-island/hikari";
import { registerThemeDecor, registerStandardThemeDecor } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;
use hikari_components::prelude::*; // ThemeDecorProps, rsx!, VNode, Callback
use hikari_components::theme::{ThemeDecor, ThemeDecorRecord};
```

El `ThemeDecor` de Rust vive en **`theme::`**, no en la raíz del crate, así que el nombre desnudo no está en alcance desde el prelude: `rsx! { ThemeDecor { … } }` solo falla con ``cannot find function `ThemeDecor` in this scope`` (E0425). Se compilaron cuatro grafías contra este árbol:

| Grafía | Resultado |
| --- | --- |
| `rsx! { ThemeDecor { … } }` con solo los globs del crate/prelude | **falla**: `E0425: cannot find function, tuple struct or tuple variant \`ThemeDecor\` in this scope` |
| `rsx! { theme::ThemeDecor { … } }` | **falla**: `error: unexpected token` (una etiqueta `rsx!` es un identificador, nunca una ruta) |
| `use hikari_components::theme::ThemeDecor;` y después `rsx! { ThemeDecor { … } }` | **compila** |
| `use hikari_components::theme::theme_decor::{ThemeDecor, ThemeDecorRecord};` y después la etiqueta desnuda | **compila** |

Las dos formas que funcionan son importaciones con nombre colocadas **antes** de la expresión `rsx!`, dentro del mismo bloque. La forma del subárbol (`theme::theme_decor::…`) es la que usan los ejemplos de abajo porque es el módulo en el que viven de verdad los dos elementos y además trae `ThemeDecorRecord`.

## El registro, el orden de resolución y lo que recibe `render`

En el lado de Rust un registro es un `ThemeDecorRecord`: el host posee el registro y lo pasa como prop, así que el componente mismo es puro.

```text
ThemeDecorRecord { theme_id, slot, builtin, declares_size, render }
```

La resolución es una escalera de tres niveles y los niveles se mantienen distintos: primero el id de tema **exacto**, después el comodín `"*"`, después el suelo `builtin`. Nada en el slot resuelve a nada. `render` es un `Callback<Option<String>, Element>`: recibe el **tamaño reenviado efectivo**, y el ensamblaje de props (los valores predeterminados registrados fusionados con las anulaciones del host) ocurre dentro de él, lo que conserva la regla de precedencia de Vue: «un `size` explícito aterriza solo cuando el destino declara uno».

```hikari tsx
import { HkThemeDecor } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "flex", gap: "16px", alignItems: "center", minHeight: "48px" }}>
    <HkThemeDecor slot="status.tray" size="sm" />
    <HkThemeDecor slot="status.tray" size="md" />
    <HkThemeDecor slot="placeholder.section" />
  </div>
);
```

```hikari rust
use hikari_components::theme::theme_decor::{ThemeDecor, ThemeDecorRecord};

// One registry, host-owned: an exact-theme tray and a wildcard placeholder.
let registry = vec![
    ThemeDecorRecord {
        theme_id: "night".to_string(),
        slot: "status.tray".to_string(),
        builtin: false,
        declares_size: true,
        render: Callback::new(|size: Option<String>| {
            let size = size.unwrap_or_else(|| "md".to_string());
            rsx! { div { class: "host-tray", {format!("status tray ({size})")} } }
        }),
    },
    ThemeDecorRecord {
        theme_id: "*".to_string(),
        slot: "placeholder.section".to_string(),
        builtin: false,
        declares_size: false,
        render: Callback::new(|_size: Option<String>| {
            rsx! { div { class: "host-placeholder", "Nothing here yet" } }
        }),
    },
];
rsx! {
    div { style: "display:flex;gap:16px;align-items:center;min-height:48px",
        ThemeDecor {
            slot: "status.tray".to_string(),
            theme_id: "night".to_string(),
            registry: registry.clone(),
            size: Some("sm".to_string()),
        }
        ThemeDecor {
            slot: "placeholder.section".to_string(),
            theme_id: "day".to_string(),
            registry,
            size: None,
        }
    }
}
```

La segunda decoración es el nivel comodín haciendo su trabajo: `theme_id: "day"` no coincide con ningún registro exacto, así que se resuelve el marcador `"*"`. Su `declares_size` es `false`, y por eso el `size` descartado del host nunca se filtra al nodo del DOM.

## Tamaño, anulaciones y los dos ejes reactivos

Los `decorProps` de Vue son anulaciones del host que ganan a los valores predeterminados registrados. Su interacción con `size` depende del destino: cuando la decoración **declara** una prop `size`, el `size` explícito gana y `decorProps.size` se ignora; cuando **no** la declara, el `size` explícito se descarta y `decorProps` se reenvía tal cual, así que una clave `size` dentro de `decorProps` aterriza en el nodo del DOM del destino por la caída de atributos de Vue, a diferencia de la prop. El espejo de Rust mantiene la misma precedencia, con `declares_size` en el registro haciendo de `declaresSize` de Vue.

La resolución es reactiva en ambos ejes en Vue: cambiar `useTheme().currentTheme` vuelve a resolver en su sitio, y un registro que llegue después del primer renderizado también vuelve a resolver (`themeDecorVersion`). El elemento solo se remonta cuando el nuevo tema resuelve a un componente distinto, que es la regla propia de tipos de vnode de Vue, no algo que añada este componente.

**[D]** El espejo de Rust no tiene reactividad alguna: un cambio de tema o un registro tardío vuelve a resolver porque **el host se vuelve a renderizar con nuevas props**. Ese es el delta documentado, y es por lo que el registro es una prop explícita allí.

```hikari tsx
import { HkThemeDecor } from "@celestia-island/hikari";
import { ref } from "vue";

const slots = ["status.tray", "status.tray", "placeholder.section"] as const;
const sizes = ["sm", "lg", undefined] as const;
const showTray = ref(true);

export default () => (
  <div style={{ display: "grid", gap: "12px", width: "360px" }}>
    {slots.map((slot, index) => (
      <div key={`${slot}-${index}`} style={{ minHeight: "40px", borderTop: "1px solid rgb(var(--color-text) / 10%)" }}>
        <HkThemeDecor slot={slot} size={sizes[index]} decorProps={{ "data-host": "demo" }} />
      </div>
    ))}
    <button type="button" onClick={() => { showTray.value = !showTray.value; }}>
      {showTray.value ? "Unmount the tray" : "Mount the tray"}
    </button>
    {showTray.value ? <HkThemeDecor slot="status.tray" size="md" /> : null}
  </div>
);
```

```hikari rust
use hikari_components::theme::theme_decor::{ThemeDecor, ThemeDecorRecord};

// A decor that does NOT declare `size`: the forwarded size is dropped, so
// no stray `size` attribute reaches its DOM node.
let plain = ThemeDecorRecord {
    theme_id: "*".to_string(),
    slot: "placeholder.section".to_string(),
    builtin: false,
    declares_size: false,
    render: Callback::new(|size: Option<String>| {
        let marker = size.unwrap_or_else(|| "none".to_string());
        rsx! { div { class: "host-placeholder", {format!("forwarded size: {marker}")} } }
    }),
};
let registry = vec![plain];
rsx! {
    div { style: "display:grid;gap:12px;width:360px",
        // Asks for lg, but `declares_size` is false — nothing is forwarded.
        ThemeDecor {
            slot: "placeholder.section".to_string(),
            theme_id: "day".to_string(),
            registry: registry.clone(),
            size: Some("lg".to_string()),
        }
        // An unregistered slot renders nothing at all: no wrapper, no gap.
        ThemeDecor {
            slot: "status.tray".to_string(),
            theme_id: "day".to_string(),
            registry,
            size: None,
        }
    }
}
```

La segunda tarjeta es el contrato de slot vacío en una línea: el slot resuelve a nada y el componente devuelve un vnode vacío, así que la fila de la rejilla colapsa en lugar de dejar un hueco.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `slot` | `String as PropType<ThemeDecorSlot>` | — | ✓ |
| `size` | <code>String as PropType&lt;HkThemeDecorSize &#124; undefined&gt;</code> | `undefined` | — |
| `decorProps` | <code>Object as PropType&lt;Record&lt;string, unknown&gt; &#124; undefined&gt;</code> | `undefined` | — |
| `fallback` | <code>Object as PropType&lt;Component &#124; undefined&gt;</code> | `undefined` | — |

### Rust

**Propiedades** — `ThemeDecor`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `slot` | `String` | `""` | The decor slot to resolve (Vue: required, e.g. `status.tray`). |
| `theme_id` | `String` | `""` | The ambient theme id (Vue: `useTheme().currentTheme`). |
| `registry` | `Vec<ThemeDecorRecord>` | `Vec::new()` | The registry snapshot (Vue: the module-level reactive table; the host re-renders on registration or theme change). |
| `size` | `Option<String>` | `None` | Forwarded to the decor when its record declares a `size` prop (Vue: string-only ladder <code>xs&#124;sm&#124;md&#124;lg</code>, default undefined). |

<!-- api:end -->

## Accesibilidad

- El componente no renderiza ningún elemento propio, así que no aporta rol, nombre ni referente: lo que sea la decoración resuelta es lo que ve la tecnología de asistencia. Una decoración que necesite un nombre accesible debe llevarlo ella misma.
- Un slot no registrado no renderiza nada: no hay marcador de posición de «bandeja vacía» que anunciar, ni error que capturar. Un host que deba mostrar otra cosa pasa un componente `fallback` a HkThemeDecor, que se renderiza en el slot cuando no hay nada registrado (la banda de emergencia hace esto con su glifo piso).
- `size` solo se reenvía a una decoración que declare la prop, así que una decoración dimensionada por error no recibe un atributo `size="md"` perdido en un nodo del DOM: es lo único adyacente a la accesibilidad que compra la regla de reenvío.
- El slot `backdrop` es donde se registra [WallpaperBackdrop](./wallpaper-backdrop.md), y ese componente marca su raíz `aria-hidden="true"`; una decoración registrada en cualquier otro slot es responsabilidad del host ocultarla o nombrarla.
- Una decoración registrada en el slot `backdrop` no debe montarse dentro de un ancestro transformado o filtrado, porque es una capa fija a la ventana.

## Componentes relacionados

- [WallpaperBackdrop](./wallpaper-backdrop.md) — el instalador incluido en el slot `backdrop`, y la única decoración que hikari espera que un host registre explícitamente.
