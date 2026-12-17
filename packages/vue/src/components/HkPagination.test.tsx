import { afterEach, describe, expect, it } from "vitest";
import { createApp, h } from "vue";

import HkPagination, {
  paginationPageMarks,
  paginationSizerOptions,
  paginationTotalStart,
  paginationTotalEnd,
} from "./HkPagination";

const mounts: Array<{ app: ReturnType<typeof createApp>; container: HTMLElement }> = [];

function mount(node: ReturnType<typeof h>) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp({ render: () => node });
  app.mount(container);
  mounts.push({ app, container });
  return container;
}

afterEach(() => {
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
});

/** The rendered page-run button labels, in order. */
function pageButtons(container: HTMLElement): HTMLButtonElement[] {
  return [...container.querySelectorAll(".hk-pagination-pages button")].filter(
    (button) => button.textContent?.trim() !== "",
  ) as HTMLButtonElement[];
}

describe("HkPagination", () => {
  it("first page renders the prev arrow disabled and the current square marked", () => {
    const c = mount(h(HkPagination, { page: 1, pageCount: 5 }));
    const prev = c.querySelector(".hk-pagination-prev") as HTMLButtonElement;
    expect(prev).not.toBeNull();
    expect(prev.disabled).toBe(true);
    const active = c.querySelector(".hk-pagination-active") as HTMLButtonElement;
    expect(active).not.toBeNull();
    expect(active.textContent).toBe("1");
    expect(active.getAttribute("aria-current")).toBe("page");
  });

  it("last page renders the next arrow disabled and the current square marked", () => {
    const c = mount(h(HkPagination, { page: 5, pageCount: 5 }));
    const next = c.querySelector(".hk-pagination-next") as HTMLButtonElement;
    expect(next.disabled).toBe(true);
    const active = c.querySelector(".hk-pagination-active") as HTMLButtonElement;
    expect(active.textContent).toBe("5");
  });

  it("middle page renders both arrows enabled with no ellipsis inside the window", () => {
    const c = mount(h(HkPagination, { page: 3, pageCount: 5 }));
    expect((c.querySelector(".hk-pagination-prev") as HTMLButtonElement).disabled).toBe(false);
    expect((c.querySelector(".hk-pagination-next") as HTMLButtonElement).disabled).toBe(false);
    expect(c.querySelector(".hk-pagination-ellipsis")).toBeNull();
    expect(pageButtons(c).map((b) => b.textContent)).toEqual(["1", "2", "3", "4", "5"]);
  });

  it("a wide run collapses with an ellipsis on the folded side", () => {
    // Page 5 of 20: pages 1–3 fold into the left ellipsis, 16–20 into the
    // right one. The window carries 4–6 plus both anchors.
    const c = mount(h(HkPagination, { page: 5, pageCount: 20 }));
    expect(pageButtons(c).map((b) => b.textContent)).toEqual([
      "1", "4", "5", "6", "20",
    ]);
    expect(c.querySelectorAll(".hk-pagination-ellipsis")).toHaveLength(2);
    // The ellipsis is decorative: it must carry aria-hidden, and exactly one
    // element in the bar may be the current page. The Rust mirror pins the
    // same shape (`pagination_render_contract`); round-1's mutation lane found
    // the Vue side unpinned — dropping aria-hidden here left vitest green.
    // MUT:removing `aria-hidden="true"` from the ellipsis span reds this.
    for (const ellipsis of c.querySelectorAll(".hk-pagination-ellipsis")) {
      expect(ellipsis.getAttribute("aria-hidden")).toBe("true");
    }
    expect(c.querySelectorAll('[aria-current="page"]')).toHaveLength(1);
    expect(c.querySelector('[aria-current="page"]')?.textContent).toBe("5");
  });

  it("the size rung lands as the component's sm/md/lg class, never the wire word", () => {
    // The surface host maps the wire's `small | medium | large` through
    // `sizeProp`; the component itself only knows `sm | md | lg`. A bare cast
    // in the host rendered `hk-pagination-small`, which the sheet does not
    // style (round 1). Pinned here at the component and at the parity fixture
    // (which now ships a small and a large face).
    // MUT:emitting the wire word instead of the rung (`small` for `sm`) reds this.
    expect(mount(h(HkPagination, { page: 1, pageCount: 3, size: "sm" })).querySelector("nav")?.className).toContain("hk-pagination-sm");
    expect(mount(h(HkPagination, { page: 1, pageCount: 3, size: "lg" })).querySelector("nav")?.className).toContain("hk-pagination-lg");
  });

  it("page marks never fold the current page away (pure function pin)", () => {
    // The regression the pure function exists for: a window that slides
    // past the anchor edge used to duplicate page 1 and swallow the
    // current page (a collapsed range that never reaches the current one).
    // MUT:starting the window at `page - siblings - 1` reds this (1 duplicated).
    const marks = paginationPageMarks(10, 30, 2);
    expect(marks.filter((m) => m.kind === "page").map((m) => m.page)).toEqual([
      1, 8, 9, 10, 11, 12, 30,
    ]);
    expect(marks.some((m) => m.kind === "ellipsis-left")).toBe(true);
    expect(marks.some((m) => m.kind === "ellipsis-right")).toBe(true);
    // Page 1 of 1: the degenerate run renders exactly one button, twice
    // keyed by the anchor collapse (the 1 is never duplicated).
    // MUT:dropping the `page > 1` guard on the window loop reds this ([1, 1]).
    expect(paginationPageMarks(1, 1, 1).map((m) => m.page)).toEqual([1]);
  });

  it("disabled refuses every control", () => {
    const c = mount(h(HkPagination, { page: 3, pageCount: 5, disabled: true }));
    for (const button of [...c.querySelectorAll("button")] as HTMLButtonElement[]) {
      expect(button.disabled, `${button.textContent ?? button.getAttribute("aria-label")} must be disabled`).toBe(true);
    }
    expect((c.querySelector(".hk-pagination-size-select") as HTMLSelectElement | null)).toBeNull();
  });

  it("page requests ride the component's own emits with the target page", () => {
    // The window on page 2 of 5 with `siblings = 1` renders 1–3 only, so the
    // page-4 request travels through NEXT, not through a bare square.
    // The CONTROLLED contract: the request carries the target page and
    // the component stores nothing — a host that ignores the event keeps
    // its page (no local copy clamped it).
    const updates: number[] = [];
    const changes: number[] = [];
    const c = mount(h(HkPagination, {
      page: 2,
      pageCount: 5,
      "onUpdate:page": (p: number) => updates.push(p),
      onChange: (p: number) => changes.push(p),
    }));
    const pages = pageButtons(c);
    // The last-page anchor is always present (one run: 1, fold, 2–3, fold, 5).
    // MUT:dropping the last-page anchor from the marks reds this (no "5").
    expect(pages.map((b) => b.textContent)).toEqual(["1", "2", "3", "5"]);
    (c.querySelector(".hk-pagination-next") as HTMLButtonElement).click();
    expect(updates).toEqual([3]);
    expect(changes).toEqual([3]);
    // The aria-current square did not move: no local state exists.
    expect((c.querySelector(".hk-pagination-active") as HTMLButtonElement).textContent).toBe("2");
    (c.querySelector(".hk-pagination-prev") as HTMLButtonElement).click();
    expect(updates).toEqual([3, 1]);
  });

  it("showTotal renders the localized read-out of the delivered window", () => {
    const c = mount(h(HkPagination, { page: 2, pageCount: 5, total: 47, pageSize: 10, showTotal: true }));
    const total = c.querySelector(".hk-pagination-total");
    expect(total).not.toBeNull();
    expect(total!.textContent).toContain("11");
    expect(total!.textContent).toContain("20");
    expect(total!.textContent).toContain("47");
  });

  it("showSizer renders the selector and fires its own emits", () => {
    const sizes: number[] = [];
    const sizeChanges: number[] = [];
    const c = mount(h(HkPagination, {
      page: 1,
      pageCount: 5,
      showSizer: true,
      "onUpdate:pageSize": (s: number) => sizes.push(s),
      onSizeChange: (s: number) => sizeChanges.push(s),
    }));
    const select = c.querySelector(".hk-pagination-size-select") as HTMLSelectElement;
    expect(select).not.toBeNull();
    expect(select.value).toBe("10");
    select.value = "50";
    select.dispatchEvent(new Event("change"));
    expect(sizes).toEqual([50]);
    expect(sizeChanges).toEqual([50]);
  });

  it("the bar is a named nav landmark", () => {
    const c = mount(h(HkPagination, { page: 1, pageCount: 3 }));
    const nav = c.querySelector("nav.hk-pagination");
    expect(nav).not.toBeNull();
    expect(nav!.getAttribute("aria-label")).toBe("Pagination");
  });

  it("size rungs and sizer options follow the pure helpers", () => {
    expect(paginationSizerOptions(10)).toEqual([10, 20, 50, 100]);
    // A host size the list does not carry joins its place in order.
    // MUT:appending instead of inserting in order reds this ([10, 20, 50, 100, 25]).
    expect(paginationSizerOptions(25)).toEqual([10, 20, 25, 50, 100]);
    expect(paginationTotalStart(2, 47, 10)).toBe(11);
    expect(paginationTotalEnd(2, 47, 10)).toBe(20);
    expect(paginationTotalEnd(5, 47, 10)).toBe(47);
  });
});
