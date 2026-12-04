---
title: Card List Lista de tarjetas
icon: layout-list
component:
  layer: layer2
  group: tables-lists
  order: 30
  vue: HkCardList
  rust: CardList
---

# Card List Lista de tarjetas

`HkCardList` es la lista estándar de línea fina: una tarjeta sin relleno cuyo cuerpo es una columna `role="list"` de filas separadas por líneas finas. Cada fila es un `HkListRow`: un chip de icono tintado por tono opcional, una columna principal (título, subtítulo, contenido libre) y un carril final para insignias, conmutadores o controles. Existe porque esa anatomía se había copiado y pegado en diez vistas de consola antes de convertirse en componente: una superficie con borde, filas a `px-4 py-3` con una canaleta de 12px y una línea fina entre ellas.

- Cuando los registros *sean* una cuadrícula —columnas con anchos, ordenación, selección, acciones masivas— use [HkTable](./table.md); una fila de lista no tiene columnas ni cabecera.
- Cuando las filas necesiten un editor y una línea de validación por fila, use [HkEditableTable](./editable-table.md).
- Una lista de registros con un icono, un título y un estado final es exactamente el trabajo de este componente; para una sección con título que contenga una lista así, póngala en una [HkSectionCard](./section-card.md).

## Importación

```tsx
import { HkCardList, HkListRow, type HkListRowAction, type HkListRowActionsMode } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CardList, ListRow, MdiIcon, StatTone
use hikari_components::prelude::*; // CardListProps, ListRowProps, rsx!, VNode
```

La forma en Rust son dos funciones simples, `CardList(CardListProps { … })` y `ListRow(ListRowProps { … })`. `CardList` envuelve sus hijos en una `Card` con `padded: false`, exactamente como Vue; la diferencia es cómo decide si hay filas en absoluto, que es el tema de la segunda sección.

## Filas: icono, título, subtítulo y el carril final

`HkListRow` es la forma de fila: `icon` (renderizado como `HkIconChip`), `iconTone` (`primary` por defecto, la paleta de `HkStatCard`), `title`, `subtitle`, el slot predeterminado para cualquier otra cosa de la columna principal, y un slot `trailing` fijado al borde derecho para insignias, conmutadores o un botón pequeño. Toda pieza es opcional: una fila con solo un título es legítima, y una fila con solo un slot predeterminado es el caso de forma libre.

La fila es un **elemento de lista, no un botón**. Defina `clickable` cuando toda la fila perfore: eso añade `tabindex="0"`, la clase `hk-list-row-clickable` (contrato de cursor, foco y hover) y un emit `click` que se dispara con un clic de puntero *y* con Enter / Espacio mientras la fila misma tiene el foco: las teclas que provienen de un hijo enfocable se dejan en paz. En la forma de Vue, los clics dentro del carril final se detienen en su envoltorio, así que un conmutador o un botón de borrar de ese carril posee su pulsación y nunca dispara dos veces el perforado de la fila; el espejo de Rust envuelve también el carril (`div.hk-list-row-trailing`, estilizado en la hoja de la lista de tarjetas), pero ese envoltorio no lleva detenedor de clics: una pulsación final sigue burbujeando hasta el manejador de la fila y dispararía también el perforado, donde la forma de Vue la detiene en el envoltorio. [ListRow](./list-row.md) registra la misma división.

```hikari tsx
import { HkCardList, HkListRow, HkBadge } from "@celestia-island/hikari";
import { AlertTriangle, Database, Server } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "440px" };

export default () => (
  <div style={frame}>
    <HkCardList>
      <HkListRow
        icon={Server}
        title="edge-proxy"
        subtitle="eu-west-1 · 3 replicas"
        v-slots={{ trailing: () => <HkBadge variant="default">healthy</HkBadge> }}
      />
      <HkListRow
        icon={Database}
        title="billing-db"
        subtitle="eu-central-1 · primary"
        v-slots={{ trailing: () => <HkBadge variant="success">synced</HkBadge> }}
      />
      <HkListRow
        icon={AlertTriangle}
        iconTone="warning"
        title="audit-archive"
        subtitle="us-east-1 · read-only replica"
      />
    </HkCardList>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:440px",
        CardList {
            has_rows: true,
            ListRow {
                icon: Some(MdiIcon::CubeOutline),
                title: Some("edge-proxy".to_string()),
                subtitle: Some("eu-west-1 · 3 replicas".to_string()),
                children: empty_vnode(),
            }
            ListRow {
                icon: Some(MdiIcon::Package),
                title: Some("billing-db".to_string()),
                subtitle: Some("eu-central-1 · primary".to_string()),
                children: empty_vnode(),
            }
            ListRow {
                icon: Some(MdiIcon::Layers),
                title: Some("audit-archive".to_string()),
                subtitle: Some("us-east-1 · read-only replica".to_string()),
                children: empty_vnode(),
            }
        }
    }
}
```

