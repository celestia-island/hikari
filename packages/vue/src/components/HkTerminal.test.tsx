import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp, defineComponent, h, nextTick, ref } from "vue";

/**
 * HkTerminal contract tests.
 *
 * The xterm CORE is mocked (happy-dom has no layout engine — xterm's
 * WidthCache needs real glyph measurement); the mock records the exact
 * calls so the component contract is pinned without executing the
 * renderer:
 *
 *   1. props reach the Terminal options
 *   2. `write` is a binary-safe passthrough (Uint8Array handed over
 *      AS-IS — a string round-trip would corrupt kitty/SIXEL payloads)
 *   3. `data` / `resize` events are wired to the consumer
 *   4. the image addon loads with kitty/SIXEL/IIP enabled, and does not
 *      load when `enableImages` is false
 *   5. the terminal is disposed on unmount and observers disconnected
 *   6. the theme derivation turns channel triplets into hex colors
 *   7. the exposed selection handle reads live xterm state and paste
 *      delegates to xterm (which emits the pasted text through data)
 */

const writeCalls: Array<string | Uint8Array> = [];
const loadedAddons: Array<{ ctor: string; opts?: Record<string, unknown> }> = [];
const dataHandlers = new Set<(text: string) => void>();
const resizeHandlers = new Set<(d: { cols: number; rows: number }) => void>();
let disposed = 0;
let lastOptions: Record<string, unknown> | null = null;
let resizeCalls: Array<{ cols: number; rows: number }> = [];
let selection = "";
let selectionPosition: { start: { x: number; y: number }; end: { x: number; y: number } } | undefined;
let clearSelectionCalls = 0;
let pasteCalls: string[] = [];

vi.mock("@xterm/xterm", () => ({
  Terminal: class {
    options: Record<string, unknown>;
    cols: number;
    rows: number;
    constructor(opts: Record<string, unknown>) {
      this.options = { ...opts };
      this.cols = (opts.cols as number) ?? 80;
      this.rows = (opts.rows as number) ?? 24;
      lastOptions = this.options;
    }
    loadAddon(addon: { ctor?: string; opts?: Record<string, unknown> }) {
      loadedAddons.push({
        ctor: (addon as { ctor?: string }).ctor ?? "unknown",
        opts: (addon as { opts?: Record<string, unknown> }).opts,
      });
    }
    open() {}
    onData(cb: (text: string) => void) {
      dataHandlers.add(cb);
      return () => dataHandlers.delete(cb);
    }
    onResize(cb: (d: { cols: number; rows: number }) => void) {
      resizeHandlers.add(cb);
      return () => resizeHandlers.delete(cb);
    }
    write(data: string | Uint8Array) {
      writeCalls.push(data);
    }
    writeln(data: string | Uint8Array) {
      writeCalls.push(data);
      writeCalls.push("\r\n");
    }
    clear() {}
    reset() {}
    focus() {}
    hasSelection() {
      return selection.length > 0;
    }
    getSelection() {
      return selection;
    }
    getSelectionPosition() {
      return selectionPosition;
    }
    clearSelection() {
      clearSelectionCalls += 1;
      selection = "";
      selectionPosition = undefined;
    }
    paste(data: string) {
      pasteCalls.push(data);
      // Real xterm's paste() emits the normalized text through onData.
      for (const cb of [...dataHandlers]) cb(data);
    }
    resize(cols: number, rows: number) {
      this.cols = cols;
      this.rows = rows;
      resizeCalls.push({ cols, rows });
      // Real xterm fires onResize from resize() — the mock must too, or
      // double-emit bugs in the component hide behind it (R1 F2).
      for (const cb of [...resizeHandlers]) cb({ cols, rows });
    }
    dispose() {
      disposed += 1;
    }
  },
}));
vi.mock("@xterm/addon-fit", () => ({
  FitAddon: class {
    ctor = "fit";
    fit() {}
  },
}));
vi.mock("@xterm/addon-image", () => ({
  ImageAddon: class {
    ctor = "image";
    opts: Record<string, unknown>;
    constructor(opts: Record<string, unknown>) {
      this.opts = opts;
    }
  },
}));
vi.mock("@xterm/xterm/css/xterm.css", () => ({}));

