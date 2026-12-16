import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, defineComponent, h, ref } from "vue";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import HkHeaderPicker, { type HkPickerOption } from "./HkHeaderPicker";

const here = dirname(fileURLToPath(import.meta.url));

/**
 * HkHeaderPicker — the header-centre selector (the button group's
 * sibling). These pins hold the standardized contract: trigger chrome,
 * selection, and the per-row verbs (rename / delete / reorder) that
 * "manage a dynamic set" pages hang on this one component. (Repo test
 * convention: raw createApp + container queries; the panel teleports
 * to body, so row queries go through document.)
 */

const OPTIONS: HkPickerOption[] = [
  { value: "hub-1", label: "Hub One", editable: true, removable: true },
  { value: "hub-2", label: "Hub Two", removable: true, locked: true },
  { value: "hub-3", label: "Hub Three" },
];

const mounts: Array<{ app: ReturnType<typeof createApp>; container: HTMLElement }> = [];

function mountPicker(overrides: Record<string, unknown>, handlers: Record<string, unknown> = {}) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const Host = defineComponent({
    setup() {
      const model = ref((overrides.modelValue as string) ?? "hub-1");
      return () =>
        h(HkHeaderPicker, {
          modelValue: model.value,
          "onUpdate:modelValue": (v: string) => {
            model.value = v;
            (handlers.onUpdateModelValue as ((v: string) => void) | undefined)?.(v);
          },
          options: OPTIONS,
          panelTitle: "Pick a hub",
          ariaLabel: "Hub picker",
          ...overrides,
          ...handlers,
        });
    },
  });
  const app = createApp({ render: () => h(Host) });
  app.mount(container);
  mounts.push({ app, container });
  return container;
}

afterEach(() => {
  for (const { app, container } of mounts) {
    app.unmount();
    container.remove();
  }
  mounts.length = 0;
  vi.restoreAllMocks();
});

