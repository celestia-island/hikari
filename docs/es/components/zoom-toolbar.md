---
title: Barra de zoom
icon: zoom-in
component:
  layer: layer3
  group: media-viewer
  order: 180
  vue: HkZoomToolbar
  rust: ZoomToolbar
---

# ZoomToolbar Barra de zoom

`HkZoomToolbar` es el conjunto flotante de zoom que cabalga sobre el visor de una imagen o una escena: un botón de alejar, una lectura de porcentaje, un botón de acercar y —solo mientras la vista está fuera de su estado de reposo— un botón de restablecer. Refleja el estado del visor a través de sus props y reenvía las intenciones por sus eventos; no realiza ningún zoom propio.

- Recurra a él cuando el visor ya posea el nivel de zoom y solo necesite el cromo que el usuario pulsa; el componente no tiene estado en ninguno de los dos lados, así que la cámara se queda donde le corresponde.
- El espejo de Rust, `ZoomToolbar`, es un espejo uno a uno de este componente (mismas clases, mismas tres intenciones, misma puerta de renderizado) y es el sustituto previsto del antiguo [ZoomControls](./zoom-controls.md) (reflejado en ambas mitades, `HkZoomControls` / `ZoomControls`), que lleva su propia señal, su propia familia de tokens `--hi-*` y una familia de clases distinta.
- Una superficie de cámara completa que incluye su propio desplazamiento y zoom es [NodeCanvas](./node-canvas.md); la barra es el cromo que se monta encima de una.

## Importación

```tsx
import { HkZoomToolbar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ZoomToolbar
use hikari_components::prelude::*; // ZoomToolbarProps, rsx!, VNode
```

En Vue el componente solo se exporta con su nombre `Hk*`. En Rust el espejo es una función simple, `ZoomToolbar(ZoomToolbarProps { … })`; dentro de `rsx!` la forma de elemento es `ZoomToolbar { … }` y toda prop puede omitirse.

## La escala, el porcentaje y la puerta de renderizado

`zoom` es una **escala**, no un porcentaje: `1` es el 100%, y la etiqueta es `Math.round(zoom * 100)` seguida de `%`. El componente no renderiza nada en absoluto mientras la vista esté a la vez sin ampliar e incapaz de alejar.

```text
if (!isZoomed && !canZoomOut) return null;
```

Esa puerta es toda la razón por la que la barra puede montarse incondicionalmente sobre un visor: en reposo —ajustada, o alejada del todo— no hay nada que deshacer, así que el cromo desaparece y la imagen se queda con toda la superficie.

```hikari tsx
import { HkZoomToolbar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "96px", background: "#111418", borderRadius: "8px" };

export default () => (
  <div style={frame}>
    <HkZoomToolbar zoom={1.5} canZoomIn={true} canZoomOut={true} isZoomed={true} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:96px;background:#111418;border-radius:8px",
        ZoomToolbar {
            zoom: 1.5,
            can_zoom_in: true,
            can_zoom_out: true,
            is_zoomed: true,
        }
    }
}
```

El conjunto es `position: absolute` en su hoja (arriba a la derecha, con el sangrado del token de espaciado de la superficie), así que necesita un ancestro posicionado: un marco `position: relative`, o el envoltorio de lienzo propio del visor. Montado contra el cuerpo de la página se fija en cambio en la esquina superior derecha del documento.

## Los tres botones, sus guardas y la puerta de restablecer

Los botones, en el orden de la hoja:

| Hueco | Glifo | Clase | `disabled` cuando |
| --- | --- | --- | --- |
| Alejar | `zoom-out` de lucide a 14px | `hk-zoom-btn` | `!canZoomOut` |
| Lectura | — | `hk-zoom-label` | (no es un control) |
| Acercar | `zoom-in` de lucide a 14px | `hk-zoom-btn` | `!canZoomIn` |
| Restablecer | `rotate-ccw` de lucide a 14px | `hk-zoom-btn hk-zoom-reset-btn` | nunca: o se renderiza o falta |

