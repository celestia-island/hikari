// AI-generated: developed with the DeepSeek Harness agent (model GLM-5.4); human-directed.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp, h, nextTick, ref, type App } from "vue";

import { HkStatusBar } from "./HkStatusBar";
import { HK_CONNECTION_PROBE, HkConnectionStatus } from "./HkConnectionStatus";
import {
  __resetStatusMessagesForTests,
  useStatusMessage,
  type StatusMessage,
} from "../composables/useStatusMessages";
import { __resetDataFreshnessForTests, registerDataLane, updateDataLane } from "../composables/useDataFreshness";
import type { HkConnectionInfo } from "./HkConnectionInfo";
import type { ProbeResult } from "../composables/engineHealthTypes";

/**
 * The status bar's STATUS-MESSAGE rows (2026-12-03 ruling): a page posts
 * messages through `useStatusMessage`, and they render inside the light's
 * popover as one row each — state dot, the reporter's text, the reporter's
 * own recovery action.
 *
 * The load-bearing rule this file exists for: a message is WORDS, never a
 * verdict. An `error` message from a form ("save failed") must leave a
 * healthy link GREEN — if it ever paints the dot, the amber/red dot stops
 * meaning "the link is in trouble" (mutation `msg-paints-light`).
 *
 * Mutation table: `msg-row-dropped`, `msg-retry-dead`, `msg-always-renders`,
 * `msg-paints-light`, `msg-repairs-stale-light`, `msg-aria-dropped` — each
 * run for real in the PR's mutation table.
 */

const mounts: Array<{ app: App; container: HTMLElement }> = [];

/** The probe's own state union (no assertion needed: a plain binding of one
 *  of its members satisfies `ProbeResult["state"]`). */
const state: ProbeResult["state"] = "connected";

const INFO: HkConnectionInfo = {
  state: "connected",
  tier: "poll",
  quality: "good",
  latencyMs: 42,
  isLocalhost: false,
  region: "US",
  retryCount: 0,
  maxRetries: 3,
  asn: null,
  attemptNumber: 1,
  countdown: 0,
};

/** Give the popover a moment to mount its teleported panel (a bare
 *  `nextTick` races the teleport when the machine is under load). */
async function settle(): Promise<void> {
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 20));
  await nextTick();
}

function mounted(container: HTMLElement, app: App): HTMLElement {
  document.body.appendChild(container);
  app.mount(container);
  mounts.push({ app, container });
  return container;
}

function mountBar(props: Record<string, unknown>): HTMLElement {
  return mounted(
    document.createElement("div"),
    createApp({ render: () => h(HkStatusBar, props) }),
  );
}

/** The composed footer, reading a CONNECTED probe from the injection — the
 *  path a host actually takes to the message lane. */
function mountShell(retryNow: () => void = () => {}): HTMLElement {
  const app = createApp({ render: () => h(HkConnectionStatus, { version: "1.2.3" }) });
  app.provide(HK_CONNECTION_PROBE, {
    result: ref({
      connected: true,
      state,
      transportTier: "poll",
      tier: "poll",
      latencyMs: 42,
      attemptNumber: 1,
      retryCount: 0,
      retryTotal: 3,
      countdown: 0,
    }),
    retryNow,
  });
  return mounted(document.createElement("div"), app);
}

function tagOf(container: HTMLElement): HTMLElement {
  const tag = container.querySelector<HTMLElement>(".s-status-bar-tag");
  if (!tag) throw new Error("the status tag did not render");
  return tag;
}

function dotOf(container: HTMLElement): HTMLElement {
  const dot = container.querySelector<HTMLElement>(".s-status-bar-dot");
  if (!dot) throw new Error("the traffic-light dot did not render");
  return dot;
}

async function openPopover(container: HTMLElement): Promise<HTMLElement> {
  tagOf(container).dispatchEvent(new MouseEvent("mouseenter"));
  await settle();
  const panel = document.body.querySelector<HTMLElement>(".hk-popover-panel");
  if (!panel) throw new Error("the popover did not open");
  return panel;
}

beforeEach(() => {
  // The stores are module-level by design: start every case from zero.
  __resetStatusMessagesForTests();
  __resetDataFreshnessForTests();
});

/** Post from a real component scope — the way a page body reports (the
 *  shell's footer is a separate app, exactly as a host lays it out). */
function reportInScope(message: StatusMessage): App {
  const container = document.createElement("div");
  const Comp = {
    setup() {
      useStatusMessage(message.source, {
        state: message.state,
        text: message.text,
        ...(message.retry ? { retry: message.retry } : {}),
      });
      return () => null;
    },
  };
  const app = createApp(Comp);
  document.body.appendChild(container);
  app.mount(container);
  mounts.push({ app, container });
  return app;
}

afterEach(() => {
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
  document.body.innerHTML = "";
  __resetStatusMessagesForTests();
  __resetDataFreshnessForTests();
});

