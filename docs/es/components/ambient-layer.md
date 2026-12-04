---
title: AmbientLayer Capa ambiental
icon: scan
component:
  layer: layer2
  group: popovers
  order: 150
  vue: HkAmbientLayer
  rust: AmbientLayer
---

# AmbientLayer Capa ambiental

`HkAmbientLayer` es el host compartido de **anotaciones** siempre visibles que deben pintarse sobre todo popup, incluido el telón del modal. Es el componente más pequeño de este grupo y el más estricto con su trabajo: un único envoltorio a toda la ventana, una banda de documento fija, eventos de puntero desactivados por defecto, y todo lo visible es el slot del host.

- Recurra a él cuando algo deba seguir siendo legible *mientras hay ventanas abiertas*: un número de identificación de pantalla sobre un tablero, una marca de grabación, una lectura de kiosco. Eso es anotación, no interacción.
- No recurra a él para nada clicable por defecto, ni para nada que posea una ventana. El cromo interactivo que debe sobrevivir a un diálogo es [FloatingLayer](./floating-layer.md); un menú o un panel anclado es [Popover](./popover.md) o [SelectPanel](./select-panel.md).
- El componente existe por un defecto concreto (Vue, 2026-11-05): la tarjeta de identificación de pantalla se teletransportaba a `<body>` con un `z-index: 5000` escrito a mano, así que el árbol del modal la enterraba y la tarjeta se mostraba a través del velo como fondo atenuado. La elección de capa es una decisión de la **biblioteca** —una raíz de HUD, una banda— y no un número por consumidor.

## Importación

```tsx
import { HkAmbientLayer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AmbientLayer, AmbientLayerPointerEvents, AMBIENT_LAYER_DOCUMENT_Z,
                                   // ambient_layer_style, ambient_layer_landmark
use hikari_components::prelude::*; // AmbientLayerProps, VNode, Element, rsx!
```

La forma en Rust es `AmbientLayer(AmbientLayerProps { … })`. Su contenido es `children: Element` —el slot predeterminado— y, a diferencia de las demás capas de este grupo, los eventos de puntero son *tipados*: `pointer_events: AmbientLayerPointerEvents` (`None` / `Auto`), que se asigna al token `data-pointer-events` de la hoja.

## La banda, declarada como números

Ambos tiempos de ejecución incluyen la misma banda de documento, y el módulo de Vue la documenta como una tabla (valores de `overlay/hudRoot.ts`):

| z-index | Superficie |
| --- | --- | --- |
| 90000 | `#hk-overlay-root` — todo popup, incluido el telón del modal |
| 90050 | `#hk-hud-root` — el HUD ambiental (esta capa) |
| 95000 | error landing |
| 96000 | toma de control de alerta de emergencia |
| 100001 | la barra de título de ventana del shell |
| 100002 | `#hk-top-root` — adjuntos de la banda de título |

La banda es una propiedad personalizada (`--hk-z-hud`, reserva `90050`) para que una hoja de escala tematizada pueda moverla sin tocar el código del componente. `AMBIENT_LAYER_DOCUMENT_Z` es la constante de Rust que lleva la misma reserva.

Vue teletransporta la capa a `#hk-hud-root` y da al envoltorio solo el orden *local*: `style={{ zIndex: String(props.zIndex) }}`, predeterminado `1`, porque la raíz ya está en la banda del documento. Eso es también por lo que existe la raíz del HUD: `#hk-overlay-root` es el hogar acotado de toda capa flotante *interactiva*, y un HUD no tiene nada que hacer en la aritmética de z del gestor de popups.

```hikari tsx
import { HkAmbientLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  position: "relative",
  height: "200px",
  border: "1px solid #27272a",
  borderRadius: "8px",
  background: "#18181b",
  color: "#fafafa",
};

export default () => (
  <div style={stage}>
    <HkAmbientLayer label="Screen 12">
      <div>Screen 12</div>
    </HkAmbientLayer>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:200px;border:1px solid #27272a;border-radius:8px;background:#18181b;color:#fafafa",
        AmbientLayer {
            label: Some("Screen 12".to_string()),
            z_index: 1,
            children: rsx! {
                div { "Screen 12" }
            },
        }
    }
}
```

Ambas tarjetas construyen los mismos dos elementos: `div.hk-ambient-layer[data-pointer-events="none"][role="region"][aria-label="Screen 12"]` con la anotación dentro. Lo que difiere es *de dónde viene la banda*. La tarjeta TSX escribe un orden local desnudo y se apoya en `#hk-hud-root` para el asiento 90050. La tarjeta de Rust no tiene raíz de HUD a la que teletransportarse, así que el envoltorio mismo lleva la aritmética: `z-index:calc(var(--hk-z-hud, 90050) + 0)` para el asiento predeterminado, es decir `band + z_index - 1`, así que `z_index: 1` es el suelo de la banda y los números mayores apilan más cerca del usuario.

> **Hueco de Rust: sin raíz de HUD.** No hay `<Teleport>` ni `#hk-hud-root`: la capa renderiza en su sitio, y el `position: fixed` de la hoja más el cálculo en línea del `z-index` la ponen en la misma banda de documento que ocupa la raíz del HUD de Vue. Los hosts deben mantenerla fuera de ancestros transformados o con `contain`: el mismo delta que documentan [FloatingLayer](./floating-layer.md) y los espejos de `Modal` / `Drawer`.

