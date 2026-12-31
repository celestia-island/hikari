/**
 * HkTextarea autoGrow — the width reaction must not write geometry from
 * inside a ResizeObserver delivery.
 *
 * Chromium reports a resize write performed in the same task as an
 * observation batch as "ResizeObserver loop completed with undelivered
 * notifications", and hikari's global error reporting raises the crash
 * takeover for that notification (chest demo 2026-12-19: opening the SCADA
 * notes editor wiped the live scene). The fix coalesces the reaction into the
 * next macrotask, so this file pins the ORDER: the observer callback returns
 * with the field untouched, and the height lands on a later task.
 *
 * happy-dom has no layout, so `clientWidth` / `scrollHeight` are stubbed per
 * test; the assertions are about WHEN the write happens, not its value.
 */
import { createApp, h, nextTick, reactive } from "vue";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import HkTextarea from "./HkTextarea";

/** Capture every ResizeObserver instance the component creates so a test can
 *  deliver an observation batch by hand (happy-dom never does). */
class FakeResizeObserver {
  static instances: FakeResizeObserver[] = [];
  readonly observed: Element[] = [];
  constructor(readonly cb: ResizeObserverCallback) {
    FakeResizeObserver.instances.push(this);
  }
  observe(el: Element): void { this.observed.push(el); }
  unobserve(): void {}
  disconnect(): void { this.observed.length = 0; }
  /** Deliver one batch, exactly like the browser would. */
  deliver(): void {
    this.cb(
      this.observed.map((target) => ({ target } as unknown as ResizeObserverEntry)),
      this as unknown as ResizeObserver,
    );
  }
}

/** Give the field a width and a content height (happy-dom computes neither). */
function stubMetrics(el: HTMLElement, width = 320, height = 96): void {
  Object.defineProperty(el, "clientWidth", { configurable: true, get: () => width });
  Object.defineProperty(el, "scrollHeight", { configurable: true, get: () => height });
}

let mounted: Array<{ app: ReturnType<typeof createApp>; host: HTMLElement }> = [];

function mountField(options: { autoGrow?: boolean } = {}) {
  const model = reactive({ value: "one\ntwo" });
  const host = document.createElement("div");
  document.body.appendChild(host);
  const app = createApp({
    render: () =>
      h(HkTextarea, {
        modelValue: model.value,
        autoGrow: options.autoGrow !== false,
        "onUpdate:modelValue": (v: string) => { model.value = v; },
      }),
  });
  app.mount(host);
  mounted.push({ app, host });
  const field = host.querySelector("textarea") as HTMLTextAreaElement;
  return { model, host, app, field };
}

beforeEach(() => {
  mounted = [];
  FakeResizeObserver.instances = [];
  vi.stubGlobal("ResizeObserver", FakeResizeObserver);
  vi.useFakeTimers();
});

afterEach(() => {
  for (const { app, host } of mounted.splice(0)) {
    app.unmount();
    host.remove();
  }
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("HkTextarea autoGrow and the resize observer", () => {
  it("MUT:autogrow-deferred — an observation batch does NOT write the height in the same task", async () => {
    // The whole point: the observer callback returns with the field exactly as
    // it was, and the growth lands on a later task. Writing `style.height`
    // inline (the pre-fix shape) reddens this on the first assertion.
    const { field } = mountField();
    const observer = FakeResizeObserver.instances.at(-1)!;
    expect(observer.observed, "the field is observed").toContain(field);
    await nextTick();
    field.style.height = "";
    stubMetrics(field);

    observer.deliver();
    expect(field.style.height, "the batch itself must not paint a new height").toBe("");

    await vi.runOnlyPendingTimersAsync();
    expect(field.style.height, "the deferred task grows the field").toBe("96px");
  });

  it("MUT:autogrow-coalesced — a burst of width batches lands ONE write, not one per batch", async () => {
    // The width guard is per-batch; the deferred task must not queue a write
    // per observation (that is a write storm behind every drag-resize, and the
    // storm is itself the loop shape this fix removes).
    const { field } = mountField();
    const observer = FakeResizeObserver.instances.at(-1)!;
    await nextTick();
    field.style.height = "";

    stubMetrics(field, 320, 96);
    observer.deliver();
    stubMetrics(field, 360, 96);
    observer.deliver();
    stubMetrics(field, 400, 96);
    observer.deliver();
    expect(field.style.height).toBe("");

    await vi.runOnlyPendingTimersAsync();
    expect(field.style.height).toBe("96px");
    // No second timer is still armed after the coalesced write.
    expect(vi.getTimerCount()).toBe(0);
  });

  it("a pending growth is dropped when the field unmounts", async () => {
    // The deferred task must not touch a detached node (or throw) after the
    // host closed the window it lived in.
    const { field, app, host } = mountField();
    const observer = FakeResizeObserver.instances.at(-1)!;
    await nextTick();
    field.style.height = "";
    stubMetrics(field);
    observer.deliver();
    app.unmount();
    host.remove();
    expect(() => vi.runOnlyPendingTimers()).not.toThrow();
    expect(field.style.height).toBe("");
  });

  it("a text change still grows the field on the next tick", async () => {
    // The VALUE watcher is a separate path: it is already out of any observer
    // delivery, so it keeps the immediate nextTick write.
    const { field, model } = mountField();
    await nextTick();
    field.style.height = "";
    stubMetrics(field);
    model.value = "one\ntwo\nthree";
    await nextTick();
    await nextTick();
    expect(field.style.height).toBe("96px");
  });
});
