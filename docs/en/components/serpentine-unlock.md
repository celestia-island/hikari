---
title: SerpentineUnlock
icon: spline
component:
  layer: layer3
  group: status-feedback
  order: 612
  vue: HkSerpentineUnlock
  parent: delete-gate-window
---

# SerpentineUnlock

- It is **not a captcha**: nothing is verified server-side. It exists so that a destructive action costs enough motor attention that it cannot happen by accident or muscle memory.
- Reach for it inside a delete window ([DeleteGateWindow](./delete-gate-window.md) mounts it as the only confirm control); mount it directly only when a host owns the surrounding confirmation itself.
- A confirmation that just needs a decision is [HkConfirmDialog](./confirm-dialog.md); this control's cost is the point, so it belongs on irreversible acts.

## Import

```tsx
import { HkSerpentineUnlock } from "@celestia-island/hikari";
```

`HkSerpentineUnlock` is Vue-only: `packages/components/src` has no `serpentine_unlock.rs` and no `pub fn SerpentineUnlock`, so the Rust side of this page has no counterpart in this wave. Three string props are required — `label`, `grabHint`, `trackingHint`; everything else (`seed`, `turns`, `tone`, `disabled`, `resetKey`) is optional tuning, and `tone` defaults to `"danger"`.

## The lane and the handle

The lane is generated per mount: a three-row polyline that starts at the left edge on the vertical centre line, makes 3–5 seeded 90° turns with strictly alternating horizontal and vertical legs, and ends at the right edge back on the centre line with a horizontal final leg. `turns` is the corner-count range `[min, max]`; the drawn count is a seeded pick inside it snapped to a constructible odd value, so an even request clamps **down** and the default is `[3, 5]`.

`seed` makes the lane reproducible — omit it in production (a fresh maze per mount is the intended behaviour) and pass a fixed number for tests and design review. `label` names what is about to happen ("this workspace"); `grabHint` is the instruction before the handle is grabbed and `trackingHint` the one while the walk is in progress.

```hikari tsx
import { HkSerpentineUnlock } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "520px" };

export default () => (
  <div style={column}>
    <HkSerpentineUnlock
      label="this workspace"
      grabHint="Hold the handle and follow the lane"
      trackingHint="Keep going"
      seed={7}
    />
    <HkSerpentineUnlock
      label="this account"
      grabHint="Hold the handle and trace the whole lane"
      trackingHint="Keep going — release only at the end"
      turns={[5, 7]}
      tone="danger"
      seed={11}
    />
  </div>
);
```

`tone` is `"danger"` by default (the delete-class emphasis) and `"default"` for a neutral gate; the modifier class is `hk-serpentine--danger`. The lane itself is a plain SVG polyline under `aria-hidden`, with a travelled overlay drawn by `stroke-dashoffset` — the visual progress is decoration, the *announced* progress is the hint line.

## Tracking, release and the snap-back

A press within 24px of the resting handle grabs it; a stray click elsewhere on the lane is ignored first, so a fumble cannot kill a running snap-back. While tracking, the pointer is projected onto the lane (nearest point) and progress is the projected arc fraction — the lane's arc is longer than its x span because of the vertical legs, so reaching the far edge lands exactly at 1. The tracking is forgiving by design: within 30px of the lane the handle follows, outside it the handle holds where it is (a touch wobble must not cost the walk), and there is no failure state.

Release at 98% or more confirms; any earlier release emits `cancel(progress)` and springs the handle back. Under `prefers-reduced-motion: reduce` the spring collapses to an instant reset. `disabled` makes the gate inert and takes it out of the Tab order; `resetKey` snaps the handle back and clears a confirmed state after an external cancel.

