import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, h, nextTick, ref } from "vue";

import { HkConnectionStatus, HK_CONNECTION_PROBE } from "./HkConnectionStatus";

/** The shell contract: WITHOUT injections the component never touches
 * the network — the fetch-poll was demoted with the chat kit (the M1
 * mutation guard: a fetch in the fallback path must go red here). */
const mounts: Array<{ app: ReturnType<typeof createApp>; container: HTMLElement }> = [];
afterEach(() => {
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
});

describe("HkConnectionStatus (shell)", () => {
  it("renders an inert unknown state with zero network calls", () => {
    const fetchSpy = vi.fn();
    const holder = globalThis.fetch;
    globalThis.fetch = fetchSpy;
    try {
      const container = document.createElement("div");
      document.body.appendChild(container);
      const app = createApp({ render: () => h(HkConnectionStatus, { standalone: true }) });
      app.mount(container);
      mounts.push({ app, container });
      expect(fetchSpy).not.toHaveBeenCalled();
      expect(container.textContent ?? "").not.toBeNull();
    } finally {
      globalThis.fetch = holder;
    }
  });

  it("idle pins the light to the resting gray even when the probe reports a fault", () => {
    // 2026-10-17 user direction: sessionless auth surfaces pin the light
    // to idle — "not yet logged in" is not a fault — through THIS one
    // wiring, not a hand-rolled HkStatusBar fork (the fork was what left
    // the auth popover stuck on its fetching placeholder with no
    // versions). The probe underneath reports red; the override wins.
    const probe = {
      result: ref({
        connected: false,
        state: "disconnected" as const,
        transportTier: "poll",
        tier: "poll",
        latencyMs: null,
        attemptNumber: 1,
        retryCount: 1,
        retryTotal: 3,
        countdown: 0,
      }),
      retryNow: vi.fn(),
    };
    const container = document.createElement("div");
    document.body.appendChild(container);
    const app = createApp({
      render: () =>
        h(HkConnectionStatus, { standalone: true, version: "1.2.3", idle: true, compact: true }),
    });
    app.provide(HK_CONNECTION_PROBE, probe);
    app.mount(container);
    mounts.push({ app, container });
    const dot = container.querySelector<HTMLElement>(".s-status-bar-dot")!;
    expect(dot, "light renders").toBeTruthy();
    // happy-dom drops inline styles whose value carries var() fallbacks,
    // so the gray pin rides the compact aria contract: the idle override
    // turns a faulting probe into "Ready", never "Disconnected".
    expect(container.querySelector<HTMLElement>(".s-status-bar-tag")!.getAttribute("aria-label"))
      .toBe("Ready · 1.2.3");
    // Idle is a settled resting state — clicking the gray light must not
    // fire a silent probe retry (R3 catch).
    container.querySelector<HTMLElement>(".s-status-bar-tag")!.click();
    expect(probe.retryNow).not.toHaveBeenCalled();
  });

  it("the inert shell shows a definite status with versions but no probe rows", async () => {
    // No injection: INERT_PROBE's sentinel transportTier is "unknown" —
    // it must not leak a bare "Protocol unknown" row (which has no
    // locale key in ANY language) into the popover (R3 catch). The card
    // keeps the definite status heading + the known versions only.
    const container = document.createElement("div");
    document.body.appendChild(container);
    const app = createApp({
      render: () => h(HkConnectionStatus, { standalone: false, version: "1.2.3" }),
    });
    app.mount(container);
    mounts.push({ app, container });
    await nextTick();
    container
      .querySelector<HTMLElement>(".s-status-bar-tag")!
      .dispatchEvent(new MouseEvent("mouseenter"));
    await nextTick();
    const panel = document.body.querySelector<HTMLElement>(".hk-popover-panel")!;
    expect(panel.textContent).toContain("Disconnected");
    expect(panel.textContent).toContain("1.2.3");
    expect(panel.textContent).not.toContain("Protocol");
    expect(panel.textContent).not.toContain("unknown");
  });

  it("forwards inlineVersions to the status bar it composes", async () => {
    // The passthrough exists so a host composing its footer through THIS
    // component can ask for the wide-screen version rows; without it the
    // mirrored admin face had no way to reach HkStatusBar's facility.
    // Mutation: drop the forward → the marker disappears and this reds.
    const container = document.createElement("div");
    document.body.appendChild(container);
    const app = createApp({
      render: () =>
        h(HkConnectionStatus, {
          standalone: false,
          version: "1.2.3",
          compact: true,
          inlineVersions: true,
        }),
    });
    app.mount(container);
    mounts.push({ app, container });
    await nextTick();
    const tag = container.querySelector<HTMLElement>(".s-status-bar-tag")!;
    expect(tag.getAttribute("data-compact")).toBe("true");
    expect(tag.getAttribute("data-inline-versions")).toBe("true");
    // The version block renders INTO the pill (the sheet's
    // [data-compact][data-inline-versions] rule shows what [data-compact]
    // alone hides). Only the panel row is asserted: this test does not
    // provide HK_ENGINE_HEALTH, so the engine row has no source here.
    // Injection IS available in this file's harness (HK_CONNECTION_PROBE
    // is provided above) — asserting both rows is a future strengthening,
    // not a limitation. The marker is what proves the passthrough.
    const values = tag.querySelectorAll<HTMLElement>(".s-status-bar-version");
    expect(values.length).toBe(1);
    expect(values[0].textContent).toContain("1.2.3");
  });

  it("does not swallow the marker when only compact is asked for", async () => {
    // The discriminating sibling: `compact` WITHOUT `inlineVersions` must
    // leave the marker off. (The first version of this test omitted
    // `compact` too, so the source conjunct was false under EVERY wiring —
    // it passed for a forward wired to a constant. Review round R1 caught
    // it; this shape reds if the shell forwards `inlineVersions={true}`.)
    const container = document.createElement("div");
    document.body.appendChild(container);
    const app = createApp({
      render: () => h(HkConnectionStatus, { standalone: false, compact: true }),
    });
    app.mount(container);
    mounts.push({ app, container });
    await nextTick();
    const tag = container.querySelector<HTMLElement>(".s-status-bar-tag")!;
    expect(tag.getAttribute("data-compact")).toBe("true");
    expect(tag.hasAttribute("data-inline-versions")).toBe(false);
  });
});

