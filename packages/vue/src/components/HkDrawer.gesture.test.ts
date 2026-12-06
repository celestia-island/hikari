import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, defineComponent, h, nextTick, ref } from "vue";

import HkDrawer, {
  DRAG_DISMISS_FRACTION,
  isSideDock,
  DRAG_FLICK_PX,
  DRAG_FLICK_VELOCITY,
  DRAG_INTENT_PX,
  drag_clamped_dx,
  drag_locks_horizontal,
  drag_release_decision,
} from "./HkDrawer";

/**
 * Touch drag-to-close (2026-12-06 user ruling: the drawer must follow the
 * finger). Two layers, pinned separately:
 *
 * 1. The PURE decision core — `drag_locks_horizontal` (the axis lock),
 *    `drag_release_decision` (dismiss vs snap-back) and `drag_clamped_dx`
 *    (the finger-follow clamp) are table-tested with no DOM at all, so the
 *    thresholds are auditable at a glance.
 * 2. The component wiring — pointerType gating (touch/pen only), the
 *    finger-follow frame, the release handoff (close keeps the dragged
 *    transform for the machine's closing pair; reset clears it), and the
 *    pointercancel → reset path.
 *
 * MUT: deleting the pointer listeners from the panel, widening the gate to
 * mouse pointers, or flipping a decision threshold turns its case RED.
 */

// ── pure decision core ──────────────────────────────────────────────

describe("isSideDock (pure classification)", () => {
  // MUT: inverting the predicate (e.g. `side === "bottom"`) turns this table
  // red — the component-level "never tracks" cases cannot (their other gates
  // mask the dock branch), so this is the predicate's only direct observer.
  it("admits exactly the left/right docks", () => {
    expect(isSideDock("left")).toBe(true);
    expect(isSideDock("right")).toBe(true);
    expect(isSideDock("top")).toBe(false);
    expect(isSideDock("bottom")).toBe(false);
  });
});

describe("drag_release_decision (pure table)", () => {
  const W = 320;

  it("pins the exported thresholds to the audited values", () => {
    // MUT: retuning any of these constants turns this case red.
    expect(DRAG_DISMISS_FRACTION).toBe(0.35);
    expect(DRAG_FLICK_PX).toBe(24);
    expect(DRAG_FLICK_VELOCITY).toBe(0.5);
    expect(DRAG_INTENT_PX).toBe(8);
  });

  // 0.35 × 320px pinned as a LITERAL (112): deriving it from
  // `DRAG_DISMISS_FRACTION` would co-drift with the constant under test and
  // make a quiet retune (0.35 → 0.40) invisible to this table —
  // mutation-round M1 evidence (2026-12-06).
  // MUT: retuning DRAG_DISMISS_FRACTION or this literal turns this case red.
  const threshold = 112;

  it("dismisses past the 0.35 width fraction, and ONLY past it", () => {
    // The strict boundary: exactly 0.35 is a snap-back, one pixel more is
    // a dismissal (left closes leftward — negative dx).
    expect(drag_release_decision(-threshold, W, 0, "left")).toBe("reset");
    expect(drag_release_decision(-threshold - 0.5, W, 0, "left")).toBe("close");
    expect(drag_release_decision(-W, W, 0, "left")).toBe("close");
    // Right drawer mirrors: positive dx closes.
    expect(drag_release_decision(threshold, W, 0, "right")).toBe("reset");
    expect(drag_release_decision(threshold + 0.5, W, 0, "right")).toBe("close");
  });

  it("keeps a slow short drag (below both thresholds)", () => {
    expect(drag_release_decision(-20, W, 0.1, "left")).toBe("reset");
    expect(drag_release_decision(-10, W, 0, "left")).toBe("reset");
    expect(drag_release_decision(0, W, 0, "left")).toBe("reset");
  });

  it("never dismisses a drag TOWARD the open direction, however far", () => {
    // A left drawer dragged rightward (deeper open — the panel is clamped
    // at its docked edge anyway) must not close, even at flick velocity.
    expect(drag_release_decision(200, W, 2, "left")).toBe("reset");
    expect(drag_release_decision(-200, W, -2, "right")).toBe("reset");
  });

  it("dismisses a fast short flick, and only a genuinely fast one", () => {
    // 30px < 112 but past DRAG_FLICK_PX with 0.75px/ms toward close.
    expect(drag_release_decision(-30, W, -0.75, "left")).toBe("close");
    expect(drag_release_decision(30, W, 0.75, "right")).toBe("close");
    // Both flick legs are strict: short of the distance, or short of the
    // velocity, it snaps back.
    expect(drag_release_decision(-(DRAG_FLICK_PX), W, -1, "left")).toBe("reset");
    expect(drag_release_decision(-30, W, -DRAG_FLICK_VELOCITY, "left")).toBe("reset");
    // A flick in the OPENING direction at high speed is still a reset.
    expect(drag_release_decision(-30, W, 3, "left")).toBe("reset");
  });

  it("resets on a non-positive width (unmeasured panel)", () => {
    expect(drag_release_decision(-500, 0, -5, "left")).toBe("reset");
    expect(drag_release_decision(-500, -320, -5, "left")).toBe("reset");
  });
});

