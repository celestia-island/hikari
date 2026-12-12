import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { createApp, defineComponent, h, nextTick, ref, type Component } from "vue";
import { afterEach, describe, expect, it } from "vitest";

import * as actionBarModule from "./useActionBar";
import {
  orderActionRegistrations,
  PageActionSlot,
  provideActionBar,
  useActionBar,
  useActionBarFooterCenter,
  useActionBarHud,
  type ActionBarChannel,
  type ActionBarRegistration,
} from "./useActionBar";

/**
 * The unified action bar's registration contract, exercised through real
 * mounts (no mock of the module under test; repo convention: raw
 * createApp + container queries, no @vue/test-utils dependency):
 * - a descendant's setActions/setCenter render into the layout's slots;
 * - the registration is per-component-scope — unmounting the registering
 *   view clears its registrations so a stale page's refresh button or
 *   filter group can never linger under the next page (the property the
 *   whole header-chrome design leans on);
 * - canonical slots render by rank regardless of registration order;
 *   customs stuff right-to-left (first-registered = rightmost);
 * - the identity guard keeps a leaving view's dispose from wiping the
 *   entering view's chrome (the crossfade instant);
 * - the HUD (readout) zone follows the centre slot's contract:
 *   one renderer, replaced on re-registration, dropped with its scope —
 *   read by a layout through the `useActionBarHud` has/render pair.
 */

const mounts: Array<{ app: ReturnType<typeof createApp>; container: HTMLElement }> = [];

function mountApp(content: () => unknown) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp({ setup: () => content });
  app.mount(container);
  mounts.push({ app, container });
  return container;
}

afterEach(() => {
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
});

function makeView(tag: string, slot: string) {
  return defineComponent({
    name: `View-${tag}`,
    setup() {
      const bar = useActionBar();
      bar.setActions(() => [h("button", { class: `reg-action reg-${tag}` }, tag)], slot);
      return () => h("div", { class: `view-body view-${tag}` }, "view");
    },
  });
}

function makeCenterView(tag: string) {
  return defineComponent({
    name: `CenterView-${tag}`,
    setup() {
      const bar = useActionBar();
      bar.setCenter(() => [h("nav", { class: `reg-center reg-center-${tag}` }, tag)]);
      return () => h("div", { class: `view-body view-${tag}` }, "view");
    },
  });
}

function makeHudView(tag: string) {
  return defineComponent({
    name: `HudView-${tag}`,
    setup() {
      const bar = useActionBar();
      bar.setHud(() => [h("span", { class: "reg-hud" }, tag)]);
      return () => h("div", { class: `view-body view-${tag}` }, "view");
    },
  });
}

function makeLayout(views: () => unknown[]) {
  return defineComponent({
    name: "Layout",
    setup() {
      const bar = provideActionBar();
      return () => [
        h("div", { class: "layout-actions" }, bar.actions.value.flatMap((r) => r())),
        views(),
        h("div", { class: "layout-center" }, bar.center.value?.() ?? []),
      ];
    },
  });
}

async function mountWithViews(views: () => unknown[]) {
  const container = mountApp(() => h(makeLayout(views)));
  await nextTick();
  return container;
}

/**
 * The hud band, read the way a LAYOUT consumes it: `useActionBarHud()`'s
 * `has` / `render` pair, with `has()` consulted inside the render so a
 * late registration repaints the band.
 *
 * This is NOT the general fixture. `makeLayout` above provides the bar and
 * renders `actions` / `center` straight off the returned context, and it
 * serves every pre-existing case — the nine centre and action ones — exactly
 * as it did before this change. Only the HUD cases use this fixture, and they
 * must: `useActionBarHud()` is an `inject`, and `inject` cannot see a
 * `provide` made in the same setup (it walks the parent chain). So the bar's
 * owner (`makeHost`) sits one level up and this layout consumes it — which is
 * also the family's own split, HkAdminShell owning the bar and HkFaceShell
 * below it reading the zones.
 */