describe("the popover's status-message rows", () => {
  it("renders one row per message: its text and its state dot", async () => {
    // MUT:msg-row-dropped
    const container = mountBar({
      version: "1.2.3",
      connectionStatus: "connected",
      connectionInfo: INFO,
      statusMessages: [
        { source: "invoice-form", state: "warning", text: "Unsaved changes" },
        { source: "upload-panel", state: "success", text: "Upload complete" },
      ],
    });
    await nextTick();
    const panel = await openPopover(container);
    const rows = panel.querySelectorAll<HTMLElement>("[data-status-message]");
    expect(rows).toHaveLength(2);
    expect(rows[0].getAttribute("data-status-message")).toBe("invoice-form");
    expect(rows[0].textContent).toContain("Unsaved changes");
    expect(rows[1].textContent).toContain("Upload complete");
    // The dot is the row's OWN marker and it carries the message's state —
    // a row with no dot cannot be read at a glance.
    const dot = rows[0].querySelector<HTMLElement>("[data-status-message-state]");
    expect(dot?.getAttribute("data-status-message-state")).toBe("warning");
    expect(dot?.style.background).toContain("warning");
  });

  it("runs the reporter's own retry when the row's action is clicked", async () => {
    // The message lane carries no verdict about the link, so a stranded
    // row's fix belongs to the page that posted it — never the transport
    // retry. MUT:msg-retry-dead
    const save = vi.fn();
    const retryNow = vi.fn();
    const container = mountShell(retryNow);
    reportInScope({ source: "invoice-form", state: "error", text: "Save failed", retry: save });
    await nextTick();
    const panel = await openPopover(container);
    const action = panel.querySelector<HTMLElement>("[data-status-message-retry]");
    expect(action, "the row's recovery action renders").not.toBeNull();
    action?.click();
    await nextTick();
    expect(save).toHaveBeenCalledTimes(1);
    // …and it is not the transport retry behind the light.
    expect(retryNow).not.toHaveBeenCalled();
  });

  it("renders NOTHING when the host passes no messages (today's DOM)", async () => {
    // The compatibility contract: `statusMessages` is undefined by default,
    // and a host that never posts keeps the exact popover it had.
    // MUT:msg-always-renders
    const container = mountBar({
      version: "1.2.3",
      connectionStatus: "connected",
      connectionInfo: INFO,
    });
    await nextTick();
    const panel = await openPopover(container);
    expect(panel.querySelector("[data-status-message]")).toBeNull();
    // …and an empty list is the same thing, not an empty wrapper row.
    document.body.querySelector(".hk-popover-panel")?.remove();
    container.querySelector(".s-status-bar-tag")?.dispatchEvent(new MouseEvent("mouseleave"));
    await settle();
    const empty = mountBar({
      version: "1.2.3",
      connectionStatus: "connected",
      connectionInfo: INFO,
      statusMessages: [],
    });
    await nextTick();
    const emptyPanel = await openPopover(empty);
    expect(emptyPanel.querySelector("[data-status-message]")).toBeNull();
  });

  it("NEVER paints the light: an error message leaves a healthy link green", async () => {
    // The rule the whole lane exists under. A form's "save failed" is not a
    // statement about the link: if it turned the dot red, red would stop
    // meaning "the transport is in trouble". (The light's own state word
    // stays "Connected" for the same reason.)
    // MUT:msg-paints-light
    const container = mountBar({
      version: "1.2.3",
      compact: true,
      connectionStatus: "connected",
      connectionInfo: INFO,
      statusMessages: [{ source: "invoice-form", state: "error", text: "Save failed" }],
    });
    await nextTick();
    const dot = dotOf(container);
    expect(dot.style.background).toContain("success");
    expect(dot.style.background).not.toContain("error");
    // The LIGHT's own word stays "Connected": the message speaks in its own
    // row, never through the status heading.
    // MUT:msg-paints-light-status-word
    const label = tagOf(container).getAttribute("aria-label") ?? "";
    expect(label.startsWith("Connected")).toBe(true);
    expect(label).not.toContain("data out of date");
    expect(label).not.toContain("Connecting");
  });

  it("keeps a stale-data light YELLOW when a message arrives — the store lane still owns the colour", async () => {
    // The negative sibling of the rule above: messages are absent from the
    // dot's inputs in BOTH directions. A green-light message must not
    // "repair" a genuinely stale page either.
    // MUT:msg-repairs-stale-light
    const key = registerDataLane(() => "Rows", () => {});
    const container = mountShell();
    await nextTick();
    updateDataLane(key, { state: "stale", reason: "failed", lastFailedAt: Date.now() });
    await nextTick();
    expect(dotOf(container).style.background).toContain("warning");
    reportInScope({ source: "invoice-form", state: "success", text: "Saved" });
    await nextTick();
    expect(dotOf(container).style.background).toContain("warning");
  });

  it("names the loudest message in the compact pill's accessible name", async () => {
    // On a phone the popover body is a tap away, so the accessible name is
    // what the operator actually meets. It must name the LOUDEST row, never
    // every row: a name carrying the quiet "Preparing upload" drowns the
    // failure the corner exists to report. The same name must also keep the
    // light's own verdict ("Connected"), which is the second half of this
    // test.
    // MUT:msg-aria-dropped
    const container = mountBar({
      version: "1.2.3",
      compact: true,
      connectionStatus: "connected",
      connectionInfo: INFO,
      statusMessages: [
        { source: "upload-panel", state: "info", text: "Preparing upload" },
        { source: "invoice-form", state: "error", text: "Save failed" },
      ],
    });
    await nextTick();
    const label = tagOf(container).getAttribute("aria-label") ?? "";
    expect(label).toContain("Save failed");
    expect(label).not.toContain("Preparing upload");
    // The name SPEAKS the message; the dot stays the link's verdict.
    expect(dotOf(container).style.background).toContain("success");
  });
});
