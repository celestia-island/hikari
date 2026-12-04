---
title: Spinner Indicador de carga
icon: loader
component:
  layer: layer1
  group: feedback
  order: 40
  vue: HkSpinner
  rust: Spinner
---

# Spinner Indicador de carga

`HkSpinner` es el pequeño indicador de ocupado que gira: cinco tamaños con nombre o un diámetro explícito en píxeles, una leyenda opcional junto al círculo y un modo de centrado que lo convierte en el bloque estándar de «esta región está cargando».

- Cuando la espera tiene una fracción medible, muéstrela: una [HkProgressBar](./progress-bar.md) o un [HkProgressRing](./progress-ring.md) dicen al usuario cuánto queda en lugar de solo que algo corre.
- Cuando la espera bloquea toda la superficie y no una región, el [HkLoadingVeil](./loading-veil.md) pinta un fondo atenuado y no interactivo con su propio indicador.
- Cuando la forma del contenido ya se conoce, un [HkSkeleton](./skeleton.md) hace de marcador de posición de esa forma en lugar de girar.

## Importación

```tsx
import { HkSpinner, type SpinnerSize } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Spinner, SpinnerSize, SpinnerTone
use hikari_components::prelude::*; // rsx!, VNode
```

## Tamaños

Los cinco escalones con nombre son `xs`, `sm`, `md` (el predeterminado), `lg` y `xl`. Un número se lee como diámetro en píxeles y anula la clase con nombre —práctico para igualar un glifo de una fila— y un número gana sobre la clase porque solo se emite uno de los dos.

```hikari tsx
import { HkSpinner } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "20px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkSpinner size="xs" />
    <HkSpinner size="sm" />
    <HkSpinner />
    <HkSpinner size="lg" />
    <HkSpinner size="xl" />
    <HkSpinner size={28} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:20px;align-items:center",
        Spinner { size: SpinnerSize::Xs }
        Spinner { size: SpinnerSize::Sm }
        Spinner {}
        Spinner { size: SpinnerSize::Lg }
        Spinner { size: SpinnerSize::Xl }
        Spinner { size_px: Some(28.0) }
    }
}
```

## Leyenda y tono

`text` pone una leyenda corta junto al círculo: el verbo de lo que ocurre, ya localizado por quien llama. `tone="current"` pinta el indicador con `currentcolor`, que es lo que quiere dentro de un botón relleno, un aviso coloreado o cualquier superficie cuya tinta de texto deba coincidir con el indicador; el `primary` predeterminado conserva el color primario del tema.

```hikari tsx
import { HkSpinner, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "20px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkSpinner text="Loading reports" />
    <HkSpinner size="sm" text="Syncing" tone="current" />
    <HkButton variant="primary" loading>
      Saving
    </HkButton>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:20px;align-items:center",
        Spinner { text: Some("Loading reports".to_string()) }
        Spinner { size: SpinnerSize::Sm, text: Some("Syncing".to_string()), tone: SpinnerTone::Current }
    }
}
```

## Centrar en una región

`center` cambia el envoltorio a la colocación compartida de estado de carga: una disposición en columna con un suelo de altura mínima, para que una lista o un panel que sustituye su cuerpo por un indicador no colapse. `minHeight` anula ese suelo para contenedores apretados —una cadena se pasa tal cual, un número se lee como píxeles— y solo importa junto con `center`.

```hikari tsx
import { HkSpinner } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkSpinner center text="Loading invoices" />
    <HkSpinner center minHeight="120px" text="Reloading the chart" />
    <HkSpinner center minHeight={64} size="sm" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        Spinner { center: true, text: Some("Loading invoices".to_string()) }
        Spinner { center: true, min_height: Some("120px".to_string()), text: Some("Reloading the chart".to_string()) }
        Spinner { center: true, min_height: Some("64px".to_string()), size: SpinnerSize::Sm }
    }
}
```

## Accesibilidad

- El indicador es decorativo: el círculo mismo no lleva texto, ni rol, ni etiqueta, así que nunca anuncia «ocupado» por sí solo.
- Nombre el trabajo junto a él: pase `text`, o ponga el indicador dentro de un contenedor que ya se anuncie como región ocupada, y ponga `aria-busy` en la región mientras corre la petición.
- Empareje un indicador lento con una leyenda que diga qué ocurre en lugar de una animación desnuda, porque el movimiento solo no comunica ninguna causa.
- Bajo preferencias de movimiento reducido la animación es asunto de la hoja CSS, no de quien llama: no construya un segundo indicador propio para controlarlo.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `size` | <code>[String, Number] as PropType&lt;SpinnerSize &#124; number&gt;</code> | `"md"` | — |
| `text` | `String` | `undefined` | — |
| `center` | `Boolean` | `false` | — |
| `tone` | <code>String as PropType&lt;"primary" &#124; "current"&gt;</code> | `"primary"` | — |
| `minHeight` | <code>[String, Number] as PropType&lt;string &#124; number&gt;</code> | `undefined` | — |

### Rust

**Propiedades** — `Spinner`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `size` | `SpinnerSize` | `SpinnerSize::Md` | Named size; emits the `hk-spinner-<size>` modifier class. |
| `size_px` | `Option<f64>` | `None` | Vue's numeric `size`: a px diameter override emitted as an inline `width`/`height` style (takes precedence over the named class). |
| `text` | `Option<String>` | `None` | Optional label rendered next to the circle (`hk-spinner-text`). |
| `center` | `bool` | `false` | Center the spinner on both axes inside its container (the shared loading-state placement contract: column layout, min-height floor). |
| `tone` | `SpinnerTone` | `SpinnerTone::Primary` | Ink: theme primary (default) or `currentcolor`. |
| `min_height` | `Option<String>` | `None` | The `--hk-loading-min-height` override; only meaningful with `center` (Vue: `minHeight`, string or px number). |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

<!-- api:end -->

## Componentes relacionados

- [HkLoadingVeil](./loading-veil.md) — una espera de bloqueo a pantalla completa con su propio indicador.
- [HkProgressBar](./progress-bar.md) — una espera con una fracción conocida.
- [HkProgressRing](./progress-ring.md) — la misma fracción como arco circular.
- [HkSkeleton](./skeleton.md) — formas de marcador de posición para una disposición conocida.
- [HkEmptyState](./empty-state.md) — el panel que una región muestra cuando la carga termina sin nada.
- [Button](./button.md) — un botón de texto que lleva un indicador mientras confirma.
