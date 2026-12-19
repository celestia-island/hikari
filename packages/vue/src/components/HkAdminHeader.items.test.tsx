/**
  * END-TO-END pin for HkAdminHeader's host-owned `items` prop over the REAL
  * HkMenu (HkAdminHeader.test.tsx stubs the menu): the host rows REPLACE
  * every built-in row (avatar, language, frontend link, logout — even with
  * all of their props and slots supplied), a selection re-emits as
  * `select(key, item)` with the very row object the host passed (cascade
  * leaves included), the `item-trailing` slot is forwarded only while
  * `items` is supplied, and the pending-identity force-sign-out row still
  * wins over host rows.
  *
  * AI-generated (GLM-5.4 via DeepSeek Harness), 2026-12-19 — SySL-1.0 §2.3.
  */

import { afterEach, describe, expect, it } from "vitest";
import { createApp, h, nextTick } from "vue";
import { HkAdminHeader } from "./HkAdminHeader";
import type { HkMenuItem } from "./HkMenu";

const CHILD: HkMenuItem = { key: "acct:b", label: "bee" };
const BRANCH: HkMenuItem = {
  key: "accounts",
  label: "Accounts",
  children: [{ key: "acct:a", label: "Ada" }, CHILD],
};
const LANG: HkMenuItem = { key: "lang", label: "Language", children: [{ key: "lang:en", label: "English", checked: true }] };
const SHARE: HkMenuItem = { key: "share", label: "Share" };
const HOST_ITEMS: HkMenuItem[] = [LANG, SHARE, BRANCH];

const mounts: Array<{ app: ReturnType<typeof createApp>; container: HTMLElement }> = [];

const popouts = () => Array.from(document.querySelectorAll(".hk-select-popout")) as HTMLElement[];

function rootLevel(): HTMLElement {
  const level = popouts()[0]?.querySelector('.hk-menu-level[role="menu"]');
  if (!(level instanceof HTMLElement)) throw new Error("the dropdown must be mounted");
  return level;
}

const labels = (level: HTMLElement) =>
  Array.from(level.children).map((el) =>
    el.classList.contains("hk-menu-slot") ? "band:head" : `row:${el.querySelector(".hk-menu-label")?.textContent ?? el.textContent?.trim()}`,
  );

async function click(el: Element | null) {
  el?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 0));
  await nextTick();
}

const avatarButton = (c: HTMLElement) => c.querySelector('button[aria-haspopup]') as HTMLButtonElement | null;

/** A signed-in header with EVERY built-in prop and slot supplied plus the
  *  host `items` — the replacement pin needs all the stand-down triggers
  *  present. */
function mountHostItems(opts: { identity?: boolean; trailing?: boolean; trailingAll?: boolean; items?: boolean } = {}) {
  const selected: Array<{ key: string; item: HkMenuItem }> = [];
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp({
    render: () =>
      h(
        HkAdminHeader,
        {
          username: opts.identity === false ? "" : "ada",
          userEmail: opts.identity === false ? "" : "ada@example.test",
          signingInLabel: "Signing in…",
          forceSignOutLabel: "Sign out",
          localeOptions: [{ code: "en", label: "English" }],
          goToFrontendLabel: "Frontend",
          logoutLabel: "Log out",
          ...(opts.items === false ? {} : { items: HOST_ITEMS }),
          onSelect: (key: string, item: HkMenuItem) => selected.push({ key, item }),
        } as never,
        {
          "avatar-modal": () => h("div", { class: "host-avatar-modal" }, "editor"),
          ...(opts.trailing
            ? {
                "item-trailing": ({ item }: { item: HkMenuItem }) =>
                  opts.trailingAll || item.key.startsWith("acct:")
                    ? [h("button", { type: "button", class: "host-more" }, "more")]
                    : [],
              }
            : {}),
        } as never,
      ),
  });
  app.mount(container);
  mounts.push({ app, container });
  return { container, selected };
}

afterEach(async () => {
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
  window.history.replaceState(null, "");
  await new Promise((resolve) => setTimeout(resolve, 0));
  document.body
    .querySelectorAll(".hk-select-popout, .hk-select-sheet-panel, .hk-select-sheet-scrim")
    .forEach((el) => el.remove());
});