function makeHudLayout(views: () => unknown[]) {
  return defineComponent({
    name: "HudLayout",
    setup() {
      const bar = useActionBar();
      const hud = useActionBarHud();
      if (!hud) throw new Error("useActionBarHud must resolve under a provider");
      return () => [
        h("div", { class: "layout-actions" }, bar.actions.value.flatMap((r) => r())),
        h("div", { class: "layout-center" }, bar.center.value?.() ?? []),
        views(),
        // The readout band, read through the channel a real layout uses
        // (`has()` decides whether the band exists at all).
        hud.has() ? h("div", { class: "layout-hud" }, hud.render()) : null,
      ];
    },
  });
}

/** The bar's OWNER, above the hud layout — the HkAdminShell seat. */
function makeHost(inner: () => Component) {
  return defineComponent({
    name: "Host",
    setup() {
      provideActionBar();
      return () => h(inner());
    },
  });
}

async function mountHudWithViews(views: () => unknown[]) {
  const container = mountApp(() => h(makeHost(() => h(makeHudLayout(views)))));
  await nextTick();
  return container;
}

function registeredButtons(container: HTMLElement): string[] {
  return Array.from(container.querySelectorAll<HTMLElement>(".layout-actions .reg-action")).map(
    (b) => b.textContent ?? "",
  );
}

