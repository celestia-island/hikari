---
title: Bandeja de alertas pospuestas
icon: alarm-clock-off
component:
  layer: layer3
  group: status-feedback
  order: 130
  vue: HkEmergencySnoozeTray
---

# EmergencySnoozeTray Bandeja de alertas pospuestas

`HkEmergencySnoozeTray` es donde va una alerta de emergencia pospuesta: «ocultar por ahora» no debe hacer desaparecer una alerta, así que la banda se minimiza a un chip persistente en la esquina final de la barra de cromo: la franja que comparten la barra de título del escritorio y la cabecera del navegador. El host monta la bandeja ahí, junto a los controles de ventana.

Es una **composición pura** sobre miembros de nivel superior: los chips son `HkPersistentToast` (icono de tono por gravedad, etiqueta y una tarjeta de detalle al pasar por encima o al fijar) y la fila es `HkPersistentToastGroup` (los primeros N visibles, el resto plegados en un contador `+N`). Aquí no hay marcado de chip hecho a medida.

- Recurra a ella siempre que [EmergencyAlert](./emergency-alert.md) esté montado: las dos son las dos mitades de un mismo flujo: la banda para la condición vigente, la bandeja para lo que el usuario ocultó.
- La bandeja no renderiza **absolutamente nada** mientras no haya ninguna alerta pospuesta, así que no cuesta nada a la fila de cromo cuando no hay nada que mostrar.
- Este componente es **solo de Vue**: el crate de Rust no tiene bandeja ni contexto de emergencia.

## Importación

```tsx
import { HEmergencySnoozeTray, snoozeEmergencyAlert, raiseEmergencyAlert } from "@celestia-island/hikari";
```

`HEmergencySnoozeTray` tiene dos props, ambas sobre ancho:

- `iconOnly` (predeterminado `false`) colapsa cada chip a su icono de tono. El host decide cuándo: `useBreakpoint().isMobile` es el disparador esperado, porque un punto de ruptura es contexto de la barra de cromo, no asunto propio de la bandeja.
- `maxVisible` (predeterminado `0`, que significa «deja que la bandeja decida») es el número de chips mostrados antes de que tome el relevo el contador `+N`. `0` se resuelve a **1 cuando `iconOnly`** y a **3 en caso contrario**, que es exactamente la forma móvil de un icono más el contador.

Lee el contexto compartido de alerta de emergencia (`useEmergencyAlert`), así que no necesita props para saber qué mostrar.

## Chips: tono, etiqueta y la tarjeta de detalle

Cada alerta pospuesta se convierte en un chip cuyo tono sigue su gravedad —las alertas `danger` se renderizan en el tono de error, las `warning` en el tono de advertencia— y cuya etiqueta es el título de la alerta. El chip recorta en lugar de ajustar, y por eso existe la tarjeta de detalle: pasar por encima de un chip o enfocarlo abre una tarjeta fijada que muestra el texto original del toast (icono de tono, título, descripción).

Esa tarjeta es toda la historia que cuenta la bandeja. El botón «Show again» propio de la bandeja se **retiró**: restaurar una alerta pospuesta vive ahora en el panel de [NotificationBell](./notification-bell.md), que es la superficie del diario. Un usuario que ocultó una alerta la encuentra por lo tanto en dos sitios, y solo la campana puede recuperarla.

Los chips no llevan recursos de copia ni de descarte: son una fila de recordatorio, no una superficie de control.

```hikari tsx
import { HEmergencySnoozeTray, raiseEmergencyAlert, snoozeEmergencyAlert } from "@celestia-island/hikari";

raiseEmergencyAlert({
  id: "demo:quota",
  severity: "warning",
  title: "Export quota exhausted",
  description: "Exports resume in the next cycle.",
  code: "QUOTA_EXHAUSTED",
});
snoozeEmergencyAlert("demo:quota");

export default () => (
  <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", padding: "12px", gap: "12px" }}>
    <span>session</span>
    <HEmergencySnoozeTray />
  </div>
);
```

El ejemplo levanta y pospone en el ámbito del módulo para que la bandeja tenga un chip en el primer pintado; en una página real ambas llamadas pertenecen al ciclo de vida propio de la condición, no a la importación.

## Barras estrechas y el plegado

Con `iconOnly`, cada chip pierde su etiqueta y se queda en el glifo de tono solo: sigue siendo un botón real, sigue siendo plenamente interactivo a través del slot de detalle, y se anuncia mediante su `aria-label` tomado del texto de la etiqueta. La bandeja no le quita la etiqueta a la tecnología de asistencia, solo a los píxeles.

El grupo muestra los primeros `maxVisible` chips y renderiza un contador `+N` para el resto. Ese contador es un span simple, no un elemento interactivo, así que una cola muy larga de alertas pospuestas no se puede desplegar desde la bandeja: el panel de la campana es la lista completa.

