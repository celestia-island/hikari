---
title: Alerta de emergencia
icon: siren
component:
  layer: layer3
  group: status-feedback
  order: 120
  vue: HkEmergencyAlert
---

# EmergencyAlert Alerta de emergencia

`HkEmergencyAlert` es la toma de pantalla completa de la familia de toasts: cuando una condición invalida el trabajo normal hasta que se resuelve —una cuota agotada, todos los enlaces de plataforma caídos—, una capa que oscurece más una banda de franjas de señal toma la pantalla con un icono de tono, un microantetítulo, un titular, una descripción opcional, el chip de código de la gravedad, las acciones del host y un «Hide for now» de silencio incorporado.

Es el **renderizador/host** del contexto de alerta de emergencia, no un componente con estado propio: las alertas se levantan, se silencian y se limpian por `useEmergencyAlert` (o las funciones a nivel de módulo), y este componente pinta lo que ese contexto tenga ahora mismo. Móntelo **una vez** en el nivel del shell, junto al toast.

- Recurra al contexto cuando una condición bloquee el trabajo mismo; un aviso descartable es un [Toast](./toast.md) o una [Alert](./alert.md), y un fallo regional es un [ErrorBoundary](./error-boundary.md).
- La banda nunca bloquea: la capa es `pointer-events: none` y solo la banda misma es interactiva, así que el trabajo de debajo sigue mientras la alerta está en pie (una dirección deliberada del usuario: una alerta a través de la que no se puede trabajar es un modal, no esto).
- Este componente es **solo de Vue**: el crate de Rust no tiene banda de emergencia.

## Importación

```tsx
import {
  HEmergencyAlert,
  raiseEmergencyAlert,
  clearEmergencyAlert,
  snoozeEmergencyAlert,
  useEmergencyAlert,
  type EmergencyAction,
  type EmergencyAlertOptions,
  type EmergencySeverity,
} from "@celestia-island/hikari";
```

`HEmergencyAlert` **no toma props** y no emite nada. Toda la API es el contexto que lee: `raiseEmergencyAlert(opts)`, `clearEmergencyAlert(id)`, `snoozeEmergencyAlert(id)` y `unsnoozeEmergencyAlert(id)`, o la vista reactiva `useEmergencyAlert()` (`alerts`, `raise`, `clear`, `snooze`).

## Levantar una alerta

Una alerta se identifica por un **id con espacio de nombres elegido por quien llama**. Volver a levantar el mismo id actualiza el elemento existente en su sitio —gravedad, título, descripción, código, antetítulo, acciones, descartabilidad— y un nuevo silencio no revive por una actualización: una alerta que el usuario ocultó se queda oculta hasta que se limpia su episodio.

`EmergencyAlertOptions` es toda la entrada: `id`, `severity` (`"danger"` o `"warning"`), `title`, y los opcionales `description`, `code`, `kicker`, `actions`, `dismissible` (`true` por defecto) y el gancho `onSnooze`. Se espera que los títulos y las descripciones vengan ya traducidos: el componente solo traduce sus propias etiquetas y el antetítulo predeterminado.

El antetítulo predeterminado es la palabra de la gravedad («CRITICAL ALERT» / «WARNING») cuando `kicker` está vacío. Los campos opcionales son genuinamente opcionales: una alerta levantada sin `code` no muestra chip, y una sin `description` no muestra línea de descripción.

```hikari tsx
import { HNotificationBell, HEmergencyAlert, raiseEmergencyAlert } from "@celestia-island/hikari";

raiseEmergencyAlert({
  id: "demo:links-down",
  severity: "danger",
  title: "Every platform link is down",
  description: "Sessions cannot be relayed until at least one link returns.",
  code: "ALL_PLATFORMS_DOWN",
  dismissible: false,
});

export default () => (
  <div style={{ display: "flex", justifyContent: "flex-end", padding: "12px" }}>
    <HNotificationBell />
    <HEmergencyAlert />
  </div>
);
```

La banda se teletransporta a `<body>`, así que la caja del ejemplo es solo dónde está montado el host: la tarjeta que ve el lector está arriba de la página, sobre el telón que oscurece.

`dismissible: false` es la forma para una condición a través de la que un usuario no puede trabajar con seguridad: sin botón de silencio, y Escape no hace nada. La vía de escape siempre disponible es `clearEmergencyAlert`.

## La banda: precedencia, tono y la línea «+N»

Solo una alerta toma la banda. `danger` gana a `warning`, y el levantamiento anterior (`seq`) rompe los empates dentro de una gravedad. Las alertas silenciadas nunca toman la banda.

Todo lo demás que está activo y sin silenciar no desaparece en silencio: la banda imprime una línea «+N · more alert(s) pending», ella misma una región viva cortés, para que el lector sepa que la banda muestra la peor de varias condiciones en lugar de la única.

El tono es la gravedad: `is-danger` o `is-warning` en la capa, `danger` o `primary` en la primera acción, y una insignia de error o advertencia para el código. La raíz es `role="alert"` con `aria-live="assertive"`, que es la única superficie asertiva de la familia.