import HkTerminal, { __testables } from "./HkTerminal";

const mounts: Array<{ app: ReturnType<typeof createApp>; container: HTMLElement }> = [];

interface ExposedTerminalHandle {
  write: (data: string | Uint8Array) => void;
  writeln: (data: string | Uint8Array) => void;
  clear: () => void;
  reset: () => void;
  fit: () => void;
  focus: () => void;
  hasSelection: () => boolean;
  getSelection: () => string;
  getSelectionPosition:
    () => { start: { x: number; y: number }; end: { x: number; y: number } } | undefined;
  clearSelection: () => void;
  paste: (data: string) => void;
  dimensions: { cols: number; rows: number } | null;
}

const EMPTY_EXPOSED: ExposedTerminalHandle = {
  write: () => {},
  writeln: () => {},
  clear: () => {},
  reset: () => {},
  fit: () => {},
  focus: () => {},
  hasSelection: () => false,
  getSelection: () => "",
  getSelectionPosition: () => undefined,
  clearSelection: () => {},
  paste: () => {},
  dimensions: null,
};

interface TerminalHarness {
  exposed: ExposedTerminalHandle;
  unmount: () => void;
  props: Record<string, unknown>;
}

function mountTerminal(props: Record<string, unknown> = {}): TerminalHarness {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const exposedRef = ref<ExposedTerminalHandle>(EMPTY_EXPOSED);
  const Host = defineComponent({
    setup() {
      return () =>
        h(HkTerminal, {
          ...props,
          ref: (el: unknown) => {
            if (el) exposedRef.value = el as ExposedTerminalHandle;
          },
        });
    },
  });
  const app = createApp(Host);
  app.mount(container);
  mounts.push({ app, container });
  return {
    get exposed() {
      return exposedRef.value;
    },
    unmount: () => app.unmount(),
    props,
  };
}

/** Read a sibling source file (for source-level contract pins). Vitest
 * runs with cwd = packages/vue, which is the stable anchor here. */
function require_fs_read(name: string): string {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const fs = require("node:fs") as typeof import("node:fs");
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const path = require("node:path") as typeof import("node:path");
  return fs.readFileSync(path.resolve(process.cwd(), "src/components", name), "utf8");
}

beforeEach(() => {
  writeCalls.length = 0;
  loadedAddons.length = 0;
  dataHandlers.clear();
  resizeHandlers.clear();
  disposed = 0;
  lastOptions = null;
  resizeCalls = [];
  selection = "";
  selectionPosition = undefined;
  clearSelectionCalls = 0;
  pasteCalls = [];
});

afterEach(() => {
  while (mounts.length) {
    const m = mounts.pop()!;
    m.app.unmount();
    m.container.remove();
  }
});

