import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, h, nextTick, ref } from "vue";

import { HkCountdownNumber } from "./HkCountdownNumber";

/**
 * HkCountdownNumber contracts:
 *
 * - the initial render is one cell per digit plus static text for every
 *   non-digit character, with the value spelled out verbatim in the DOM
 *   — MUT:initial-digits / MUT:number-prop-stringified.
 * - type weight and size inherit from the host (no 700 / 0.75em unit
 *   styling), each digit cell is 1ch wide, 1em tall and overflowing hidden
 *   with tabular numerals — MUT:no-bold-override / MUT:cell-metrics.
 * - a value change flips only the digit cells whose character changed,
 *   re-keying each changed cell (fresh node) while unchanged cells keep
 *   their node — MUT:only-changed-flip / MUT:changed-rekeys /
 *   MUT:unchanged-keeps-node.
 * - changing the same cell again within 300ms re-keys it and restarts the
 *   flip pair, and reschedules that cell's fallback —
 *   MUT:reflip-rekeys / MUT:fallback-rescheduled.
 * - a length change rebuilds the whole row with fresh cells and no
 *   positional carryover, cancelling pending flips —
 *   MUT:length-rebuilds / MUT:length-cancels-fallback.
 * - non-digit characters stay static text and keep their node across
 *   updates — MUT:static-text / MUT:static-node-stable.
 * - the root is role="img" with aria-label from label or the value text,
 *   and every flip cell is aria-hidden — MUT:role-img-label /
 *   MUT:label-overrides / MUT:cell-aria-hidden.
 * - the cronBus fallback settles the flip 350ms after a change (same node,
 *   no key bump) and also rescues html[data-css-animations="0"], where a
 *   paused flip would otherwise leave the old digit visible —
 *   MUT:fallback-350ms / MUT:fallback-settles / MUT:fallback-no-key-bump /
 *   MUT:css-animations-off-settles / MUT:unmount-cancels-fallback.
 */
interface Mounted {
  value: ReturnType<typeof ref<string | number>>;
  app: ReturnType<typeof createApp>;
  container: HTMLElement;
}

const mounts: Mounted[] = [];

function mountCountdownNumber(initial: string | number, label?: string): Mounted {
  const value = ref<string | number>(initial);
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp({
    render() {
      return label === undefined
        ? h(HkCountdownNumber, { value: value.value })
        : h(HkCountdownNumber, { value: value.value, label });
    },
  });
  app.mount(container);
  const mounted = { value, app, container };
  mounts.push(mounted);
  return mounted;
}

function unmount(mounted: Mounted): void {
  const index = mounts.indexOf(mounted);
  if (index >= 0) mounts.splice(index, 1);
  mounted.app.unmount();
  mounted.container.remove();
}

afterEach(() => {
  for (const mounted of mounts.splice(0)) {
    mounted.app.unmount();
    mounted.container.remove();
  }
  document.documentElement.removeAttribute("data-css-animations");
  vi.useRealTimers();
});

function rootOf(container: HTMLElement): HTMLElement {
  const root = container.querySelector<HTMLElement>(".hk-countdown-number");
  if (!root) throw new Error("missing .hk-countdown-number");
  return root;
}

/** The rendered prose of the row: child nodes minus the inline <style>
 *  element (a textContent on the root would include the keyframe source). */
function visibleText(container: HTMLElement): string {
  return Array.from(rootOf(container).children)
    .filter((child) => child.tagName !== "STYLE")
    .map((child) => child.textContent ?? "")
    .join("");
}

function cellsOf(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(".hk-countdown-number-cell"));
}

function staticsOf(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(".hk-countdown-number-static"));
}

function flipTextsOf(cell: HTMLElement): { out: string | null; into: string | null } {
  return {
    out: cell.querySelector(".hk-flip-out")?.textContent ?? null,
    into: cell.querySelector(".hk-flip-in")?.textContent ?? null,
  };
}