`[D]` La capa `.hk-emergency` lee su banda de z de `--hk-z-emergency` (96000 por defecto): por encima del aterrizaje de error (95000) y estrictamente por debajo de la barra de título de la ventana (100001). Su borde superior se sangra con `--hk-chrome-band-inset`, el mismo contrato de dos patas que usa el modal, así que en un shell nativo la barra de título sigue visible y arrastrable: la alerta nunca la cubre. El telón es un 55% de negro fijo, deliberadamente independiente del tema: un telón que leyera el token de fondo del tema se volvía un velo blanco en temas claros y dejaba de leerse como una toma de pantalla.

```hikari tsx
import { HEmergencyAlert, clearEmergencyAlert, raiseEmergencyAlert } from "@celestia-island/hikari";

raiseEmergencyAlert({
  id: "demo:links-down",
  severity: "danger",
  title: "Every platform link is down",
  code: "ALL_PLATFORMS_DOWN",
  dismissible: false,
});
raiseEmergencyAlert({
  id: "demo:quota",
  severity: "warning",
  title: "Export quota exhausted",
  description: "Exports resume next cycle.",
  code: "QUOTA_EXHAUSTED",
});
clearEmergencyAlert("demo:links-down");

export default () => <HEmergencyAlert />;
```

El punto de la lista es la banda; la línea «+1 · more alert(s) pending» es el aviso de cuota esperando detrás, y la llamada de limpieza a nivel de módulo es lo que deja una sola banda de peligro en la instantánea.

## Tematizar la banda

La banda es una de las superficies que un paquete de tema debe repintar **por completo** —fondo, icono de aviso, movimiento— y ofrece dos tipos de gancho para que un tema nunca tenga que vencer las reglas del componente por especificidad de selector. Las variables de material y movimiento de abajo se leen en su punto de uso como `var(--…, fallback)` y no se declaran en ninguna parte: un tema las fija una vez en `:root[data-theme="…"]` y heredan hasta la capa montada en body:

| Gancho | Qué pinta | Por defecto |
| --- | --- | --- |
| `emergency.icon` (ranura decorativa) | el glifo dentro de la insignia | `HkEmergencyIcon` —el triángulo de lucide; la banda reenvía la `severity` activa al decor |
| `--hk-emergency-icon-radius` / `-icon-bg` / `-icon-border` / `-icon-shadow` | el disco de la insignia bajo el glifo | un círculo con degradado de tono, anillo fino y halo |
| `--hk-emergency-band-texture` (+ `-texture-size` / `-position` / `-repeat`) | capa(s) de pintura sobre el velo de tono y el color de banda | ninguna |
| `--hk-emergency-band-border-top` / `-border-bottom`, `--hk-emergency-band-shadow` | los bordes de señal y la elevación | líneas de tono de 2px, sombra profunda y suave |
| `--hk-emergency-hairline` / `-hairline-glow` | la doble línea FUI dentro de cada borde (`transparent` la retira) | la línea suave y su resplandor |
| `--hk-emergency-action-*` (bg / border / color / hover-bg / hover-shadow / hover-filter) | el chip de acción de la banda de aviso | relleno velo, borde línea, tinta de texto del tema |
| `--hk-emergency-title-*` / `-kicker-*` (font / tracking; `weight` solo para el título) | tipografía del titular y del microrrótulo | el sans de la página, el kicker mono |
| `--hk-emergency-scrim`, `--hk-emergency-scrim-filter` | el velo tras la banda | tinta negra al 55 %, desenfoque de 2px |
| `--hk-emergency-enter-transform` / `-enter-filter` / `-enter-opacity` / `-enter-origin`, `--hk-emergency-band-transition`, `--hk-emergency-fade-duration` / `-fade-ease` | la coreografía de entrada / salida | un `scaleY(0.72)` de 320ms, fundido de capa de 240ms |
| `--hk-emergency-icon-idle`, `--hk-emergency-edge-idle` | los bucles en régimen permanente (atajo `animation`; `none` los detiene) | la respiración de la insignia y el pulso de señal, 2.8s |

La familia de severidad (`--hk-emergency-tone` / `line` / `line-soft` / `edge-glow` / `wash` / `band-bg` / `scrim`) conserva su forma anterior: declarada en `.hk-emergency` y reapuntada por estado de banda (`.hk-emergency.is-warning`), un tema la reapunta **ahí**. La geometría (la banda a todo el ancho, la caja de insignia de 72px, el inset, la banda z), la transparencia del puntero y los dos interruptores de movimiento reducido siguen siendo del componente: las reglas de corte ponen las propiedades a `none` después de cada gancho, así que un bucle reapuntado no sobrevive a `prefers-reduced-motion` ni a `.reduce-motion`.

