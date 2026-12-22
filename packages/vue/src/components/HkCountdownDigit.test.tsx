import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, h, nextTick, ref } from "vue";

import { HkCountdownDigit } from "./HkCountdownDigit";

/**
 * HkCountdownDigit contracts:
 *
 * - the trailing unit defaults to "s" with the muted 0.75em / 60% styling,
 *   can be replaced by a string, and is omitted for `unit={null}`
 *   — MUT:unit-default-s / MUT:unit-replaces-label / MUT:unit-null-hides.
 * - a value change bumps the slot key, recreating the flip pair with the
 *   old digit in `hk-flip-out` and the new digit in `hk-flip-in`
 *   — MUT:value-change-rekeys.
 * - a cronBus fallback settles both spans on the current digit 350ms after
 *   a change without bumping the key, so a paused flip cannot leave the
 *   stale digit visible — MUT:fallback-350ms / MUT:flip-fallback-commit /
 *   MUT:fallback-no-key-bump.
 * - the pending handle is cleared on the next change and on unmount
 *   — MUT:fallback-rescheduled / MUT:unmount-clears-fallback.
 */
interface Mounted {
  value: ReturnType<typeof ref<number>>;
  app: ReturnType<typeof createApp>;
  container: HTMLElement;
}

const mounts: Mounted[] = [];

function mountCountdownDigit(initial = 5, unit?: string | null): Mounted {
  const value = ref(initial);
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp({
    render() {
      const props: Record<string, unknown> = { value: value.value };
      if (unit !== undefined) props.unit = unit;
      return h(HkCountdownDigit, props);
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
  vi.useRealTimers();
});

function slotOf(container: HTMLElement): HTMLElement {
  const slot = container.querySelector<HTMLElement>(".hk-countdown-digit-slot");
  if (!slot) throw new Error("missing .hk-countdown-digit-slot");
  return slot;
}

function flipTexts(container: HTMLElement): { out: string | null; into: string | null } {
  return {
    out: container.querySelector(".hk-flip-out")?.textContent ?? null,
    into: container.querySelector(".hk-flip-in")?.textContent ?? null,
  };
}

function unitOf(container: HTMLElement): HTMLElement | null {
  return container.querySelector<HTMLElement>(
    ".hk-countdown-digit > span:not(.hk-countdown-digit-slot)",
  );
}

describe("HkCountdownDigit", () => {
  it("renders the trailing s unit by default with its muted styling", async () => {
    const { container } = mountCountdownDigit();
    await nextTick();
    const unit = unitOf(container);
    // MUT:unit-default-s — dropping the default or the unit span reds this.
    expect(unit).not.toBeNull();
    expect(unit!.textContent).toBe("s");
    expect(unit!.style.fontSize).toBe("0.75em");
    expect(unit!.style.opacity).toBe("0.6");
    expect(unit!.style.fontWeight).toBe("400");
  });

  it("renders no unit span when unit is null", async () => {
    const { container } = mountCountdownDigit(5, null);
    await nextTick();
    // MUT:unit-null-hides — rendering the unit when null reds this.
    expect(unitOf(container)).toBeNull();
    expect(container.querySelectorAll(".hk-countdown-digit > span")).toHaveLength(1);
  });

  it("renders a custom unit string in the existing unit span", async () => {
    const { container } = mountCountdownDigit(5, "min");
    await nextTick();
    const unit = unitOf(container);
    // MUT:unit-replaces-label — hardcoding "s" instead of props.unit reds this.
    expect(unit).not.toBeNull();
    expect(unit!.textContent).toBe("min");
    expect(unit!.style.fontSize).toBe("0.75em");
  });

  it("bumps the slot key on a value change so the flip pair carries old and new digit", async () => {
    const { container, value } = mountCountdownDigit(5);
    await nextTick();
    const slotBefore = slotOf(container);

    value.value = 7;
    await nextTick();

    // MUT:value-change-rekeys — dropping the key bump reuses the slot node
    // and reds the identity assertion (the pair would not restart at 0%).
    const slotAfter = slotOf(container);
    expect(slotAfter).not.toBe(slotBefore);
    expect(flipTexts(container)).toEqual({ out: "5", into: "7" });
  });

  it("settles both flip spans on the new digit 350ms after a change", async () => {
    vi.useFakeTimers();
    const { container, value } = mountCountdownDigit(5);
    await nextTick();

    value.value = 7;
    await nextTick();
    expect(flipTexts(container)).toEqual({ out: "5", into: "7" });
    const slotBeforeCommit = slotOf(container);

    // MUT:fallback-350ms — committing before 350ms reds this wait check.
    vi.advanceTimersByTime(349);
    await nextTick();
    expect(flipTexts(container)).toEqual({ out: "5", into: "7" });

    // MUT:flip-fallback-commit — dropping the scheduled commit leaves the
    // paused flip-out span on the stale "5".
    // MUT:fallback-no-key-bump — bumping the key in the commit recreates the
    // slot and reds the identity assertion below.
    vi.advanceTimersByTime(1);
    await nextTick();
    expect(flipTexts(container)).toEqual({ out: "7", into: "7" });
    expect(slotOf(container)).toBe(slotBeforeCommit);
  });

  it("reschedules the fallback on the next change", async () => {
    vi.useFakeTimers();
    const { container, value } = mountCountdownDigit(5);
    await nextTick();

    value.value = 4;
    await nextTick();
    vi.advanceTimersByTime(200);

    value.value = 3;
    await nextTick();
    expect(flipTexts(container)).toEqual({ out: "4", into: "3" });

    // MUT:fallback-rescheduled — keeping the first change's pending handle
    // fires it at 350ms and settles the pair on "3" too early, reding this.
    vi.advanceTimersByTime(150);
    await nextTick();
    expect(flipTexts(container)).toEqual({ out: "4", into: "3" });

    vi.advanceTimersByTime(200);
    await nextTick();
    expect(flipTexts(container)).toEqual({ out: "3", into: "3" });
  });

  it("clears the pending fallback handle on unmount", async () => {
    vi.useFakeTimers();
    const mounted = mountCountdownDigit(5);
    await nextTick();

    mounted.value.value = 7;
    await nextTick();
    expect(vi.getTimerCount()).toBe(1);

    // MUT:unmount-clears-fallback — dropping the onBeforeUnmount disconnect
    // leaves the cronBus timer pending and lets the late commit fire.
    unmount(mounted);
    expect(vi.getTimerCount()).toBe(0);
    expect(() => vi.advanceTimersByTime(400)).not.toThrow();
  });
});
