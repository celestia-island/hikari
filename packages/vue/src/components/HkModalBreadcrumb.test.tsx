import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, nextTick } from "vue";

import HkModalBreadcrumb from "./HkModalBreadcrumb";
import { usePopupManager } from "../runtime/usePopupManager";
import { displayWidthUnits } from "../runtime/displayWidth";

const mounts: ReturnType<typeof createApp>[] = [];
const containers: HTMLElement[] = [];
// The registry is a module singleton shared with the strip.
const manager = usePopupManager();
const originalWidth = window.innerWidth;

afterEach(async () => {
  for (const app of mounts.splice(0)) app.unmount();
  for (const el of containers.splice(0)) el.remove();
  for (const entry of [...manager.registry.value.values()]) {
    manager.unregister(entry.id);
  }
  document.body.style.overflow = "";
  // The strip publishes its sheet top band on <body> inline while up —
  // strip it here too, or one test's band leaks into the next.
  document.body.style.removeProperty("--hk-sheet-top-inset");
  window.innerWidth = originalWidth;
  // happy-dom never fires transitionend, so a popover's leave never settles
  // and its teleported panel lingers on <body> — strip it, or the next
  // test's querySelector finds this test's menu.
  document.body
    .querySelectorAll(".hk-popover-panel, .hk-popover-scrim, .hk-popover-backdrop")
    .forEach((el) => el.remove());
  // A strip whose LEAVE is still playing (the Transition holds the last
  // DOM for the fade-out) lives under the overlay root, outside the test's
  // container — unmounting the app does not reclaim it once the vdom has
  // let go. Strip it, or the next test's `strip()` finds this test's ghost.
  document.body
    .querySelectorAll("#hk-overlay-root nav.hk-modal-breadcrumb, #hk-top-root nav.hk-modal-breadcrumb")
    .forEach((el) => el.remove());
});

/** Lend the layout-less test DOM a box model for one test: every element
 *  reports a fixed width, so the strip's MEASUREMENT path (not just its
 *  text estimate) can be exercised. */
function stubWidths(widthOf: (el: HTMLElement) => number): () => void {
  const original = HTMLElement.prototype.getBoundingClientRect;
  HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
    const rect = original.call(this);
    const width = widthOf(this);
    return { ...rect, width, right: rect.left + width } as DOMRect;
  };
  return () => {
    HTMLElement.prototype.getBoundingClientRect = original;
  };
}

/** Wait until pred() holds (surfaces leave the registry asynchronously —
 *  happy-dom never fires transitionend, so a closing sheet lingers until
 *  its machine's own deadline). */
async function until(pred: () => boolean, ms = 1000): Promise<void> {
  const deadline = Date.now() + ms;
  while (!pred() && Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 10));
    await nextTick();
  }
  await nextTick();
}

function setViewport(width: number): void {
  window.innerWidth = width;
  window.dispatchEvent(new Event("resize"));
}

async function mountStrip(props: Record<string, unknown> = {}): Promise<void> {
  const container = document.createElement("div");
  document.body.appendChild(container);
  containers.push(container);
  const app = createApp(HkModalBreadcrumb, props);
  mounts.push(app);
  app.mount(container);
  await nextTick();
  await nextTick();
  // A fold decided at mount (narrow viewport, long labels) evicts its
  // folded crumbs through the keyed-list container — they linger as
  // leaving ghosts for one frame. Settle before the test body reads.
  await until(
    () =>
      strip() === null ||
      strip()!.querySelector(".hk-list-surface-leave-active") === null,
  );
}

function strip(): HTMLElement | null {
  return document.querySelector("nav.hk-modal-breadcrumb");
}

/** Visible crumbs only: the strip also carries an off-screen measurement
 *  clone of EVERY layer (its own ruler), which shares the crumb classes. */
function visibleCrumbs(): HTMLElement[] {
  const nav = strip();
  if (!nav) return [];
  return [
    ...nav.querySelectorAll<HTMLElement>(
      ":scope > .hk-modal-breadcrumb-levels > .hk-modal-breadcrumb-crumb",
    ),
  ];
}

/** What a crumb RENDERS — a cut label also carries its full name in a
 *  screen-reader-only span, which textContent would concatenate. */
function itemText(item: Element | null): string {
  if (!item) return "";
  return item.querySelector('[aria-hidden="true"]')?.textContent ?? item.textContent ?? "";
}

function labels(): string[] {
  // The "…" trigger is a crumb too and carries no layer name: labels are
  // exactly the crumbs that name a layer.
  return visibleCrumbs()
    .map((crumb) => crumb.querySelector(".hk-modal-breadcrumb-item"))
    .filter((item): item is Element => item !== null)
    .map(itemText);
}

function more(): HTMLButtonElement | null {
  return strip()?.querySelector<HTMLButtonElement>("button.hk-modal-breadcrumb-more") ?? null;
}

function menuRows(): HTMLElement[] {
  return [...document.body.querySelectorAll<HTMLElement>(".hk-menu-action-item")];
}

const LONG = "【e2e-w0-002310】自动化测试流水线冒烟：请确认当前会话缓冲区与缓存状态正常";
const LONG_TAIL = "【e2e-w0-002310】…";

/** A stack that outgrows any viewport this suite uses: every label is cut to
 *  the 10-unit budget, and eight of them never fit on one line. */
const STACK_TITLES = [
  LONG,
  "第二个很长的层级标题占位一二三四",
  "第三个很长的层级标题占位一二三四",
  "第四个很长的层级标题占位一二三四",
  "第五个很长的层级标题占位一二三四",
  "第六个很长的层级标题占位一二三四",
  "第七个很长的层级标题占位一二三四",
  "第八个很长的层级标题占位一二三四",
];

describe("HkModalBreadcrumb window-stack policy", () => {
  it("treats an anchored desktop menu as a hidden level", async () => {
    // Theme window + an untitled anchor-attached popover (blocking=false):
    // the popover is not a window the user navigates, so a single-window
    // situation stays strip-less.
    manager.register("modal", true, "Custom theme");
    manager.register("dropdown", false);
    await mountStrip();
    expect(strip()).toBeNull();
  });

  it("lists a menu only while it blocks as a mobile bottom sheet", async () => {
    manager.register("modal", true, "Custom theme");
    const popup = manager.register("dropdown", false, "Pick a color", true);
    await mountStrip();
    expect(labels()).toEqual(["Custom theme", "Pick a color"]);
    // The sheet paints above the window, so it is the current crumb.
    expect(
      strip()!.querySelector(".hk-modal-breadcrumb-item-current")!.textContent,
    ).toBe("Pick a color");

    // Morphing back to an anchored popover (blocking=false) removes the
    // level instead of leaving a stale crumb behind. The removal now plays
    // the strip's own leave first — settle on the strip being GONE.
    manager.setBlocking(popup.id, false);
    await until(() => strip() === null);
    expect(strip()).toBeNull();
  });

  it("never falls back to a bare Layer N label", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      // Untitled window + untitled blocking sheet: the strip must use the
      // localized generic labels ("Window" / "Menu" in en), not "Layer N".
      manager.register("modal", true);
      manager.register("dropdown", false, undefined, true);
      await mountStrip();
      expect(labels()).toEqual(["Window", "Menu"]);
      expect(labels().join(" ")).not.toMatch(/Layer/);
    } finally {
      warn.mockRestore();
    }
  });

  it("orders crumbs by z and names the strip for assistive tech", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const win = manager.register("modal", true, "Settings");
      const drawer = manager.register("drawer", true, "Details");
      expect(drawer.zIndex).toBeGreaterThan(win.zIndex); // same band, later slot
      await mountStrip();
      // In-band order is open order: the later drawer sits on top.
      expect(labels()).toEqual(["Settings", "Details"]);
      expect(strip()!.getAttribute("aria-label")).toBe("Window layers");
    } finally {
      warn.mockRestore();
    }
  });

  it("exposes the registry entry shape the strip reads", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const handle = manager.register("dropdown", false, "Sheet", true);
      const entry = manager.registry.value.get(handle.id);
      expect(entry).toMatchObject({ kind: "dropdown", title: "Sheet", blocking: true });
    } finally {
      warn.mockRestore();
    }
  });
});

