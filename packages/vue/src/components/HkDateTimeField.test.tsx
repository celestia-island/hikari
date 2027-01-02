import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, defineComponent, h, nextTick, ref } from "vue";

import HkDateTimeField from "./HkDateTimeField";
import { setLocale } from "../i18n/context";
import type { HostWindow } from "../utils/typing";

const mounts: ReturnType<typeof createApp>[] = [];
const containers: HTMLElement[] = [];
const originalWidth = window.innerWidth;

interface FieldHarness {
  container: HTMLElement;
  emitted: string[];
  setValue(value: string): void;
}

function mountField(props: Record<string, unknown> = {}): FieldHarness {
  const container = document.createElement("div");
  document.body.appendChild(container);
  containers.push(container);

  const value = ref((props.modelValue as string | undefined) ?? "");
  const emitted: string[] = [];
  const Wrapper = defineComponent({
    setup() {
      return () =>
        h(HkDateTimeField, {
          ...props,
          modelValue: value.value,
          "onUpdate:modelValue": (next: string) => {
            emitted.push(next);
            value.value = next;
          },
        });
    },
  });
  const app = createApp(Wrapper);
  mounts.push(app);
  app.mount(container);
  return {
    container,
    emitted,
    setValue(next: string) {
      value.value = next;
    },
  };
}

function root(harness: FieldHarness): HTMLElement {
  return harness.container.querySelector<HTMLElement>(".hk-dtf")!;
}

function dateTrigger(harness: FieldHarness): HTMLElement {
  return harness.container.querySelector<HTMLElement>(".hk-dtf-date .hk-dp-trigger")!;
}

function timeTrigger(harness: FieldHarness): HTMLElement {
  return harness.container.querySelector<HTMLElement>(".hk-dtf-time .hk-tp-trigger")!;
}

function datePanel(): HTMLElement | null {
  return document.querySelector<HTMLElement>(".hk-dp-panel");
}

function timePanel(): HTMLElement | null {
  return document.querySelector<HTMLElement>(".hk-tp-panel");
}

