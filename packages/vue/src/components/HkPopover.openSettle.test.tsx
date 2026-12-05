/**
 * Regression rig for the open-settle direct write (chest, 2026-12-06):
 * the anchored popover's FIRST reactive position is a PROVISIONAL —
 * computeInitialCoords runs before the panel body mounts, so the
 * unmounted panel measures 0 wide and an `align: end` placement lands
 * the host at the ANCHOR'S RIGHT EDGE. computePosition corrects that
 * in a later flush — and between the mounting patch and the correcting
 * patch, a TransitionGroup inside the slot (the notification bell's
 * HkListTransition rows) measures its rows at BOTH positions and
 * FLIP-glidles them sideways across the whole panel width: the user
 * video shows the notification center's rows flying in right-to-left
 * on every open, transform-only, no fade — the move track's exact
 * signature, dx = anchor.right − final.left.
 *
 * The fix writes the computed coords into the host element
 * SYNCHRONOUSLY inside computePosition — in the same task, before the
 * browser can paint or any later render can measure — and only then
 * publishes the reactive coords (whose patch must agree byte-for-byte
 * or it would move the panel again).
 *
 * The load-bearing pin is the TransitionGroup one: happy-dom does no
 * layout, so the rig STUBS the geometry the FLIP machinery reads
 * (row rects derived from the host's CURRENT inline left AND top —
 * gated on `position: fixed`, since a real browser ignores offsets on
 * a static box — and the computed transition answer that
 * `hasCSSTransform` probes the move clone with). HkNotificationBell
 * itself is deliberately NOT mounted here — the rig emulates the
 * geometry its rows present to TransitionGroup (a keyed row in a
 * move-enabled group inside the popover slot), which is the whole
 * interface the defect runs through. With the fix, the group never
 * sees the host move — no move class is ever stamped and no translation
 * is ever applied to the row. With the direct write rolled back, the
 * group measures the provisional→final delta and applies a translation
 * to the row. The pin watches that transform WRITE, not the move
 * class: a later FLIP cycle's `callPendingCbs` clears the class, and
 * happy-dom never fires transitionend, so only the write is a reliable
 * observable — the test goes red.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, defineComponent, h, nextTick, ref } from "vue";

import HkListTransition from "./HkListTransition";
import HkPopover from "./HkPopover";

const mounts: ReturnType<typeof createApp>[] = [];
const containers: HTMLElement[] = [];

afterEach(() => {
  for (const app of mounts.splice(0)) app.unmount();
  for (const el of containers.splice(0)) el.remove();
  document.body
    .querySelectorAll(".hk-popover-panel, .hk-popover-scrim")
    .forEach((el) => el.remove());
  vi.restoreAllMocks();
});

function rect(x: number, y: number, w: number, h: number): DOMRect {
  return { x, y, width: w, height: h, top: y, left: x, right: x + w, bottom: y + h, toJSON: () => ({}) } as DOMRect;
}

/** The anchored popover of the rig: bottom-end (the bell panel's own
 *  placement — the align whose provisional lands at the anchor's right
 *  edge), a fixed-size panel, one keyed list row in a HkListTransition. */
function mountRig(anchor: HTMLElement) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  containers.push(container);
  anchor.textContent = "anchor";
  container.appendChild(anchor);

  const open = ref(false);
  const Wrapper = defineComponent({
    setup() {
      return () =>
        h(HkPopover, {
          modelValue: open.value,
          "onUpdate:modelValue": (v: boolean) => { open.value = v; },
          anchorRef: anchor,
          placement: "bottom-end",
        }, {
          default: () =>
            h(HkListTransition, { tag: "ul", variant: "pop", move: true }, {
              default: () => [h("li", { key: "r1", class: "demo-row" }, "row")],
            }),
        });
    },
  });
  const app = createApp(Wrapper);
  mounts.push(app);
  app.mount(container);
  return open;
}

function currentHost(): HTMLElement {
  const panels = document.body.querySelectorAll<HTMLElement>(".hk-popover-panel");
  return panels[panels.length - 1]!.parentElement!;
}

function currentRow(): HTMLElement {
  return document.body.querySelector<HTMLElement>(".demo-row")!;
}