## Eventos de puntero: el opt-in solo apunta a los hijos

El envoltorio abarca toda la ventana. Es por lo tanto un fantasma: `pointer-events: none` por defecto, y `pointerEvents="auto"` restaura los eventos de puntero **solo en los hijos del slot**. Reactivarlo en el propio envoltorio se tragaría todos los clics de detrás de un HUD «interactivo»: el arreglo R2 S2 de la biblioteca de Vue. Mantenga pequeña la huella de un HUD interactivo para que nunca cubra lo que anota.

```hikari tsx
import { HkAmbientLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  position: "relative",
  height: "220px",
  border: "1px solid #27272a",
  borderRadius: "8px",
  background: "#18181b",
  color: "#fafafa",
};

export default () => (
  <div style={stage}>
    <HkAmbientLayer label="Recording" pointerEvents="auto">
      <button type="button">Stop recording</button>
    </HkAmbientLayer>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:220px;border:1px solid #27272a;border-radius:8px;background:#18181b;color:#fafafa",
        AmbientLayer {
            label: Some("Recording".to_string()),
            pointer_events: AmbientLayerPointerEvents::Auto,
            z_index: 2,
            children: rsx! {
                button { "type": "button", "Stop recording" }
            },
        }
    }
}
```

La tarjeta TSX es un chip de anotación con un verbo real: el único caso para el que existe el opt-in. La tarjeta de Rust dice lo mismo con el enum tipado: `data-pointer-events="auto"` en el envoltorio, cuya propia área de impacto sigue transparente, con el botón de dentro capturando la pulsación. `z_index: 2` lo pone un paso por encima del asiento del primer ejemplo, que es el único orden que entiende este componente: nunca compara contra ventanas.

`[D]` **La etiqueta vacía no es simétrica con `aria_label` en las otras capas.** Vue enlaza `aria-label={props.label}` incondicionalmente y añade `role="region"` solo cuando la etiqueta no está vacía, así que `label: ""` y «sin etiqueta» difieren: una cadena vacía sigue emitiendo `aria-label=""`. El espejo de Rust reproduce eso exactamente: `Option<String>` = `None` descarta ambos atributos, `Some("")` emite `aria-label=""` sin rol; y `ambient_layer_landmark(label)` es el predicado exportado que decide el rol.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `pointerEvents` | <code>String as PropType&lt;"none" &#124; "auto"&gt;</code> | `"none"` | — |
| `zIndex` | `Number` | `1` | — |
| `label` | `String` | `undefined` | — |

### Rust

**Propiedades** — `AmbientLayer`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `pointer_events` | `AmbientLayerPointerEvents` | `AmbientLayerPointerEvents::None` | Whether the layer's CONTENT accepts pointer input (default `none`). |
| `z_index` | `i32` | `1` | Stacking order among ambient layers (Vue: `zIndex`, default 1). |
| `label` | `Option<String>` | `None` | Accessible name for the layer as a landmark (Vue: `ariaLabel`); an empty value drops `role` but still emits `aria-label=""` (Vue binds the attribute unconditionally). |
| `children` | `Element` | `(empty)` | The annotation widgets (Vue: the default slot). |

<!-- api:end -->

## Accesibilidad

- `label` es el nombre del referente de la capa: un valor no vacío da `role="region"` **y** `aria-label`. Nombre una anotación que transporte información («Screen 12», «Recording»); un host puramente decorativo no debería llevar ninguna etiqueta.
- **No** vuelva a anunciar. La tarjeta de dentro suele llevar su propio rol de estado (la tarjeta de identificación de pantalla es `role="status"` en ambos lados), y este envoltorio añade un referente alrededor; una segunda región viva aquí produce un doble anuncio.
- Con `pointerEvents="auto"` el contenido interactivo es enfocable, pero el envoltorio en el que está sigue siendo un fantasma del tamaño de la ventana: mantenga el número de paradas de tabulación dentro del HUD en una o dos, y nunca anide un contenedor que asuma que posee el teclado.
- Una anotación que siempre está visible también está siempre en el árbol de accesibilidad. Todo lo que sea demasiado largo para leerse de un vistazo pertenece a un popover, no aquí.
- `[D]` La raíz de Vue es `#hk-hud-root` (`pointer-events: none`, `isolation: isolate`); el espejo de Rust no tiene raíz y pone la banda en el envoltorio. Ninguna de las dos raíces es `aria-hidden`, deliberadamente: la revisión de Vue del 2026-11-10 (#1206) retiró una raíz de superposición oculta por completo porque enterraba todos los popups ante la tecnología de asistencia. La regla que la sustituyó vale en ambos lados: las *capas* decorativas se marcan `aria-hidden`, las *raíces* compartidas nunca.

## Componentes relacionados

- [FloatingLayer](./floating-layer.md) — la otra banda siempre encendida: cromo, transparente al puntero por construcción, para herramientas de página en lugar de anotaciones.
- [Modal](./modal.md) — la ventana cuyo telón esta capa debe sobrepintar.
- `HkScreenIdentifyCard` / `ScreenIdentify` — la tarjeta de estado cuyo defecto del 2026-11-05 existe esta capa para evitar; lleva el `role="status"`.
- [Popover](./popover.md) — para contenido que pertenece a un disparador y puede descartarse.
