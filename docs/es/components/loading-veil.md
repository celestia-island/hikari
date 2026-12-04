---
title: LoadingVeil Velo de carga
icon: loader-pinwheel
component:
  layer: layer1
  group: feedback
  order: 50
  vue: HkLoadingVeil
  rust: LoadingVeil
---

# LoadingVeil Velo de carga

`HkLoadingVeil` es la espera de bloqueo: un fondo atenuado y desenfocado sobre toda la ventana, con un indicador de carga y una línea de texto en el centro, que se traga todos los eventos de puntero hasta que el trabajo termina.

- Un indicador de carga dentro de una lista, una tarjeta o un campo de formulario es un [HkSpinner](./spinner.md): el resto de la superficie sigue siendo usable, que es el comportamiento correcto para una recarga parcial.
- Una espera que necesita una respuesta, un botón de cancelar o una trampa de foco es un diálogo; el velo no posee nada de eso.
- Un trabajo con una fracción medible se lee mejor como [HkProgressBar](./progress-bar.md) o [HkProgressRing](./progress-ring.md) que como un indicador de carga sin más.

## Importación

```tsx
import { HkLoadingVeil } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // LoadingVeil
use hikari_components::prelude::*; // rsx!, VNode
```

## Pintura y bloqueo

`active` es todo el control: mientras es `true` el velo pinta sobre todo, incluida la banda de toasts, y se traga todos los eventos de puntero —ni dobles pulsaciones, ni desplazamiento, ni interacción con nada de debajo—. Cuando pasa a `false` el velo sale del árbol. Manténgalo activo solo durante el lapso de una operación de cara al usuario: un velo que sobrevive a su petición convierte la página en una ventana bloqueada.

```hikari tsx
import { HkLoadingVeil } from "@celestia-island/hikari";

export default () => <HkLoadingVeil active label="Opening the workspace" />;
```

```hikari rust
rsx! {
    LoadingVeil { active: true, label: "Opening the workspace".to_string() }
}
```

## La etiqueta

`label` es la única línea bajo el indicador de carga, ya localizada por quien llama. Nombrar la operación —«Signing in», «Preparing the export»— es lo que separa una espera que parece tener propósito de una que parece atascada. Sin etiqueta el velo conserva un nombre accesible («loading»), así que sigue siendo anunciable, pero nada en pantalla explica qué está pasando.

```hikari tsx
import { HkLoadingVeil } from "@celestia-island/hikari";

export default () => <HkLoadingVeil active label="Signing in" />;
```

```hikari rust
rsx! {
    LoadingVeil { active: true, label: "Signing in".to_string() }
}
```

## Accesibilidad

- La raíz es una región viva `status` con `aria-live="polite"`, así que la etiqueta se anuncia cuando aparece el velo: el indicador de carga en sí lleva `aria-hidden`.
- El velo no es un modal: no atrapa el foco, no bloquea el desplazamiento y no se cierra con Escape. Todo lo que no deba ser alcanzable mientras la espera transcurre tiene que deshabilitarlo o quitarlo quien llama; el velo solo bloquea el puntero.
- Mantenga la etiqueta breve y específica. Es lo único que un usuario de lector de pantalla oye sobre la espera.
- Anuncie el final del trabajo en otro sitio: quitar el velo es lo que informa a los usuarios videntes, pero la etiqueta saliendo del árbol es el único evento que un usuario de tecnología de asistencia recibe de este componente.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `active` | `Boolean` | `false` | — |
| `label` | `String` | `""` | — |

### Rust

**Propiedades** — `LoadingVeil`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `active` | `bool` | `false` | Paint + block while true. |
| `label` | `String` | `""` | One-line label under the spinner (already localized by the caller). |

<!-- api:end -->

## Componentes relacionados

- [HkSpinner](./spinner.md) — el indicador no bloqueante para una región.
- [HkProgressBar](./progress-bar.md) — una espera que puede decir cuánto le queda.
- [HkSkeleton](./skeleton.md) — formas de marcador de posición cuando el diseño se conoce antes que los datos.
- [HkEmptyState](./empty-state.md) — lo que la superficie muestra cuando la carga termina vacía.
- [HkModal](./modal.md) — un diálogo que de verdad posee el foco y Escape.