/** Geometry rig: the anchor and the panel answer fixed rects; a list
 *  row's viewport position is derived from the host's CURRENT inline
 *  style (the emulation of "the container moved under the row"), and a
 *  move clone answers the transition probe `hasCSSTransform` runs on
 *  it — without that answer the FLIP machinery never arms in this DOM.
 *  `rootZoom` reports a standardized CSS zoom on the document element
 *  (the chest DPI-scale shape): the anchored writes divide the visual
 *  coords by it, so a divergent direct write shows up as a host move
 *  the moment zoom ≠ 1. */
function stubLayout(anchor: HTMLElement, rootZoom?: string) {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    if (this === anchor) return rect(100, 20, 80, 32);
    if (this.classList.contains("hk-popover-panel")) return rect(0, 0, 200, 100);
    if (this.classList.contains("demo-row")) {
      const host = this.closest(".hk-popover-panel")?.parentElement;
      // Both axes the `bottom`/`end` family emits derive from the
      // host's CURRENT inline style, so a formatting divergence in
      // `left` or `top` moves the emulated row and stamps a FLIP — not
      // just the horizontal one the video happens to show. Scope, in
      // the honest form: the emulation reads `left` and `top` only, so
      // a divergence confined to the OTHER two keys is invisible here.
      // `bottom` is emitted by the `top` placement arm (HkPopover.tsx
      // emit block, 468-481): this rig never opens that arm, and the
      // only suite that does — rootzoom — asserts the binding's
      // zoom-scaled annotations rather than a settle, so no open-settle
      // pin covers it. `right` comes from the `left` arm, which no
      // suite exercises at all.
      // And the derivation is POSITION-GATED the way a real browser
      // is: left/top do not apply to a static box, so a host that lost
      // `position: fixed` parks the row at the unpositioned flow spot
      // instead of following the stale inline coords.
      const positioned = host ? host.style.position === "fixed" : false;
      const left = host && positioned ? parseFloat(host.style.left || "0") + 6 : 6;
      const top = host && positioned ? parseFloat(host.style.top || "0") + 80 : 86;
      return rect(left, top, 188, 32);
    }
    return rect(0, 0, 0, 0);
  });
  const original = window.getComputedStyle.bind(window);
  vi.spyOn(window, "getComputedStyle").mockImplementation(
    (el: Element, pseudo?: string | null): CSSStyleDeclaration => {
      const decl = original(el, pseudo ?? undefined);
      return new Proxy(decl, {
        get(target, prop, recv) {
          if (rootZoom !== undefined && prop === "zoom" && el === document.documentElement) {
            return rootZoom;
          }
          if (
            el.classList.contains("hk-list-pop-move") &&
            (prop === "transitionProperty" || prop === "transitionDuration" || prop === "transitionDelay")
          ) {
            // The move track's own signature: transform over the family
            // duration — exactly what a real browser computes on a row
            // carrying the class.
            if (prop === "transitionProperty") return "transform";
            if (prop === "transitionDuration") return "0.3s";
            return "0s";
          }
          const v = Reflect.get(target, prop, recv);
          return typeof v === "function" ? (v as (...a: unknown[]) => unknown).bind(target) : v;
        },
      });
    },
  );
}

async function settle() {
  for (let i = 0; i < 4; i++) {
    await nextTick();
    await new Promise((r) => setTimeout(r, 0));
  }
}

