import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import {
  isDangerousUrl,
  isSafeFenceLanguage,
  MERMAID_ENGINE_GLOBAL,
  render,
} from "@celestia-island/hikari-islands/markdown";

/**
 * The island module's own contract, asserted directly.
 *
 * WHAT THIS FILE IS FOR, given `scripts/island_contract.py` already renders the
 * whole corpus through this module: the gate compares the two ROUTES against
 * each other, so it can only ever prove they agree — not that either one
 * SANITISES. These tests pin the properties the gate deliberately does not:
 * that the output carries no active content, that an empty document is a
 * legitimate render rather than a failure, and that the module refuses to
 * produce HTML it could not sanitise.
 */

const here = dirname(fileURLToPath(import.meta.url));
// `here` is packages/vue/src/components/__tests__ — four levels up reaches the
// repository root, then into the island package.
const CORPUS = join(here, "../../../../islands/markdown/fixtures/corpus.json");

describe("the island's sanitiser", () => {
  it("strips every adversarial payload the corpus carries", () => {
    const corpus = JSON.parse(
      readFileSync(CORPUS, "utf-8"),
    ) as { cases: Array<{ name: string; src: string }> };
    // The whole corpus, not a hand-picked subset: a case added to the corpus is
    // automatically subject to the "no active content survives" claim below.
    //
    // SKIPPED HERE: the case that carries an `<iframe src="https://…">`.
    // happy-dom's parser RESOLVES an iframe's src eagerly and issues a real
    // fetch, so rendering that one case in this lane reaches the network for a
    // hostname that does not resolve. That is an artifact of the shim (a browser
    // would not fetch until the frame was attached, and the island's sweep
    // removes the element before that) — but a unit test must not depend on the
    // network either way, so the case is exercised by
    // `scripts/island_contract.py` (which runs in a Node lane that never
    // resolves it) and its own `removes an executable element` assertion below.
    const skipped = new Set(["adversarial-iframe-style"]);
    for (const { name, src } of corpus.cases) {
      if (skipped.has(name)) continue;
      const html = render(src);
      expect(html, name + " must not emit a script element").not.toMatch(/<script/i);
      expect(html, name + " must not emit an event handler").not.toMatch(/\son[a-z]+=/i);
      expect(html, name + " must not emit a javascript: URL").not.toMatch(/javascript:/i);
      expect(html, name + " must not emit a vbscript: URL").not.toMatch(/vbscript:/i);
      expect(html, name + " must not emit a data: URL").not.toMatch(/(?:src|href)\s*=\s*"\s*data:/i);
    }
  });

  it("renders raw HTML through the sanitiser rather than passing it", () => {
    // The sanitiser is what makes an active payload inert. If it were skipped,
    // DOMPurify would not be in the pipeline at all and this would come back
    // verbatim.
    const html = render('<img src=x onerror="alert(1)"> and <script>alert(2)</script>');
    expect(html).not.toContain("onerror");
    expect(html).not.toContain("<script");
  });

  it("removes an executable element, not merely its attributes", () => {
    // MEASURED GAP (see the island's `sweepDangerousMarkup` docstring): a
    // sanitiser in some environments returns a non-leading <script> verbatim, and
    // the pre-island pipeline did too — so this asserts the island's OWN sweep,
    // not the sanitiser's behaviour. The element must be GONE, not emptied: an
    // emptied <script> is still a script node a later stage could re-arm.
    const html = render("before <script>alert(1)</script> after");
    expect(html).not.toMatch(/<script/i);
    expect(html).toContain("before");
    expect(html).toContain("after");
    // The same for an arbitrary element carrying an inline handler.
    const handler = render('<p onclick="alert(1)" onfocus="alert(2)">styled</p>');
    expect(handler).not.toMatch(/\son[a-z]+=/i);
    expect(handler).toContain("styled");
  });

  it("neutralises a dangerous link to an inert span with no href", () => {
    // The face that matters: no anchor at all, so middle-click and "open in new
    // tab" have nothing to read — not merely "the href was rewritten".
    const html = render("[me](javascript:alert(1))");
    expect(html).not.toContain("<a");
    expect(html).toContain("hk-md-link-neutralized");
    expect(html).toContain("me");
  });

  it("keeps a legitimate link and a custom scheme intact", () => {
    const web = render("[docs](https://docs.celestia.world/meta/cla.html)");
    expect(web).toContain('href="https://docs.celestia.world/meta/cla.html"');
    // A custom scheme is the HOST's to adjudicate, so the island must not strip
    // it — only the script-executing ones are the island's business.
    const vscode = render("[open](vscode://file/tmp/x)");
    expect(vscode).toContain("vscode://file/tmp/x");
  });
});

describe("the island's contract shape", () => {
  it("treats an empty string as a legitimate render", () => {
    // An empty document is HTML the guest asked for; the err arm is reserved for
    // failures, or "empty" would be indistinguishable from "broken".
    expect(render("")).toBe("");
  });

  it("is synchronous and returns a string", () => {
    const result = render("# title");
    expect(typeof result).toBe("string");
    // A thenable here would be a WIT contract violation; the adapter would
    // answer err for it, so the module must never produce one.
    expect(typeof (result as unknown as { then?: unknown }).then).toBe("undefined");
  });

  it("refuses a non-string instead of coercing it", () => {
    // `String(undefined)` is "undefined" — a successful render of literal text,
    // which is exactly the silent-wrong-answer this refusal prevents.
    expect(() => render(undefined as unknown as string)).toThrow(/takes a string/);
    expect(() => render(42 as unknown as string)).toThrow(/takes a string/);
  });

  it("refuses to render when the realm has no DOM", () => {
    // FAIL CLOSED: DOMPurify with no document returns its INPUT unchanged, so a
    // render that proceeded here would hand back unsanitised HTML. The island
    // must throw instead, and the adapter reports that message as err.
    const scope = globalThis as unknown as Record<string, unknown>;
    const saved = scope.window;
    try {
      delete scope.window;
      expect(() => render("# x")).toThrow(/no DOM|unsanitised/i);
    } finally {
      scope.window = saved;
    }
  });
});

describe("the URL predicate the renderer and the sweep share", () => {
  it("rejects every script-executing scheme", () => {
    for (const href of [
      "javascript:alert(1)",
      "JaVaScRiPt:alert(1)",
      "  javascript:alert(1)",
      "vbscript:msgbox(1)",
      "data:text/html,<script>alert(1)</script>",
      "file:///etc/passwd",
      "blob:https://app.example/uuid-1",
      "filesystem:https://app.example/temporary/x",
      "java\tscript:alert(1)",
      "java\nscript:alert(1)",
    ]) {
      expect(isDangerousUrl(href), href).toBe(true);
    }
  });

  it("keeps http(s), mail, relative and custom schemes", () => {
    for (const href of [
      "https://docs.celestia.world/x",
      "mailto:security@celestia.world",
      "tel:+8610000000000",
      "cla.md",
      "#section",
      "vscode://file/x",
      "zoommtg://zoom.us/join?confno=1",
    ]) {
      expect(isDangerousUrl(href), href).toBe(false);
    }
  });
});

describe("the fence-language whitelist", () => {
  it("accepts the tags a fence really carries", () => {
    for (const lang of ["rust", "ts", "c++", "c#", "objective-c", "json5", "node.v2"]) {
      expect(isSafeFenceLanguage(lang), lang).toBe(true);
    }
  });

  it("rejects interpolation-shaped tags", () => {
    for (const lang of ['<script>alert(1)</script>', '" onload="alert(1)', "<img src=x>", "a b", "a=b", ""]) {
      expect(isSafeFenceLanguage(lang), lang).toBe(false);
    }
    expect(isSafeFenceLanguage("a".repeat(33))).toBe(false);
    expect(isSafeFenceLanguage("a".repeat(32))).toBe(true);
  });
});

describe("the host engines the island reads off the realm", () => {
  it("renders a mermaid fence as a carrier only when an engine is installed", () => {
    const fence = "\u0060\u0060\u0060";
    const source = ["# Doc", "", fence + "mermaid", "graph TD", fence, "", "tail"].join("\n");
    const scope = globalThis as unknown as Record<string, unknown>;
    try {
      // No engine: the ordinary code block, the exact economy the hljs
      // convention gives syntax highlighting.
      delete scope[MERMAID_ENGINE_GLOBAL];
      const plain = render(source);
      expect(plain).toContain("hk-md-code-wrap");
      expect(plain).not.toContain("hk-md-mermaid-src");

      // With an engine: the carrier block a renderer swaps for a mounted diagram.
      scope[MERMAID_ENGINE_GLOBAL] = { parse: () => ({}) };
      const carried = render(source);
      expect(carried).toContain("hk-md-mermaid-src");
      expect(carried).toContain('data-mermaid="pending"');
    } finally {
      delete scope[MERMAID_ENGINE_GLOBAL];
    }
  });

  it("does not import hikari's mermaid engine, it reads the shared global", () => {
    // The name is the contract with packages/vue/src/mermaid/engine.ts. Pinned
    // here as a literal so renaming one side without the other reds, rather than
    // silently disabling every mermaid fence.
    expect(MERMAID_ENGINE_GLOBAL).toBe("hkMermaidParser");
  });
});