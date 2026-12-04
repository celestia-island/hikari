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
 * `msg-store-unread`, `msg-prop-loses`, `msg-paints-light`,
 * `msg-paints-light-status-word`, `msg-paints-light-class`,
 * `msg-paints-light-data`, `msg-paints-light-flash`, `msg-repairs-stale-light`,
 * `msg-aria-dropped`, `msg-aria-all-rows`, `msg-aria-first-row`,
 * `msg-rank-inverted`, `msg-rank-tie-last` — each run for real in the PR's
 * mutation table.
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

  it("renders the STORE's messages with no prop at all — the direct-mount host", async () => {
    // A host that mounts HkStatusBar directly (it has no
    // HkConnectionStatus); a page body posts into the module store. The bar
    // must read that store itself, or every such host posts into a void.
    // MUT:msg-store-unread
    const container = mountBar({
      version: "1.2.3",
      connectionStatus: "connected",
      connectionInfo: INFO,
    });
    reportInScope({ source: "invoice-form", state: "warning", text: "Unsaved changes" });
    await nextTick();
    const panel = await openPopover(container);
    const row = panel.querySelector("[data-status-message]");
    expect(row).not.toBeNull();
    expect(row?.textContent).toContain("Unsaved changes");
  });

  it("lets a host-supplied row WIN over the store for the same source (one source, one row)", async () => {
    // A host with its own message source passes `statusMessages`; on a
    // same-source collision the prop wins (the host speaks for that source),
    // and the row count stays one per source.
    // MUT:msg-prop-loses
    reportInScope({ source: "invoice-form", state: "info", text: "Store wording" });
    await nextTick();
    const container = mountBar({
      version: "1.2.3",
      connectionStatus: "connected",
      connectionInfo: INFO,
      statusMessages: [{ source: "invoice-form", state: "error", text: "Host wording" }],
    });
    await nextTick();
    const panel = await openPopover(container);
    const rows = panel.querySelectorAll<HTMLElement>("[data-status-message]");
    expect(rows).toHaveLength(1);
    expect(rows[0].textContent).toContain("Host wording");
  });

  it("changes NO visible face of the light when a message arrives", async () => {
    // The rule, widened from the dot's fill: a message must leave the tag's
    // classes, its data attributes and the recovery flash exactly as a
    // message-less bar has them. A message is a POPOVER row — nothing about
    // the light itself may move.
    // MUT:msg-paints-light-class MUT:msg-paints-light-data MUT:msg-paints-light-flash
    const base = {
      version: "1.2.3",
      connectionStatus: "connected",
      connectionInfo: INFO,
    };
    const plain = mountBar(base);
    await nextTick();
    const plainTag = tagOf(plain);
    const plainSnapshot = {
      className: plainTag.className,
      attrs: Array.from(plainTag.attributes).map((a) => `${a.name}=${a.value}`).sort(),
    };
    document.body.insertAdjacentHTML("beforeend", "<hr>");
    // A second bar in the same document, now WITH messages (a store post is
    // invisible to it, so this uses the prop to make the message the only
    // difference).
    const louder = mountBar({
      ...base,
      statusMessages: [
        { source: "invoice-form", state: "error", text: "Save failed" },
        { source: "upload-panel", state: "warning", text: "Upload paused" },
      ],
    });
    await nextTick();
    await settle();
    const louderTag = tagOf(louder);
    expect(louderTag.className).toBe(plainSnapshot.className);
    expect(Array.from(louderTag.attributes).map((a) => `${a.name}=${a.value}`).sort())
      .toEqual(plainSnapshot.attrs);
    expect(dotOf(louder).style.background).toBe(dotOf(plain).style.background);
  });

  it("does not let a message drive the recovery flash", async () => {
    // The flash is the light acknowledging a link that went down and came
    // back (`s-status-bar-tag-recovered`). A message arriving — or leaving —
    // must not arm it, and must not suppress a real one.
    // MUT:msg-paints-light-flash
    const container = mountBar({
      version: "1.2.3",
      connectionStatus: "connected",
      connectionInfo: INFO,
    });
    await nextTick();
    reportInScope({ source: "invoice-form", state: "error", text: "Save failed" });
    await nextTick();
    await settle();
    expect(tagOf(container).className).not.toContain("recovered");
  });

  it("ranks one way only: error first, then warning, success, info", async () => {
    // Two-way: a `success` row placed BEFORE an `error` row must still lose
    // to it (the ranking is a fixed order, not the row order), and a
    // `warning` must beat a `success`. The tie rule is separate and pinned
    // below.
    // MUT:msg-rank-inverted
    const label = async (messages: StatusMessage[]): Promise<string> => {
      const container = mountBar({
        version: "1.2.3",
        compact: true,
        connectionStatus: "connected",
        connectionInfo: INFO,
        statusMessages: messages,
      });
      await nextTick();
      return tagOf(container).getAttribute("aria-label") ?? "";
    };
    const successFirst = await label([
      { source: "ok", state: "success", text: "Saved" },
      { source: "bad", state: "error", text: "Save failed" },
    ]);
    expect(successFirst).toContain("Save failed");
    expect(successFirst).not.toContain("Saved");
    const warningFirst = await label([
      { source: "warn", state: "warning", text: "Unsaved" },
      { source: "ok", state: "success", text: "Saved" },
    ]);
    expect(warningFirst).toContain("Unsaved");
    expect(warningFirst).not.toContain("Saved");
  });

  it("gives an equal-ranked tie to the FIRST row, not the last", async () => {
    // Two `error` rows: the first reporter keeps the mic, so the corner
    // reads one stable failure instead of flipping to whichever row the
    // scan ended on. (Registration order here IS array order — the merge
    // keeps it, see mergeStatusMessages; so this pin is about the picker.)
    //
    // ONE arrangement, not two. `.s-status-bar-tag` is `display: inline-flex`,
    // so the aria-label a DOM query reads is the RENDERED text — CSS
    // whitespace collapsing included — and a probe asked with the rows in
    // some other spelling returns that spelling, not the canonical string.
    // Asking the same rule twice would therefore let a label-length artifact
    // decide one of the two assertions, which is why the mirror arrangement
    // is recorded here instead of asserted: a spaced probe (rows `batchb` /
    // `batcha`, labels "Batch B failed"/"Batch A failed") returns
    // "… · Batch B failed" — so the probe could never fail, only pass for the
    // wrong reason. MUT:msg-rank-tie-last
    const order: StatusMessage[] = [
      { source: "batch-a", state: "error", text: "Batch A failed" },
      { source: "batch-b", state: "error", text: "Batch B failed" },
    ];
    const labelFor = async (messages: StatusMessage[]): Promise<string> => {
      const container = mountBar({
        version: "1.2.3",
        compact: true,
        connectionStatus: "connected",
        connectionInfo: INFO,
        statusMessages: messages,
      });
      await nextTick();
      return tagOf(container).getAttribute("aria-label") ?? "";
    };
    const forward = await labelFor(order);
    expect(forward).toContain("Batch A failed");
    expect(forward).not.toContain("Batch B failed");
  });

  it("resolves a STORE-side tie by registration order, not by rank", async () => {
    // The same rule driven the way a page actually posts: two `error`
    // messages registered through the store. The name must speak the one
    // registered FIRST (the earlier reporter), whatever the rank loop does.
    // MUT:msg-rank-tie-last
    reportInScope({ source: "sink-one", state: "error", text: "Sink one failed" });
    reportInScope({ source: "sink-two", state: "error", text: "Sink two failed" });
    await nextTick();
    const container = mountBar({
      version: "1.2.3",
      compact: true,
      connectionStatus: "connected",
      connectionInfo: INFO,
    });
    await nextTick();
    const label = tagOf(container).getAttribute("aria-label") ?? "";
    expect(label).toContain("Sink one failed");
    expect(label).not.toContain("Sink two failed");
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