describe("HkPopover open-settle direct write", () => {
  it("never lets a TransitionGroup in the slot observe the provisional position as a move", async () => {
    window.innerWidth = 1200;
    window.innerHeight = 800;
    const anchor = document.createElement("button");
    stubLayout(anchor);
    const open = mountRig(anchor);

    open.value = true;
    // The host and its slot content are mounted by the opening flush —
    // at the provisional. From this instant, intercept every transform
    // write on the row: the FLIP machinery's only move signature is
    // `applyTranslation`'s synchronous `translate(dx, dy)` write (it
    // clears it again right away and lets the CSS transition play, so
    // neither the final inline value nor the move class — which a
    // following FLIP cycle's callPendingCbs also clears — is a reliable
    // observable; the WRITE is). The interception necessarily starts
    // AFTER the opening flush (the row only exists once it has run);
    // that is sound because the only writer this pin hunts —
    // TransitionGroup's move pass — runs in the post-flush queue of a
    // LATER flush (it needs a previous render to compare positions
    // against), never inside the opening flush itself.
    await nextTick();
    const row = currentRow();
    const transformWrites: string[] = [];
    let current = "";
    Object.defineProperty(row.style, "transform", {
      configurable: true,
      get: () => current,
      set: (v: string) => {
        transformWrites.push(v);
        current = v;
      },
    });

    await settle();

    const host = currentHost();
    // final: crossPos = 180 − 200 → gutter clamp 16; top = 32 + 4 = 56.
    expect(host.style.left).toBe("16px");
    expect(host.style.top).toBe("56px");

    // THE pin: with the direct write in place the group never sees the
    // host move, so the row never receives a single transform write.
    // Rolled back, TransitionGroup measures the row at the provisional
    // anchor-edge spot and then at the final one, and stamps
    // `translate(164px, 0px)` — the right-to-left glide of the user
    // video.
    expect(transformWrites).toEqual([]);
    expect(row.style.transform).toBe("");
  });

  it("keeps the direct write zoom-consistent with the binding (a divergent write moves the host)", async () => {
    // Zoom 2 (chest's DPI-scale shape): both writers divide the visual
    // coords by the root zoom, so the settled left is 16/2 = 8px. At
    // zoom 1 a direct write that skipped the division would be
    // indistinguishable from the binding's — under zoom it moves the
    // host (16px vs 8px) and two assertions catch it together: the
    // settled `left: 8px` check (the binding's value wins at settle, so
    // the DIVIDED value here is what proves the write divided) and the
    // zero-transform-write check (the host move between the divergent
    // write and the confirming patch is FLIP-stamped, translate(8px)).
    // Mutation-checked: `anchoredHostStyle(1, c)` turns this red on the
    // transform writes while the zoom-1 test stays green.
    window.innerWidth = 1200;
    window.innerHeight = 800;
    const anchor = document.createElement("button");
    stubLayout(anchor, "2");
    const open = mountRig(anchor);

    open.value = true;
    await nextTick();
    const row = currentRow();
    const transformWrites: string[] = [];
    let current = "";
    Object.defineProperty(row.style, "transform", {
      configurable: true,
      get: () => current,
      set: (v: string) => {
        transformWrites.push(v);
        current = v;
      },
    });

    await settle();

    const host = currentHost();
    expect(host.style.left).toBe("8px");
    expect(host.style.top).toBe("28px");
    expect(transformWrites).toEqual([]);
    expect(row.style.transform).toBe("");
  });

  it("keeps the reactive style and the direct write in exact agreement after settling", async () => {
    window.innerWidth = 1200;
    window.innerHeight = 800;
    const anchor = document.createElement("button");
    stubLayout(anchor);
    const open = mountRig(anchor);

    open.value = true;
    await settle();

    const host = currentHost();
    // The full inline style is exactly the anchored binding's shape —
    // a stray property, or a value the reactive binding disagrees with,
    // would move the panel in the confirming patch.
    const props = host.getAttribute("style")!.split(";").map((s) => s.trim()).filter(Boolean).sort();
    expect(props[0]).toBe("left: 16px");
    expect(props[1]).toBe("pointer-events: auto");
    expect(props[2]).toBe("position: fixed");
    expect(props[3]).toBe("top: 56px");
    expect(parseInt(props[4]!.split(": ")[1]!, 10)).toBeGreaterThan(0);
  });
});