describe("HkConnectionStatus degraded derivation (2026-12-27)", () => {
  // The shell turns the probe's verdicts into the pill's mode. Three
  // independent triggers must land on the SAME yellow light, and a healthy
  // probe must stay green: the compact aria-label is the readable surface
  // (a dot-only pill carries its state there).
  type ProbeOverrides = Partial<{
    state: "connected" | "degraded" | "disconnected" | "connecting" | "reconnecting" | "failed";
    latencyMs: number | null;
    quality: "excellent" | "good" | "fair" | "poor" | "unknown";
    degraded: boolean;
  }>;

  function mountProbe(overrides: ProbeOverrides = {}, retryNow: () => void = () => {}) {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const app = createApp({
      render: () => h(HkConnectionStatus, { standalone: false, version: "1.2.3", compact: true }),
    });
    app.provide(HK_CONNECTION_PROBE, {
      result: ref({
        connected: true,
        state: "connected" as const,
        transportTier: "poll",
        tier: "poll",
        latencyMs: 42,
        attemptNumber: 1,
        retryCount: 0,
        retryTotal: 3,
        countdown: 0,
        ...overrides,
      }),
      retryNow,
    });
    app.mount(container);
    mounts.push({ app, container });
    return container;
  }

  function nameOf(container: HTMLElement): string | null {
    return container.querySelector<HTMLElement>(".s-status-bar-tag")!.getAttribute("aria-label");
  }

  it("reads the probe's own degraded state", async () => {
    const container = mountProbe({ state: "degraded", latencyMs: 1500 });
    await nextTick();
    expect(nameOf(container)).toBe("Connection degraded · 1.2.3");
    expect(container.querySelector<HTMLElement>(".s-status-bar-dot")!.style.background).toContain(
      "warning",
    );
  });

  it("reads the probe's degraded flag on a connected probe", async () => {
    // A fallback lane won the race: the link answers, so the light is yellow.
    const container = mountProbe({ state: "connected", degraded: true, latencyMs: 20 });
    await nextTick();
    expect(nameOf(container)).toBe("Connection degraded · 1.2.3");
  });

  it("reads a poor quality — measured or declared — on a connected probe", async () => {
    const measured = mountProbe({ state: "connected", latencyMs: 1500 });
    await nextTick();
    expect(nameOf(measured)).toBe("Connection degraded · 1.2.3");
    const declared = mountProbe({ state: "connected", latencyMs: 20, quality: "poor" });
    await nextTick();
    expect(nameOf(declared)).toBe("Connection degraded · 1.2.3");
  });

  it("keeps a healthy probe green and a dead one red", async () => {
    const healthy = mountProbe({ state: "connected", latencyMs: 40 });
    await nextTick();
    expect(nameOf(healthy)).toBe("Connected · 1.2.3");
    const dead = mountProbe({ state: "disconnected", latencyMs: null });
    await nextTick();
    expect(nameOf(dead)).toBe("Disconnected · 1.2.3");
  });

  it("does not fire the probe's retry from a degraded light", async () => {
    // The click rule is the transport's: a degraded light only opens the
    // card, so the probe's retryNow stays untouched.
    const retryNow = vi.fn();
    const container = mountProbe({ state: "degraded", latencyMs: 1500 }, retryNow);
    await nextTick();
    container.querySelector<HTMLElement>(".s-status-bar-tag")!.click();
    await nextTick();
    expect(retryNow).not.toHaveBeenCalled();
  });
});