Como la bandeja es `inline-flex` con `min-width: 0`, puede situarse en una fila flex de cromo sin forzar a la fila a ensancharse; el grupo colapsa el desbordamiento en lugar de ajustar los chips a una segunda línea.

```hikari tsx
import { HEmergencySnoozeTray, raiseEmergencyAlert, snoozeEmergencyAlert } from "@celestia-island/hikari";

const ids = ["demo:a", "demo:b", "demo:c", "demo:d"];
for (const [index, id] of ids.entries()) {
  raiseEmergencyAlert({ id, severity: index % 2 === 0 ? "warning" : "danger", title: `Condition ${index + 1}` });
  snoozeEmergencyAlert(id);
}

export default () => (
  <div style={{ display: "grid", gap: "16px", justifyItems: "end", padding: "12px" }}>
    <HEmergencySnoozeTray />
    <HEmergencySnoozeTray maxVisible={2} />
    <HEmergencySnoozeTray iconOnly />
  </div>
);
```

Las tres filas son las mismas cuatro alertas pospuestas bajo tres políticas: la predeterminada (tres chips más un contador), un `maxVisible={2}` explícito, y la forma móvil (un chip de icono más el contador).

## Dónde vive, y qué no hace

La bandeja pertenece a la esquina final de la barra de cromo, junto a los controles de ventana, y se monta una vez: la misma regla de una vez por shell que [EmergencyAlert](./emergency-alert.md) y [NotificationBell](./notification-bell.md). Su propia hoja de estilos es pequeña a propósito: define la fila en línea de la bandeja y el bloque de contenido de la tarjeta de detalle, y nada más. La tinta de los chips viene de las clases de tono de nivel superior.

No hay temporizador, ni sondeo, ni estado propio: la bandeja vuelve a renderizarse cuando cambia el contexto de alerta, y una alerta que deja de estar pospuesta (desposponerla, limpiarla o volver a levantarla como activa) simplemente desaparece de la fila.

```hikari tsx
import { HEmergencySnoozeTray, HEmergencyAlert, raiseEmergencyAlert } from "@celestia-island/hikari";
import { ref } from "vue";

const bars = ref(true);

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <button
      type="button"
      onClick={() => {
        raiseEmergencyAlert({ id: "demo:relay", severity: "warning", title: "Relay degraded", description: "Latency above budget." });
      }}
    >
      Raise a warning (snooze it with the band's own button, or Escape)
    </button>
    <div style={{ display: "flex", justifyContent: "flex-end", gap: "12px", border: "1px dashed #ccc", padding: "8px" }}>
      <HEmergencySnoozeTray iconOnly={bars.value} />
      <button type="button" onClick={() => { bars.value = !bars.value; }}>toggle icon-only</button>
    </div>
    <HEmergencyAlert />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `iconOnly` | `Boolean` | `false` | — |
| `maxVisible` | `Number` | `0` | — |

<!-- api:end -->

## Accesibilidad

- Cada chip es un `<button>` real con un nombre accesible tomado del título de la alerta, incluso en modo `iconOnly`: la etiqueta pasa de los píxeles al `aria-label`, no se descarta. El tono se expresa con la clase de tono y el icono del chip, no con el nombre, así que un chip de advertencia y uno de peligro se anuncian con el mismo tipo de nombre.
- La tarjeta de detalle se abre al pasar por encima **y al enfocar**, así que el texto completo de un título de alerta recortado es alcanzable sin puntero. No hay forma de mantenerla abierta desde el teclado más allá de conservar el foco en el chip, y nada anuncia que exista un recurso de detalles.
- El contador `+N` es texto plano sin rol y sin popup: un usuario de lector de pantalla oye el recuento pero no puede alcanzar los chips plegados desde la bandeja. La lista completa, con la acción de restaurar, está en el panel de la campana.
- La bandeja no renderiza nada cuando no hay nada pospuesto, así que la fila de cromo no tiene marcador de posición vacío ni zona muerta enfocable.
- La bandeja no es una región viva: posponer una alerta mientras la bandeja está en pantalla añade un chip en silencio. Lo que anunciaba la condición era la propia banda asertiva de la alerta; la bandeja solo la mantiene visible.
- Los chips están en la esquina final del cromo en orden de DOM, así que el orden de lectura es el orden de las alertas, no el de gravedad: la bandeja no ordena por tono.

## Componentes relacionados

- [EmergencyAlert](./emergency-alert.md) — la banda cuyo «Hide for now» envía una alerta aquí.
- [NotificationBell](./notification-bell.md) — el panel que lista los episodios pospuestos con una acción «Show again».
- [BlockingToast](./blocking-toast.md) — el otro miembro cuyo descarte se registra en el diario en lugar de perderse.
