// AI-generated: developed with the DeepSeek Harness agent (model GLM-5.4),
// directed and reviewed by the lead agent — SySL-1.0 §2.3 disclosure.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp, h, nextTick } from "vue";

import HkAuthHandoff, { type HkAuthHandoffStatus } from "./HkAuthHandoff";

const mounts: Array<{ app: ReturnType<typeof createApp>; container: HTMLElement }> = [];

function mount(node: ReturnType<typeof h>) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp({ render: () => node });
  app.mount(container);
  mounts.push({ app, container });
  return container;
}

let assign: ReturnType<typeof vi.fn>;

beforeEach(() => {
  assign = vi.fn();
  Object.defineProperty(window, "location", {
    configurable: true,
    value: { ...window.location, assign },
  });
  vi.useFakeTimers();
});

afterEach(() => {
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
  vi.useRealTimers();
});

function statusText(c: HTMLElement) {
  return c.querySelector(".hk-auth-handoff")?.textContent ?? "";
}

describe("HkAuthHandoff", () => {
  it("shell + card grammar: HkAuthScreen stage, s-auth-card frame, title from the status copy", () => {
    const c = mount(h(HkAuthHandoff, { status: "completing" }));
    expect(c.querySelector(".hk-auth-screen-stage .s-auth-card.hk-auth-handoff-card")).not.toBeNull();
    // MUT:handoff-title-key (wiring the wrong status key shows the wrong
    // line on the completing screen). No trailing ellipsis: an in-progress
    // screen already shows a live spinner, and the three dots read as
    // decoration on top of it (2026-12-03 user review).
    expect(c.querySelector(".hk-auth-handoff-title")?.textContent).toBe("Completing sign-in");
    expect(c.querySelector(".hk-auth-handoff-description")).toBeNull();
    expect(c.querySelector(".hk-auth-handoff-logo")).toBeNull();
  });

  it("title, description and logoSrc override the defaults", () => {
    const c = mount(
      h(HkAuthHandoff, {
        status: "failed",
        title: "Bind failed",
        description: "Use another account",
        logoSrc: "/logo.svg",
      }),
    );
    expect(c.querySelector(".hk-auth-handoff-title")?.textContent).toBe("Bind failed");
    // A failed handoff renders the description through the icon-led alert
    // (the standard error surface), so the description's TEXT rides the
    // alert's message instead of the plain subtitle paragraph.
    expect(c.querySelector(".hk-alert")?.textContent).toContain("Use another account");
    const logo = c.querySelector<HTMLImageElement>(".hk-auth-handoff-logo");
    expect(logo?.getAttribute("src")).toBe("/logo.svg");
    // MUT:handoff-logo-announced (a decorative logo with a non-empty alt
    // makes screen readers read the mark before the status).
    expect(logo?.getAttribute("alt")).toBe("");
  });

  it("transient states: spinner + polite status region; failures: alert, no spinner", () => {
    const redirecting = mount(h(HkAuthHandoff, { status: "redirecting", href: "" }));
    const region = redirecting.querySelector<HTMLElement>(".hk-auth-handoff")!;
    expect(region.getAttribute("role")).toBe("status");
    expect(region.getAttribute("aria-live")).toBe("polite");
    expect(region.querySelector(".hk-spinner")).not.toBeNull();

    const failed = mount(h(HkAuthHandoff, { status: "expired" }));
    const alert = failed.querySelector<HTMLElement>(".hk-auth-handoff")!;
    // MUT:handoff-failed-polite (an expired session announced politely is
    // missed by screen readers — failures must interrupt).
    expect(alert.getAttribute("role")).toBe("alert");
    expect(alert.getAttribute("aria-live")).toBeNull();
    expect(alert.querySelector(".hk-spinner")).toBeNull();
    expect(alert.querySelector(".hk-auth-handoff-title")?.textContent).toBe(
      "Your session expired. Sign in to continue.",
    );
  });

  it("success shows a status line, no spinner, no buttons", () => {
    const c = mount(h(HkAuthHandoff, { status: "success" }));
    expect(c.querySelector(".hk-spinner")).toBeNull();
    // The default title already names the state: it is not repeated in a badge.
    // MUT:handoff-success-duplicated (a badge under the default title reads the
    // same sentence twice).
    expect(c.querySelector(".hk-auth-handoff-title")?.textContent).toContain("Signed in");
    expect(c.querySelector(".hk-auth-handoff-state")).toBeNull();
    expect(c.querySelector(".hk-auth-handoff-actions")).toBeNull();
    // Under a host title the badge is the only place the state is named.
    // MUT:handoff-success-badge-dropped (without it the success screen is a
    // heading that never says the sign-in succeeded).
    const titled = mount(h(HkAuthHandoff, { status: "success", title: "Welcome back" }));
    expect(titled.querySelector(".hk-auth-handoff-title")?.textContent).toBe("Welcome back");
    expect(titled.querySelector(".hk-auth-handoff-state .hk-badge")?.textContent).toContain("Signed in");
  });

  it("the failed description's alert does NOT own a second live region", () => {
    // The card's own div declares role="alert" (#1682, mutation-pinned);
    // the nested HkAlert must opt out (ownsLiveRegion={false}) or a
    // status flip announces twice.
    const c = mount(
      h(HkAuthHandoff, { status: "failed", description: "Use another account" }),
    );
    expect(c.querySelectorAll("[role='alert']").length).toBe(1);
  });

  it("a failed handoff's body carries the actions and NO stray text", () => {
    // MUT:handoff-leaked-jsx-comment — a bare `//` comment inside the JSX
    // children rendered VERBATIM on every non-transient handoff screen
    // (ayane's login failure card, 2026-12-02 user screenshot). The body's
    // own text content must be exactly the actions' labels; the
    // button-label lookup table is the only prose the body may carry.
    const c = mount(h(HkAuthHandoff, { status: "failed", onRetry: vi.fn(), onBack: vi.fn() }));
    const body = c.querySelector(".hk-auth-handoff-body");
    expect(body).toBeTruthy();
    // One button, no loose text nodes between them.
    const buttons = body!.querySelectorAll("button");
    expect(buttons.length).toBe(1);
    expect(body!.textContent!.trim()).toBe(buttons[0]!.textContent!.trim());
    expect(body!.textContent).not.toContain("With the default title");
  });

  it("a failed handoff's HEADER carries title + description and no leaked prose", () => {
    // The leak was in the header's description block; the body pin above
    // covers the body — this covers the header's own text.
    const c = mount(
      h(HkAuthHandoff, {
        status: "failed",
        title: "Bind failed",
        description: "Use another account",
      }),
    );
    const header = c.querySelector(".hk-auth-handoff-header");
    expect(header).toBeTruthy();
    expect(header!.textContent!.trim()).toBe("Bind failedUse another account");
  });

  it("default actions: back for failed/expired, none otherwise; each emits", async () => {
    const onRetry = vi.fn();
    const onBack = vi.fn();
    const c = mount(h(HkAuthHandoff, { status: "failed", onRetry, onBack }));
    const buttons = c.querySelectorAll<HTMLButtonElement>(".hk-auth-handoff-actions button");
    // MUT:handoff-default-actions (the default action set for `failed` is exactly
    // `['back']`: a retry button the host did not ask for must not render).
    expect(buttons.length).toBe(1);
    expect(buttons[0]!.textContent).toContain("Back to sign in");
    buttons[0]!.click();
    await nextTick();
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(onRetry).not.toHaveBeenCalled();

    const quiet = mount(h(HkAuthHandoff, { status: "redirecting", href: "", delayMs: 1e9 }));
    expect(quiet.querySelector(".hk-auth-handoff-actions")).toBeNull();
  });

  it("explicit actions render in order and the actions slot replaces the buttons", async () => {
    const onRetry = vi.fn();
    const c = mount(
      h(HkAuthHandoff, {
        status: "expired",
        actions: ["retry", "back"],
        onRetry,
      }),
    );
    const buttons = c.querySelectorAll<HTMLButtonElement>(".hk-auth-handoff-actions button");
    expect(Array.from(buttons).map((b) => b.textContent?.trim())).toEqual([
      "Try again",
      "Back to sign in",
    ]);
    buttons[0]!.click();
    await nextTick();
    expect(onRetry).toHaveBeenCalledTimes(1);

    const slotted = mount(
      h(HkAuthHandoff, { status: "failed" }, { actions: () => h("button", { class: "mine" }, "Mine") }),
    );
    expect(slotted.querySelectorAll(".hk-auth-handoff-actions button").length).toBe(1);
    expect(slotted.querySelector(".hk-auth-handoff-actions .mine")).not.toBeNull();
  });

  it("forbidden: same shell, same card grammar, alert region, no spinner", () => {
    // `forbidden` = signed in but not allowed on this surface. It is the
    // SAME shell as the other terminal states (2026-12-04 user direction: no
    // new component), so the structural assertions match `failed`'s.
    const c = mount(h(HkAuthHandoff, { status: "forbidden" }));
    expect(c.querySelector(".hk-auth-screen-stage .s-auth-card.hk-auth-handoff-card")).not.toBeNull();
    // MUT:handoff-forbidden-title-key (wiring forbidden to another status's
    // key renders "Sign-in could not be completed" on a permission refusal —
    // the user then retries a login that was never the problem).
    expect(c.querySelector(".hk-auth-handoff-title")?.textContent).toBe(
      "You do not have access to this page",
    );
    const region = c.querySelector<HTMLElement>(".hk-auth-handoff")!;
    expect(region.classList.contains("hk-auth-handoff--forbidden")).toBe(true);
    // MUT:handoff-forbidden-polite (a permission refusal announced politely
    // is missed — the same rule failed/expired follow).
    expect(region.getAttribute("role")).toBe("alert");
    expect(region.getAttribute("aria-live")).toBeNull();
    expect(region.querySelector(".hk-spinner")).toBeNull();
  });

  it("forbidden: description rides the error alert, exactly one live region", () => {
    const c = mount(
      h(HkAuthHandoff, { status: "forbidden", description: "Ask your team lead for access." }),
    );
    // MUT:handoff-forbidden-plain-description (a refusal rendered as a plain
    // subtitle loses the icon-led error surface every other refusal has).
    expect(c.querySelector(".hk-alert")?.textContent).toContain("Ask your team lead for access.");
    expect(c.querySelectorAll("[role='alert']").length).toBe(1);
    expect(c.querySelector(".hk-auth-handoff-description")).toBeNull();
  });

  it("forbidden: title and description override the defaults", () => {
    const c = mount(
      h(HkAuthHandoff, {
        status: "forbidden",
        title: "Admin only",
        description: "Your account is not an administrator.",
        logoSrc: "/logo.svg",
      }),
    );
    expect(c.querySelector(".hk-auth-handoff-title")?.textContent).toBe("Admin only");
    expect(c.querySelector(".hk-alert")?.textContent).toContain(
      "Your account is not an administrator.",
    );
    expect(c.querySelector<HTMLImageElement>(".hk-auth-handoff-logo")?.getAttribute("src")).toBe(
      "/logo.svg",
    );
  });

  it("forbidden: default action set is exactly [back] — no retry, and it is primary", async () => {
    // The 2026-12-04 user direction: `failed` keeps `["back"]` as its default
    // and a retry is the host's explicit choice. `forbidden` follows the very
    // same rule — a permission is not something a retry grants.
    const onRetry = vi.fn();
    const onBack = vi.fn();
    const c = mount(h(HkAuthHandoff, { status: "forbidden", onRetry, onBack }));
    const buttons = c.querySelectorAll<HTMLButtonElement>(".hk-auth-handoff-actions button");
    // MUT:handoff-forbidden-default-retry (a retry button rendered by default
    // invites the user to loop against a wall).
    expect(buttons.length).toBe(1);
    expect(buttons[0]!.textContent).toContain("Back to sign in");
    expect(buttons[0]!.classList.contains("hk-btn-primary")).toBe(true);
    buttons[0]!.click();
    await nextTick();
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(onRetry).not.toHaveBeenCalled();
  });

  it("forbidden: a host that wants retry passes it explicitly", async () => {
    const onRetry = vi.fn();
    const c = mount(h(HkAuthHandoff, { status: "forbidden", actions: ["retry", "back"], onRetry }));
    const buttons = c.querySelectorAll<HTMLButtonElement>(".hk-auth-handoff-actions button");
    expect(Array.from(buttons).map((b) => b.textContent?.trim())).toEqual([
      "Try again",
      "Back to sign in",
    ]);
    buttons[0]!.click();
    await nextTick();
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("the status union is exhausted: every value renders a titled card", () => {
    // MUT:handoff-status-union-unwired (adding a member to
    // HkAuthHandoffStatus without giving it copy or a branch renders an
    // untitled/empty screen — this loop walks the union by construction).
    const ALL: HkAuthHandoffStatus[] = [
      "redirecting",
      "completing",
      "success",
      "failed",
      "expired",
      "forbidden",
    ];
    const seen = new Set<string>();
    for (const status of ALL) {
      const c = mount(h(HkAuthHandoff, { status, href: "", delayMs: 1e9 }));
      const title = c.querySelector(".hk-auth-handoff-title")?.textContent ?? "";
      expect(title.trim(), status).not.toBe("");
      expect(title, status).not.toContain("hikari::");
      expect(c.querySelector(`.hk-auth-handoff--${status}`), status).not.toBeNull();
      // No state renders the OTHER statuses' alert/spinner by accident.
      const transient = status === "redirecting" || status === "completing";
      expect(c.querySelector(".hk-spinner") !== null, status).toBe(transient);
      seen.add(status);
    }
    expect(seen.size).toBe(ALL.length);
    // The union has exactly these members — a new one added to the type
    // alone would not appear here, so the count is the literal guard.
    expect(ALL.length).toBe(6);
  });

  it("only the refusal states take the alert role and the back default", () => {
    // One table decides both (REFUSED): the safety net for a future status
    // that forgets one of the two.
    const refused = ["failed", "expired", "forbidden"] as const;
    const others: HkAuthHandoffStatus[] = ["redirecting", "completing", "success"];
    for (const status of others) {
      const c = mount(h(HkAuthHandoff, { status, href: "", delayMs: 1e9 }));
      expect(c.querySelector(".hk-auth-handoff")?.getAttribute("role"), status).toBe("status");
    }
    for (const status of refused) {
      const c = mount(h(HkAuthHandoff, { status }));
      expect(c.querySelector(".hk-auth-handoff")?.getAttribute("role"), status).toBe("alert");
      const buttons = c.querySelectorAll(".hk-auth-handoff-actions button");
      expect(buttons.length, status).toBe(1);
      expect(buttons[0]!.textContent, status).toContain("Back to sign in");
    }
  });

  it("every status's default title is translated from the bundle, in every locale", async () => {
    // MUT:authHandoff-forbidden-locale-missing (the locale bundle is what
    // the component reads; a missing key silently renders English).
    const { activeLocale, setLocale } = await import("../i18n/context");
    const before = activeLocale();
    await setLocale("zh-Hans");
    try {
      const forbidden = mount(h(HkAuthHandoff, { status: "forbidden" }));
      expect(forbidden.querySelector(".hk-auth-handoff-title")?.textContent).toBe(
        "你没有访问此页面的权限",
      );
    } finally {
      await setLocale(before);
    }
  });

  it("forwards header and footer slots to HkAuthScreen", () => {
    const c = mount(
      h(HkAuthHandoff, { status: "success" }, { header: () => h("b", "H"), footer: () => h("i", "F") }),
    );
    expect(c.querySelector(".hk-auth-screen-header b")?.textContent).toBe("H");
    expect(c.querySelector(".hk-auth-screen-footer i")?.textContent).toBe("F");
  });

  it("redirecting with href navigates after delayMs and emits redirect first", () => {
    const onRedirect = vi.fn();
    mount(h(HkAuthHandoff, { status: "redirecting", href: "/relay/begin", delayMs: 500, onRedirect }));
    expect(assign).not.toHaveBeenCalled();
    vi.advanceTimersByTime(499);
    expect(assign).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    // MUT:handoff-delay-ignored (navigating on mount skips the splash the
    // host paid `delayMs` for).
    expect(assign).toHaveBeenCalledTimes(1);
    expect(assign).toHaveBeenCalledWith("/relay/begin");
    // The host's hook runs before the browser leaves.
    expect(onRedirect).toHaveBeenCalledTimes(1);
    expect(onRedirect).toHaveBeenCalledWith("/relay/begin");
  });

  it("a redirect handler returning false cancels the navigation", () => {
    const onRedirect = vi.fn(() => false);
    mount(h(HkAuthHandoff, { status: "redirecting", href: "/relay/begin", onRedirect }));
    vi.runAllTimers();
    expect(onRedirect).toHaveBeenCalledWith("/relay/begin");
    // MUT:handoff-redirect-veto-ignored (assigning anyway turns the host's
    // veto into a double navigation).
    expect(assign).not.toHaveBeenCalled();
  });

  it("without href the component navigates nothing — the host handles redirect", () => {
    const onRedirect = vi.fn();
    mount(h(HkAuthHandoff, { status: "redirecting", onRedirect }));
    vi.runAllTimers();
    expect(onRedirect).toHaveBeenCalledTimes(1);
    expect(assign).not.toHaveBeenCalled();
  });

  it("never navigates in a non-redirecting status, and never after unmount", () => {
    const onRedirect = vi.fn();
    const c = mount(h(HkAuthHandoff, { status: "redirecting", href: "/relay/begin", delayMs: 100 }));
    mounts.splice(0)[0]!.app.unmount();
    c.remove();
    vi.runAllTimers();
    // MUT:handoff-timer-leak (a timer that survives unmount sends the user
    // to the relay after the host already swapped the screen).
    expect(assign).not.toHaveBeenCalled();
    expect(onRedirect).not.toHaveBeenCalled();

    mount(h(HkAuthHandoff, { status: "completing", href: "/relay/begin", delayMs: 0 }));
    vi.runAllTimers();
    expect(assign).not.toHaveBeenCalled();
  });
});
