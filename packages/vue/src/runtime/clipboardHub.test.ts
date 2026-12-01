import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  clipboardHubConfig,
  configureClipboardHub,
  getClipboardHub,
  writeClipboardText,
} from "./clipboardHub";

// `navigator.clipboard` does not exist under happy-dom — install a
// controllable stub and restore whatever was there before.
// Mutation anchors for this file: MUT:clipboard-hub-honest-write (the
// never-fake-success MUTs) and MUT:clipboard-hub-history (the ring MUTs).
let writeText: ReturnType<typeof vi.fn>;
const originalClipboard = navigator.clipboard;
const originalExecCommand = document.execCommand;

beforeEach(() => {
  writeText = vi.fn(async () => undefined);
  Object.defineProperty(navigator, "clipboard", {
    value: { writeText },
    configurable: true,
  });
  configureClipboardHub({ historyLimit: 50, recordHistory: true });
  getClipboardHub().clearHistory();
});

afterEach(() => {
  Object.defineProperty(navigator, "clipboard", {
    value: originalClipboard,
    configurable: true,
  });
  document.execCommand = originalExecCommand;
});

describe("writeClipboardText", () => {
  it("awaits the async API and reports true only when it fulfils", async () => {
    await expect(writeClipboardText("hello")).resolves.toBe(true);
    expect(writeText).toHaveBeenCalledWith("hello");
  });

  it("falls back to execCommand when the async API is missing entirely", async () => {
    Object.defineProperty(navigator, "clipboard", {
      value: undefined,
      configurable: true,
    });
    // A missing async API hits `navigator.clipboard.writeText` on undefined —
    // the access itself throws into the catch. Stub the legacy path.
    // MUT:clipboard-hub-honest-write
    const exec = vi.fn(() => true);
    document.execCommand = exec as unknown as typeof document.execCommand;

    await expect(writeClipboardText("legacy")).resolves.toBe(true);
    expect(exec).toHaveBeenCalledWith("copy");
  });

  it("MUT: clipboard-hub-fallback-cleanup — the fallback textarea never survives a refused write", async () => {
    // Mutation-round survivor: deleting the `finally` cleanup kept every
    // outcome assertion green while leaking an invisible fixed textarea per
    // refused write. This pins the DOM hygiene directly — the fallback's
    // textarea must be removed on the success, failure, and throw paths.
    // The spies WRAP (never replace) the real DOM ops — the textarea must
    // actually mount for the remove to be meaningful — and the restores run
    // in a finally so a failed assertion cannot leak the spies into sibling
    // suites. MUT:clipboard-hub-fallback-cleanup
    Object.defineProperty(navigator, "clipboard", {
      value: undefined,
      configurable: true,
    });
    const realAppend = document.body.appendChild.bind(document.body);
    const appendSpy = vi
      .spyOn(document.body, "appendChild")
      .mockImplementation((node: Node) => realAppend(node));
    const removeSpy = vi.spyOn(document.body, "removeChild");
    const exec = vi.fn(() => false);
    document.execCommand = exec as unknown as typeof document.execCommand;

    try {
      const textareasBefore = document.body.querySelectorAll("textarea").length;

      await expect(writeClipboardText("refused")).resolves.toBe(false);

      expect(appendSpy).toHaveBeenCalledTimes(1);
      expect(removeSpy).toHaveBeenCalledTimes(1);
      expect(document.body.querySelectorAll("textarea").length).toBe(textareasBefore);
    } finally {
      appendSpy.mockRestore();
      removeSpy.mockRestore();
    }
  });

  it("MUT: never reports success for an execCommand falsy return", async () => {
    // The "Copied toast for a write that never landed" defect: the fallback
    // must read execCommand's RETURN value, not just its absence of throw.
    // MUT:clipboard-hub-honest-write
    Object.defineProperty(navigator, "clipboard", {
      value: undefined,
      configurable: true,
    });
    document.execCommand = vi.fn(() => false) as unknown as typeof document.execCommand;

    await expect(writeClipboardText("ghost")).resolves.toBe(false);
  });

  it("MUT: never reports success when the async write rejects", async () => {
    writeText.mockRejectedValue(new DOMException("denied", "NotAllowedError"));
    document.execCommand = vi.fn(() => false) as unknown as typeof document.execCommand;

    await expect(writeClipboardText("denied")).resolves.toBe(false);
  });
});

