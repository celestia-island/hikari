// AI-generated: developed with the DeepSeek Harness agent (model DeepSeek V4.1 Flash); human-directed.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp, h } from "vue";

import HkCodeHighlight from "./HkCodeHighlight";
import * as useHighlightModule from "../composables/useHighlight";
import { useToast } from "../runtime/useToast";

/**
 * HkCodeHighlight — the DOM contract of the code card, pinned against the
 * Rust half (`packages/components/src/production/code_highlight.rs`): the same
 * root class and `data-*` flags, the same two header clusters, the same
 * gutter and `pre > code` body, the same copy control and the same
 * already-highlighted-markup escape hatch.
 *
 * The mutation ids this file cites are tabulated in the PR body.
 */

const mounts: Array<{ app: ReturnType<typeof createApp>; container: HTMLElement }> = [];

function mount(node: ReturnType<typeof h>) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp({ render: () => node });
  app.mount(container);
  mounts.push({ app, container });
  return container;
}

/** The first element matching `selector`, or a failure that names it — a
 *  missing node is an assertion failure, not a silent `null`. */
function el<T extends HTMLElement = HTMLElement>(root: ParentNode, selector: string): T {
  const found = root.querySelector<T>(selector);
  if (!found) throw new Error(`missing element: ${selector}`);
  return found;
}

function els<T extends HTMLElement = HTMLElement>(root: ParentNode, selector: string): T[] {
  return [...root.querySelectorAll<T>(selector)];
}

afterEach(() => {
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
  useToast().toasts.splice(0);
});

// `navigator.clipboard` is absent under happy-dom — install a controllable
// stub and restore whatever was there before.
let writeText: ReturnType<typeof vi.fn>;
const originalClipboard = navigator.clipboard;

beforeEach(() => {
  writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", {
    value: { writeText },
    configurable: true,
  });
});

afterEach(() => {
  Object.defineProperty(navigator, "clipboard", {
    value: originalClipboard,
    configurable: true,
  });
  vi.restoreAllMocks();
});

const SOURCE = "fn main() {\n    println!(\"hi\");\n}";

/** Flush the clipboard hub's promise chain (see HkCopyBadge.test.tsx). */
async function settled() {
  for (let i = 0; i < 10; i++) await Promise.resolve();
}

