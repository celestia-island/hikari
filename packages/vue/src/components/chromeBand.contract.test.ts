import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Static pins for the chrome-band layer contract (field reports
 * 2026-11-12: opening the chest settings window or the display/tray
 * window dimmed and deadened the ENTIRE drag row under the HkModal
 * veil — the drag region stopped dragging, the gear and the caption
 * cluster went unclickable — because the host-drawn band carried no
 * layer claim while every floating layer paints inside the overlay
 * root). happy-dom has no layout engine, so — windowControlsEdgeInset
 * -style — these read the declarations themselves; reverting any
 * pinned value keeps the rest of the suite green, so each pin below
 * is the only red-if-broken evidence for its contract. A deliberate
 * rewrite is expected to update them.
 *
 * The contract: a host caption band (a drag-region row hosting
 * HkWindowControls — the chest chat face and login strip; the console
 * face through the HkAdminHeader chrome mode) adds .hk-chrome-band and
 * occupies the titlebar layer, the SAME layer HkTitleBar sits on. The
 * overlay-root statement of the global order is the design source:
 * content chrome < floating layers < error landing < window titlebar.
 *
 * Pinned here:
 *   1. the layer ladder still ends titlebar ABOVE every floating band
 *      (overlay-root < error < titlebar — the ascending order the
 *      claim depends on);
 *   2. HkTitleBar claims that layer (the reference caption — if the
 *      layer moves, the band claim moves with it);
 *   3. .hk-chrome-band carries the WEAK relative default (plain
 *      in-flow bands get a position so the z bites; a fixed/sticky
 *      host declaration must out-rank it);
 *   4. .hk-chrome-band.hk-chrome-band carries the STRONG titlebar z
 *      (doubled class: (0,2,0) beats every single-class band z
 *      regardless of sheet load order);
 *   5. HkAdminHeader hangs the band class from the chrome prop (the
 *      in-library caption);
 *   6. HkWindowControls names the class (its doc is where hosts read
 *      the contract — keep the prose home in sync);
 *   7. the GEOMETRY leg exists: both HkModal fixed plates read
 *      --hk-chrome-band-inset on their top edge (the stacking-proof
 *      fallback for hosts whose wrappers trap the band), and so does
 *      every OTHER windowed veil the library ships — the drawer's
 *      overlay and its left/right/top panels, the loading veil, and the
 *      mobile sheet scrims of the popover and the select panel (2026-11-12
 *      extension: the modal got the leg first; a drawer or a blocking
 *      veil covering the caption row again would be the same field
 *      report with a different component).
 */

const here = dirname(fileURLToPath(import.meta.url));

const scale = readFileSync(join(here, "..", "scale.scss"), "utf8");
const adminTokens = readFileSync(join(here, "..", "styles", "admin-tokens.scss"), "utf8");
const adminHeader = readFileSync(join(here, "HkAdminHeader.tsx"), "utf8");
const titleBarScss = readFileSync(join(here, "HkTitleBar.scss"), "utf8");
const windowControls = readFileSync(join(here, "HkWindowControls.tsx"), "utf8");
const modalScss = readFileSync(join(here, "HkModal.scss"), "utf8");
const drawerScss = readFileSync(join(here, "HkDrawer.scss"), "utf8");
const veilScss = readFileSync(join(here, "HkLoadingVeil.scss"), "utf8");
const selectScss = readFileSync(join(here, "HkSelect.scss"), "utf8");
const popoverScss = readFileSync(join(here, "HkPopover.scss"), "utf8");
const titleBarTsx = readFileSync(join(here, "HkTitleBar.tsx"), "utf8");
const tooltipBridge = readFileSync(join(here, "..", "runtime", "tooltipBridge.ts"), "utf8");
const popupBounds = readFileSync(join(here, "..", "runtime", "popupBounds.ts"), "utf8");
const popoverTsx = readFileSync(join(here, "HkPopover.tsx"), "utf8");
const selectPanelTsx = readFileSync(join(here, "HkSelectPanel.tsx"), "utf8");
const bellTsx = readFileSync(join(here, "HkNotificationBell.tsx"), "utf8");
const tooltipTsx = readFileSync(join(here, "HkTooltip.tsx"), "utf8");
const filterTriggerTsx = readFileSync(join(here, "HkFilterTrigger.tsx"), "utf8");
const topRootTs = readFileSync(join(here, "..", "overlay", "topRoot.ts"), "utf8");

