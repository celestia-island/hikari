/**
 * The Node-lane DOM shim, as a module a Node caller imports before rendering.
 *
 * WHY A SHIM AND NOT A DOMPURIFY FALLBACK. DOMPurify's "no DOM" behaviour is
 * not a degraded sanitiser, it is no sanitiser at all: measured against a bare
 * Node realm, `DOMPurify.sanitize("<img src=x onerror=alert(1)>")` returns the
 * payload UNCHANGED and `isSupported` is `false`. So the island refuses to
 * render without a DOM (see `render`), and the Node lane has to supply one
 * rather than rely on a fallback that would hand back unsanitised markup.
 *
 * `happy-dom` is the shim, and it is a **devDependency** on purpose: a browser
 * host has a real document and must not ship a second one, so the shim never
 * reaches a consumer's bundle. The contract gate
 * (`scripts/island_contract.py`) is its one importer: the Vue suite runs under
 * vitest's own happy-dom environment and has a document already, so it does not
 * use this module.
 *
 * WHAT IT INSTALLS, and what each piece is for:
 *
 *   * `globalThis.window` — the document DOMPurify binds to;
 *   * `globalThis.DOMParser` — the parser the URL sweep uses (browsers have
 *     it; Node does not);
 *   * `globalThis.document` — kept in step with the window, because DOMPurify
 *     reads it directly in a few branches.
 *
 * The rest of a browser (`navigator`, `location`, events) is deliberately not
 * emulated: the island touches none of it, and a shim that pretends to be more
 * than the render path needs is a place for a test to pass in Node and fail in
 * a browser.
 */

import { Window } from "happy-dom";

/** The window this module installed, or `null` when it installed nothing. */
export interface DomShimHandle {
  readonly window: Window;
  /** The/restore earlier globals this shim overwrote. */
  restore(): void;
}

const GLOBALS = ["window", "document", "DOMParser", "Node", "HTMLElement"] as const;

/**
 * Install a DOM on `globalThis` for the Node lane.
 *
 * Idempotent for a caller that installs once, and `restore()` puts back
 * exactly what was there (so a test suite can shim and unshim without leaking
 * a document into the next file).
 */
export function installDomShim(url = "https://island.invalid/"): DomShimHandle {
  const scope = globalThis as unknown as Record<string, unknown>;
  const previous = new Map<string, { present: boolean; value: unknown }>();
  const remember = (name: string): void => {
    previous.set(name, { present: Object.prototype.hasOwnProperty.call(scope, name), value: scope[name] });
  };

  const win = new Window({ url });
  for (const name of GLOBALS) remember(name);

  scope.window = win;
  scope.document = win.document;
  // happy-dom exposes these on the window, not on the module: read them off the
  // instance so the shim does not hard-code a second import path that could
  // diverge from the one it installed.
  const W = win as unknown as Record<string, unknown>;
  scope.DOMParser = W.DOMParser;
  scope.Node = W.Node;
  scope.HTMLElement = W.HTMLElement;

  return {
    window: win,
    restore(): void {
      for (const name of GLOBALS) {
        const before = previous.get(name);
        if (!before) continue;
        if (before.present) scope[name] = before.value;
        else delete scope[name];
      }
    },
  };
}
