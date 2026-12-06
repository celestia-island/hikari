---
title: Maestro-detalle
icon: columns-2
component:
  layer: layer3
  group: page-scaffold
  order: 400
  vue: HkMasterDetail
---

# MasterDetail Maestro-detalle

`HkMasterDetail` es la consola de dos paneles estándar de la familia, listado más detalle: una bandeja de entrada, un navegador de repeticiones, un registro de auditoría, una plantilla de moderación: cualquier lista donde elegir una fila la muestre al lado de la lista. Una fila flex de altura completa que **acota el host** (`height: 100%` en la raíz): la columna de listado es una barra lateral fija y a ras, la región de detalle toma el resto, se desplaza internamente y **no lleva cromo de tarjeta**: ni radio, ni sombra, ni margen. La página misma nunca se desplaza.

- Recurra a él cuando una fila y su contenido deban ser visibles al mismo tiempo y los listados sean lo bastante largos para necesitar su propio desplazamiento.
- El detalle es una **región de disposición**, no una tarjeta flotante. Es una decisión de producto registrada, así que no envuelva el panel en una.
- La selección es del host: el componente recibe `detailOpen` y devuelve `close`. Nunca posee qué fila está seleccionada.
- Una página que alterna entre listado y detalle en lugar de mostrar ambos es [AdaptiveDialog](./adaptive-dialog.md); una rejilla de registros es [AdminTablePage](./admin-table-page.md).

## Importación

```tsx
import { HkMasterDetail, type HkMasterDetailSlots } from "@celestia-island/hikari";
```

`HkMasterDetail` **no tiene contrapartida en Rust**: el crate no incluye ningún `MasterDetail`, así que las tres secciones de abajo son fences TSX.

## Los dos paneles, la banda de cabeza y el recurso de cerrar

La columna de listado mide `listWidth` de ancho (`"20rem"` por defecto) con un separador de 1px; el detalle toma el ancho restante. `listWidth` toma un **ancho** CSS simple, no una pista de rejilla: un valor que parezca una pista (`minmax(…)`, `1fr`, `repeat(…)`) se rechaza y se sustituye por `20rem`, con un aviso solo de desarrollo por cada valor malo distinto. La gramática retirada era una pista, que es inválida como ancho: el navegador descartaba la declaración y la columna colapsaba.

La banda de cabeza del panel de detalle (`.hk-master-detail-detail-head`) se renderiza solo cuando tiene algo dentro: el slot `actions` del host, el recurso de cerrar, o ambos. El recurso de cerrar mismo se renderiza solo mientras un detalle está **abierto** y hay un escucha `close` enlazado: un panel que el host no puede deseleccionar no tiene botón que pulsar, y un panel cerrado no tiene nada que descartar. Las acciones van antes del botón de cerrar.

`detailTitle` es obligatorio: nombra la región de detalle y, en la forma de ventana estrecha, pasa a ser el título visible de la ventana.

```hikari tsx
import { HkMasterDetail } from "@celestia-island/hikari";
import { ref } from "vue";

const messages = [
  { id: "m-1", from: "ada", subject: "Edge rollout", body: "Can we stage the rollout on edge-eu first?" },
  { id: "m-2", from: "grace", subject: "Budget", body: "The October budget is 12% over the plan." },
  { id: "m-3", from: "linus", subject: "Incident 41", body: "Postmortem draft is in the wiki under IR-41." },
];

const selected = ref<string | null>("m-1");

export default () => (
  <div style={{ height: "320px", border: "1px solid rgb(var(--color-text) / 12%)" }}>
    <HkMasterDetail
      detailOpen={selected.value != null}
      detailTitle="Message"
      emptyTitle="Pick a message"
      emptyDescription="The roster on the left lists every message in this mailbox."
      listWidth="16rem"
      onClose={() => { selected.value = null; }}
      v-slots={{
        list: () => (
          <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {messages.map((message) => (
              <li key={message.id}>
                <button
                  type="button"
                  aria-current={selected.value === message.id ? "true" : undefined}
                  onClick={() => { selected.value = message.id; }}
                  style={{ display: "block", width: "100%", textAlign: "left", padding: "8px" }}
                >
                  {message.subject}
                </button>
              </li>
            ))}
          </ul>
        ),
        detail: () => {
          const message = messages.find((entry) => entry.id === selected.value);
          return message ? (
            <article>
              <h2>{message.subject}</h2>
              <p>{message.from}</p>
              <p>{message.body}</p>
            </article>
          ) : null;
        },
      }}
    />
  </div>
);
```

## Ventanas estrechas: las dos formas

Por debajo de `splitAt` (`768` por defecto, el punto de ruptura de teléfono de la familia) hay dos formas estrechas, y cuál se aplica va de **descarte**, no de ancho:

- Un host que enlaza `close` puede deseleccionar, así que el detalle va en `HkModal` (que se acopla como hoja inferior en teléfonos). El modal se queda **montado** y lo impulsa `detailOpen`, así que cerrar corre el movimiento de salida propio de la ventana y restaura el foco: desmontarlo a mitad de cierre dejaría el foco de teclado varado en `<body>`.
- Un host que **no** enlaza `close` no puede deseleccionar. Un modal atraparía al usuario tras su telón, su trampa de foco y su bloqueo de desplazamiento del cuerpo, así que el detalle pasa a ser la columna entera en su lugar: navegación del host, sin superposición alguna.

### Por qué la forma se vuelve a decidir en cada renderizado

Esa decisión se vuelve a leer en cada renderizado, a propósito: `instance.vnode.props.onClose` es una lectura no rastreada, así que un computed fijaría la primera respuesta y un host que enlace `close` después de montar quedaría atascado en la forma equivocada.