describe("drag_locks_horizontal (pure table)", () => {
  it("locks only past the intent threshold AND horizontally dominant", () => {
    expect(drag_locks_horizontal(DRAG_INTENT_PX + 1, 0)).toBe(true);
    expect(drag_locks_horizontal(-(DRAG_INTENT_PX + 1), 2)).toBe(true);
    // Exactly at the threshold: not yet (strict >).
    expect(drag_locks_horizontal(DRAG_INTENT_PX, 0)).toBe(false);
    // Vertical-dominant travel: native scrolling owns the gesture.
    expect(drag_locks_horizontal(30, 40)).toBe(false);
    expect(drag_locks_horizontal(0, DRAG_INTENT_PX + 1)).toBe(false);
    // Sub-threshold jitter on both axes: keep waiting.
    expect(drag_locks_horizontal(3, 3)).toBe(false);
  });
});

describe("drag_clamped_dx (pure table)", () => {
  it("clamps the left dock to [-width, 0] and the right to [0, width]", () => {
    expect(drag_clamped_dx(-50, 320, "left")).toBe(-50);
    expect(drag_clamped_dx(-400, 320, "left")).toBe(-320);
    expect(drag_clamped_dx(50, 320, "left")).toBe(0);
    expect(drag_clamped_dx(50, 320, "right")).toBe(50);
    expect(drag_clamped_dx(400, 320, "right")).toBe(320);
    expect(drag_clamped_dx(-50, 320, "right")).toBe(0);
    // Unmeasured width never moves the panel.
    // MUT: dropping the `!(width > 0)` reset arm turns "resets on a
    // non-positive width" red (mutation round, 2026-12-06: 1 failed / 15).
    expect(drag_clamped_dx(-50, 0, "left")).toBe(0);
  });
});

// ── component wiring ────────────────────────────────────────────────

const mounts: ReturnType<typeof createApp>[] = [];
const containers: HTMLElement[] = [];

afterEach(async () => {
  for (const app of mounts.splice(0)) app.unmount();
  for (const el of containers.splice(0)) el.remove();
  await new Promise((resolve) => setTimeout(resolve, 0));
});

/** Controlled clock: real performance.now() stands still between
 *  synchronous dispatchEvent calls, so a flick's px/ms velocity would
 *  collapse to 0/0. The tests drive time explicitly. */
let now = 0;
let clockInstalled = false;
function installClock(): void {
  if (clockInstalled) return;
  vi.spyOn(performance, "now").mockImplementation(() => now);
  clockInstalled = true;
}

function pointer(type: string, clientX: number, opts: { pointerType?: string; pointerId?: number; clientY?: number } = {}) {
  return new PointerEvent(type, {
    bubbles: true,
    clientX,
    clientY: opts.clientY ?? 300,
    pointerId: opts.pointerId ?? 1,
    pointerType: opts.pointerType ?? "touch",
  });
}

