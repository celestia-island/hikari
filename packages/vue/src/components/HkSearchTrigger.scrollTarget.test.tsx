import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, h, nextTick, ref } from "vue";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * The results region's overlay-scrollbar ATTACH TARGET and LIFECYCLE
 * (#1960 review finding).
 *
 * The `results` slot is its own scroll box: HkSearchTrigger.scss caps it
 * and hides the native bar, while HkPopover attaches an overlay engine
 * only to the MOBILE sheet panel ("desktop popovers size to content")
 * and attachOverlayScrollbars discovers no descendant scroller by
 * itself. The desktop panel therefore scrolled with no indicator at
 * all. Two facts keep the fix honest, and neither survives a
 * behaviour-only test (happy-dom does no layout, so a real bar
 * materialises not at all):
 *
 * MUT:M-ATTACH-TARGET -- handing the engine the wrapper (or any other node)
 * reds the target case below; MUT:M-UNMOUNT-DETACH and MUT:M-SLOT-WATCH
 * red their lifecycle cases; MUT:M-CONTENT-RESYNC reds the content-growth
 * case. MUT:M-SLOT-WATCH is a behavioural pin (the slot landing must arm
 * the rail). MUT:M-OPEN-WATCH and MUT:M-NODE-IDENTITY are pinned as SOURCE
 * SHAPE, not behaviour: the node-identity guard runs on the plain open
 * path too, but no reachable shape today defeats the sibling watchers
 * (rv measured that breaking the guard's assignment reds the three
 * behavioural cases while the shape pin stays green) -- so the shape-pin
 * block says so instead of pretending a behavioural case proves them.
 *
 *  1. the engine must be handed the SCROLLER, not the wrapper that
 *     wraps it — a thumb bound to a non-scrolling box is the "scrolls
 *     invisibly" regression in another disguise;
 *  2. one handle per open: attach on open, detach on close, and no
 *     second listener set per re-render;
 *  3. the rail must RESYNC when the results CONTENT grows. `results` is
 *     an opaque parent slot: rows landing in it keep the viewport
 *     ELEMENT and leave `open` alone, so neither watcher fires, and the
 *     engine's ResizeObserver watches the BOX — content growth moves
 *     scrollHeight inside it (HkNotificationBell's hole, verbatim). The
 *     panel that opens on an empty list measures a fitting box, hides
 *     the track, and stays hidden for every later row — the rail
 *     silently dead for the whole flight (#1971 review, S1).

 *
 * (Repo test convention: raw createApp + document queries, no
 * @vue/test-utils dependency.)
 */

const attachSpy = vi.fn();
const detachSpy = vi.fn();
// Counts the re-syncs the COMPONENT drives on a live handle. The engine's
// own scheduled passes call its internal `update`, not this wrapper, so
// this spy is a clean "the component asked for a re-measure" signal.
const updateSpy = vi.fn();

vi.mock("../composables/useOverlayScrollbar", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../composables/useOverlayScrollbar")>();
  return {
    ...actual,
    attachOverlayScrollbars: (el: HTMLElement, opts?: { axis?: string; host?: HTMLElement }) => {
      attachSpy(el, opts);
      const handle = actual.attachOverlayScrollbars(el, opts as never);
      return {
        ...handle,
        update: () => {
          updateSpy();
          handle.update();
        },
        detach: () => {
          detachSpy();
          handle.detach();
        },
      };
    },
  };
});

const { default: HkSearchTrigger } = await import("./HkSearchTrigger");

const here = dirname(fileURLToPath(import.meta.url));

const mounts: Array<{ app: ReturnType<typeof createApp>; container: HTMLElement }> = [];

function mountWithResults() {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const Host = {
    setup() {
      const keyword = ref("");
      return () =>
        h(
          HkSearchTrigger,
          {
            modelValue: keyword.value,
            "onUpdate:modelValue": (v: string) => {
              keyword.value = v;
            },
          },
          { results: () => h("button", { class: "probe-result" }, "row") },
        );
    },
  };
  const app = createApp({ render: () => h(Host as never) });
  mounts.push({ app, container });
  app.mount(container);
  return container;
}

async function settle() {
  await nextTick();
  await new Promise((r) => setTimeout(r, 80));
  await nextTick();
}

function trigger(container: HTMLElement): HTMLButtonElement {
  return container.querySelector<HTMLButtonElement>("button[aria-haspopup='dialog']")!;
}

afterEach(() => {
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
  document.body
    .querySelectorAll(".hk-popover-panel, .hk-popover-scrim")
    .forEach((el) => el.remove());
  attachSpy.mockClear();
  detachSpy.mockClear();
  updateSpy.mockClear();
});

/** Rows land while the panel is already open: the parent's `results` slot
 *  re-renders, the viewport ELEMENT stays the same (same ref value), and
 *  nothing about `open` changes. */
function mountWithGrowingResults() {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const keyword = ref("");
  const rows = ref<string[]>([]);
  const Host = {
    setup() {
      return () =>
        h(
          HkSearchTrigger,
          {
            modelValue: keyword.value,
            "onUpdate:modelValue": (v: string) => {
              keyword.value = v;
            },
          },
          {
            results: () => rows.value.map((r) => h("button", { class: "probe-result" }, r)),
          },
        );
    },
  };
  const app = createApp({ render: () => h(Host as never) });
  mounts.push({ app, container });
  app.mount(container);
  return { container, rows };
}

describe("search results overlay scrollbar wiring", () => {
  it("attaches to the scrolling results region, with the host as track host", async () => {
    const c = mountWithResults();
    trigger(c).click();
    await settle();

    expect(attachSpy, "the open panel arms the engine").toHaveBeenCalled();
    const [target, opts] = attachSpy.mock.calls[0];
    const viewport = document.querySelector(".hk-search-trigger-results");
    const host = document.querySelector(".hk-search-trigger-results-host");
    expect(viewport, "the results region mounts under an open panel").not.toBeNull();
    // The SCROLLER is the viewport; the wrapper only carries the rails
    // (the panel body also holds the field and the sheet foot, so a rail
    // hosted there would span the wrong box).
    expect(target).toBe(viewport);
    expect(target).not.toBe(host);
    expect(opts?.axis).toBe("vertical");
    expect(opts?.host ?? null).toBe(host);
  });

  it("keeps ONE handle per open — detached on close, re-armed on reopen", async () => {
    const c = mountWithResults();
    trigger(c).click();
    await settle();
    expect(attachSpy).toHaveBeenCalledTimes(1);

    // The panel is torn down after its leave motion (the popover keeps
    // the Teleport mounted through the transition).
    trigger(c).click();
    await new Promise((r) => setTimeout(r, 400));
    expect(detachSpy, "closing releases the rail and its listeners").toHaveBeenCalled();

    attachSpy.mockClear();
    trigger(c).click();
    await settle();
    expect(attachSpy, "a reopen re-arms exactly one handle").toHaveBeenCalledTimes(1);
    expect(attachSpy.mock.calls[0][0]).toBe(
      document.querySelector(".hk-search-trigger-results"),
    );
  });

  // MUT:M-UNMOUNT-DETACH -- dropping the unmount detach leaves this green
  // nowhere: the spy below must fire once the app goes away while open.
  it("releases the rail when the host unmounts while open", async () => {
    const c = mountWithResults();
    trigger(c).click();
    await settle();
    expect(attachSpy).toHaveBeenCalled();
    detachSpy.mockClear();
    // Unmount the whole app with the panel still open: the composable's
    // own teardown is not enough here, the component detaches explicitly.
    const hosted = mounts.pop();
    hosted?.app.unmount();
    hosted?.container.remove();
    await settle();
    expect(detachSpy, "an unmounted host must not leave the rail armed").toHaveBeenCalled();
    void c;
  });

  // MUT:M-SLOT-WATCH -- dropping the resultsRef watch leaves this green
  // nowhere: the slot arrives only after the panel opens.
  it("arms the rail when the results slot appears after the panel opened", async () => {
    const showResults = ref(false);
    const container = document.createElement("div");
    document.body.appendChild(container);
    const keyword = ref("");
    const Host = {
      setup() {
        return () =>
          h(
            HkSearchTrigger,
            {
              modelValue: keyword.value,
              "onUpdate:modelValue": (v: string) => {
                keyword.value = v;
              },
            },
            showResults.value
              ? { results: () => h("button", { class: "probe-result" }, "row") }
              : {},
          );
      },
    };
    const app = createApp({ render: () => h(Host as never) });
    mounts.push({ app, container });
    app.mount(container);
    trigger(container).click();
    await settle();
    expect(attachSpy, "no results slot yet, so nothing to arm").not.toHaveBeenCalled();
    showResults.value = true;
    await settle();
    expect(
      attachSpy,
      "the slot arriving later must still arm the rail",
    ).toHaveBeenCalled();
  });

  // MUT:M-NODE-IDENTITY -- the guard a same-flush close|open needs. A
  // close and a reopen in the SAME tick keep the popover's Teleport (and
  // therefore the results viewport ELEMENT) alive: the panel never
  // leaves the DOM, so the viewport the old handle measures is still the
  // live one. Without the `attachedResultsEl === viewport` guard the sync
  // would detach and re-attach on every such flap — a second listener
  // set per flap instead of one handle per open.
  it("keeps the SAME handle across a same-tick close and reopen", async () => {
    const c = mountWithResults();
    const triggerEl = trigger(c);
    triggerEl.click();
    await settle();
    const viewport = document.querySelector(".hk-search-trigger-results");
    viewport!.setAttribute("data-probe-born", "1");
    expect(attachSpy).toHaveBeenCalledTimes(1);
    detachSpy.mockClear();

    // Both edges land before the leave animation can tear the panel
    // down, so the viewport is not re-created.
    triggerEl.click();
    triggerEl.click();
    await settle();

    const after = document.querySelector(".hk-search-trigger-results");
    expect(
      after?.getAttribute("data-probe-born"),
      "the flap must not re-create the viewport (otherwise this case pins nothing)",
    ).toBe("1");
    expect(detachSpy, "the live handle stays armed across the flap").not.toHaveBeenCalled();
    expect(attachSpy, "no second listener set for a viewport we never left").toHaveBeenCalledTimes(1);
  });

  // ── the shape pin for the two DEFENSIVE arms ────────────────────────
  //
  // MUT:M-OPEN-WATCH / MUT:M-NODE-IDENTITY -- the two shape-pin anchors
  // for the defensive arms discussed below.
  //
  // #1971 review (M9 / M10) reported both mutations surviving and read
  // that as "no pin on the main path". One half of that holds, one does
  // not, and this pass measured both:
  //
  //   M10 `watch(open)`          a genuine defensive arm: with it deleted
  //                              every behavioural case above stays green,
  //                              because `watch(resultsRef)` fires on
  //                              mount AND on unmount (Vue nulls a ref
  //                              when its element goes), so both edges
  //                              reach the sync through it.
  //   M9  `attachedResultsEl`    NOT unreachable (MUT:M-NODE-IDENTITY):
  //       === viewport guard     the guard is consulted on the plain open
  //                              path too (the attach
  //                              branch's second sync hits it), and rv
  //                              measured that breaking its assignment
  //                              reds three behavioural cases above
  //                              while this shape pin stays green. What
  //                              keeps it from being behaviourally pinned
  //                              is that no reachable shape today makes
  //                              the guard's *false* answer differ from
  //                              the detach branch's.
  //
  // So this block is a SHAPE pin (MUT:M-OPEN-WATCH / MUT:M-NODE-IDENTITY): it
  // reds when the arms are deleted as
  // dead code, not on a behaviour difference. Do not read it as
  // coverage of either branch.
  describe("defensive arms stay in the source (shape pin)", () => {
    const source = readFileSync(join(here, "HkSearchTrigger.tsx"), "utf8");
    // Comments are stripped before matching: a statement that was merely
    // commented out used to satisfy these pins while the arm was dead.
    const live = source
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .split("\n")
      .map((line) => line.replace(/\s*\/\/.*$/, ""))
      .join("\n");

    // MUT:M-NODE-IDENTITY -- deleting the `attachedResultsEl === viewport`
    // conjunct (or making it vacuous) reds this line: the WHOLE condition is
    // matched as one fixed shape, so `(a && b) || a` no longer passes.
    // (No behavioural case can: see above.)
    it("keeps the attach-identity guard on the update branch", () => {
      expect(
        live,
        "the update branch must compare the LIVE attachment, not merely the handle's existence",
      ).toContain("if (resultsScrollbar && attachedResultsEl === viewport) {");
    });

    // MUT:M-OPEN-WATCH -- deleting the open watch, commenting it out, or
    // folding it into the ref watch reds this line.
    it("keeps the open-edge sync alongside the ref watch", () => {
      // The call is pinned, not one spelling: `watch(open, sync)` is the
      // same arm, so the pin accepts the function body or a bare reference.
      expect(live, "the open edge keeps its own sync arm").toMatch(
        /watch\(\s*open\s*,\s*(\(\)\s*=>\s*\{\s*syncResultsScrollbar\(\);\s*\}|syncResultsScrollbar)\s*,?\s*\)/,
      );
      expect(live, "and so does the node-identity one").toContain(
        "watch(resultsRef, () => { syncResultsScrollbar(); });",
      );
    });
  });



  // MUT:M-CONTENT-RESYNC-SUBTREE -- the growth case above appends DIRECT
  // children, so it exercises `childList` only; dropping `subtree` left the
  // suite green. Rows nested one level deep (a list inside the viewport) and
  // a text-only change both have to re-measure too.
  it("re-measures when the growth is nested or text-only", async () => {
    const { container } = mountWithGrowingResults();
    trigger(container).click();
    await settle();
    const viewport = document.querySelector(".hk-search-trigger-results");
    expect(viewport).not.toBeNull();

    updateSpy.mockClear();
    await settle();
    expect(updateSpy, "an idle open panel must not re-measure").not.toHaveBeenCalled();

    // Nested: a wrapper element lands under the viewport, rows inside it.
    const wrapper = document.createElement("ul");
    wrapper.append(
      ...Array.from({ length: 3 }, (_, i) => {
        const li = document.createElement("li");
        li.textContent = `row ${i}`;
        return li;
      }),
    );
    viewport!.append(wrapper);
    await settle();
    expect(updateSpy, "nested content growth must re-measure").toHaveBeenCalled();

    // Text-only: no childList change, a characterData mutation inside a row.
    updateSpy.mockClear();
    await settle();
    wrapper.querySelector("li")!.firstChild!.textContent = "row 0 grown";
    await settle();
    expect(updateSpy, "a text-only change must re-measure").toHaveBeenCalled();
    expect(attachSpy, "re-measuring must not re-attach").toHaveBeenCalledTimes(1);
  });

  // MUT:M-OBSERVE-TARGET -- the content sensor must watch the VIEWPORT, not
  // its wrapper: the engine appends its own track to the host, and a sensor
  // on the wrapper would count the rail itself as content growth.
  it("aims the content sensor at the results viewport itself", async () => {
    const observeSpy = vi.spyOn(MutationObserver.prototype, "observe");
    try {
      const c = mountWithResults();
      trigger(c).click();
      await settle();
      const viewport = document.querySelector(".hk-search-trigger-results");
      expect(viewport).not.toBeNull();
      expect(observeSpy).toHaveBeenCalledWith(viewport, expect.anything());
    } finally {
      observeSpy.mockRestore();
    }
  });

  // MUT:M-CONTENT-RESYNC -- making the content sensor stop syncing (or
  // removing the sensor outright, which also reds the orphan case below).
  // #1971 review S1. The results slot GROWS while
  // the panel stays open: same viewport ELEMENT (`resultsRef` silent), no
  // `open` edge, and the engine's ResizeObserver watches the BOX, not the
  // content. Only the DOM mutation sensor sees it. Without the arm the
  // component never asks for a re-measure again, and the engine keeps the
  // `display:none` the EMPTY open measured — the rail dead for the whole
  // flight (which is what the empty-open state exported: an async
  // candidate list answers rows after the panel is already up).
  it("re-measures when the results content grows under an open panel", async () => {
    const { container, rows } = mountWithGrowingResults();
    trigger(container).click();
    await settle();
    expect(attachSpy, "the empty panel arms the rail once").toHaveBeenCalledTimes(1);
    const viewport = document.querySelector(".hk-search-trigger-results");
    expect(viewport, "the results viewport exists (possibly empty)").not.toBeNull();

    // Settle the open path first, then watch ONLY the content signal.
    updateSpy.mockClear();
    await settle();
    expect(updateSpy, "an idle open panel must not re-measure in a loop").not.toHaveBeenCalled();

    rows.value = Array.from({ length: 40 }, (_, i) => `row ${i}`);
    await settle();

    expect(
      document.querySelectorAll(".probe-result").length,
      "the rows really landed in the slot",
    ).toBe(40);
    expect(
      document.querySelector(".hk-search-trigger-results"),
      "the viewport ELEMENT is stable — this is the whole point of the arm",
    ).toBe(viewport);
    expect(
      updateSpy,
      "content growth under an open panel must re-measure the live handle",
    ).toHaveBeenCalled();
    expect(attachSpy, "re-measuring must not re-attach").toHaveBeenCalledTimes(1);
  });
  // MUT:M-ORPHAN-OBSERVER -- the viewport's MutationObserver must be
  // disconnected when the handle detaches. The assertion is on the
  // disconnect CALL, not on updates: measured, an orphaned observer's
  // callback still runs (callbacks 0 -> 1) but its sync takes the detach
  // branch (the ref is null), so an update-spy assertion stays green with
  // or without the disconnect.
  it("disconnects the content observer when the handle detaches", async () => {
    const spied: MutationObserver[] = [];
    const realDisconnect = MutationObserver.prototype.disconnect;
    const spy = vi
      .spyOn(MutationObserver.prototype, "disconnect")
      .mockImplementation(function (this: MutationObserver) {
        spied.push(this);
        return realDisconnect.call(this);
      });
    try {
      const c = mountWithResults();
      trigger(c).click();
      await settle();
      expect(document.querySelector(".hk-search-trigger-results")).not.toBeNull();
      const hosted = mounts.pop();
      hosted?.app.unmount();
      hosted?.container.remove();
      await settle();
      expect(
        spied.length,
        "tearing the handle down must disconnect the content observer",
      ).toBeGreaterThan(0);
      void c;
    } finally {
      spy.mockRestore();
    }
  });
});