describe("HkModalBreadcrumb label budget", () => {
  it("cuts a label at the full-width unit budget and closes it with an ellipsis", async () => {
    // 11 ideographs, cap 10: nine glyphs + the ellipsis (the ellipsis counts
    // inside the budget, so a label never renders wider than ten).
    manager.register("modal", true, "自动化测试流水线冒烟请");
    manager.register("modal", true, "细节");
    await mountStrip();
    expect(labels()).toEqual(["自动化测试流水线冒…", "细节"]);
  });

  it("leaves a label that already fits byte-for-byte", async () => {
    // Exactly ten ideographs — the budget is a maximum, not a cut point.
    manager.register("modal", true, "自动化测试流水线冒烟");
    manager.register("modal", true, "细节");
    await mountStrip();
    expect(labels()).toEqual(["自动化测试流水线冒烟", "细节"]);
  });

  it("counts a Latin glyph as half a full-width glyph", async () => {
    // 20 half-width glyphs = 10 units: fits. 21 = 10.5: cut to 19 + ellipsis.
    manager.register("modal", true, "abcdefghijklmnopqrst");
    manager.register("modal", true, "abcdefghijklmnopqrstu");
    await mountStrip();
    expect(labels()).toEqual(["abcdefghijklmnopqrst", "abcdefghijklmnopqr…"]);
  });

  it("keeps the whole layer name on a cut label", async () => {
    manager.register("modal", true, LONG);
    manager.register("modal", true, "细节");
    await mountStrip();
    const nav = strip()!;
    const first = nav.querySelector<HTMLButtonElement>(
      ":scope > .hk-modal-breadcrumb-levels > .hk-modal-breadcrumb-crumb button.hk-modal-breadcrumb-item",
    )!;
    // Rendered cut, announced whole: a truncated string is not a name.
    expect(first.textContent).toBe(LONG_TAIL);
    expect(first.getAttribute("aria-label")).toBe(LONG);
    expect(first.getAttribute("aria-expanded")).toBe("false");
    // An uncut label stays plain text — no new interaction surface.
    expect(nav.querySelectorAll("button.hk-modal-breadcrumb-item")).toHaveLength(1);
    // The measurement clone must never join the a11y tree.
    expect(
      nav.querySelector(".hk-modal-breadcrumb-measure")!.getAttribute("aria-hidden"),
    ).toBe("true");
  });

  it("fits the reported phone scenario without folding anything away", async () => {
    // The report: two ordinary chest titles on a phone. Both layers must
    // still be READABLE (a fold would hide one behind the trigger) and each
    // label must stay inside the ten-unit budget.
    setViewport(390);
    manager.register("modal", true, LONG);
    manager.register("drawer", true, "任务节点 e2e-w0-002310");
    await mountStrip();
    const shown = labels();
    expect(more()).toBeNull();
    expect(shown).toHaveLength(2);
    expect(shown[0]).toBe(LONG_TAIL);
    expect(shown[1].endsWith("…")).toBe(true);
    for (const text of shown) {
      expect(displayWidthUnits(text)).toBeLessThanOrEqual(10);
    }
  });

  it("reveals a cut label on the same crumb's popover", async () => {
    setViewport(1200);
    manager.register("modal", true, LONG);
    manager.register("modal", true, "细节");
    await mountStrip();
    const cut = () =>
      strip()!.querySelector<HTMLButtonElement>("button.hk-modal-breadcrumb-item")!;
    expect(document.body.querySelector(".hk-popover-panel")).toBeNull();

    cut().click();
    await nextTick();
    await nextTick();
    const panel = document.body.querySelector<HTMLElement>(".hk-popover-panel")!;
    expect(panel).toBeTruthy();
    // Desktop: an anchored popover carrying the WHOLE name, wrapping.
    expect(panel.classList.contains("hk-is-sheet")).toBe(false);
    expect(panel.querySelector(".hk-modal-breadcrumb-reveal")!.textContent).toBe(LONG);
    expect(cut().getAttribute("aria-expanded")).toBe("true");

    // Tapping the same crumb again puts it away.
    cut().click();
    await nextTick();
    await nextTick();
    expect(cut().getAttribute("aria-expanded")).toBe("false");
    expect(document.body.querySelector(".hk-modal-breadcrumb-reveal")).toBeNull();
  });

  it("docks the revealed name as a bottom sheet on mobile", async () => {
    setViewport(360);
    manager.register("modal", true, LONG);
    manager.register("modal", true, "细节");
    await mountStrip();
    strip()!.querySelector<HTMLButtonElement>("button.hk-modal-breadcrumb-item")!.click();
    // Settle before asserting: the sheet's own registration re-folds the
    // strip, and the surface must outlive that (see the phone test above).
    await until(() => document.body.querySelector(".hk-modal-breadcrumb-reveal") !== null);
    await until(() => false, 150);
    const panel = document.body.querySelector<HTMLElement>(".hk-popover-panel")!;
    expect(panel.classList.contains("hk-is-sheet")).toBe(true);
    expect(panel.querySelector(".hk-modal-breadcrumb-reveal")!.textContent).toBe(LONG);
    // It registers as a window layer like any other blocking sheet, and the
    // name it reveals is the name it carries.
    const blocking = [...manager.registry.value.values()].filter((entry) => entry.blocking);
    expect(blocking.map((entry) => entry.title)).toContain(LONG);
  });

  it("keeps the revealed name open on a phone, where its own sheet moves the fold", async () => {
    // Opening the reveal docks a blocking sheet, the sheet joins the stack
    // the strip lists, and the tail is re-decided underneath: the tapped
    // crumb can end up behind the trigger in the same frame. The surface
    // belongs to the LAYER, not to the fold — closing it there made the
    // reveal cancel itself on every phone (2026-09-16 review).
    setViewport(360);
    manager.register("modal", true, LONG); // cut, and visible before the tap
    manager.register("modal", true, "第二层");
    manager.register("modal", true, "第三层");
    await mountStrip();
    const crumb = strip()!.querySelector<HTMLButtonElement>("button.hk-modal-breadcrumb-item")!;
    expect(crumb.getAttribute("aria-label")).toBe(LONG);

    crumb.click();
    await until(() => document.body.querySelector(".hk-modal-breadcrumb-reveal") !== null);
    // Let every deferred consequence land (the sheet's registration, the
    // re-measure, the fold) and assert the surface is STILL there.
    await until(() => false, 200);
    expect(document.body.querySelector(".hk-modal-breadcrumb-reveal")!.textContent).toBe(LONG);
    expect(document.body.querySelector<HTMLElement>(".hk-popover-panel")!.classList.contains("hk-is-sheet")).toBe(true);
  });

  it("closes the reveal when its layer stops being cut (retitle)", async () => {
    setViewport(1200);
    const layer = manager.register("modal", true, LONG);
    manager.register("modal", true, "细节");
    await mountStrip();
    strip()!.querySelector<HTMLButtonElement>("button.hk-modal-breadcrumb-item")!.click();
    await nextTick();
    await nextTick();
    expect(document.body.querySelector(".hk-modal-breadcrumb-reveal")).toBeTruthy();

    // The owner renames the window to something that fits: the crumb is
    // plain text again, so an open panel would be anchored to nothing while
    // showing a name that no longer exists.
    manager.setTitle(layer.id, "短标题");
    await nextTick();
    await nextTick();
    expect(strip()!.querySelectorAll("button.hk-modal-breadcrumb-item")).toHaveLength(0);
    expect(document.body.querySelector(".hk-modal-breadcrumb-reveal")).toBeNull();
  });

  it("follows a retitle that is still cut", async () => {
    setViewport(1200);
    const layer = manager.register("modal", true, LONG);
    manager.register("modal", true, "细节");
    await mountStrip();
    strip()!.querySelector<HTMLButtonElement>("button.hk-modal-breadcrumb-item")!.click();
    await nextTick();
    await nextTick();
    const longer = "另一个非常长的层级标题占位一二三四五";
    manager.setTitle(layer.id, longer);
    await nextTick();
    await nextTick();
    expect(document.body.querySelector(".hk-modal-breadcrumb-reveal")!.textContent).toBe(longer);
  });

  it("does not reopen the reveal after the strip comes back", async () => {
    // The strip unmounts when the stack drops to one layer: the reveal goes
    // with it (its surface is rendered inside), and a stale `revealed` would
    // otherwise spring back — anchored to the element that no longer exists
    // — the moment another window opens (review round two).
    setViewport(1200);
    manager.register("modal", true, LONG);
    const other = manager.register("modal", true, "细节");
    await mountStrip();
    strip()!.querySelector<HTMLButtonElement>("button.hk-modal-breadcrumb-item")!.click();
    await nextTick();
    await nextTick();
    expect(document.body.querySelector(".hk-modal-breadcrumb-reveal")).toBeTruthy();

    manager.unregister(other.id); // one layer left: the strip goes away
    await until(() => strip() === null);
    expect(strip()).toBeNull();
    manager.register("modal", true, "新来的层级");
    await nextTick();
    await nextTick();
    expect(strip()).not.toBeNull();
    expect(document.body.querySelector(".hk-modal-breadcrumb-reveal")).toBeNull();
  });

  it("closes the anchored reveal when its crumb folds behind the trigger", async () => {
    // A fold that unmounts the anchor would leave the anchored panel
    // measuring a detached 0×0 rect on its next reposition, which parks it
    // in the viewport corner (review round two). The sheet form needs no
    // anchor and keeps the name (see the phone test above).
    setViewport(1200);
    manager.register("modal", true, LONG);
    manager.register("modal", true, "第二个很长的层级标题占位一二三");
    manager.register("modal", true, "第三个很长的层级标题占位一二三");
    manager.register("modal", true, "细节");
    await mountStrip();
    expect(more()).toBeNull();
    strip()!.querySelector<HTMLButtonElement>("button.hk-modal-breadcrumb-item")!.click();
    await nextTick();
    await nextTick();
    expect(document.body.querySelector(".hk-modal-breadcrumb-reveal")).toBeTruthy();

    // More windows push the tapped crumb behind the trigger (the fold is
    // re-decided a tick after the labels land, then rendered).
    STACK_TITLES.forEach((title) => manager.register("modal", true, title));
    await until(() => more() !== null, 300);
    expect(more()).not.toBeNull();
    expect(strip()!.querySelector<HTMLButtonElement>("button.hk-modal-breadcrumb-item")).not.toBeNull();
    expect(document.body.querySelector(".hk-modal-breadcrumb-reveal")).toBeNull();
  });

  it("closes an open reveal when the folded-layers menu opens", async () => {
    // On a phone the strip paints above the sheet's scrim, so its trigger
    // stays tappable while a reveal is docked (review round two). The menu
    // must take over from the reveal, not stack on top of it: one Escape,
    // one surface.
    setViewport(360);
    [LONG, LONG, LONG, LONG].forEach((title, i) =>
      manager.register("modal", true, `${i}：${title}`),
    );
    await mountStrip();
    expect(more()).not.toBeNull();
    strip()!.querySelector<HTMLButtonElement>("button.hk-modal-breadcrumb-item")!.click();
    await until(() => document.body.querySelector(".hk-modal-breadcrumb-reveal") !== null);
    expect(more()!.getAttribute("aria-expanded")).toBe("false");

    more()!.click();
    await nextTick();
    await nextTick();
    expect(more()!.getAttribute("aria-expanded")).toBe("true");
    // The reveal's own sheet plays its leave out before the DOM drops it —
    // and with nothing closing it, it never does (this assertion is what
    // pins the symmetric close).
    await until(() => document.body.querySelector(".hk-modal-breadcrumb-reveal") === null, 900);
    expect(document.body.querySelector(".hk-modal-breadcrumb-reveal")).toBeNull();
  });

  it("closes whichever surface is open on Escape", async () => {
    setViewport(1200);
    STACK_TITLES.forEach((title) => manager.register("modal", true, title));
    manager.register("modal", true, "细节");
    await mountStrip();

    // The folded-layers menu (anchored: its panel takes no focus, so the
    // strip owns the key).
    more()!.click();
    await nextTick();
    await nextTick();
    expect(more()!.getAttribute("aria-expanded")).toBe("true");
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    await nextTick();
    expect(more()!.getAttribute("aria-expanded")).toBe("false");

    // The revealed name.
    strip()!.querySelector<HTMLButtonElement>("button.hk-modal-breadcrumb-item")!.click();
    await nextTick();
    await nextTick();
    expect(document.body.querySelector(".hk-modal-breadcrumb-reveal")).toBeTruthy();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    await nextTick();
    expect(document.body.querySelector(".hk-modal-breadcrumb-reveal")).toBeNull();
  });

  it("closes the reveal when its layer leaves the stack", async () => {
    setViewport(1200);
    const layer = manager.register("modal", true, LONG);
    manager.register("modal", true, "细节");
    await mountStrip();
    strip()!.querySelector<HTMLButtonElement>("button.hk-modal-breadcrumb-item")!.click();
    await nextTick();
    await nextTick();
    expect(document.body.querySelector(".hk-modal-breadcrumb-reveal")).toBeTruthy();

    // The window closes under the open panel: there is no name left to
    // reveal.
    manager.unregister(layer.id);
    await nextTick();
    await nextTick();
    expect(document.body.querySelector(".hk-modal-breadcrumb-reveal")).toBeNull();
  });

  it("opens the reveal instead of the all-layers menu", async () => {
    // The two surfaces are never open together: tapping a crumb closes the
    // menu it was opened from (its leave plays out, so the logical state is
    // what the assertion reads).
    setViewport(800);
    STACK_TITLES.forEach((title) => manager.register("modal", true, title));
    manager.register("modal", true, "细节");
    await mountStrip();
    more()!.click();
    await nextTick();
    await nextTick();
    expect(menuRows().length).toBeGreaterThan(0);
    expect(more()!.getAttribute("aria-expanded")).toBe("true");

    strip()!.querySelector<HTMLButtonElement>("button.hk-modal-breadcrumb-item")!.click();
    await nextTick();
    await nextTick();
    expect(document.body.querySelector(".hk-modal-breadcrumb-reveal")).toBeTruthy();
    expect(more()!.getAttribute("aria-expanded")).toBe("false");
  });

  it("honours a narrower budget from the host", async () => {
    manager.register("modal", true, "自动化测试流水线冒烟");
    manager.register("modal", true, "细节");
    await mountStrip({ maxLabelUnits: 4 });
    expect(labels()).toEqual(["自动化…", "细节"]);
  });
});

