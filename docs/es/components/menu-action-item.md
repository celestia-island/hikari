---
title: Elemento de acción de menú
icon: square-mouse-pointer
component:
  layer: layer2
  group: menus-tabs
  order: 60
  vue: HkMenuActionItem
---

# MenuActionItem Elemento de acción de menú

`HkMenuActionItem` es una fila seleccionable de un menú: un `<button type="button" role="menuitem">` que contiene una celda de icono inicial opcional, una etiqueta y un sufijo final opcional. Se renderiza como un botón desnudo sin envoltorio de lista propio, así que funciona dentro de cualquier host de menú —un popover, el pie de un cajón, una lista de menú hecha a mano— y todo atributo que se le ponga (un `class`, un `ref`, un `aria-*`) cae al elemento button.

- Sus métricas no son propias: la fila es una adoptante de la gramática unificada del elemento de menú de la biblioteca (altura de fila, celda de icono, lavado de hover, cara activa, tinte de peligro, atenuación de deshabilitado, anillo de foco interior), así que un menú construido con estas filas se alinea con las opciones del select y las demás familias de fila que lo rodean.
- Una tirada de filas bajo una pequeña leyenda es [MenuSection](./menu-section.md); la fila de avatar y nombre sobre un menú de usuario es [MenuIdentityItem](./menu-identity-item.md). Las tres comparten un relleno para que un menú se lea como una sola lista.
- Una fila de navegación que pueda ser un `<a>` o un grupo de acordeón es [NavItem](./nav-item.md), y una banda de navegación entera es [NavSidebar](./nav-sidebar.md). Esta fila es siempre un botón, nunca enlaza a ningún sitio por sí misma, y no construye un menú: informa de la pulsación y deja el resto a su host.

## Importación

```tsx
import { HkMenuActionItem } from "@celestia-island/hikari";
```

El componente se exporta como `HkMenuActionItem` y con el alias corto `HMenuActionItem`. No hay espejo de Rust de esta fila: el código de menú del crate es `Menu`, `MenuPanel` y `MenuItem`, ninguno de los cuales es este componente, así que esta página es solo de Vue.

`role="menuitem"` va en todas las filas incondicionalmente, pero el componente no construye ningún menú a su alrededor: sin contenedor `role="menu"`, sin `tabindex` móvil, sin manejo de teclas de flecha. Eso pertenece al host: el contrato de teclado y de lector de pantalla de un menú viene del contenedor, no de una fila.

## Iconos, etiqueta y el slot de sufijo

`icon` es un *nodo* inicial, no un nombre del registro: pase un elemento de glifo (por ejemplo `iconByName("Camera")`, o un componente lucide que importe usted) y la fila lo envuelve en la celda de icono fija de 16px de la gramática. Cualquier tamaño de glifo se centra por lo tanto en una sola columna, y los estados de la fila lo tiñen con la tinta propia de la fila: rojo en una fila de peligro. La prop se tipa de forma laxa (`Object`) a propósito, para que un host que construya sobre una copia distinta de Vue que la de hikari nunca choque con errores de identidad de tipos de VNode.

`label` es obligatoria y es el texto de la fila; la hoja de estilos la recorta con puntos suspensivos en lugar de ensanchar la fila. `suffix` es un slot renderizado tras la etiqueta —un recuento, una pista de teclado, una marca de verificación— y es contenido suyo: el componente no le añade estilo, así que dele una tinta atenuada si debe leerse como secundario.

```hikari tsx
import { HkMenuActionItem, iconByName } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", width: "240px" };
const hint: CSSProperties = { color: "#8a929e", font: "inherit" };

export default {
  setup() {
    return () => (
      <div style={list}>
        <HkMenuActionItem label="Take a screenshot" icon={iconByName("Camera")} />
        <HkMenuActionItem label="Copy link" icon={iconByName("Copy")} />
        <HkMenuActionItem
          label="Rename"
          v-slots={{
            suffix: () => <span style={hint}>⇧R</span>,
          }}
        />
      </div>
    );
  },
};
```

## Estados: activo, peligro, deshabilitado

La fila posee tres props de estado, todas visuales:

- `active` marca la fila actual: la cara activa de la gramática: un lavado primario tenue, un borde fuerte, texto primario y una etiqueta más gruesa. Es una cara de «usted está aquí» para una lista que elige una fila; no es una alternancia y la fila no puede pulsarse para volver a desactivarse.
- `danger` tiñe la fila para acciones destructivas (cerrar sesión, eliminar). Escribe tanto `data-danger` (el gancho de estado de la gramática — el que las hojas de estilo pintan de verdad) como la clase heredada `hk-menu-action-item--danger` — el tsx sigue emitiéndola, conservada solo por compatibilidad, y ninguna hoja de estilo la usa (declarado en la cabecera de `HkMenuActionItem.scss`) —, y el lavado de hover se vuelve rojo con ella.
- `disabled` escribe el atributo nativo `disabled`, así que la fila se atenúa al 45%, ignora la pulsación y sale del orden de tabulación.

