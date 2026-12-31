import { afterEach, describe, expect, it } from "vitest";
import { createApp, h } from "vue";

import { HkSectionCard } from "./HkSectionCard";

/**
 * HkSectionCard contract — the section-level chrome standard:
 * - the heading block carries the title and the hint (its ONLY place: the
 *   drift this component exists to end was one section printing its hint
 *   above the table and another below it)
 * - the body is ONE card: flush for tables (padded default false), padded
 *   when the body is not a table
 * - `error` replaces the body with an alert and `loading` with a spinner,
 *   both inside a PADDED card — a state is content, not a table
 * - the optional `actions` slot reaches the header (the heading row's
 *   trailing affordances), not the card
 *
 * (Repo test convention: raw createApp + document queries, no
 * @vue/test-utils.)
 */

const mounts: Array<{ app: ReturnType<typeof createApp>; container: HTMLElement }> = [];

afterEach(() => {
  while (mounts.length) {
    const { app, container } = mounts.pop()!;
    app.unmount();
    container.remove();
  }
});

function mountCard(props: Record<string, unknown>, slots: Record<string, () => unknown> = {}) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp({
    render: () => h(HkSectionCard, props as never, slots as never),
  });
  mounts.push({ app, container });
  app.mount(container);
  return container;
}

describe("HkSectionCard", () => {
  it("renders the title and the hint in the heading block, above the card", () => {
    const c = mountCard({ title: "Public domains", hint: "Where this instance is reachable." }, {
      default: () => h("table", { class: "body-table" }, h("tbody")),
    });
    const header = c.querySelector(".hk-section-header")!;
    expect(header.textContent).toContain("Public domains");
    expect(header.textContent).toContain("Where this instance is reachable.");
    // The hint belongs to the HEADER, never to the card body.
    const card = c.querySelector(".hk-card")!;
    expect(card.textContent).not.toContain("Where this instance is reachable.");
    expect(card.querySelectorAll(".body-table")).toHaveLength(1);
    // Header precedes the card in document order (the one rhythm).
    expect(header.compareDocumentPosition(card) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("keeps a table body flush in the card and pads a non-table body on request", () => {
    const flush = mountCard({ title: "T" }, { default: () => h("span", "row") });
    // HkCard spells "no padding" as a body modifier — the body carries the
    // padding decision, not the card shell.
    expect(flush.querySelector(".hk-card-body")!.className).toContain("hk-card-body-unpadded");
    const padded = mountCard({ title: "T", padded: true }, { default: () => h("span", "row") });
    // HkCard carries the padding itself — no caller wrapper.
    expect(padded.querySelector(".hk-card-body")!.className).not.toContain("hk-card-body-unpadded");
  });

  it("replaces the body with an alert on error, inside a padded card", () => {
    const c = mountCard({ title: "T", error: "boom" }, { default: () => h("span", "row") });
    expect(c.querySelector(".hk-alert")).not.toBeNull();
    expect(c.textContent).toContain("boom");
    expect(c.querySelector(".hk-card-body")!.className).not.toContain("hk-card-body-unpadded");
    expect(c.textContent).not.toContain("row");
  });

  it("replaces the body with a centred spinner while loading", () => {
    const c = mountCard({ title: "T", loading: true }, { default: () => h("span", "row") });
    expect(c.querySelector(".hk-spinner")).not.toBeNull();
    expect(c.querySelector(".hk-card-body")!.className).not.toContain("hk-card-body-unpadded");
    expect(c.textContent).not.toContain("row");
  });

  it("lets error win when both error and loading are set", () => {
    const c = mountCard({ title: "T", error: "boom", loading: true }, {
      default: () => h("span", "row"),
    });
    expect(c.querySelector(".hk-alert")).not.toBeNull();
    expect(c.querySelector(".hk-spinner")).toBeNull();
    expect(c.textContent).toContain("boom");
  });

  it("forwards the description slot into the hint position", () => {
    const c = mountCard({ title: "T" }, { description: () => h("span", "own hint") });
    const header = c.querySelector(".hk-section-header")!;
    expect(header.querySelector(".hk-section-header-description")!.textContent).toContain("own hint");
    expect(c.querySelector(".hk-card")!.textContent).not.toContain("own hint");
  });

  it("forwards icon, level and dense to the heading", () => {
    const Icon = () => h("svg", { class: "own-icon" });
    const c = mountCard({ title: "T", icon: Icon, level: "h2", dense: true });
    const header = c.querySelector(".hk-section-header")!;
    expect(header.classList.contains("hk-section-header-dense")).toBe(true);
    expect(header.querySelector("h2")).not.toBeNull();
    expect(header.querySelector(".own-icon")).not.toBeNull();
    const plain = mountCard({ title: "T" });
    expect(plain.querySelector(".hk-section-header h3")).not.toBeNull();
  });

  it("forwards the actions slot into the heading row", () => {
    const c = mountCard({ title: "T" }, { actions: () => h("button", { class: "hdr-act" }, "x") });
    expect(c.querySelector(".hk-section-header")!.querySelector(".hdr-act")).not.toBeNull();
    expect(c.querySelector(".hk-card")!.querySelector(".hdr-act")).toBeNull();
  });

  it("renders the footer under the card — and nothing when no footer is given", () => {
    const c = mountCard({ title: "T" }, {
      default: () => h("span", "row"),
      footer: () => h("p", { class: "note" }, "keep this"),
    });
    const footer = c.querySelector(".hk-section-card-footer")!;
    expect(footer.querySelector(".note")!.textContent).toBe("keep this");
    // Under the CARD, not inside it, and after it in document order.
    const card = c.querySelector(".hk-card")!;
    expect(card.querySelector(".note")).toBeNull();
    expect(card.compareDocumentPosition(footer) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    const bare = mountCard({ title: "T" });
    expect(bare.querySelector(".hk-section-card-footer")).toBeNull();
  });

  it("renders no empty header wrapper when only one of the two slots is given", () => {
    // R3 finding: forwarding an absent slot as a function returning
    // undefined left an empty `.hk-section-header-actions` /
    // `.hk-section-header-description` node behind — and in the column-flex
    // heading a zero-height item still eats a gap slot.
    const actionsOnly = mountCard({ title: "T" }, { actions: () => h("button", "x") });
    expect(actionsOnly.querySelector(".hk-section-header-actions")).not.toBeNull();
    expect(actionsOnly.querySelector(".hk-section-header-description")).toBeNull();

    const descriptionOnly = mountCard({ title: "T" }, { description: () => h("span", "hint") });
    expect(descriptionOnly.querySelector(".hk-section-header-description")).not.toBeNull();
    expect(descriptionOnly.querySelector(".hk-section-header-actions")).toBeNull();

    const neither = mountCard({ title: "T" });
    expect(neither.querySelector(".hk-section-header-actions")).toBeNull();
    expect(neither.querySelector(".hk-section-header-description")).toBeNull();
  });

  it("carries the count into the title and renders no hint paragraph when none is given", () => {
    const c = mountCard({ title: "T", count: "3" });
    expect(c.querySelector(".hk-section-header-count")!.textContent).toBe("3");
    expect(c.querySelector(".hk-section-header-description")).toBeNull();
  });

  // MUT:sectioncard-add-forward — the header's add verb forwards click + title aria.
  it("forwards the add verb into the heading with the title as its accessible name", () => {
    const seen: MouseEvent[] = [];
    const c = mountCard({
      title: "Shortcuts",
      add: true,
      onAdd: (event: MouseEvent) => seen.push(event),
    }, { default: () => h("span", "row") });
    const add = c.querySelector<HTMLButtonElement>(".hk-section-header [data-hk-section-add]")!;
    expect(add).toBeTruthy();
    expect(add.getAttribute("aria-label")).toBe("Shortcuts");
    expect(add.classList.contains("hk-icon-button-24")).toBe(true);
    expect(add.classList.contains("hk-icon-button-ghost")).toBe(true);
    expect(add.disabled).toBe(false);
    expect(c.querySelector(".hk-card")!.querySelector("[data-hk-section-add]")).toBeNull();
    add.click();
    expect(seen).toHaveLength(1);
    expect(seen[0]).toBeInstanceOf(MouseEvent);
  });

  // MUT:sectioncard-add-disabled-label — addDisabled/addLabel/order forwarding.
  it("honors addDisabled and addLabel, and renders add before custom actions", () => {
    const seen: number[] = [];
    const c = mountCard({
      title: "T",
      add: true,
      addDisabled: true,
      addLabel: "Add shortcut",
      onAdd: () => seen.push(1),
    }, { actions: () => h("button", { class: "probe-action" }, "Export") });
    const add = c.querySelector<HTMLButtonElement>("[data-hk-section-add]")!;
    expect(add.disabled).toBe(true);
    expect(add.getAttribute("aria-label")).toBe("Add shortcut");
    add.click();
    expect(seen).toHaveLength(0);
    const cluster = c.querySelector(".hk-section-header-actions")!;
    const children = Array.from(cluster.children);
    expect(children[0]!.matches("[data-hk-section-add]")).toBe(true);
    expect(children[1]!.classList.contains("probe-action")).toBe(true);

    const plain = mountCard({ title: "T" });
    expect(plain.querySelector("[data-hk-section-add]")).toBeNull();
    expect(plain.querySelector(".hk-section-header-actions")).toBeNull();
  });
});