interface Mounted {
  panel: HTMLElement;
  overlay: HTMLElement;
  open: { value: boolean };
}

async function mountDrawer(extra: Record<string, unknown> = {}): Promise<Mounted> {
  const open = ref(true);
  const container = document.createElement("div");
  document.body.appendChild(container);
  containers.push(container);
  const Wrapper = defineComponent({
    setup() {
      return () =>
        h(HkDrawer, {
          modelValue: open.value,
          side: "left",
          title: "Nav",
          ...extra,
          "onUpdate:modelValue": (v: boolean) => { open.value = v; },
        }, { default: () => h("div", "content") });
    },
  });
  const app = createApp(Wrapper);
  mounts.push(app);
  app.mount(container);
  // The machine settles on the microtask queue under happy-dom's zero
  // CSS durations — two ticks put it in the open phase.
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 0));
  await nextTick();
  const panel = document.body.querySelector<HTMLElement>(".hk-drawer-panel")!;
  const overlay = document.body.querySelector<HTMLElement>(".hk-drawer-overlay")!;
  // happy-dom lays nothing out: pin the panel width the drag code reads.
  Object.defineProperty(panel, "offsetWidth", { configurable: true, get: () => 320 });
  return { panel, overlay, open };
}

describe("HkDrawer touch drag-to-close (component)", () => {
  it("follows the finger and dismisses past the width fraction, keeping the transform for the closing pair", async () => {
    installClock();
    now = 0;
    const { panel, overlay, open } = await mountDrawer();

    panel.dispatchEvent(pointer("pointerdown", 200));
    now = 50;
    panel.dispatchEvent(pointer("pointermove", 160)); // |dx|=40 > 8: locks
    // The inline frame is imperative (synchronous); the dragging class is
    // a Vue ref — it lands on the next patch.
    expect(panel.style.transform).toBe("translateX(-40px)");
    await nextTick();
    expect(panel.classList.contains("hk-drawer-dragging"), "dragging class on while following").toBe(true);
    // The scrim's dim follows the remaining distance: 1 - 40/320.
    expect(overlay.style.opacity).toBe("0.875");

    now = 90;
    panel.dispatchEvent(pointer("pointermove", 140)); // dx=-60, velocity -0.5px/ms
    expect(panel.style.transform).toBe("translateX(-60px)");
    expect(overlay.style.opacity).toBe(String(1 - 60 / 320));

    // Slow drag (velocity at the flick gate but not past it), 60 < 112
    // (0.35 × 320): release snaps back, drawer stays open…
    now = 91;
    panel.dispatchEvent(pointer("pointerup", 140));
    expect(open.value).toBe(true);
    await nextTick();
    expect(panel.classList.contains("hk-drawer-dragging")).toBe(false);

    // …then a longer drag dismisses. The release-close handoff KEEPS the
    // dragged transform — the machine's closing pair (leave-from declares
    // no transform, leave-to the full slide) animates FROM this position.
    now = 120;
    panel.dispatchEvent(pointer("pointerdown", 200));
    now = 140;
    panel.dispatchEvent(pointer("pointermove", 60)); // dx=-140 > 112
    now = 141;
    panel.dispatchEvent(pointer("pointerup", 60));
    expect(open.value, "the close channel fired (update:modelValue false)").toBe(false);
    expect(panel.style.transform).toBe("translateX(-140px)");
    // The scrim keeps the dragged dim for its own leave fade (0 → from the
    // dimmed level), instead of jumping back to 1.
    expect(overlay.style.opacity).toBe(String(1 - 140 / 320));
  });

  it("a fast short flick dismisses through the velocity leg", async () => {
    installClock();
    now = 0;
    const { panel, open } = await mountDrawer();

    panel.dispatchEvent(pointer("pointerdown", 200));
    now = 20;
    panel.dispatchEvent(pointer("pointermove", 185)); // locks at |dx|=15
    now = 40;
    panel.dispatchEvent(pointer("pointermove", 170)); // velocity -0.75px/ms
    now = 41;
    panel.dispatchEvent(pointer("pointerup", 170));
    // 30px < 112, but the flick legs (30 > 24px, 0.75 > 0.5px/ms) dismiss.
    expect(open.value).toBe(false);
  });

  it("a vertical-dominant drag abandons tracking and never moves the panel", async () => {
    installClock();
    now = 0;
    const { panel, overlay, open } = await mountDrawer();

    panel.dispatchEvent(pointer("pointerdown", 200, { clientY: 100 }));
    now = 20;
    panel.dispatchEvent(pointer("pointermove", 205, { clientY: 140 })); // dy=40 > |dx|=5
    expect(panel.style.transform).toBe("");
    expect(panel.classList.contains("hk-drawer-dragging")).toBe(false);
    now = 21;
    panel.dispatchEvent(pointer("pointerup", 205, { clientY: 140 }));
    expect(open.value).toBe(true);
    expect(overlay.style.opacity).toBe("");
  });

  it("pointercancel resets in place (native scrolling took the pointer)", async () => {
    installClock();
    now = 0;
    const { panel, overlay, open } = await mountDrawer();

    panel.dispatchEvent(pointer("pointerdown", 200));
    now = 20;
    panel.dispatchEvent(pointer("pointermove", 160));
    expect(panel.style.transform).toBe("translateX(-40px)");
    panel.dispatchEvent(pointer("pointercancel", 160));
    expect(panel.style.transform, "the frame is cleared").toBe("");
    expect(overlay.style.opacity, "the scrim dim is restored").toBe("");
    expect(open.value).toBe(true);
    expect(panel.classList.contains("hk-drawer-dragging")).toBe(false);
  });

  it("mouse pointers never start the gesture (press-drag is text selection)", async () => {
    const { panel, overlay, open } = await mountDrawer();

    panel.dispatchEvent(pointer("pointerdown", 200, { pointerType: "mouse" }));
    panel.dispatchEvent(pointer("pointermove", 60, { pointerType: "mouse" }));
    panel.dispatchEvent(pointer("pointerup", 60, { pointerType: "mouse" }));
    expect(panel.style.transform).toBe("");
    expect(panel.classList.contains("hk-drawer-dragging")).toBe(false);
    expect(overlay.style.opacity).toBe("");
    expect(open.value).toBe(true);
  });

  it("a non-closable drawer never tracks (the gesture is a close channel)", async () => {
    const { panel, open } = await mountDrawer({ closable: false });

    panel.dispatchEvent(pointer("pointerdown", 200));
    panel.dispatchEvent(pointer("pointermove", 60));
    panel.dispatchEvent(pointer("pointerup", 60));
    expect(panel.style.transform).toBe("");
    expect(open.value).toBe(true);
  });

  it("a top sheet never tracks (the gesture exists for the left/right docks)", async () => {
    const open = ref(true);
    const container = document.createElement("div");
    document.body.appendChild(container);
    containers.push(container);
    const app = createApp({
      setup() {
        return () =>
          h(HkDrawer, {
            modelValue: open.value,
            side: "top",
            title: "Sheet",
            "onUpdate:modelValue": (v: boolean) => { open.value = v; },
          }, { default: () => h("div", "content") });
      },
    });
    mounts.push(app);
    app.mount(container);
    await nextTick();
    await new Promise((resolve) => setTimeout(resolve, 0));
    await nextTick();
    const sheet = document.body.querySelector<HTMLElement>(".hk-drawer-panel")!;
    Object.defineProperty(sheet, "offsetWidth", { configurable: true, get: () => 320 });

    sheet.dispatchEvent(pointer("pointerdown", 200));
    sheet.dispatchEvent(pointer("pointermove", 60));
    sheet.dispatchEvent(pointer("pointerup", 60));
    expect(sheet.style.transform).toBe("");
    expect(open.value).toBe(true);
  });
});
