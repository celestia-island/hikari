import { afterEach, describe, expect, it } from "vitest";
import { createApp, createCommentVNode, defineComponent, h, ref } from "vue";

import { HkCardList, HkListRow } from "./HkCardList";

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

const FakeIcon = defineComponent({
  name: "FakeIcon",
  props: { size: { type: [Number, String], default: 24 } },
  setup: (props) => () => h("svg", { "data-fake-icon": "", width: props.size, height: props.size }),
});

describe("HkCardList", () => {
  it("renders rows inside an unpadded card list landmark", () => {
    const c = mount(
      h(HkCardList, () => h(HkListRow, { title: "A" })),
    );
    expect(c.querySelector(".hk-card")).toBeTruthy();
    expect(c.querySelector(".hk-card-body-unpadded")).toBeTruthy();
    const list = c.querySelector(".hk-card-list") as HTMLElement;
    expect(list.getAttribute("role")).toBe("list");
    expect(list.querySelectorAll(".hk-list-row")).toHaveLength(1);
  });

  it("renders the empty slot instead of the list when provided without rows", () => {
    const c = mount(h(HkCardList, null, { empty: () => h("p", { class: "probe-empty" }, "empty") }));
    expect(c.querySelector(".hk-card-list")).toBeNull();
    expect(c.querySelector(".probe-empty")?.textContent).toBe("empty");
  });

  it("falls back to the empty slot when the default slot renders no rows (v-for idiom)", () => {
    const rows: Array<{ name: string }> = [];
    const c = mount(
      h(HkCardList, null, {
        default: () => rows.map((r) => h(HkListRow, { title: r.name })),
        empty: () => h("p", { class: "probe-empty" }, "empty"),
      }),
    );
    expect(c.querySelector(".hk-card-list")).toBeNull();
    expect(c.querySelector(".probe-empty")?.textContent).toBe("empty");
  });

  it("falls back to the empty slot when the default slot renders null (v-if idiom)", () => {
    const c = mount(
      h(HkCardList, null, {
        default: () => null,
        empty: () => h("p", { class: "probe-empty" }, "empty"),
      }),
    );
    expect(c.querySelector(".hk-card-list")).toBeNull();
    expect(c.querySelector(".probe-empty")).toBeTruthy();
  });

  it("falls back to the empty slot when the default slot is only a comment placeholder", () => {
    const c = mount(
      h(HkCardList, null, {
        default: () => [createCommentVNode("v-if", true)],
        empty: () => h("p", { class: "probe-empty" }, "empty"),
      }),
    );
    expect(c.querySelector(".hk-card-list")).toBeNull();
    expect(c.querySelector(".probe-empty")).toBeTruthy();
  });

  it("falls back to the empty slot when the default slot is a fragment of dead v-if comments (JSX <>{cond && …}</> idiom)", () => {
    // The compiled shape of a consumer's JSX-conditional default slot is
    // a Fragment carrying the dead comments — the shared guard must
    // recurse into it or an empty list renders an empty bordered card
    // (R2 S2-1 integration pin: this case is what makes the recursion
    // load-bearing at the HkCardList seam, not just in the unit table).
    const show = ref(false);
    const c = mount(
      h(HkCardList, null, {
        default: () => (<>{show.value && <div class="row" />}</>) as never,
        empty: () => h("p", { class: "probe-empty" }, "empty"),
      }),
    );
    expect(c.querySelector(".hk-card-list")).toBeNull();
    expect(c.querySelector(".probe-empty")).toBeTruthy();
    // The live side: real rows keep the list and hide the empty slot.
    show.value = true;
    const live = mount(
      h(HkCardList, null, {
        default: () => (<>{show.value && <div class="row" />}</>) as never,
        empty: () => h("p", { class: "probe-empty" }, "empty"),
      }),
    );
    expect(live.querySelector(".hk-card-list")).toBeTruthy();
    expect(live.querySelector(".probe-empty")).toBeNull();
  });

  it("keeps the list when rows exist even with the empty slot present", () => {
    const c = mount(
      h(HkCardList, null, {
        default: () => [h(HkListRow, { title: "A" })],
        empty: () => h("p", { class: "probe-empty" }, "empty"),
      }),
    );
    expect(c.querySelector(".hk-card-list")).toBeTruthy();
    expect(c.querySelectorAll(".hk-list-row")).toHaveLength(1);
    expect(c.querySelector(".probe-empty")).toBeNull();
  });
});