/** The numeric value a root z-token declaration carries, or null. */
function rootTokenZ(source: string, token: string): number | null {
  const m = new RegExp(token + "\\s*:\\s*(\\d+)").exec(source);
  return m ? Number(m[1]) : null;
}

/** Brace depth of the code at a character index (0 = top level). */
function braceDepthAt(code: string, at: number): number {
  let depth = 0;
  for (let i = 0; i < at; i += 1) {
    if (code[i] === "{") depth += 1;
    else if (code[i] === "}") depth -= 1;
  }
  return depth;
}

/** Declarations of every rule whose prelude IS the selector given
 *  (whole-prelude match, comments stripped), with whether it sits
 *  inside an at-block. */
function allRuleDeclarations(
  source: string,
  selector: string,
): Array<{ nested: boolean; decls: Array<[string, string]> }> {
  // HkModal.scss carries // line comments INSIDE rule bodies (and a
  // comment colon would glue itself onto the next declaration, losing
  // both) — strip line comments too; no url() in the sheet, so a bare
  // //→EOL strip cannot eat a data URI.
  const code = source
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\/\/[^\n]*/g, "");
  const out: Array<{ nested: boolean; decls: Array<[string, string]> }> = [];
  for (let at = code.indexOf(selector); at >= 0; at = code.indexOf(selector, at + 1)) {
    const open = code.indexOf("{", at + selector.length);
    if (open < 0) continue;
    if (code.slice(at + selector.length, open).trim() !== "") continue;
    let boundary = at - 1;
    while (boundary >= 0 && !"}{;".includes(code[boundary])) boundary -= 1;
    if (code.slice(boundary + 1, at).replace(/\s+/g, " ").trim() !== "") continue;
    const nested = braceDepthAt(code, at) > 0;
    const body = code.slice(open + 1, code.indexOf("}", open));
    const decls: Array<[string, string]> = [];
    for (const part of body.split(";")) {
      const m = /^\s*([-a-zA-Z]+)\s*:\s*([\s\S]+?)\s*$/.exec(part);
      if (m) decls.push([m[1], m[2].replace(/\s+/g, " ")]);
    }
    out.push({ nested, decls });
  }
  return out;
}

