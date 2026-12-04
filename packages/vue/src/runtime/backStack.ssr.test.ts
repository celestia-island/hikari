// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

import { createBackGuard, __backListenerActive, __registeredBackGuards } from "./backStack";

/**
 * SSR gate for the back-guard registry.
 *
 * The browser suites (`backStack.test.ts`) pin the dispatch stack against a
 * real `window.history`. This is the other half: a host that server-renders
 * pages in one process — a static site build, an SSR server — mounts
 * `HkModal` / `HkDrawer` / `HkSelectPanel` thousands of times, and no
 * unmount hook ever runs there. A guard registered at setup and released
 * only on unmount is therefore never released, and its `onBack` closure
 * reaches the whole instance tree of every page rendered so far.
 * comment-gate-ok: the leak this suite pins is the REGISTRY entry, asserted
 * directly by `__registeredBackGuards()` in all three cases below and
 * mutated at `MUT:backstack-ssr-registry`; the closure reach is the
 * mechanism reported by the heap-snapshot analysis, not an assertion of
 * this file, and its fix (the registration branch) is what the mutations
 * above turn red.
 *
 * The node environment here means `window` does not exist, so the
 * assertions below cannot pass by accident.
 */
describe("createBackGuard on a server", () => {
  it("registers nothing, because nothing on a server ever releases it", () => {
    expect(typeof globalThis.window).toBe("undefined");
    expect(__registeredBackGuards()).toBe(0);

    createBackGuard({ onBack: vi.fn() });

    // MUT:backstack-ssr-registry — restoring the unconditional
    // `guards.push(record)` turns the registry assertions of all three
    // cases red: `expected 1 to be +0` in the first two, `expected 201 to
    // be +0` in the third. The listener assertion below is a secondary pin
    // only: under that mutation it stays green, since `ensureListener`
    // itself returns early without a window.
    expect(__registeredBackGuards()).toBe(0);
    expect(__backListenerActive()).toBe(false);
  });

  it("is still a safe handle for the setup-time calls a server render makes", () => {
    const guard = createBackGuard({ onBack: () => {} });

    expect(guard.id).toMatch(/^hk-back-/);
    expect(guard.entries).toBe(0);

    guard.push();
    expect(guard.entries).toBe(0);
    guard.pop();
    guard.release();
    guard.abandon();
    guard.forget();
    expect(guard.ownsCurrent()).toBe(false);
    guard.destroy();
    expect(guard.entries).toBe(0);
    expect(__registeredBackGuards()).toBe(0);
  });

  it("leaves no trace however many surfaces a build mounts and never unmounts", () => {
    for (let i = 0; i < 200; i += 1) {
      const guard = createBackGuard({ onBack: () => {} });
      // What a surface does from setup: claims the gesture when it opens.
      guard.push();
    }

    expect(__registeredBackGuards()).toBe(0);
    expect(__backListenerActive()).toBe(false);
  });
});
