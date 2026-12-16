import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, h, nextTick, ref } from "vue";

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
 * red the two lifecycle cases.
 *
 *  1. the engine must be handed the SCROLLER, not the wrapper that
 *     wraps it — a thumb bound to a non-scrolling box is the "scrolls
 *     invisibly" regression in another disguise;
 *  2. one handle per open: attach on open, detach on close, and no
 *     second listener set per re-render.

 *
 * (Repo test convention: raw createApp + document queries, no
 * @vue/test-utils dependency.)
 */

const attachSpy = vi.fn();
const detachSpy = vi.fn();

vi.mock("../composables/useOverlayScrollbar", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../composables/useOverlayScrollbar")>();
  return {
    ...actual,
    attachOverlayScrollbars: (el: HTMLElement, opts?: { axis?: string; host?: HTMLElement }) => {
      attachSpy(el, opts);
      const handle = actual.attachOverlayScrollbars(el, opts as never);
      return {
        ...handle,
        detach: () => {
          detachSpy();
          handle.detach();
        },
      };
    },
  };
});

const { default: HkSearchTrigger } = await import("./HkSearchTrigger");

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
});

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
});
