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
 * (row rects derived from the host's CURRENT inline left, and the
 * computed transition answer that `hasCSSTransform` probes the move
 * clone with). With the fix, the group never sees the host move — no
 * move class is ever stamped. With the direct write rolled back, the
 * group measures the provisional→final delta and stamps the row with
 * the move class (which lingers here, since happy-dom never fires
 * transitionend) — the test goes red.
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
 *  row's viewport left is derived from the host's CURRENT inline left
 *  (the emulation of "the container moved under the row"), and a move
 *  clone answers the transition probe `hasCSSTransform` runs on it —
 *  without that answer the FLIP machinery never arms in this DOM. */
function stubLayout(anchor: HTMLElement) {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    if (this === anchor) return rect(100, 20, 80, 32);
    if (this.classList.contains("hk-popover-panel")) return rect(0, 0, 200, 100);
    if (this.classList.contains("demo-row")) {
      const host = this.closest(".hk-popover-panel")?.parentElement;
      const left = host ? parseFloat(host.style.left || "0") + 6 : 0;
      return rect(left, 80, 188, 32);
    }
    return rect(0, 0, 0, 0);
  });
  const original = window.getComputedStyle.bind(window);
  vi.spyOn(window, "getComputedStyle").mockImplementation(
    (el: Element, pseudo?: string | null): CSSStyleDeclaration => {
      const decl = original(el, pseudo ?? undefined);
      return new Proxy(decl, {
        get(target, prop, recv) {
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
    // observable; the WRITE is).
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
