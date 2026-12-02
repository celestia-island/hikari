// @vitest-environment happy-dom
// Soft-navigation pipeline tests: interception, exclusions, payload +
// markup swap, metadata follow, history handoff, in-page entries,
// stale-navigation drops (fetch-phase AND VT-pending), and the
// full-navigation fallback ladder. MUT anchors:
// MUT:soft-nav-intercept, MUT:soft-nav-intercept-self,
// MUT:soft-nav-exclusions, MUT:soft-nav-fragment, MUT:soft-nav-inpage-entry,
// MUT:soft-nav-meta, MUT:soft-nav-onpush-order, MUT:soft-nav-fallback,
// MUT:soft-nav-mount-fallback, MUT:soft-nav-shell-gone,
// MUT:soft-nav-commit-phase, MUT:soft-nav-vt-order, MUT:soft-nav-vt-throw,
// MUT:soft-nav-vt-false, MUT:soft-nav-vt-fallback, MUT:soft-nav-vt-stale,
// MUT:soft-nav-stale-drop, MUT:soft-nav-popstate-push,
// MUT:soft-nav-popstate-inpage, MUT:soft-nav-install-once.
// All fixture fetches are stubs — the suite never touches a network.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { readHkRuntime } from "./registry";
import { installSoftNavigation } from "./softNavigation";

const CURRENT_PAGE_BODY = `
<div id="app"><p>old page</p></div>
<script type="application/json" id="lagrange-page-data">{"page":1}</script>
<a id="soft" href="/en/other.html">other</a>
<a id="anchored" href="/en/here.html#section">anchored</a>
<a id="fragment" href="/en/other.html#section">cross-page fragment</a>
<a id="self" target="_self" href="/en/other.html">self-targeted</a>
<a id="external" href="https://elsewhere.example/page.html">external</a>
<a id="asset" href="/assets/docs/style.css">asset</a>
<a id="blank" target="_blank" href="/en/other.html">blank</a>
<a id="download" download href="/en/other.html">download</a>
<a id="fast" href="/en/fast.html">fast</a>
`;

const NEXT_PAGE = `<html lang="ja"><head><title>Next · Docs</title>
<meta name="description" content="next page description"></head><body>
<div id="app"><p>new page</p></div>
<script type="application/json" id="lagrange-page-data">{"page":2}</script>
</body></html>`;

const FAST_PAGE = `<html lang="de"><head><title>Fast · Docs</title></head><body>
<div id="app"><p>fast page</p></div>
<script type="application/json" id="lagrange-page-data">{"page":3}</script>
</body></html>`;

let fetchMock: ReturnType<typeof vi.fn>;
const callbacks = {
  unmountPage: vi.fn(),
  rerun: vi.fn(async () => {}),
};

// The host implementation is a STABLE object (install-once keeps the first
// registration; mock resets below make it fresh per test). The two swap
// writers read the live document each time, so fixture rebuilds apply.
const hostImpl = {
  applyPayload: (payload: string): boolean => {
    const node = document.getElementById("lagrange-page-data");
    if (!node) return false;
    node.textContent = payload;
    return true;
  },
  applyMarkup: (markup: string): boolean => {
    const node = document.getElementById("app");
    if (!node) return false;
    node.innerHTML = markup;
    return true;
  },
  unmountPage: () => callbacks.unmountPage(),
  rerun: () => callbacks.rerun(),
};

function fixture(): void {
  document.title = "Old · Docs";
  document.documentElement.setAttribute("lang", "en");
  // The live head carries a description meta (the template always emits
  // one) — defaultApplyMeta rewrites it from the fetched page.
  // MUT:soft-nav-meta
  document.head
    .querySelector("meta[name=description]")
    ?.remove();
  const desc = document.createElement("meta");
  desc.setAttribute("name", "description");
  desc.setAttribute("content", "old page description");
  document.head.appendChild(desc);
  document.body.innerHTML = CURRENT_PAGE_BODY;
}

// Install ONCE at module scope: the host implementation is a stable
// object and the pipeline registers it idempotently — a per-test install
// would trip the R2 double-install warning in every test's stderr.
installSoftNavigation(hostImpl);

