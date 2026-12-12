import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  HIKARI_FONT_MONO,
  HIKARI_FONT_READING,
  HIKARI_FONT_SANS,
  initFontContext,
  resetFontContext,
  useFontContext,
} from "../theme/fontContext";
import {
  resolveScene3DFontFamily,
  scene3DCanvasFont,
  scene3DFontString,
  SCENE3D_FONT_STACK,
  SCENE3D_FONT_VAR,
  type Scene3DFontSlot,
} from "./themeText";

/**
 * themeText is the ONE place a canvas / WebGL text surface may learn its
 * font. Its whole value is the RESOLUTION ORDER, so every rung of the
 * ladder is pinned here against a real DOM:
 *
 *   1. the host element's own inherited `--font-*`
 *   2. the reactive `useFontContext()` singleton (before init, or with no
 *      computed style at all)
 *   3. the canonical `HIKARI_FONT_*` constant
 *
 * A regression that skipped rung 1 would paint a scoped terminal panel in
 * the document stack; one that skipped rung 2 would paint pre-boot canvas
 * text in a stale default; one that skipped rung 3 would emit
 * `"600 64px undefined"` in an SSR/test DOM. All three are silent — this
 * file is what makes them loud.
 */

const VAR = { sans: "--font-sans", mono: "--font-mono", reading: "--font-reading" } as const;

function host(style: Partial<Record<Scene3DFontSlot, string>> = {}): HTMLElement {
  const el = document.createElement("div");
  for (const slot of Object.keys(style) as Scene3DFontSlot[]) {
    el.style.setProperty(VAR[slot], style[slot]!);
  }
  document.body.appendChild(el);
  return el;
}

beforeEach(() => {
  resetFontContext();
  document.body.innerHTML = "";
});

describe("resolveScene3DFontFamily — resolution order", () => {
  it("reads the HOST's inherited custom property first", () => {
    const el = host({ sans: '"Panel Sans", sans-serif', mono: '"Panel Mono", monospace' });
    // documentElement carries the canonical stack from resetFontContext():
    // the host's own value must beat it.
    expect(document.documentElement.style.getPropertyValue("--font-sans")).toBe(HIKARI_FONT_SANS);
    expect(resolveScene3DFontFamily(el, "sans")).toBe('"Panel Sans", sans-serif');
    expect(resolveScene3DFontFamily(el, "mono")).toBe('"Panel Mono", monospace');
  });

  it("falls back to the reactive font context when the host declares nothing", () => {
    const el = document.createElement("div"); // detached: no computed style
    document.body.appendChild(el);
    document.documentElement.style.removeProperty("--font-sans");
    const ctx = useFontContext();
    ctx.setSans('"Late Sans", sans-serif');
    // No host declaration AND no --font-sans on the root: only rung 2 can
    // supply this value.
    expect(resolveScene3DFontFamily(el, "sans")).toBe('"Late Sans", sans-serif');
  });

  it("falls back to the canonical stack with no host, no var and no context override", () => {
    document.documentElement.style.removeProperty("--font-sans");
    document.documentElement.style.removeProperty("--font-mono");
    document.documentElement.style.removeProperty("--font-reading");
    for (const slot of ["sans", "mono", "reading"] as const) {
      expect(resolveScene3DFontFamily(document.body, slot), slot).toBe(SCENE3D_FONT_STACK[slot]);
    }
    expect(SCENE3D_FONT_STACK.sans).toBe(HIKARI_FONT_SANS);
    expect(SCENE3D_FONT_STACK.mono).toBe(HIKARI_FONT_MONO);
    expect(SCENE3D_FONT_STACK.reading).toBe(HIKARI_FONT_READING);
    // A null host is a legal call (module-scope canvas helpers): still
    // resolves, never throws.
    // MUT:font-null-host — dropping every fallback tier turns this into a throw.
    expect(resolveScene3DFontFamily(null, "sans")).toBe(HIKARI_FONT_SANS);
    expect(resolveScene3DFontFamily(undefined, "mono")).toBe(HIKARI_FONT_MONO);
  });

  it("keeps the three slots on their own variables", () => {
    const el = host({
      sans: '"S", sans-serif',
      mono: '"M", monospace',
      reading: '"R", serif',
    });
    expect(resolveScene3DFontFamily(el, "sans")).toBe('"S", sans-serif');
    expect(resolveScene3DFontFamily(el, "mono")).toBe('"M", monospace');
    expect(resolveScene3DFontFamily(el, "reading")).toBe('"R", serif');
    expect(SCENE3D_FONT_VAR).toEqual({
      sans: "--font-sans",
      mono: "--font-mono",
      reading: "--font-reading",
    });
  });

  it("rejects injection-shaped and unresolved-var host values instead of painting them", () => {
    // Stub the declaration: a real CSSOM may already have split an
    // injection-shaped value at its ';', which would make this test pass
    // for the wrong reason. The resolver has to refuse the raw string
    // whatever produced it.
    const el = document.createElement("div");
    const original = window.getComputedStyle;
    const raw: Record<string, string> = {
      "--font-sans": '"Evil"; } { --x: 1',
      "--font-mono": "var(--font-sans)",
      "--font-reading": "   ",
    };
    window.getComputedStyle = (() => ({
      getPropertyValue: (name: string) => raw[name] ?? "",
    })) as unknown as typeof window.getComputedStyle;
    try {
      // All three are unusable → the resolver falls THROUGH to the
      // canonical stack rather than handing the junk to canvas.
      expect(resolveScene3DFontFamily(el, "sans")).toBe(HIKARI_FONT_SANS);
      expect(resolveScene3DFontFamily(el, "mono")).toBe(HIKARI_FONT_MONO);
      expect(resolveScene3DFontFamily(el, "reading")).toBe(HIKARI_FONT_READING);
    } finally {
      window.getComputedStyle = original;
    }
  });

  it("survives a host whose computed style throws", () => {
    const el = document.createElement("div");
    const original = window.getComputedStyle;
    window.getComputedStyle = (() => {
      throw new Error("no CSSOM here");
    }) as typeof window.getComputedStyle;
    try {
      expect(resolveScene3DFontFamily(el, "sans")).toBe(HIKARI_FONT_SANS);
    } finally {
      window.getComputedStyle = original;
    }
  });

  it("is callable from a draw path with no component instance", () => {
    // Every caller resolves inside a canvas paint (an rAF tick, a texture
    // rebuild), never inside setup(). Reading the singleton there must
    // neither throw nor need an active component.
    // MUT:font-draw-outside-setup — requiring an active component breaks this
    // exact draw-path call even though the singleton remains readable.
    const el = host({ mono: '"Draw Mono", monospace' });
    expect(() => resolveScene3DFontFamily(el, "mono")).not.toThrow();
    expect(resolveScene3DFontFamily(el, "mono")).toBe('"Draw Mono", monospace');
  });
});