describe("HkCodeHighlight", () => {
  it("renders the default card: framed TokyoNight root, header, gutter and code body", () => {
    const c = mount(h(HkCodeHighlight, { language: "rust", code: SOURCE }));
    const root = el(c, ".hk-code-highlight");
    // The default is the Rust half's default: framed and TokyoNight.
    // MUT:copy-control-removed — deleting the copy branch reds the two
    // copy assertions below, because the default face renders the text button.
    expect(root.getAttribute("data-framed")).toBe("true");
    expect(root.getAttribute("data-palette")).toBe("tokyonight");
    expect(root.className).toBe("hk-code-highlight");

    const header = el(c, ".hk-code-highlight-header");
    const label = el(header, ".hk-code-highlight-language");
    expect(label.className).toContain("hk-code-highlight-label");
    expect(label.textContent).toBe("rust");

    // The gutter numbers the source line for line.
    const cells = els(c, ".hk-code-highlight-line-number");
    expect(cells.map((cell) => cell.textContent)).toEqual(["1", "2", "3"]);
    expect(c.querySelector(".hk-code-highlight-line-numbers")).not.toBeNull();

    // `pre.hk-code-highlight-code > code.language-<lang>` carries the source
    // as TEXT — the defect the Rust half shipped once put it in an attribute.
    const pre = el(c, "pre.hk-code-highlight-code");
    const code = el(pre, "code");
    expect(code.className).toBe("language-rust");
    expect(code.textContent).toBe(SOURCE);

    // The default copy face is the text button (Rust `copy_as_icon: false`).
    const copy = el<HTMLButtonElement>(header, ".hk-code-highlight-copy");
    expect(copy.tagName).toBe("BUTTON");
    expect(copy.getAttribute("type")).toBe("button");
    expect(copy.textContent).toBe("Copy");
    expect(copy.getAttribute("aria-label")).toBe("Copy");
    // …and the icon face is not rendered at the same time.
    expect(header.querySelector(".hk-icon-button")).toBeNull();
  });

  it("label wins over the language token but the language class stays", () => {
    const c = mount(
      h(HkCodeHighlight, { language: "rs", label: "src/main.rs", code: "fn main() {}" }),
    );
    expect(el(c, ".hk-code-highlight-language").textContent).toBe("src/main.rs");
    // `language` still reaches the code element: the label and the highlighter
    // key are independent roles on both halves.
    expect(el(c, "code").className).toBe("language-rs");
  });

  it("counts gutter cells the way the Rust half's str::lines() does", () => {
    // A trailing newline ends the last line instead of opening an empty one.
    // MUT:gutter-trailing-newline — dropping the trailing-empty pop reds the
    // first assertion with 2 cells.
    const c = mount(h(HkCodeHighlight, { language: "rust", code: "a\n" }));
    expect(els(c, ".hk-code-highlight-line-number")).toHaveLength(1);
    const empty = mount(h(HkCodeHighlight, { language: "rust", code: "" }));
    expect(els(empty, ".hk-code-highlight-line-number")).toHaveLength(0);
  });

  it("the copy control writes the source through the shared clipboard path and toasts", async () => {
    const c = mount(h(HkCodeHighlight, { language: "rust", code: SOURCE }));
    el<HTMLButtonElement>(c, ".hk-code-highlight-copy").click();
    await settled();

    // The payload is the SOURCE, not the rendered/highlighted markup.
    // MUT:copy-payload — copying `codeHtml` (or the code element's innerHTML)
    // instead reds this assertion.
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText).toHaveBeenCalledWith(SOURCE);
    // The result toast is the family's shared one, not a card-local surface.
    const success = useToast().toasts.find((toast) => toast.type === "success");
    expect(success?.messages.some((message) => message.text === "Copied")).toBe(true);
  });

  it("copyable=false removes the copy control", () => {
    const c = mount(h(HkCodeHighlight, { language: "rust", code: SOURCE, copyable: false }));
    expect(c.querySelector(".hk-code-highlight-copy")).toBeNull();
    expect(c.querySelector("button")).toBeNull();
    // The header itself stays: only the card's own control is optional.
    expect(c.querySelector(".hk-code-highlight-header")).not.toBeNull();
  });

  it("the icon face is the family ghost HkIconButton at the requested step", async () => {
    const c = mount(
      h(HkCodeHighlight, {
        language: "bash",
        code: SOURCE,
        copyAsIcon: true,
        copyIconSize: 32,
      }),
    );
    const copy = el<HTMLButtonElement>(c, "button.hk-icon-button");
    expect(copy.classList.contains("hk-icon-button-ghost")).toBe(true);
    expect(copy.classList.contains("hk-icon-button-32")).toBe(true);
    // The accessible name is the family's clipboard key, and the glyph is the
    // family's icon box (one glyph, like every other icon control).
    expect(copy.getAttribute("aria-label")).toBe("Click to copy");
    expect(copy.getAttribute("title")).toBe("Click to copy");
    expect(copy.querySelectorAll(".hk-icon-button-icon svg")).toHaveLength(1);
    copy.click();
    await settled();
    expect(writeText).toHaveBeenCalledWith(SOURCE);
  });

  it("showHeader=false drops the whole header, host actions included", () => {
    const c = mount(
      h(
        HkCodeHighlight,
        { language: "rust", code: SOURCE, showHeader: false },
        { actions: () => h("button", { class: "host-action" }, "Raw") },
      ),
    );
    // `actions` and the copy control are header-scoped, so closing the header
    // takes them with it (the Rust half documents the same contract).
    expect(c.querySelector(".hk-code-highlight-header")).toBeNull();
    expect(c.querySelector(".hk-code-highlight-actions")).toBeNull();
    expect(c.querySelector(".host-action")).toBeNull();
    expect(c.querySelector(".hk-code-highlight-copy")).toBeNull();
    // The body and the gutter are not header-scoped and stay.
    expect(c.querySelector(".hk-code-highlight-code")).not.toBeNull();
    expect(els(c, ".hk-code-highlight-line-number")).toHaveLength(3);
  });

  it("framed=false and wrap=true write the root flags", () => {
    const c = mount(h(HkCodeHighlight, { language: "rust", code: SOURCE, framed: false }));
    const root = el(c, ".hk-code-highlight");
    expect(root.getAttribute("data-framed")).toBe("false");

    // The wrap flag lands the modifier class the shared sheet scopes its
    // soft-wrap rule under.
    // MUT:wrap-class-vue — dropping the class push reds the assertion below,
    // and the styles test's wrap case reds with it.
    const wrapped = mount(h(HkCodeHighlight, { language: "rust", code: SOURCE, wrap: true }));
    const wrappedRoot = el(wrapped, ".hk-code-highlight");
    expect(wrappedRoot.classList.contains("hk-code-highlight-wrap")).toBe(true);
    // The plain card above carries no wrap modifier.
    expect(root.classList.contains("hk-code-highlight-wrap")).toBe(false);
  });

  it("codeHtml wins over code, and the copy payload stays the source", async () => {
    const c = mount(
      h(HkCodeHighlight, {
        language: "rust",
        code: SOURCE,
        codeHtml: '<span class="tok-kw">fn</span> <span class="tok-fn">main</span>',
      }),
    );
    const code = el(c, "code");
    expect(el(code, ".tok-kw").textContent).toBe("fn");
    expect(el(code, ".tok-fn").textContent).toBe("main");
    // The plain source did not sneak in beside the markup.
    expect(code.textContent).toBe("fn main");
    // The copy control still writes the PLAIN source, not the markup.
    el<HTMLButtonElement>(c, ".hk-code-highlight-copy").click();
    await settled();
    expect(writeText).toHaveBeenCalledWith(SOURCE);
  });

  it("highlights through the package highlighter only when a language is set", () => {
    const spy = vi
      .spyOn(useHighlightModule, "highlight")
      .mockReturnValue('<span class="tok-fn">main</span>');
    const c = mount(h(HkCodeHighlight, { language: "rust", code: "main()" }));
    expect(spy).toHaveBeenCalledWith("main()", "rust");
    expect(el(c, "code .tok-fn").textContent).toBe("main");
  });

  it("renders source text without a language as text, not as markup", () => {
    // No language means no highlighter run, and the source never becomes an
    // HTML door: a literal tag in the code stays literal text.
    // MUT:html-door — routing the no-language branch through v-html reds the
    // element assertion below (the <b> would be a real element).
    const c = mount(h(HkCodeHighlight, { code: "<b>not markup</b>" }));
    const code = el(c, "code");
    expect(code.textContent).toBe("<b>not markup</b>");
    expect(code.querySelector("b")).toBeNull();
    // An empty `language` still writes the (empty) language class, like the
    // Rust half's `format!("language-{}", language)`.
    expect(code.className).toBe("language-");
  });

  it("host slots render in their clusters, actions before the copy control", () => {
    const c = mount(
      h(HkCodeHighlight, { language: "rust", code: SOURCE }, {
        labelExtra: () => h("span", { class: "host-extra" }, "readonly"),
        actions: () => h("button", { class: "host-action" }, "Raw"),
      }),
    );
    const label = el(c, ".hk-code-highlight-language");
    expect(el(label, ".host-extra").textContent).toBe("readonly");
    const cluster = el(c, ".hk-code-highlight-actions");
    const order = [...cluster.children].map((child) =>
      child.classList.contains("host-action")
        ? "action"
        : child.classList.contains("hk-code-highlight-copy")
          ? "copy"
          : "other",
    );
    expect(order).toEqual(["action", "copy"]);
  });

  it("host class, style and the maxHeight cap land where the contract says", () => {
    const c = mount(
      h(HkCodeHighlight, {
        language: "rust",
        code: SOURCE,
        class: "host-card",
        style: "margin-top: 8px;",
        maxHeight: "10rem",
      }),
    );
    const root = el(c, ".hk-code-highlight");
    // The host class rides the root after the card classes.
    expect(root.className).toBe("hk-code-highlight host-card");
    // The host style rides the ROOT; the cap belongs to the content box.
    expect(root.style.marginTop).toBe("8px");
    const content = el(c, ".hk-code-highlight-content");
    expect(content.style.maxHeight).toBe("10rem");
    // …and the cap is the ONLY inline style. The content box's vertical
    // scroller and its hidden native bar are authored in the sheet, which is
    // the surface the native-scrollbar contract reads; an inline `overflow-y`
    // would paint a platform bar no source scan can see.
    // MUT:content-overflow-inline-vue — restoring `overflow-y: auto` to this
    // attribute reds the assertions below.
    expect(content.style.overflowY).toBe("");
    expect(content.getAttribute("style")?.includes("overflow-y")).toBe(false);
  });
});