describe("HkModalBreadcrumb overflow fold", () => {
  it("keeps every layer while the stack fits", async () => {
    setViewport(1200);
    manager.register("modal", true, "Settings");
    manager.register("modal", true, "Details");
    await mountStrip();
    expect(more()).toBeNull();
    expect(labels()).toEqual(["Settings", "Details"]);
    // A separators-only grammar: chevrons BETWEEN crumbs, never leading.
    const crumbs = visibleCrumbs();
    expect(crumbs[0].querySelector(".hk-modal-breadcrumb-sep")).toBeNull();
    expect(crumbs[1].querySelector(".hk-modal-breadcrumb-sep")).not.toBeNull();
  });

  it("estimates the same box model the measurement would report", async () => {
    // No layout engine in this DOM, so the strip estimates: a non-first
    // crumb is [chevron 12px][inner gap 8px][label], and the strip's own
    // inter-crumb gap is added once per pair — never inside the crumb as
    // well. Two 3-ideograph labels (36px each) are 36 + (12 + 8 + 36) + 8 =
    // 100px, so a 104px content budget keeps both.
    setViewport(186); // 186 − 16 gutter − 64 padding − 2 border = 104
    manager.register("modal", true, "第一层");
    manager.register("modal", true, "第二层");
    await mountStrip();
    expect(more()).toBeNull();
    expect(labels()).toEqual(["第一层", "第二层"]);

    // 96px: one 8px gap more than the stack needs. The fold evicts the
    // leading crumb through the list container — settle the leaving ghost.
    setViewport(178);
    await nextTick();
    expect(more()).not.toBeNull();
    await until(() => labels().join("\u0001") === "第二层");
    expect(labels()).toEqual(["第二层"]);
  });

  it("folds the leading layers into a … trigger on a narrow viewport", async () => {
    setViewport(360);
    manager.register("modal", true, "第一层标题占位");
    manager.register("modal", true, "第二层标题占位");
    manager.register("modal", true, "第三层标题占位");
    manager.register("modal", true, "第四层标题占位");
    await mountStrip();
    const tail = labels();
    expect(more()).not.toBeNull();
    // The current layer is never folded away, and the visible tail is the
    // TRUE suffix of the stack (leading layers fold, order is untouched).
    expect(tail.length).toBeGreaterThanOrEqual(1);
    expect(tail[tail.length - 1]).toBe("第四层标题占位");
    expect(tail.length).toBeLessThan(4);
    // The first crumb after the trigger still carries its chevron.
    expect(visibleCrumbs()[1].querySelector(".hk-modal-breadcrumb-sep")).not.toBeNull();
  });

  it("folds on MEASURED widths — a stack the estimate would fit still folds", async () => {
    // The type-size estimate says three 3-ideograph labels take ~150px and
    // fit a 600px viewport; the DOM says each renders 200px. The strip must
    // trust the DOM — this is the real-font path the estimate only backs up.
    setViewport(600);
    manager.register("modal", true, "第一层");
    manager.register("modal", true, "第二层");
    manager.register("modal", true, "第三层");
    const restore = stubWidths(() => 200);
    try {
      await mountStrip();
      expect(more()).not.toBeNull();
      expect(labels()).toEqual(["第三层"]);
    } finally {
      restore();
    }
  });

  it("keeps a stack the estimate would fold when the DOM says it fits", async () => {
    setViewport(360);
    manager.register("modal", true, "自动化测试流水线冒烟");
    manager.register("modal", true, "自动化测试流水线冒烟");
    manager.register("modal", true, "自动化测试流水线冒烟");
    // Ten ideographs per label: the estimate (120px + chevron each) folds
    // two of them away. A narrow rendering font makes them 60px each.
    const restore = stubWidths(() => 60);
    try {
      await mountStrip();
      expect(more()).toBeNull();
      expect(labels()).toHaveLength(3);
    } finally {
      restore();
    }
  });

  it("derives its fence AND its budget through a host root zoom", async () => {
    // chest scales the app root by hand. The strip is teleported to <body>
    // (inside that zoomed subtree), so both its own px and the shared gutter
    // scale at paint while the viewport and every rect stay visual: neither
    // the fence nor the fold budget may be taken literally.
    setViewport(1200);
    const zoom = 2;
    const original = window.getComputedStyle.bind(window);
    vi.spyOn(window, "getComputedStyle").mockImplementation(
      (el: Element, pseudo?: string | null): CSSStyleDeclaration => {
        const decl = original(el, pseudo ?? undefined);
        return new Proxy(decl, {
          get(target, prop, recv) {
            if (prop === "zoom") return el === document.documentElement ? String(zoom) : undefined;
            const v = Reflect.get(target, prop, recv);
            return typeof v === "function" ? (v as (...a: unknown[]) => unknown).bind(target) : v;
          },
        });
      },
    );
    manager.register("modal", true, "第一层");
    manager.register("modal", true, "第二层");
    const restore = stubWidths((el) =>
      el.classList.contains("hk-modal-breadcrumb-more") ? 24 : 500,
    );
    try {
      await mountStrip();
      // (1200 − 2 · 16local · 2zoom) / 2zoom
      expect(strip()!.style.maxWidth).toBe("568px");
      // 500 + 500 + a 16px (8local · 2) gap overflows the zoom-scaled budget
      // (1200 − 64 gutter − 128 padding − 4 border = 1004) and must fold;
      // an uncorrected gutter would have called 1036 and kept both.
      expect(more()).not.toBeNull();
      expect(labels()).toEqual(["第二层"]);
    } finally {
      restore();
      vi.restoreAllMocks();
    }
  });

  it("converts the header height through a root zoom for its own top", async () => {
    // The strip is teleported into the host's zoomed root: the header's
    // rect is VISUAL px while the inline top it writes is LOCAL px, so the
    // height is divided by the zoom. Forgetting the division drifts the
    // strip (zoom − 1) · height / 2 down its window. The strip's OWN height
    // rides the same conversion (clearance branch), so it is mocked here
    // too: 88 visual px = 44 local at zoom 2.
    const app = document.createElement("div");
    app.id = "app";
    app.style.top = "10px";
    const header = document.createElement("div");
    header.className = "hk-glass-header";
    app.appendChild(header);
    document.body.appendChild(app);

    const original = window.getComputedStyle.bind(window);
    vi.spyOn(window, "getComputedStyle").mockImplementation(
      (el: Element, pseudo?: string | null): CSSStyleDeclaration => {
        const decl = original(el, pseudo ?? undefined);
        return new Proxy(decl, {
          get(target, prop, recv) {
            if (prop === "zoom") return el === document.documentElement ? "2" : undefined;
            const v = Reflect.get(target, prop, recv);
            return typeof v === "function" ? (v as (...a: unknown[]) => unknown).bind(target) : v;
          },
        });
      },
    );
    const rect = (height: number): DOMRect =>
      ({ x: 0, y: 0, width: 200, height, top: 0, left: 0, right: 200, bottom: height, toJSON: () => ({}) }) as DOMRect;
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      if (this === header) return rect(96);
      if (this.classList.contains("hk-modal-breadcrumb")) return rect(88);
      return rect(0);
    });
    try {
      setViewport(1200);
      manager.register("modal", true, "第一层");
      manager.register("modal", true, "第二层");
      await mountStrip();
      // 10 (app top, local) + the lower of: header centre (96 visual / 2
      // zoom) / 2 = 24, and the clearance 12 + (88 visual / 2 zoom) / 2 =
      // 34 — the clearance sits lower and wins.
      expect(strip()!.style.top).toBe("44px");
      // The published sheet band rides the same conversions: strip centre
      // 44 + its local half-height (88 visual / 2 zoom) / 2 = 22 + one gap
      // 12 — a zoom-blind band would read 78 ± (zoom−1)·Δ and drift the
      // sheet cap against the strip on zoomed hosts.
      expect(document.body.style.getPropertyValue("--hk-sheet-top-inset")).toBe("78px");
    } finally {
      vi.restoreAllMocks();
      app.remove();
    }
  });

  it("keeps daylight between the app's top edge and the strip", async () => {
    // Centred on a standard short header, the strip's own upper half used
    // to kiss the very top edge (2026-10-05 user report): a ~24px centre
    // line is less than the strip's half height. The top is now the LOWER
    // of "header centre" and the topGap clearance; the boxless test DOM
    // exercises the rule on the two layout fallbacks (48px header, 43px
    // strip). The app top is deliberately non-zero (5px) so NO expectation
    // coincides with the pre-resync initial ref — each leg proves resyncTop
    // actually wrote: 5 + max(48/2, gap + 43/2).
    const app = document.createElement("div");
    app.id = "app";
    app.style.top = "5px";
    document.body.appendChild(app);
    const unmountAll = () => {
      for (const a of mounts.splice(0)) a.unmount();
    };
    try {
      setViewport(1200);
      manager.register("modal", true, "第一层");
      manager.register("modal", true, "第二层");
      await mountStrip();
      expect(strip()!.style.top).toBe("38.5px");
      unmountAll();

      // A host pinning the legacy, header-centred position passes 0:
      // 5 + max(24, 0 + 21.5) — the centre branch wins again.
      await mountStrip({ topGap: 0 });
      expect(strip()!.style.top).toBe("29px");
      unmountAll();

      // And a host wanting more air simply raises the gap.
      await mountStrip({ topGap: 40 });
      expect(strip()!.style.top).toBe("66.5px");
      unmountAll();

      // A NaN gap is host junk: it falls back to the default instead of
      // poisoning Math.max into `top: NaNpx` (which the browser drops).
      await mountStrip({ topGap: Number.NaN });
      expect(strip()!.style.top).toBe("38.5px");
    } finally {
      unmountAll();
      app.remove();
    }
  });

  it("publishes the sheet top band while up and clears it with the strip", async () => {
    // The strip is the authority on its own band: while it is up, mobile
    // bottom sheets must stop below "strip bottom edge + one more gap" —
    // the sheet family consumes --hk-sheet-top-inset as exactly that
    // line, so the strip PUBLISHES it on <body> (inline beats a host's
    // :root token while up) and withdraws it when the strip goes away.
    // Boxless DOM → fallback geometry: band = topPx + 43/2 + gap.
    const app = document.createElement("div");
    app.id = "app";
    document.body.appendChild(app);
    const unmountAll = () => {
      for (const a of mounts.splice(0)) a.unmount();
    };
    try {
      setViewport(1200);
      manager.register("modal", true, "第一层");
      manager.register("modal", true, "第二层");
      await mountStrip();
      // 0 (app top) + max(24, 12 + 21.5) + 21.5 + 12.
      expect(document.body.style.getPropertyValue("--hk-sheet-top-inset")).toBe("67px");

      // Unmounting a visible strip withdraws the band synchronously
      // (onBeforeUnmount) — a stale band must not outlive its publisher
      // (mutation round M5: removing the unmount clear passed everything
      // else green).
      unmountAll();
      await nextTick();
      expect(document.body.style.getPropertyValue("--hk-sheet-top-inset")).toBe("");

      // A host wanting more air raises the gap; the band follows it.
      await mountStrip({ topGap: 40 });
      expect(document.body.style.getPropertyValue("--hk-sheet-top-inset")).toBe("123px");

      // The promise lives with the strip: drop back to a single layer and
      // the property is withdrawn — the host token rules again.
      const entries = [...manager.registry.value.values()];
      manager.unregister(entries[entries.length - 1].id);
      await until(() => strip() === null);
      expect(document.body.style.getPropertyValue("--hk-sheet-top-inset")).toBe("");
    } finally {
      unmountAll();
      app.remove();
    }
  });

  it("paints the fallback position before any resync can run", async () => {
    // A host whose app root id never resolves leaves resyncTop at its
    // early-return, so the strip paints the INITIAL ref: that line must
    // already encode the clearance rule on the two layout fallbacks
    // (48px header, 43px strip), not a legacy literal. Every other
    // style.top assertion lives in tests that create #app, where the
    // pre-mount resync overwrites the init before the first render
    // (mutation round M5: reverting the init to a bare 24 passed
    // everything else green).
    setViewport(1200);
    manager.register("modal", true, "第一层");
    manager.register("modal", true, "第二层");
    await mountStrip({ appRootId: "no-such-root" });
    expect(strip()!.style.top).toBe("33.5px");
    // The band promise holds on the fallbacks too (no app root is no
    // excuse for going quiet while the sheets are watching):
    // 33.5 + 43/2 + 12.
    expect(document.body.style.getPropertyValue("--hk-sheet-top-inset")).toBe("67px");
    for (const a of mounts.splice(0)) a.unmount();

    // The init follows the prop the same way the resync does.
    await mountStrip({ appRootId: "no-such-root", topGap: 0 });
    expect(strip()!.style.top).toBe("21.5px");
    expect(document.body.style.getPropertyValue("--hk-sheet-top-inset")).toBe("43px");
  });

  it("writes the viewport fence in the strip's own px", async () => {
    // A vw-authored cap would be scaled by a host root zoom at paint, so the
    // fence is re-derived from the live viewport (minus the shared gutter)
    // and written as local px — exactly like the strip's `top`.
    setViewport(360);
    manager.register("modal", true, "第一层");
    manager.register("modal", true, "第二层");
    await mountStrip();
    expect(strip()!.style.maxWidth).toBe("344px");

    setViewport(1200);
    await nextTick();
    expect(strip()!.style.maxWidth).toBe("1168px");
  });

  it("never folds the current layer away, even when nothing else fits", async () => {
    // The last layer IS the strip's reason to exist: when no tail fits at
    // all it keeps the strip and its own CSS ellipsis does the rest. Only
    // the trigger may be left standing if the loop ever walked past it.
    setViewport(120);
    manager.register("modal", true, "第一层");
    manager.register("modal", true, "第二层");
    manager.register("modal", true, "第三层");
    const restore = stubWidths((el) =>
      el.classList.contains("hk-modal-breadcrumb-more") ? 24 : 400,
    );
    try {
      await mountStrip();
      expect(more()).not.toBeNull();
      expect(labels()).toEqual(["第三层"]);
    } finally {
      restore();
    }
  });

  it("re-measures when the clone's box moves (late webfont, host type scale)", async () => {
    // The strip's ruler is observed: a font swap changes every crumb's
    // width without a resize, and the fold must follow it.
    class FakeRO {
      static instances: FakeRO[] = [];
      observed: Element[] = [];
      constructor(private readonly cb: () => void) {
        FakeRO.instances.push(this);
      }
      observe(el: Element): void {
        this.observed.push(el);
      }
      unobserve(): void {}
      disconnect(): void {
        this.observed = [];
      }
      fire(): void {
        this.cb();
      }
    }
    vi.stubGlobal("ResizeObserver", FakeRO);
    let width = 20; // a narrow font: everything fits
    const restore = stubWidths(() => width);
    try {
      setViewport(360);
      manager.register("modal", true, "第一层标题占位一二三");
      manager.register("modal", true, "第二层标题占位一二三");
      await mountStrip();
      expect(more()).toBeNull();
      const ro = FakeRO.instances.find((inst) =>
        inst.observed.some((el) => el.classList.contains("hk-modal-breadcrumb-measure")),
      );
      expect(ro, "the clone answers the observer").toBeTruthy();

      width = 400; // the webfont lands: the same labels now measure wide
      ro!.fire();
      await nextTick();
      expect(more()).not.toBeNull();
    } finally {
      restore();
      vi.unstubAllGlobals();
    }
  });

  it("re-decides the fold when the viewport widens", async () => {
    setViewport(320);
    manager.register("modal", true, "第一层标题占位一二三");
    manager.register("modal", true, "第二层标题占位一二三");
    manager.register("modal", true, "第三层标题占位一二三");
    await mountStrip();
    expect(more()).not.toBeNull();
    expect(labels().length).toBeLessThan(3);

    setViewport(2400);
    await nextTick();
    // Unfolding dismisses the trigger and replays the leading crumbs
    // through the list container — both linger as ghosts for a frame.
    await until(() => more() === null && labels().length === 3);
    expect(more()).toBeNull();
    expect(labels()).toHaveLength(3);
  });
});