beforeEach(() => {
  // mockReset (not mockClear): a mockImplementation set by an earlier test
  // (the vanished-shell test removes #app) would otherwise LEAK into every
  // later test and silently turn each one into the fallback path.
  callbacks.unmountPage.mockReset();
  callbacks.rerun.mockReset();
  callbacks.rerun.mockImplementation(async () => {});
  fetchMock = vi.fn(async () => ({
    ok: true,
    status: 200,
    text: async () => NEXT_PAGE,
  }));
  vi.stubGlobal("fetch", fetchMock);
  fixture();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

function stubLocation(): {
  href: string;
  pathname: string;
  assigned: string[];
} {
  const stubbed = {
    href: "http://localhost:3000/en/here.html",
    origin: "http://localhost:3000",
    pathname: "/en/here.html",
    search: "",
    hash: "",
    assigned: [] as string[],
    // The router's fallbacks use BOTH shapes (`location.assign` and a raw
    // `location.href =` set — #224's own stub did the same). Recording both
    // means a fallback-path regression that swaps the shapes still lands in
    // the log (the toEqual pins survive), while "nothing happened" pins
    // (commit-phase) stay honest either way.
    assign(v: string) {
      this.assigned.push(String(v));
    },
  };
  // A plain object cannot observe `href =` writes — route them through a
  // setter that records them.
  let href = stubbed.href;
  Object.defineProperty(stubbed, "href", {
    configurable: true,
    get: () => href,
    set: (v: string) => {
      href = v;
      stubbed.assigned.push(v);
    },
  });
  vi.stubGlobal("location", stubbed);
  return stubbed;
}

function click(
  id: string,
  modifiers: {
    ctrlKey?: boolean;
    metaKey?: boolean;
    shiftKey?: boolean;
    altKey?: boolean;
  } = {},
): boolean {
  // Returns whether the event was default-prevented (i.e. intercepted).
  const anchor = document.getElementById(id)!;
  const event = new MouseEvent("click", {
    bubbles: true,
    cancelable: true,
    button: 0,
    ...modifiers,
  });
  anchor.dispatchEvent(event);
  return event.defaultPrevented;
}

/** Click an anchor the router should NOT act on — the SAFEST honest shape
 *  (R3 M9/M1): NO capture-stage preventDefault. The router's own listener
 *  opens with `if (event.defaultPrevented) return;`, so a capture
 *  preventDefault swallows the whole router and makes every gate
 *  assertion underneath vacuous (the entire modifier guard survived
 *  deletion that way). Here the event reaches the router untouched:
 *  with the gate intact the router skips AND preventDefaults (no default
 *  action); with the gate mutated away the router intercepts and drives
 *  the STUBBED fetch or the STUBBED location — both recorded, both
 *  observable after the flush (the interception enqueues its fetch on
 *  the microtask queue, so a synchronous assertion reads vacuously).
 *  Returns the stub's assign log — assert it stayed EMPTY. */
async function clickExcluded(
  id: string,
  modifiers: Record<string, boolean> = {},
): Promise<string[]> {
  const stubbed = stubLocation();
  click(id, modifiers);
  await new Promise((r) => setTimeout(r, 0));
  return stubbed.assigned;
}

describe("MUT: soft-nav-intercept", () => {
  it("intercepts a same-origin document link and swaps payload + markup", async () => {
    const pushSpy = vi.spyOn(window.history, "pushState").mockImplementation(() => {});

    expect(click("soft")).toBe(true);
    await vi.waitFor(() => {
      expect(callbacks.rerun).toHaveBeenCalledTimes(1);
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:3000/en/other.html",
      expect.objectContaining({ headers: { accept: "text/html" } }),
    );
    expect(callbacks.unmountPage).toHaveBeenCalledTimes(1);
    expect(document.getElementById("app")!.innerHTML).toContain("new page");
    expect(document.getElementById("app")!.innerHTML).not.toContain("old page");
    expect(document.getElementById("lagrange-page-data")!.textContent).toBe('{"page":2}');
    expect(pushSpy).toHaveBeenCalledWith({}, "", "http://localhost:3000/en/other.html");
    pushSpy.mockRestore();
  });

  it("unmounts the live page BEFORE the swap and hydrates AFTER it", async () => {
    // The observable is the SWAP ITSELF: each hook records what #app
    // contains at its moment, so the two orderings cannot pass swapped.
    const order: string[] = [];
    const appSnapshots: string[] = [];
    callbacks.unmountPage.mockImplementation(() => {
      order.push("unmount");
      appSnapshots.push(document.getElementById("app")!.innerHTML);
    });
    callbacks.rerun.mockImplementation(async () => {
      order.push("rerun");
      appSnapshots.push(document.getElementById("app")!.innerHTML);
    });
    click("soft");
    await vi.waitFor(() => expect(order).toEqual(["unmount", "rerun"]));
    // Unmount ran against the OLD page; rerun ran against the NEW markup
    // (that is the invariant the VT ordering bug violated).
    expect(appSnapshots[0]).toContain("old page");
    expect(appSnapshots[1]).toContain("new page");
  });

  it("MUT: soft-nav-meta — title, html lang and description follow the target page", async () => {
    // The #224 residual: a soft navigation used to leave the OLD page's
    // tab title and language behind. The defaults must rewrite all three
    // fields from the fetched document AFTER the swap commits.
    click("soft");
    await vi.waitFor(() => expect(callbacks.rerun).toHaveBeenCalledTimes(1));

    expect(document.title).toBe("Next · Docs");
    expect(document.documentElement.getAttribute("lang")).toBe("ja");
    expect(
      document.querySelector("meta[name=description]")?.getAttribute("content"),
    ).toBe("next page description");
  });

  it("scrolls to the top on a fresh navigation via the default onPush", async () => {
    // Ordering pin (R2): the scroll lands AFTER the URL commit and
    // OUTSIDE the swap — the viewport moves to the page the URL now
    // names, and a scroll is never baked into the transition frame.
    const order: string[] = [];
    const pushSpy = vi
      .spyOn(window.history, "pushState")
      .mockImplementation(() => {
        order.push("push");
      });
    // MUT:soft-nav-onpush-order
    const scrollSpy = vi.spyOn(window, "scrollTo").mockImplementation(() => {
      order.push("scroll");
    });
    click("soft");
    await vi.waitFor(() => expect(callbacks.rerun).toHaveBeenCalledTimes(1));
    expect(order).toEqual(["push", "scroll"]);
    pushSpy.mockRestore();
    scrollSpy.mockRestore();
  });

  it("MUT: soft-nav-fragment — a cross-page fragment link rides the FULL navigation", async () => {
    // The R2 S1: pushState cannot deliver the fragment scroll (the
    // browser's hash-jump only runs on a real navigation), so a
    // cross-page `guide.html#section` link soft-navigated to the TOP of
    // the target page. Fragment targets are now excluded at the gate —
    // the full MPA path handles the scroll natively. BOTH legs are
    // pinned (R3): the click gate (isSoftNavigable's hash line, flushed —
    // a synchronous fetch assertion read vacuously) and the programmatic
    // gate (push && hash inside navigate).
    const clickAssigned = await clickExcluded("fragment");
    expect(fetchMock).not.toHaveBeenCalled();
    expect(clickAssigned).toEqual([]);
    // The programmatic entry carries the same contract for fresh
    // navigations (popstate entries restore their own scroll through
    // scrollRestoration and stay soft).
    const stubbed = stubLocation();
    const { navigateTo } = await import("./softNavigation");
    await navigateTo("http://localhost:3000/en/other.html#section");
    expect(stubbed.assigned).toEqual(["http://localhost:3000/en/other.html#section"]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("reports counts to the runtime registry at commit, not at request", async () => {
    // R2: a superseded or failed navigation is not a soft navigation the
    // registry should count — the counter pulses at COMMIT. The module
    // counters persist across this file's tests, so the assertions read
    // DELTAS around this test's two navigations. readHkRuntime returns an
    // untyped meta record — the fields are our own shape; Number() makes
    // the arithmetic honest.
    const before = readHkRuntime("softNavigation");
    const softBefore = Number(before?.softNavs ?? 0);
    const fallbackBefore = Number(before?.fullNavFallbacks ?? 0);

    const stubbed = stubLocation();
    fetchMock.mockRejectedValue(new Error("network down"));

    click("soft");
    await vi.waitFor(() => {
      expect(stubbed.assigned).toEqual(["http://localhost:3000/en/other.html"]);
    });
    // The click fell back — the soft counter did NOT move.
    const afterFail = readHkRuntime("softNavigation");
    expect(Number(afterFail?.softNavs)).toBe(softBefore);
    expect(Number(afterFail?.fullNavFallbacks)).toBe(fallbackBefore + 1);

    fetchMock.mockResolvedValue({ ok: true, status: 200, text: async () => NEXT_PAGE });
    click("soft");
    await vi.waitFor(() => expect(callbacks.rerun).toHaveBeenCalledTimes(1));
    const afterCommit = readHkRuntime("softNavigation");
    expect(Number(afterCommit?.softNavs)).toBe(softBefore + 1);
    expect(Number(afterCommit?.fullNavFallbacks)).toBe(fallbackBefore + 1);
  });
});

describe("MUT: soft-nav-exclusions", () => {
  // Cross-ORIGIN is the one exclusion that cannot ride the honest click
  // shape above: an un-prevented external anchor click makes happy-dom
  // attempt a REAL navigation (network-dependent — measured in #224), so
  // MUT:soft-nav-exclusions
  // the external leg keeps the capture preventDefault (documenting the
  // intent; its gate mutations are covered by the programmatic leg —
  // navigateTo reaches navigate()'s own origin gate with no browser
  // default involved).
  const excluded: Array<[string]> = [["asset"], ["blank"], ["download"]];

  for (const [id] of excluded) {
    it(`never intercepts ${id} links`, async () => {
      // The assertion is "the ROUTER did not act" — not "the event was
      // not default-prevented". No capture preventDefault: the event
      // reaches the router untouched (see clickExcluded), and a deleted
      // gate shows up as a fetch or an assign. MUT:soft-nav-exclusions
      const assigned = await clickExcluded(id);
      expect(fetchMock).not.toHaveBeenCalled();
      expect(assigned).toEqual([]);
    });
  }

  it("never intercepts cross-origin links (click leg + programmatic gate)", async () => {
    // Click leg: the capture preventDefault keeps happy-dom off the
    // network; the flushed fetch pin documents the intent.
    const anchor = document.getElementById("external")!;
    anchor.addEventListener("click", (e) => e.preventDefault(), {
      once: true,
      capture: true,
    });
    stubLocation();
    anchor.dispatchEvent(
      new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 }),
    );
    await new Promise((r) => setTimeout(r, 0));
    expect(fetchMock).not.toHaveBeenCalled();

    // Programmatic leg — the origin gate's MUTATION pin (R3): the click
    // leg above cannot exercise the router (capture preventDefault), so
    // this leg drives navigate()'s origin gate directly. Deleting the
    // gate turns this into a fetch of the foreign URL, which the stub
    // records.
    const stubbed = stubLocation();
    const { navigateTo } = await import("./softNavigation");
    await navigateTo("https://elsewhere.example/page.html");
    expect(stubbed.assigned).toEqual(["https://elsewhere.example/page.html"]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("MUT: soft-nav-intercept-self — a target=_self link IS intercepted", async () => {
    // The R2 coverage gap: every exclusion asserted "no fetch", which a
    // gate that rejected everything would also satisfy. The intercepting
    // side of the target axis: `_self` is the explicit same-frame target
    // and must soft-navigate like a target-less link.
    const pushSpy = vi.spyOn(window.history, "pushState").mockImplementation(() => {});
    expect(click("self")).toBe(true);
    await vi.waitFor(() => expect(callbacks.rerun).toHaveBeenCalledTimes(1));
    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:3000/en/other.html",
      expect.objectContaining({ headers: { accept: "text/html" } }),
    );
    pushSpy.mockRestore();
  });

  it("never intercepts modifier-clicks (all four modifiers)", async () => {
    // R2: the guard is one condition over four keys — deleting any one of
    // meta/shift/alt previously kept the suite green because only ctrlKey
    // was exercised. Each modifier's un-prevented click is neutralized at
    // capture stage (real-browser behavior: a modifier-click is a
    // background-tab/bookmark gesture, never a same-frame navigation).
    // MUT:soft-nav-exclusions
    const matrix: Array<Record<string, boolean>> = [
      { ctrlKey: true },
      { metaKey: true },
      { shiftKey: true },
      { altKey: true },
    ];
    for (const modifiers of matrix) {
      fetchMock.mockClear();
      const assigned = await clickExcluded("soft", modifiers);
      expect(fetchMock).not.toHaveBeenCalled();
      expect(assigned).toEqual([]);
    }
  });

  it("never intercepts in-page anchors (same path + hash)", async () => {
    // The gate excludes ANY fragment target (see MUT: soft-nav-fragment);
    // the in-page anchor is that rule's same-page instance. Flushed pin
    // (R3): the router's footprint stays EMPTY — no fetch, no assign; the
    // browser's own default action handles the anchor scroll natively.
    const assigned = await clickExcluded("anchored");
    expect(fetchMock).not.toHaveBeenCalled();
    expect(assigned).toEqual([]);
  });

  it("MUT: soft-nav-inpage-entry — the programmatic entry no-ops on in-page anchors", async () => {
    // The R4 pocket: navigateTo("#section") used to ride the pre-install
    // assign — a full reload for a scroll the browser performs natively.
    // Same grace as the click gate, both before and after install.
    const stubbed = stubLocation();
    const { navigateTo } = await import("./softNavigation");

    await navigateTo("#section");
    expect(stubbed.assigned).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();

    // Post-install, a same path + search + hash-only href resolves inside
    // the live document — no fetch, no assign.
    await navigateTo("http://localhost:3000/en/here.html#section");
    expect(stubbed.assigned).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();

    // A REAL cross-page navigation still assigns (the guard is not a
    // blanket hash veto — the R2 fragment contract stands).
    await navigateTo("http://localhost:3000/en/other.html#section");
    expect(stubbed.assigned).toEqual(["http://localhost:3000/en/other.html#section"]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("popstate on a same-page fragment entry is a no-op (the browser scrolled natively)", async () => {
    // A fragment traversal (a.html#x ⇄ a.html#y) fires popstate as a
    // same-document scroll; fetching and swapping the identical page
    // would be pure waste. The gate's same-page check returns early.
    const stubbed = stubLocation();
    // Park the page on a same-page fragment entry (the write lands in the
    // log — clear it so only the ROUTER's footprint is measured).
    // MUT:soft-nav-popstate-inpage
    stubbed.href = "http://localhost:3000/en/here.html#section";
    stubbed.assigned.length = 0;

    window.dispatchEvent(new PopStateEvent("popstate"));
    await new Promise((r) => setTimeout(r, 0));

    expect(fetchMock).not.toHaveBeenCalled();
    expect(callbacks.rerun).not.toHaveBeenCalled();
    expect(stubbed.assigned).toEqual([]);
  });
});

describe("fallback ladder", () => {
  it("MUT: soft-nav-fallback — falls back to a full navigation when the fetch fails", async () => {
    const stubbed = stubLocation();
    fetchMock.mockRejectedValue(new Error("network down"));

    click("soft");
    await vi.waitFor(() => {
      expect(stubbed.assigned).toEqual(["http://localhost:3000/en/other.html"]);
    });
    // The page was never swapped — the fallback navigated instead.
    // MUT:soft-nav-fallback
    expect(document.getElementById("app")!.innerHTML).toContain("old page");
  });

  it("falls back when the fetched page is missing the payload", async () => {
    const stubbed = stubLocation();
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => "<html><body><div id='app'><p>no payload</p></div></body></html>",
    });

    click("soft");
    await vi.waitFor(() => {
      expect(stubbed.assigned).toEqual(["http://localhost:3000/en/other.html"]);
    });
    expect(document.getElementById("app")!.innerHTML).toContain("old page");
  });

  it("falls back when the fetch reports a non-OK status", async () => {
    const stubbed = stubLocation();
    fetchMock.mockResolvedValue({
      ok: false,
      status: 404,
      text: async () => "nope",
    });

    click("soft");
    await vi.waitFor(() => {
      expect(stubbed.assigned).toEqual(["http://localhost:3000/en/other.html"]);
    });
    expect(document.getElementById("app")!.innerHTML).toContain("old page");
  });

  it("MUT: soft-nav-mount-fallback — a mount failure after the swap re-navigates", async () => {
    // The other #224 residual dies here: the old pipeline logged a rerun
    // failure and moved on, leaving "URL advanced, page dead" — the boot
    // contract already ran on a document that can no longer satisfy it.
    // The pipeline must hand over to a full navigation of the target URL.
    const stubbed = stubLocation();
    callbacks.rerun.mockImplementation(async () => {
      throw new Error("hydration boom");
    });

    click("soft");
    await vi.waitFor(() => {
      expect(stubbed.assigned).toEqual(["http://localhost:3000/en/other.html"]);
    });
    // The mount DID run against the swapped page (the swap succeeded);
    // its failure is what triggered the rescue.
    expect(callbacks.rerun).toHaveBeenCalledTimes(1);
  });
});

describe("commit-phase errors", () => {
  it("MUT: soft-nav-commit-phase — a rerun success never re-navigates", async () => {
    fixture();
    // SPY ON THE href SETTER (not the fetch count): happy-dom's
    // Location.href setter drives its INTERNAL fetch — which never touches
    // the stubbed globalThis.fetch, so a fetch-count assertion is blind
    // to an assignment regression (verified by mutation in #224 round 5).
    // MUT:soft-nav-commit-phase
    const hrefAssignments: string[] = [];
    const loc = window.location as unknown as Record<string, unknown>;
    const ownDesc = Object.getOwnPropertyDescriptor(loc, "href");
    const protoDesc =
      ownDesc ??
      Object.getOwnPropertyDescriptor(Object.getPrototypeOf(loc), "href")!;
    const owner = ownDesc ? loc : Object.getPrototypeOf(loc);
    Object.defineProperty(owner, "href", {
      configurable: true,
      get() {
        return protoDesc.get!.call(loc);
      },
      set(v: string) {
        hrefAssignments.push(String(v));
      },
    });

    try {
      click("soft");
      await vi.waitFor(() => {
        expect(document.getElementById("app")!.innerHTML).toContain("new page");
      });
      // The commit phase stays on the new page: NO location.href
      // assignment (a re-navigation would white-flash back), and the
      // swapped payload is intact.
      expect(hrefAssignments, "a commit-phase re-navigation happened").toEqual([]);
      expect(document.getElementById("app")!.innerHTML).toContain("new page");
    } finally {
      Object.defineProperty(owner, "href", protoDesc);
    }

    // Second leg (R3): the STUBBED-location shape. The fallbacks use
    // `location.assign` — a regression swapping an assign for a raw href
    // set would escape the href-setter spy above on the non-stub path and
    // slip past the stub's assign-only log. The stub records BOTH shapes,
    // so a successful commit must leave the log empty on this path too.
    fixture();
    const bothShapes = stubLocation();
    click("soft");
    await vi.waitFor(() => {
      expect(document.getElementById("app")!.innerHTML).toContain("new page");
    });
    expect(bothShapes.assigned, "a commit-phase navigation happened on the stubbed path").toEqual([]);
    expect(document.getElementById("app")!.innerHTML).toContain("new page");
  });

  it("a vanished shell hands over to a full navigation (no VT leg)", async () => {
    fixture();
    // Deploy-window shape: the outgoing app is unmounted, then the swap
    // finds no `#app`. Swallowing that leaves the reader on a blank page
    // whose URL already moved — and the target page's boot watcher could
    // never fire. The honest exit is a plain navigation.
    // MUT:soft-nav-shell-gone
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    callbacks.unmountPage.mockImplementation(() => {
      document.getElementById("app")?.remove();
    });
    const locationStub = stubLocation();
    locationStub.assigned.length = 0;

    try {
      click("soft");
      await vi.waitFor(() => {
        expect(locationStub.assigned).toEqual(["http://localhost:3000/en/other.html"]);
      });
      // The page was NOT left half-committed: no rerun against a missing
      // shell, no metadata write against a dead document.
      expect(callbacks.rerun).not.toHaveBeenCalled();
      expect(document.title).toBe("Old · Docs");
    } finally {
      errSpy.mockRestore();
    }
  });
});

describe("View Transition branch", () => {
  it("MUT: soft-nav-vt-order — hydrates the NEW markup when the VT callback is deferred", async () => {
    fixture();
    // happy-dom has no startViewTransition; stub one whose update callback
    // runs a tick LATER (the real Chromium shape). If the pipeline reruns
    // before awaiting updateCallbackDone, rerun sees the OLD markup.
    let callbackRan = false;
    const deferred: Array<() => void> = [];
    (document as unknown as Record<string, unknown>).startViewTransition = (
      cb: () => void,
    ) => {
      deferred.push(cb);
      return {
        updateCallbackDone: (async () => {
          await Promise.resolve();
          cb();
          callbackRan = true;
        })(),
      };
    };

    let sawNewMarkup = false;
    callbacks.rerun.mockImplementation(async () => {
      sawNewMarkup = document.getElementById("app")!.innerHTML.includes("new page");
    });

    try {
      click("soft");
      await vi.waitFor(() => expect(callbackRan).toBe(true));
      await vi.waitFor(() => expect(callbacks.rerun).toHaveBeenCalledTimes(1));
      expect(sawNewMarkup, "rerun hydrated the OLD markup (VT ordering bug)").toBe(true);
    } finally {
      delete (document as unknown as Record<string, unknown>).startViewTransition;
    }
  });

  it("MUT: soft-nav-vt-throw — a throwing update callback still leaves a live page", async () => {
    fixture();
    // Chromium rejects BOTH updateCallbackDone and ready when the update
    // callback throws, and the outgoing app is already unmounted by then —
    // an unguarded await would abandon the reader on a blank, unmounted
    // document. The pipeline must fall back to swapping directly.
    let threw = false;
    (document as unknown as Record<string, unknown>).startViewTransition = () => {
      threw = true;
      return {
        updateCallbackDone: Promise.reject(new Error("vt callback boom")),
      };
    };
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    try {
      click("soft");
      await vi.waitFor(() => expect(threw).toBe(true));
      await vi.waitFor(() => expect(callbacks.rerun).toHaveBeenCalledTimes(1));
      // The page is LIVE and swapped despite the rejected transition.
      expect(document.getElementById("app")!.innerHTML).toContain("new page");
      expect(document.getElementById("lagrange-page-data")!.textContent).toBe('{"page":2}');
    } finally {
      errSpy.mockRestore();
      delete (document as unknown as Record<string, unknown>).startViewTransition;
    }
  });

  it("MUT: soft-nav-vt-false — a RESOLVED transition whose swap failed still re-navigates", async () => {
    fixture();
    // `updateCallbackDone` resolving says "the callback RAN", not "the
    // swap LANDED" (a vanished shell makes the swap return false inside a
    // perfectly resolved transition). Treating resolution as success
    // would pushState and hydrate a dead page.
    (document as unknown as Record<string, unknown>).startViewTransition = (
      cb: () => void,
    ) => {
      return {
        updateCallbackDone: (async () => {
          cb();
        })(),
      };
    };
    callbacks.unmountPage.mockImplementation(() => {
      document.getElementById("app")?.remove();
    });
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const locationStub = stubLocation();
    locationStub.assigned.length = 0;

    try {
      click("soft");
      await vi.waitFor(() => {
        expect(locationStub.assigned).toEqual(["http://localhost:3000/en/other.html"]);
      });
      expect(callbacks.rerun, "a dead shell must not be hydrated").not.toHaveBeenCalled();
      expect(document.title).toBe("Old · Docs");
    } finally {
      errSpy.mockRestore();
      delete (document as unknown as Record<string, unknown>).startViewTransition;
    }
  });

  it("MUT: soft-nav-vt-fallback — a failed retry after a rejected transition still navigates", async () => {
    fixture();
    // Reaching this branch needs updateCallbackDone to reject AND the
    // retry swap to fail. The outgoing app's removal makes the retry
    // fail; the pipeline must then hand over to a plain navigation
    // instead of leaving a silent dead page.
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    let transitionRan = false;
    (document as unknown as Record<string, unknown>).startViewTransition = () => {
      transitionRan = true;
      return { updateCallbackDone: Promise.reject(new Error("vt boom")) };
    };
    callbacks.unmountPage.mockImplementation(() => {
      document.getElementById("app")?.remove();
    });
    const locationStub = stubLocation();
    locationStub.assigned.length = 0;

    try {
      click("soft");
      await vi.waitFor(() => expect(transitionRan).toBe(true));
      await vi.waitFor(() => {
        expect(locationStub.assigned).toEqual(["http://localhost:3000/en/other.html"]);
      });
      expect(callbacks.rerun, "a dead shell must not be hydrated").not.toHaveBeenCalled();
    } finally {
      errSpy.mockRestore();
      delete (document as unknown as Record<string, unknown>).startViewTransition;
    }
  });
});

describe("popstate", () => {
  it("re-runs soft navigation on back WITHOUT pushing", async () => {
    fixture();
    // The entry being returned to is a DOCUMENT page (the gate sends
    // non-document entries to a full navigation, by design) — stub the
    // location the popstate re-fetches.
    stubLocation();
    // happy-dom's history.back() does NOT dispatch popstate, so the
    // gesture is simulated directly with the event the browser would
    // fire. pushState must never run on this path. MUT:soft-nav-popstate-push
    const pushSpy = vi.spyOn(window.history, "pushState");

    window.dispatchEvent(new PopStateEvent("popstate"));
    await vi.waitFor(() => expect(callbacks.rerun).toHaveBeenCalledTimes(1));

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      location.href,
      expect.objectContaining({ headers: { accept: "text/html" } }),
    );
    expect(pushSpy).not.toHaveBeenCalled();
    pushSpy.mockRestore();
  });
});

describe("stale navigation", () => {
  it("drops an older navigation whose SLOW fetch resolves after a newer one commits", async () => {
    fixture();
    // R2 fix: the previous shape stored AND resolved the slow promise in
    // the same tick, so the slow navigation completed on the same
    // microtask queue and the test never exercised the seq gate. The slow
    // leg now stays genuinely PENDING until the newer navigation has
    // committed — the drop must be observable. MUT:soft-nav-stale-drop
    let releaseSlow: (() => void) | undefined;
    fetchMock.mockImplementation(async (url: string) => {
      if (String(url).endsWith("other.html")) {
        await new Promise<void>((resolve) => {
          releaseSlow = resolve;
        });
        return { ok: true, status: 200, text: async () => NEXT_PAGE };
      }
      return { ok: true, status: 200, text: async () => FAST_PAGE };
    });

    click("soft"); // slow navigation for other.html — parks inside fetch
    click("fast"); // a newer navigation: the slow one must lose
    await vi.waitFor(() => expect(callbacks.rerun).toHaveBeenCalledTimes(1));
    // The committed page is the FAST one.
    expect(document.getElementById("lagrange-page-data")!.textContent).toContain('"page":3');

    releaseSlow?.();
    await new Promise((r) => setTimeout(r, 0));
    // The slow leg resolved AFTER the fast one committed: still dropped.
    expect(callbacks.rerun).toHaveBeenCalledTimes(1);
    expect(document.getElementById("lagrange-page-data")!.textContent).toContain('"page":3');
  });

  it("MUT: soft-nav-vt-stale — a superseded VT-pending navigation never swaps or pushes", async () => {
    // The R2-found stale-commit pocket: nothing between the VT request
    // and the post-await code carried the seq gate, so a navigation
    // superseded while its transition callback was still pending would
    // swap STALE markup and pushState the stale URL once the callback
    // finally fired. Both the callback and the post-await continuation
    // must yield to the newer navigation.
    fixture();
    // Distinct payloads: the slow leg (other.html) carries page 2, the
    // fast leg (fast.html) page 3 — the final state must be page 3.
    fetchMock.mockImplementation(async (url: string) => ({
      ok: true,
      status: 200,
      text: async () => (String(url).endsWith("fast.html") ? FAST_PAGE : NEXT_PAGE),
    }));
    const pending: Array<{ cb: () => void; resolve: () => void }> = [];
    (document as unknown as Record<string, unknown>).startViewTransition = (
      cb: () => void,
    ) => {
      let resolveCb!: () => void;
      const done = new Promise<void>((r) => {
        resolveCb = r;
      });
      pending.push({ cb, resolve: resolveCb });
      return { updateCallbackDone: done };
    };
    const pushSpy = vi.spyOn(window.history, "pushState").mockImplementation(() => {});
    // The location stub is LOAD-BEARING (R3 M3): the post-await seq gate
    // routes a superseded navigation into the `!committed` fallback, whose
    // `location.assign(stale-href)` is INVISIBLE without a recording stub —
    // the assertion suite (push count / rerun count / content) stayed
    // green with the gate deleted. The stale leg must not assign either.
    const staleLocation = stubLocation();

    // Cleanup is unconditional: a mid-test failure that left the VT stub
    // in place leaked into the next test (measured — the parked callback
    // swallowed its click). MUT:soft-nav-vt-stale
    try {
      click("soft"); // nav 1 — its VT callback parks
      await vi.waitFor(() => expect(pending.length).toBe(1));
      click("fast"); // nav 2 — the newer navigation
      await vi.waitFor(() => expect(pending.length).toBe(2));

      pending[1]!.cb(); // fast's swap runs inside its callback
      pending[1]!.resolve(); // fast's updateCallbackDone settles
      await vi.waitFor(() => {
        expect(callbacks.rerun).toHaveBeenCalledTimes(1);
        expect(document.getElementById("app")!.innerHTML).toContain("fast page");
      });
      expect(pushSpy).toHaveBeenCalledTimes(1);

      // NOW the stale transition fires — it must stand down completely:
      // no swap, no push, and no fallback assign fighting the newer nav.
      pending[0]!.cb();
      pending[0]!.resolve();
      await new Promise((r) => setTimeout(r, 0));
      expect(pushSpy).toHaveBeenCalledTimes(1);
      expect(callbacks.rerun).toHaveBeenCalledTimes(1);
      expect(document.getElementById("app")!.innerHTML).toContain("fast page");
      expect(document.getElementById("lagrange-page-data")!.textContent).toContain('"page":3');
      expect(staleLocation.assigned).toEqual([]);
    } finally {
      pushSpy.mockRestore();
      delete (document as unknown as Record<string, unknown>).startViewTransition;
    }
  });
});

describe("installSoftNavigation identity", () => {
  it("a second install is a LOUD no-op (one page, one router)", () => {
    // R2: the silent no-op was indistinguishable from success — a host
    // that double-boots with different options must see why the second
    // never took effect. R4: BOTH halves are pinned — the second host
    // carries SPIES, so "the second never wins" is observable, not just
    // "the first answered". MUT:soft-nav-install-once
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const secondHost = {
      applyPayload: vi.fn(() => false),
      applyMarkup: vi.fn(() => false),
      unmountPage: vi.fn(),
      rerun: vi.fn(async () => {}),
    };
    installSoftNavigation(secondHost);
    expect(warnSpy).toHaveBeenCalledTimes(1);
    expect(warnSpy.mock.calls[0]?.[0]).toContain("already installed");
    // The ORIGINAL host still answers: a click routes to the first
    // install's callbacks, not the second's — and the second's spies
    // never move. MUT:soft-nav-install-once
    click("soft");
    return vi
      .waitFor(() => expect(callbacks.rerun).toHaveBeenCalledTimes(1))
      .then(() => {
        expect(secondHost.unmountPage).not.toHaveBeenCalled();
        expect(secondHost.applyPayload).not.toHaveBeenCalled();
        expect(secondHost.applyMarkup).not.toHaveBeenCalled();
        expect(secondHost.rerun).not.toHaveBeenCalled();
      })
      .finally(() => {
        warnSpy.mockRestore();
      });
  });
});

describe("navigateTo before install", () => {
  it("rides the plain navigation when the host has not booted", async () => {
    // A fresh module registry isolates the module-scoped handoff.
    vi.resetModules();
    const { navigateTo: freshNavigateTo } = await import("./softNavigation");
    const stubbed = stubLocation();
    await freshNavigateTo("http://localhost:3000/en/other.html");
    expect(stubbed.assigned).toEqual(["http://localhost:3000/en/other.html"]);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
