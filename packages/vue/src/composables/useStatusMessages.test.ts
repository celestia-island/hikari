// AI-generated: developed with the DeepSeek Harness agent (model GLM-5.4); human-directed.
import { createApp, defineComponent, h, nextTick, type App } from "vue";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  __resetStatusMessagesForTests,
  useStatusMessage,
  useStatusMessages,
  type StatusMessagesSource,
} from "./useStatusMessages";

/**
 * The status-message lane behind the bottom-left corner (2026-12-03 ruling):
 * a page — a form above all — posts status messages through
 * `useStatusMessage`, and the status bar renders them as POPOVER ROWS.
 *
 * The rules pinned here are the lane's own: one row per source (a re-report
 * REPLACES), the row dies with the scope that reported it, the read side is
 * read-only, and several sources coexist in registration order. The
 * rendering, and the "words never paint the light" rule, are pinned by
 * `HkStatusBar.statusMessages.test.tsx` (mutation `msg-paints-light`).
 *
 * Mutation table: `msg-stacks`, `msg-leaks`, `msg-leaks-index`,
 * `messages-view-writable`, `msg-source-collapsed`, `msg-retry-dropped`,
 * `msg-initial-ignored`, `msg-clear-noop`, `msg-registry-silent`,
 * `msg-ghost-after-dispose`, `msg-stale-handle-writes` — each run for real
 * in the PR's mutation table.
 */

const mounts: Array<{ app: App; container: HTMLElement }> = [];

/** Mount a component that registers one source in its setup and exposes the
 *  handle to the test. */
function mountSource(source: string): { app: App; container: HTMLElement } {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp({ render: () => h("div", null, source) });
  const Host = defineComponent({
    name: `Host-${source}`,
    setup() {
      useStatusMessage(source);
      return () => h("span", { class: "host-mark" }, source);
    },
  });
  app.component("Host", Host);
  app.mount(container);
  const entry = { app, container };
  mounts.push(entry);
  return entry;
}

/** Register a source in a REAL component scope and return its handle, so
 *  the scope-lifetime cases exercise the actual unmount path. */
function sourceInScope(source: string): {
  app: App;
  container: HTMLElement;
  handle: () => ReturnType<typeof useStatusMessage>;
} {
  const container = document.createElement("div");
  document.body.appendChild(container);
  let handle: ReturnType<typeof useStatusMessage> | null = null;
  const Comp = defineComponent({
    name: `Scoped-${source}`,
    setup() {
      handle = useStatusMessage(source);
      return () => h("span", { class: "scoped-mark" }, source);
    },
  });
  const app = createApp(Comp);
  app.mount(container);
  mounts.push({ app, container });
  if (!handle) throw new Error("the scoped source did not install");
  return {
    app,
    container,
    handle: () => {
      if (!handle) throw new Error("the scoped source did not install");
      return handle;
    },
  };
}

beforeEach(() => {
  __resetStatusMessagesForTests();
});

afterEach(() => {
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
  __resetStatusMessagesForTests();
});