describe("HkCountdownNumber", () => {
  it("renders one cell per digit on the first pass and keeps the value verbatim", async () => {
    const { container } = mountCountdownNumber("147");
    await nextTick();
    const root = rootOf(container);
    // MUT:initial-digits — rendering the string as one lump reds this.
    expect(visibleText(container)).toBe("147");
    expect(cellsOf(container).map((cell) => cell.textContent)).toEqual(["1", "4", "7"]);
    expect(container.querySelectorAll(".hk-flip-out")).toHaveLength(0);
    expect(container.querySelectorAll(".hk-flip-in")).toHaveLength(0);
  });

  it("stringifies a numeric value into the same per-digit cells", async () => {
    const { container } = mountCountdownNumber(147);
    await nextTick();
    // MUT:number-prop-stringified — dropping the Number prop type reds the mount.
    expect(visibleText(container)).toBe("147");
    expect(cellsOf(container).map((cell) => cell.textContent)).toEqual(["1", "4", "7"]);
  });

  it("inherits weight and size from the host and gives each digit cell its metrics", async () => {
    const { container } = mountCountdownNumber("147");
    await nextTick();
    const root = rootOf(container);
    // MUT:no-bold-override — reintroducing HkCountdownDigit's 700 / 0.75em
    // styling reds these inherited-value assertions.
    expect(root.style.fontWeight).toBe("");
    expect(root.style.fontSize).toBe("");
    expect(root.style.fontVariantNumeric).toBe("tabular-nums");
    const cell = cellsOf(container)[0];
    // MUT:cell-metrics — widening the cell or dropping overflow reds this.
    expect(cell.style.width).toBe("1ch");
    expect(cell.style.height).toBe("1em");
    expect(cell.style.lineHeight).toBe("1");
    expect(cell.style.overflow).toBe("hidden");
    expect(cell.style.fontVariantNumeric).toBe("tabular-nums");
  });

  it("flips only the digit cells that changed and re-keys them", async () => {
    const { container, value } = mountCountdownNumber("147");
    await nextTick();
    const before = cellsOf(container);

    value.value = "187";
    await nextTick();

    const after = cellsOf(container);
    expect(after).toHaveLength(3);
    // MUT:only-changed-flip — flipping every digit reds the count and the
    // untouched cells' node identity.
    expect(container.querySelectorAll(".hk-flip-out")).toHaveLength(1);
    expect(container.querySelectorAll(".hk-flip-in")).toHaveLength(1);
    // MUT:changed-rekeys — reusing the changed cell node would not restart
    // the keyframes from 0%.
    expect(after[1]).not.toBe(before[1]);
    expect(flipTextsOf(after[1])).toEqual({ out: "4", into: "8" });
    // MUT:unchanged-keeps-node — re-keying every cell reds these identities.
    expect(after[0]).toBe(before[0]);
    expect(after[2]).toBe(before[2]);
    expect(after[0].textContent).toBe("1");
    expect(after[2].textContent).toBe("7");
  });

  it("re-keys and reschedules a cell that changes again within 300ms", async () => {
    vi.useFakeTimers();
    const { container, value } = mountCountdownNumber("147");
    await nextTick();

    value.value = "148";
    await nextTick();
    const first = cellsOf(container)[2];
    expect(flipTextsOf(first)).toEqual({ out: "7", into: "8" });
    vi.advanceTimersByTime(200);

    value.value = "149";
    await nextTick();
    const second = cellsOf(container)[2];
    // MUT:reflip-rekeys — keeping the first cell node never restarts the flip.
    expect(second).not.toBe(first);
    expect(flipTextsOf(second)).toEqual({ out: "8", into: "9" });

    // MUT:fallback-rescheduled — keeping the first change's timer fires at
    // 350ms from the first change and settles the pair too early.
    vi.advanceTimersByTime(150);
    await nextTick();
    expect(flipTextsOf(cellsOf(container)[2])).toEqual({ out: "8", into: "9" });

    vi.advanceTimersByTime(200);
    await nextTick();
    expect(cellsOf(container)[2].textContent).toBe("9");
    expect(container.querySelectorAll(".hk-flip-out")).toHaveLength(0);
  });

  it("rebuilds the whole row on a length change without positional carryover", async () => {
    vi.useFakeTimers();
    const { container, value } = mountCountdownNumber("99");
    await nextTick();
    const before = cellsOf(container);

    // Start a flip, then change length: the rebuild must drop the pending
    // flip rather than align old digits to the new positions.
    value.value = "98";
    await nextTick();
    expect(vi.getTimerCount()).toBe(1);

    value.value = "100";
    await nextTick();
    const after = cellsOf(container);
    // MUT:length-rebuilds — keeping the old cells or showing a flip pair
    // after a length change reds these assertions.
    expect(after).toHaveLength(3);
    for (const cell of after) expect(before).not.toContain(cell);
    expect(after.map((cell) => cell.textContent)).toEqual(["1", "0", "0"]);
    expect(container.querySelectorAll(".hk-flip-out")).toHaveLength(0);
    expect(visibleText(container)).toBe("100");
    // MUT:length-cancels-fallback — leaving the old cell timer armed reds this.
    expect(vi.getTimerCount()).toBe(0);
  });

  it("leaves non-digit characters as static text", async () => {
    const { container, value } = mountCountdownNumber("12,345");
    await nextTick();
    expect(staticsOf(container).map((node) => node.textContent)).toEqual([","]);
    expect(cellsOf(container).map((cell) => cell.textContent)).toEqual(["1", "2", "3", "4", "5"]);
    const comma = staticsOf(container)[0];

    value.value = "12,346";
    await nextTick();
    // MUT:static-text — turning the comma into a flip cell or dropping it
    // reds this.
    expect(staticsOf(container)).toHaveLength(1);
    // MUT:static-node-stable — re-keying the separator reds this identity.
    expect(staticsOf(container)[0]).toBe(comma);
    expect(staticsOf(container)[0].textContent).toBe(",");
    expect(flipTextsOf(cellsOf(container)[4])).toEqual({ out: "5", into: "6" });
  });

  it("keeps separators, decimal points and spaces in the rendered string", async () => {
    const { container } = mountCountdownNumber("1.2 k");
    await nextTick();
    expect(visibleText(container)).toBe("1.2 k");
    expect(staticsOf(container).map((node) => node.textContent)).toEqual([".", " ", "k"]);
    expect(staticsOf(container)[1].style.whiteSpace).toBe("pre");
  });

  it("names the image root from label or the value text and hides every digit cell", async () => {
    const plain = mountCountdownNumber("12,345");
    await nextTick();
    const root = rootOf(plain.container);
    // MUT:role-img-label — dropping role or aria-label reds these.
    expect(root.getAttribute("role")).toBe("img");
    expect(root.getAttribute("aria-label")).toBe("12,345");
    for (const cell of cellsOf(plain.container)) {
      // MUT:cell-aria-hidden — exposing the old+new pair to the a11y tree reds this.
      expect(cell.getAttribute("aria-hidden")).toBe("true");
    }
    plain.value.value = "12,346";
    await nextTick();
    expect(root.getAttribute("aria-label")).toBe("12,346");

    const labelled = mountCountdownNumber("147", "Rows processed");
    await nextTick();
    // MUT:label-overrides — ignoring an explicit label reds this.
    expect(rootOf(labelled.container).getAttribute("aria-label")).toBe("Rows processed");
    labelled.value.value = "148";
    await nextTick();
    expect(rootOf(labelled.container).getAttribute("aria-label")).toBe("Rows processed");
  });

  it("settles the flip pair on the new digit 350ms after a change without re-keying", async () => {
    vi.useFakeTimers();
    const { container, value } = mountCountdownNumber("147");
    await nextTick();

    value.value = "158";
    await nextTick();
    const flipped = cellsOf(container);
    expect(flipTextsOf(flipped[1])).toEqual({ out: "4", into: "5" });
    expect(flipTextsOf(flipped[2])).toEqual({ out: "7", into: "8" });
    const settledNodes = cellsOf(container);

    // MUT:fallback-350ms — committing before 350ms reds these waits.
    vi.advanceTimersByTime(349);
    await nextTick();
    expect(container.querySelectorAll(".hk-flip-out")).toHaveLength(2);

    // MUT:fallback-settles — dropping the commit leaves the paused flip-out
    // spans on the stale digits.
    vi.advanceTimersByTime(1);
    await nextTick();
    expect(container.querySelectorAll(".hk-flip-out")).toHaveLength(0);
    expect(cellsOf(container).map((cell) => cell.textContent)).toEqual(["1", "5", "8"]);
    expect(visibleText(container)).toBe("158");
    // MUT:fallback-no-key-bump — re-keying in the commit reds these identities.
    expect(cellsOf(container)[1]).toBe(settledNodes[1]);
    expect(cellsOf(container)[2]).toBe(settledNodes[2]);
  });

  it("shows the new value 350ms after a change while html[data-css-animations=\"0\"] pauses animation", async () => {
    vi.useFakeTimers();
    document.documentElement.setAttribute("data-css-animations", "0");
    const { container, value } = mountCountdownNumber("147");
    await nextTick();

    value.value = "152";
    await nextTick();
    // With the global switch engaged both keyframes stay paused at 0%, so
    // the old digits are the only visible ones until the fallback runs.
    expect(rootOf(container).querySelectorAll(".hk-flip-out")).toHaveLength(2);

    // MUT:css-animations-off-settles — without the cronBus commit the old
    // "4" and "7" would stay visible forever.
    vi.advanceTimersByTime(350);
    await nextTick();
    expect(visibleText(container)).toBe("152");
    expect(container.querySelectorAll(".hk-flip-out")).toHaveLength(0);
  });

  it("clears every pending fallback on unmount", async () => {
    vi.useFakeTimers();
    const mounted = mountCountdownNumber("147");
    await nextTick();

    mounted.value.value = "158";
    await nextTick();
    expect(vi.getTimerCount()).toBe(2);

    // MUT:unmount-cancels-fallback — dropping the onBeforeUnmount cancel
    // leaves both timers pending and lets late commits fire.
    unmount(mounted);
    expect(vi.getTimerCount()).toBe(0);
    expect(() => vi.advanceTimersByTime(400)).not.toThrow();
  });
});