describe("HkAdminHeader items (real menu, end to end)", () => {
  it("renders exactly the host rows — every built-in row stands down", async () => {
    // MUT:host-items-replace-builtins — the avatar editor slot, the locale
    // options, the frontend label and the logout label are ALL supplied,
    // yet the root level holds only the identity band and the two host
    // rows: no Avatar, no built-in Language cascade, no Frontend, no
    // Log out.
    const { container } = mountHostItems();
    await click(avatarButton(container));
    expect(labels(rootLevel())).toEqual(["band:head", "row:Language", "row:Share", "row:Accounts"]);
    expect(rootLevel().querySelector('[data-danger="true"]'), "no built-in logout row").toBeNull();
    expect(popouts()[0].querySelector("svg.lucide-camera, svg.lucide-languages"), "no built-in glyphs").toBeNull();
  });

  it("re-emits a host row selection as select(key, item) with the host's own row object", async () => {
    // MUT:select-emits-item — the payload is the item object the host
    // passed (reference equality), not a header-made copy.
    const { container, selected } = mountHostItems();
    await click(avatarButton(container));
    const shareRow = Array.from(rootLevel().children).find((el) => el.textContent?.includes("Share"))!;
    await click(shareRow);
    expect(selected).toEqual([{ key: "share", item: SHARE }]);
    expect(selected[0].item).toBe(SHARE);
  });

  it("re-emits a cascade leaf with ITS row object", async () => {
    // MUT:cascade-select — the branch opens its cascade panel and the
    // leaf's selection carries the leaf (not the branch, not a stub).
    const { container, selected } = mountHostItems();
    await click(avatarButton(container));
    const branchRow = Array.from(rootLevel().children).find((el) => el.textContent?.includes("Accounts"))!;
    await click(branchRow);
    expect(popouts().length, "root + cascade").toBe(2);
    const bee = Array.from(popouts()[1].querySelectorAll(".hk-menu-row")).find((r) => r.textContent?.includes("bee"))!;
    await click(bee);
    expect(selected).toEqual([{ key: "acct:b", item: CHILD }]);
    expect(selected[0].item).toBe(CHILD);
  });

  it("forwards item-trailing only while items is supplied", async () => {
    // MUT:trailing-forwarded-with-items MUT:trailing-not-forwarded-without-items —
    // with `items`, the account rows inside the cascade carry the host
    // lane (as div[role=menuitem]); without `items`, the same slot is
    // never consulted and no lane renders anywhere.
    const withItems = mountHostItems({ trailing: true });
    await click(avatarButton(withItems.container));
    const branchRow = Array.from(rootLevel().children).find((el) => el.textContent?.includes("Accounts"))!;
    await click(branchRow);
    const ada = Array.from(popouts()[1].querySelectorAll(".hk-menu-row")).find((r) => r.textContent?.includes("Ada"))!;
    expect(ada.tagName).toBe("DIV");
    expect(ada.querySelector(".hk-menu-row-trailing button.host-more")).toBeTruthy();

    // The no-items mount fills the slot for EVERY row: a forwarded slot
    // would hang a lane on each built-in row here.
    const withoutItems = mountHostItems({ trailing: true, trailingAll: true, items: false });
    await click(avatarButton(withoutItems.container));
    expect(labels(rootLevel())).toEqual(["band:head", "row:Avatar", "row:Language", "row:Frontend", "row:Log out"]);
    expect(popouts()[0].querySelector(".hk-menu-row-trailing"), "no lane without items").toBeNull();
  });

  it("keeps the pending-identity force-sign-out row above host rows", async () => {
   // MUT:pending-wins — no username and no email: the single escape row
   // is all the menu shows, host items included.
   const { container } = mountHostItems({ identity: false });
   await click(avatarButton(container));
   expect(labels(rootLevel())).toEqual(["band:head", "row:Sign out"]);
  });

  it("dispatches the pending-identity escape row while items is supplied", async () => {
    // MUT:pending-escape-dispatches — the escape row is a BUILT-IN key the
    // menu shows over host rows; its press must reach onForceSignOut (the
    // no-items menu's behaviour), not the host `select` emit. A host-owned
    // rows branch that swallows it leaves a row that does nothing in the
    // fetchUser race it exists for (mut lane S1, PR #2011).
    let forced = 0;
    const selected: string[] = [];
    const container = document.createElement("div");
    document.body.appendChild(container);
    const app = createApp({
      render: () =>
        h(
          HkAdminHeader,
          {
            signingInLabel: "Signing in…",
            forceSignOutLabel: "Sign out",
            items: HOST_ITEMS,
            onForceSignOut: () => { forced += 1; },
            onSelect: (key: string) => selected.push(key),
          } as never,
        ),
    });
    app.mount(container);
    mounts.push({ app, container });
    await click(avatarButton(container));
    const escape = Array.from(rootLevel().children).find((el) => el.textContent?.includes("Sign out"))!;
    await click(escape);
    expect(forced, "the escape row reaches the force-sign-out handler").toBe(1);
    expect(selected, "and never reports as a host selection").toEqual([]);
  });
});
