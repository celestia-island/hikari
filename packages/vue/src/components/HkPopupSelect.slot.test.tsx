import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, h, nextTick } from "vue";

// Desktop pin, for the same module-graph reason as HkPopupSelect.test (the
// sheet half lives in HkPopupSelect.mobile): these rows render in the
// anchored popout.
vi.mock("../runtime/useBreakpoint", () => ({
  useBreakpoint: () => ({ isMobile: { value: false } }),
}));

import HkPopupSelect, { type HkPopupSelectSlot } from "./HkPopupSelect";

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
  document.body.querySelectorAll(".hk-popover-scrim, .hk-popover-panel, .hk-select-popout-host").forEach((el) => el.remove());
});

const OPTIONS = [
  { value: "a1", label: "Agent One" },
  { value: "a2", label: "Agent Two" },
];

/** Open the popout and let the anchored panel mount (it lands across a
 *  microtask — the stock-row tests wait the same way). */
async function open(c: HTMLElement) {
  c.querySelector<HTMLButtonElement>(".hk-popup-select-trigger")!
    .dispatchEvent(new MouseEvent("click", { bubbles: true }));
  await nextTick();
  await nextTick();
}

/** comment-gate-ok: fixture rationale — happy-dom never finishes leave transitions, so the panel can outlive a close; the assertion reads the trigger's `data-state` (HkSelectSheet.test), no mutation applies. */
function state(c: HTMLElement): string | undefined {
  return c.querySelector<HTMLButtonElement>(".hk-popup-select-trigger")!.dataset.state;
}