```hikari tsx
import { HkMasterDetail } from "@celestia-island/hikari";
import { ref } from "vue";

const items = ["Alpha", "Bravo", "Charlie"];
const picked = ref<string | null>(null);

// A dismissable host: on a narrow viewport this pane becomes the window.
export default () => (
  <div style={{ height: "300px" }}>
    <HkMasterDetail
      detailOpen={picked.value != null}
      detailTitle="Item"
      closeLabel="Close item"
      onClose={() => { picked.value = null; }}
      v-slots={{
        list: () => (
          <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {items.map((item) => (
              <li key={item}>
                <button type="button" onClick={() => { picked.value = item; }}>{item}</button>
              </li>
            ))}
          </ul>
        ),
        detail: () => <p>{picked.value}</p>,
        actions: () => <button type="button">Copy</button>,
      }}
    />
  </div>
);
```

Redimensione la vista previa por debajo de 768px y el mismo marcado pasa a ser una hoja inferior; borre el enlace `onClose` y pasa a ser una columna en el flujo. Nada más del componente cambia.

## El estado vacío, el raíl de desplazamiento y los slots

Cuando `detailOpen` es falso en la disposición ancha, el panel de detalle renderiza `HkEmptyState` (`boxed`, con `emptyTitle` / `emptyDescription` / `emptyIcon`) en lugar del detalle: una mitad derecha en blanco se leería como una disposición rota. `emptyTitle` recurre al valor localizado «Nothing selected».

Ambas formas en el flujo poseen un **raíl de barra de desplazamiento de superposición** unido al panel, nunca a la caja desplazable, porque una pista dentro de una caja desplazable viajaría con el contenido. La forma de **ventana** estrecha no tiene el suyo: el cuerpo de `HkModal` se desplaza, y su raíl es el del modal.

Los tres slots son renderizados simples y el panel **no reparte ningún estado**: `list` es la columna de listado, `detail` el cuerpo seleccionado, `actions` son acciones de cabeza finales (renderizadas antes del recurso de cerrar).

```hikari tsx
import { HkMasterDetail } from "@celestia-island/hikari";
import { ref } from "vue";

const entries = Array.from({ length: 24 }, (_, i) => ({ id: `row-${i}`, label: `Replay ${i + 1}` }));
const open = ref(false);

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <div style={{ height: "260px" }}>
      <HkMasterDetail
        detailOpen={open.value}
        detailTitle="Replay"
        emptyTitle="No replay selected"
        emptyDescription="Pick a replay from the roster."
        splitAt={4000}
        v-slots={{
          list: () => (
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "8px", fontSize: "12px" }}>
                <span>Replays</span>
                <span>{entries.length}</span>
              </div>
              <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
                {entries.map((entry) => (
                  <li key={entry.id}>
                    <button type="button" onClick={() => { open.value = true; }} style={{ width: "100%", textAlign: "left", padding: "6px 8px" }}>
                      {entry.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ),
          detail: () => {
            const last = entries[entries.length - 1];
            return (
              <div>
                <p>Frame timeline for {last?.label}.</p>
                {Array.from({ length: 20 }, (_, i) => (
                  <p key={i} style={{ margin: 0 }}>t = {i * 0.5}s</p>
                ))}
              </div>
            );
          },
        }}
      />
    </div>
    <button type="button" onClick={() => { open.value = !open.value; }}>Toggle detail</button>
  </div>
);
```

`splitAt={4000}` fuerza la forma estrecha en el flujo en cualquier ventana real, que es la manera más fácil de ver que el raíl y el desplazamiento del panel siguen funcionando sin un listado a su lado.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `detailOpen` | `Boolean` | `false` | — |
| `detailTitle` | `String` | — | ✓ |
| `emptyTitle` | `String` | `""` | — |
| `emptyDescription` | `String` | `undefined` | — |
| `emptyIcon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `listWidth` | `String` | `"20rem"` | — |
| `splitAt` | `Number` | `768` | — |
| `closeLabel` | `String` | `undefined` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `close` | — |

<!-- api:end -->

## Accesibilidad

- La región de detalle es una `section` con `role="region"` nombrada por `detailTitle`, así que es un referente al que un usuario de lector de pantalla puede saltar: por eso `detailTitle` es obligatoria en lugar de opcional.
- El recurso de cerrar es un `HkIconButton` solo de icono cuyo `aria-label` es `closeLabel` («Close» localizado por defecto), y solo se renderiza cuando existe un escucha `close` y un detalle está abierto: un control que no puede hacer nada nunca está en el orden de tabulación.
- En la forma de ventana estrecha el mismo `closeLabel` se reenvía al botón de cerrar propio del modal, así que una etiqueta propia del host se lee igual en ambas formas.
- La columna de listado **no** tiene rol ni nombre incorporados: el contenido del slot `list` posee su semántica (un `ul`, una tabla, un `HkScrollContainer`). El componente no la etiqueta.
- El estado vacío es `HkEmptyState`, que se nombra a sí mismo desde `emptyTitle`; el slot `list` del host debería decir qué panel es cuál si los dos son ambiguos para un lector de pantalla.
- El raíl de desplazamiento del panel es cromo decorativo; el desplazamiento mismo es nativo, así que un usuario de teclado recorre el panel con el foco normal, no con el raíl.

## Componentes relacionados

- [AdminTablePage](./admin-table-page.md) — la página de listado: una lista a página completa con cabecera y estados, cuando el detalle no necesita quedarse en pantalla.