describe("getClipboardHub history", () => {
  it("records confirmed writes newest-first with source labels", async () => {
    const hub = getClipboardHub();
    await hub.copy("first", { source: "code-block" });
    await hub.copy("second");

    const history = hub.history();
    expect(history.map((entry) => entry.text)).toEqual(["second", "first"]);
    expect(history[0].source).toBeUndefined();
    expect(history[1].source).toBe("code-block");
    // `at` is a real epoch timestamp, not a placeholder constant.
    expect(history[0].at).toBeGreaterThan(0);
    expect(history[0].at).toBeLessThanOrEqual(Date.now());
  });

  it("MUT: a zero history limit is the global off switch — per-call record cannot bypass it", async () => {
    configureClipboardHub({ historyLimit: 0 });
    const hub = getClipboardHub();
    await hub.copy("asked to record", { record: true });

    expect(hub.history()).toEqual([]);
    expect(clipboardHubConfig().historyLimit).toBe(0);
  });

  it("MUT: never records a failed write", async () => {
    writeText.mockRejectedValue(new Error("no"));
    document.execCommand = vi.fn(() => false) as unknown as typeof document.execCommand;
    const hub = getClipboardHub();

    await expect(hub.copy("never landed")).resolves.toBe(false);

    expect(hub.history()).toEqual([]);
  });

  it("collapses consecutive duplicate writes instead of growing the ring", async () => {
    const hub = getClipboardHub();
    await hub.copy("same", { source: "badge" });
    await hub.copy("same", { source: "badge" });

    // One entry, refreshed timestamp — collapse, not erasure.
    const collapsed = hub.history();
    expect(collapsed.map((entry) => entry.text)).toEqual(["same"]);

    // A different write in between breaks the run: the later "same" is a new
    // copy action and earns its own entry.
    await hub.copy("other");
    await hub.copy("same", { source: "badge" });

    const history = hub.history();
    expect(history.map((entry) => entry.text)).toEqual(["same", "other", "same"]);
    expect(history.map((entry) => entry.source)).toEqual(["badge", undefined, "badge"]);
  });

  it("MUT: duplicate collapse keys on BOTH text and source", async () => {
    const hub = getClipboardHub();
    await hub.copy("same", { source: "badge" });
    await hub.copy("same", { source: "code-block" });

    // Same text from a different call site is a different entry — the two
    // sources must stay distinguishable in any history surface.
    expect(hub.history().map((entry) => entry.source)).toEqual(["code-block", "badge"]);
  });

  it("respects the ring limit, dropping the oldest entry", async () => {
    configureClipboardHub({ historyLimit: 2 });
    const hub = getClipboardHub();
    await hub.copy("a");
    await hub.copy("b");
    await hub.copy("c");

    expect(hub.history().map((entry) => entry.text)).toEqual(["c", "b"]);
  });

  it("skips history entirely when recording is off globally", async () => {
    configureClipboardHub({ recordHistory: false });
    const hub = getClipboardHub();
    await hub.copy("quiet");

    expect(hub.history()).toEqual([]);
    expect(clipboardHubConfig().recordHistory).toBe(false);
  });

  it("skips history for a per-call record:false without flipping the switch", async () => {
    const hub = getClipboardHub();
    await hub.copy("quiet", { record: false });
    await hub.copy("kept");

    expect(hub.history().map((entry) => entry.text)).toEqual(["kept"]);
    expect(clipboardHubConfig().recordHistory).toBe(true);
  });

  it("clearHistory empties the ring", async () => {
    const hub = getClipboardHub();
    await hub.copy("gone");
    hub.clearHistory();

    expect(hub.history()).toEqual([]);
  });
});

describe("getClipboardHub subscriptions", () => {
  it("notifies on confirmed writes and clears, not on failures", async () => {
    const hub = getClipboardHub();
    const listener = vi.fn();
    hub.subscribe(listener);

    await hub.copy("noted");
    expect(listener).toHaveBeenCalledTimes(1);

    writeText.mockRejectedValue(new Error("no"));
    document.execCommand = vi.fn(() => false) as unknown as typeof document.execCommand;
    await hub.copy("failed");
    expect(listener).toHaveBeenCalledTimes(1);

    hub.clearHistory();
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it("MUT: unsubscribe stops delivery for that listener only", async () => {
    const hub = getClipboardHub();
    const first = vi.fn();
    const second = vi.fn();
    const unsubscribeFirst = hub.subscribe(first);
    hub.subscribe(second);

    await hub.copy("before");
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(1);

    unsubscribeFirst();

    await hub.copy("after");
    // The unsubscribed listener went quiet; the other one still hears it.
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(2);
  });

  it("MUT: clipboard-hub-notify-guard — a throwing listener cannot reject the write or starve the others", async () => {
    const hub = getClipboardHub();
    const healthy = vi.fn();
    let boom: (() => void) | undefined;
    const unsubscribeBoom = hub.subscribe(() => {
      if (boom) boom();
    });
    hub.subscribe(healthy);

    // Arm the thrower only AFTER the healthy listener has been exercised, so
    // the healthy side proves delivery both before and after a throw.
    await hub.copy("pre");
    expect(healthy).toHaveBeenCalledTimes(1);

    boom = () => {
      throw new Error("subscriber bug");
    };
    // The write still lands, records, and resolves true — the throw stays in
    // the subscriber.
    await expect(hub.copy("during")).resolves.toBe(true);
    expect(hub.history().map((entry) => entry.text)).toEqual(["during", "pre"]);
    expect(healthy).toHaveBeenCalledTimes(2);

    unsubscribeBoom();
    await hub.copy("post");
    expect(healthy).toHaveBeenCalledTimes(3);
  });

  it("hands every caller the same instance", () => {
    expect(getClipboardHub()).toBe(getClipboardHub());
  });
});

describe("configureClipboardHub", () => {
  it("rejects a negative limit instead of silently clamping", () => {
    expect(() => configureClipboardHub({ historyLimit: -1 })).toThrow(RangeError);
  });

  it("truncates the existing ring when the limit shrinks", async () => {
    const hub = getClipboardHub();
    await hub.copy("a");
    await hub.copy("b");
    await hub.copy("c");
    configureClipboardHub({ historyLimit: 1 });

    expect(hub.history().map((entry) => entry.text)).toEqual(["c"]);
  });
});
