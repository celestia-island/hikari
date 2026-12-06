---
title: Campana de notificaciones
icon: bell-dot
component:
  layer: layer3
  group: status-feedback
  order: 110
  vue: HkNotificationBell
---

# NotificationBell Campana de notificaciones

`HkNotificationBell` es el disparador de campana y el panel del centro de notificaciones como **una sola composición**. Es un botón de icono en el paso de cromo que lleva el punto de no leído, más un popover que lista todo lo que el diario de notificaciones ha registrado —un toast descartable, una puerta bloqueante resuelta, un episodio de alerta de emergencia, un chip persistente registrado por el host— con recursos de copiar, descartar y restaurar por fila, y un pie «Clear all».

- Recurra a él una vez por shell de aplicación, en la fila de botones de arriba a la derecha: es la superficie que responde «¿me he perdido algo?».
- El diario mismo es `useNotificationCenter`, la mitad de almacenamiento de la familia de toasts. La campana es una vista sobre él, no el origen de los registros.
- La colocación es del host: el sitio de referencia de la familia es una campana en el conjunto de acciones de arriba a la derecha, a la izquierda del engranaje de ajustes, nunca un botón del cuerpo de la página. La tarea propia del componente es el disparador, el punto y el cuerpo del panel.
- Este componente es **solo de Vue**: no hay espejo de Rust de la campana, del popover ni del diario en el crate de componentes.

## Importación

```tsx
import { HNotificationBell, recordNotification } from "@celestia-island/hikari";
```

`HNotificationBell` tiene exactamente una prop, `aboveChrome` (predeterminado `false`): pase `isNative()` cuando la campana se monte **sobre** la banda de título de la ventana del host, para que el panel se pinte en la capa sobre la barra de título (`#hk-top-root` / `--hk-z-top-layer`) en lugar de quedar enterrado por la fila de la que cuelga. Una cara de navegador no tiene banda de título y conserva el valor predeterminado.

## Semántica de lectura: abrir el panel es el acuse

El punto responde «¿me he perdido algo?», no «¿hay algo en pantalla?». Abrir el panel marca todo el diario como leído, y eso es lo único que limpia la marca de no leído: no hay «marcar leído» por fila ni comando explícito. La campana compone la marca dentro del disparador mismo: `dot` activo, `dotVariant="primary"`, y `dotLabel` («Unread notifications») presente solo mientras el recuento sea mayor que cero, así que el nombre accesible del botón crece exactamente cuando la marca es real.

El disparador es un botón de icono fantasma en el paso de cromo dimensionado con `useChromeActionSize()`, así que se lee como una fila con los botones de búsqueda y de ajustes. Su nombre accesible es «Notifications», declara `aria-haspopup="dialog"` y mantiene `aria-expanded` sincronizado con el panel.

Los registros están **libres de repetición**: una entrada del diario es un registro de lo que se mostró, no un relanzamiento vivo. Las acciones de toast son cierres de quien llama y nunca se repiten. La única excepción es una alerta de emergencia pospuesta, cuya entrada lleva una vía real de `onResummon`, cableada por `useEmergencyAlert` y etiquetada con el «Show again» propio de la familia de emergencias.

```hikari tsx
import { HNotificationBell, recordNotification } from "@celestia-island/hikari";

recordNotification({ id: "demo:sync", kind: "custom", tone: "success", title: "Workspace synced" });
recordNotification({ id: "demo:quota", kind: "custom", tone: "warning", title: "Quota almost spent", code: "QUOTA_80", detail: "82% of the monthly quota is used." });
recordNotification({ id: "demo:api", kind: "custom", tone: "error", title: "API request failed", code: "E_TIMEOUT", detail: "The member list answered after 30s." });

export default () => (
  <div style={{ display: "flex", justifyContent: "flex-end", padding: "12px" }}>
    <HNotificationBell />
  </div>
);
```

El ejemplo registra tres entradas a nivel de módulo para que el panel tenga contenido en el momento en que se abre; `id`, `kind`, `tone` y `title` son los únicos campos obligatorios de un registro, y todo otro campo toma un valor predeterminado.

## Filas: tono, agrupación y el chip de estado

El panel ordena lo más nuevo primero, y su cuerpo es una fila por **mensaje distinto** en lugar de una por registro. Las filas se agrupan por tono + título + código + detalle, y el miembro más nuevo es la cara del grupo: su hora, su estado, sus acciones. Un grupo de más de un registro lleva una insignia de recuento sobre el glifo de tono.

La insignia de recuento merece una segunda mirada, porque está escrita para los dos públicos: el tope visible es `99+` y es `aria-hidden`, mientras un segundo span solo para lectores de pantalla dice el par completo («3 msgs»). Ambos viven fuera de la caja `aria-hidden` del glifo.

Las palabras de estado aparecen como chip hermano tras el título: «Hidden» para una entrada pospuesta, «Resolved» para una resuelta. Es hermano y no parte del span del título a propósito: los títulos largos se recortan, y un recorte se comería primero la palabra de estado.

La línea de detalle de la fila renderiza `code` como un `<code>` monoespaciado y `detail` después; cada uno es opcional. La marca de tiempo es un elemento `<time>` cuyo texto visible es `HH:mm` para hoy y `MM-dd HH:mm` en caso contrario, formateado con `Intl.DateTimeFormat` con el locale activo.

