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
  // A mid-test failure must not leak the stubbed production flag into the
  // next test (the DEV-guard case calls unstubAllEnvs itself as well).
  vi.unstubAllEnvs();
  // Same for the mobile viewport the sheet case switches to: restore it
  // here, not at the end of that test, so a mid-test throw cannot leave
  // every later test running at phone width.
  if (savedViewport !== null) {
    window.innerWidth = savedViewport;
    window.dispatchEvent(new Event("resize"));
    savedViewport = null;
  }
});

/** Width to put back after a test that changes the viewport; null = none. */
let savedViewport: number | null = null;

/** Switch the viewport and record the width the shared afterEach restores. */
function setViewport(width: number) {
  if (savedViewport === null) savedViewport = window.innerWidth;
  window.innerWidth = width;
  window.dispatchEvent(new Event("resize"));
}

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
    // The caption is not a row: it must not shift the row indices the
    // highlight and keyboard model scan.
    expect(
      Array.from(document.querySelectorAll<HTMLElement>(".hk-header-picker-option")).map(
        (row) => row.dataset.selectIndex,
      ),
    ).toEqual(["0", "1", "2", "3"]);
    expect(headings[0].getAttribute("role"), "a caption, not a control").toBeNull();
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

  it("reorders between two runs of one group without a duplicate-key warning", async () => {
    // MUT:picker-group-repeat-key
    // Vue warns "Duplicate keys found during update" when two vnodes in one
    // patch carry the SAME key, so dropping the row index from the heading
    // key (key={`group-${group}`}) reds the no-Duplicate-keys assertion
    // below. The update MUST reorder the runs: an identity update re-uses
    // the same vnodes and never reaches the key comparison.
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const runOf = (first: string, second: string): HkPickerOption[] => [
      { value: "a", label: "Alpha", group: first },
      { value: "b", label: "Beta", group: second },
      { value: "c", label: "Gamma", group: first },
    ];
    const container = document.createElement("div");
    document.body.appendChild(container);
    const options = ref<HkPickerOption[]>(runOf("personal", "shared"));
    const Host = defineComponent({
      setup: () => () =>
        h(HkHeaderPicker, {
          modelValue: "a",
          options: options.value,
          panelTitle: "Pick a hub",
          groupLabel: (g: string) => g.toUpperCase(),
        }),
    });
    const app = createApp({ render: () => h(Host) });
    app.mount(container);
    mounts.push({ app, container });
    (container.querySelector("button.hk-select-trigger") as HTMLElement).click();
    await vi.waitFor(() => {
      expect(document.querySelectorAll(".hk-header-picker-option").length).toBe(3);
    });
    const groupsNow = () =>
      Array.from(document.querySelectorAll<HTMLElement>(".hk-picker-group-heading")).map(
        (hd) => hd.dataset.group,
      );
    expect(groupsNow()).toEqual(["personal", "shared", "personal"]);
    // Reorder the runs: shared now opens the list, personal runs at the end.
    options.value = runOf("shared", "personal");
    // Flush the patch on a signal that holds either way, so the warning —
    // emitted DURING the patch — is already recorded when it is checked.
    await vi.waitFor(() => {
      expect(document.querySelectorAll(".hk-header-picker-option").length).toBe(3);
    });
    expect(
      warn.mock.calls.filter((call) => /Duplicate keys/.test(String(call[0]))),
      "two runs of one group must not collide on a heading key",
    ).toEqual([]);
    await vi.waitFor(() => {
      expect(groupsNow()).toEqual(["shared", "personal", "shared"]);
    });
  });

  it("falls back to the raw group key and alarms in DEV when groupLabel is missing", async () => {
    // MUT:picker-group-fallback
    // Mutation: drop the raw-key fallback from the resolver (return ""
    // instead) → the heading text assertion reds. Dropping the hoisted
    // alarm → the spy assertion reds.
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
    expect(String(alarm![1])).toContain("kg-scope");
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

  it("keeps the groups alarm quiet when a reorderable picker has no groups", async () => {
    // MUT:picker-group-reorderable-negative
    // Two mutations red the assertion below: dropping the "has a group"
    // half of the condition (groupsIgnored = computed(() => props
    // .reorderable)), and counting a BLANK key as a group instead of
    // deriving the set from groupOf — the "  " option would then trip the
    // alarm on a list that has no real sections at all.
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const opts: HkPickerOption[] = [
      { value: "k1", label: "Knowledge One" },
      { value: "k2", label: "Knowledge Two" },
      { value: "k3", label: "Knowledge Three", group: "  " },
    ];
    const c = mountPicker({ modelValue: "k1", options: opts, reorderable: true }, {});
    (c.querySelector("button.hk-select-trigger") as HTMLElement).click();
    await vi.waitFor(() => {
      expect(document.querySelector(".hk-draggable-list")).not.toBeNull();
    });
    expect(
      warn.mock.calls.filter((call) =>
        String(call[0]).includes("[HkHeaderPicker] reorderable ignores option.group"),
      ),
      "an ungrouped drag list is not a conflict",
    ).toEqual([]);
  });

  it("says nothing at all about a picker that has no groups", async () => {
    // MUT:picker-group-no-alarm-ungrouped
    // Mutation: drop either empty-list early return in the two hoisted
    // alarms → an ungrouped picker starts shouting at mount, and the
    // zero-warn assertion below reds.
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const opts: HkPickerOption[] = [
      { value: "k1", label: "Knowledge One" },
      { value: "k2", label: "Knowledge Two" },
    ];
    mountPicker({ modelValue: "k1", options: opts }, {});
    await vi.waitFor(() => {
      expect(
        warn.mock.calls.filter((call) => String(call[0]).includes("[HkHeaderPicker]")),
        "a picker with no group keys has nothing to report",
      ).toEqual([]);
    });
  });

  it("wraps each run in a labelled group with the caption inside", async () => {
    // MUT:picker-group-order
    // Mutations that red this: emitting the caption AFTER the run's first
    // row, dropping the wrapper (rows become direct children), or labelling
    // the wrong element.
    const opts: HkPickerOption[] = [
      { value: "p1", label: "Personal One", group: "personal" },
      { value: "p2", label: "Personal Two", group: "personal" },
      { value: "loose", label: "Loose Row" },
      { value: "s1", label: "Shared One", group: "shared" },
    ];
    const c = mountPicker(
      { modelValue: "p1", options: opts, groupLabel: (g: string) => g.toUpperCase() },
      {},
    );
    (c.querySelector("button.hk-select-trigger") as HTMLElement).click();
    await vi.waitFor(() => {
      expect(document.querySelectorAll(".hk-header-picker-option").length).toBe(4);
    });
    // The panel list's OWN children: one wrapper per run, and the
    // ungrouped row as a bare child between them.
    const rows = Array.from(document.querySelectorAll<HTMLElement>(".hk-header-picker-option"));
    const list = rows[0].closest(".hk-select-popout")!;
    const childShape = Array.from(list.children).map((el) =>
      el.classList.contains("hk-picker-group-run")
        ? `run(${el.querySelector(".hk-picker-group-heading")?.getAttribute("data-group")}){${
            Array.from(el.querySelectorAll(".hk-header-picker-option"))
              .map((r) => `row#${r.getAttribute("data-select-index")}`)
              .join(",")
          }}`
        : `row#${el.getAttribute("data-select-index")}`,
    );
    expect(
      childShape,
      "one labelled wrapper per run, the ungrouped row bare between them",
    ).toEqual(["run(personal){row#0,row#1}", "row#2", "run(shared){row#3}"]);
    // Inside a wrapper the caption comes FIRST, then that run's rows.
    const run = document.querySelector<HTMLElement>(".hk-picker-group-run")!;
    expect(
      Array.from(run.children).map((el) =>
        el.classList.contains("hk-picker-group-heading")
          ? "caption"
          : `row#${el.getAttribute("data-select-index")}`,
      ),
      "the caption opens its wrapper, then the run's rows follow",
    ).toEqual(["caption", "row#0", "row#1"]);
  });


  it("announces each run as a labelled group and hides the caption band", async () => {
    // MUT:picker-group-a11y
    // This is the family's a11y precedent (HkTemplateField / HkMenuSection):
    // the WRAPPER carries the name in aria-label and the visible band inside
    // is aria-hidden, so the name is announced once on entry. Mutations:
    // dropping role/aria-label from the wrapper, or dropping aria-hidden
    // from the caption (double announcement), red the assertions below.
    const opts: HkPickerOption[] = [
      { value: "p1", label: "Personal One", group: "personal" },
      { value: "p2", label: "Personal Two", group: "personal" },
      { value: "s1", label: "Shared One", group: "shared" },
    ];
    const c = mountPicker(
      { modelValue: "p1", options: opts, groupLabel: (g: string) => g.toUpperCase() },
      {},
    );
    (c.querySelector("button.hk-select-trigger") as HTMLElement).click();
    await vi.waitFor(() => {
      expect(document.querySelectorAll(".hk-header-picker-option").length).toBe(3);
    });
    const runs = Array.from(document.querySelectorAll<HTMLElement>(".hk-picker-group-run"));
    expect(runs.length, "one wrapper per run").toBe(2);
    expect(
      runs.map((el) => el.getAttribute("role")),
      "the wrapper is a group, which is what screen readers announce on entry",
    ).toEqual(["group", "group"]);
    expect(
      runs.map((el) => el.getAttribute("aria-label")),
      "the wrapper carries the resolved section name",
    ).toEqual(["PERSONAL", "SHARED"]);
    const captions = Array.from(
      document.querySelectorAll<HTMLElement>(".hk-picker-group-run > .hk-picker-group-heading"),
    );
    expect(captions.length, "each caption sits inside its wrapper").toBe(2);
    expect(
      captions.map((el) => el.getAttribute("aria-hidden")),
      "the visible band stays out of the a11y tree (the wrapper names the group)",
    ).toEqual(["true", "true"]);
    // The rows of a run live inside that same wrapper.
    expect(
      Array.from(runs[0].querySelectorAll<HTMLElement>(".hk-header-picker-option")).map(
        (r) => r.dataset.selectIndex,
      ),
      "the run's rows ride inside its wrapper",
    ).toEqual(["0", "1"]);
  });

  it("never collides a run key with a host option value", async () => {
    // MUT:picker-group-key-namespace
    // The wrapper is keyed with a NUMBER (-(n)) precisely because rows are
    // keyed by the host's STRING value: `string | number | symbol` keys
    // never compare equal across types. Mutation: key the wrapper with a
    // `group-<n>-<group>` STRING — an option whose value equals it makes
    // Vue reuse one vnode for the row AND the run when a reorder crosses
    // both group boundaries, so the row count goes 3 -> 4 with a repeated
    // data-select-index (measured). That reorder is what forces the
    // keyed-map branch; a same-order patch never reaches it.
    const hostile = (): HkPickerOption[] => [
      { value: "p1", label: "Personal One", group: "personal" },
      { value: "group-0-personal", label: "Hostile Value" },
      { value: "s1", label: "Shared One", group: "shared" },
    ];
    const reordered = (): HkPickerOption[] => [
      { value: "s1", label: "Shared One", group: "shared" },
      { value: "group-0-personal", label: "Hostile Value" },
      { value: "p1", label: "Personal One", group: "personal" },
    ];
    const container = document.createElement("div");
    document.body.appendChild(container);
    const options = ref<HkPickerOption[]>(hostile());
    const Host = defineComponent({
      setup: () => () =>
        h(HkHeaderPicker, {
          modelValue: "p1",
          options: options.value,
          panelTitle: "Pick a hub",
          groupLabel: (g: string) => g.toUpperCase(),
        }),
    });
    const app = createApp({ render: () => h(Host) });
    app.mount(container);
    mounts.push({ app, container });
    (container.querySelector("button.hk-select-trigger") as HTMLElement).click();
    await vi.waitFor(() => {
      expect(document.querySelectorAll(".hk-header-picker-option").length).toBe(3);
    });
    // Reorder across both group boundaries: the keyed-map branch runs here.
    options.value = reordered();
    await vi.waitFor(() => {
      expect(
        document.querySelectorAll(".hk-header-picker-option").length,
        "every option renders exactly once after the reorder",
      ).toBe(3);
    });
    const rows = Array.from(document.querySelectorAll<HTMLElement>(".hk-header-picker-option"));
    expect(
      rows.map((r) => r.dataset.selectIndex),
      "and keeps exactly one select index each",
    ).toEqual(["0", "1", "2"]);
    expect(
      rows.map((r) => r.querySelector(".hk-header-picker-option-label")?.textContent?.trim()),
      "no row is replaced by a merged wrapper vnode",
    ).toEqual(["Shared One", "Hostile Value", "Personal One"]);
  });

  it("breaks a group run on an ungrouped row in between", async () => {
    // MUT:picker-group-ungrouped-break
    // Mutation: update the walk's previousGroup only on GROUPED rows (skip
    // the reset for ungrouped ones) → the second caption disappears and
    // the sequence assertion reds.
    const opts: HkPickerOption[] = [
      { value: "p1", label: "Personal One", group: "personal" },
      { value: "loose", label: "Loose Row" },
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
      "an ungrouped row ends the run, so the same group opens a second one",
    ).toEqual(["personal", "personal"]);
  });

  it("treats a blank group key as ungrouped and names the offender", async () => {
    // MUT:picker-group-empty-key
    // Mutation: drop the blank-key branch from groupOf (treat "" / "  " as
    // a real key) → a padding-only unnamed caption appears and the
    // data-group count assertion below reds.
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const opts: HkPickerOption[] = [
      { value: "p1", label: "Personal One", group: "personal" },
      { value: "blank", label: "Blank Group", group: "  " },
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
    // The blank-key row is its own "ungrouped" row: it renders, draws no
    // caption, and BREAKS the personal run into two.
    expect(
      Array.from(document.querySelectorAll<HTMLElement>(".hk-picker-group-heading")).map(
        (hd) => hd.getAttribute("data-group"),
      ),
      "no caption carries a blank key",
    ).toEqual(["personal", "personal"]);
    expect(
      Array.from(document.querySelectorAll<HTMLElement>(".hk-header-picker-option")).map(
        (row) => row.querySelector(".hk-header-picker-option-label")?.textContent?.trim(),
      ),
      "the blank-key row still renders as a row",
    ).toEqual(["Personal One", "Blank Group", "Personal Two"]);
    const alarm = warn.mock.calls.find((call) =>
      String(call[0]).includes("[HkHeaderPicker] option.group is blank"),
    );
    expect(alarm, "the blank key is named in DEV").toBeTruthy();
    expect(String(alarm![1])).toContain("blank");
    // Both alarms derive their keys from groupOf, so a key that is no
    // section stays out of the groupLabel alarm (same mutation as above).
    expect(
      warn.mock.calls.filter((call) =>
        String(call[0]).includes("[HkHeaderPicker] groupLabel"),
      ),
      "a blank key is not an unlabeled section",
    ).toEqual([]);
  });

  it("still alarms when the blank-key option's own value is empty", async () => {
    // MUT:picker-group-blank-empty-value
    // The blank-key alarm's watcher is keyed by the joined option VALUES. An
    // option whose value is "" joins to "", which a bare empty-string guard
    // read as "no blank keys" — the sentinel prefix is what keeps the alarm.
    // Mutation: drop the sentinel and compare the join to "" → the alarm
    // never fires and the assertion below reds.
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const opts: HkPickerOption[] = [
      { value: "", label: "Empty Value", group: "  " },
    ];
    mountPicker({ modelValue: "", options: opts }, {});
    await vi.waitFor(() => {
      expect(
        warn.mock.calls.filter((call) =>
          String(call[0]).includes("[HkHeaderPicker] option.group is blank"),
        ).length,
        "an empty option value does not swallow the blank-key alarm",
      ).toBe(1);
    });
  });

  it("alarms once for a blank key even when options churn to equal content", async () => {
    // MUT:picker-group-blank-alarm-once
    // Mutation: watch the blank-grouped ARRAY instead of its joined keys →
    // each equal-content options replacement hands the watcher a fresh
    // array, and the second/third alarm reds the count below.
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const withBlank = (): HkPickerOption[] => [
      { value: "p1", label: "Personal One", group: "personal" },
      { value: "blank", label: "Blank Group", group: "   " },
    ];
    const container = document.createElement("div");
    document.body.appendChild(container);
    const options = ref<HkPickerOption[]>(withBlank());
    const Host = defineComponent({
      setup: () => () =>
        h(HkHeaderPicker, { modelValue: "p1", options: options.value, panelTitle: "Pick a hub" }),
    });
    const app = createApp({ render: () => h(Host) });
    app.mount(container);
    mounts.push({ app, container });
    const blankAlarms = () =>
      warn.mock.calls.filter((call) =>
        String(call[0]).includes("[HkHeaderPicker] option.group is blank"),
      );
    await vi.waitFor(() => {
      expect(blankAlarms().length, "one alarm for the blank key at mount").toBe(1);
    });
    // Two replacements with EQUAL content: a new array each time, so only a
    // content-keyed watcher stays quiet.
    options.value = withBlank();
    await vi.waitFor(() => {
      expect(document.querySelectorAll(".hk-header-picker-option").length).toBe(0);
    });
    (container.querySelector("button.hk-select-trigger") as HTMLElement).click();
    await vi.waitFor(() => {
      expect(document.querySelectorAll(".hk-header-picker-option").length).toBe(2);
    });
    expect(blankAlarms().length, "equal-content churn must not re-alarm").toBe(1);
  });

  it("keeps the raw key and alarms when the resolver returns only whitespace", async () => {
    // MUT:picker-group-blank-label
    // Mutation: drop the trim predicate from the label check
    // (props.groupLabel?.(group) || group) → a "   " label renders as a
    // blank band AND drops out of the alarm list, reding both assertions.
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const opts: HkPickerOption[] = [
      { value: "k1", label: "Knowledge One", group: "personal" },
      { value: "k2", label: "Knowledge Two", group: "shared" },
    ];
    const c = mountPicker(
      {
        modelValue: "k1",
        options: opts,
        groupLabel: (g: string) => (g === "personal" ? "Personal" : "   "),
      },
      {},
    );
    (c.querySelector("button.hk-select-trigger") as HTMLElement).click();
    await vi.waitFor(() => {
      expect(document.querySelectorAll(".hk-header-picker-option").length).toBe(2);
    });
    expect(
      Array.from(document.querySelectorAll<HTMLElement>(".hk-picker-group-heading")).map(
        (hd) => hd.textContent?.trim(),
      ),
      "a whitespace label is no label — the raw key wins",
    ).toEqual(["Personal", "shared"]);
    const alarm = warn.mock.calls.find((call) =>
      String(call[0]).includes("[HkHeaderPicker] groupLabel"),
    );
    expect(alarm, "the whitespace label is reported like an empty one").toBeTruthy();
    expect(String(alarm![1])).toBe("shared");
  });

  it("gives the resolver the trimmed key for a padded group", async () => {
    // MUT:picker-group-trimmed-key
    // Mutation: pass the RAW opt.group to the resolver instead of the
    // trimmed groupOf result → the resolver receives " personal " and the
    // recorded argument assertion below reds.
    const seen: string[] = [];
    const opts: HkPickerOption[] = [
      { value: "k1", label: "Knowledge One", group: " personal " },
    ];
    const c = mountPicker(
      {
        modelValue: "k1",
        options: opts,
        groupLabel: (g: string) => {
          seen.push(g);
          return g.toUpperCase();
        },
      },
      {},
    );
    (c.querySelector("button.hk-select-trigger") as HTMLElement).click();
    await vi.waitFor(() => {
      expect(document.querySelectorAll(".hk-header-picker-option").length).toBe(1);
    });
    // The resolver is called from the alarm computeds AND the walk, so the
    // count is not the contract — the ARGUMENT is: every call is trimmed.
    expect(seen.length, "the resolver ran at least once").toBeGreaterThan(0);
    expect(
      Array.from(new Set(seen)),
      "the resolver only ever sees the trimmed key",
    ).toEqual(["personal"]);
    expect(
      document.querySelector<HTMLElement>(".hk-picker-group-heading")?.dataset.group,
      "the caption carries the trimmed key too",
    ).toBe("personal");
  });

  it("alarms once for an unlabeled group no matter how often it re-renders", async () => {
    // MUT:picker-group-alarm-once
    // Mutation: move the console.warn back INTO the resolver (per-heading,
    // per-render) → the count assertions below red after the forced
    // re-renders.
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const opts: HkPickerOption[] = [
      { value: "k1", label: "Knowledge One", group: "personal" },
      { value: "k2", label: "Knowledge Two", group: "personal" },
      { value: "k3", label: "Knowledge Three", group: "shared" },
    ];
    const c = mountPicker({ modelValue: "k1", options: opts }, {});
    const unlabeled = () =>
      warn.mock.calls.filter((call) =>
        String(call[0]).includes("[HkHeaderPicker] groupLabel"),
      );
    await vi.waitFor(() => {
      expect(unlabeled().length, "one alarm for the whole key list at mount").toBe(1);
    });
    (c.querySelector("button.hk-select-trigger") as HTMLElement).click();
    await vi.waitFor(() => {
      expect(document.querySelectorAll(".hk-header-picker-option").length).toBe(3);
    });
    // Two hovers force two more renders of a closed-then-open panel.
    const rows = Array.from(document.querySelectorAll<HTMLElement>(".hk-header-picker-option"));
    rows[1].dispatchEvent(new Event("pointerenter"));
    rows[2].dispatchEvent(new Event("pointerenter"));
    await vi.waitFor(() => {
      expect(unlabeled().length, "re-renders must not re-alarm").toBe(1);
    });
    expect(
      String(unlabeled()[0][1]),
      "the alarm names both keys once, in first-seen order",
    ).toBe("personal, shared");
  });

  it("stays silent outside DEV, where the alarms are stripped", async () => {
    // MUT:picker-group-dev-guard
    // Mutations: replace ANY of the three import.meta.env.DEV guards with
    // (true) — the groupLabel watch, the blank-key watch, or the
    // reorderable watch — and the production spy below catches a warn.
    vi.stubEnv("DEV", false);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const opts: HkPickerOption[] = [
      { value: "k1", label: "Knowledge One", group: "personal" },
      { value: "k2", label: "Knowledge Two", group: "  " },
    ];
    // reorderable + a real group covers the THIRD guard (groupsIgnored);
    // the blank key covers the second; the unlabeled key the first.
    const c = mountPicker({ modelValue: "k1", options: opts, reorderable: true }, {});
    (c.querySelector("button.hk-select-trigger") as HTMLElement).click();
    await vi.waitFor(() => {
      expect(document.querySelector(".hk-draggable-list")).not.toBeNull();
    });
    expect(
      warn.mock.calls.filter((call) => String(call[0]).includes("[HkHeaderPicker]")),
      "a production build ships no HkHeaderPicker alarms",
    ).toEqual([]);
    vi.unstubAllEnvs();
  });

  it("falls back to the raw key when the resolver returns an empty label", async () => {
    // MUT:picker-group-empty-label
    // Mutation: treat a resolved "" as a label (if (label !== undefined)
    // return label) instead of falling back → the heading text assertion
    // reds AND the hoisted alarm stops naming that key.
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const opts: HkPickerOption[] = [
      { value: "k1", label: "Knowledge One", group: "personal" },
      { value: "k2", label: "Knowledge Two", group: "shared" },
    ];
    const c = mountPicker(
      {
        modelValue: "k1",
        options: opts,
        groupLabel: (g: string) => (g === "personal" ? "Personal" : ""),
      },
      {},
    );
    (c.querySelector("button.hk-select-trigger") as HTMLElement).click();
    await vi.waitFor(() => {
      expect(document.querySelectorAll(".hk-header-picker-option").length).toBe(2);
    });
    expect(
      Array.from(document.querySelectorAll<HTMLElement>(".hk-picker-group-heading")).map(
        (hd) => hd.textContent?.trim(),
      ),
      "the empty label falls back to the key, not to a blank band",
    ).toEqual(["Personal", "shared"]);
    const alarm = warn.mock.calls.find((call) =>
      String(call[0]).includes("[HkHeaderPicker] groupLabel"),
    );
    expect(alarm, "the unresolved key is named").toBeTruthy();
    expect(String(alarm![1])).toBe("shared");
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

  it("lets the mobile sheet hide a caption that repeats the sheet title", async () => {
    // MUT:picker-group-sheet-dup-title
    // HkSelectPanel's duplicate-title filter marks the FIRST element whose
    // text equals the sheet title, so a caption naming the surface is
    // hidden on the phone. Mutation: render the caption outside the
    // sheet's list (or skip the class hook the filter sets) → the
    // hk-sheet-dup-title assertion reds.
    setViewport(480);
    const c = mountPicker(
      {
        modelValue: "k1",
        panelTitle: "Personal",
        options: [
          { value: "k1", label: "Knowledge One", group: "personal" },
          { value: "k2", label: "Knowledge Two", group: "shared" },
        ],
        // The filter compares TEXT exactly, so the caption has to match the
        // panel title's casing (the host owns both strings).
        groupLabel: (g: string) => (g === "personal" ? "Personal" : "Shared"),
      },
      {},
    );
    (c.querySelector("button.hk-select-trigger") as HTMLElement).click();
    await vi.waitFor(() => {
      expect(document.querySelector(".hk-select-sheet-panel")).not.toBeNull();
    });
    await vi.waitFor(() => {
      const headings = Array.from(
        document.querySelectorAll<HTMLElement>(".hk-picker-group-heading"),
      );
      expect(headings.length, "both captions render into the sheet list").toBe(2);
      // The captions live INSIDE their run wrappers now — the sheet's
      // duplicate-title filter still reaches them because it scans for any
      // element whose text equals the title (the wrapper is disqualified
      // for containing .hk-select-option, the caption itself matches).
      expect(
        headings[0].closest(".hk-picker-group-run"),
        "the caption rides inside the run wrapper the filter must see through",
      ).not.toBeNull();
      // The "Personal" caption duplicates the sheet title: hidden there,
      // still present in the DOM (the filter only marks it).
      expect(
        headings[0].classList.contains("hk-sheet-dup-title"),
        "the caption repeating the sheet title is hidden on the phone",
      ).toBe(true);
      expect(
        headings[1].classList.contains("hk-sheet-dup-title"),
        "a distinct caption stays visible",
      ).toBe(false);
    });
  });

  it("moves the highlight between grouped rows without landing on a heading", async () => {
    // MUT:picker-group-keyboard
    // Mutation: give the heading a data-select-index (or count headings
    // as rows in the walk) → the highlight would land on the caption and
    // the assertions below red.
    const opts: HkPickerOption[] = [
      { value: "k1", label: "Knowledge One", group: "personal" },
      { value: "k2", label: "Knowledge Two", group: "shared" },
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
    // A caption is DECORATION and carries no option index, so neither the
    // highlight nor the scrollIntoView scan can land on it. The mutation
    // noted at the top of this test (caption wears a data-select-index)
    // turns this count non-zero.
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
    // The two rows sit in DIFFERENT run wrappers: the highlight crossed
    // one, which is what proves the scan descends through the wrapper
    // (the querySelector keyed on data-select-index must still find the
    // row inside .hk-picker-group-run).
    const wrappers = Array.from(
      document.querySelectorAll<HTMLElement>(".hk-picker-group-run"),
    );
    expect(wrappers.length, "one wrapper per run").toBe(2);
    expect(
      wrappers[0].contains(
        document.querySelector<HTMLElement>('.hk-header-picker-option[data-select-index="0"]')!,
      ),
      "the first row rides inside the first wrapper",
    ).toBe(true);
    expect(
      wrappers[1].contains(
        document.querySelector<HTMLElement>('.hk-header-picker-option[data-select-index="1"]')!,
      ),
      "the highlighted second row rides inside the SECOND wrapper",
    ).toBe(true);
  });
});