describe("HkModalBreadcrumb all-layers menu", () => {
  function registerStack(extraTitle: string): void {
    STACK_TITLES.forEach((title) => manager.register("modal", true, title));
    manager.register("modal", true, extraTitle);
  }

  it("lists every layer reversed, full names, current row selected", async () => {
    setViewport(360);
    registerStack("细节");
    await mountStrip();
    const allTitles = [...STACK_TITLES, "细节"];
    expect(more()).not.toBeNull();

    more()!.click();
    await nextTick();
    await nextTick();
    const rows = menuRows();
    // EVERY layer, topmost first (reverse stack order) — not just the
    // folded prefix — with full names: the strip's clamp never reaches
    // here.
    expect(rows.map((row) => row.textContent)).toEqual(
      allTitles.slice().reverse(),
    );
    expect(rows.some((row) => row.textContent?.includes("…"))).toBe(false);
    // The current layer is marked with the unified menu-item grammar's
    // selected face (HkMenuActionItem `active` → [data-active]), and it
    // is the ONLY selected row.
    const selected = rows.filter((row) => row.hasAttribute("data-active"));
    expect(selected).toHaveLength(1);
    expect(selected[0].textContent).toBe("细节");
  });

  it("never lists the menu's own sheet among the layers", async () => {
    setViewport(360);
    registerStack("细节");
    await mountStrip();
    more()!.click();
    await nextTick();
    await nextTick();
    // The sheet form registered as a blocking layer (the strip itself
    // lists it as a crumb — see the docking test below), yet the menu's
    // rows stay the WINDOWS only: selecting "the menu" is not a place
    // to go.
    const rows = menuRows();
    expect(rows.map((row) => row.textContent)).not.toContain("All layers");
    expect(rows).toHaveLength(STACK_TITLES.length + 1);
  });

  it("docks the menu as a bottom-up sheet on mobile", async () => {
    setViewport(360);
    registerStack("细节");
    await mountStrip();
    more()!.click();
    await nextTick();
    await nextTick();
    const panel = document.body.querySelector<HTMLElement>(".hk-popover-panel")!;
    expect(panel).toBeTruthy();
    expect(panel.classList.contains("hk-is-sheet")).toBe(true);
    expect(document.body.querySelector(".hk-popover-scrim")).not.toBeNull();
    // The blocking sheet registers with the popup manager like every other
    // window layer — it is named, and it counts as a layer of the stack it
    // was opened from.
    const blocking = [...manager.registry.value.values()].filter((entry) => entry.blocking);
    expect(blocking.map((entry) => entry.title)).toContain("All layers");
    // It is a window layer in every sense — including naming itself as the
    // current crumb of the very strip it was opened from.
    expect(
      strip()!.querySelector(".hk-modal-breadcrumb-item-current")!.textContent,
    ).toBe("All layers");
  });

  it("drops the trigger and the menu once the stack stops folding", async () => {
    setViewport(360);
    manager.register("modal", true, "自动化测试流水线冒烟");
    manager.register("modal", true, "自动化测试流水线冒烟");
    manager.register("modal", true, "自动化测试流水线冒烟");
    await mountStrip();
    more()!.click();
    await nextTick();
    await nextTick();
    expect(menuRows().length).toBeGreaterThan(0);
    expect(more()!.getAttribute("aria-expanded")).toBe("true");

    // Wide enough for the whole stack, still the same form factor (so the
    // popover's own breakpoint rule is not what closes it): the strip now
    // shows every layer itself, and the trigger the menu is anchored to
    // goes with it.
    setViewport(760);
    await until(
      () =>
        more() === null &&
        ![...manager.registry.value.values()].some((entry) => entry.blocking),
    );
    expect(more()).toBeNull();
    expect(labels()).toHaveLength(3);
  });

  it("anchors the menu under the trigger on desktop", async () => {
    setViewport(800);
    registerStack("细节");
    await mountStrip();
    more()!.click();
    await nextTick();
    await nextTick();
    const panel = document.body.querySelector<HTMLElement>(".hk-popover-panel")!;
    expect(panel).toBeTruthy();
    expect(panel.classList.contains("hk-is-sheet")).toBe(false);
    expect(panel.getAttribute("aria-label")).toBe("All layers");
    expect(document.body.querySelector(".hk-popover-scrim")).toBeNull();
    // Anchored = a hidden level: nothing new joins the window stack.
    expect([...manager.registry.value.values()].filter((entry) => entry.blocking)).toHaveLength(0);
  });

  it("navigates back by closing every layer above the chosen one", async () => {
    setViewport(360);
    const closes = STACK_TITLES.map(() => vi.fn());
    STACK_TITLES.forEach((title, i) => {
      manager.register("modal", true, title, false, closes[i]);
    });
    // The topmost layer's owner registered no close channel: a jump back
    // past it must leave it alone rather than tear it down behind its
    // owner's back.
    const noChannel = manager.register("modal", true, "没有关闭通道的层级占位文本");
    await mountStrip();
    more()!.click();
    await nextTick();
    await nextTick();
    const rows = menuRows();
    expect(rows.length).toBeGreaterThan(1);
    // Reversed order: the topmost layer (the no-close-channel one) leads.
    expect(rows[0].textContent).toBe("没有关闭通道的层级占位文本");

    // Rows are reverse stack order: past the no-channel topmost (row 0),
    // rows[k] is STACK_TITLES[STACK_TITLES.length - k] — pick k = 3,
    // i.e. STACK_TITLES[5]; everything above it closes, it and
    // everything below it stay.
    rows[3].click();
    await nextTick();
    for (let i = 0; i <= 5; i++) {
      expect(closes[i]).not.toHaveBeenCalled();
    }
    for (let i = 6; i < closes.length; i++) {
      expect(closes[i]).toHaveBeenCalledTimes(1);
    }
    expect(manager.registry.value.has(noChannel.id)).toBe(true);
    // The jump dismisses the menu that carried it.
    expect(more()!.getAttribute("aria-expanded")).toBe("false");
  });
});