```hikari tsx
import { HNotificationBell, recordNotification } from "@celestia-island/hikari";

recordNotification({ id: "demo:same", kind: "custom", tone: "error", title: "Backup failed", code: "E_IO", detail: "Connection reset." });
recordNotification({ id: "demo:same-2", kind: "custom", tone: "error", title: "Backup failed", code: "E_IO", detail: "Connection reset." });
recordNotification({ id: "demo:info", kind: "custom", tone: "info", title: "Policy updated" });

export default () => (
  <div style={{ display: "flex", justifyContent: "flex-end", padding: "12px" }}>
    <HNotificationBell />
  </div>
);
```

Dos registros idénticos colapsan en una fila con un recuento `2`; el tercero es una fila aparte en un tono distinto.

## Acciones por fila, movimiento y el panel vacío

Cada fila puede llevar hasta tres controles, en este orden:

- **copiar**: solo para los tonos que la familia de toasts considera copiables por defecto (error y warning). Escribe el registro **completo** (título, código, detalle, uno por línea) en el portapapeles, porque la fila misma recorta.
- **descartar**: una sola X olvida cada miembro descartable del grupo. Está desactivada para un episodio de emergencia vivo, ya que esa entrada lleva el único asa de restauración.
- **restaurar**: un botón por miembro restaurable (estado `snoozed` con un `onResummon`), no solo el primero: dos episodios idénticos son dos episodios, cada uno con su propia devolución de llamada.

Las filas entran y salen por la coreografía de lista propia de la biblioteca (un fundido y asentamiento de aparición más un movimiento FLIP), que informa al bus de animación y colapsa bajo movimiento reducido, la marca de aparcado del bus o el interruptor global de animación CSS. Mientras una fila está saliendo, la lista mantiene su altura previa al parche durante la ventana de salida (320 ms) para que el fantasma inferior no se recorte por el puerto de desplazamiento que encoge; el pie «No notifications yet» se monta solo tras esa ventana, así que nunca se pinta bajo una fila que se desvanece.

El pie «Clear all» se renderiza solo mientras hay filas. Un diario vacío sigue mostrando la campana para que el cromo del host nunca se reacomode en el primer uso. En ese punto es un botón de icono fantasma corriente: nada del renderizado cambia para el estado vacío salvo que el punto no tiene recuento de no leído que informar y el cuerpo del panel muestra el pie en lugar de filas.

```hikari tsx
import { HNotificationBell, recordNotification } from "@celestia-island/hikari";
import { ref } from "vue";

const added = ref(false);

export default () => (
  <div style={{ display: "grid", gap: "8px", justifyContent: "end", padding: "12px" }}>
    <button
      type="button"
      onClick={() => {
        if (added.value) return;
        added.value = true;
        recordNotification({ id: "demo:late", kind: "custom", tone: "warning", title: "Disk almost full", detail: "92% of the export volume." });
      }}
    >
      Record an entry
    </button>
    <HNotificationBell />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `aboveChrome` | `Boolean` | `false` | — |

<!-- api:end -->

## Accesibilidad

- El nombre accesible del disparador es «Notifications» del bundle, y `dotLabel` solo está presente mientras el recuento de no leído sea mayor que cero, así que la marca existe como hecho accesible exactamente cuando es verdadera, y solo cuando el host cableó `dotLabel` (`HkNotificationBell` lo hace; un `HkIconButton` construido a mano solo con `dot` obtiene decoración y nada más).
- El `aria-haspopup="dialog"` del disparador describe lo que se abre. La superficie es `HkPopover` en su modo `sheetOnMobile`: un desplegable anclado en pantallas anchas, una hoja inferior en teléfonos, segura de cruzar el punto de ruptura en vivo; y lleva el título «Notifications» en ambas modalidades.
- La lista es un `ul` con `role="list"`. Mientras el pie de vacío lleva el mensaje, la lista sin filas es `aria-hidden="true"` para que un lector de pantalla no oiga una lista vacía a su lado.
- La insignia de recuento está partida en dos: el `99+` visible es `aria-hidden`, y un span visualmente oculto lleva el texto sin tope «N msgs». La palabra de estado («Hidden» / «Resolved») es texto plano en la fila.
- Los controles por fila son botones de icono con `aria-label`s («Copy», «Dismiss», «Show again») tomados del bundle. El botón de copiar lleva además un `title` nativo, porque el icono solo es todo el recurso.
- La marca de tiempo de una fila es un `<time datetime="…">` con el texto visible localizado, así que el instante legible por máquina está disponible para herramientas mientras un lector oye la forma humana.
- El panel es un desplegable, no un flujo de notificaciones: muestra lo que se registró, y nada de dentro está marcado como región viva, así que una fila que llega mientras el panel está abierto no se anuncia. Un host que deba anunciar llegadas necesita su propia región viva.

## Componentes relacionados

- [BlockingToast](./blocking-toast.md) — una puerta cuya resolución se registra aquí en el diario.
- [EmergencyAlert](./emergency-alert.md) — la toma de control cuyos episodios pospuestos aparecen en este panel con su acción de restaurar.
- [EmergencySnoozeTray](./emergency-snooze-tray.md) — la bandeja de la barra de cromo que guarda los episodios pospuestos mientras el panel de la campana está cerrado.