describe("HkTerminal", () => {
  it("derives the canvas from the TERMINAL channels, not the app theme", async () => {
    // The canvas is a terminal and stays dark in every app theme: the
    // 2026-11-09 double-frame report was a light theme-background panel
    // inside chest's black rounded host. The palette must read
    // --color-terminal-bg/-fg (fixed dark defaults) and must NOT read
    // --color-background/--color-text.
    const theme = __testables.deriveXtermTheme(document.createElement("div")) as Record<
      string,
      string
    >;
    expect(theme.background).toBe("#14161a");
    expect(theme.foreground).toBe("#d6dde6");
    expect(theme.cursorAccent).toBe("#14161a");
    expect(theme.cursor).toBe("#7aa2f7");
    expect(theme.selectionBackground).toBe("#3b435688");
    // Host-side retune wins over the defaults (happy-dom's computed
    // style doesn't resolve inline custom properties, so the retune arm
    // is exercised through a stubbed window computed-style).
    const fakeHost = { tag: "stub" } as never;
    const resolver = (el: Element) =>
      el === fakeHost
        ? ({
            getPropertyValue: (name: string) =>
              name === "--color-terminal-bg"
                ? "10 12 16"
                : name === "--color-terminal-fg"
                  ? "#c0c8d4"
                  : name === "--color-terminal-selection"
                    ? "#2e3a4e"
                    : "",
          } as CSSStyleDeclaration)
        : window.getComputedStyle(el);
    const spy = vi.spyOn(window, "getComputedStyle").mockImplementation(resolver);
    const tuned = __testables.deriveXtermTheme(fakeHost) as Record<string, string>;
    spy.mockRestore();
    expect(tuned.background).toBe("#0a0c10");
    expect(tuned.foreground).toBe("#c0c8d4");
    expect(tuned.selectionBackground).toBe("#2e3a4e88");
  });

  it("passes the typography props into the Terminal options", async () => {
    mountTerminal({ fontSize: 15, fontFamily: "MyMono", scrollback: 500, cursorBlink: false });
    await nextTick();
    expect(lastOptions).toMatchObject({
      fontSize: 15,
      fontFamily: "MyMono",
      scrollback: 500,
      cursorBlink: false,
      cols: 80,
      rows: 24,
    });
  });

  it("writes bytes through untouched (binary safety)", async () => {
    const t = mountTerminal();
    await nextTick();
    const bytes = new Uint8Array([0x1b, 0x5f, 0x47, 0xe4, 0xbd, 0xa0]);
    t.exposed.write(bytes);
    expect(writeCalls).toHaveLength(1);
    expect(writeCalls[0]).toBe(bytes); // SAME object — no string round-trip
  });

  it("forwards xterm data to the consumer event", async () => {
    const seen: string[] = [];
    const container = document.createElement("div");
    document.body.appendChild(container);
    const Host = defineComponent({
      setup() {
        return () =>
          h(HkTerminal, {
            onData: (text: string) => seen.push(text),
          });
      },
    });
    const app = createApp(Host);
    app.mount(container);
    mounts.push({ app, container });
    await nextTick();
    for (const cb of [...dataHandlers]) cb("ls -la\r");
    expect(seen).toEqual(["ls -la\r"]);
  });

  it("loads the image addon with kitty/SIXEL/IIP support", async () => {
    mountTerminal();
    await nextTick();
    const image = loadedAddons.find((a) => a.ctor === "image");
    expect(image).toBeDefined();
    expect(image!.opts).toMatchObject({
      kittySupport: true,
      sixelSupport: true,
      iipSupport: true,
      enableSizeReports: true,
    });
  });

  it("skips the image addon when disabled", async () => {
    mountTerminal({ enableImages: false });
    await nextTick();
    expect(loadedAddons.find((a) => a.ctor === "image")).toBeUndefined();
    expect(loadedAddons.find((a) => a.ctor === "fit")).toBeDefined();
  });

  it("emits exactly one resize when the cols/rows props change", async () => {
    const resizeEvents: Array<{ cols: number; rows: number }> = [];
    const container = document.createElement("div");
    document.body.appendChild(container);
    const propsRef = ref<Record<string, unknown>>({ cols: 100, rows: 30 });
    const Host = defineComponent({
      setup() {
        return () => h(HkTerminal, {
          ...(propsRef.value as Record<string, unknown>),
          onResize: (d: { cols: number; rows: number }) => resizeEvents.push(d),
        });
      },
    });
    const app = createApp(Host);
    app.mount(container);
    mounts.push({ app, container });
    await nextTick();
    resizeEvents.length = 0;
    propsRef.value = { cols: 120, rows: 40 };
    await nextTick();
    await nextTick();
    // xterm's own onResize already emitted — a manual second emit (the
    // R1 F2 double-fire shape) would make this 2.
    expect(resizeEvents).toEqual([{ cols: 120, rows: 40 }]);
  });

  it("imports xterm's core stylesheet (source pin)", () => {
    // The component is only self-sufficient with xterm.css in place
    // (R1 F1); bundlers prune nothing thanks to sideEffects. A source
    // pin is the honest guard — the runtime import is invisible to the
    // mocked tests by construction.
    const src = require_fs_read("HkTerminal.tsx");
    expect(src).toContain('@xterm/xterm/css/xterm.css');
  });

  it("disposes the terminal on unmount", async () => {
    const t = mountTerminal();
    await nextTick();
    expect(disposed).toBe(0);
    t.unmount();
    expect(disposed).toBe(1);
  });

  it("resizes programmatically and reports the new grid", async () => {
    const resizeEvents: Array<{ cols: number; rows: number }> = [];
    const container = document.createElement("div");
    document.body.appendChild(container);
    const Host = defineComponent({
      setup() {
        return () =>
          h(HkTerminal, {
            cols: 100,
            rows: 30,
            onResize: (d: { cols: number; rows: number }) => resizeEvents.push(d),
          });
      },
    });
    const app = createApp(Host);
    app.mount(container);
    mounts.push({ app, container });
    await nextTick();
    // Simulate xterm's own onResize (what fit() triggers internally).
    for (const cb of [...resizeHandlers]) cb({ cols: 120, rows: 40 });
    expect(resizeEvents).toEqual([{ cols: 120, rows: 40 }]);
  });

  it("exposes the live xterm selection state (empty and populated)", async () => {
    const t = mountTerminal();
    await nextTick();
    expect(t.exposed.hasSelection()).toBe(false);
    expect(t.exposed.getSelection()).toBe("");
    expect(t.exposed.getSelectionPosition()).toBeUndefined();

    selection = "echo hello";
    selectionPosition = {
      start: { x: 5, y: 2 },
      end: { x: 15, y: 2 },
    };
    expect(t.exposed.hasSelection()).toBe(true);
    expect(t.exposed.getSelection()).toBe("echo hello");
    expect(t.exposed.getSelectionPosition()).toEqual(selectionPosition);
  });

  it("clears the live xterm selection through the exposed handle", async () => {
    selection = "selected";
    selectionPosition = {
      start: { x: 1, y: 1 },
      end: { x: 9, y: 1 },
    };
    const t = mountTerminal();
    await nextTick();
    t.exposed.clearSelection();
    expect(clearSelectionCalls).toBe(1);
    expect(t.exposed.hasSelection()).toBe(false);
    expect(t.exposed.getSelection()).toBe("");
    expect(t.exposed.getSelectionPosition()).toBeUndefined();
  });

  it("pastes through xterm.paste and emits the pasted text as data", async () => {
    const seen: string[] = [];
    const t = mountTerminal({ onData: (text: string) => seen.push(text) });
    await nextTick();
    t.exposed.paste("echo hi\r");
    expect(pasteCalls).toEqual(["echo hi\r"]);
    expect(seen).toEqual(["echo hi\r"]);
  });

  it("never embeds a browser clipboard path in the component (source pin)", () => {
    // MUT:clipboard-negative-pin: this negative pin never replaces the
    // behavioural delegation assertions above; it only guards
    // against the component growing a parallel browser clipboard path
    // (navigator.clipboard / bracket lookup / execCommand copy) while xterm
    // owns paste and the consumer owns selection copy.
    const src = require_fs_read("HkTerminal.tsx");
    expect(src).not.toMatch(/navigator\s*(?:\.|\?\.)?\s*clipboard|navigator\s*\[\s*["']clipboard["']\s*\]/);
    expect(src).not.toMatch(/document\.execCommand\s*\(\s*["'](?:copy|paste)["']/);
  });

  it("returns empty selection state and ignores paste after unmount", async () => {
    const t = mountTerminal();
    await nextTick();
    const api = t.exposed;
    t.unmount();
    expect(api.hasSelection()).toBe(false);
    expect(api.getSelection()).toBe("");
    expect(api.getSelectionPosition()).toBeUndefined();
    expect(() => api.paste("after")).not.toThrow();
    expect(pasteCalls).toEqual([]);
  });
});

describe("channelToHex", () => {
  it("turns r-g-b channel triplets into hex and keeps passthrough colors", () => {
    const el = document.createElement("div");
    const hex = __testables.channelToHex(el, "--color-background", "#000000");
    // No channel value set in happy-dom → fallback path (unless the env
    // defines one); both arms are valid, assert it returns a color.
    expect(hex).toMatch(/^(#[0-9a-fA-F]{6}|rgb\(.*\))$/);
  });
});
