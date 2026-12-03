import { createApp, defineComponent, h, nextTick, ref } from "vue";
import { afterEach, describe, expect, it } from "vitest";

import {
  orderActionRegistrations,
  PageActionSlot,
  provideActionBar,
  useActionBar,
  useHudReadouts,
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
 *   entering view's chrome (the crossfade instant).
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
      bar.setHud(() => [h("span", { class: `reg-hud reg-hud-${tag}` }, tag)]);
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
        h("div", { class: "layout-hud" }, bar.hud.value.flatMap((r) => r())),
      ];
    },
  });
}

async function mountWithViews(views: () => unknown[]) {
  const container = mountApp(() => h(makeLayout(views)));
  await nextTick();
  return container;
}

function registeredButtons(container: HTMLElement): string[] {
  return Array.from(container.querySelectorAll<HTMLElement>(".layout-actions .reg-action")).map(
    (b) => b.textContent ?? "",
  );
}

function hudTags(container: HTMLElement): string[] {
  return Array.from(container.querySelectorAll<HTMLElement>(".layout-hud .reg-hud")).map(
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
    // canonical rank order [create][filter][search].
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

describe("useActionBar hud readouts (the left-wing indicator channel)", () => {
  it("registers readouts ADDITIVELY, both present in registration order", async () => {
    // One view may register several readouts (the chest contract: the
    // channel is a registration list, not a single slot) — and the header
    // renders them in registration order.
    // comment-gate-ok: plain append semantics; the guard/lifetime edges
    // of the same chain carry the dedicated mutations below.
    const view = defineComponent({
      name: "DualHudView",
      setup() {
        const bar = useActionBar();
        bar.setHud(() => [h("span", { class: "reg-hud reg-hud-fps" }, "fps")]);
        bar.setHud(() => [h("span", { class: "reg-hud reg-hud-clock" }, "clock")]);
        return () => h("div", { class: "view-body" }, "view");
      },
    });
    const container = await mountWithViews(() => [h(view)]);
    expect(hudTags(container)).toEqual(["fps", "clock"]);
  });

  it("registers a repeated renderer ONCE (identity guard)", async () => {
    // The crossfade shape: a view's setHud may run twice for the same
    // renderer (re-setup under an overlap) — the identity guard keeps the
    // channel from double-registering it. MUT:hud-identity-guard-dropped
    const renderer = () => [h("span", { class: "reg-hud reg-hud-fps" }, "fps")];
    const view = defineComponent({
      name: "RepeatHudView",
      setup() {
        const bar = useActionBar();
        bar.setHud(renderer);
        bar.setHud(renderer);
        return () => h("div", { class: "view-body" }, "view");
      },
    });
    const container = await mountWithViews(() => [h(view)]);
    expect(hudTags(container)).toEqual(["fps"]);
  });

  it("keeps the SURVIVING readout when an overlapped view unmounts (dispose removes only its own)", async () => {
    // The crossfade instant, hud edition: the entering and leaving views
    // are alive together, so the leaving view's scope dispose must remove
    // ONLY ITS OWN renderer — an unconditional wipe would take the
    // entering view's tag with it. MUT:hud-dispose-wipes-all
    const showA = ref(true);
    const showB = ref(true);
    const viewA = makeHudView("a");
    const viewB = makeHudView("b");
    const container = await mountWithViews(() => [
      showA.value ? h(viewA) : null,
      showB.value ? h(viewB) : null,
    ]);
    // Both alive (the crossfade instant): additive — both tags render,
    // registration order.
    expect(hudTags(container)).toEqual(["a", "b"]);

    // The LEAVING view (a) unmounts after b registered: b's tag survives.
    showA.value = false;
    await nextTick();
    expect(hudTags(container)).toEqual(["b"]);

    // Then b leaves too: only now does the channel go empty.
    showB.value = false;
    await nextTick();
    expect(hudTags(container)).toEqual([]);
  });

  it("clearHud wipes the channel", async () => {
    // comment-gate-ok: trivial setter; the channel's shape and lifetime
    // are pinned by the additive / guard / dispose tests above.
    const view = defineComponent({
      name: "ClearingHudView",
      setup() {
        const bar = useActionBar();
        bar.setHud(() => [h("span", { class: "reg-hud reg-hud-fps" }, "fps")]);
        bar.clearHud();
        return () => h("div", { class: "view-body" }, "view");
      },
    });
    const container = await mountWithViews(() => [h(view)]);
    expect(hudTags(container)).toEqual([]);
  });

  it("is a silent no-op outside any layout provider", async () => {
    // Views render without a layout all the time: setHud/clearHud must
    // neither throw nor surface anything, and the inert `hud` ref stays
    // empty — the fallback setters must not write the exposed ref.
    // MUT:inert-ref-mutation (a fallback setHud that pushes into the
    // fallback ref leaves `fps` readable on `bar.hud.value`)
    let bar: ReturnType<typeof useActionBar> | undefined;
    const bare = defineComponent({
      name: "InertHudView",
      setup() {
        bar = useActionBar();
        bar.setHud(() => [h("span", { class: "reg-hud reg-hud-fps" }, "fps")]);
        return () => h("div", { class: "view-body" }, "view");
      },
    });
    const container = mountApp(() => h(bare));
    await nextTick();
    expect(container.querySelector(".reg-hud")).toBeNull();
    expect(container.querySelector(".view-body")).not.toBeNull();
    expect(bar?.hud.value).toEqual([]);
    // The inert clearHud is a silent no-op too: callable anywhere, throws
    // never, leaves the ref untouched. MUT:inert-ref-mutation proves the
    // inert setHud never touches the exposed ref.
    expect(() => bar?.clearHud()).not.toThrow();
    expect(bar?.hud.value).toEqual([]);
  });

  it("leaves the actions ordering UNTOUCHED: hud is its own channel, no slot, no rank", async () => {
    // Registering hud must not disturb `actions` and vice versa: hud
    // flows through NEITHER `actionRegistrations` NOR
    // `orderActionRegistrations` — no rank, no custom slot, the action
    // cluster renders by slot rank exactly as if no readout existed, and
    // no action renderer ever leaks into the readout channel.
    // MUT:hud-folds-into-actions
    const view = defineComponent({
      name: "MixedView",
      setup() {
        const bar = useActionBar();
        bar.setActions(
          () => [h("button", { class: "reg-action reg-create" }, "create")],
          PageActionSlot.Create,
        );
        bar.setHud(() => [h("span", { class: "reg-hud reg-hud-fps" }, "fps")]);
        bar.setActions(
          () => [h("button", { class: "reg-action reg-filter" }, "filter")],
          PageActionSlot.Filter,
        );
        bar.setHud(() => [h("span", { class: "reg-hud reg-hud-clock" }, "clock")]);
        return () => h("div", { class: "view-body" }, "view");
      },
    });
    const container = await mountWithViews(() => [h(view)]);
    // Actions keep the canonical rank order [create][filter] even though
    // hud registrations interleave them; the readouts keep registration
    // order in their own channel. The cluster pin is by FULL child set,
    // not by the button probe alone: a hud registration that leaked into
    // the actions computed would render a non-button node there.
    expect(registeredButtons(container)).toEqual(["create", "filter"]);
    expect(
      Array.from(container.querySelectorAll<HTMLElement>(".layout-actions > *")).map(
        (el) => el.className,
      ),
    ).toEqual(["reg-action reg-create", "reg-action reg-filter"]);
    expect(hudTags(container)).toEqual(["fps", "clock"]);
  });
});

describe("useHudReadouts (the layout-side read)", () => {
  it("is undefined outside any provider (payload stays ABSENT, not an empty wrapper)", async () => {
    // A layout under no bar must not receive a readouts function — it
    // keeps the payload field absent instead of mounting an always-empty
    // wrapper for nothing. MUT:hud-readouts-fallback-renders
    let readouts: unknown = "unset";
    const bare = defineComponent({
      name: "BareFace",
      setup() {
        readouts = useHudReadouts();
        return () => h("div", { class: "face-body" }, "face");
      },
    });
    const container = mountApp(() => h(bare));
    await nextTick();
    expect(readouts).toBeUndefined();
    expect(container.querySelector(".face-body")).not.toBeNull();
  });

  it("returns a FUNCTION that reads inside the consumer's render effect", async () => {
    // A chat-style face sits UNDER the provider and renders the left wing
    // itself (the HkFaceShell relay shape): registration from a view
    // below is reactive from the face's own render, without the face
    // touching the composable again, and disposal clears it. Ordering is
    // registration order, additive.
    // comment-gate-ok: reactivity/order contract — the lifetime edges
    // carry the dedicated mutations in the registration suite above.
    const show = ref(true);
    const view = makeHudView("fps");
    const face = defineComponent({
      name: "ChatFace",
      setup() {
        const readouts = useHudReadouts();
        return () => h("div", { class: "face-hud" }, readouts ? readouts() : []);
      },
    });
    const container = await mountWithViews(() => [h(face), show.value ? h(view) : null]);
    expect(container.querySelector(".face-hud .reg-hud")?.textContent).toBe("fps");

    show.value = false;
    await nextTick();
    expect(container.querySelector(".face-hud .reg-hud")).toBeNull();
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
    // [create][filter][search][window] — regardless of the order the page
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

  it("treats a registration slotted \"hud\" as a CUSTOM slot: the hud channel name never gains a rank", () => {
    // The hud readout channel is its OWN channel (useActionBar().hud) —
    // the NAME "hud" must never enter the rank table: a registration
    // slotted "hud" sorts as a custom, AFTER the canonical zone, stuffed
    // right-to-left (first-registered = rightmost). MUT:hud-rank-added
    // (a `hud: 4` rank would pull the entries INTO the canonical zone,
    // ascending by seq, and displace the customs.)
    const out = orderActionRegistrations([
      reg("hud", 0),
      reg("search", 1),
      reg("hud", 2),
      reg("custom-x", 3),
      reg("filter", 4),
      reg("create", 5),
    ]);
    expect(out.map((r) => `${r.slot}:${r.seq}`)).toEqual([
      "create:5",
      "filter:4",
      "search:1",
      "custom-x:3",
      "hud:2",
      "hud:0",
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