```hikari tsx
import { HkSerpentineUnlock } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";
import { ref } from "vue";

const wrap: CSSProperties = { display: "grid", gap: "12px", width: "520px" };
const busy = ref(false);
const resetKey = ref(0);
const status = ref("Idle");

export default () => (
  <div style={wrap}>
    <HkSerpentineUnlock
      label="this workspace"
      grabHint="Hold the handle and follow the lane"
      trackingHint="Keep going"
      disabled={busy.value}
      resetKey={resetKey.value}
      seed={3}
      onConfirm={() => { busy.value = true; status.value = "Confirmed — deleting…"; }}
      onCancel={(progress: number) => { status.value = `Released at ${Math.round(progress * 100)}%`; }}
    />
    <button type="button" onClick={() => { busy.value = false; resetKey.value += 1; status.value = "Idle"; }}>
      Re-arm
    </button>
    <p style={{ margin: 0, fontSize: "13px" }}>{status.value}</p>
  </div>
);
```

The re-arm button is the host's own: it clears `disabled` and bumps `resetKey`, which is exactly the external-cancel path the prop exists for. The gate reads `disabled` at every pointer and keyboard entry point, so a parent that flips it while the deletion runs freezes the gate rather than racing it.

## The keyboard path

The gate is focusable and its whole job is reachable without a pointer: focus it, hold `Space` to grab the handle, steer with the arrow keys — each press advances one of twenty steps along the lane — release, and press `Enter` at the goal. `Escape` cancels at the current progress.

```hikari tsx
import { HkSerpentineUnlock } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", width: "520px" };

export default () => (
  <div style={column}>
    <HkSerpentineUnlock
      label="this workspace"
      grabHint="Press Space to grab, then steer with the arrow keys"
      trackingHint="Keep going, then press Enter at the end"
      tone="default"
      seed={2}
    />
    <p style={{ margin: 0, fontSize: "13px" }}>
      Keyboard: Space grabs, the arrow keys walk, Enter confirms at the goal, Escape cancels.
    </p>
  </div>
);
```

The `tone="default"` gate above is the neutral variant — the same walk without the danger emphasis, which is the right shape for a "transfer ownership" style act whose consequences are reversible.

**Vue-only.** There is no Rust twin for this component, so every example on this page is TSX-only; the delete window that hosts it has no Rust composition either, and a Rust host that needs a deliberate gate builds one beside the mirrored modal.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `label` | `String` | — | ✓ |
| `grabHint` | `String` | — | ✓ |
| `trackingHint` | `String` | — | ✓ |
| `seed` | `Number` | `null` | — |
| `turns` | `asPropType<[number, number]>(Array)` | `null` | — |
| `tone` | <code>String as PropType&lt;"default" &#124; "danger"&gt;</code> | `"danger"` | — |
| `disabled` | `Boolean` | `false` | — |
| `resetKey` | `Number` | `0` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `confirm` | — |
| `cancel` | `number` |

<!-- api:end -->

## Accessibility

- The gate root is `role="group"` named by `label`, so the group announces what it is about to do ("this workspace, group") and contains the walk.
- It is a Tab stop (`tabindex="0"` while enabled, `-1` while `disabled`) with a complete keyboard path — `Space` to grab, arrow keys to steer, `Enter` to confirm at the goal, `Escape` to cancel — so the gesture is never pointer-only.
- The hint line is `aria-live="polite"` and reports progress in 20% bands (0, 20, 40, 60, 80, 100), recomputed in both directions: the walk gives a screen-reader user the same waypoints the visual progress bar gives everyone else.
- The lane SVG and the handle are `aria-hidden` decoration: nothing about the polyline is exposed, so the geometry can change per mount without a screen reader ever meeting a meaningless shape.
- After a completed walk, while the parent acts on it, the gate is `aria-busy` and the hint line shows a spinner rather than a success mark — the gate does not know whether the parent's action succeeded, and a check mark would claim a completion it does not own. **Source defect:** the gate root renders `aria-busy="true"` only while an attempt is confirmed — the state before the walk and during it carries nothing, and the attribute is never paired with the busy phase the parent actually owns (the spinner in the hint line). A screen reader therefore hears the moving hint text with no busy indication on the group while the deletion runs.
- `prefers-reduced-motion: reduce` replaces the snap-back spring with an instant reset; the gate's behaviour is unchanged, only the motion is dropped.

## Related components

- [DeleteGateWindow](./delete-gate-window.md) — the confirmation window that mounts this gate as its only confirm control, in `danger` tone.
