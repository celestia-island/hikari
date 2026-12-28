# Frame and Timer Buses: The Shared Schedulers

hikari runs its motion and its periodic work on shared module-scoped contexts, not on
private `requestAnimationFrame` loops and `setInterval` timers: the animation frame bus
schedules every frame-driven surface, its CSS animation registrar flips the pure-CSS
animation switch beside it, the cron bus carries one-off and repeating timers, and the
visibility-aware interval bus pauses data polling while the page is hidden. The page
lifecycle context is the one source of `visible` and `online` they and every other
observer read. This page owns the runtime shapes of those schedulers; the animation
library and its presets live in [Animation System](../guides/01-animation-system.md) and
[Animation](../system/animation.md).

## The frame bus

`onFrame(callback, priority?)` registers a callback that receives a `FrameContext`
(`delta`, `elapsed`, `now`) on every frame and returns an `AnimationHandle` whose
`disconnect()` removes it. Three tiers share one rAF loop: `sync` runs every animation
frame and is the default; `normal` runs at a ≈30 fps budget; `idle` runs at a ≈0.5 fps
budget for cheap background sampling. Every tier's delta measures the callback's own
elapsed time, clamped on `normal`/`idle` so a hiccup stalls motion instead of teleporting
it; `origin` and `prev` advance only while the bus has work, so an idle gap never becomes
one giant delta.

`onceFrame(callback)` runs once on the next frame. `scheduleFrame(callback)` returns a
handle for the same one-shot with a disconnect; `scheduleEvery(callback, intervalMs)` and
`scheduleAfter(callback, delayMs)` run on the same rAF clock (so they pause while the tab
is hidden and are parked by reduced motion), and `reportTransition(durationMs)` keeps the
bus awake for the length of a transition that no callback owns. `setReducedMotion(flag)`
parks every frame callback and re-asserts the CSS animation switch in one call;
`isAnimationParked()` answers whether frames can arrive at all; `notifyScrollStart()`
holds `normal` callbacks back during scroll settling. `onFrame` is not a private loop: a
component that needs a per-frame callback joins this bus or keeps its state on a
component-scoped animation composable.

## The timers, the page lifecycle and the CSS animation switch

The cron bus is the bare timer surface: `scheduleCron(cb, intervalMs)` and
`scheduleCronAfter(cb, delayMs)` return a handle with `disconnect()` and wrap
`setInterval`/`setTimeout` with no frame clock and no visibility pause. It exists for
cron-grade callers such as toast auto-dismiss and provides no inspectable state beyond
liveness. The interval bus is the data-polling surface: `scheduleInterval(cb, intervalMs)`
(floor 16 ms) and `scheduleIntervalAfter(cb, delayMs)` pause their slots while
`document.hidden`, fire once immediately when a due schedule survives a hidden period
(catch-up), and continue the cadence — and because this is data, not animation, reduced
motion does not park them. A throwing interval callback is reported and drops its own
slot rather than taking the shared machinery down.

The page lifecycle context is the single subscription source under that machinery:
`usePageLifecycle()` returns readonly `visible` and `online` refs,
`onPageLifecycle(listener)` returns an unsubscribe function for a framework-free
callback, and `pageLifecycleState()` is an imperative snapshot probe. One lazy listener
set for `visibilitychange`, `online` and `offline` fans out to every consumer; SSR reads
the defaults and never installs the listeners.

The CSS animation registrar complements the frame bus for keyframes animations:
`listCssAnimations()` returns the registered `name`/`infinite` entries sorted by name,
`isCssAnimationsEnabled()` reads `html[data-css-animations]`, and
`setCssAnimationsEnabled(enabled)` flips it. `setReducedMotion(true)` calls the same
switch, so the frame scheduler and pure-CSS animations park together; the
`useReducedMotion(getUserPref?)` boot latch is the one-shot helper that wires the system
preference into both and toggles the `reduce-motion` class on `<html>`. A component that
gates its own motion on the preference uses a per-query `useMediaQuery` subscription
instead. `composables/useAnimationLoop` is an older subpath-only rAF loop
(`onAnimationFrame`/`useAnimationLoop`) with no caller in the library; it is not a second
public scheduler — new callbacks join this bus.