describe("useActionBar", () => {
  it("renders a descendant's registered actions and centre group", async () => {
    // Built ONCE outside the render fn — a component created per render
    // remounts (and re-registers) on every layout update, the infinite
    // register/update loop, not the contract under test.
    const view = makeView("refresh", PageActionSlot.Refresh);
    const centerView = makeCenterView("filter");
    const container = await mountWithViews(() => [h(view), h(centerView)]);
    expect(container.querySelector(".layout-actions .reg-action")?.textContent).toBe("refresh");
    expect(container.querySelector(".layout-center .reg-center")?.textContent).toBe("filter");
    // The view body renders too — the probes mirror, never replace.
    expect(container.querySelector(".view-body")).not.toBeNull();
  });

  it("leaves both slots empty when the view registers nothing", async () => {
    const bare = defineComponent({
      name: "BareView",
      setup: () => () => h("div", { class: "view-body" }, "view"),
    });
    const container = await mountWithViews(() => [h(bare)]);
    expect(container.querySelector(".layout-actions .reg-action")).toBeNull();
    expect(container.querySelector(".layout-center .reg-center")).toBeNull();
  });

  it("clears the registrations when the registering view unmounts", async () => {
    const show = ref(true);
    // Built ONCE outside the render fn: a component created per render
    // would remount (and re-register) on every layout update — an
    // infinite register/update loop, not the contract under test.
    const view = makeView("refresh", PageActionSlot.Refresh);
    const centerView = makeCenterView("filter");
    const container = await mountWithViews(() =>
      show.value ? [h(view), h(centerView)] : [],
    );
    expect(container.querySelector(".layout-actions .reg-action")).not.toBeNull();
    expect(container.querySelector(".layout-center .reg-center")).not.toBeNull();

    // The page switches: the view unmounts and its chrome must go with
    // it — both slots, not just the actions.
    show.value = false;
    await nextTick();
    expect(container.querySelector(".layout-actions .reg-action")).toBeNull();
    expect(container.querySelector(".layout-center .reg-center")).toBeNull();
  });

  it("renders one page's several affordances in SLOT order, not call order", async () => {
    // The composition contract: a page registering its filter trigger
    // and then its filter gets [filter][search] left-to-right — and
    // one that registers refresh first and create last still gets the
    // canonical rank order [create | primary][filter][search].
    const view = defineComponent({
      name: "DualView",
      setup() {
        const bar = useActionBar();
        bar.setActions(
          () => [h("button", { class: "reg-action reg-filter" }, "filter")],
          PageActionSlot.Filter,
        );
        bar.setActions(
          () => [h("button", { class: "reg-action reg-refresh" }, "refresh")],
          PageActionSlot.Refresh,
        );
        return () => h("div", { class: "view-body" }, "view");
      },
    });
    const container = await mountWithViews(() => [h(view)]);
    expect(registeredButtons(container)).toEqual(["filter", "refresh"]);
  });

  it("places a late-registered create LEFTMOST (rank beats call order)", async () => {
    const view = defineComponent({
      name: "LateCreateView",
      setup() {
        const bar = useActionBar();
        bar.setActions(
          () => [h("button", { class: "reg-action reg-refresh" }, "refresh")],
          PageActionSlot.Refresh,
        );
        bar.setActions(
          () => [h("button", { class: "reg-action reg-create" }, "create")],
          PageActionSlot.Create,
        );
        return () => h("div", { class: "view-body" }, "view");
      },
    });
    const container = await mountWithViews(() => [h(view)]);
    expect(registeredButtons(container)).toEqual(["create", "refresh"]);
  });

  it("is a silent no-op outside any layout provider", async () => {
    // Views render in tests (and anywhere without a layout) without a
    // provider: registering must neither throw nor render anything.
    const container = mountApp(() => h(makeView("refresh", PageActionSlot.Refresh)));
    await nextTick();
    expect(container.querySelector(".reg-action")).toBeNull();
    expect(container.querySelector(".view-body")).not.toBeNull();
  });

  it("keeps the SURVIVING registration when an overlapped view unmounts (identity guard)", async () => {
    // The crossfade property the whole header design leans on: during a
    // page transition the entering and leaving views are alive at the
    // same instant, so the entering view registers OVER the leaving one
    // and then the leaving one disposes. The per-scope clear must fire
    // only for ITS OWN renderer — an unconditional clear would wipe the
    // entering page's chrome the moment the leaving view unmounts.
    const showA = ref(true);
    const showB = ref(true);
    const viewA = makeView("a", "custom");
    const viewB = makeView("b", "custom");
    const container = await mountWithViews(() => [
      showA.value ? h(viewA) : null,
      showB.value ? h(viewB) : null,
    ]);
    // Both alive (the crossfade instant): registrations are ADDITIVE —
    // both pages' buttons render. Both declare the CUSTOM slot, so the
    // stuffing rule orders them right-to-left: first-registered (a) is
    // RIGHTMOST → visual order [b, a].
    expect(registeredButtons(container)).toEqual(["b", "a"]);

    // The LEAVING view (a — registered first) unmounts after b took
    // over: b's chrome must survive a's disposal (the identity guard —
    // an unconditional clear here wipes the entering page's header).
    showA.value = false;
    await nextTick();
    expect(registeredButtons(container)).toEqual(["b"]);

    // Then b leaves too: only now does the slot go empty.
    showB.value = false;
    await nextTick();
    expect(registeredButtons(container)).toEqual([]);
  });

  it("keeps the SURVIVING centre when an overlapped view unmounts (centre identity guard)", async () => {
    // setCenter's dispose must clear only when ITS OWN renderer is
    // still the current one — a later view's centre must survive the
    // earlier view's unmount.
    const showA = ref(true);
    const showB = ref(true);
    const centerA = makeCenterView("a");
    const centerB = makeCenterView("b");
    const container = await mountWithViews(() => [
      showA.value ? h(centerA) : null,
      showB.value ? h(centerB) : null,
    ]);
    // B registered last — B owns the centre slot now.
    expect(container.querySelector(".layout-center .reg-center")?.textContent).toBe("b");

    showA.value = false;
    await nextTick();
    expect(container.querySelector(".layout-center .reg-center")?.textContent).toBe("b");

    showB.value = false;
    await nextTick();
    expect(container.querySelector(".layout-center .reg-center")).toBeNull();
  });
});

/**
 * The HUD zone (2026-12-03): the readout band. Same channel shape
 * as the footer centre (`useActionBarFooterCenter`: a `has` / `render` pair
 * read INSIDE the layout's render), one renderer instead of a list — a view
 * owns its readout, and a later registration replaces it.
 */