Los glifos difieren a propósito: el lado de Vue tiene todo el conjunto lucide (`Server`, `Database`), mientras `MdiIcon` es un enum fijo sin glifo de base de datos ni de escudo, así que se usan los sustitutos publicados más cercanos (`CubeOutline`, `Package`, `Layers`): la misma lista, tres pictogramas distintos. Dos notas estructurales para el espejo. Primera, `has_rows` es una marca explícita: un `Element` de Rust siempre está presente, así que la sonda «¿el slot predeterminado renderizó algo?» que corre Vue no puede existir: pase `has_rows: true` siempre que pase filas, o la lista renderiza la rama vacía. Segunda, el `ListRow` del espejo **requiere** `children` (no tiene valor predeterminado), y `empty_vnode()` —el nodo de texto vacío del prelude— es como se escribe el slot predeterminado vacío (`rsx! {}` no tiene ni elemento ni expresión entre llaves, y la macro lo rechaza con `Expected element, braced expression, or control flow`); `trailing` es un slot `Some(rsx! { … })` que este ejemplo omite, y por eso la tarjeta de Rust no muestra insignias mientras la tarjeta TSX sí.

## El estado vacío, y qué cuenta como «ninguna fila»

La rama vacía es el punto para el que la prop de Vue no tiene equivalente: el componente inspecciona los vnodes **renderizados** del slot predeterminado, no la función del slot, y trata un marcador de comentario, un array de hijos vacío o un fragmento de entradas falsas como *nada renderizado*. Eso es lo que hace funcionar el idioma canónico: `<HkListRow v-for="row in rows">` sobre un array vacío y filas `v-if` se leen ambos como vacíos, así que la lista colapsa al carril vacío en lugar de mostrar una tarjeta con borde y vacía.

El slot vacío sustituye **toda la superficie de la lista** (sin envoltorio `role="list"`, sin líneas finas); sin un slot `empty` y sin filas, el cuerpo está simplemente vacío dentro de la tarjeta. La lista está dentro de una tarjeta sin relleno en cualquier caso, así que un carril de estado vacío aporta su propio sangrado.

`total` es el denominador del progreso de desplazamiento: se reenvía al [HkScrollProgressDock](./scroll-progress-dock.md) habilitado más cercano, y omitirlo hace que el dock cuente las filas del DOM entregadas, correcto para una lista entregada por completo, y que se quede corto en una con ventana.

```hikari tsx
import { HkCardList, HkListRow, HkEmptyState } from "@celestia-island/hikari";
import { Server } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "440px" };
const servers = ref<{ id: string; name: string; region: string }[]>([]);

export default () => (
  <div style={frame}>
    <HkCardList
      total={12}
      v-slots={{
        default: () =>
          servers.value.map((server) => (
            <HkListRow
              icon={Server}
              title={server.name}
              subtitle={server.region}
            />
          )),
        empty: () => (
          <HkEmptyState
            title="No servers yet"
            description="Register a host to see it here."
          />
        ),
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:440px",
        CardList {
            has_rows: false,
            empty: Some(rsx! {
                div { style: "padding:32px;text-align:center",
                    p { "No servers yet" }
                    small { "Register a host to see it here." }
                }
            }),
        }
    }
}
```

La tarjeta TSX empieza vacía y muestra el carril `empty`; borrar la última fila de una lista poblada la devolvería al mismo carril sin ningún `v-if` del host. La tarjeta de Rust es la misma rama, impulsada por `has_rows: false`, y su `children` se omite del todo, cosa que el `CardList` del espejo no necesita (solo `ListRow` requiere hijos).

## Acciones de fila: el carril de superposición y el menú táctil

`actions` convierte una fila en un registro con comandos con nombre. En un dispositivo de puntero el array se renderiza como un carril en línea de botones de icono, cada uno nombrado por su `name` (esa cadena es el nombre accesible del botón *y* su información sobre herramientas), `danger` lo pinta de forma destructiva y `disabled` rechaza una pulsación; el carril va envuelto en un `role="toolbar"` nombrado por `actionsLabel` y se revela al hover / focus-within: no le cuesta ancho a la fila mientras está oculto. `actionsMode: "persistent"` traslada el carril al flujo para que siga visible.

En un cliente táctil primero (`hover: none` o `pointer: coarse`) el mismo array `actions` se convierte en un único disparador ⋯ que abre un popup `HkMenu`, porque allí las informaciones sobre herramientas nunca se disparan. Ese cambio es automático; `actionsMenuLabel` nombra el disparador y el título del menú (recurriendo a `actionsLabel`). Un toque dentro de la fila revela el carril de superposición; un toque en cualquier otro sitio lo descarta.

Toda acción necesita un `name`. Es la clave con la que la selección del menú vuelve a asignarse, así que dos acciones con el mismo nombre son la misma entrada: manténgalas únicas por fila.