Sin ninguno de ellos la fila es la cara en reposo. Al pasar el puntero por encima toma el lavado primario sutil de la gramática y un borde medio, salvo que esté activa, que gana sobre el hover, o deshabilitada, que sale del lavado por completo. Dentro de una hoja inferior o del cuerpo de un modal móvil, la misma clase se registra en la gramática de contexto de hoja, así que la fila se ensancha a la geometría táctil (44px de alto mínimo, una celda de icono de 20px) sin ninguna consulta de medios propia.

```hikari tsx
import { HkMenuActionItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", width: "240px" };

export default {
  setup() {
    return () => (
      <div style={list} role="menu" aria-label="Workspace">
        <HkMenuActionItem label="Overview" active />
        <HkMenuActionItem label="Connections" />
        <HkMenuActionItem label="Log out" danger />
        <HkMenuActionItem label="Delete workspace" danger disabled />
      </div>
    );
  },
};
```

## Interacción

Una pulsación emite un único evento `click` que transporta el `MouseEvent` original. El componente no guarda estado ni navega a ningún sitio, y una fila deshabilitada nunca emite porque el botón nativo se traga la pulsación antes de que corra el manejador.

El comportamiento de teclado es el del propio botón: Tab llega a la fila (salvo que esté deshabilitada), Enter o Espacio la pulsan, y `:focus-visible` dibuja el anillo de foco de 2px de la gramática con 2px de interior para que se quede dentro de la caja de la fila. Las teclas de movimiento de menú —flechas, Inicio/Fin, búsqueda por tecleo— no se implementan aquí; un host de menú que las necesite tiene que mover el foco entre filas él mismo.

```hikari tsx
import { HkMenuActionItem } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", width: "240px" };
const column: CSSProperties = { display: "grid", gap: "12px" };
const note: CSSProperties = { margin: "0", font: "inherit", color: "#5b6472" };

export default {
  setup() {
    const picked = ref("Copy link");

    return () => (
      <div style={column}>
        <div style={list} role="menu" aria-label="Row actions">
          {["Copy link", "Move to folder", "Archive"].map((label) => (
            <HkMenuActionItem
              key={label}
              label={label}
              active={picked.value === label}
              onClick={() => {
                picked.value = label;
              }}
            />
          ))}
        </div>
        <p style={note}>Last pressed: {picked.value}</p>
      </div>
    );
  },
};
```

La fila se marca a sí misma como activa solo porque el host compara la etiqueta pulsada con la actual: pulsar no alterna nada en la fila.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `icon` | `Object` | `undefined` | — |
| `label` | `String` | — | ✓ |
| `danger` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `active` | `Boolean` | `false` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `click` | `MouseEvent` |

<!-- api:end -->

## Accesibilidad

- La fila es un `<button type="button">` real, así que es enfocable, se pulsa con Enter o Espacio, y se anuncia como botón. Su nombre accesible es el texto de la etiqueta más lo que contenga el slot de sufijo: un recuento leído tras la etiqueta («Share shift S») es normal, un glifo `aria-hidden` no aporta nada.
- `role="menuitem"` promete un menú que el componente no crea. Dentro de un contenedor `role="menu"` se espera llegar a un menuitem con las teclas de flecha, con el contenedor gestionando el foco; esta fila lo deja al host. Fuera de tal contenedor el rol se anuncia igualmente, así que la fila se lee como un elemento de menú en un grupo sin semántica de menú, y por eso todos los ejemplos de aquí ponen las filas en una lista `role="menu"` con nombre.
- `active` es solo visual. La fila no escribe ningún `aria-current`, `aria-selected` ni `aria-pressed`, así que la tecnología de asistencia no puede distinguir la fila actual de las demás; cuando importe, nombre el estado en la etiqueta o marque la fila desde el lado del host.
- `danger` es un color, no una palabra. La intención destructiva solo llega a la tecnología de asistencia por la etiqueta, así que la etiqueta tiene que decir qué ocurre («Delete workspace», no «Delete»).
- `disabled` usa el atributo nativo, así que la fila sale del orden de tabulación y se anuncia como no disponible. Una fila deshabilitada es inalcanzable en lugar de un error que el usuario pueda intentar.
- El anillo de foco se dibuja dentro de la fila (`outline-offset: -2px`), así que sigue visible cuando la fila queda a ras contra un contenedor con recorte.

## Componentes relacionados

- [MenuIdentityItem](./menu-identity-item.md) — la fila de avatar y nombre sobre estas filas de acción, con el mismo relleno.
- [MenuSection](./menu-section.md) — la tirada con leyenda de `role="group"` en la que suele vivir esta fila.
- [NavItem](./nav-item.md) — la fila de navegación, con sus formas de ancla y acordeón, cuando una fila tiene que enlazar a algún sitio.
- [NavSidebar](./nav-sidebar.md) — una banda de filas de navegación ya hecha, cuando la lista es una barra lateral de aplicación en lugar de un menú.