`isZoomed` hace doble trabajo: es una mitad de la puerta del componente de arriba **y** la puerta de renderizado propia del botón de restablecer. Los dos botones de paso existen siempre mientras el conjunto exista; están deshabilitados en lugar de retirados, así que el conjunto conserva su ancho y el usuario ve que se ha llegado a un límite en lugar de ver un botón desaparecer. El botón de restablecer se separa de los de paso con un borde de inicio en línea, y por eso el orden alejar → etiqueta → acercar → restablecer es fijo y no una preferencia de estilización.

```hikari tsx
import { HkZoomToolbar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = {
  position: "relative",
  height: "128px",
  background: "#111418",
  borderRadius: "8px",
  display: "grid",
  gap: "8px",
  alignContent: "start",
};

export default () => (
  <div style={frame}>
    <HkZoomToolbar zoom={4} canZoomIn={false} canZoomOut={true} isZoomed={true} />
    <HkZoomToolbar zoom={0.25} canZoomIn={true} canZoomOut={false} isZoomed={false} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:128px;background:#111418;border-radius:8px;display:grid;gap:8px;align-content:start",
        ZoomToolbar {
            zoom: 4.0,
            can_zoom_in: false,
            can_zoom_out: true,
            is_zoomed: true,
        }
        ZoomToolbar {
            zoom: 0.25,
            can_zoom_in: true,
            can_zoom_out: false,
            is_zoomed: false,
        }
    }
}
```

El primer conjunto está en su techo: acercar en gris, restablecer presente. El segundo está en su suelo: no está ampliado pero aún puede alejar, así que el conjunto se renderiza con alejar en gris y **ningún botón de restablecer**. Note que los dos conjuntos están posicionados absolutamente en el mismo marco, así que en la vista previa se solapan; es el posicionamiento de la hoja, no un fallo de apilamiento.

## Redondeo de la etiqueta y el caso no finito

Vue redondea con `Math.round(zoom * 100)`, que es medio **hacia arriba** hacia +∞: `1.005` lee `101%`, `0.995` lee `100%`, y `-0.004` lee `0%` —JavaScript nunca imprime `-0`—. El espejo de Rust reproduce eso con su propio `js_round` en lugar de `f64::round` (que envía los empates lejos de cero y discreparía exactamente en `x.5`), y añade un caso que Vue no resuelve: un `zoom` no finito (un `NaN` de un cálculo de cámara fallido) resuelve a `0` en el espejo, donde JavaScript imprimiría `NaN%`. Todo otro valor se renderiza idéntico byte a byte.

El espejo también lleva las mismas claves de i18n para sus tres `aria-label`s (`components.hk.zoomToolbar.zoomOut` / `.zoomIn` / `.reset`, con los literales ingleses como reservas); Vue lee `hikari::zoomToolbar.*` con las mismas reservas, así que el DOM en inglés es idéntico en ambos lados.

```hikari rust
rsx! {
    div { style: "position:relative;height:120px;background:#111418;border-radius:8px",
        ZoomToolbar {
            zoom: 1.005,
            can_zoom_in: true,
            can_zoom_out: true,
            is_zoomed: true,
        }
    }
}
```

```hikari tsx
import { HkZoomToolbar } from "@celestia-island/hikari";

export default () => (
  <div style={{ position: "relative", height: "120px", background: "#111418", borderRadius: "8px" }}>
    <HkZoomToolbar zoom={1.005} canZoomIn canZoomOut isZoomed />
  </div>
);
```

## Interacción

Ambas formas no tienen estado: cada pulsación emite una intención y no escribe nada de vuelta. No hay `update:zoom`: un host que ignore un evento ve la etiqueta quedarse quieta mientras la cámara se mueve, así que cablear las intenciones es obligatorio, no opcional.

