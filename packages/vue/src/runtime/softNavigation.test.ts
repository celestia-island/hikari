// @vitest-environment happy-dom
// Soft-navigation pipeline tests: interception, exclusions, payload +
// markup swap, metadata follow, history handoff, stale-navigation drops,
// and the full-navigation fallback ladder. MUT anchors:
// MUT:soft-nav-intercept, MUT:soft-nav-exclusions, MUT:soft-nav-fallback,
// MUT:soft-nav-meta, MUT:soft-nav-mount-fallback. All fixture fetches
// are stubs — the suite never touches a network.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { installSoftNavigation } from "./softNavigation";

const CURRENT_PAGE_BODY = `
<div id="app"><p>old page</p></div>
<script type="application/json" id="lagrange-page-data">{"page":1}</script>
<a id="soft" href="/en/other.html">other</a>
<a id="anchored" href="/en/here.html#section">anchored</a>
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
  document.head
    .querySelector("meta[name=description]")
    ?.remove();
  const desc = document.createElement("meta");
  desc.setAttribute("name", "description");
  desc.setAttribute("content", "old page description");
  document.head.appendChild(desc);
  document.body.innerHTML = CURRENT_PAGE_BODY;
}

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
  installSoftNavigation(hostImpl);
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
    // The router's fallbacks use `location.assign`; the stub records it.
    assign(v: string) {
      this.assigned.push(String(v));
    },
  };
  vi.stubGlobal("location", stubbed);
  return stubbed;
}

function click(
  id: string,
  modifiers: { ctrlKey?: boolean; metaKey?: boolean } = {},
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
    const scrollSpy = vi
      .spyOn(window, "scrollTo")
      .mockImplementation(() => {});
    click("soft");
    await vi.waitFor(() => expect(callbacks.rerun).toHaveBeenCalledTimes(1));
    expect(scrollSpy).toHaveBeenCalledWith(0, 0);
    scrollSpy.mockRestore();
  });
});

describe("MUT: soft-nav-exclusions", () => {
  const excluded: Array<[string]> = [["external"], ["asset"], ["blank"], ["download"]];

  for (const [id] of excluded) {
    it(`never intercepts ${id} links`, () => {
      // The assertion is "the ROUTER did not act" — not "the event was not
      // default-prevented". A capture-stage preventDefault keeps happy-dom
      // from starting a REAL navigation for the un-prevented anchor
      // (a genuine DNS attempt against the RFC-2606 domain makes the suite
      // network-dependent), so defaultPrevented is trivially true here and
      // carries no information; the router's own footprint (no fetch) is
      // the pin. MUT:soft-nav-exclusions
      const anchor = document.getElementById(id)!;
      anchor.addEventListener("click", (e) => e.preventDefault(), {
        once: true,
        capture: true,
      });
      click(id);
      expect(fetchMock).not.toHaveBeenCalled();
    });
  }

  it("never intercepts modifier-clicks", () => {
    expect(click("soft", { ctrlKey: true })).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("never intercepts in-page anchors (same path + hash)", () => {
    // The same-page check compares against the CURRENT location, so the
    // stub parks the page on the anchor's own path first.
    const stubbed = stubLocation();
    stubbed.pathname = "/en/here.html";
    // The pin is the router's own footprint: an in-page anchor needs no
    // fetch, and happy-dom's default handling of the un-prevented click
    // must stay untouched (defaultPrevented carries no information here —
    // see the exclusion notes above).
    click("anchored");
    expect(fetchMock).not.toHaveBeenCalled();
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
  });

  it("a vanished shell hands over to a full navigation (no VT leg)", async () => {
    fixture();
    // Deploy-window shape: the outgoing app is unmounted, then the swap
    // finds no `#app`. Swallowing that leaves the reader on a blank page
    // whose URL already moved — and the target page's boot watcher could
    // never fire. The honest exit is a plain navigation.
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
    // fire. pushState must never run on this path.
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
  it("drops an older navigation that resolves after a newer one", async () => {
    fixture();
    let releaseSlow: ((value: unknown) => void) | undefined;
    fetchMock.mockImplementation(async (url: string) => {
      if (String(url).endsWith("other.html")) {
        return new Promise((resolve) => {
          releaseSlow = resolve;
          resolve({ ok: true, status: 200, text: async () => NEXT_PAGE });
        });
      }
      return { ok: true, status: 200, text: async () => NEXT_PAGE };
    });

    click("soft"); // slow navigation for other.html
    click("fast"); // a newer navigation: the slow one must lose
    await vi.waitFor(() => expect(callbacks.rerun).toHaveBeenCalledTimes(1));

    releaseSlow?.(undefined);
    await new Promise((r) => setTimeout(r, 0));
    expect(callbacks.rerun).toHaveBeenCalledTimes(1);
  });
});

describe("installSoftNavigation identity", () => {
  it("a second install is a no-op (one page, one router)", () => {
    installSoftNavigation({
      applyPayload: () => false,
      applyMarkup: () => false,
      unmountPage: () => {},
      rerun: async () => {},
    });
    // The ORIGINAL host still answers: a click routes to the first
    // install's callbacks, not the second's.
    click("soft");
    return vi.waitFor(() => expect(callbacks.rerun).toHaveBeenCalledTimes(1));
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