async function waitFor(description: string, probe: () => boolean): Promise<void> {
  const deadline = Date.now() + 2000;
  for (;;) {
    if (probe()) return;
    if (Date.now() > deadline) throw new Error(`${description} never happened`);
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}

async function openDate(harness: FieldHarness): Promise<void> {
  dateTrigger(harness).dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  await nextTick();
  await waitFor("the date panel", () => datePanel() !== null);
}

async function openTime(harness: FieldHarness): Promise<void> {
  timeTrigger(harness).dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  await nextTick();
  await waitFor("the time panel", () => timePanel() !== null);
}

function dayCells(): HTMLButtonElement[] {
  return Array.from(datePanel()?.querySelectorAll<HTMLButtonElement>(".hk-dp-cell") ?? []);
}

function clickDay(day: number): void {
  const target = dayCells().find((cell) => cell.textContent === String(day) && !cell.classList.contains("is-out"));
  if (!target) throw new Error(`day ${day} not rendered`);
  target.click();
}

function timeNumbers(): HTMLButtonElement[] {
  return Array.from(timePanel()?.querySelectorAll<HTMLButtonElement>(".hk-tp-number") ?? []);
}

function clickTimeNumber(label: string): void {
  const target = timeNumbers().find((button) => button.textContent === label);
  if (!target) throw new Error(`time dial number ${label} not rendered`);
  target.click();
}

afterEach(async () => {
  vi.useRealTimers();
  for (const app of mounts.splice(0)) app.unmount();
  for (const el of containers.splice(0)) el.remove();
  document.querySelectorAll(".hk-dtf, .hk-dp-panel, .hk-tp-panel, .hk-dp-popover, .hk-tp-popover, .hk-popover-backdrop").forEach((el) => el.remove());
  (window as HostWindow<{ innerWidth: number }>).innerWidth = originalWidth;
  await setLocale("en");
});

describe("HkDateTimeField", () => {
  it("renders a labelled group and labels each picker segment", () => {
    const p = mountField({ label: "Event starts", modelValue: "2026-05-06T09:30" });
    const el = root(p);
    expect(el.getAttribute("role")).toBe("group");
    const label = el.querySelector<HTMLElement>(".hk-dtf-label")!;
    expect(label.textContent).toBe("Event starts");
    expect(el.getAttribute("aria-labelledby")).toBe(label.id);
    expect(el.getAttribute("aria-label")).toBeNull();
    expect(dateTrigger(p).getAttribute("aria-label")).toBe("Event starts · Date");
    expect(timeTrigger(p).getAttribute("aria-label")).toBe("Event starts · Time");
    expect(el.querySelector(".hk-tp-label")).toBeNull();
  });

  it("falls back to localized group and segment names without a visible label", () => {
    const p = mountField();
    const el = root(p);
    expect(el.querySelector(".hk-dtf-label")).toBeNull();
    expect(el.getAttribute("aria-labelledby")).toBeNull();
    expect(el.getAttribute("aria-label")).toBe("Pick a date and time");
    expect(dateTrigger(p).getAttribute("aria-label")).toBe("Date");
    expect(timeTrigger(p).getAttribute("aria-label")).toBe("Time");
    expect(el.querySelector(".hk-dtf-clear")).toBeNull();
  });

  it("uses one field-level clear instead of the pickers' own clear buttons", () => {
    const p = mountField({ modelValue: "2026-05-06T09:30" });
    expect(p.container.querySelector(".hk-dp-clear")).toBeNull();
    expect(p.container.querySelector(".hk-tp-clear")).toBeNull();
    const clear = root(p).querySelector<HTMLButtonElement>(".hk-dtf-clear");
    expect(clear).not.toBeNull();
    expect(clear!.getAttribute("aria-label")).toBe("Clear date and time");
  });

  it("shows a date draft without emitting until both halves exist, then commits the pair", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date(2026, 4, 6, 14, 7, 0));
    const p = mountField();
    await openDate(p);
    const today = datePanel()?.querySelector<HTMLButtonElement>(".hk-dp-cell.is-today");
    expect(today, "today's cell").toBeTruthy();
    today!.click();
    await nextTick();
    expect(p.emitted).toEqual([]);
    expect(p.container.querySelector(".hk-dtf-date .hk-dp-value")?.hasAttribute("data-empty")).toBe(false);
    expect(p.container.querySelector(".hk-dtf-time .hk-tp-value")?.hasAttribute("data-empty")).toBe(true);

    await openTime(p);
    timePanel()!.querySelector<HTMLButtonElement>(".hk-tp-confirm")!.click();
    await nextTick();
    expect(p.emitted).toEqual(["2026-05-06T14:07"]);
    expect(p.container.querySelector(".hk-dtf-date .hk-dp-value")?.hasAttribute("data-empty")).toBe(false);
    expect(p.container.querySelector(".hk-dtf-time .hk-tp-value")?.hasAttribute("data-empty")).toBe(false);
  });

  it("changing the date keeps the current time", async () => {
    const p = mountField({ modelValue: "2026-05-06T09:30" });
    await openDate(p);
    clickDay(12);
    await nextTick();
    expect(p.emitted).toEqual(["2026-05-12T09:30"]);
  });

  it("changing the time keeps the current date", async () => {
    const p = mountField({ modelValue: "2026-05-06T09:30" });
    await openTime(p);
    clickTimeNumber("10");
    await nextTick();
    timePanel()!.querySelector<HTMLButtonElement>(".hk-tp-confirm")!.click();
    await nextTick();
    expect(p.emitted).toEqual(["2026-05-06T10:30"]);
  });

  it("clears both halves from the field-level button", async () => {
    const p = mountField({ modelValue: "2026-05-06T09:30" });
    root(p).querySelector<HTMLButtonElement>(".hk-dtf-clear")!.click();
    await nextTick();
    expect(p.emitted).toEqual([""]);
    expect(p.container.querySelector(".hk-dtf-date .hk-dp-value")?.hasAttribute("data-empty")).toBe(true);
    expect(p.container.querySelector(".hk-dtf-time .hk-tp-value")?.hasAttribute("data-empty")).toBe(true);
    expect(root(p).querySelector(".hk-dtf-clear")).toBeNull();
  });

  it("clearing a lone draft resets the draft without emitting a redundant empty value", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date(2026, 4, 6, 14, 7, 0));
    const p = mountField();
    await openDate(p);
    datePanel()!.querySelector<HTMLButtonElement>(".hk-dp-cell.is-today")!.click();
    await nextTick();
    const clear = root(p).querySelector<HTMLButtonElement>(".hk-dtf-clear");
    expect(clear).not.toBeNull();
    clear!.click();
    await nextTick();
    expect(p.emitted).toEqual([]);
    expect(p.container.querySelector(".hk-dtf-date .hk-dp-value")?.hasAttribute("data-empty")).toBe(true);
    expect(root(p).querySelector(".hk-dtf-clear")).toBeNull();
  });

  it("tracks an external value and an external empty reset", async () => {
    const p = mountField({ modelValue: "2026-05-06T09:30" });
    p.setValue("2026-07-08T16:45");
    await nextTick();
    expect(p.container.querySelector(".hk-dtf-date .hk-dp-value")?.hasAttribute("data-empty")).toBe(false);
    expect(p.container.querySelector(".hk-dtf-time .hk-tp-value")?.textContent).toContain("16:45");

    p.setValue("");
    await nextTick();
    expect(p.container.querySelector(".hk-dtf-date .hk-dp-value")?.hasAttribute("data-empty")).toBe(true);
    expect(p.container.querySelector(".hk-dtf-time .hk-tp-value")?.hasAttribute("data-empty")).toBe(true);
    expect(root(p).querySelector(".hk-dtf-clear")).toBeNull();
  });

  it("shows an invalid external value as unset and leaves resetting to the host", async () => {
    const p = mountField({ modelValue: "2026-02-30T09:30" });
    expect(p.emitted).toEqual([]);
    expect(p.container.querySelector(".hk-dtf-date .hk-dp-value")?.hasAttribute("data-empty")).toBe(true);
    expect(p.container.querySelector(".hk-dtf-time .hk-tp-value")?.hasAttribute("data-empty")).toBe(true);
    const clear = root(p).querySelector<HTMLButtonElement>(".hk-dtf-clear");
    expect(clear).not.toBeNull();
    clear!.click();
    await nextTick();
    expect(p.emitted).toEqual([""]);
  });

  it("disables both pickers and the field-level clear", () => {
    const p = mountField({ modelValue: "2026-05-06T09:30", disabled: true, label: "Starts" });
    expect(root(p).classList.contains("is-disabled")).toBe(true);
    expect(dateTrigger(p).getAttribute("aria-disabled")).toBe("true");
    expect(dateTrigger(p).getAttribute("tabindex")).toBe("-1");
    expect(timeTrigger(p).getAttribute("aria-disabled")).toBe("true");
    expect(timeTrigger(p).getAttribute("tabindex")).toBe("-1");
    expect(root(p).querySelector(".hk-dtf-clear")).toBeNull();
  });

  it("hides the clear affordance when clearable is false", () => {
    const p = mountField({ modelValue: "2026-05-06T09:30", clearable: false });
    expect(root(p).querySelector(".hk-dtf-clear")).toBeNull();
    expect(p.container.querySelector(".hk-dp-clear")).toBeNull();
    expect(p.container.querySelector(".hk-tp-clear")).toBeNull();
  });

  it("reads the new segment and clear strings from the active locale", async () => {
    await setLocale("zh-Hans");
    const p = mountField({ label: "开始时间", modelValue: "2026-05-06T09:30" });
    expect(dateTrigger(p).getAttribute("aria-label")).toBe("开始时间 · 日期");
    expect(timeTrigger(p).getAttribute("aria-label")).toBe("开始时间 · 时间");
    expect(root(p).querySelector(".hk-dtf-clear")?.getAttribute("aria-label")).toBe("清除日期和时间");
    const bare = mountField();
    expect(root(bare).getAttribute("aria-label")).toBe("选择日期和时间");
  });
});
