// AI-generated: developed with the DeepSeek Harness agent (model GLM-5.4); human-directed.
import { afterEach, describe, expect, it } from "vitest";
import { createApp, h, nextTick, type App } from "vue";

import { HkConnectionStatus } from "./HkConnectionStatus";

/**
 * The footer's CENTRE slot (2026-12-03): `HkConnectionStatus` used to render
 * an always-empty `.s-status-bar-center` band, so a host with a centred lane
 * (a site identity line, a filing number) had only `left` — whose band grows
 * to fill the row and LEFT-ALIGNS its content. The `centre` slot renders
 * into the real centre band, which is centred by the shared sheet.
 *
 * The assertions are on the DOM PARENT, not on the text: "the string is
 * somewhere in the footer" would pass for a `left` slot too.
 *
 * Mutation table: `centre-slot-unwired` (drop the slot call — the content
 * disappears), `centre-slot-steals-left` (render `left` into the centre band
 * — the left pin reds), `centre-slot-always-fills` (render a placeholder in
 * the band — the empty-band pin reds).
 */

const mounts: Array<{ app: App; container: HTMLElement }> = [];

function mountShell(slotName: "centre" | "left", text: string): HTMLElement {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp({
    render: () =>
      h(
        HkConnectionStatus,
        { standalone: true, version: "1.2.3" },
        { [slotName]: () => h("span", { class: `probe-${slotName}` }, text) },
      ),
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
  document.body.innerHTML = "";
});

describe("HkConnectionStatus's centre slot", () => {
  it("renders the centre slot INSIDE the .s-status-bar-center band", async () => {
    // MUT:centre-slot-unwired
    const container = mountShell("centre", "粤ICP备 12345678 号");
    await nextTick();
    const mark = container.querySelector<HTMLElement>(".probe-centre");
    expect(mark, "the centre content renders").not.toBeNull();
    expect(mark?.textContent).toBe("粤ICP备 12345678 号");
    const band = mark?.parentElement;
    expect(band?.className).toBe("s-status-bar-center");
    // …and the mark is not in the left band (where flex:1 left-aligns it).
    expect(band?.closest(".s-status-bar-left")).toBeNull();
  });

  it("keeps the left slot in the left band — the centre slot is additive", async () => {
    // The negative sibling: `left` must NOT migrate into the centre band.
    // MUT:centre-slot-steals-left
    const container = mountShell("left", "mock badge");
    await nextTick();
    const mark = container.querySelector<HTMLElement>(".probe-left");
    expect(mark, "the left content renders").not.toBeNull();
    expect(mark?.closest(".s-status-bar-left")).not.toBeNull();
    expect(mark?.closest(".s-status-bar-center")).toBeNull();
  });

  it("leaves the centre band EMPTY when the host passes no centre content", async () => {
    // Today's DOM for every host that does not use the slot: the band exists
    // (the sheet's three-column grid needs it) and holds nothing.
    // MUT:centre-slot-always-fills
    const container = document.createElement("div");
    document.body.appendChild(container);
    const app = createApp({ render: () => h(HkConnectionStatus, { standalone: true }) });
    app.mount(container);
    mounts.push({ app, container });
    await nextTick();
    const bands = container.querySelectorAll<HTMLElement>(".s-status-bar-center");
    expect(bands).toHaveLength(1);
    // Vue's empty-slot placeholder is a COMMENT node, not markup: no element
    // and no text lands in the band.
    expect(bands[0].querySelector("*")).toBeNull();
    expect(bands[0].textContent).toBe("");
  });
});
