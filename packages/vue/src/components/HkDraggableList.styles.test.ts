import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { compile } from "sass";
import { describe, expect, it } from "vitest";

/**
 * Sheet contract for the locked-row handle lane (DOM twin:
 * HkDraggableList.test.tsx).
 *
 * - a locked row HIDES its grip but keeps the 20px lane reserved
 *   (`visibility: hidden` under [data-hidden]) — mixed lists keep the
 *   grip column aligned;
 * - a list whose every row is locked (root [data-all-locked]) can never
 *   reorder, so the lane collapses outright (`display: none`) instead of
 *   reserving an empty gutter that reads as "missing grips" (user report
 *   2026-10-11 on chest's 2FA factors list).
 *
 * Assertions run on the COMPILED sheet, not the source text, so a
 * declaration cannot hide behind SCSS nesting, and comments are stripped
 * first so a commented-out guard cannot keep a hollow test green.
 */
const componentDir = resolve(dirname(fileURLToPath(import.meta.url)));

function listCss(): string {
  const file = resolve(componentDir, "HkDraggableList.scss");
  return compile(file, { style: "expanded", loadPaths: [componentDir] }).css.replace(
    /\/\*[\s\S]*?\*\//g,
    "",
  );
}

function ruleBody(css: string, selector: string): string | null {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = css.match(new RegExp(`${escaped}\\s*\\{([^}]*)\\}`));
  return m ? m[1]! : null;
}

/** Every rule whose SELECTOR names the locked state, as { selector, body }.
 *
 *  The selector is the rule's own text BEFORE the first `{`, so the scan
 *  covers every spelling the compiler can emit — `[data-locked]`,
 *  `[data-locked=true]` (sass expanded output drops the attribute quotes —
 *  the house spelling elsewhere in this repo), a suffixed variant like
 *  `[data-locked]:hover`, and an ancestor combination such as
 *  `.hk-draggable-list[data-all-locked] .hk-draggable-list-item`. A lookup
 *  keyed on ONE literal spelling — or a `ruleBody` call free to fall back
 *  to "" when nothing matches — is blind to all the others: exactly how an
 *  earlier version of this pin stayed green while the sheet dimmed the
 *  locked state (review rv2022-mut, M6/M7/M14).
 *
 *  EVERY COMPARISON IS CASE-INSENSITIVE because CSS and HTML are: an
 *  attribute NAME (`[DATA-LOCKED]`) and a property name (`OPACITY: 0.65`)
 *  both take effect in the browser whatever their case, and sass passes the
 *  author's case straight through to the compiled sheet. A case-sensitive
 *  scan would therefore sit green over a genuinely dimmed row (review
 *  rv2022d-mut, B3/B7). Bodies are compared as DECLARATIONS by `dims` below,
 *  not by substring (review f22-adv).
 *
 *  `data-dragging` is deliberately NOT matched: the press cue of a live
 *  drag is allowed to dim.
 *
 *  A `data-locked` occurrence inside an odd number of `:not(...)` frames
 *  names the UNLOCKED state (`.hk-draggable-list-item:not([data-locked])`),
 *  so it is not collected; `namesLocked` counts balanced `:not(...)` frames
 *  and keeps only affirmative occurrences (review f22-adv).
 */