describe("useActionBar hud zone", () => {
  it("renders a descendant's registered hud readout in the layout's band", async () => {
    // MUT:hud-not-delivered
    const view = makeHudView("62 FPS");
    const container = await mountHudWithViews(() => [h(view)]);
    expect(container.querySelector(".layout-hud .reg-hud")?.textContent).toBe("62 FPS");
    // The view body renders too — the readout mirrors, never replaces.
    expect(container.querySelector(".view-body")).not.toBeNull();
  });

  it("mounts no hud band while nothing registers a readout", async () => {
    // `has()` is what lets a layout leave the band OUT entirely instead of
    // rendering an always-empty readout strip.
    // MUT:hud-always-present
    const bare = defineComponent({
      name: "BareView",
      setup: () => () => h("div", { class: "view-body" }, "view"),
    });
    const container = await mountHudWithViews(() => [h(bare)]);
    expect(container.querySelector(".view-body")).not.toBeNull();
    expect(container.querySelector(".layout-hud")).toBeNull();
  });

  it("lets a later registration REPLACE the hud readout (one per page)", async () => {
    // The centre rule, inherited: the hud holds ONE renderer, so the page
    // that registers last owns the band — two live views never interleave
    // their readouts (a readout area shows one).
    // MUT:hud-additive
    const showA = ref(true);
    const showB = ref(true);
    const viewA = makeHudView("A");
    const viewB = makeHudView("B");
    const container = await mountHudWithViews(() => [
      showA.value ? h(viewA) : null,
      showB.value ? h(viewB) : null,
    ]);
    expect(container.querySelectorAll(".layout-hud .reg-hud")).toHaveLength(1);
    expect(container.querySelector(".layout-hud .reg-hud")?.textContent).toBe("B");
  });

  it("drops the hud readout when the registering view unmounts", async () => {
    // Per-scope lifetime, exactly like the buttons and the centre group: a
    // readout must never outlive the page that shows it.
    // MUT:hud-dispose-dropped
    const show = ref(true);
    const view = makeHudView("62 FPS");
    const container = await mountHudWithViews(() => (show.value ? [h(view)] : []));
    expect(container.querySelector(".layout-hud .reg-hud")).not.toBeNull();

    show.value = false;
    await nextTick();
    expect(container.querySelector(".layout-hud .reg-hud")).toBeNull();
    expect(container.querySelector(".layout-hud")).toBeNull();
  });

  it("keeps the SURVIVING hud readout when an overlapped view unmounts (identity guard)", async () => {
    // The crossfade instant again: the leaving view (A) disposes AFTER the
    // entering one (B) took the band. An unconditional clear would blank
    // the readout of the page that is actually arriving.
    // MUT:hud-dispose-unconditional
    const showA = ref(true);
    const showB = ref(true);
    const viewA = makeHudView("A");
    const viewB = makeHudView("B");
    const container = await mountHudWithViews(() => [
      showA.value ? h(viewA) : null,
      showB.value ? h(viewB) : null,
    ]);
    expect(container.querySelector(".layout-hud .reg-hud")?.textContent).toBe("B");

    showA.value = false;
    await nextTick();
    expect(container.querySelector(".layout-hud .reg-hud")?.textContent).toBe("B");

    showB.value = false;
    await nextTick();
    expect(container.querySelector(".layout-hud")).toBeNull();
  });

  it("is a silent no-op (and offers no channel) outside any layout provider", async () => {
    // No provider: registering must neither throw nor render, and the
    // layout-side channel reports itself ABSENT (`undefined`) so a shell
    // keeps its band out of the tree rather than mounting an empty one.
    // MUT:hud-no-provider-throws MUT:hud-channel-without-provider
    const probe = defineComponent({
      name: "HudWithoutProvider",
      setup() {
        useActionBar().setHud(() => [h("span", { class: "reg-hud" }, "62 FPS")]);
        return () => h("div", { class: "view-body" }, useActionBarHud() ? "channel" : "no-channel");
      },
    });
    const container = mountApp(() => h(probe));
    await nextTick();
    expect(container.querySelector(".view-body")?.textContent).toBe("no-channel");
    expect(container.querySelector(".reg-hud")).toBeNull();
  });

  it("picks up a readout that registers AFTER the first render (the channel is a live dependency)", async () => {
    // A late-mounting surface (a canvas registering its FPS tag once the
    // engine has booted) lands its registration after the band's first
    // render. `has()` is read INSIDE the layout's render, so that
    // registration must repaint the band; a layout that cached the first
    // (absent) answer would keep the band out of the tree forever.
    // MUT:hud-read-once
    // The registering surface is created ONCE, outside the render fn (the
    // fixture rule above), and only its MOUNT is deferred — so the second
    // render is the registration's, not a fresh component's.
    const showReadout = ref(false);
    const view = makeHudView("62 FPS");
    const container = await mountHudWithViews(() => (showReadout.value ? [h(view)] : []));
    expect(container.querySelector(".reg-hud")).toBeNull();
    // The band's absent answer is committed before the flip below.
    expect(container.querySelector(".layout-hud")).toBeNull();

    showReadout.value = true;
    await nextTick();
    expect(container.querySelector(".layout-hud .reg-hud")?.textContent).toBe("62 FPS");
  });

});

