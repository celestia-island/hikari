# Bus de fotogramas y bus de temporizadores: los planificadores compartidos

hikari ejecuta su movimiento y su trabajo periódico sobre contextos compartidos a nivel de
módulo, no sobre bucles privados de `requestAnimationFrame` y temporizadores `setInterval`: el bus
de fotogramas de animación planifica cada superficie movida por fotogramas, su registrar de
animaciones CSS acciona al lado el interruptor de las animaciones de CSS puro, el bus cron porta
los temporizadores puntuales y repetidos, y el bus de intervalo consciente de la visibilidad pausa
el sondeo de datos mientras la página está oculta. El contexto del ciclo de vida de la página es
la única fuente de `visible` y `online` que él y cualquier otro observador leen. Esta página posee
las formas de runtime de esos planificadores; la biblioteca de animación y sus presets viven en
[Sistema de animación](../guides/01-animation-system.md) y
[Sistema de Animación](../system/animation.md).

## El bus de fotogramas

`onFrame(callback, priority?)` registra un callback que recibe un `FrameContext` (`delta`,
`elapsed`, `now`) en cada fotograma y devuelve un `AnimationHandle` cuyo `disconnect()` lo quita.
Tres niveles comparten un mismo bucle rAF: `sync` corre en cada fotograma de animación y es el
predeterminado; `normal` corre con un presupuesto de ≈30 fps; `idle` corre con un presupuesto de
≈0,5 fps para muestreo de fondo barato. El delta de cada nivel mide el tiempo transcurrido propio
del callback, sujeto en `normal`/`idle` para que un hipo detenga el movimiento en lugar de
teletransportarlo; `origin` y `prev` avanzan solo mientras el bus tiene trabajo, así que un hueco
ocioso nunca se convierte en un único delta gigante.

`onceFrame(callback)` corre una vez en el siguiente fotograma. `scheduleFrame(callback)` devuelve
un handle para el mismo disparo único con un `disconnect`; `scheduleEvery(callback, intervalMs)`
y `scheduleAfter(callback, delayMs)` corren en el mismo reloj rAF (así que se pausan mientras la
pestaña está oculta y los estaciona el reduced motion), y `reportTransition(durationMs)` mantiene
despierto el bus durante la duración de una transición que ningún callback posee.
`setReducedMotion(flag)` estaciona cada callback de fotograma y reconfirma el interruptor de
animaciones CSS en una sola llamada; `isAnimationParked()` responde si los fotogramas pueden llegar
siquiera; `notifyScrollStart()` retiene los callbacks `normal` durante el asentamiento del
desplazamiento. `onFrame` no es un bucle privado: un componente que necesita un callback por
fotograma se une a este bus o guarda su estado en un composable de animación de alcance de
componente.

## Los temporizadores, el ciclo de vida de la página y el interruptor de animaciones CSS

El bus cron es la superficie de temporizador desnuda: `scheduleCron(cb, intervalMs)` y
`scheduleCronAfter(cb, delayMs)` devuelven un handle con `disconnect()` y envuelven
`setInterval`/`setTimeout` sin reloj de fotogramas y sin pausa de visibilidad. Existe para
llamadores de calidad cron como el descarte automático de toasts y no ofrece ningún estado
inspeccionable más allá de la vivacidad. El bus de intervalo es la superficie de sondeo de datos:
`scheduleInterval(cb, intervalMs)` (suelo 16 ms) y `scheduleIntervalAfter(cb, delayMs)` pausan
sus slots mientras `document.hidden`, disparan una vez de inmediato cuando una programación vencida
sobrevive a un periodo oculto (recuperación), y continúan la cadencia — y como esto son datos, no
animación, el reduced motion no los estaciona. Un callback de intervalo que lanza se reporta y
abandona su propio slot en lugar de tumbar la maquinaria compartida.

El contexto del ciclo de vida de la página es la única fuente de suscripción bajo esa maquinaria:
`usePageLifecycle()` devuelve refs `visible` y `online` de solo lectura,
`onPageLifecycle(listener)` devuelve una función de baja para un callback sin framework, y
`pageLifecycleState()` es una sonda de instantánea imperativa. Un conjunto de listeners perezoso
para `visibilitychange`, `online` y `offline` se reparte a cada consumidor; el SSR lee los valores
predeterminados y nunca instala los listeners.