describe("HkModalBreadcrumb motion", () => {
  /** happy-dom computes no transition durations, so Vue tears a leaving
   *  node down the same frame it leaves — too fast to observe the leave
   *  classes. This lend lends the queried elements a real duration so
   *  Vue's whenTransitionEnds schedules the removal on a clock instead. */
  function lendTransitionDuration(match: (el: Element) => boolean, duration = "0.3s"): void {
    const original = window.getComputedStyle.bind(window);
    vi.spyOn(window, "getComputedStyle").mockImplementation(
      (el: Element, pseudo?: string | null): CSSStyleDeclaration => {
        const decl = original(el, pseudo ?? undefined);
        if (!match(el)) return decl;
        return new Proxy(decl, {
          get(target, prop, recv) {
            if (prop === "transitionDuration") return `${duration}, ${duration}`;
            if (prop === "transitionDelay") return "0s, 0s";
            if (prop === "transitionProperty") return "opacity, transform";
            if (prop === "animationDuration") return "0s";
            if (prop === "animationDelay") return "0s";
            const v = Reflect.get(target, prop, recv);
            return typeof v === "function" ? (v as (...a: unknown[]) => unknown).bind(target) : v;
          },
        });
      },
    );
  }

  it("hosts the visible crumbs in the keyed list container", async () => {
    manager.register("modal", true, "Settings");
    manager.register("modal", true, "Details");
    await mountStrip();
    const levels = strip()!.querySelectorAll(
      ":scope > .hk-modal-breadcrumb-levels",
    );
    expect(levels).toHaveLength(1);
    // The crumbs — and ONLY the crumbs — live inside the group; the
    // measurement clone stays a direct child of the nav (it is the ruler,
    // not part of the choreography).
    expect(
      levels[0].querySelectorAll(":scope > .hk-modal-breadcrumb-crumb"),
    ).toHaveLength(2);
    expect(strip()!.querySelector(":scope > .hk-modal-breadcrumb-measure")).not.toBeNull();
    // Resting: no transition class leaks onto the settled group.
    expect(strip()!.querySelector(".hk-list-surface-enter-active")).toBeNull();
    expect(strip()!.querySelector(".hk-list-surface-leave-active")).toBeNull();
  });

  it("animates a crumb in when its window joins the stack", async () => {
    manager.register("modal", true, "第一层");
    manager.register("modal", true, "第二层");
    await mountStrip();
    manager.register("modal", true, "第三层");
    await nextTick();
    const crumbs = visibleCrumbs();
    expect(crumbs).toHaveLength(3);
    // The arrival carries the window choreography's enter classes (the
    // sheet gives them their rise + settle + fade; here we pin the WIRING).
    expect(crumbs[2].classList.contains("hk-list-surface-enter-active")).toBe(true);
    await until(() => !crumbs[2].classList.contains("hk-list-surface-enter-active"));
    // Settled crumbs lose every transition class.
    expect(crumbs[2].className).not.toMatch(/hk-list-surface/);
  });

  it("animates a crumb out (pinned ghost) when its window closes", async () => {
    // THREE layers: closing one of two dismisses the whole strip (its own
    // leave), which freezes the nav — a crumb-level leave needs a
    // survivor behind it.
    lendTransitionDuration((el) => el.classList.contains("hk-modal-breadcrumb-crumb"));
    try {
      const win = manager.register("modal", true, "第一层");
      manager.register("modal", true, "第二层");
      manager.register("modal", true, "第三层");
      await mountStrip();
      manager.unregister(win.id);
      await nextTick();
      // The leaving crumb stays in the DOM — pinned out of flow, sinking
      // back to the window-leave pose — while its siblings take over.
      const ghosts = strip()!.querySelectorAll(
        ":scope > .hk-modal-breadcrumb-levels > .hk-modal-breadcrumb-crumb",
      );
      expect(ghosts).toHaveLength(3);
      expect(ghosts[0].classList.contains("hk-list-surface-leave-active")).toBe(true);
      expect(ghosts[0].textContent).toContain("第一层");
      // And the ghosts are real (the survivors show no leave class).
      expect(ghosts[1].classList.contains("hk-list-surface-leave-active")).toBe(false);
      expect(ghosts[2].classList.contains("hk-list-surface-leave-active")).toBe(false);
      await until(
        () =>
          strip() === null ||
          strip()!.querySelector(".hk-list-surface-leave-active") === null,
        1500,
      );
    } finally {
      vi.restoreAllMocks();
    }
  });

  it("survives a reopen inside the leave window (band + fold end state)", async () => {
    // The strip's no-mode reopen: closing the last-but-one starts the
    // frozen strip's leave, and a window opened inside that window
    // fast-forwards the old nav while a successor mounts. This test pins
    // the observable END STATE: the band must survive the whole exchange,
    // the successor must stand, and the fold must still stand after the
    // slow tick re-measures through navRef. (It does NOT discriminate the
    // belt-and-suspenders race guards in the tsx — those are inert under
    // Vue 3.5.40's fast-forward and were verified with a real-Chrome
    // mutation pair during review.)
    lendTransitionDuration((el) => el.classList.contains("hk-modal-breadcrumb"));
    try {
      const win = manager.register("modal", true, "第一层");
      manager.register("modal", true, "第二层");
      await mountStrip();
      setViewport(120);
      await until(() => more() !== null);
      manager.unregister(win.id);
      await nextTick();
      // The leave keeps the band (the strip still paints above sheets).
      expect(document.body.style.getPropertyValue("--hk-sheet-top-inset")).not.toBe("");
      // Reopen inside the leave window: a successor strip mounts.
      manager.register("modal", true, "第二层续");
      await nextTick();
      await nextTick();
      expect(strip()).not.toBeNull();
      expect(document.body.style.getPropertyValue("--hk-sheet-top-inset")).not.toBe("");
      // Past the leave's nominal clock (~300ms): the band must still be
      // up and the successor standing — whatever transient the exchange
      // produced has settled by now.
      await new Promise((resolve) => setTimeout(resolve, 450));
      await nextTick();
      expect(strip()).not.toBeNull();
      expect(document.body.style.getPropertyValue("--hk-sheet-top-inset")).not.toBe("");
      // ~1.1s: the successor's slow tick re-measures the fold through
      // navRef — the fold must still stand (the trigger's existence is
      // the observable).
      await new Promise((resolve) => setTimeout(resolve, 700));
      expect(strip()).not.toBeNull();
      expect(more()).not.toBeNull();
      expect(document.body.style.getPropertyValue("--hk-sheet-top-inset")).not.toBe("");
    } finally {
      vi.restoreAllMocks();
    }
  });

  it("keeps a mid-leave strip inert: its surfaces cannot spring back", async () => {
    lendTransitionDuration((el) => el.classList.contains("hk-modal-breadcrumb"));
    try {
      // The SHORT layer opens first so the fold keeps the CUT label as the
      // visible tail — the frozen DOM then carries both tappable surfaces
      // (the "…" trigger AND the cut-name button). LONG is the layer we
      // close.
      manager.register("modal", true, "第二层");
      const win = manager.register("modal", true, LONG);
      await mountStrip();
      // Fold so the trigger exists, then drop to one layer: the strip
      // starts leaving (its DOM is frozen — trigger included).
      setViewport(120);
      await until(() => more() !== null);
      manager.unregister(win.id);
      await nextTick();
      const leaving = strip();
      expect(leaving).not.toBeNull();
      expect(leaving!.classList.contains("hk-modal-breadcrumb-leave-active")).toBe(true);
      // A tap on the frozen trigger must not re-open the menu: the
      // surfaces are unmounted and a set ref would spring open on a later
      // remount (the mid-leave guard in the tsx).
      more()!.click();
      await nextTick();
      expect(document.body.querySelector(".hk-popover-panel")).toBeNull();
      // Same for the frozen cut-label crumb's reveal (the symmetric
      // guard in toggleReveal).
      strip()!.querySelector<HTMLButtonElement>("button.hk-modal-breadcrumb-item")!.click();
      await nextTick();
      expect(document.body.querySelector(".hk-popover-panel")).toBeNull();

      await until(() => strip() === null, 1500);
      expect(strip()).toBeNull();

      // THE spring-back probe: with the guard gone, the taps above left
      // menuOpen/revealed set, and the next window would reopen the strip
      // with its panel already standing. The guard must keep both refs
      // down so the remount paints inert.
      manager.register("modal", true, "新来的层级");
      await nextTick();
      await nextTick();
      expect(strip()).not.toBeNull();
      expect(document.body.querySelector(".hk-popover-panel")).toBeNull();
    } finally {
      vi.restoreAllMocks();
    }
  });

  it("arrives on mount with the whole-surface enter classes (appear)", async () => {
    lendTransitionDuration((el) => el.classList.contains("hk-modal-breadcrumb"));
    try {
      manager.register("modal", true, "第一层");
      manager.register("modal", true, "第二层");
      await mountStrip();
      expect(strip()!.classList.contains("hk-modal-breadcrumb-enter-active")).toBe(true);
      await until(
        () => !strip()!.classList.contains("hk-modal-breadcrumb-enter-active"),
      );
    } finally {
      vi.restoreAllMocks();
    }
  });
});