describe("chrome-band layer contract (the host caption stayed under the veil)", () => {
  it("orders the layer ladder: overlay-root < error < titlebar < top-layer", () => {
    // The band claim only works while the titlebar layer stays above
    // every floating band the library ships. If a value moves, this is
    // the pin that forces the ladder decision to be conscious.
    const overlayRoot = rootTokenZ(scale, "--hk-z-overlay-root");
    const error = rootTokenZ(scale, "--hk-z-error");
    const titlebar = rootTokenZ(scale, "--hk-z-titlebar");
    const topLayer = rootTokenZ(scale, "--hk-z-top-layer");
    expect(overlayRoot, "overlay root must declare a z").not.toBeNull();
    expect(error, "error landing must declare a z").not.toBeNull();
    expect(titlebar, "titlebar must declare a z").not.toBeNull();
    expect(topLayer, "the caption-attachment band must declare a z").not.toBeNull();
    expect(titlebar!).toBeGreaterThan(error!);
    expect(error!).toBeGreaterThan(overlayRoot!);
    // The ONE band above the titlebar: the caption band's own
    // attachments (2026-11-17 user direction) — see the next pin.
    expect(topLayer!).toBeGreaterThan(titlebar!);
  });

  it("keeps caption-band attachments ABOVE the band through #hk-top-root", () => {
    // User design (2026-11-17): the titlebar is the page's top owner —
    // even a window created below never covers it — but the wells ITS
    // buttons open are exceptions and must paint above it. The
    // above-titlebar root is that exception's home; every caption
    // attachment opts in with `aboveChrome` and teleports there.
    expect(topRootTs).toContain("--hk-z-top-layer");
    expect(popoverTsx).toMatch(/aboveChrome:\s*\{\s*type:\s*Boolean,\s*default:\s*false\s*\}/);
    expect(popoverTsx).toContain("ensureTopRoot()");
    expect(popoverTsx).toMatch(
      /popupViewportRect\(window,\s*\{\s*rawWindow:\s*aboveChrome\.value\s*\}\)/,
    );
    expect(selectPanelTsx).toMatch(/aboveChrome:\s*\{\s*type:\s*Boolean,\s*default:\s*false\s*\}/);
    expect(selectPanelTsx).toContain("aboveChrome.value ? ensureTopRoot() : ensureOverlayRoot()");
    // Nested surfaces inherit the layer from their anchor (round-1
    // verification finding): a popover/panel opened from INSIDE a caption
    // attachment joins that root instead of being painted under its own
    // parent.
    expect(popoverTsx).toContain("closest?.(TOP_ROOT_SELECTOR) != null");
    expect(selectPanelTsx).toContain("anchor.closest(TOP_ROOT_SELECTOR) != null");
    expect(tooltipBridge).toContain("el.closest(TOP_ROOT_SELECTOR) != null");
    expect(bellTsx).toContain("aboveChrome={props.aboveChrome}");
    // The page action bar (search / filter / settings row) sits on the
    // band too: its filter trigger is a caption attachment and forwards
    // the same opt-in to its panel.
    expect(filterTriggerTsx).toMatch(/aboveChrome:\s*\{\s*type:\s*Boolean,\s*default:\s*false\s*\}/);
    expect(filterTriggerTsx).toContain("aboveChrome={props.aboveChrome}");
    // The console face's caption IS the header in chrome mode, so its
    // avatar menu rides the same opt-in automatically.
    expect(adminHeader).toContain("aboveChrome={props.chrome}");
    // The caption row declares the tooltip exemption ONCE (the band-level
    // marker; 2026-11-17): every button inside inherits it, so their
    // bubbles both pin over the strip and paint above it.
    expect(adminHeader).toContain(
      'data-hk-tooltip-band-overlap={props.chrome ? "true" : undefined}',
    );
  });

  it("gives the tooltip band-overlap exemption the same elevation, dynamically", () => {
    // A bubble allowed to PIN over the strip must paint over it too —
    // but only while it shows: the component teleports by its prop, and
    // the document bridge relocates the shared popup per show (the
    // per-trigger marker is checked dynamically).
    expect(tooltipTsx).toContain("aboveTitlebar.value ? ensureTopRoot() : ensureOverlayRoot()");
    // The component speaks the same band-marker language as the bridge
    // (the nearest marked ancestor grants the exemption), and it joins
    // the above-titlebar root when its trigger already lives there.
    expect(tooltipTsx).toContain('closest?.("[data-hk-tooltip-band-overlap]")');
    expect(tooltipTsx).toContain("host?.closest?.(TOP_ROOT_SELECTOR) != null");
    expect(tooltipBridge).toContain("ensureTopRoot");
    expect(tooltipBridge).toMatch(
      /const home = allowBandOverlap \? ensureTopRoot\(\) \?\? ensureOverlayRoot\(\) : ensureOverlayRoot\(\);/,
    );
  });

  it("keeps HkTitleBar on the titlebar layer (the reference caption)", () => {
    const rules = allRuleDeclarations(titleBarScss, ".hk-titlebar").filter((r) => !r.nested);
    expect(rules.length, ".hk-titlebar must be declared at top level").toBeGreaterThan(0);
    const joined = rules.flatMap((r) => r.decls);
    expect(joined).toContainEqual(["z-index", "var(--hk-z-titlebar)"]);
  });

  it("gives .hk-chrome-band the weak relative default at top level", () => {
    // Exactly ONE bare .hk-chrome-band rule, and its body carries the
    // position default with NO z — the doubled-class rule must not
    // satisfy this pin, because its specificity is the contract.
    const rules = allRuleDeclarations(adminTokens, ".hk-chrome-band").filter((r) => !r.nested);
    const weak = rules.filter(
      (r) => r.decls.some(([prop]) => prop === "position") && !r.decls.some(([prop]) => prop === "z-index"),
    );
    expect(weak.length, "the weak relative default must exist once").toBe(1);
    expect(weak[0].decls).toContainEqual(["position", "relative"]);
  });

  it("claims the titlebar z through the doubled-class strong rule", () => {
    const rules = allRuleDeclarations(adminTokens, ".hk-chrome-band.hk-chrome-band").filter(
      (r) => !r.nested,
    );
    expect(rules.length, "the strong band rule must exist at top level").toBe(1);
    expect(rules[0].decls).toContainEqual(["z-index", "var(--hk-z-titlebar)"]);
    // The strong rule must stay z-ONLY: forcing a position here would
    // re-flow a fixed/sticky host caption back into the page.
    expect(
      rules[0].decls.some(([prop]) => prop === "position"),
      "the strong rule must not declare a position",
    ).toBe(false);
  });

  it("hangs the band class from the HkAdminHeader chrome prop", () => {
    // Chrome mode IS the caption contract; the prop without the class
    // leaves the console face veiled again — both halves are the pin.
    expect(adminHeader).toMatch(
      /props\.chrome\s*\?\s*"hk-chrome-band"\s*:\s*""/,
    );
  });

  it("yields the modal veil's top edge to --hk-chrome-band-inset", () => {
    // The geometry leg (R1 2026-11-12: chest's #app stacking context
    // voids the z claim there). BOTH fixed plates — dim overlay AND
    // blur plate — must read the token on TOP only: an inset:0
    // shorthand cannot carry the inset, and a missing leg on either
    // plate re-dims or re-blurs the band under an open modal.
    const overlay = allRuleDeclarations(modalScss, ".hk-modal-overlay").filter((r) => !r.nested);
    expect(overlay.length, ".hk-modal-overlay must be declared at top level").toBe(1);
    expect(overlay[0].decls).toContainEqual(["top", "var(--hk-chrome-band-inset, 0px)"]);
    expect(overlay[0].decls).toContainEqual(["right", "0"]);
    expect(overlay[0].decls).toContainEqual(["bottom", "0"]);
    expect(overlay[0].decls).toContainEqual(["left", "0"]);
    const plate = allRuleDeclarations(modalScss, ".hk-modal-blur-plate").filter((r) => !r.nested);
    expect(plate.length, ".hk-modal-blur-plate must be declared at top level").toBe(1);
    expect(plate[0].decls).toContainEqual(["top", "var(--hk-chrome-band-inset, 0px)"]);
  });

  it("names .hk-chrome-band on HkWindowControls (the prose home)", () => {
    expect(windowControls).toContain(".hk-chrome-band");
  });

  it("yields the other windowed veils' top edge to --hk-chrome-band-inset", () => {
    // The geometry leg across the windowed family: every fixed dim/blur
    // curtain (and every panel that would physically cover the band row)
    // starts BELOW the host caption band. A missing leg on any of these
    // re-dims — or re-covers — the caption row on native shells.
    const expectInset = (source: string, selector: string, file: string) => {
      const rules = allRuleDeclarations(source, selector).filter((r) => !r.nested);
      expect(rules.length, selector + " in " + file + " must exist at top level").toBe(1);
      expect(rules[0].decls).toContainEqual(["top", "var(--hk-chrome-band-inset, 0px)"]);
    };
    expectInset(drawerScss, ".hk-drawer-overlay", "HkDrawer.scss");
    expectInset(drawerScss, ".hk-drawer-left", "HkDrawer.scss");
    expectInset(drawerScss, ".hk-drawer-right", "HkDrawer.scss");
    expectInset(drawerScss, ".hk-drawer-top", "HkDrawer.scss");
    expectInset(veilScss, ".hk-loading-veil", "HkLoadingVeil.scss");
    expectInset(selectScss, ".hk-select-sheet-scrim", "HkSelect.scss");
    expectInset(popoverScss, ".hk-popover-scrim", "HkPopover.scss");
    // A BOTTOM-docked drawer still owns its bottom edge — the inset is a
    // top-edge contract only.
    const bottom = allRuleDeclarations(drawerScss, ".hk-drawer-bottom").filter((r) => !r.nested);
    expect(bottom[0].decls).not.toContainEqual(["top", "var(--hk-chrome-band-inset, 0px)"]);
  });

  it("keeps tooltips off the band by default with an explicit exemption", () => {
    // The tooltip leg of the contract (2026-11-12 user direction): the
    // popup frame floors at the band inset + POPUP_BAND_GAP_PX (4) —
    // default NO cover; pinning over the strip is an explicit per-trigger
    // marker or install option, which the caption's OWN buttons carry.
    // Three pins: the floor exists, the bridge reads the marker, and the
    // title bar's buttons carry it.
    expect(popupBounds).toMatch(/bandInset > 0 \? bandInset \+ POPUP_BAND_GAP_PX : 0/);
    expect(popupBounds).toContain("POPUP_BAND_GAP_PX = 4");
    expect(tooltipBridge).toContain('data-hk-tooltip-band-overlap');
    // The bridge reads the trigger's OWN marker first, then the nearest
    // marked ANCESTOR (a host band may declare the exemption once for its
    // whole subtree — 2026-11-17), and the marker still wins both ways.
    expect(tooltipBridge).toMatch(/const ownMarker = el\.getAttribute\("data-hk-tooltip-band-overlap"\);/);
    expect(tooltipBridge).toContain('el.closest("[data-hk-tooltip-band-overlap]")');
    // Every caption-row button of the reference title bar opts in —
    // custom actions, minimize, maximize/restore, close.
    const markers = (titleBarTsx.match(/data-hk-tooltip-band-overlap="true"/g) ?? []).length;
    expect(markers, "all four caption buttons must carry the exemption").toBe(4);
  });
});