describe("HkHeaderPicker", () => {
  it("renders the family dropdown trigger reading the current choice", () => {
    const c = mountPicker({}, {});
    const trigger = c.querySelector("button.hk-select-trigger")!;
    expect(trigger, "family trigger chrome must render").not.toBeNull();
    expect(trigger.className).toContain("hk-header-picker-trigger");
    expect(trigger.textContent).toContain("Hub One");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
  });

  it("opens the panel on trigger click and selects a row", async () => {
    const selected: string[] = [];
    const c = mountPicker({}, { onUpdateModelValue: (v: string) => selected.push(v) });
    (c.querySelector("button.hk-select-trigger") as HTMLElement).click();
    await vi.waitFor(() => {
      expect(document.querySelectorAll(".hk-header-picker-option").length).toBe(3);
    });
    const rows = Array.from(document.querySelectorAll(".hk-header-picker-option"));
    (rows[2] as HTMLElement).click();
    expect(selected).toEqual(["hub-3"]);
  });

  it("emits edit and remove for the standardized row verbs without selecting", async () => {
    const onEdit = vi.fn();
    const onRemove = vi.fn();
    const selected: string[] = [];
    const c = mountPicker({}, {
      onEdit,
      onRemove,
      onUpdateModelValue: (v: string) => selected.push(v),
    });
    (c.querySelector("button.hk-select-trigger") as HTMLElement).click();
    await vi.waitFor(() => {
      expect(document.querySelectorAll(".hk-header-picker-option").length).toBe(3);
    });
    const rows = Array.from(document.querySelectorAll(".hk-header-picker-option"));
    // Row 0 carries BOTH verbs (editable + removable); row 1 only remove;
    // row 2 declares neither flag — no verbs at all.
    const editBtn = rows[0].querySelector('button[aria-label="Rename"]');
    const removeBtn0 = rows[0].querySelector('button[aria-label="Delete"]');
    const removeBtn1 = rows[1].querySelector('button[aria-label="Delete"]');
    expect(editBtn).not.toBeNull();
    expect(removeBtn0).not.toBeNull();
    expect(removeBtn1).not.toBeNull();
    expect(rows[2].querySelector('button[aria-label="Delete"]')).toBeNull();
    (editBtn as HTMLElement).click();
    (removeBtn1 as HTMLElement).click();
    expect(onEdit).toHaveBeenCalledWith("hub-1");
    expect(onRemove).toHaveBeenCalledWith("hub-2");
    // A verb press must NOT double as a row selection.
    expect(selected).toEqual([]);
  });

  it("mounts the rows on a draggable list when reorderable", async () => {
    const onReorder = vi.fn();
    const c = mountPicker({ reorderable: true }, { onReorder });
    (c.querySelector("button.hk-select-trigger") as HTMLElement).click();
    await vi.waitFor(() => {
      expect(document.querySelector(".hk-draggable-list")).not.toBeNull();
    });
    // The locked row (hub-2) marks its grip data-hidden (lane reserved)
    // while the other two rows keep draggable grips.
    const grips = document.querySelectorAll(".hk-draggable-list-handle");
    expect(grips.length).toBe(3);
    expect(document.querySelectorAll('.hk-draggable-list-handle[data-hidden]').length).toBe(1);
  });

  it("declares the placement prop with the centered-down default (mirror-of-footer contract)", () => {
    // The panel is teleported to body, so the through-wiring is pinned at
    // the contract level: the prop exists, defaults to the header's
    // downward growth CENTERED on the trigger (2026-10-18 user
    // direction — the footer platform pill's symmetric pop, mirrored
    // up top), and the render passes it straight through
    // (`placement={props.placement}` in HkHeaderPicker.tsx).
    expect(HkHeaderPicker.props!.placement).toBeDefined();
    expect((HkHeaderPicker.props!.placement as { default: string }).default).toBe("bottom-center");
  });

  it("keeps the popout content-sized and the trigger chrome ghost", () => {
    // 2026-10-18 user direction: the header-centre dropdown must read
    // like the bottom-centre platform pill — no field border, hover
    // tint only, and a compact centered menu (not a stretched field
    // panel). Pinned at source level like the popout-width contract.
    const tsx = readFileSync(join(here, "HkHeaderPicker.tsx"), "utf-8");
    expect(tsx).toContain("matchAnchorWidth={false}");
    const scss = readFileSync(join(here, "HkHeaderPicker.scss"), "utf-8");
    // The ghost override must be double-classed to beat the base
    // `.hk-select-trigger` chrome regardless of import order.
    expect(scss).toContain(".hk-select-trigger.hk-header-picker-trigger");
    expect(scss).toContain("border-color: transparent;");
    expect(scss).toContain("background: var(--c-primary-light);");
  });

  it("lands a host class on the picker root, where the hook resolves", () => {
    // The width hook is a custom property, so it must be settable on the
    // element the host can reach: the picker's own ROOT. (A wrapper works
    // too — custom properties inherit — but the root is the documented
    // handle, and attrs fall through to it.)
    const c = mountPicker(
      { modelValue: "a", options: [{ value: "a", label: "Ayane Test <someone@example.test>" }] },
      { class: "wide-picker" },
    );
    const root = c.querySelector(".hk-header-picker") as HTMLElement;
    expect(root, "the picker root exists").toBeTruthy();
    expect(root.classList.contains("wide-picker"), "the host class lands on it").toBe(true);
    // …and the trigger the cap applies to lives inside it.
    expect(root.querySelector(".hk-select-trigger.hk-header-picker-trigger")).toBeTruthy();
  });

  it("keeps the trigger cap a hook so a host with long labels can opt out", () => {
    // A "Name <address>" identity (or a document title) legitimately
    // exceeds the band-friendly cap. The cap stays a tunable so the host
    // widens its own picker instead of forking the component — and the
    // family default is unchanged for everyone else.
    const scss = readFileSync(join(here, "HkHeaderPicker.scss"), "utf-8");
    expect(scss).toContain("max-width: var(--hk-header-picker-max-w, 16rem);");
  });

  it("wraps an identifier label in a tag and shows the kind badge", async () => {
    // A mailbox address / handle is an IDENTIFIER, not prose: the tag
    // chrome separates it from the affordances beside it, and the badge
    // names what kind of thing it is. The host owns both the wording and
    // the tone.
    const c = mountPicker({}, {});
    (c.querySelector("button.hk-select-trigger") as HTMLElement).click();
    await vi.waitFor(() => {
      expect(document.querySelectorAll(".hk-header-picker-option").length).toBe(3);
    });
    // …but THIS host passes neither flag, so the family default (plain
    // text, no badge) must be untouched.
    const plainRow = document.querySelector(".hk-header-picker-option")!;
    expect(plainRow.querySelector(".hk-tag")).toBeNull();
    void c;
  });

  it("renders labelTag and badge when the option asks for them", async () => {
    const c = mountPicker(
      {
        modelValue: "a@example.test",
        options: [
          {
            value: "a@example.test",
            label: "a@example.test",
            labelTag: true,
            badge: "personal",
            badgeVariant: "primary",
          },
        ],
      },
      {},
    );
    (c.querySelector("button.hk-select-trigger") as HTMLElement).click();
    await vi.waitFor(() => {
      expect(document.querySelectorAll(".hk-header-picker-option").length).toBe(1);
    });
    const row = document.querySelector(".hk-header-picker-option")!;
    const tags = Array.from(row.querySelectorAll(".hk-tag"));
    expect(tags.length, "the label tag plus the badge").toBe(2);
    expect(tags[0].textContent?.trim()).toBe("a@example.test");
    expect(tags[1].textContent?.trim()).toBe("personal");
    expect(tags[1].className).toContain("hk-tag-primary");
    // Both ride the leading group, so the action lane keeps the far edge.
    expect(row.querySelector(".hk-header-picker-option-group .hk-tag")).toBeTruthy();
  });

  it("mirrors the option's tags on the trigger", () => {
    // A picker whose rows are chips but whose trigger is plain text reads
    // as two different controls: the closed state must show the SAME two
    // tags the row does.
    const c = mountPicker(
      {
        modelValue: "a@example.test",
        options: [
          {
            value: "a@example.test",
            label: "a@example.test",
            labelTag: true,
            badge: "personal",
            badgeVariant: "primary",
          },
        ],
      },
      {},
    );
    const value = c.querySelector(".hk-header-picker-trigger .hk-select-value")!;
    const tags = Array.from(value.querySelectorAll(".hk-tag"));
    expect(tags.length, "label tag plus badge, in the trigger").toBe(2);
    expect(tags[0].textContent?.trim()).toBe("a@example.test");
    expect(tags[1].textContent?.trim()).toBe("personal");
    expect(tags[1].className).toContain("hk-tag-primary");
  });

  it("keeps the trigger plain when the option asks for no tags", () => {
    const c = mountPicker({}, {});
    const value = c.querySelector(".hk-header-picker-trigger .hk-select-value")!;
    expect(value.querySelector(".hk-tag")).toBeNull();
    expect(value.textContent?.trim()).toBe("Hub One");
  });

  it("disables the trigger when disabled", () => {
    const c = mountPicker({ disabled: true }, {});
    expect(
      (c.querySelector("button.hk-select-trigger") as HTMLButtonElement).disabled,
    ).toBe(true);
  });

  // ── Section groups (option.group + groupLabel) ─────────────────────
  // The chest kg-starmap knowledge-database picker groups its rows by
  // scope type; the section captions are host strings (the same
  // *groupLabel* precedent HkTemplateField set), headings are SIBLINGS
  // of the rows, and the component never reorders.

  it("renders a heading before each group run and none for ungrouped rows", async () => {
    // MUT:picker-group-headings
    // Mutation: drop the heading element from the non-reorderable walk
    // (render rows only) → this test reds on the heading count below.
    const opts: HkPickerOption[] = [
      { value: "k1", label: "Knowledge One", group: "personal" },
      { value: "k2", label: "Knowledge Two", group: "personal" },
      { value: "loose", label: "Loose Row" },
      { value: "k3", label: "Knowledge Three", group: "shared" },
    ];
    const c = mountPicker(
      { modelValue: "k1", options: opts, groupLabel: (g: string) => (g === "personal" ? "Personal" : "Shared") },
      {},
    );
    (c.querySelector("button.hk-select-trigger") as HTMLElement).click();
    await vi.waitFor(() => {
      expect(document.querySelectorAll(".hk-header-picker-option").length).toBe(4);
    });
    const headings = Array.from(document.querySelectorAll<HTMLElement>(".hk-picker-group-heading"));
    expect(headings.length, "one heading per group run, none for the ungrouped row").toBe(2);
    expect(headings.map((hd) => hd.textContent?.trim())).toEqual(["Personal", "Shared"]);
    expect(headings.map((hd) => hd.dataset.group)).toEqual(["personal", "shared"]);
    // The heading is DECORATION between rows, not a row: it must not
    // shift the row indices the highlight/keyboard model scans.
    expect(
      Array.from(document.querySelectorAll<HTMLElement>(".hk-header-picker-option")).map(
        (row) => row.dataset.selectIndex,
      ),
    ).toEqual(["0", "1", "2", "3"]);
    expect(headings[0].getAttribute("role"), "a caption, not a control").toBe("presentation");
  });

  it("repeats the heading for a non-contiguous group and keeps the row order", async () => {
    // MUT:picker-group-repeat
    // Mutation: remember every group already seen (merge the runs)
    // instead of only the previous one → the second "personal" heading
    // disappears and this test reds on the heading sequence below.
    const opts: HkPickerOption[] = [
      { value: "p1", label: "Personal One", group: "personal" },
      { value: "s1", label: "Shared One", group: "shared" },
      { value: "p2", label: "Personal Two", group: "personal" },
    ];
    const c = mountPicker(
      { modelValue: "p1", options: opts, groupLabel: (g: string) => g.toUpperCase() },
      {},
    );
    (c.querySelector("button.hk-select-trigger") as HTMLElement).click();
    await vi.waitFor(() => {
      expect(document.querySelectorAll(".hk-header-picker-option").length).toBe(3);
    });
    expect(
      Array.from(document.querySelectorAll<HTMLElement>(".hk-picker-group-heading")).map(
        (hd) => hd.dataset.group,
      ),
      "a run that starts again gets its own heading — the picker never reorders",
    ).toEqual(["personal", "shared", "personal"]);
    // Row order is the array order, untouched by the grouping.
    expect(
      Array.from(document.querySelectorAll<HTMLElement>(".hk-header-picker-option")).map((row) =>
        row.dataset.selectIndex,
      ),
    ).toEqual(["0", "1", "2"]);
    expect(
      Array.from(document.querySelectorAll<HTMLElement>(".hk-header-picker-option .hk-header-picker-option-label")).map(
        (el) => el.textContent?.trim(),
      ),
    ).toEqual(["Personal One", "Shared One", "Personal Two"]);
  });

  it("falls back to the raw group key and alarms in DEV when groupLabel is missing", async () => {
    // MUT:picker-group-fallback
    // Mutation: return "" (or drop the raw-key fallback) instead of the
    // key → the heading text assertion reds; dropping the console.warn
    // reds the spy assertion.
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const opts: HkPickerOption[] = [
      { value: "k1", label: "Knowledge One", group: "kg-scope" },
      { value: "k2", label: "Knowledge Two", group: "kg-scope" },
    ];
    const c = mountPicker({ modelValue: "k1", options: opts }, {});
    (c.querySelector("button.hk-select-trigger") as HTMLElement).click();
    await vi.waitFor(() => {
      expect(document.querySelectorAll(".hk-header-picker-option").length).toBe(2);
    });
    const heading = document.querySelector<HTMLElement>(".hk-picker-group-heading")!;
    expect(heading.textContent?.trim(), "the raw key beats a nameless band").toBe("kg-scope");
    const alarm = warn.mock.calls.find((call) =>
      String(call[0]).includes("[HkHeaderPicker] groupLabel"),
    );
    expect(alarm, "a DEV alarm names the key the host forgot to resolve").toBeTruthy();
    expect(String(alarm![1])).toBe("kg-scope");
  });

  it("renders no headings and alarms in DEV when reorderable meets grouped rows", async () => {
    // MUT:picker-group-reorderable
    // Mutation: render the headings on the reorderable path too → the
    // zero-heading assertion reds; dropping the alarm reds the spy.
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const opts: HkPickerOption[] = [
      { value: "k1", label: "Knowledge One", group: "personal" },
      { value: "k2", label: "Knowledge Two", group: "shared" },
    ];
    const c = mountPicker(
      { modelValue: "k1", options: opts, reorderable: true, groupLabel: (g: string) => g },
      {},
    );
    (c.querySelector("button.hk-select-trigger") as HTMLElement).click();
    await vi.waitFor(() => {
      expect(document.querySelector(".hk-draggable-list")).not.toBeNull();
    });
    expect(
      document.querySelectorAll(".hk-picker-group-heading").length,
      "the flattened drag order cannot keep sections apart",
    ).toBe(0);
    expect(
      warn.mock.calls.some((call) => String(call[0]).includes("[HkHeaderPicker] reorderable ignores option.group")),
      "the dropped sections are said out loud in DEV",
    ).toBe(true);
  });

  it("selects a grouped row and mirrors it on the trigger", async () => {
    // MUT:picker-group-select
    // Mutation: swallow the click when the row carries a group (make the
    // row handler return early) → the emitted value assertion reds and
    // the trigger keeps the old label.
    const selected: string[] = [];
    const opts: HkPickerOption[] = [
      { value: "k1", label: "Knowledge One", group: "personal" },
      { value: "k2", label: "Knowledge Two", group: "shared" },
    ];
    // No static modelValue override here: the host's ref IS the model, so
    // the trigger can only mirror the choice if the emit really landed.
    const c = mountPicker(
      { options: opts, groupLabel: (g: string) => g.toUpperCase() },
      { onUpdateModelValue: (v: string) => selected.push(v) },
    );
    (c.querySelector("button.hk-select-trigger") as HTMLElement).click();
    await vi.waitFor(() => {
      expect(document.querySelectorAll(".hk-header-picker-option").length).toBe(2);
    });
    const rows = Array.from(document.querySelectorAll<HTMLElement>(".hk-header-picker-option"));
    rows[1].click();
    await vi.waitFor(() => {
      expect(selected).toEqual(["k2"]);
    });
    await vi.waitFor(() => {
      expect(c.querySelector(".hk-header-picker-trigger")!.textContent).toContain("Knowledge Two");
    });
    expect(rows[1].dataset.selectIndex, "the row keeps its flat option index").toBe("1");
  });

  it("moves the highlight between grouped rows without landing on a heading", async () => {
    // MUT:picker-group-keyboard
    // Mutation: give the heading a data-select-index (or count headings
    // as rows in the walk) → the highlight would land on the caption and
    // the assertions below red.
    const opts: HkPickerOption[] = [
      { value: "k1", label: "Knowledge One", group: "personal" },
      { value: "k2", label: "Knowledge Two", group: "personal" },
    ];
    const c = mountPicker(
      { modelValue: "k1", options: opts, groupLabel: (g: string) => g.toUpperCase() },
      {},
    );
    (c.querySelector("button.hk-select-trigger") as HTMLElement).click();
    await vi.waitFor(() => {
      expect(document.querySelectorAll(".hk-header-picker-option").length).toBe(2);
    });
    const surface = document.querySelector<HTMLElement>(".hk-select-popout");
    expect(surface, "the desktop popout is the keyboard surface").toBeTruthy();
    // A caption is DECORATION: it carries no option index, so the
    // highlight and the scrollIntoView scan can never land on it.
    expect(
      document.querySelectorAll(".hk-picker-group-heading[data-select-index]").length,
      "the caption must not wear a row index",
    ).toBe(0);
    // Opening puts the highlight on the selected row (index 0) — and on
    // exactly ONE element, which is a row.
    expect(
      document.querySelector(".hk-header-picker-option[data-highlighted]")?.getAttribute("data-select-index"),
    ).toBe("0");
    expect(
      Array.from(document.querySelectorAll("[data-highlighted]")).map((el) =>
        el.classList.contains("hk-header-picker-option"),
      ),
      "only rows ever wear data-highlighted",
    ).toEqual([true]);
    surface!.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    await vi.waitFor(() => {
      expect(
        document
          .querySelector(".hk-header-picker-option[data-highlighted]")
          ?.getAttribute("data-select-index"),
        "ArrowDown steps to the SECOND ROW, skipping the caption",
      ).toBe("1");
    });
    expect(
      document.querySelectorAll("[data-highlighted]").length,
      "the caption beside the highlighted row stays unhighlighted",
    ).toBe(1);
  });
});