function namesLocked(selector: string): boolean {
  // Quoted attribute VALUES are text, not structure: a `:not(` or a marker
  // inside quotes must not flip the negation parity or collect a rule, and
  // the marker is matched in attribute-NAME position only (`[data-locked…`,
  // with a name boundary so `data-locked-by` does not count). Sass drops the
  // quotes of identifier-like values, so `[data-x="data-locked"]` arrives as
  // `[data-x=data-locked]` — anchored matching keeps that a value, not a name
  // (review i2022-adv S3).
  // MUT: marker-name-boundary — `[data-locked-by]` is not collected (green)
  // while a real marker still is (red).
  const bare = selector.replace(/"[^"]*"|'[^']*'/g, "");
  const frames: boolean[] = [];
  let negated = 0;
  for (const tok of bare.matchAll(/:not\(|[()]|\[\s*data-(?:all-)?locked(?![\w-])/gi)) {
    const text = tok[0].toLowerCase();
    if (text === ":not(") {
      frames.push(true);
      negated += 1;
    } else if (text === "(") {
      frames.push(false);
    } else if (text === ")") {
      if (frames.pop() === true) negated -= 1;
    } else if (negated % 2 === 0) {
      return true;
    }
  }
  return false;
}

function lockedRules(css: string): { selector: string; body: string }[] {
  const rules: { selector: string; body: string }[] = [];
  for (const m of css.matchAll(/([^{}]*)\{([^{}]*)\}/g)) {
    const selector = (m[1] ?? "").trim();
    if (!namesLocked(selector)) continue;
    rules.push({ selector, body: m[2] ?? "" });
  }
  return rules;
}

/** Whether a compiled rule body declares a DIMMING `opacity`.
 *
 *  Declarations, not substrings: `transition: opacity 150ms ease` names the
 *  property without dimming anything, so a `body.includes("opacity")`
 *  search rejected it wrongly. The value matters too — `opacity: 1` (or
 *  `1.0`, or `100%`) is the most literal full-ink reset a sheet can write,
 *  and CSS clamps anything at or above full opacity to opaque, so only a
 *  value that does NOT provably render fully opaque counts as dim (a
 *  `var(...)` / `calc(...)` value included: unprovable is not safe; when the
 *  compiler folds such an expression to a literal, the folded literal is the
 *  value judged here). (review f22-adv, i2022-adv S3)
 *  MUT: opacity-value-unprovable — `opacity: 0.999` / `var(...)` reds the pin;
 *  `opacity: 1` and a folded `calc(1)` stay green. */
function dims(body: string): boolean {
  for (const m of body.matchAll(/(?:^|;)\s*opacity\s*:\s*([^;]*)/gi)) {
    const raw = (m[1] ?? "").replace(/!important\s*$/i, "").trim();
    const full = raw.endsWith("%") ? Number.parseFloat(raw) >= 100 : Number.parseFloat(raw) >= 1;
    if (!full) return true;
  }
  return false;
}

describe("HkDraggableList handle-lane sheet", () => {
  const css = listCss();

  it("compiles", () => {
    expect(css.length).toBeGreaterThan(0);
    // Sanity anchors so a renamed file cannot hollow this guard.
    expect(css).toContain(".hk-draggable-list-item");
    expect(css).toContain(".hk-draggable-list-handle");
  });

  it("keeps a locked row's lane reserved — hidden, not removed", () => {
    const body = ruleBody(css, ".hk-draggable-list-handle[data-hidden]");
    expect(body, "the [data-hidden] rule must exist").not.toBeNull();
    expect(body).toContain("visibility: hidden");
    expect(body).not.toContain("display: none");
  });

  it("collapses the lane entirely when every row is locked", () => {
    const body = ruleBody(
      css,
      ".hk-draggable-list[data-all-locked] .hk-draggable-list-handle",
    );
    expect(body, "the [data-all-locked] collapse rule must exist").not.toBeNull();
    expect(body).toContain("display: none");
  });
});

describe("HkDraggableList content-lane fill sheet", () => {
  const css = listCss();

  it("stretches a single-root row across the lane", () => {
    const body = ruleBody(css, ".hk-draggable-list-content > :only-child");
    expect(body, "the :only-child fill rule must exist").not.toBeNull();
    expect(body).toContain("flex: 1");
    expect(body).toContain("min-width: 0");
  });

  // The fill must stay keyed on :only-child: fragment rows (several
  // siblings sharing the lane) are host-owned layout and must not match.
  it("never stretches fragment rows — the rule keys on :only-child alone", () => {
    const fillRules = css.match(/\.hk-draggable-list-content\s*>\s*[^{]+\{/g) ?? [];
    expect(fillRules.length).toBe(1);
    expect(fillRules[0]).toContain(":only-child");
  });
});

describe("HkDraggableList actions-lane sheet", () => {
  const css = listCss();

  it("keeps the actions lane fixed at its natural width", () => {
    const body = ruleBody(css, ".hk-draggable-list-actions");
    expect(body, "the actions-lane rule must exist").not.toBeNull();
    expect(body).toContain("display: flex");
    expect(body).toContain("align-items: center");
    expect(body).toContain("flex-shrink: 0");
    // Multiple host buttons in one lane need the lane's own gap so they
    // never fuse into one cluster against the row edge.
    expect(body).toContain("gap: var(--space-8, 0.5rem)");
    // Exactly one declaration: a SECOND `gap:` appended after this one
    // would win the cascade while the pinned string stayed present
    // (round-2 review; same shape as HkDockBar's single-declaration pin).
    expect((body ?? "").match(/(?:^|[;{\s])gap\s*:/g) ?? []).toHaveLength(1);
  });

  // The right-edge pinning is STRUCTURAL, not a margin patch: the item
  // row is a flex row and the content lane keeps flex: 1, so the lane
  // needs nothing beyond shrink-resistance. A margin-left: auto here
  // would paper over a future content-lane regression instead of
  // letting the fill sheet fail loudly — pin by ownership, not by patch.
  it("pins by the content lane's flex: 1, not a margin patch", () => {
    const body = ruleBody(css, ".hk-draggable-list-actions");
    expect(body).not.toContain("margin-left: auto");
    const content = ruleBody(css, ".hk-draggable-list-content");
    expect(content).toContain("flex: 1");
  });
});

describe("HkDraggableList horizontal-axis sheet", () => {
  /** axis="horizontal" (DOM twin: the horizontal-axis cases in
   *  HkDraggableList.test.tsx) lays the SAME list as one never-wrapping
   *  row. Only geometry changes: the drop line moves to the item's
   *  leading/trailing edge — the horizontal twin of the top/bottom inset
   *  — and the items become shrinkable so the single line always holds. */
  const css = listCss();

  // ruleBody selectors are written in the COMPILED form: sass expanded
  // output drops attribute-value quotes ([data-axis=horizontal]).

  it("lays the horizontal list out as one never-wrapping row", () => {
    const body = ruleBody(css, ".hk-draggable-list[data-axis=horizontal]");
    expect(body, "the horizontal-axis layout rule must exist").not.toBeNull();
    expect(body).toContain("flex-direction: row");
    expect(body).toContain("flex-wrap: nowrap");
  });

  it("lets an over-full row shrink its items so the one line holds", () => {
    const body = ruleBody(
      css,
      ".hk-draggable-list[data-axis=horizontal] .hk-draggable-list-item",
    );
    expect(body, "the horizontal item rule must exist").not.toBeNull();
    expect(body).toContain("min-width: 0");
  });

  it("marks the drop edge on the leading/trailing side, not top/bottom", () => {
    const before = ruleBody(
      css,
      ".hk-draggable-list[data-axis=horizontal] .hk-draggable-list-item[data-placeholder=before]",
    );
    expect(before, "the horizontal before rule must exist").not.toBeNull();
    expect(before).toContain("inset 2px 0 0 0");
    expect(before).not.toContain("inset 0 2px");
    expect(before).not.toContain("inset 0 -2px");

    const after = ruleBody(
      css,
      ".hk-draggable-list[data-axis=horizontal] .hk-draggable-list-item[data-placeholder=after]",
    );
    expect(after, "the horizontal after rule must exist").not.toBeNull();
    expect(after).toContain("inset -2px 0 0 0");
    expect(after).not.toContain("inset 0 2px");
    expect(after).not.toContain("inset 0 -2px");
  });

  it("keeps the vertical drop edges on top/bottom for the default axis", () => {
    // First source match = the plain vertical rule (the horizontal twin
    // comes later and under a descendant selector); its body must carry
    // the top/bottom inset and never the horizontal one.
    const before = ruleBody(css, ".hk-draggable-list-item[data-placeholder=before]");
    expect(before, "the vertical before rule must exist").not.toBeNull();
    expect(before).toContain("inset 0 2px 0 0");
    expect(before).not.toContain("inset 2px 0 0 0");

    const after = ruleBody(css, ".hk-draggable-list-item[data-placeholder=after]");
    expect(after, "the vertical after rule must exist").not.toBeNull();
    expect(after).toContain("inset 0 -2px 0 0");
    expect(after).not.toContain("inset -2px 0 0 0");
  });
});

describe("HkDraggableList locked-row ink sheet", () => {
  const css = listCss();

  /** A locked row is a normal row, not a disabled control: the user circled
   *  the greyed locked rows in chest's edit-workspace dialog (members and
   *  sources) — "all cards like this should not be greyed out". The veil
   *  came from an opacity: 0.65 declaration on the [data-locked] state; the
   *  locked grip-lane contract above is untouched (the row still hides its
   *  handle via [data-hidden] and the root still carries [data-all-locked]).
   *
   *  Why this cannot hold by itself: nothing else in the sheet forbids a
   *  future edit from re-adding a dim declaration to the locked state, and
   *  a renamed row class would drop the rule without failing the negative
   *  check — so the base row rule is asserted as the positive control.
   *
   *  The sweep is per RULE, keyed on the selector naming `data-locked`,
   *  not on one literal spelling of it: `[data-locked=true]` (sass expanded
   *  output drops the quotes), a suffixed `[data-locked]:hover`, and an
   *  ancestor combination like `.hk-draggable-list[data-all-locked] &` all
   *  land in the same list. Keying on the bare spelling left a dim in any
   *  of those shapes invisible (review rv2022-mut, M6/M7/M14).
   *  MUT:locked-row-dim-restored (opacity: 0.65 under [data-locked]) */
  it("never dims a locked row — and keeps the base row rule it hangs off", () => {
    const base = ruleBody(css, ".hk-draggable-list-item");
    expect(base, "the base row rule must exist").not.toBeNull();
    expect(base).toContain("display: flex");

    const locked = lockedRules(css);
    // Non-vacuity: this sheet DOES key rules on the locked marker (the
    // [data-all-locked] lane collapse), so an empty sweep means the scan
    // broke, not that the sheet is clean.
    expect(locked.length, "the sweep must see the sheet's locked-state rules").toBeGreaterThan(0);

    for (const rule of locked) {
      expect(
        dims(rule.body),
        `locked-state rule ${rule.selector} must not dim: an opacity declaration must stay fully opaque (1 or 100%)`,
      ).toBe(false);
    }
  });
});
