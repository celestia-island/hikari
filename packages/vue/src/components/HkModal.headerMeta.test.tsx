import { afterEach, describe, expect, it } from "vitest";
import { createApp, defineComponent, h, nextTick, ref } from "vue";

import HkModal from "./HkModal";
/**
 * HkModal headerMeta slot contract tests:
 * - the named slot renders inside .hk-modal-header right AFTER the title,
 *   before the header actions and the close button
 * - absent the slot, no new DOM appears (backward compat)
 * - the header wears the --meta modifier only while the slot is present
 *   (it moves the title cluster's auto margin onto the meta cell)
 * (HkModal.headerLead.test.tsx covers the inline-start twin.)
 */
const mounts: Array<{ app: ReturnType<typeof createApp>; container: HTMLElement }> = [];

afterEach(() => {
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
});

async function mountModal(
  props: Record<string, unknown>,
  slots: Record<string, unknown> = {},
): Promise<HTMLElement | null> {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const open = ref(true);
  const Wrapper = defineComponent({
    setup() {
      return () =>
        h(HkModal, {
          ...props,
          modelValue: open.value,
          "onUpdate:modelValue": (v: boolean) => { open.value = v; },
        }, slots);
    },
  });
  const app = createApp(Wrapper);
  app.mount(container);
  mounts.push({ app, container });
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 0));
  await nextTick();
  return document.querySelector(".hk-modal-header");
}

function slots(header: HTMLElement | null): string[] {
  return header ? Array.from(header.children).map((child) => child.className) : [];
}

describe("HkModal headerMeta slot", () => {
  it("renders the meta between the title and the header actions", async () => {
    const header = await mountModal(
      { title: "photo.png" },
      {
        headerMeta: () => h("span", { class: "meta-x", "data-test": "chip" }, "image/png"),
        headerActions: () => h("button", { class: "act-x" }, "edit"),
      },
    );
    expect(header).not.toBeNull();
    const meta = header?.querySelector(".hk-modal-header-meta");
    expect(meta).not.toBeNull();
    expect(meta?.querySelector(".meta-x")?.textContent).toBe("image/png");
    const names = slots(header);
    expect(names[0]?.includes("hk-modal-title")).toBe(true);
    expect(names[1]?.includes("hk-modal-header-meta")).toBe(true);
    expect(names[2]?.includes("hk-modal-header-actions")).toBe(true);
    expect(names[3]?.includes("hk-modal-close")).toBe(true);
    expect(header?.classList.contains("hk-modal-header--meta")).toBe(true);
  });

  it("adds no new DOM when the slot is absent", async () => {
    const header = await mountModal({ title: "photo.png" });
    expect(header).not.toBeNull();
    expect(header?.querySelector(".hk-modal-header-meta")).toBeNull();
    expect(header?.classList.contains("hk-modal-header--meta")).toBe(false);
    const names = slots(header);
    expect(names[0]?.includes("hk-modal-title")).toBe(true);
    expect(names[1]?.includes("hk-modal-close")).toBe(true);
  });

  it("keeps the meta in the title cluster beside a lead", async () => {
    // MUT:meta-after-lead — the lead sits before the title, the meta after
    // it: lead | title | meta | close. A meta appended after the actions
    // (or before the title) reddens this order.
    const header = await mountModal(
      { title: "photo.png" },
      {
        headerLead: () => h("span", "LEAD"),
        headerMeta: () => h("span", "META"),
      },
    );
    const names = slots(header);
    expect(names[0]?.includes("hk-modal-header-lead")).toBe(true);
    expect(names[1]?.includes("hk-modal-title")).toBe(true);
    expect(names[2]?.includes("hk-modal-header-meta")).toBe(true);
    expect(names[3]?.includes("hk-modal-close")).toBe(true);
    expect(header?.classList.contains("hk-modal-header--lead")).toBe(true);
    expect(header?.classList.contains("hk-modal-header--meta")).toBe(true);
  });

  it("shows the header for a title-less modal carrying only headerMeta", async () => {
    const header = await mountModal(
      { title: undefined, closable: false },
      { headerMeta: () => h("span", "META") },
    );
    expect(header).not.toBeNull();
    expect(header?.querySelector(".hk-modal-header-meta")).not.toBeNull();
  });
});