describe("HkPopover sheet mode never receives the anchored direct write", () => {
  it("keeps the flush-docked sheet style through the open settle", async () => {
    // The direct write is guarded on the anchored branch, and the sheet
    // arm of `openingFrom` never enters computePosition (it anchors
    // nothing; a viewport crossing mid-flight CLOSES the surface), so
    // in the steady-state open the sheet host must not be restyled
    // after the mounting patch. This pin holds that contract from the
    // OUTSIDE, with two arms: (a) every PRIOR value of the host's
    // style attribute, captured by a pre-mount observer, must already
    // be the docked shape — no computed `top`/`left`/`bottom`/`right`
    // in px, and no non-fixed `position`; (b) the settled shape is
    // asserted key by key. Stated precisely, since a review measured
    // it: wiring positioning into the sheet arm's OWN nextTick does NOT
    // reach the write — at that point the host and panel refs are still
    // unset (the host mounts on the same render), so computePosition
    // returns at its `if (!anchor || !panel)` guard before either the
    // branch guard or the write is reached. That shape passes with the
    // guard kept AND with it dropped. What (a) does catch is the
    // combination that runs AFTER mount — a re-call once the refs
    // exist, or any later reposition — where the unguarded write lands
    // a computed left that the pre-write history preserves even though
    // the confirming patch repairs it (mutation-checked in that shape;
    // wiring alone, guard kept, stays green either way). Its
    // non-vacuity rests on the pre-write history and the settled-value
    // assertions above, not on intercepting the write itself. Known boundary: the rig's
    // viewport and rects match the anchored emulation, so a host move
    // repaired within the SAME task is invisible — the pin sees leaks
    // that survive into a later mutation delivery.
    window.innerWidth = 375;
    window.innerHeight = 700;
    window.dispatchEvent(new Event("resize"));
    try {
      // The wiring shape this pin hunts (positioning called for a sheet
      // surface) needs computePosition to survive its zero-size early
      // return, so the rig answers the two rects that path reads — the
      // same emulation the anchored pins use. Without it, happy-dom's
      // zero rects make computePosition bail before any write, and the
      // pin would pass for reasons unrelated to the guard.
      const anchor = document.createElement("button");
      vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
        if (this === anchor) return rect(100, 20, 80, 32);
        if (this.classList.contains("hk-popover-panel")) return rect(0, 0, 200, 100);
        return rect(0, 0, 0, 0);
      });
      const container = document.createElement("div");
      document.body.appendChild(container);
      containers.push(container);
      anchor.textContent = "anchor";
      container.appendChild(anchor);
      const open = ref(true);
      const Wrapper = defineComponent({
        setup() {
          return () =>
            h(HkPopover, {
              modelValue: open.value,
              "onUpdate:modelValue": (v: boolean) => { open.value = v; },
              anchorRef: anchor,
              sheetOnMobile: true,
            }, { default: () => h("div", { class: "pop-content" }, "content") });
        },
      });
      const app = createApp(Wrapper);
      mounts.push(app);
      // ── Timing-agnostic style observation ─────────────────────────
      // Attached to the teleport root BEFORE the mount, on the mutation
      // record list, so it sees EVERY style write the surface makes —
      // the mounting patch's own included. A comparison against a
      // post-mount baseline alone is not enough: a leak that lands
      // before the baseline is then overwritten by the confirming
      // reactive patch, and the baseline ends up comparing the repaired
      // state with itself (round-6 finding: the wired-positioning
      // Sampling the history instead of the final state makes the check
      // independent of WHAT repaired a value and of when the repair ran.
      // The record carries the PRE-mutation value (`oldValue`), not a
      // live read: reading `getAttribute` inside the callback samples the
      // attribute as it is when the microtask drains, so a value replaced
      // between the mutation and its delivery would otherwise never be
      // seen at all.
      // Stated precisely, so the claim matches what is enforced:
      //  - a record whose `oldValue` is null is the attribute's FIRST
      //    appearance (the mounting patch) and carries no earlier shape,
      //    so it is skipped — the mounting write is exempt;
      //  - what the pin therefore proves is that no leak SURVIVES into a
      //    later style mutation, not that none ever occurred inside the
      //    mount task: a leak written and repaired within that one task
      //    leaves no retrievable prior value and is out of range
      //    (reviewed and measured, recorded as a boundary rather than
      //    papered over);
      //  - the settled-value assertions below catch a leak that outlives
      //    the mount task.
      const styleHistory: string[] = [];
      const styleObserver = new MutationObserver((records) => {
        for (const r of records) {
          if (r.attributeName === "style") {
            const before = r.oldValue;
            // `null` = the attribute did not exist before this write;
            // there is no earlier shape to judge.
            if (before !== null) styleHistory.push(before);
          }
        }
      });
      styleObserver.observe(document.body, {
        attributes: true,
        attributeOldValue: true,
        attributeFilter: ["style"],
        subtree: true,
      });
      try {
        app.mount(container);
      } catch (err) {
        styleObserver.disconnect();
        throw err;
      }

      // The mounting patch applies the sheet binding's shape; from here
      // on the host's style attribute must not leave that shape. This is
      // neither a baseline comparison nor an interception of the write
      // itself — a post-mount baseline compares the repaired state with
      // itself, and `Object.defineProperty(host.style, …)` shadows
      // only the named-property accessor (it misses `setProperty` /
      // `cssText` writers and swallows same-name writes into the
      // shadow), and a MutationObserver installed after the mounting
      // patch is too late for a writer that runs in the sheet arm's own
      // nextTick — both shapes were caught by review as inert. The
      // observation above is installed BEFORE the mount for that
      // reason; what remains is to separate the binding's own mounting
      // writes from a leak.
      await nextTick();
      const panels = document.body.querySelectorAll<HTMLElement>(".hk-popover-panel");
      const host = panels[panels.length - 1]!.parentElement!;
      const settledStyle = host.getAttribute("style") ?? "";

      await settle();
      styleObserver.disconnect();

      expect(host.getAttribute("style") ?? "").toBe(settledStyle);

      // The PRE-write value of every style mutation on this host must
      // already be the sheet binding's own superset-or-subset shape: a
      // computed anchored coordinate (`top`/`left`/`bottom`/`right` in
      // px) means a reposition had landed there before, and a
      // non-docked `position` means the host was not fixed. Both are
      // leaks even when a later patch repairs them. Property names are
      // matched with an explicit `;`-or-start boundary and `\s*:` so
      // that a legitimate `position: fixed` in the middle of a
      // declaration list is never mistaken for `position:` + space
      // (review finding: the earlier `;\s*` separator consumed the
      // space and reddened on the docked shape itself).
      const COORD = /(?:^|;)\s*(?:top|left|bottom|right)\s*:\s*(-?\d+(?:\.\d+)?)px/g;
      const NON_FIXED_POSITION = /(?:^|;)\s*position\s*:\s*(?!fixed)/;
      /** A computed off-origin coordinate. The docked sheet legitimately
       *  carries `left: 0px` / `right: 0px`, so a bare px match would
       *  flag the docked shape itself — the value, not the unit, is the
       *  signal (reviewed: a filter that matched any px reddened on
       *  clean runs). Non-zero is what only a reposition can produce. */
      function offOrigin(style: string): boolean {
        COORD.lastIndex = 0;
        let m: RegExpExecArray | null;
        while ((m = COORD.exec(style)) !== null) {
          if (Number.parseFloat(m[1]) !== 0) return true;
        }
        return false;
      }
      const leaked = styleHistory.filter(
        (style) => offOrigin(style) || NON_FIXED_POSITION.test(style),
      );
      expect(leaked).toEqual([]);

      // The sheet binding's own docking keys, unchanged by anything
      // settle-shaped. (happy-dom's CSSOM drops the `bottom:
      // var(--hk-sheet-bottom-gap, 0px)` declaration entirely, so the
      // var key cannot be asserted here — `right: 0` is the second
      // docking key the sheet branch carries.)
      expect(host.style.left).toBe("0px");
      expect(host.style.right).toBe("0px");
      expect(host.style.top).toBe("auto");
      // No computed anchored coordinate ever landed.
      expect(/^\d+(\.\d+)?px$/.test(host.style.top)).toBe(false);
      // Every key the anchored write or a coords-driven reposition
      // could touch stays at the sheet binding's own value — the
      // whole-slot assertion, so a writer that ran before the baseline
      // (the sheet arm's own nextTick) cannot slip through.
      expect(host.style.position).toBe("fixed");
      expect(host.style.bottom).toBe("");
      expect(host.style.pointerEvents).toBe("auto");
      // A stacking value the sheet family would never choose: below the
      // page content (a negative z drops the panel behind the document)
      // or above the overlay band. The binding stacks the sheet at the
      // popup handle's z or above, so the pin brackets rather than
      // upper-bounds it — an upper bound alone let `z-index: -1` through
      // (round-6 calibration).
      expect(Number(host.style.zIndex)).toBeGreaterThan(0);
      expect(Number(host.style.zIndex)).toBeLessThan(1000);
    } finally {
      setViewportWidth(1200);
    }
  });
});

/** The sheet branch keys off the live viewport; restore it for the next
 *  test file the way HkPopoverSheet.test.tsx does. */
function setViewportWidth(width: number) {
  window.innerWidth = width;
  window.dispatchEvent(new Event("resize"));
}
