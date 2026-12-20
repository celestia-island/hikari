// AI-generated: DeepSeek Flash via DeepSeek Harness (SySL-1.0 section 2.3);
// human-directed and reviewed.
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { compile } from "sass";
import { afterEach, describe, expect, it } from "vitest";
import { createApp, h } from "vue";

import HkInput from "./HkInput";

/**
 * Compiled-stylesheet guard for the input shell's compact size step.
 *
 * `size="sm"` renders `hk-input-box-sm`. Until this change NO sheet in
 * either form carried a rule for that modifier — the docs promise the three
 * steps "set the box height, the padding and the font size together"
 * (docs/en/components/input.md:35), while every field, compact or not, drew
 * at the base 2.5rem stock (HkInput.scss:31). The render was the only half
 * that existed.
 *
 * MUT:size-sm-height — widening `.hk-input-box-sm` back to the base 2.5rem,
 * or dropping the rule, reddens "the compact step is shorter than the
 * stock".
 * MUT:size-sm-type-step — dropping the element's font-size line reddens
 * "the compact step carries the dense-row padding and type step".
 * MUT:size-sm-emitted-class — renaming the emitted modifier in HkInput.tsx
 * reddens "what the render emits is what the sheet styles".
 *
 * The cases run against COMPILED css (sass), so a commented-out declaration
 * or an unreachable selector satisfies nothing here.
 */

const componentDir = resolve(dirname(fileURLToPath(import.meta.url)));
const css = compile(resolve(componentDir, "HkInput.scss")).css;
const flat = css.replace(/\n/g, " ");

/** Body of the first rule whose selector equals `selector` exactly, with
 *  comments removed: a commented-out declaration is NOT a declaration. */
function ruleBody(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = flat.match(new RegExp(`(?:^|\\n| )${escaped}\\s*\\{([^}]*)\\}`));
  expect(match, `rule ${selector} must exist in the compiled sheet`).toBeTruthy();
  return match![1].replace(/\/\*[\s\S]*?\*\//g, " ");
}

function declaration(body: string, property: string): string | null {
  const hits = [...body.matchAll(new RegExp(`(?<![-\\w])${property}\\s*:\\s*([^;]+);`, "g"))];
  return hits.length ? hits[hits.length - 1][1].trim() : null;
}

const mounts: Array<{ app: ReturnType<typeof createApp>; container: HTMLElement }> = [];

function mountBoxClass(size: "sm" | "md" | "lg"): string {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp({
    render: () => h(HkInput, { size, placeholder: "Short name" }),
  });
  app.mount(container);
  mounts.push({ app, container });
  return container.querySelector(".hk-input-box")!.className;
}

afterEach(() => {
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
  document.body.innerHTML = "";
});

describe("HkInput compact size step (compiled stylesheet)", () => {
  it("the compact step is shorter than the default stock", () => {
    const stock = declaration(ruleBody(".hk-input-box"), "min-height");
    expect(stock).toBe("2.5rem");
    const compact = declaration(ruleBody(".hk-input-box-sm"), "min-height");
    expect(compact).toBe("2rem");
    // Recompute the reduction from the two source values instead of
    // restating a pixel figure: the step has to go DOWN, not just differ.
    expect(parseFloat(compact!)).toBeLessThan(parseFloat(stock!));
  });

  it("the compact step carries the dense-row padding and type step", () => {
    expect(declaration(ruleBody(".hk-input-box-sm"), "padding-block")).toBe("var(--space-4)");
    const element = ruleBody(".hk-input-box-sm .hk-input-element:not(.hk-input-textarea)");
    expect(declaration(element, "font-size")).toBe("var(--text-sm)");
    expect(declaration(element, "padding-block")).toBe("var(--space-4)");
    // The affix and the marquee overlay ride the same line as the handle:
    // they take the element's type step, not the base one.
    expect(declaration(ruleBody(".hk-input-box-sm .hk-input-affix"), "font-size")).toBe(
      "var(--text-sm)",
    );
    expect(declaration(ruleBody(".hk-input-box-sm .hk-placeholder-marquee"), "font-size")).toBe(
      "var(--text-sm)",
    );
  });

  it("what the render emits is what the sheet styles", () => {
    const classes = mountBoxClass("sm").split(/\s+/);
    expect(classes).toContain("hk-input-box-sm");
    const modifier = classes.find((c) => c.startsWith("hk-input-box-"));
    expect(modifier).toBe("hk-input-box-sm");
    expect(declaration(ruleBody(`.${modifier}`), "min-height")).toBe("2rem");
  });
});