Los eventos de Vue son `zoomIn`, `zoomOut` y `reset`, todos sin carga. Se espera que el host mueva su propia escala, recalcule `canZoomIn` / `canZoomOut` / `isZoomed` a partir de ella, y las devuelva hacia abajo. Como las guardas son props, un host que olvide recalcularlas deja botones vivos que no hacen nada o muertos que deberían funcionar: el componente nunca deriva las guardas él mismo.

```hikari tsx
import { HkZoomToolbar } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "96px", background: "#111418", borderRadius: "8px" };
const step = 1.25;
const zoom = ref(1);

export default () => {
  const apply = (next: number) => {
    zoom.value = Math.min(4, Math.max(0.25, Math.round(next * 100) / 100));
  };
  return (
    <div style={frame}>
      <HkZoomToolbar
        zoom={zoom.value}
        canZoomIn={zoom.value < 4}
        canZoomOut={zoom.value > 0.25}
        isZoomed={zoom.value !== 1}
        onZoomIn={() => apply(zoom.value * step)}
        onZoomOut={() => apply(zoom.value / step)}
        onReset={() => apply(1)}
      />
    </div>
  );
};
```

Aquí no hay fence de Rust a propósito: el único estado del espejo son las props, así que la instantánea del ejemplo interactivo sería el mismo fotograma fijo que la primera sección. Un host de Rust escribe las intenciones él mismo: lee la nueva escala de un evento, vuelve a derivar las tres guardas y las devuelve como `zoom` / `can_zoom_in` / `can_zoom_out` / `is_zoomed`.

La vía táctil son los mismos tres botones: no hay gesto en la barra misma, ni doble toque, ni pulsación larga. La rueda y el pellizco pertenecen al visor de debajo, y por eso la barra no lleva ningún manejador de gestos.

## Rust: una cámara controlada, y lo que el espejo deja fuera

El espejo es una función pura de sus props. `zoom` vale `1.0` por defecto (Vue lo marca obligatorio; una prop de Rust debe ser construible con `Default`), las tres guardas valen `false` por defecto, y las tres intenciones son `on_zoom_in` / `on_zoom_out` / `on_reset` de tipo `Option<EventHandler<MouseEvent>>`. Los botones son el `Button` espejado con `variant: ghost, size: sm`, exactamente como Vue renderiza `HButton`: la regla `.hk-zoom-btn.hk-btn` de la hoja solo casa cuando las dos familias de clases aterrizan en un mismo elemento, así que unos elementos de botón hechos a mano perderían el dimensionado de 24×24.

Los deltas que documenta la cabecera del código fuente:

- **Sin control de ajuste.** La fuente canónica tiene exactamente tres intenciones (alejar / acercar / restablecer). No hay ningún botón «fit» ni escalera aquí: el nivel de zoom pertenece al visor que alimenta `zoom`, y la única matemática de nivel del componente es la etiqueta de porcentaje. Las escaleras de ±5% / ±15% viven en la familia de minimapas, no aquí.
- **Los glifos son marcado estático de confianza.** El espejo monta los datos de camino de lucide mediante `dangerous_inner_html` en su propio host `display:contents` (un hijo `svg {}` de `rsx!` se crearía en el espacio de nombres HTML y nunca se pintaría). Cada envoltorio lleva el propio `class="lucide lucide-{name}-icon lucide-{name}"` de lucide más `aria-hidden="true"`, así que el `aria-label` del botón sigue siendo el nombre accesible en ambas formas.
- **Las etiquetas vienen de claves de i18n.** El espejo lee `components.hk.zoomToolbar.*` donde Vue codifica los literales ingleses en su función de renderizado; las reservas son las mismas palabras, así que el DOM en inglés es idéntico y solo una compilación localizada difiere.
- **`zoom` tiene un valor predeterminado.** La marca `required` de Vue no tiene equivalente en Rust en una estructura de props construible con `Default`, así que un `zoom` omitido renderiza `100%` en lugar de fallar la compilación.

