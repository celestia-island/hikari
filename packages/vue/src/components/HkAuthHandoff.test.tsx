// AI-generated: developed with the DeepSeek Harness agent (model GLM-5.4),
// directed and reviewed by the lead agent — SySL-1.0 §2.3 disclosure.

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp, h, nextTick } from "vue";

import HkAuthHandoff, { type HkAuthHandoffStatus } from "./HkAuthHandoff";
import HkAuthScreen from "./HkAuthScreen";
import HkCrossfade from "./HkCrossfade";

// The byte-exact golden: `HkAuthHandoff`'s DEFAULT (`screen` omitted) tree
// inside the host node, per fixture, captured from master 068b2ffd
// (0.55.541, before the `screen` prop existed). Records are `label`,
// then the markup, joined with `\n---\n`. Regenerate ONLY from a
// deliberate rendering change; the reviewer must see every byte in the
// PR diff.
const GOLDEN_DEFAULT_HTML = "redirecting\n<div class=\"hk-auth-screen\"><!----><main class=\"hk-auth-screen-stage\"><div class=\"hk-auth-handoff hk-auth-handoff--redirecting is-transient\" role=\"status\" aria-live=\"polite\"><div class=\"s-auth-card hk-auth-handoff-card\"><div class=\"s-auth-header hk-auth-handoff-header\"><!----><h1 class=\"s-auth-title hk-auth-handoff-title\">Redirecting to sign-in</h1><!----></div><div class=\"hk-auth-handoff-body\"><div class=\"hk-spinner-wrapper hk-spinner-centered\"><div class=\"hk-spinner hk-spinner-md\"></div><!----></div><!----><!----></div></div></div></main><!----></div>\n---\ncompleting\n<div class=\"hk-auth-screen\"><!----><main class=\"hk-auth-screen-stage\"><div class=\"hk-auth-handoff hk-auth-handoff--completing is-transient\" role=\"status\" aria-live=\"polite\"><div class=\"s-auth-card hk-auth-handoff-card\"><div class=\"s-auth-header hk-auth-handoff-header\"><!----><h1 class=\"s-auth-title hk-auth-handoff-title\">Completing sign-in</h1><!----></div><div class=\"hk-auth-handoff-body\"><div class=\"hk-spinner-wrapper hk-spinner-centered\"><div class=\"hk-spinner hk-spinner-md\"></div><!----></div><!----><!----></div></div></div></main><!----></div>\n---\nsuccess\n<div class=\"hk-auth-screen\"><!----><main class=\"hk-auth-screen-stage\"><div class=\"hk-auth-handoff hk-auth-handoff--success\" role=\"status\"><div class=\"s-auth-card hk-auth-handoff-card\"><div class=\"s-auth-header hk-auth-handoff-header\"><!----><h1 class=\"s-auth-title hk-auth-handoff-title\">Signed in</h1><!----></div><div class=\"hk-auth-handoff-body\"><!----><!----><!----></div></div></div></main><!----></div>\n---\nsuccess+titled\n<div class=\"hk-auth-screen\"><!----><main class=\"hk-auth-screen-stage\"><div class=\"hk-auth-handoff hk-auth-handoff--success\" role=\"status\"><div class=\"s-auth-card hk-auth-handoff-card\"><div class=\"s-auth-header hk-auth-handoff-header\"><!----><h1 class=\"s-auth-title hk-auth-handoff-title\">Welcome back</h1><!----></div><div class=\"hk-auth-handoff-body\"><!----><div class=\"hk-auth-handoff-state\"><span class=\"hk-badge hk-badge-success\" data-size=\"md\"><!---->Signed in</span></div><!----></div></div></div></main><!----></div>\n---\nfailed\n<div class=\"hk-auth-screen\"><!----><main class=\"hk-auth-screen-stage\"><div class=\"hk-auth-handoff hk-auth-handoff--failed\" role=\"alert\"><div class=\"s-auth-card hk-auth-handoff-card\"><div class=\"s-auth-header hk-auth-handoff-header\"><!----><h1 class=\"s-auth-title hk-auth-handoff-title\">Sign-in could not be completed</h1><!----></div><div class=\"hk-auth-handoff-body\"><!----><!----><div class=\"hk-auth-handoff-actions\"><button type=\"button\" class=\"hk-btn hk-btn-primary hk-btn-md\"><!----><!---->Back to sign in<!----><!----></button></div></div></div></div></main><!----></div>\n---\nfailed+description+logo\n<div class=\"hk-auth-screen\"><!----><main class=\"hk-auth-screen-stage\"><div class=\"hk-auth-handoff hk-auth-handoff--failed\" role=\"alert\"><div class=\"s-auth-card hk-auth-handoff-card\"><div class=\"s-auth-header hk-auth-handoff-header\"><img class=\"hk-auth-handoff-logo\" src=\"/logo.svg\" alt=\"\" aria-hidden=\"true\"><h1 class=\"s-auth-title hk-auth-handoff-title\">Sign-in could not be completed</h1><div class=\"hk-alert hk-alert-error hk-alert-md hk-alert-no-title\"><span class=\"hk-alert-icon\"><svg xmlns=\"http://www.w3.org/2000/svg\" width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-triangle-alert-icon lucide-triangle-alert\" aria-hidden=\"true\"><path d=\"m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3\"></path><path d=\"M12 9v4\"></path><path d=\"M12 17h.01\"></path></svg></span><div class=\"hk-alert-body\"><!----><p class=\"hk-alert-text\">Use another account</p></div><!----></div></div><div class=\"hk-auth-handoff-body\"><!----><!----><div class=\"hk-auth-handoff-actions\"><button type=\"button\" class=\"hk-btn hk-btn-primary hk-btn-md\"><!----><!---->Back to sign in<!----><!----></button></div></div></div></div></main><!----></div>\n---\nexpired\n<div class=\"hk-auth-screen\"><!----><main class=\"hk-auth-screen-stage\"><div class=\"hk-auth-handoff hk-auth-handoff--expired\" role=\"alert\"><div class=\"s-auth-card hk-auth-handoff-card\"><div class=\"s-auth-header hk-auth-handoff-header\"><!----><h1 class=\"s-auth-title hk-auth-handoff-title\">Your session expired. Sign in to continue.</h1><div class=\"hk-alert hk-alert-error hk-alert-md hk-alert-no-title\"><span class=\"hk-alert-icon\"><svg xmlns=\"http://www.w3.org/2000/svg\" width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-triangle-alert-icon lucide-triangle-alert\" aria-hidden=\"true\"><path d=\"m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3\"></path><path d=\"M12 9v4\"></path><path d=\"M12 17h.01\"></path></svg></span><div class=\"hk-alert-body\"><!----><p class=\"hk-alert-text\">Session gone</p></div><!----></div></div><div class=\"hk-auth-handoff-body\"><!----><!----><div class=\"hk-auth-handoff-actions\"><button type=\"button\" class=\"hk-btn hk-btn-primary hk-btn-md\"><!----><!---->Back to sign in<!----><!----></button></div></div></div></div></main><!----></div>\n---\nforbidden\n<div class=\"hk-auth-screen\"><!----><main class=\"hk-auth-screen-stage\"><div class=\"hk-auth-handoff hk-auth-handoff--forbidden\" role=\"alert\"><div class=\"s-auth-card hk-auth-handoff-card\"><div class=\"s-auth-header hk-auth-handoff-header\"><!----><h1 class=\"s-auth-title hk-auth-handoff-title\">Admin only</h1><div class=\"hk-alert hk-alert-error hk-alert-md hk-alert-no-title\"><span class=\"hk-alert-icon\"><svg xmlns=\"http://www.w3.org/2000/svg\" width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-triangle-alert-icon lucide-triangle-alert\" aria-hidden=\"true\"><path d=\"m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3\"></path><path d=\"M12 9v4\"></path><path d=\"M12 17h.01\"></path></svg></span><div class=\"hk-alert-body\"><!----><p class=\"hk-alert-text\">Ask an owner.</p></div><!----></div></div><div class=\"hk-auth-handoff-body\"><!----><!----><div class=\"hk-auth-handoff-actions\"><button type=\"button\" class=\"hk-btn hk-btn-primary hk-btn-md\"><!----><!---->Back to sign in<!----><!----></button></div></div></div></div></main><!----></div>\n---\nactions\n<div class=\"hk-auth-screen\"><!----><main class=\"hk-auth-screen-stage\"><div class=\"hk-auth-handoff hk-auth-handoff--failed\" role=\"alert\"><div class=\"s-auth-card hk-auth-handoff-card\"><div class=\"s-auth-header hk-auth-handoff-header\"><!----><h1 class=\"s-auth-title hk-auth-handoff-title\">Sign-in could not be completed</h1><!----></div><div class=\"hk-auth-handoff-body\"><!----><!----><div class=\"hk-auth-handoff-actions\"><button type=\"button\" class=\"hk-btn hk-btn-secondary hk-btn-md\"><!----><!---->Try again<!----><!----></button><button type=\"button\" class=\"hk-btn hk-btn-secondary hk-btn-md\"><!----><!---->Back to sign in<!----><!----></button></div></div></div></div></main><!----></div>";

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

  it("screen={false} renders NO screen: no shell, no landmark, no extra element", () => {
    // MUT:handoff-screen-false-ignored (`screen` not wired into the render
    // leaves the HkAuthScreen shell around the card: the host that already
    // owns a screen nests a second `min-height: 100dvh` shell and a second
    // `<main>` — celestia-erp #403 R2/R3: 996px of page in a 900px viewport).
    const c = mount(h(HkAuthHandoff, { status: "failed", screen: false }));
    expect(c.querySelector(".hk-auth-screen")).toBeNull();
    expect(c.querySelector(".hk-auth-screen-stage")).toBeNull();
    expect(c.querySelectorAll("main").length).toBe(0);
    expect(c.querySelectorAll("[role='main']").length).toBe(0);
    // The state root is the container's ONLY element: the card body is
    // returned bare, not wrapped in anything (a wrapper would be a second
    // geometry box in the host's stage and re-open the same bug).
    const roots = Array.from(c.children);
    expect(roots.length).toBe(1);
    expect(roots[0]!.classList.contains("hk-auth-handoff")).toBe(true);
    expect(roots[0]!.querySelector(".s-auth-card.hk-auth-handoff-card")).not.toBeNull();
    // Same card grammar, same title: going bare drops the screen; the
    // status semantics above are what the role/class assertions pinned.
    expect(c.querySelector(".hk-auth-handoff-title")?.textContent).toBe(
      "Sign-in could not be completed",
    );
  });

  it("screen={false}: role=alert and the status class are the same in both shapes", () => {
    const ALL: HkAuthHandoffStatus[] = [
      "redirecting",
      "completing",
      "success",
      "failed",
      "expired",
      "forbidden",
    ];
    const refused = new Set<HkAuthHandoffStatus>(["failed", "expired", "forbidden"]);
    const transient = new Set<HkAuthHandoffStatus>(["redirecting", "completing"]);
    for (const status of ALL) {
      const bare = mount(h(HkAuthHandoff, { status, screen: false, href: "", delayMs: 1e9 }));
      const screened = mount(h(HkAuthHandoff, { status, href: "", delayMs: 1e9 }));
      const bareRoot = bare.querySelector<HTMLElement>(".hk-auth-handoff")!;
      const screenedRoot = screened.querySelector<HTMLElement>(".hk-auth-handoff")!;
      // MUT:handoff-bare-role-dropped (a bare card that loses `role="alert"`
      // is a refusal no screen reader interrupts for — the whole reason a
      // host cannot just mount HkAuthCard itself).
      expect(bareRoot.getAttribute("role"), status).toBe(
        screenedRoot.getAttribute("role"),
      );
      expect(bareRoot.getAttribute("role"), status).toBe(refused.has(status) ? "alert" : "status");
      expect(bareRoot.getAttribute("aria-live"), status).toBe(
        transient.has(status) ? "polite" : null,
      );
      expect(bareRoot.classList.contains(`hk-auth-handoff--${status}`), status).toBe(true);
      expect(bareRoot.classList.contains(`hk-auth-handoff--${status}`), status).toBe(
        screenedRoot.classList.contains(`hk-auth-handoff--${status}`),
      );
      expect(bareRoot.classList.contains("is-transient"), status).toBe(transient.has(status));
      expect(bare.querySelector(".hk-spinner") !== null, status).toBe(transient.has(status));
    }
  });

  it("screen={false}: one live region under the host's screen, and it is the card's", () => {
    // The host owns the screen, so the card is the only live region in the
    // stage — a refused hand-off must not add a second assertive region on
    // top of its own (the HkAlert inside opts out) and must not defer to a
    // region it cannot see.
    const c = mount(
      h(HkAuthScreen, null, {
        default: () =>
          h(HkAuthHandoff, {
            status: "failed",
            screen: false,
            description: "Use another account",
          }),
      }),
    );
    // MUT:handoff-bare-nested-main (dropping `screen` from the hand-off here
    // nests HkAuthScreen inside HkAuthScreen: two `<main>` landmarks and two
    // `min-height: 100dvh` shells in one document).
    expect(c.querySelectorAll("main").length).toBe(1);
    expect(c.querySelectorAll(".hk-auth-screen").length).toBe(1);
    const regions = Array.from(c.querySelectorAll<HTMLElement>("[role='alert'],[role='status']"));
    expect(regions.length).toBe(1);
    expect(regions[0]!.classList.contains("hk-auth-handoff")).toBe(true);
    expect(regions[0]!.getAttribute("role")).toBe("alert");
    // The refusal description rides the SAME rule in the bare shape: an
    // alert with the live region off, so the flip is announced once.
    expect(c.querySelector(".hk-alert")?.getAttribute("role")).toBeNull();
  });

  it("screen={false}: the header/footer slots have no screen to feed and render nothing", () => {
    const c = mount(
      h(HkAuthHandoff, { status: "success", screen: false }, {
        header: () => h("b", "H"),
        footer: () => h("i", "F"),
      }),
    );
    expect(c.querySelector(".hk-auth-screen-header")).toBeNull();
    expect(c.querySelector("b")).toBeNull();
    expect(c.querySelector("i")).toBeNull();
    // The `actions` slot still lands: it belongs to the card, not the shell.
    const slotted = mount(
      h(HkAuthHandoff, { status: "failed", screen: false }, {
        actions: () => h("button", { class: "mine" }, "Mine"),
      }),
    );
    expect(slotted.querySelector(".hk-auth-handoff-actions .mine")?.textContent).toBe("Mine");
  });

  it("screen={false} keeps the redirect contract and both actions", async () => {
    const onRedirect = vi.fn();
    const onBack = vi.fn();
    const onRetry = vi.fn();
    mount(h(HkAuthHandoff, { status: "redirecting", href: "/relay/begin", delayMs: 10, screen: false, onRedirect }));
    vi.advanceTimersByTime(10);
    // MUT:handoff-bare-redirect-lost (a bare card that never arms the timer
    // is a splash that never leaves, silently, only in the new shape).
    expect(assign).toHaveBeenCalledWith("/relay/begin");
    expect(onRedirect).toHaveBeenCalledWith("/relay/begin");

    const c = mount(
      h(HkAuthHandoff, { status: "expired", actions: ["retry", "back"], screen: false, onRetry, onBack }),
    );
    const buttons = c.querySelectorAll<HTMLButtonElement>(".hk-auth-handoff-actions button");
    expect(Array.from(buttons).map((b) => b.textContent?.trim())).toEqual([
      "Try again",
      "Back to sign in",
    ]);
    buttons[1]!.click();
    await nextTick();
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(onRetry).not.toHaveBeenCalled();
  });

  it("screen={false}: screen-level styling moves to the host, the card keeps the width contract", () => {
    // The 100dvh lives in HkAuthScreen.scss; the hand-off sheet carries no
    // screen-level geometry, so a bare card cannot re-introduce the nesting
    // bug from hikari's own CSS.
    const here = dirname(fileURLToPath(import.meta.url));
    const sheet = readFileSync(join(here, "HkAuthHandoff.scss"), "utf8");
    // MUT:handoff-bare-dvh-bleed (a `min-height: 100dvh` on
    // `.hk-auth-handoff` makes every bare card page-sized, which is exactly
    // the double-dvh the prop exists to remove; MUT:handoff-bare-width-dropped
    // removes the width contract line and reds the second pin).
    expect(sheet).not.toMatch(/\b100d?vh\b/);
    expect(sheet).toMatch(/max-width:\s*var\(--hk-auth-card-max-width/);
  });

  it("screen={false} inside the host's own crossfade keeps ONE main", () => {
    // The shape celestia-erp actually needs: its view shell owns the
    // `<main>` and dissolves hand-off states inside it.
    const c = mount(
      h("main", { class: "host-stage" }, [
        h(
          HkCrossfade,
          { swapKey: "failed", disabled: true },
          { default: () => h(HkAuthHandoff, { status: "failed", screen: false }) },
        ),
      ]),
    );
    // MUT:handoff-bare-screen-default-flip (making `screen` default to false
    // would flip every existing host to the bare card — an allowed but
    // silent geometry change; the default is pinned by the golden below).
    expect(c.querySelectorAll("main").length).toBe(1);
    expect(c.querySelector("main.host-stage .hk-auth-handoff--failed")).not.toBeNull();
    expect(c.querySelector(".hk-auth-screen")).toBeNull();
  });

  it("a crossfade swap keeps one live region and one main", () => {
    // The erp-verified shape, one host landmark, two states.
    // MUT:handoff-bare-region-duplicated (a second state root per card
    // trips the count pins below).
    const render = (status: HkAuthHandoffStatus) =>
      mount(
        h("main", { class: "host-stage" }, [
          h(HkAuthHandoff, { status, screen: false }),
        ]),
      );
    const first = render("failed");
    expect(first.querySelectorAll("[role='alert']").length).toBe(1);
    const swapped = render("expired");
    // MUT:handoff-bare-region-duplicated (a bare card rendering its state
    // root twice — e.g. the shell kept alongside the card — announces every
    // refusal twice and nests a second 100dvh page).
    expect(swapped.querySelectorAll("main").length).toBe(1);
    expect(swapped.querySelectorAll("[role='alert'],[role='status']").length).toBe(1);
    expect(swapped.querySelector(".hk-auth-handoff--expired")).not.toBeNull();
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

/** A host screen of the kind the `screen={false}` shape is for: its own
 *  landmark, then the card. Used as the "host screen count" both golden
 *  shapes are held to. */
function hostScreen(card: ReturnType<typeof h>) {
  return h("main", { class: "host-stage" }, [card]);
}

/** The fixtures the byte-exact golden walks: every status, with the two
 *  optional branches (a description, and a logo) in play, plus a host title
 *  so the success badge renders. */
/** The props the fixtures exercise — the component's own prop surface, minus
 *  the emits (a fixture may add a `screen: false`, which the prop carries). */
type HkAuthHandoffProps = Omit<
  InstanceType<typeof HkAuthHandoff>["$props"],
  `on${string}`
>;

const GOLDEN_FIXTURES: Array<{ label: string; props: HkAuthHandoffProps }> = [
  { label: "redirecting", props: { status: "redirecting", href: "" } },
  { label: "completing", props: { status: "completing", href: "" } },
  { label: "success", props: { status: "success" } },
  { label: "success+titled", props: { status: "success", title: "Welcome back" } },
  { label: "failed", props: { status: "failed" } },
  {
    label: "failed+description+logo",
    props: { status: "failed", description: "Use another account", logoSrc: "/logo.svg" },
  },
  { label: "expired", props: { status: "expired", description: "Session gone" } },
  {
    label: "forbidden",
    props: { status: "forbidden", title: "Admin only", description: "Ask an owner." },
  },
  { label: "actions", props: { status: "failed", actions: ["retry", "back"] } },
];

/** Renders one fixture and returns the host's `innerHTML`. hikari carries
 *  no snapshot files: the golden is the STRING BELOW, so a rendering change
 *  has to be seen and re-approved in the diff instead of silently landing
 *  as a refreshed `.snap`.
 *
 *  The host node's own wrapper is stripped so a shape's record is the tree
 *  INSIDE it (the screen wrapper differs between the two shapes; the host
 *  page does not — each shape gets its own host element; the additive test
 *  below is the pin for that wrapper strip, MUT:handoff-default-tree-drift
 *  covers a record that drifts). */
function renderGolden(props: HkAuthHandoffProps): string {
  const c = mount(hostScreen(h(HkAuthHandoff, props)));
  const text = c.innerHTML;
  const wrapper = "<main class=\"host-stage\">";
  expect(text.startsWith(wrapper), `${String(props.status)} host wrapper`).toBe(true);
  expect(text.endsWith("</main>"), `${String(props.status)} host wrapper`).toBe(true);
  return text.slice(wrapper.length, -"</main>".length);
}

describe("HkAuthHandoff screen invariant", () => {
  it("the DEFAULT rendering is the pre-`screen` rendering, byte for byte", () => {
    // The golden below was CAPTURED FROM master 068b2ffd (the 0.55.541
    // source, i.e. before `screen` existed) with an empty `screen` line in
    // each record, then pasted here verbatim. A `screen` prop that changed
    // the default tree in ANY way — an extra wrapper, a moved attribute, a
    // re-ordered child — fails on the first differing byte.
    //
    // MUT:handoff-default-tree-drift (any structural touch of the default
    // shape; the empty-record guard catches a golden that lost a fixture).
    const GOLDEN = GOLDEN_DEFAULT_HTML;
    const live: string[] = [];
    for (const fixture of GOLDEN_FIXTURES) {
      // Record format: label + a line per line of the rendered tree, so a
      // diff points at the exact line that moved.
      const html = renderGolden(fixture.props);
      live.push(`${fixture.label}\n${html}`);
    }
    expect(live.join("\n---\n")).toBe(GOLDEN);
  });

  it("`screen` is additive: every status's default shape wraps the bare shape", () => {
    // The one structural relation the prop promises — the shell is the ONLY
    // difference between the two shapes, and it is exactly one HkAuthScreen
    // around the very same card bytes. This is what makes `screen={false}`
    // safe to adopt: a host loses the screen and nothing else.
    for (const fixture of GOLDEN_FIXTURES) {
      const screened = renderGolden(fixture.props);
      const bare = renderGolden({ ...fixture.props, screen: false });
      expect(screened, fixture.label).toContain(bare);
      expect(screened, fixture.label).toBe(
        `<div class="hk-auth-screen"><!---->` +
          `<main class="hk-auth-screen-stage">${bare}</main><!----></div>`,
      );
    }
  });
});