## A working example: counting frames

The card subscribes to the frame bus on its `normal` tier, schedules one `onceFrame` and
one `scheduleFrame`, and disconnects every handle on unmount; `elapsed` is the bus's own
clock, not a local timer. The default tier is `sync`; `normal` keeps the card light while
the frame count stays live.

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

The card ticks about thirty times a second while it is mounted and stops the moment the
section unmounts: there is no timer to clear and no callback left on the bus. When
reduced motion is on, the count freezes with every other frame callback in the page.

## A working example: polling, timers and lifecycle

The second card combines the visibility-aware interval bus, a cron one-shot and the
shared lifecycle refs. The tick count pauses while the tab is hidden and catches up on
return, while the `scheduleCronAfter` countdown runs on a bare timer; the status line
reads the parked flag, the CSS animation switch and the registered animation count
without changing any of them.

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

`visible` and `online` re-render the card the moment the browser fires the lifecycle
event, and `disconnect()` on unmount removes both slots from their buses. The line never
calls `setReducedMotion` or `setCssAnimationsEnabled`; those are global switches owned by
the host bootstrap.

## Who consumes it

- **Frame-driven components and composables** — `HkMediaVisualizer`, `HkSerpentineUnlock`,
  `HkPasswordSurface`, `HkSettingsDialog`, `HkScrollContainer`, `HkWindowedItem`,
  `HkTable`, `HkPopover`, `HkModal`, `HkWaterfall` and `HkStepFlow`, plus `useApproachEnd`,
  `useOverlayScrollbar`, `useSizeMorph` and `useReportedTransition`, read the frame bus
  (`onFrame`, `onceFrame`, `scheduleFrame`, `reportTransition`).
- **Frame-bus consumers in the theme family** — `useBackgroundLuminance` samples on the
  `idle` tier and `wallpaperShaderRenderer` renders on the `normal` tier; the
  `Minimap3DEngine` host contract wires `addPostRender` to `onFrame`.
- **Timer consumers** — the toast store's auto-dismiss uses `scheduleCronAfter`; the
  overlay scrollbar, reported transitions and the theme clock use `scheduleCronAfter` and
  `scheduleInterval`; `useAutoRefresh`, `useWallpaper` and `HkPasswordSurface` poll
  through `scheduleInterval`, so every connected surface stops polling while the tab is
  hidden.
- **Lifecycle consumers** — `intervalBus` subscribes through `onPageLifecycle`; the chest
  re-exports the context, and host surfaces read `usePageLifecycle`, `onPageLifecycle`
  and `pageLifecycleState`.
- **The runtime registry** — the animation bus, cron bus, interval bus and page lifecycle
  report themselves as `animationBus`, `cronBus`, `intervalBus` and `pageLifecycle`
  (`readHkRuntime`); the animation bus exposes live tier counts and a
  `writeHkRuntime("animationBus", { type: "setReducedMotion", value })` op.

## What does not belong

A new private `requestAnimationFrame` loop or `setInterval` is a fork of these contexts:
it re-learns the tier throttling, the reduced-motion park, the hidden-tab pause and the
cleanup discipline that already exist. Data polling belongs on `scheduleInterval`, never
on `scheduleEvery` (which reduced motion parks) and not on a bare cron timer (which keeps
firing in a hidden tab). Animation API and presets belong to
[Animation System](../guides/01-animation-system.md) and [Animation](../system/animation.md);
this page states the shared scheduler shapes only. There is no Rust mirror of these buses:
`hikari-animation`'s `AnimationProvider` is a different API and the fence workspace does
not depend on it, so no Rust fence appears here.

## Related pages

- [Animation System](../guides/01-animation-system.md) — the animation guide and presets.
- [Animation](../system/animation.md) — the Rust animation system.
- [TransitionContainer](../components/transition-container.md) — the transition budget and
  CSS animation switch in a component surface.
- [WallpaperBackdrop](../components/wallpaper-backdrop.md) — the wallpaper layer that
  samples on the `idle` tier.
- [Toast](../components/toast.md) — the toast stack whose auto-dismiss rides `cronBus`.
- [Scroll: One Scope, One Arbiter](./scroll.md) — the scroll context that uses
  `notifyScrollStart`.
