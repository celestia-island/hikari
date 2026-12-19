/**
 * The sticky sheet's BEHAVIOUR: compile `HkTable.scss` for real, mount the
 * component, and read computed styles — not the sheet's text.
 *
 * A mutation round deleted `position: sticky`, the whole header rule and the
 * opaque background with every test still green: the only guard was a regex
 * over the file, which proves the words are there and nothing about what the
 * browser does with them. Each pin below reads what the cascade produced.
 *
 *  - `MUT:sheet-pin-position` — a pinned cell is `position: sticky` with the
 *    opaque surface and `border-box` sizing;
 *  - `MUT:sheet-header-pin` — under `stickyHeader` the header cells pin to
 *    the top token and sit ABOVE pinned body cells; a pinned header cell
 *    sits above both;
 *  - `MUT:sheet-wrapper-scroller` — a sticky-header table's wrapper stops
 *    being the scroll container (`overflow-x: visible`); a plain one keeps
 *    `auto`.
 */
import { afterEach, describe, expect, it } from "vitest";
import { resolve } from "node:path";
import * as sass from "sass";
import { createApp, h, type App } from "vue";

import { HkTable } from "../index";

const sheetCss: string = sass.compile(resolve(import.meta.dirname, "HkTable.scss"), {
  style: "compressed",
}).css;

let styleEl: HTMLStyleElement | null = null;
const mounts: Array<{ app: App; container: HTMLElement }> = [];

afterEach(() => {
  while (mounts.length) {
    const { app, container } = mounts.pop()!;
    app.unmount();
    container.remove();
  }
  styleEl?.remove();
  styleEl = null;
});

function mountSticky(stickyHeader: boolean): HTMLElement {
  styleEl = document.createElement("style");
  styleEl.textContent = sheetCss;
  document.head.appendChild(styleEl);
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp({
    render: () =>
      h(HkTable, {
        stickyHeader,
        rowKey: "id",
        columns: [
          { key: "id", title: "ID", width: "44px", sticky: "start" as const },
          { key: "name", title: "Name" },
        ],
        rows: [{ id: "r1", name: "Ada" }],
      }),
  });
  app.mount(container);
  mounts.push({ app, container });
  return container;
}

const cs = (el: Element) => getComputedStyle(el);

describe("HkTable sticky sheet behaviour", () => {
  it("makes a pinned cell a sticky, opaque, border-box cell", () => {
    const root = mountSticky(false);
    const cell = root.querySelector<HTMLElement>("tbody td.hk-table-cell-pinned")!;
    // MUT:sheet-pin-position — deleting `position: sticky`, the background or
    // the box-sizing from the sheet reddens this (computed, not text).
    expect(cs(cell).position).toBe("sticky");
    expect(cs(cell).boxSizing).toBe("border-box");
    expect(cs(cell).backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
    expect(cs(cell).zIndex).toBe("2");
    // A plain cell is none of those.
    const plain = root.querySelectorAll<HTMLElement>("tbody td")[1]!;
    // (happy-dom leaves an unpositioned element's computed `position` empty;
    // what matters is that the PLAIN cell did not become sticky.)
    expect(cs(plain).position).not.toBe("sticky");
  });

  it("pins the header above pinned body cells under stickyHeader", () => {
    const root = mountSticky(true);
    // The PLAIN header cell is the `name` column (the first th is the pinned one).
    const header = root.querySelectorAll<HTMLElement>("thead th")[1]!;
    const pinnedHeader = root.querySelector<HTMLElement>("thead th.hk-table-cell-pinned")!;
    const pinnedBody = root.querySelector<HTMLElement>("tbody td.hk-table-cell-pinned")!;
    // MUT:sheet-header-pin — dropping the `thead th` rule reddens this.
    expect(cs(header).position).toBe("sticky");
    expect(cs(header).top).toBe("0px");
    expect(Number(cs(pinnedBody).zIndex)).toBeLessThan(Number(cs(header).zIndex));
    // The corner: a header cell that is ALSO a pinned column outranks both.
    expect(Number(cs(pinnedHeader).zIndex)).toBeGreaterThan(Number(cs(header).zIndex));
  });

  it("hands the wrapper's scroller role to the host only under stickyHeader", () => {
    const plain = mountSticky(false).querySelector<HTMLElement>(".hk-table-wrapper")!;
    expect(cs(plain).overflowX).toBe("auto");
    // MUT:sheet-wrapper-scroller — deleting the `:has()` rule reddens this.
    const pinned = mountSticky(true).querySelector<HTMLElement>(".hk-table-wrapper")!;
    expect(cs(pinned).overflowX).toBe("visible");
  });
});