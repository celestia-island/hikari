---
title: Flotante de depuración
icon: wrench
component:
  layer: layer3
  group: window-desktop
  order: 470
  vue: HkDebugFloat
---

# DebugFloat Flotante de depuración

`HkDebugFloat` es el hogar aguas arriba e independiente del panel para las lecturas de depuración —FPS, contadores de tics, estadísticas de caché— que de otro modo se filtran en el cromo de producto. Es una ventana fija a la ventana que un host monta **una vez** y alimenta con contenido arbitrario a través del slot predeterminado, teletransportada directamente a `<body>`.

Ese destino del teletransporte es deliberado: la ventana va a `document.body`, **no** a `#hk-overlay-root`. Una superposición de depuración no es un popup funcional: no debe unirse a las bandas del gestor de popups, al bloqueo de desplazamiento ni al espacio de apilamiento acotado; así que se pinta en `--hk-z-debug-float` (predeterminado 80000), por encima de todo peldaño de cromo de contenido y estrictamente por debajo de la raíz de superposición en 90000. Todo modal, toast e información sobre herramientas que abra un usuario sigue ganándole.

- **DebugFloat es solo de Vue.** No hay réplica de Rust: `packages/components/src` no incluye ningún `#[component] DebugFloat` y el prelude no tiene ningún `DebugFloatProps`. Un host wasip2 que quiera un HUD de depuración construye su propio panel fijo: todo el propósito del componente es comportamiento de puntero y ventana (arrastrar, cesión al hover, paso de clics) que una instantánea del lado del servidor no puede expresar.
- Un popup **funcional** que deba llevar rol, una ruta de navegación y un bloqueo de desplazamiento es `Popover` / `Modal`; esos pertenecen a `#hk-overlay-root`.
- Un dock sobre una página o un lienzo que forma parte del cromo de producto es `DockBar`; una lectura de depuración debe poder desaparecer del todo.
- Los registros de formato largo pertenecen a [LogWindow](./log-window.md); esta ventana es para un puñado de cifras en vivo.

## Importación

```tsx
import { HkDebugFloat, type HkDebugFloatCorner, type HkDebugFloatSection } from "@celestia-island/hikari";
```

El barrel exporta el componente como `HkDebugFloat` más los tres tipos que consume: `HkDebugFloatCorner` (la esquina de anclaje), `HkDebugFloatSection` (`{ key, label }`) y `HkDebugFloatPersisted` (el registro de localStorage). No hay fila `rust` en esta página porque no hay nada que importar en el lado de Rust.

## Cromo, esquinas y ancho

`chrome` elige la piel de la ventana. `"header"` (el predeterminado) es la barra de título clásica: un asa de arrastre con un span de título y, salvo `closable={false}`, una × de cerrar. `"none"` es un HUD desnudo: sin barra de título, todo el cuerpo es el asa de arrastre, y el control de cerrar más los chips de sección se trasladan a una superposición revelada al hover fijada a la esquina de la ventana.

`position` ancla la ventana a una esquina de la ventana del navegador (`bottom-right` por defecto) con `offset` px de aire, y `width` es o un número de px (predeterminado 280) o la cadena `"auto"`, que dimensiona la ventana a su contenido mediante `max-content` con una guarda de ventana para que las líneas monoespaciadas largas —cadenas de adaptador de GPU, listas de percentiles completas— nunca se recorten por el asiento.

```hikari tsx
import { HkDebugFloat } from "@celestia-island/hikari";

export default () => (
  <HkDebugFloat title="DEBUG" position="top-left">
    <p>60 FPS</p>
  </HkDebugFloat>
);
```

La ventana se teletransporta a `<body>`, así que la vista previa la muestra fijada a la esquina de la ventana del *marco de vista previa* en lugar de en línea en la tarjeta: eso es el componente funcionando como se diseñó, no un fallo de disposición. Ciérrela y desaparece junto con su registro persistente si se definió un `persistKey`.

