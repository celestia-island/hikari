import { afterEach, describe, expect, it, vi } from "vitest";

import { focusWantsHint } from "./focusVisible";

/**
 * focusWantsHint — the shared modality answer for both tooltip surfaces
 * (HkTooltip and the title bridge). Three paths, one test each:
 * - the platform's answer is passed through (:focus-visible);
 * - a non-Element target (a synthetic FocusEvent from a host shim) keeps
 *   the legacy behaviour;
 * - an engine without the pseudo-class throws from matches() — the throw
 *   IS the feature probe, and it also keeps the legacy behaviour.
 * MUT:focus-visible-probe — making the helper return a constant (either
 * way) turns at least one of these three red.
 */
describe("focusWantsHint", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("passes the platform's :focus-visible answer through", () => {
    const el = document.createElement("button");
    document.body.appendChild(el);
    el.focus();
    // happy-dom models the pseudo-class as "is the active element".
    expect(focusWantsHint(el)).toBe(true);
    const other = document.createElement("button");
    document.body.appendChild(other);
    expect(focusWantsHint(other)).toBe(false);
  });

  it("keeps the legacy behaviour for a non-Element target", () => {
    expect(focusWantsHint(null)).toBe(true);
    expect(focusWantsHint(document)).toBe(true);
  });

  it("keeps the legacy behaviour when the engine lacks the pseudo-class", () => {
    const el = document.createElement("button");
    document.body.appendChild(el);
    el.focus();
    // An engine without :focus-visible throws on THAT selector alone and
    // answers the rest normally — the probe is the throw, so the element
    // is focused and every other selector still resolves.
    const nativeMatches = el.matches.bind(el);
    vi.spyOn(el, "matches").mockImplementation((selector: string) => {
      if (selector === ":focus-visible") {
        throw new SyntaxError("not a valid selector");
      }
      return nativeMatches(selector);
    });
    expect(focusWantsHint(el)).toBe(true);
  });
});
