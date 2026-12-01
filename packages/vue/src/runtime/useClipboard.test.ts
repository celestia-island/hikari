import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { configureClipboardHub, getClipboardHub } from "./clipboardHub";
import { useClipboard, useClipboardWithToast } from "./useClipboard";

// `navigator.clipboard` does not exist under happy-dom — install a
// controllable stub and restore whatever was there before.
let writeText: ReturnType<typeof vi.fn>;
const originalClipboard = navigator.clipboard;
const originalExecCommand = document.execCommand;

beforeEach(() => {
  writeText = vi.fn();
  Object.defineProperty(navigator, "clipboard", {
    value: { writeText },
    configurable: true,
  });
  // The hub is a module-scoped singleton shared with clipboardHub.test.ts;
  // each test starts from the default config and an empty ring.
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

describe("useClipboardWithToast", () => {
  it("toasts the localized default message and resolves true on success", async () => {
    const toast = { success: vi.fn(), error: vi.fn() };
    const { copy } = useClipboardWithToast(toast);

    const ok = await copy("secret");

    expect(ok).toBe(true);
    expect(writeText).toHaveBeenCalledWith("secret");
    expect(toast.success).toHaveBeenCalledWith("Copied");
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("prefers the per-call message, then the call-site default thunk", async () => {
    const toast = { success: vi.fn(), error: vi.fn() };
    const { copy } = useClipboardWithToast(toast, () => "site default");

    await copy("a", "per call");
    await copy("b");

    expect(toast.success).toHaveBeenNthCalledWith(1, "per call");
    expect(toast.success).toHaveBeenNthCalledWith(2, "site default");
  });

  it("toasts the localized failure message when the clipboard rejects", async () => {
    writeText.mockRejectedValue(new Error("denied"));
    // The base composable falls back to a textarea + execCommand path;
    // force that fallback to fail too so the error toast fires.
    document.execCommand = vi.fn(() => false);

    const toast = { success: vi.fn(), error: vi.fn() };
    const { copy } = useClipboardWithToast(toast);

    const ok = await copy("secret");

    expect(ok).toBe(false);
    expect(toast.error).toHaveBeenCalledWith("Copy failed");
    expect(toast.success).not.toHaveBeenCalled();
  });
});

describe("useClipboard", () => {
  it("flips copied on success and lands the write in the shared hub history", async () => {
    vi.useFakeTimers();
    try {
      const { copied, copy } = useClipboard();
      expect(copied.value).toBe(false);

      const ok = await copy("visible");
      expect(ok).toBe(true);
      expect(copied.value).toBe(true);
      expect(getClipboardHub().history().map((entry) => entry.text)).toEqual(["visible"]);

      // The 2s reset flips it back — one copy, one window.
      vi.advanceTimersByTime(2000);
      expect(copied.value).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it("MUT: a second success reschedules the reset — copied stays true until the LAST copy's 2s", async () => {
    vi.useFakeTimers();
    try {
      const { copied, copy } = useClipboard();

      await copy("first");
      // Halfway through the first reset window, write again.
      vi.advanceTimersByTime(1000);
      await copy("second");
      // The first timer (1000ms from now) must NOT flip copied off.
      vi.advanceTimersByTime(1000);
      expect(copied.value).toBe(true);
      // Only the second copy's full window ends the state.
      vi.advanceTimersByTime(1000);
      expect(copied.value).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it("leaves copied false when the write fails", async () => {
    writeText.mockRejectedValue(new Error("no"));
    document.execCommand = vi.fn(() => false) as unknown as typeof document.execCommand;
    const { copied, copy } = useClipboard();

    const ok = await copy("ghost");
    expect(ok).toBe(false);
    expect(copied.value).toBe(false);
  });
});