El registrar de animaciones CSS complementa al bus de fotogramas para las animaciones por
keyframes: `listCssAnimations()` devuelve las entradas registradas `name`/`infinite` ordenadas por
nombre, `isCssAnimationsEnabled()` lee `html[data-css-animations]`, y `setCssAnimationsEnabled(enabled)`
lo voltea. `setReducedMotion(true)` llama al mismo interruptor, así que el planificador de
fotogramas y las animaciones de CSS puro se estacionan juntos; el pestillo de arranque
`useReducedMotion(getUserPref?)` es el helper de un solo disparo que cablea la preferencia del
sistema en ambos y conmuta la clase `reduce-motion` en `<html>`. Un componente que condiciona su
propio movimiento a la preferencia usa en su lugar una suscripción `useMediaQuery` por consulta.
`composables/useAnimationLoop` es un bucle rAF más antiguo reservado a la subruta
(`onAnimationFrame`/`useAnimationLoop`) sin llamador en la biblioteca; no es un segundo planificador
público — los nuevos callbacks se unen a este bus.

## Un ejemplo en marcha: contar fotogramas

La tarjeta se suscribe al bus de fotogramas en su nivel `normal`, programa un `onceFrame` y un
`scheduleFrame`, y desconecta cada handle al desmontar; `elapsed` es el reloj propio del bus, no
un temporizador local. El nivel predeterminado es `sync`; `normal` mantiene ligera la tarjeta
mientras el recuento de fotogramas sigue vivo.

```hikari tsx
import { onMounted, onUnmounted, ref } from "vue";
import { onceFrame, onFrame, scheduleFrame, type AnimationHandle } from "@celestia-island/hikari";

export default {
  setup() {
    const frames = ref(0);
    const elapsed = ref(0);
    const onceTicks = ref(0);
    const scheduledTicks = ref(0);
    let frameHandle: AnimationHandle | null = null;
    let scheduledHandle: AnimationHandle | null = null;

    onMounted(() => {
      frameHandle = onFrame((ctx) => {
        frames.value += 1;
        elapsed.value = ctx.elapsed;
      }, "normal");
      onceFrame(() => {
        onceTicks.value += 1;
      });
      scheduledHandle = scheduleFrame(() => {
        scheduledTicks.value += 1;
      });
    });
    onUnmounted(() => {
      frameHandle?.disconnect();
      scheduledHandle?.disconnect();
    });

    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <p>{`frames=${frames.value} elapsed=${elapsed.value.toFixed(2)}s`}</p>
        <p>{`onceFrame=${onceTicks.value} scheduleFrame=${scheduledTicks.value}`}</p>
      </div>
    );
  },
};
```

La tarjeta marca unas treinta veces por segundo mientras está montada y se para en el momento en
que la sección se desmonta: no hay temporizador que limpiar ni callback sobrante en el bus. Cuando
el reduced motion está activo, el recuento se congela con cada otro callback de fotogramas de la
página.

## Un ejemplo en marcha: sondeo, temporizadores y ciclo de vida

La segunda tarjeta combina el bus de intervalo consciente de la visibilidad, un disparo único cron
y los refs compartidos del ciclo de vida. El recuento de ticks se pausa mientras la pestaña está
oculta y se recupera al volver, mientras la cuenta atrás de `scheduleCronAfter` corre sobre un
temporizador desnudo; la línea de estado lee el indicador de estacionado, el interruptor de
animaciones CSS y el recuento de animaciones registradas sin cambiar ninguno de ellos.

```hikari tsx
import { onMounted, onUnmounted, ref } from "vue";
import {
  isAnimationParked,
  isCssAnimationsEnabled,
  listCssAnimations,
  scheduleCronAfter,
  scheduleInterval,
  usePageLifecycle,
  type CronHandle,
  type IntervalHandle,
} from "@celestia-island/hikari";

export default {
  setup() {
    const { visible, online } = usePageLifecycle();
    const ticks = ref(0);
    const delayed = ref(0);
    let timer: IntervalHandle | null = null;
    let late: CronHandle | null = null;

    onMounted(() => {
      timer = scheduleInterval(() => {
        ticks.value += 1;
      }, 1000);
      late = scheduleCronAfter(() => {
        delayed.value += 1;
      }, 1500);
    });
    onUnmounted(() => {
      timer?.disconnect();
      late?.disconnect();
    });

    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <p>{`visible=${String(visible.value)} online=${String(online.value)}`}</p>
        <p>{`interval ticks=${ticks.value} cron after=${delayed.value}`}</p>
        <p>
          {`parked=${String(isAnimationParked())} css=${String(isCssAnimationsEnabled())} registered=${listCssAnimations().length}`}
        </p>
      </div>
    );
  },
};
```