```css
:root[data-theme="hazard-paper"] {
  --hk-emergency-icon-radius: 4px;
  --hk-emergency-icon-bg: linear-gradient(135deg, #e8e8e2, #f6f6f0);
  --hk-emergency-icon-border: 1px solid #4a4d49;
  --hk-emergency-band-texture: repeating-linear-gradient(135deg, rgb(255 245 0 / 18%) 0 8px, transparent 8px 16px);
  --hk-emergency-band-texture-size: 100% 6px;
  --hk-emergency-band-texture-position: 0 0;
  --hk-emergency-band-border-top: 0;
  --hk-emergency-enter-transform: translateY(-14px);
  --hk-emergency-icon-idle: none;
}
```

Un tema que registra su propio decor `emergency.icon` dibuja el glifo dentro de la caja de 72px sin cambios; un glifo que trae su propia insignia retira el disco con `--hk-emergency-icon-bg: none; --hk-emergency-icon-border: 0;`. `HkEmergencyAlert.theme.contract.test.ts` fija la forma de los ganchos.

## Silencio, foco y el contrato de teclado

El botón de silencio incorporado («Hide for now») solo se renderiza cuando el elemento es descartable, y silenciar oculta la banda hasta que **la condición se limpia**, no por un tiempo fijo. Ese es el contrato del episodio: el silencio se recuerda por id, la siguiente ocurrencia de la alerta tras una limpieza alerta de nuevo, y `onSnooze` es el gancho del host (analítica, un recuento de banda) en lugar de parte de la máquina de estados.

El foco sigue a la banda:

- cuando aparece una banda, el elemento enfocado fuera de la banda se recuerda y el foco se mueve a la primera acción de la banda, tras un `nextTick`;
- cuando la última banda se va, el foco vuelve a ese elemento **solo si la banda lo sigue poseyendo**: si el usuario movió el foco a su trabajo mientras la alerta estaba en pie, no se le arranca de vuelta;
- montar el host con una alerta ya levantada corre la misma coreografía una vez al montar, protegida para entornos sin `document`.

Escape silencia, pero solo mientras el foco está dentro de la banda y solo cuando el elemento es descartable; el manejador de teclas está delimitado a la banda para que nunca compita con el Escape propio de una pila de modales. El telón mismo es `aria-hidden` y no toma eventos de puntero.

```hikari tsx
import { HEmergencyAlert, raiseEmergencyAlert, snoozeEmergencyAlert } from "@celestia-island/hikari";
import { ref } from "vue";

const trail = ref("idle");

export default () => (
  <div style={{ display: "grid", gap: "8px" }}>
    <button
      type="button"
      onClick={() => {
        raiseEmergencyAlert({
          id: "demo:relay",
          severity: "warning",
          title: "Relay degraded",
          description: "Latency above the 400 ms budget.",
          code: "RELAY_DEGRADED",
          onSnooze: () => { trail.value = "snoozed"; },
        });
      }}
    >
      Raise a warning
    </button>
    <button type="button" onClick={() => { snoozeEmergencyAlert("demo:relay"); }}>
      Snooze it
    </button>
    <span>{trail.value}</span>
    <HEmergencyAlert />
  </div>
);
```

<!-- api:start -->
## API

### Vue

<!-- api:end -->

## Accesibilidad

- La raíz de la banda es `role="alert"` con `aria-live="assertive"`: un levantamiento interrumpe lo que estuviera diciendo un lector de pantalla. Ese es el punto de una superficie de emergencia y también la razón por la que debe reservarse a condiciones que invalidan el trabajo: una advertencia que puede esperar pertenece a un toast.
- El antetítulo es `aria-hidden` y el bloque de icono es `aria-hidden`; el titular es un `h1` y la descripción un párrafo, así que el contenido hablado es el título teñido por la gravedad y su explicación, no la microetiqueta decorativa.
- El chip de código y la línea «+N more» son texto. La línea «+N» es su propia región `aria-live="polite"`, así que se anuncia cuando cambia el recuento, aparte del texto asertivo de la banda.
- El foco sí se mueve: la primera acción de la banda recibe el foco al levantar y se devuelve al limpiar, pero solo cuando la banda lo sigue poseyendo. El telón no atrapa el foco, y la página de debajo sigue siendo enfocable por diseño.
- Escape silencia solo desde dentro de la banda y solo para una alerta descartable; una banda no descartable no tiene por lo tanto ningún atajo de teclado, y la acción propia del host es la salida.
- El texto del botón de silencio es «Hide for now» en lugar de «Dismiss», que casa con el comportamiento: la alerta se minimiza, no se descarta; reaparece en el panel de [NotificationBell](./notification-bell.md) y en [EmergencySnoozeTray](./emergency-snooze-tray.md). Un usuario de lector de pantalla que silencia y después busca la alerta en el panel de la campana encuentra allí una acción «Show again».

## Componentes relacionados

- [EmergencySnoozeTray](./emergency-snooze-tray.md) — la bandeja de la barra de cromo que mantiene alcanzables los episodios silenciados.
- [NotificationBell](./notification-bell.md) — el panel de diario que también lista los episodios silenciados con una vía de restauración.
- [Alert](./alert.md) — el mensaje descartable en el flujo, para condiciones que no bloquean el trabajo.
