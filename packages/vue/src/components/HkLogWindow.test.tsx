import { afterEach, describe, expect, it } from "vitest";
import { createApp, defineComponent, h, nextTick } from "vue";

import { levelOf } from "./HkLogWindow";
// The component is taken from the barrel on purpose: HkLogWindow imports
// the package barrel itself, so entering the FILE path first (a test's
// direct import) leaves the circularly-imported default export undefined
// under vitest's evaluation order. Real consumers enter via the barrel
// and are unaffected — verified in this same suite below.
import { HLogWindow } from "../index";

/**
 * Contract pins for the tabbed log viewer: the level ladder (first
 * match wins on a case-insensitive substring scan), tab activation,
 * and the pause / clear control emissions. (Repo test convention:
 * raw createApp + container queries, no @vue/test-utils dependency.)
 */

const mounts: Array<{ app: ReturnType<typeof createApp>; container: HTMLElement }> = [];

interface Emitted {
  paused?: boolean;
  cleared?: string;
}

function mountViewer(props: Record<string, unknown> = {}, track = false) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const emitted: Emitted = {};
  const Handler = defineComponent({
    setup() {
      return () =>
        h(HLogWindow, {
          "onUpdate:paused": (v: boolean) => {
            if (track) emitted.paused = v;
          },
          onClearTab: (key: string) => {
            if (track) emitted.cleared = key;
          },
          ...props,
        } as never);
    },
  });
  const app = createApp(Handler);
  app.mount(container);
  mounts.push({ app, container });
  return { container, emitted };
}

const TABS = [
  { key: "core", title: "Core", lines: ["2027-01-03 ERROR disk full", "2027-01-03 info heartbeat"] },
  { key: "edge", title: "Edge", lines: ["WARN threshold", "plain line"] },
];

async function settle() {
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 150));
  await nextTick();
}

afterEach(() => {
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
});

describe("levelOf", () => {
  it("classifies on the documented ladder, first match wins", () => {
    expect(levelOf("ERROR disk full")).toBe("error");
    expect(levelOf("WARN threshold")).toBe("warn");
    expect(levelOf("DEBUG probe")).toBe("debug");
    expect(levelOf("TRACE probe")).toBe("debug");
    expect(levelOf("heartbeat ok")).toBe("info");
  });

  it("is case-insensitive and substring based", () => {
    expect(levelOf("error lowercase")).toBe("error");
    expect(levelOf("WARNING threshold")).toBe("warn");
  });

  it("gives ERROR precedence over WARN on mixed lines", () => {
    expect(levelOf("WARN then ERROR")).toBe("error");
  });
});

describe("HkLogWindow", () => {
  it("activates the first tab and renders its lines with level classes", async () => {
    const { container } = mountViewer({ tabs: TABS, modelValue: true });
    await settle();
    const active = document.body.querySelector('.s-log-tab[data-active]');
    expect(active?.textContent).toBe("Core");
    expect(document.body.querySelector(".s-log-entry-error")?.textContent).toContain("ERROR disk full");
    expect(document.body.querySelector(".s-log-entry-info")?.textContent).toContain("heartbeat");
  });

  it("switches tabs and re-renders that tab's lines", async () => {
    const { container } = mountViewer({ tabs: TABS, modelValue: true });
    await settle();
    const tabs = document.body.querySelectorAll<HTMLButtonElement>(".s-log-tab");
    tabs[1]!.click();
    await nextTick();
    expect(document.body.querySelector('.s-log-tab[data-active]')?.textContent).toBe("Edge");
    expect(document.body.querySelector(".s-log-entry-warn")?.textContent).toContain("WARN threshold");
  });

  it("emits clearTab with the ACTIVE tab's key, not a fixed one", async () => {
    const { container, emitted } = mountViewer({ tabs: TABS, modelValue: true }, true);
    await settle();
    const clear = [...document.body.querySelectorAll<HTMLButtonElement>(".s-log-btn")].find(
      (b) => b.getAttribute("title") === "Clear",
    );
    expect(clear, "the clear control renders").toBeTruthy();
    clear!.click();
    await nextTick();
    expect(emitted.cleared).toBe("core");

    const tabs = document.body.querySelectorAll<HTMLButtonElement>(".s-log-tab");
    tabs[1]!.click();
    await nextTick();
    [...document.body.querySelectorAll<HTMLButtonElement>(".s-log-btn")].find(
      (b) => b.getAttribute("title") === "Clear",
    )!.click();
    await nextTick();
    expect(emitted.cleared).toBe("edge");
  });

  it("emits the pause flip and mirrors it on the control", async () => {
    const { container, emitted } = mountViewer({ tabs: TABS, modelValue: true }, true);
    await settle();
    const pause = [...document.body.querySelectorAll<HTMLButtonElement>(".s-log-btn")].find(
      (b) => b.getAttribute("title") === "Pause",
    );
    expect(pause, "the pause control renders").toBeTruthy();
    pause!.click();
    await nextTick();
    expect(emitted.paused).toBe(true);
    expect(pause!.getAttribute("data-active")).toBeDefined();
    expect(pause!.getAttribute("title")).toBe("Resume");
  });

  it("disables copy and clear for an empty tab and shows the empty state", async () => {
    const { container } = mountViewer({
      modelValue: true,
      tabs: [{ key: "empty", title: "Empty", lines: [] }],
    });
    await settle();
    expect(document.body.querySelector(".s-log-empty")).toBeTruthy();
    const disabled = [...document.body.querySelectorAll<HTMLButtonElement>(".s-log-btn[disabled]")];
    const titles = disabled.map((b) => b.getAttribute("title")).sort();
    expect(titles).toEqual(["Clear", "Copy"]);
  });
});