describe("useStatusMessages", () => {
  it("REPLACES a source's own row instead of stacking a second one", async () => {
    // A form saves twice and reports each outcome: the operator must read
    // ONE line ("Saved"), never a growing log of every attempt.
    // MUT:msg-stacks
    const scoped = sourceInScope("invoice-form");
    const reader = useStatusMessages();
    scoped.handle().set({ state: "warning", text: "Unsaved changes" });
    await nextTick();
    expect(reader.messages.value).toHaveLength(1);
    scoped.handle().set({ state: "success", text: "Saved at 14:02" });
    await nextTick();
    expect(reader.messages.value).toHaveLength(1);
    expect(reader.messages.value[0]).toMatchObject({
      source: "invoice-form",
      state: "success",
      text: "Saved at 14:02",
    });
  });

  it("drops a source's row when the scope that reported it goes away", async () => {
    // The per-scope lifetime (the shape useDataFreshness and setFooterCenter
    // share): a navigating page must not leave a stale "Unsaved changes" row
    // hanging under the next page.
    // MUT:msg-leaks
    const reader = useStatusMessages();
    const scoped = sourceInScope("invoice-form");
    scoped.handle().set({ state: "warning", text: "Unsaved changes" });
    await nextTick();
    expect(reader.messages.value).toHaveLength(1);
    scoped.app.unmount();
    await nextTick();
    expect(reader.messages.value).toEqual([]);
  });

  it("leaves the NEWER registration's row alone when the older scope disposes", async () => {
    // The out-in transition shape, driven in the order that makes the bug
    // visible WITHOUT depending on when a disposal callback happens to run:
    // A registers, B registers the same source, then A's scope is unmounted
    // while B is still mounted. A's disposal must not delete B's row —
    // ownership is per registration, not per source.
    //
    // The bite is the FINAL step: B posts again — a wrongly cleared store
    // makes B's own unmount the only remaining proof that the row that is
    // present is B's. This case reds on that clear rule. MUT:msg-leaks-index
    const reader = useStatusMessages();
    const a = sourceInScope("invoice-form");
    a.handle().set({ state: "warning", text: "Unsaved changes (A)" });
    await nextTick();
    const b = sourceInScope("invoice-form");
    b.handle().set({ state: "success", text: "Saved (B)" });
    await nextTick();
    expect(reader.messages.value.map((m) => m.text)).toEqual(["Saved (B)"]);
    // A's scope ends AFTER B took the source over.
    a.app.unmount();
    await nextTick();
    expect(reader.messages.value.map((m) => m.text)).toEqual(["Saved (B)"]);
    // B posts again: with A's clear wrongly applied this lands on an empty
    // store, and the one-row-per-source assertion below would already hold
    // only by accident — the count is asserted first for that reason.
    b.handle().set({ state: "success", text: "Saved again (B)" });
    await nextTick();
    expect(reader.messages.value.map((m) => m.text)).toEqual(["Saved again (B)"]);
    // …and B's own disposal still removes it (the guard is ownership, not
    // "never clear").
    b.app.unmount();
    await nextTick();
    expect(reader.messages.value).toEqual([]);
  });

  it("keeps a handle INERT after its scope ended — a late set() leaves no ghost row", async () => {
    // An async continuation (a save that settles after the page left) must
    // not put up a row nothing will ever take down: the disposed handle's
    // set()/clear() are silent no-ops, never a throw.
    // MUT:msg-ghost-after-dispose
    const reader = useStatusMessages();
    const scoped = sourceInScope("invoice-form");
    scoped.handle().set({ state: "info", text: "Draft" });
    await nextTick();
    const late = scoped.handle();
    scoped.app.unmount();
    await nextTick();
    expect(reader.messages.value).toEqual([]);
    expect(() => { late.set({ state: "success", text: "Ghost row after unmount" }); }).not.toThrow();
    expect(reader.messages.value).toEqual([]);
    expect(() => { late.clear(); }).not.toThrow();
    expect(reader.messages.value).toEqual([]);
  });

  it("refuses a STALE handle's clear once a newer registration owns the source", async () => {
    // The mirror of the disposal case, driven by hand: an old handle that a
    // host kept must not clear the row its successor put up.
    // MUT:msg-stale-handle-writes
    const scoped = sourceInScope("invoice-form");
    const stale = scoped.handle();
    const fresh = sourceInScope("invoice-form");
    fresh.handle().set({ state: "success", text: "Saved (fresh)" });
    await nextTick();
    stale.clear();
    await nextTick();
    expect(useStatusMessages().messages.value.map((m) => m.text)).toEqual(["Saved (fresh)"]);
  });

  it("publishes a READ-ONLY view — a reader cannot move another page's row", async () => {
    // The store is module-level: every page's messages feed one corner. A
    // writable handle would let any host clear (or forge) a row it does not
    // own. The check is behavioural, not a type assertion: a write through
    // the published view is REFUSED and the row survives.
    // MUT:messages-view-writable
    const scoped = sourceInScope("invoice-form");
    const reader = useStatusMessages();
    scoped.handle().set({ state: "success", text: "Saved" });
    await nextTick();
    // The write is REFUSED and the row survives. (Dev builds turn the
    // refusal into a logged error rather than a `false` return, so the
    // survivor — not the return value — is the portable signal.)
    Reflect.set(reader.messages, "value", []);
    expect(reader.messages.value).toHaveLength(1);
    expect(reader.messages.value[0]?.text).toBe("Saved");
  });

  it("keeps several sources side by side, in registration order", async () => {
    // Several parts of one page report independently (a form and its upload
    // panel); each keeps its own row.
    // MUT:msg-source-collapsed
    const reader = useStatusMessages();
    const first = sourceInScope("invoice-form");
    const second = sourceInScope("upload-panel");
    first.handle().set({ state: "warning", text: "Unsaved changes" });
    second.handle().set({ state: "error", text: "Upload failed" });
    await nextTick();
    expect(reader.messages.value.map((m) => m.source)).toEqual(["invoice-form", "upload-panel"]);
    expect(reader.messages.value.map((m) => m.text)).toEqual(["Unsaved changes", "Upload failed"]);
  });

  it("carries the optional recovery action and drops it on an update without one", async () => {
    // The row's retry is the REPORTING page's callback (a form re-running
    // its own save) — it must ride the row verbatim, and disappear the
    // moment the message no longer offers one.
    // MUT:msg-retry-dropped
    const reader = useStatusMessages();
    const scoped = sourceInScope("invoice-form");
    const save = () => {};
    scoped.handle().set({ state: "error", text: "Save failed", retry: save });
    await nextTick();
    expect(reader.messages.value[0]?.retry).toBe(save);
    scoped.handle().set({ state: "success", text: "Saved" });
    await nextTick();
    expect(reader.messages.value[0]?.retry).toBeUndefined();
  });

  it("takes an initial message and clears it on demand", async () => {
    // MUT:msg-initial-ignored MUT:msg-clear-noop
    const reader = useStatusMessages();
    const scoped = sourceInScope("invoice-form");
    const withInitial = useStatusMessage("prefetched", { state: "info", text: "Draft restored" });
    await nextTick();
    expect(reader.messages.value.map((m) => m.source)).toEqual(["prefetched"]);
    scoped.handle().set({ state: "warning", text: "Unsaved changes" });
    await nextTick();
    withInitial.clear();
    await nextTick();
    expect(reader.messages.value.map((m) => m.source)).toEqual(["invoice-form"]);
  });

  it("reports liveness to the runtime registry with the live message count", async () => {
    // The lane is a module-level context like the freshness store: one place
    // must be able to answer "is it alive and how many rows does it hold".
    // MUT:msg-registry-silent
    const { getHkRuntimeEntry, readHkRuntime } = await import("../runtime/registry");
    const scoped = sourceInScope("invoice-form");
    useStatusMessages();
    scoped.handle().set({ state: "info", text: "Draft" });
    await nextTick();
    expect(getHkRuntimeEntry("statusMessages")?.status).toBe("active");
    expect(readHkRuntime("statusMessages")).toEqual({ messages: 1 });
  });
});

/** The read side's declared shape: a bare `messages` view, nothing else. */
describe("the lane's read-side contract", () => {
  it("exposes exactly the read-only messages view", () => {
    // A convenience pin on the surface: hosts render bespoke chrome from
    // this object, so a widened shape is a contract change.
    const source: StatusMessagesSource = useStatusMessages();
    expect(Object.keys(source)).toEqual(["messages"]);
  });
});

/** A handle used OUTSIDE setup (a host's module-level helper) still works —
 *  no crash, and the row lives until the helper clears it. */
describe("useStatusMessage outside a scope", () => {
  it("returns a working handle with no automatic lifetime", async () => {
    const reader = useStatusMessages();
    const handle = useStatusMessage("bare");
    handle.set({ state: "success", text: "Done" });
    expect(reader.messages.value.map((m) => m.source)).toEqual(["bare"]);
    handle.clear();
    expect(reader.messages.value).toEqual([]);
  });
});
