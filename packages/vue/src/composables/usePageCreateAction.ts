// AI-generated: developed with the DeepSeek Harness agent (model GLM-5.4); human-directed.
import { h, type Ref } from "vue";

import HkButton from "../components/HkButton";
import { PageActionSlot, useActionBar } from "./useActionBar";
import { useChromeActionSize } from "./useChromeActionSize";

/** What a page passes to `usePageCreateAction`. */
export interface UsePageCreateActionOptions {
  /** The button's visible title — the words the page's own button printed.
   *  A FUNCTION is resolved on every header render, which is how a page
   *  whose create action changes with its sub-tab (or its locale) keeps the
   *  button labelled correctly without re-registering. */
  label: string | (() => string);
  /** Opens the page's own create dialog / starts the create flow. */
  onCreate: () => unknown;
  /** True while the action cannot run (e.g. a save is in flight). */
  disabled?: Ref<boolean> | (() => boolean);
  /** False hides the button entirely (evaluated on every header render). */
  visible?: () => boolean;
}

/**
 * The standard CREATE affordance of the page-chrome grammar
 * (`design/page-chrome.md`, the create rule): a page's primary create action
 * is a SOLID, LABELLED button at the LEFT edge of the shell header's
 * top-right cluster — never a bare plus icon, never a standalone button
 * inside the page body (user ruling 2026-12-03).
 *
 * The label is the button's VISIBLE title: the page's own words ("New
 * client", 新建客户端) ride the button, so the action names itself instead of
 * hiding behind a glyph. Below 640px the label collapses to the icon square
 * (`HkButton`'s `collapseLabel`), and the accessible name — the same string —
 * keeps the button named there.
 *
 * Geometry: `HkButton` primary/sm with the plus glyph, its min-height pinned
 * to the current `useChromeActionSize` rung (28 narrow / 32 wide) so the
 * labelled button stands flush with its icon siblings in the cluster. The
 * glyph is always the plus: the shape IS the create affordance, and no page
 * may swap it (the previous `icon` option was never used by any consumer).
 *
 * The page keeps owning its own dialog: this composable registers the button
 * only, and `onCreate` is what opens that dialog.
 *
 * The registration declares the Create slot, whose canonical rank (the rank
 * table in `useActionBar.ts`) seats the button leftmost no matter which
 * composable the view calls first: [create | primary][filter?][search][window].
 *
 * Call once from a view's (or card's) setup; the registration dies with that
 * scope, so leaving the page — or switching the tab that mounted the card —
 * clears the button. Outside any action-bar provider the call is a silent
 * no-op (`useActionBar`'s contract).
 */
export function usePageCreateAction(options: UsePageCreateActionOptions): void {
  const bar = useActionBar();
  // The chrome ladder is the single source for the cluster's height: the
  // whole top-right cluster steps together, and a labelled button standing
  // taller than its icon siblings reads as a different button family.
  const chromeSize = useChromeActionSize();
  bar.setActions(() => {
    if (options.visible?.() === false) return [];
    const label = typeof options.label === "function" ? options.label() : options.label;
    const disabled =
      typeof options.disabled === "function"
        ? options.disabled()
        : options.disabled?.value === true;
    return [
      h(HkButton, {
        variant: "primary",
        size: "sm",
        icon: "plus",
        label,
        // The collapsed (phone) form hides the visible label; the accessible
        // name is the same string, so the square keeps its name.
        ariaLabel: label,
        collapseLabel: "sm",
        disabled,
        style: { minHeight: `${chromeSize.value}px` },
        onClick: () => {
          void options.onCreate();
        },
      }),
    ];
  }, PageActionSlot.Create);
}
