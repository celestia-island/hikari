---
title: PersistentToastGroup Grupo de toasts persistentes
icon: messages-square
component:
  layer: layer2
  group: popovers
  order: 210
  vue: HkPersistentToastGroup
  rust: PersistentToastGroup
---

# PersistentToastGroup Grupo de toasts persistentes

`HkPersistentToastGroup` es la fila de chips [PersistentToast](./persistent-toast.md) de la barra de cromo: renderiza los primeros `maxVisible` hijos en el orden de quien llama y colapsa el resto en un contador pasivo «+N». No posee estado ni temporizador propios: cada chip conserva su tarjeta de detalle y su propia vida.

- Recurra a él cuando una barra tenga sitio para uno o dos chips de estado pero la página pueda llevar más condiciones a la vez (tres tareas cargando, varias averías en servicios superiores).
- El contador de desbordamiento es **texto pasivo**: no es un botón y no abre nada. Un host que quiera que los chips ocultos sean alcanzables los pone en otro sitio (un popover de estado, una página de detalle): el grupo no lo hará.
- Un chip, sin desbordamiento, es [PersistentToast](./persistent-toast.md) sin más; este envoltorio solo se gana su sitio cuando el recuento puede exceder el presupuesto.

## Importación

```tsx
import { HkPersistentToast, HkPersistentToastGroup } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PersistentToastGroup, PersistentToast, PersistentToastTone, use_portal
                                   // PERSISTENT_TOAST_GROUP_MAX_VISIBLE, persistent_toast_group_split
use hikari_components::prelude::*; // PersistentToastGroupProps, rsx!, VNode
```

El componente de Vue se exporta como `HkPersistentToastGroup` y también como `HPersistentToastGroup`. La forma en Rust es `PersistentToastGroup(PersistentToastGroupProps { … })`.

Un chip dentro del grupo que lleve una tarjeta `detail` entra en pánico fuera de un `PortalProvider`: la vía de apertura de la tarjeta llama a `use_portal()`, que hace `expect()` del contexto del proveedor. Los fences de aquí muestran chips sin tarjeta. Dé a un chip interactivo un ancestro proveedor: dentro de un host real, monte el proveedor una vez en la raíz `PortalProvider` una vez en la raíz, para que cualquier chip de debajo herede el contexto en código real. Ese proveedor no tiene estructura de props que escribir en un fence aquí (véase [PortalProvider](./portal-provider.md)).

## El corte y el contador

`maxVisible` vale `3` por defecto. El corte es la aritmética de una línea: `visible = children.slice(0, Math.max(0, props.maxVisible))`, `extra = children.length - visible.length`, y el contador solo se renderiza cuando `extra > 0`. Un presupuesto de `0` oculta todos los chips y los cuenta todos. Los hijos ocultos se **desmontan**, no solo se ocultan: sus tarjetas de hover y sus temporizadores son estado propio y mueren con el vnode, así que un chip que vuelve a entrar en la ventana empieza de cero.

```hikari tsx
import { HkPersistentToast, HkPersistentToastGroup } from "@celestia-island/hikari";

export default () => (
  <HkPersistentToastGroup maxVisible={2}>
    <HkPersistentToast tone="loading" label="Loading stats" />
    <HkPersistentToast tone="warning" label="Upstream fault" />
    <HkPersistentToast tone="info" label="Queued" />
  </HkPersistentToastGroup>
);
```

```hikari rust
rsx! {
    div {
        PersistentToastGroup {
            max_visible: 2,
            items: vec![
                rsx! {
                    PersistentToast { tone: PersistentToastTone::Loading, label: "Loading stats".to_string() }
                },
                rsx! {
                    PersistentToast { tone: PersistentToastTone::Warning, label: "Upstream fault".to_string() }
                },
                rsx! {
                    PersistentToast { tone: PersistentToastTone::Info, label: "Queued".to_string() }
                },
            ],
        }
    }
}
```

Tres chips, un presupuesto de dos: ambas tarjetas muestran el chip de carga, el chip de advertencia y **+1**. El tercer chip no está en el documento: su tarjeta nunca podría abrirse, así que no hay nada sobre lo que pasar por encima.

## Lo que el espejo no puede copiar

> **Deltas de Rust, declarados en el código fuente.** Vue toma los vnodes del slot predeterminado; un componente de Rust no tiene slot, así que los chips llegan como `items: Vec<Element>`. Ese cambio se ve en dos sitios: el grupo no puede entrar en un hijo para leerlo o reescribirlo, y un elemento vacío sigue **contando** para el desbordamiento: Vue filtra los vnodes de comentario antes de cortar, así que pase solo chips reales. La otra mitad de «desmontado» (desmontar la instancia de un chip oculto) también desaparece, porque aquí el corte es todo el desalojo.

El lado de Rust también exporta la aritmética como `persistent_toast_group_split(total, max_visible) -> (usize, usize)` y el presupuesto predeterminado como `PERSISTENT_TOAST_GROUP_MAX_VISIBLE`, así que un host que necesite los mismos números para su propio diseño puede preguntarlos en lugar de volver a derivarlos. El valor predeterminado de Vue se lee solo de la declaración de props.

```hikari rust
rsx! {
    div {
        PersistentToastGroup {
            max_visible: 3,
            items: vec![
                rsx! {
                    PersistentToast {
                        tone: PersistentToastTone::Loading,
                        label: "Loading stats".to_string(),
                    }
                },
                rsx! {
                    PersistentToast {
                        tone: PersistentToastTone::Loading,
                        label: "Importing events".to_string(),
                    }
                },
            ],
        }
    }
}
```

Dos chips dentro del presupuesto predeterminado de tres: sin contador, solo los iconos y las etiquetas. La tarjeta de Rust es la misma foto fija que renderiza la de Vue: el grupo no añade cromo propio más allá de `span.hk-persistent-toast-group`.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `maxVisible` | `Number as PropType<number>` | `3` | — |

### Rust

**Propiedades** — `PersistentToastGroup`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `max_visible` | `usize` | `3` | How many chips stay visible before the "+N" counter takes over. |
| `items` | `Vec<Element>` | `[]` | The chips, in caller order (Vue: the default slot). |

<!-- api:end -->

## Accesibilidad

- El grupo en sí no lleva rol ni región viva: es un `span` de disposición. Cada chip conserva su propio `role="status"` + `aria-live="polite"`, así que un cambio de etiqueta en un chip visible sigue anunciándose una vez.
- El contador «+N» es texto plano y **no se anuncia** como actualización: un chip que desaparece hacia el desbordamiento cambia el contador en silencio. Si el recuento importa, póngalo en el texto propio de la barra o en una región viva que el host posea.
- Ocultar chips los quita tanto del árbol de accesibilidad como del orden de tabulación, porque se desmontan en lugar de recortarse visualmente.
- El grupo no añade parada de tabulación; lo único enfocable de dentro son los propios chips interactivos.

## Componentes relacionados

- [PersistentToast](./persistent-toast.md) — el chip que esta fila dispone.
- [Toast](./toast.md) — la pila transitoria de esquina, cuando el estado no pertenece a una barra.
- [BlockingToast](./blocking-toast.md) — el aviso que espera una respuesta.