## Cesión al hover, arrastre y el bloqueo de paso de clics

Pasar por encima de la ventana la funde a `hoverOpacity` (predeterminado 0.45, una transición solo de opacidad de unos 150ms) para que la página de debajo siga legible; salir restaura la opacidad completa. Mientras se arrastra se queda opaca: fundirse a mitad de agarre ocultaría lo que la mano sostiene. El fundido vive en la tarjeta interior `[data-el="fade"]`, no en la raíz, así que el cromo de hover fuera de ese subárbol sigue legible mientras el contenido se atenúa.

El arrastre captura el puntero y se fija a la ventana (`clampDebugFloatPosition`), y las pulsaciones sobre `button`, `a`, `input`, `select` o `textarea` nunca inician un arrastre. Una posición agarrada persiste en el estilo propio de la ventana y anula por completo el anclaje de esquina.

`interactive={false}` es el bloqueo de paso de clics: la ventana suspende **todos** sus propios recursos de puntero (cesión al hover, arrastre, cerrar, revelado de superposición) y pinta `pointer-events: none`, así que los punteros caen a la página que mide. Un subárbol que el host marque con `data-hk-debug-float-pointer` conserva `pointer-events: auto`, y es así como exactamente un control de desbloqueo sigue en vivo dentro de un HUD bloqueado.

```hikari tsx
import { HkDebugFloat } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkDebugFloat open chrome="none" position="bottom-left" width="auto">
      <p>tick 120,418 · cache 92%</p>
      <p>
        <button type="button" data-hk-debug-float-pointer="">Pin</button>
      </p>
    </HkDebugFloat>
  </div>
);
```

El HUD sin cabecera de arriba muestra las dos mitades del idioma del bloqueo: la ventana misma es un cuerpo desnudo (sin barra de título, arrastrar desde cualquier parte), y el único `<button>` marcado con `data-hk-debug-float-pointer` es el control que sigue siendo clicable cuando un host cambie después `interactive` a falso desde su propio estado. `width="auto"` dimensiona el asiento a la línea más larga.

## Secciones, persistencia y el cierre

Pasar `sections` (`{ key, label }[]`) cambia el cuerpo del slot predeterminado a un slot por sección con la misma clave, y da a cada sección un chip de alternancia en el cromo de hover con `aria-pressed`. Una sección cuyo slot falta no renderiza nada en absoluto —ni un envoltorio vacío—, así que la lista de chips y la lista renderizada pueden diferir. La visibilidad es controlable mediante `visibleSections` (la lista de claves **visibles**) más `update:visibleSections`; sin control, el estado interno se sigue como las claves **ocultas**, y alternar lo reescribe en orden de sección para que la persistencia siga siendo determinista.

Con un `persistKey`, el estado abierto, la posición arrastrada y las secciones ocultas van y vuelven por `localStorage` bajo `hk-debug-float:<persistKey>` y se restauran al remontar. El registro persistido guarda las claves ocultas precisamente para que una sección añadida después a `sections` esté visible por defecto. `open` admite `v-model:open`; cuando se usa `defaultOpen`, gana el valor persistido.

```hikari tsx
import { HkDebugFloat, type HkDebugFloatSection } from "@celestia-island/hikari";
import { ref } from "vue";

const sections: HkDebugFloatSection[] = [
  { key: "perf", label: "Perf" },
  { key: "cache", label: "Cache" },
];
const visible = ref(["perf"]);

export default () => (
  <HkDebugFloat
    title="DEBUG"
    sections={sections}
    v-model:visibleSections={visible.value}
    persistKey="docs-example"
  >
    {{
      perf: () => <p>60 FPS · 8.3 ms</p>,
      cache: () => <p>92% hit · 1,204 entries</p>,
    }}
  </HkDebugFloat>
);
```