describe("HkListRow", () => {
  it("renders icon chip, title, subtitle and the trailing slot", () => {
    const c = mount(
      h(HkListRow, { icon: FakeIcon, iconTone: "success", title: "gpu-1", subtitle: "192.168.2.10" }, {
        trailing: () => h("span", { class: "probe-badge" }, "online"),
      }),
    );
    const row = c.querySelector(".hk-list-row") as HTMLElement;
    expect(row.getAttribute("role")).toBe("listitem");
    expect(row.querySelector(".hk-icon-chip-tone-success svg[data-fake-icon]")).toBeTruthy();
    expect(row.querySelector(".hk-list-row-title")?.textContent).toBe("gpu-1");
    expect(row.querySelector(".hk-list-row-subtitle")?.textContent).toBe("192.168.2.10");
    expect(row.querySelector(".hk-list-row-trailing .probe-badge")?.textContent).toBe("online");
  });

  it("keeps the default slot beside title/subtitle inside the main column", () => {
    const c = mount(
      h(HkListRow, { title: "T" }, { default: () => h("div", { class: "probe-extra" }, "extra") }),
    );
    expect(c.querySelector(".hk-list-row-main .probe-extra")).toBeTruthy();
  });

  it("activates on Enter/Space when clickable, ignoring bubbled keys", async () => {
    const clicks: string[] = [];
    const c = mount(
      h(HkListRow, {
        title: "T",
        clickable: true,
        onClick: (e: MouseEvent | KeyboardEvent) => clicks.push("key" in e ? e.key : "mouse"),
      }),
    );
    const row = c.querySelector(".hk-list-row") as HTMLElement;
    expect(row.getAttribute("tabindex")).toBe("0");
    for (const key of ["Enter", " "]) {
      row.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
      await Promise.resolve();
    }
    expect(clicks).toEqual(["Enter", " "]);
  });

  it("is not interactive without clickable", () => {
    const c = mount(h(HkListRow, { title: "T" }));
    const row = c.querySelector(".hk-list-row") as HTMLElement;
    expect(row.className).not.toContain("hk-list-row-clickable");
    expect(row.getAttribute("tabindex")).toBeNull();
  });

  it("renders the value column before the trailing slot and drops it when empty", () => {
    const c = mount(
      h(HkListRow, { title: "Quality", value: "Auto" }, {
        trailing: () => h("span", { class: "probe-switch" }, "switch"),
      }),
    );
    const row = c.querySelector(".hk-list-row") as HTMLElement;
    const value = row.querySelector(".hk-list-row-value") as HTMLElement;
    expect(value.textContent).toBe("Auto");
    const trailing = row.querySelector(".hk-list-row-trailing") as HTMLElement;
    expect(
      Array.from(row.children).indexOf(value),
      "the value column sits between the main column and the trailing slot",
    ).toBeLessThan(Array.from(row.children).indexOf(trailing));
    expect(row.querySelector(".probe-switch")?.textContent).toBe("switch");
    const empty = mount(h(HkListRow, { title: "T", value: "" }));
    expect(empty.querySelector(".hk-list-row-value")).toBeNull();
  });

  it("renders a decorative chevron after the trailing slot", () => {
    const c = mount(
      h(HkListRow, { title: "More", clickable: true, chevron: true }, {
        trailing: () => h("span", { class: "probe-trailing" }, "x"),
      }),
    );
    const row = c.querySelector(".hk-list-row") as HTMLElement;
    const chevron = row.querySelector(".hk-list-row-chevron") as HTMLElement;
    expect(chevron).toBeTruthy();
    expect(chevron.getAttribute("aria-hidden")).toBe("true");
    expect(chevron.querySelector("svg")).toBeTruthy();
    const trailing = row.querySelector(".hk-list-row-trailing") as HTMLElement;
    expect(Array.from(row.children).indexOf(chevron)).toBeGreaterThan(
      Array.from(row.children).indexOf(trailing),
    );
    const plain = mount(h(HkListRow, { title: "T" }));
    expect(plain.querySelector(".hk-list-row-chevron")).toBeNull();
  });

  it("a disabled row is inert even when clickable", async () => {
    const clicks: string[] = [];
    const c = mount(
      h(HkListRow, {
        title: "Locked",
        clickable: true,
        disabled: true,
        onClick: () => clicks.push("row"),
      }, {
        trailing: () => h("button", { class: "probe-action" }, "go"),
      }),
    );
    const row = c.querySelector(".hk-list-row") as HTMLElement;
    expect(row.getAttribute("aria-disabled")).toBe("true");
    expect(row.getAttribute("tabindex")).toBeNull();
    expect(row.tabIndex).toBe(-1);
    expect(row.className).toContain("hk-list-row-disabled");
    expect(row.className).not.toContain("hk-list-row-clickable");
    row.click();
    row.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    row.dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true }));
    await Promise.resolve();
    expect(clicks).toEqual([]);
    // The trailing control keeps owning its own press (stopPropagation),
    // so it still fires without producing a row click.
    let trailingPresses = 0;
    const action = row.querySelector(".probe-action") as HTMLElement;
    action.addEventListener("click", () => { trailingPresses += 1; });
    action.click();
    expect(trailingPresses).toBe(1);
    expect(clicks).toEqual([]);
  });

  it("an enabled clickable row still emits click on press and keyboard", async () => {
    const clicks: string[] = [];
    const c = mount(
      h(HkListRow, {
        title: "Open",
        clickable: true,
        chevron: true,
        onClick: () => clicks.push("row"),
      }),
    );
    const row = c.querySelector(".hk-list-row") as HTMLElement;
    expect(row.getAttribute("aria-disabled")).toBeNull();
    expect(row.getAttribute("tabindex")).toBe("0");
    row.click();
    row.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    await Promise.resolve();
    expect(clicks).toEqual(["row", "row"]);
  });
});