/** A host app root whose header is — or is not — the window caption band:
   * the strip centres on the element `headerSelector` finds under #app,
   * and a chrome-band host hangs hikari's `.hk-chrome-band` on exactly
   * that element (native shells only). Registered in `containers` so the
   * shared afterEach removes it. */
function mountAppRoot(band: boolean): HTMLElement {
  const app = document.createElement("div");
  app.id = "app";
  const header = document.createElement("header");
  header.className = band ? "hk-glass-header hk-chrome-band" : "hk-glass-header";
  app.appendChild(header);
  document.body.appendChild(app);
  containers.push(app);
  return app;
}

function stripIn(rootId: string): HTMLElement | null {
  return document.querySelector(`#${rootId} nav.hk-modal-breadcrumb`);
}

describe("HkModalBreadcrumb above a chrome-band header (2026-12-24)", () => {
  // WHY: the strip centres on the app header, and a host whose header IS
  // the caption band claims the titlebar layer (100001) on it so no modal
  // veil can cover the band — which parked the band ABOVE the overlay root
  // (90000) the strip teleported into, and a strip centred on the band
  // painted straight under it: invisible, exactly where it had to show
  // ("the breadcrumb's layer must be above the header — it is invisible
  // now"). A band-hosted strip therefore joins the above-titlebar root.
  it("joins the above-titlebar root when the header claims the titlebar layer", async () => {
    mountAppRoot(true);
    manager.register("modal", true, "Settings");
    manager.register("modal", true, "Custom theme");
    await mountStrip();
    expect(stripIn("hk-top-root"), "the strip must paint above the band").not.toBeNull();
    expect(stripIn("hk-overlay-root")).toBeNull();
    // The crumbs are the same stack either way.
    expect(labels()).toEqual(["Settings", "Custom theme"]);
  });

  it("stays in the overlay root under a plain header (byte-identical to before)", async () => {
    mountAppRoot(false);
    manager.register("modal", true, "Settings");
    manager.register("modal", true, "Custom theme");
    await mountStrip();
    expect(stripIn("hk-overlay-root")).not.toBeNull();
    expect(stripIn("hk-top-root")).toBeNull();
  });

  it("treats the reference caption (.hk-titlebar) as a band too", async () => {
    // The mask plate is drawn on BOTH classes; the strip's root decision
    // reads the same list, so a host centring on HkTitleBar is not buried.
    const app = mountAppRoot(false);
    app.querySelector("header")!.className = "hk-titlebar";
    manager.register("modal", true, "Settings");
    manager.register("modal", true, "Custom theme");
    await mountStrip({ headerSelector: ".hk-titlebar" });
    expect(stripIn("hk-top-root"), "the strip must paint above the reference caption").not.toBeNull();
    expect(stripIn("hk-overlay-root")).toBeNull();
  });

  it("sees a band class on an outer caption wrapper (closest, not matches)", async () => {
    // A host may hang .hk-chrome-band on the wrapper around its header
    // while headerSelector names the inner header — still a band-hosted
    // strip (verification round 2).
    const app = mountAppRoot(false);
    const header = app.querySelector("header")!;
    const wrapper = document.createElement("div");
    wrapper.className = "hk-chrome-band";
    app.replaceChild(wrapper, header);
    wrapper.appendChild(header);
    manager.register("modal", true, "Settings");
    manager.register("modal", true, "Custom theme");
    await mountStrip();
    expect(stripIn("hk-top-root")).not.toBeNull();
    expect(stripIn("hk-overlay-root")).toBeNull();
  });

  it("comes back DOWN to the overlay root when the band claim goes away", async () => {
    // The root decision is re-derived, never latched (verification round 3's
    // mutation: a root that only ever goes up stayed green). A native
    // header that stops being the caption band — the layout swaps to a
    // browser-face header under an open stack — returns the strip to the
    // overlay root on the next resync.
    const app = mountAppRoot(true);
    manager.register("modal", true, "Settings");
    manager.register("modal", true, "Custom theme");
    await mountStrip();
    expect(stripIn("hk-top-root")).not.toBeNull();
    app.querySelector("header")!.classList.remove("hk-chrome-band");
    window.dispatchEvent(new Event("resize"));
    await nextTick();
    await nextTick();
    expect(stripIn("hk-overlay-root"), "the strip must follow the band claim down").not.toBeNull();
    expect(stripIn("hk-top-root")).toBeNull();
  });

  it("re-decides the root when the band class arrives while the strip is up", async () => {
    // A browser-face header that turns native mid-session (or a layout swap
    // under an open stack) is caught by the viewport/slow-tick resync — the
    // layer is decided from the SAME element the top is measured on, so it
    // can never disagree with the geometry. Vue moves the teleported node.
    const app = mountAppRoot(false);
    manager.register("modal", true, "Settings");
    manager.register("modal", true, "Custom theme");
    await mountStrip();
    expect(stripIn("hk-overlay-root")).not.toBeNull();
    app.querySelector("header")!.classList.add("hk-chrome-band");
    window.dispatchEvent(new Event("resize"));
    await nextTick();
    await nextTick();
    expect(stripIn("hk-top-root"), "the strip must follow the band claim").not.toBeNull();
    expect(stripIn("hk-overlay-root")).toBeNull();
  });

  it("carries an OPEN surface along when the root changes (review round 1, S2)", async () => {
    // The strip's popovers follow the strip's root explicitly: HkPopover's
    // own nested-in-top-root probe caches on the anchor's identity, so a
    // reveal opened while the strip sat in the overlay root would stay
    // behind there — under the band — once the strip moved up.
    const app = mountAppRoot(false);
    manager.register("modal", true, "Settings");
    manager.register("modal", true, LONG);
    await mountStrip();
    const reveal = strip()!.querySelector<HTMLButtonElement>(
      ".hk-modal-breadcrumb-item-reveal",
    )!;
    reveal.click();
    await until(() => document.querySelector("#hk-overlay-root .hk-popover-panel") !== null);
    expect(document.querySelector("#hk-overlay-root .hk-popover-panel")).not.toBeNull();

    app.querySelector("header")!.classList.add("hk-chrome-band");
    window.dispatchEvent(new Event("resize"));
    await nextTick();
    await nextTick();
    expect(stripIn("hk-top-root")).not.toBeNull();
    expect(
      document.querySelector("#hk-top-root .hk-popover-panel"),
      "the open reveal must follow the strip into the above-titlebar root",
    ).not.toBeNull();
    expect(document.querySelector("#hk-overlay-root .hk-popover-panel")).toBeNull();
  });
});