/**
 * The package-root EMISSION pin, read WITHOUT importing the barrel.
 *
 * What this measures, stated plainly: the barrel's export statement for this
 * module carries the names a consumer needs. That is barrel EMISSION — the
 * text of `index.ts` — not end-to-end delivery: a consumer that imports the
 * package root still goes through the module graph this suite deliberately
 * avoids (see below). Delivery across the zones is pinned where it actually
 * happens, by the suites that render through the seams:
 * `HkFaceShell.footerCentre.test.tsx` (the footer slot's `centre`) and
 * `HkFaceShell.hud.test.tsx` (a face rendering the readout band). Those two
 * plus this emission pin are what H8 stands on.
 *
 * Why not import the barrel: `import * as barrel from "../index"` drags its
 * whole static graph into this suite — including the mermaid engine, which
 * imports the gitignored jco bindings — so the composable's own suite could
 * not load on a checkout that has not built them (a clean clone). Reading
 * index.ts as SOURCE keeps that suite runnable everywhere.
 */
describe("the package root re-exports the chrome", () => {
  const srcDir = join(dirname(fileURLToPath(import.meta.url)), "..");
  const source = readFileSync(join(srcDir, "index.ts"), "utf-8");

  /** Every `export { a, b } from "<subpath>"` statement in the barrel, as
   *  { subpath, names }. */
  function reExportBlocks(): Array<{ subpath: string; names: string[] }> {
    const blocks: Array<{ subpath: string; names: string[] }> = [];
    const statement = /export\s*(?:type\s*)?\{([^}]*)\}\s*from\s*"([^"]+)"/g;
    for (const match of source.matchAll(statement)) {
      blocks.push({
        subpath: match[2],
        names: match[1]
          .split(",")
          .map((entry) => entry.trim().split(/\s+as\s+/)[0].trim())
          .filter(Boolean),
      });
    }
    return blocks;
  }

  /** The names the barrel's statement for this module carries. */
  function emittedNames(): string[] {
    return reExportBlocks()
      .filter((b) => b.subpath === "./composables/useActionBar")
      .flatMap((b) => b.names);
  }

  it("emits the hud channel and the two centre reads through the package root", () => {
    // A host reads these through the package root (`@celestia-island/hikari`),
    // never a deep import — so the name must be on the barrel line.
    // MUT:hud-barrel-dropped
    const names = emittedNames();
    expect(names.length).toBeGreaterThan(0);
    for (const exported of ["useActionBarHud", "useActionBarFooterCenter", "useActionBarCenter"]) {
      expect(names, `${exported} must be exported from the package root`).toContain(exported);
    }
    // And they name the very same functions the module ships — a barrel line
    // that renames or re-sources them would break consumers.
    const moduleExports: Record<string, unknown> = actionBarModule;
    expect(moduleExports.useActionBarHud).toBe(useActionBarHud);
    expect(moduleExports.useActionBarFooterCenter).toBe(useActionBarFooterCenter);
  });

  it("emits the channel TYPE through the package root (typed consumers need it)", () => {
    // The hud and the footer centre share one return type; a host annotating
    // its own layout helper with it needs the type exported too — dropping
    // the type line leaves every consumer that names it red under vue-tsc
    // while the value exports above stay green.
    // MUT:channel-type-barrel-dropped
    expect(emittedNames()).toContain("ActionBarChannel");
  });
});