`visible` y `online` vuelven a renderizar la tarjeta en cuanto el navegador dispara el evento de
ciclo de vida, y `disconnect()` al desmontar quita ambos slots de sus buses. La línea nunca llama
a `setReducedMotion` ni a `setCssAnimationsEnabled`; esos interruptores globales pertenecen al
arranque del host.

## Quién lo consume

- **Componentes y composables movidos por fotogramas** — `HkMediaVisualizer`, `HkSerpentineUnlock`,
  `HkPasswordSurface`, `HkSettingsDialog`, `HkScrollContainer`, `HkWindowedItem`, `HkTable`,
  `HkPopover`, `HkModal`, `HkWaterfall` y `HkStepFlow`, más `useApproachEnd`,
  `useOverlayScrollbar`, `useSizeMorph` y `useReportedTransition`, leen el bus de fotogramas
  (`onFrame`, `onceFrame`, `scheduleFrame`, `reportTransition`).
- **Consumidores del bus de fotogramas en la familia de tema** — `useBackgroundLuminance` muestrea
  en el nivel `idle` y `wallpaperShaderRenderer` renderiza en el nivel `normal`; el contrato de
  host `Minimap3DEngine` cablea `addPostRender` a `onFrame`.
- **Consumidores de temporizadores** — el descarte automático del almacén de toasts usa
  `scheduleCronAfter`; la barra de desplazamiento superpuesta, las transiciones reportadas y el
  reloj del tema usan `scheduleCronAfter` y `scheduleInterval`; `useAutoRefresh`, `useWallpaper` y
  `HkPasswordSurface` sondean por `scheduleInterval`, así que cada superficie conectada deja de
  sondear mientras la pestaña está oculta.
- **Consumidores del ciclo de vida** — `intervalBus` se suscribe por `onPageLifecycle`; chest reexporta el contexto, y las superficies del host leen `usePageLifecycle`,
  `onPageLifecycle` y `pageLifecycleState`.
- **El registro del runtime** — el bus de animación, el bus cron, el bus de intervalo y el ciclo de
  vida de la página se reportan como `animationBus`, `cronBus`, `intervalBus` y `pageLifecycle`
  (`readHkRuntime`); el bus de animación expone recuentos vivos por nivel y una operación
  `writeHkRuntime("animationBus", { type: "setReducedMotion", value })`.

## Qué no pertenece aquí

Un nuevo bucle privado de `requestAnimationFrame` o un nuevo `setInterval` es una bifurcación de
estos contextos: re-aprende la limitación por nivel, el estacionamiento de reduced-motion, la pausa
de pestaña oculta y la disciplina de limpieza que ya existen. El sondeo de datos pertenece a
`scheduleInterval`, nunca a `scheduleEvery` (que el reduced motion estaciona) ni a un temporizador
cron desnudo (que sigue disparando en una pestaña oculta). La API de animación y los presets
pertenecen a [Sistema de animación](../guides/01-animation-system.md) y a
[Sistema de Animación](../system/animation.md); esta página solo enuncia las formas de los
planificadores compartidos. No hay espejo de Rust de estos buses: el `AnimationProvider` de
`hikari-animation` es una API distinta y el espacio de trabajo de fences no depende de ella, así que
no aparece ningún fence de Rust aquí.

## Páginas relacionadas

- [Sistema de animación](../guides/01-animation-system.md) — la guía de animación y los presets.
- [Sistema de Animación](../system/animation.md) — el sistema de animación de Rust.
- [TransitionContainer](../components/transition-container.md) — el presupuesto de transición y el
  interruptor de animaciones CSS en una superficie de componente.
- [WallpaperBackdrop](../components/wallpaper-backdrop.md) — la capa de fondo de pantalla que
  muestrea en el nivel `idle`.
- [Toast](../components/toast.md) — la pila de toasts cuyo descarte automático corre por
  `cronBus`.
- [Desplazamiento: un ámbito, un árbitro](./scroll.md) — el contexto de desplazamiento que usa
  `notifyScrollStart`.