describe("scene3DCanvasFont — the ctx.font string", () => {
  it("builds '<weight> <sizePx>px <family>' from the resolved family", () => {
    const el = host({ sans: '"Host Sans", sans-serif' });
    expect(scene3DCanvasFont(el, { weight: 600, sizePx: 64 })).toBe(
      '600 64px "Host Sans", sans-serif',
    );
    // The fleet HUD's exact historical string, via the facility.
    document.documentElement.style.removeProperty("--font-sans");
    expect(scene3DCanvasFont(document.body, { weight: 600, sizePx: 40 })).toBe(
      `600 40px ${HIKARI_FONT_SANS}`,
    );
  });

  it("defaults the slot to sans and the weight to canvas' own default", () => {
    const el = host({ sans: '"Host Sans", sans-serif', mono: '"Host Mono", monospace' });
    expect(scene3DCanvasFont(el, { sizePx: 12 })).toBe('12px "Host Sans", sans-serif');
    expect(scene3DCanvasFont(el, { slot: "mono", sizePx: 12 })).toBe(
      '12px "Host Mono", monospace',
    );
    expect(scene3DCanvasFont(el, { weight: "normal", sizePx: 12 })).toBe(
      '12px "Host Sans", sans-serif',
    );
  });

  it("accepts keyword and numeric weights, case-insensitively", () => {
    const el = host({ sans: '"S", sans-serif' });
    expect(scene3DCanvasFont(el, { weight: "bold", sizePx: 10 })).toBe('bold 10px "S", sans-serif');
    expect(scene3DCanvasFont(el, { weight: " BOLD ", sizePx: 10 })).toBe(
      'bold 10px "S", sans-serif',
    );
    expect(scene3DCanvasFont(el, { weight: 850, sizePx: 10 })).toBe('850 10px "S", sans-serif');
    expect(scene3DCanvasFont(el, { weight: "850", sizePx: 10 })).toBe('850 10px "S", sans-serif');
  });

  it("keeps fractional sizes exact (the reveal mask paints at toFixed(2))", () => {
    const el = host({ mono: '"M", monospace' });
    expect(scene3DCanvasFont(el, { slot: "mono", sizePx: 13.75 })).toBe('13.75px "M", monospace');
  });

  it("rejects sizes that are not finite positive numbers", () => {
    const el = host({ sans: '"S", sans-serif' });
    for (const bad of [0, -1, Number.NaN, Number.POSITIVE_INFINITY, 10001]) {
      expect(() => scene3DCanvasFont(el, { sizePx: bad }), String(bad)).toThrow(RangeError);
    }
    // @ts-expect-error — a string size is a caller bug, not a coercion.
    expect(() => scene3DCanvasFont(el, { sizePx: "12" })).toThrow(RangeError);
  });

  it("rejects weights that could not be a CSS weight", () => {
    const el = host({ sans: '"S", sans-serif' });
    for (const bad of ["heavy", "600 700", "0", -5, 1.5, 1001, Number.NaN]) {
      expect(() => scene3DCanvasFont(el, { weight: bad, sizePx: 12 }), String(bad)).toThrow();
    }
  });

  it("throws rather than emitting a font string with no family", () => {
    expect(() => scene3DFontString("", { sizePx: 12 })).toThrow(TypeError);
    expect(() => scene3DFontString("   ", { sizePx: 12 })).toThrow(TypeError);
    expect(() => scene3DFontString('"x"; }', { sizePx: 12 })).toThrow(TypeError);
    // @ts-expect-error — a non-string family is a caller bug.
    expect(() => scene3DFontString(undefined, { sizePx: 12 })).toThrow(TypeError);
  });

  it("formats from an already-resolved family without re-reading the DOM", () => {
    // The fleet HUD resolves the family once per texture and then formats
    // it per candidate size — that path must not touch computed styles.
    const el = host({ sans: '"Cached", sans-serif' });
    const family = resolveScene3DFontFamily(el, "sans");
    const spy = vi.spyOn(window, "getComputedStyle");
    try {
      expect(scene3DFontString(family, { weight: 600, sizePx: 52 })).toBe(
        '600 52px "Cached", sans-serif',
      );
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  });
});

describe("themeText agrees with the font context bootstrap", () => {
  it("paints in whatever initFontContext published", () => {
    initFontContext({ mono: '"Boot Mono", monospace' });
    expect(resolveScene3DFontFamily(document.documentElement, "mono")).toBe(
      '"Boot Mono", monospace',
    );
    expect(scene3DCanvasFont(document.documentElement, { slot: "mono", sizePx: 18 })).toBe(
      '18px "Boot Mono", monospace',
    );
  });
});