describe("useActionBarFooterCenter's own-scope rule", () => {
  it("reads UNDEFINED in the same scope that just provided the bar", () => {
    // The S3 catch (0721 #77 R2), pinned so the JSDoc constraint cannot
    // quietly become false: `provide` is visible to DESCENDANTS only, so a
    // layout that provides the bar and then reads the footer channel in its
    // own setup gets nothing — the footer band must be a child of the
    // provider. A regression that made the read self-visible (e.g. reading
    // a module-level context instead of the injection) reds here.
    // MUT:footer-centre-self-visible
    const Descendant = defineComponent({
      name: "FooterBand",
      setup() {
        descendantReading = useActionBarFooterCenter();
        return () => h("div");
      },
    });
    let reading: ActionBarChannel | undefined;
    let descendantReading: ActionBarChannel | undefined;
    let provided: ReturnType<typeof provideActionBar> | undefined;
    const Comp = defineComponent({
      name: "SelfProvidingLayout",
      setup() {
        provided = provideActionBar();
        reading = useActionBarFooterCenter();
        return () => h(Descendant);
      },
    });
    const container = document.createElement("div");
    document.body.appendChild(container);
    const app = createApp({ render: () => h(Comp) });
    app.mount(container);
    mounts.push({ app, container });
    expect(provided).toBeDefined();
    expect(reading).toBeUndefined();
    // The descendant still sees it — the rule is "descendants only", not
    // "nobody"; a context that leaked into its own provider would also show
    // up here, so both halves must hold at once.
    expect(descendantReading).toBeDefined();
    expect(descendantReading?.has()).toBe(false);
  });
});

describe("orderActionRegistrations (slot ranks + right-to-left customs)", () => {
  function reg(slot: string, seq: number): ActionBarRegistration {
    return { renderer: () => [], slot, seq };
  }

  it("orders the canonical slots by rank regardless of registration order", () => {
    // MUT:rank-table-reordered
    const out = orderActionRegistrations([
      reg("refresh", 0),
      reg("custom-x", 1),
      reg("filter", 2),
      reg("create", 3),
    ]);
    // The retired Refresh slot has no rank any more: it sorts with the
    // customs, which the canonical zone never displaces.
    expect(out.map((r) => r.slot)).toEqual(["create", "filter", "custom-x", "refresh"]);
  });

  it("ranks the window slot right of the search, left of customs — and gives the retired refresh slot no rank", () => {
    // The secondary-window opener is canonical:
    // [create | primary][filter][search][window] — regardless of the order the page
    // registered them in. The Refresh slot was retired on 2026-12-03, so a
    // registration that still names it sorts WITH the customs (it is a
    // leftover, not chrome) — the assertion below pins exactly that.
    // MUT:window-rank-dropped MUT:refresh-rank-restored
    const out = orderActionRegistrations([
      reg("window", 0),
      reg("refresh", 1),
      reg("search", 2),
      reg("custom-x", 3),
      reg("filter", 4),
      reg("create", 5),
    ]);
    expect(out.map((r) => r.slot)).toEqual([
      "create",
      "filter",
      "search",
      "window",
      "custom-x",
      "refresh",
    ]);
  });

  it("seats the primary action at the create's left edge — a canonical rank, never a custom", () => {
    // The wire spelling is pinned on this side too (the Rust mirror pins
    // the other four): a custom slot a host happened to call "primary"
    // is promoted to the left edge, so the string is part of the contract.
    expect(PageActionSlot.Primary).toBe("primary");
    // The 2026-12-12 primary rule: a page whose main entry is not a create
    // (connect / open / run) takes the SAME left-edge seat as a create.
    // Dropping the rank makes it a custom, which stuffs right of the window.
    // MUT:primary-rank-dropped
    const out = orderActionRegistrations([
      reg("window", 0),
      reg("primary", 1),
      reg("custom-x", 2),
      reg("search", 3),
      reg("filter", 4),
    ]);
    expect(out.map((r) => r.slot)).toEqual([
      "primary",
      "filter",
      "search",
      "window",
      "custom-x",
    ]);
  });

  it("stuffs customs right-to-left: the FIRST-registered custom is rightmost", () => {
    // The customs zone grows LEFTWARD (user rule 2026-10-11): the right
    // edge takes the first arrival, later customs land to its left.
    const out = orderActionRegistrations([
      reg("create", 0),
      reg("first", 1),
      reg("second", 2),
      reg("third", 3),
    ]);
    expect(out.map((r) => r.slot)).toEqual(["create", "third", "second", "first"]);
  });

  it("keeps same-slot registrations stable by sequence", () => {
    const out = orderActionRegistrations([reg("create", 5), reg("create", 2)]);
    expect(out.map((r) => r.seq)).toEqual([2, 5]);
  });
});