Aquí `visibleSections` es controlada y empieza como `["perf"]`, así que solo el chip Perf está pulsado y solo se pinta su slot; pulsar «Cache» emite la siguiente lista derivada en lugar de mutar la prop. Quite el `v-model` y las mismas alternancias persisten bajo `hk-debug-float:docs-example`.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `open` | `Boolean` | `undefined` | — |
| `title` | `String` | `undefined` | — |
| `chrome` | <code>String as PropType&lt;"header" &#124; "none"&gt;</code> | `"header"` | — |
| `position` | `String as PropType<HkDebugFloatCorner>` | `"bottom-right"` | — |
| `offset` | `Number` | `16` | — |
| `width` | <code>[Number, String] as PropType&lt;number &#124; "auto"&gt;</code> | `280` | — |
| `hoverOpacity` | `Number` | `0.45` | — |
| `closable` | `Boolean` | `true` | — |
| `interactive` | `Boolean` | `true` | — |
| `defaultOpen` | `Boolean` | `true` | — |
| `persistKey` | `String` | `undefined` | — |
| `sections` | `Array as PropType<HkDebugFloatSection[]>` | `undefined` | — |
| `visibleSections` | `Array as PropType<string[]>` | `undefined` | — |
| `zIndex` | `Number` | `HK_DEBUG_FLOAT_DOCUMENT_Z` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:open` | `boolean` |
| `update:visibleSections` | `string[]` |

<!-- api:end -->

## Accesibilidad

- La ventana es un `role="group"` nombrado por `aria-label`, que es la prop `title` o el valor de reserva localizado «DEBUG». La guarda está en `aria-label`, no en el rol: un `title` vacío deja igualmente `role="group"` en el elemento, así que la ventana pasa a ser un **grupo sin nombre**. Un grupo no es un referente y no añade parada de tabulación, así que el coste práctico es pequeño, pero pase un título de todos modos; «DEBUG» es un buen valor predeterminado y un nombre vacío nunca es mejor.
- Los chips de sección son elementos `<button type="button">` reales con `aria-pressed={on}`; el estado pulsado *no* se escribe además en el texto, así que la tecnología de asistencia informa de «Perf, toggle button, pressed» y un host no necesita duplicar el estado en la etiqueta.
- El control de cerrar es un `HIconButton` cuyo único nombre es `aria-label` de la clave de i18n `hikari::alert.close` («Close»), y el glifo es `aria-hidden`. Tanto el cierre con cabecera como el sin cabecera comparten ese nombre, así que nunca aparecen dos cierres a la vez ni chocan.
- El cromo de hover —los chips de sección y el cierre sin cabecera— se revela al pasar por encima, al arrastrar y al **focus-within del teclado**. Ese último caso es lo que mantiene el HUD sin cabecera alcanzable sin puntero: tabular dentro de la ventana levanta la superposición, y los controles de dentro pasan a ser visibles y enfocables.
- La tarjeta misma no es una región de desplazamiento, ni un referente, ni una región viva. Una cifra que cambia (un contador de tics) solo se anuncia si el host la marca; el componente no añade ningún `aria-live` en ninguna parte.
- El arrastre es solo de puntero. La ventana no expone ningún movimiento ni redimensionado por teclado, y una posición persistida significa que los usuarios de teclado empiezan donde el último arrastre de puntero la dejó: un host que publique un HUD de depuración como superficie de primera clase debería ofrecer también un control de reinicio o de «volver a la esquina» dentro del cuerpo.
- Con `interactive={false}` toda la ventana sale del alcance del puntero, pero no del teclado: el subárbol marcado con `data-hk-debug-float-pointer` sigue siendo tabulable. Esa es la vía de desbloqueo prevista, y es por lo que el marcador de bloqueo pertenece a un control real y no a un envoltorio.

## Componentes relacionados

- [LogWindow](./log-window.md) — el visor de registros con pestañas, cuando los datos de depuración crecen más allá de un puñado de cifras en vivo hacia líneas añadidas.
