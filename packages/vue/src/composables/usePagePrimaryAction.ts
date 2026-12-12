// AI-generated: developed with the DeepSeek Harness agent (model GLM-5.4); human-directed.
import { h, type Ref } from "vue";

import HkButton from "../components/HkButton";
import { PageActionSlot, useActionBar } from "./useActionBar";
import { useChromeActionSize } from "./useChromeActionSize";

/** What a page passes to `usePagePrimaryAction`. */
export interface UsePagePrimaryActionOptions {
  /** The button's visible title — the page's own words. A FUNCTION is
   *  resolved on every header render, so a page whose primary action
   *  changes with its sub-tab (connect ↔ watch) or its locale keeps the
   *  button labelled without re-registering. */
  label: string | (() => string);
  /** The glyph identifying the action — an `HkIcon` registry name (a
   *  PascalCase lucide export such as `"SquareTerminal"`). The page's OWN
   *  glyph on purpose: the plus belongs to the create rule, and this
   *  action is not a create. A FUNCTION re-resolves with the label. */
  icon: string | (() => string);
  /** Runs the page's primary action (starts the session, opens the flow). */
  onRun: () => unknown;
  /** True while the action cannot run (a session is already live). */
  disabled?: Ref<boolean> | (() => boolean);
  /** True while the action is in flight: the button shows the family's
   *  loading ring and stays disabled for the duration. */
  loading?: Ref<boolean> | (() => boolean);
  /** A persistent reason riding the button's tooltip — the capability or
   *  permission verdict an operator reads BEFORE clicking. Resolved on
   *  every header render; `undefined` renders no tooltip. It is the
   *  ENABLED button's channel: a natively disabled control swallows
   *  pointer events, so browsers do not surface its tooltip — a page
   *  that must explain a refusal keeps the button enabled, states the
   *  verdict here and toasts it on the click (the primary rule's
   *  enabled-reason channel, `design/page-chrome.md`);
   *  `disabled` is for "nothing to do right now". */
  title?: string | (() => string | undefined);
  /** False hides the button entirely (evaluated on every header render). */
  visible?: () => boolean;
}

/**
 * The standard PRIMARY affordance of the page-chrome grammar
 * (`design/page-chrome.md`, the primary rule): when a page's main entry
 * is NOT a create — it connects, opens a session, runs something — that
 * action is a SOLID, LABELLED button at the LEFT edge of the shell
 * header's top-right cluster, wearing the page's OWN glyph. It never
 * lives in the page body (user direction 2026-12-12: a console page's
 * "open a shell on this node" strip was page-local chrome).
 *
 * The label is the button's VISIBLE title. Below 640px it collapses to
 * the icon square (`HkButton`'s `collapseLabel`), and the same string
 * stays the accessible name.
 *
 * Geometry mirrors the create action exactly — `HkButton` primary/sm,
 * its min-height pinned to the current `useChromeActionSize` rung (28
 * narrow / 32 wide) — so a labelled primary stands flush with its icon
 * siblings in the cluster.
 *
 * The registration declares the Primary slot, which shares the create
 * slot's rank: the cluster reads [create | primary][filter][search]
 * [window][customs…] regardless of call order. A page declares a create
 * OR a primary, never both.
 *
 * Call once from a view's setup; the registration dies with that scope.
 * Outside any action-bar provider the call is a silent no-op
 * (`useActionBar`'s contract).
 */
export function usePagePrimaryAction(options: UsePagePrimaryActionOptions): void {
  const bar = useActionBar();
  const chromeSize = useChromeActionSize();
  bar.setActions(() => {
    if (options.visible?.() === false) return [];
    const label = typeof options.label === "function" ? options.label() : options.label;
    const icon = typeof options.icon === "function" ? options.icon() : options.icon;
    const disabled =
      typeof options.disabled === "function"
        ? options.disabled()
        : options.disabled?.value === true;
    const loading =
      typeof options.loading === "function"
        ? options.loading()
        : options.loading?.value === true;
    const title = typeof options.title === "function" ? options.title() : options.title;
    return [
      h(HkButton, {
        variant: "primary",
        size: "sm",
        icon,
        label,
        // The collapsed (phone) form hides the visible label; the
        // accessible name is the same string, so the square keeps its name.
        ariaLabel: label,
        collapseLabel: "sm",
        disabled,
        loading,
        title: title || undefined,
        style: { minHeight: `${chromeSize.value}px` },
        onClick: () => {
          void options.onRun();
        },
      }),
    ];
  }, PageActionSlot.Primary);
}