```hikari tsx
import { HkCardList, HkListRow, HkSwitch, type HkListRowAction } from "@celestia-island/hikari";
import { Bell, Pencil, Trash2 } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };
const notify = ref(true);

const actions: HkListRowAction[] = [
  { name: "Edit alert", icon: Pencil, onSelect: () => {} },
  { name: "Mute", icon: Bell, onSelect: () => { notify.value = !notify.value; } },
  { name: "Delete alert", icon: Trash2, danger: true, onSelect: () => {} },
];

export default () => (
  <div style={frame}>
    <HkCardList>
      <HkListRow
        title="Disk usage above 90%"
        subtitle="eval on every 5 minutes"
        actions={actions}
        actionsLabel="Alert actions"
        v-slots={{
          trailing: () => (
            <HkSwitch
              modelValue={notify.value}
              onUpdate:modelValue={(v: boolean) => { notify.value = v; }}
            />
          ),
        }}
      />
      <HkListRow
        title="Certificate expires in 7 days"
        subtitle="checked nightly"
        actions={actions}
        actionsLabel="Alert actions"
        actionsMode="persistent"
        v-slots={{ trailing: () => <span>email</span> }}
      />
    </HkCardList>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:520px",
        CardList {
            has_rows: true,
            ListRow {
                title: Some("Disk usage above 90%".to_string()),
                subtitle: Some("eval on every 5 minutes".to_string()),
                trailing: Some(rsx! { span { "on" } }),
                children: empty_vnode(),
            }
            ListRow {
                title: Some("Certificate expires in 7 days".to_string()),
                subtitle: Some("checked nightly".to_string()),
                trailing: Some(rsx! { span { "email" } }),
                children: empty_vnode(),
            }
        }
    }
}
```

El carril de acciones es solo de Vue. El espejo lleva la cáscara de fila, el chip de icono, el título / subtítulo / slot predeterminado y el slot final, pero no `actions` / `actionsMode` / `actionsLabel` / `actionsMenuLabel`, así que una lista de Rust que necesite comandos por fila los renderiza **dentro** de `trailing` o del slot predeterminado y posee ella misma el manejo de clics (y el menú táctil). Si los comandos deben comportarse igual en ambas caras, a un host de Rust le sirve mejor la columna `manageable` de [HkTable](./table.md), que el espejo sí lleva.

La propia lista de props de Vue de `HkCardList` es corta: solo `total`. El resto de la API de Vue que describe esta página vive en `HkListRow` (sus props, su emit `click` y sus slots), que la tabla generada de arriba no cubre: se genera para los nombres `component.vue` / `component.rust` de la página, y la fila es un segundo export.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `total` | `Number` | `undefined` | — |

### Rust

**Propiedades** — `CardList`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `has_rows` | `bool` | `false` | Whether the default slot actually rendered any row (Vue probes the vnode array; see the header delta). |
| `empty` | `Option<Element>` | `None` | The empty slot: rendered INSTEAD of the list surface when `has_rows` is false (Vue: the `empty` slot). |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## Accesibilidad

- La lista de filas es un `role="list"` real cuyos hijos son `role="listitem"`s, así que un lector de pantalla anuncia el recuento de elementos. El chip de icono es decorativo por contrato (`aria-hidden`), así que el significado de la fila tiene que vivir en su texto de título / subtítulo: no ponga la única etiqueta en el chip.
- Una fila `clickable` es `<div role="listitem" tabindex="0">` con un manejador de Enter / Espacio: es alcanzable y activable, pero **no** es un enlace ni un botón, así que se anuncia como un elemento de lista sin rol propio: un perforado que deba anunciarse como navegación debería envolver un `<button>` o un `<a>` dentro del contenido principal de la fila en su lugar. En la forma de Vue, las teclas pulsadas sobre un hijo enfocable (un conmutador, un botón de carril) se dejan a ese hijo; el manejador de teclas del espejo no tiene tal comprobación de objetivo, así que un Enter sobre un control enfocado dentro de una fila de Rust clicable también ejecuta el `onclick` de la fila.
- El carril de acciones de puntero es un `role="toolbar"` nombrado por `actionsLabel`, con un botón con nombre por acción; sin `actionsLabel` la barra de herramientas queda sin nombre. La forma táctil es un único disparador `aria-haspopup="menu"` cuyo `aria-expanded` sigue al popup.
- Los clics dentro del carril final y del carril de acciones se detienen en sus envoltorios, así que un botón de esos carriles nunca dispara el perforado de la fila, incluido el clic que sintetiza un Enter de teclado.
- `total` es solo un denominador de progreso; la lista misma no lo anuncia, y la píldora del dock es la superficie que informa del progreso.

## Componentes relacionados

- [HkTable](./table.md) — la cuadrícula de columnas, cuando los registros necesiten anchos, ordenación, selección o acciones masivas de fila.
- [HkEditableTable](./editable-table.md) — la cuadrícula editable para edición en línea con validación.
- [HkSectionCard](./section-card.md) — la sección con título que enmarca una lista con un título, una pista y una nota de pie.
- [HkScrollProgressDock](./scroll-progress-dock.md) — la píldora a la que alimenta `total`, que cuenta filas de una lista larga.
- [HkEmptyState](./empty-state.md) — el carril vacío estándar que suele renderizar el slot `empty` de esta lista.
