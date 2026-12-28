import { afterEach, describe, expect, it } from "vitest";
import { createApp, h } from "vue";

import { HkPageHeader } from "./HkPageHeader";

const mounts: Array<{ app: ReturnType<typeof createApp>; container: HTMLElement }> = [];

function mountHeader(
  props: { title: string; subtitle?: string; dense?: boolean },
  slots?: Record<string, () => ReturnType<typeof h>>,
) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp({
    render: () => h(HkPageHeader, props, slots),
  });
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

describe("HkPageHeader", () => {
  it("renders the title and the actions slot on opposite sides", () => {
    const c = mountHeader(
      { title: "Channels" },
      { actions: () => h("button", { class: "tool-mock" }, "TOOL") },
    );
    expect(c.querySelector(".hk-page-header-title-text")?.textContent).toBe("Channels");
    const actions = c.querySelector(".hk-page-header-actions");
    expect(actions).toBeTruthy();
    expect(actions?.querySelector(".tool-mock")).toBeTruthy();
    // The title block precedes the actions row as siblings.
    expect(c.querySelector(".hk-page-header-main")?.nextElementSibling)
      .toBe(actions);
  });

  it("renders an optional subtitle under the title", () => {
    const c = mountHeader({ title: "Agents", subtitle: "Manage agent runtimes" });
    expect(c.querySelector(".hk-page-header-subtitle")?.textContent).toBe(
      "Manage agent runtimes",
    );
  });

  it("omits the subtitle node and the actions row when not provided", () => {
    const c = mountHeader({ title: "System" });
    expect(c.querySelector(".hk-page-header-subtitle")).toBeNull();
    expect(c.querySelector(".hk-page-header-actions")).toBeNull();
  });

  it("carries the dense variant class only when dense is set", () => {
    const plain = mountHeader({ title: "A" });
    const dense = mountHeader({ title: "A", dense: true });
    expect(plain.querySelector(".hk-page-header")?.className).not.toContain(
      "hk-page-header-dense",
    );
    expect(dense.querySelector(".hk-page-header")?.className).toContain(
      "hk-page-header-dense",
    );
  });
  it("renders the lead slot before the title text and no icon box", () => {
    // User ruling 2026-12-28: the page-header leading icon is retired — the
    // icon belongs to HkSectionCard/section headers. An `icon` slot passed in
    // here is ignored: no `.hk-page-header-icon` box and no probe appear.
    // MUT:page-header-icon-retired — restoring the render branch reddens this.
    const c = mountHeader(
      { title: "T" },
      {
        lead: () => h("button", { class: "probe-back" }, "Back"),
        icon: () => h("svg", { class: "probe-icon" }),
      },
    );
    const title = c.querySelector(".hk-page-header-title")!;
    expect(title.querySelector(".hk-page-header-lead .probe-back")).toBeTruthy();
    const lead = c.querySelector(".hk-page-header-lead")!;
    const text = c.querySelector(".hk-page-header-title-text")!;
    expect(lead.compareDocumentPosition(text) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(c.querySelector(".hk-page-header-icon")).toBeNull();
    expect(c.querySelector(".probe-icon")).toBeNull();
  });

  it("renders titleExtra inline after the title text", () => {
    const c = mountHeader({ title: "T" }, { titleExtra: () => h("span", { class: "probe-chip" }, "stable") });
    const extra = c.querySelector(".hk-page-header-title-text + .hk-page-header-title-extra") ??
      c.querySelector(".hk-page-header-title-extra");
    expect(extra?.textContent).toContain("stable");
  });

  it("leaves the titleExtra slot un-nudged inside the title row", () => {
    // The optical centring of this row is the TITLE TEXT's job (its line box
    // is trimmed to the cap band — see HkPageHeader.titleExtraAlign.styles
    // .test.ts). The slot itself must stay a plain flex item: any vertical
    // offset here would move every status badge and mono id in the family,
    // and no single offset can cancel a font-dependent one. MUT:phx-chip-nudge
    // puts `transform` on the slot and reddens the compiled-sheet pin.
    const c = mountHeader({ title: "T" }, {
      titleExtra: () => h("span", { class: "probe-chip" }, "stable"),
    });
    const extra = c.querySelector(".hk-page-header-title-extra") as HTMLElement;
    expect(extra.style.transform, "no inline transform on the slot").toBe("");
    expect(extra.style.marginBlockStart || extra.style.marginTop, "no inline vertical margin").toBe("");
    // The slot stays a DIRECT child of the h1, right after the text, so the
    // trim rule and the row's single cross axis both keep applying.
    expect(extra.parentElement?.classList.contains("hk-page-header-title")).toBe(true);
    expect(extra.previousElementSibling?.classList.contains("hk-page-header-title-text")).toBe(true);
  });
});