Una consecuencia de ese último punto aparece en la propia instantánea: `zoom` es la única prop que difiere entre las dos formas en el sitio de llamada de una manera que cambia píxeles **cuando se omite**, y las guardas son lo que condicionan los botones, así que pase siempre las cuatro explícitamente y las dos vistas previas coinciden.

Las instantáneas nunca ejecutan un manejador de eventos, así que el lado de Rust de todos los ejemplos de arriba es un fotograma fijo: los botones llevan su atributo `disabled` o falta el botón de restablecer, y nada puede pulsarse.

*Nota de instantánea de Rust:* la tarjeta muestra el HTML estático que emite el espejo, atributo por atributo lo que Vue renderiza antes de la interactividad, no un widget vivo.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `zoom` | `Number` | — | ✓ |
| `canZoomIn` | `Boolean` | — | ✓ |
| `canZoomOut` | `Boolean` | — | ✓ |
| `isZoomed` | `Boolean` | — | ✓ |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `zoomIn` | — |
| `zoomOut` | — |
| `reset` | — |

### Rust

**Propiedades** — `ZoomToolbar`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `zoom` | `f64` | `1.0` | The viewer's zoom SCALE (Vue: `zoom`, required there; `1.0` here because Rust props need a `Default`). |
| `can_zoom_in` | `bool` | `false` | Gate for the zoom-in button (Vue: `canZoomIn`, required). |
| `can_zoom_out` | `bool` | `false` | Gate for the zoom-out button AND half of the component gate (Vue: `canZoomOut`, required). |
| `is_zoomed` | `bool` | `false` | Half of the component gate and the reset button's render gate (Vue: `isZoomed`, required). |
| `on_zoom_in` | `Option<EventHandler<MouseEvent>>` | `None` | Zoom-in intent (Vue: `emit("zoomIn")`). |
| `on_zoom_out` | `Option<EventHandler<MouseEvent>>` | `None` | Zoom-out intent (Vue: `emit("zoomOut")`). |
| `on_reset` | `Option<EventHandler<MouseEvent>>` | `None` | Reset intent (Vue: `emit("reset")`). |

<!-- api:end -->

## Accesibilidad

- El nombre accesible de cada botón es su `aria-label` —«Zoom out», «Zoom in», «Reset zoom»— y los glifos son decoración `aria-hidden`. Nada se anuncia desde el glifo, así que las etiquetas son todo el contrato.
- La lectura de porcentaje es un span simple con `user-select: none`. No es un `role="status"` y no se anuncia sola: un host que quiera que se diga el nuevo nivel tiene que anunciarlo, porque una lectura que cambia en silencio es invisible para un lector de pantalla.
- `disabled` retira un botón de paso del orden de Tab solo durante el límite: es un botón deshabilitado nativo, así que el navegador gestiona la pérdida de foco; el botón de restablecer nunca está deshabilitado, falta, que es la forma correcta de «no hay nada que restablecer».
- El conjunto es `position: absolute` y no lleva rol propio: no es un referente de barra de herramientas, así que no aparece en la lista de referentes. Póngalo dentro del etiquetado propio del visor cuando el visor deba poder navegarse como grupo.
- Contraste: la lectura usa el token de tinta atenuada sobre una superficie al 85% de opacidad con un desenfoque de fondo. Sobre una fotografía ajetreada el desenfoque es lo que la mantiene legible; un host que quite el filtro de fondo (un navegador sin soporte) obtiene tinta atenuada simple sobre un panel semitransparente.

## Componentes relacionados

- [ZoomControls](./zoom-controls.md) — el antiguo conjunto de zoom, reflejado en ambas mitades (`HkZoomControls` / `ZoomControls`), con su propia señal y familia de tokens; prefiera este componente para superficies nuevas.