describe("chrome-band window mask (the band stayed live under an open window)", () => {
  // WHY (2026-12-24 user direction): the layer claim above keeps a band
  // ABOVE every window's veil — so while a modal blocked the page, the band
  // itself read and behaved as fully live: title, centre tabs and every
  // page action crisp and clickable, and a click stacked a second window
  // on the first (the chest theme dialog over the settings dialog). The
  // band's own veil is the MASK leg, pinned here the same way as the layer
  // and geometry legs: happy-dom has no layout, so the declarations
  // themselves are the evidence, and each pin is red if its half regresses.
  //
  //   1. the plate is the band's OWN ::before box — inert (no pointer, no
  //      paint) while no window is open, so yesterday's hit testing stands;
  //   2. it turns on under html[data-hk-window-open] ONLY, and the host
  //      opts a band out through its own attribute;
  //   3. spared clusters sit on the plate's own rung (one z var for both),
  //      later in tree order — above it by construction;
  //   4. the flag is published from hasLiveWindow, the ONE derived window
  //      signal, and removed (never valued) when the last window goes;
  //   5. HkWindowControls and the reference caption's actions are spared;
  //   6. the modal-stack strip — centred ON the band — paints above it
  //      through the above-titlebar root instead of under it.
  const popupManager = readFileSync(join(here, "..", "runtime", "usePopupManager.ts"), "utf8");
  const breadcrumbTsx = readFileSync(join(here, "HkModalBreadcrumb.tsx"), "utf8");
  const PLATE = ":is(.hk-chrome-band, .hk-titlebar)::before";
  const PLATE_OPEN =
    'html[data-hk-window-open] :is(.hk-chrome-band, .hk-titlebar):not([data-hk-band-mask="off"])::before';

  it("draws the plate as the band's own ::before, inert while no window is open", () => {
    const rules = allRuleDeclarations(adminTokens, PLATE).filter((r) => !r.nested);
    expect(rules.length, "the plate must be declared once at top level").toBe(1);
    expect(rules[0].decls).toContainEqual(["content", '""']);
    // Absolute against the band's padding box: follows a grid or flex band
    // alike, and takes no grid track and no flex slot.
    expect(rules[0].decls).toContainEqual(["position", "absolute"]);
    expect(rules[0].decls).toContainEqual(["inset", "0"]);
    // A pseudo-element's hit resolves to the band — the deep drag region
    // matches on self — so the plate needs no drag grammar of its own.
    expect(rules[0].decls).toContainEqual(["pointer-events", "none"]);
    expect(rules[0].decls).toContainEqual(["visibility", "hidden"]);
    const z = rules[0].decls.find(([prop]) => prop === "z-index");
    expect(z?.[1]).toMatch(/^var\(--hk-chrome-band-mask-z,/);
  });

  it("turns the plate on only under html[data-hk-window-open], with a host opt-out", () => {
    const rules = allRuleDeclarations(adminTokens, PLATE_OPEN).filter((r) => !r.nested);
    expect(rules.length, "the open rule must be declared once at top level").toBe(1);
    expect(rules[0].decls).toContainEqual(["visibility", "visible"]);
    expect(rules[0].decls).toContainEqual(["pointer-events", "auto"]);
    // Blur and dim ride host-tunable vars — never a hard-coded theme wash.
    expect(rules[0].decls.find(([prop]) => prop === "background")?.[1]).toMatch(
      /^var\(--hk-chrome-band-mask-tint,/,
    );
    expect(adminTokens).toMatch(
      /html\[data-hk-window-open\][^{]*::before\s*\{[^}]*@include backdrop-filter\(var\(--hk-chrome-band-mask-blur,/,
    );
    // The attribute name is the popup manager's exported contract, spelled
    // once: the stylesheet reads what the runtime writes.
    expect(popupManager).toContain('export const WINDOW_OPEN_ATTR = "data-hk-window-open"');
  });

  it("seats spared clusters on the plate's own rung, later in tree order", () => {
    // Split like the band claim: the WEAK relative default is the WHOLE
    // selector inside :where() (0,0,0 — a host's own position on the same
    // element wins at ANY specificity, verification round 3), the strong z
    // is the contract. Both honour the band's opt-out attribute.
    // Scoped to the open flag AND to a band (review round 1): outside a
    // band, or while no window is open, a cluster keeps the exact box it
    // had — no ungated rule may exist.
    const weak = allRuleDeclarations(
      adminTokens,
      ':where(html[data-hk-window-open] :is(.hk-chrome-band, .hk-titlebar):not([data-hk-band-mask="off"]) .hk-chrome-band-free)',
    ).filter((r) => !r.nested);
    expect(weak.length, "the weak relative default must be declared once at top level").toBe(1);
    expect(weak[0].decls).toContainEqual(["position", "relative"]);
    const free = allRuleDeclarations(
      adminTokens,
      'html[data-hk-window-open] :is(.hk-chrome-band, .hk-titlebar):not([data-hk-band-mask="off"]) .hk-chrome-band-free',
    ).filter((r) => !r.nested);
    expect(free.length, "the strong spared-cluster rule must be declared once at top level").toBe(1);
    expect(free[0].decls.some(([prop]) => prop === "position"), "the strong rule must not declare a position").toBe(false);
    const plate = allRuleDeclarations(adminTokens, PLATE).filter((r) => !r.nested)[0];
    expect(free[0].decls).toContainEqual(plate.decls.find(([prop]) => prop === "z-index")!);
    // …and the FALLBACK must stay far above every band child a host may
    // position: a small value would let any z-indexed child paint over the
    // plate and stay clickable (verification round 2's green mutation).
    const fallback = Number(
      /var\(--hk-chrome-band-mask-z,\s*(\d+)\)/.exec(plate.decls.find(([prop]) => prop === "z-index")![1])?.[1],
    );
    expect(fallback).toBeGreaterThanOrEqual(100000);
    for (const ungated of [".hk-chrome-band-free", ":where(.hk-chrome-band-free)"]) {
      expect(
        allRuleDeclarations(adminTokens, ungated).filter((r) => !r.nested),
        ungated + " must not be declared outside the open-band scope",
      ).toHaveLength(0);
    }
  });

  it("publishes the flag from hasLiveWindow — the one derived window signal", () => {
    expect(popupManager).toMatch(/watch\(hasLiveWindow, publishWindowOpen, \{ immediate: true \}\)/);
    // Removed, never set to a value: a host sheet matches presence alone.
    expect(popupManager).toContain("root.removeAttribute(WINDOW_OPEN_ATTR)");
  });

  it("spares HkWindowControls and ONLY the reference caption's caption buttons", () => {
    // The request is "unclickable except the right-side window control
    // buttons": a host's page actions on the band (HkTitleBar's actions
    // slot and customActions) stay under the plate — sparing the whole
    // actions wing would have kept them live (review round 1, S1).
    expect(windowControls).toMatch(/"hk-chrome-band-free":\s*true/);
    expect(
      (titleBarTsx.match(/class="[^"]*hk-chrome-band-free[^"]*"/g) ?? []).length,
      "exactly the three caption buttons carry the class",
    ).toBe(3);
    expect(titleBarTsx).toContain('<div class="hk-titlebar-actions">');
    expect(titleBarTsx).toMatch(/class="hk-titlebar-btn hk-chrome-band-free"\s+title=\{t\("hikari::titleBar\.minimize"/);
    expect(titleBarTsx).toContain('class="hk-titlebar-btn hk-titlebar-btn-close hk-chrome-band-free"');
    // A custom action is a host page action: NOT spared.
    expect(titleBarTsx).toMatch(/class="hk-titlebar-btn"\s+title=\{a\.label\}/);
  });

  it("lifts the modal-stack strip above a band-hosted header", () => {
    // Decided from the SAME element the strip's top is measured on, so the
    // layer can never disagree with the geometry; the target is the
    // above-titlebar root (overlay/topRoot.ts), one band above the titlebar.
    expect(breadcrumbTsx).toContain('const BAND_HEADER_SELECTOR = ".hk-chrome-band, .hk-titlebar"');
    expect(breadcrumbTsx).toContain("header?.closest(BAND_HEADER_SELECTOR) != null");
    expect(breadcrumbTsx).toContain("aboveChrome.value ? ensureTopRoot() : ensureOverlayRoot()");
    // The strip's own two surfaces follow the root explicitly — the
    // popover's nested-in-top-root probe caches on the anchor's identity,
    // so an OPEN menu would otherwise stay behind in the old root.
    expect((breadcrumbTsx.match(/aboveChrome=\{aboveChrome\.value\}/g) ?? []).length, "both popovers follow").toBe(2);
    expect(topRootTs).toContain("--hk-z-top-layer");
  });
});