describe("HkPopupSelect — the default slot scope (HkPopupSelectSlot)", () => {
  it("a slot row's scope.select(value) emits update:modelValue and closes the popout", async () => {
    const emitted: string[] = [];
    const c = mount(
      h(
        HkPopupSelect,
        {
          modelValue: "",
          options: OPTIONS,
          "onUpdate:modelValue": (value: string) => { emitted.push(value); },
        },
        {
          // Object-form scoped slot; the arg type is the local annotation
          // against the exported contract (h()'s RawSlots is untyped).
          default: (scope: HkPopupSelectSlot) =>
            h("div", { class: "roster-row", onClick: () => scope.select("a2") }, "Agent Two"),
        },
      ),
    );
    await open(c);
    expect(state(c)).toBe("open");
    // The slot replaces the stock rows wholesale.
    expect(document.body.querySelector(".hk-popup-select-item")).toBeNull();
    const row = document.body.querySelector<HTMLElement>(".roster-row")!;
    expect(row.textContent).toBe("Agent Two");

    row.click();
    await nextTick();
    expect(emitted).toEqual(["a2"]);
    expect(state(c)).toBe("closed");
  });

  it("a slot row's scope.highlight(i) moves the keyboard cursor onto the row at i", async () => {
    // The component's own cursor machinery (scroll-to-highlight) resolving
    // onto the custom row proves the cursor really moved — not a slot-local
    // flag that only the slot can see.
    const scrolled: Element[] = [];
    const spy = vi
      .spyOn(Element.prototype, "scrollIntoView")
      .mockImplementation(function (this: Element) {
        scrolled.push(this);
      });
    try {
      // A custom roster carrying the stock row grammar, painting the cursor
      // and moving it from the scope the way the stock rows do.
      const c = mount(
        h(HkPopupSelect, { modelValue: "", options: OPTIONS }, {
          default: (scope: HkPopupSelectSlot) =>
            h("div", { class: "roster-list" }, OPTIONS.map((opt, i) =>
              h("div", {
                key: opt.value,
                class: "roster-row",
                "data-select-index": i,
                "data-highlighted": scope.active(i) || undefined,
                onPointerenter: () => scope.highlight(i),
              }, opt.label),
            )),
        }),
      );
      await open(c);
      const rowAt = (i: number) =>
        document.body.querySelector<HTMLElement>(`.roster-row[data-select-index="${i}"]`)!;
      expect(rowAt(0).textContent).toBe("Agent One");
      expect(rowAt(1).textContent).toBe("Agent Two");
      // An empty model seeds the cursor on no row.
      expect(rowAt(0).hasAttribute("data-highlighted")).toBe(false);
      expect(rowAt(1).hasAttribute("data-highlighted")).toBe(false);

      rowAt(1).dispatchEvent(new Event("pointerenter"));
      await nextTick();
      expect(rowAt(1).hasAttribute("data-highlighted")).toBe(true);
      expect(rowAt(0).hasAttribute("data-highlighted")).toBe(false);
      // ...and the component's cursor watcher scrolled that same row.
      expect(scrolled).toContain(rowAt(1));
    } finally {
      spy.mockRestore();
    }
  });

  it("hands the slot a fresh scope on every render, carrying that frame's highlightedIndex", async () => {
    const scopes: HkPopupSelectSlot[] = [];
    const c = mount(
      <HkPopupSelect
        modelValue="a1"
        options={OPTIONS}
        v-slots={{
          default: (scope: HkPopupSelectSlot) => {
            scopes.push(scope);
            return <div class="probe-row">{scope.highlightedIndex}</div>;
          },
        }}
      />,
    );
    // Closed, the popout is not mounted, so the slot has not rendered yet.
    expect(scopes).toHaveLength(0);

    await open(c);
    // Opening seeds the cursor from the model — a1 is index 0.
    const opened = scopes[scopes.length - 1]!;
    expect(opened.highlightedIndex).toBe(0);
    expect(opened.active(0)).toBe(true);
    const probe = () => document.body.querySelector(".probe-row")!;
    expect(probe().textContent).toBe("0");

    c.querySelector<HTMLButtonElement>(".hk-popup-select-trigger")!
      .dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    await nextTick();
    const stepped = scopes[scopes.length - 1]!;
    expect(stepped).not.toBe(opened);
    expect(stepped.highlightedIndex).toBe(1);
    expect(stepped.active(1)).toBe(true);
    expect(stepped.active(0)).toBe(false);
    expect(probe().textContent).toBe("1");
    // An earlier scope keeps its own frame's number, while `active` reads
    // the live cursor.
    expect(opened.highlightedIndex).toBe(0);
    expect(opened.active(1)).toBe(true);
  });

  it("keeps the cursor finite when a slot supplies the rows and options is empty", async () => {
    // chest's node picker shape: every row comes from the slot, plus a
    // sentinel row, and `options` is empty. `x % 0` is NaN; the cursor must
    // stay a whole number. comment-gate-ok: fixture rationale — M-GUARD (removing either cycle guard) is the mutation that reds this test.
    const scopes: HkPopupSelectSlot[] = [];
    const c = mount(
      <HkPopupSelect
        modelValue=""
        options={[]}
        v-slots={{
          default: (scope: HkPopupSelectSlot) => {
            scopes.push(scope);
            return <div class="probe-row">{scope.highlightedIndex}</div>;
          },
        }}
      />,
    );
    await open(c);
    const trigger = c.querySelector<HTMLButtonElement>(".hk-popup-select-trigger")!;
    trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    await nextTick();
    trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
    await nextTick();
    const last = scopes[scopes.length - 1]!;
    // -1 is the component's own "nothing highlighted" (the model is empty);
    // the guard's job is that the cursor stays a whole number, not NaN.
    expect(Number.isInteger(last.highlightedIndex)).toBe(true);
    expect(last.highlightedIndex).toBe(-1);
    expect(document.body.querySelector(".probe-row")!.textContent).toBe("-1");
  });
  it("a slot that ignores its argument renders as before, and the stock fallback is untouched", async () => {
    // A pre-scope consumer: a zero-argument slot still compiles and renders.
    const legacy = mount(
      h(HkPopupSelect, { modelValue: "", options: OPTIONS }, { default: () => h("div", { class: "legacy-row" }, "Legacy") }),
    );
    await open(legacy);
    expect(state(legacy)).toBe("open");
    expect(document.body.querySelector(".legacy-row")?.textContent).toBe("Legacy");
    expect(document.body.querySelector(".hk-popup-select-item")).toBeNull();
    const first = mounts.pop()!;
    first.app.unmount();
    first.container.remove();

    // Without a slot the stock rows render exactly as before.
    const stock = mount(h(HkPopupSelect, { modelValue: "a1", options: OPTIONS }));
    await open(stock);
    const rows = [...document.body.querySelectorAll<HTMLElement>(".hk-popup-select-item")];
    expect(rows.map((r) => r.getAttribute("data-select-index"))).toEqual(["0", "1"]);
    expect(rows.map((r) => r.textContent)).toEqual(["Agent One", "Agent Two"]);
    expect(rows[0]!.hasAttribute("data-checked")).toBe(true);
    expect(rows[1]!.hasAttribute("data-checked")).toBe(false);
    expect(rows[0]!.hasAttribute("data-highlighted")).toBe(true);
    expect(rows[1]!.hasAttribute("data-highlighted")).toBe(false);
  });
});
