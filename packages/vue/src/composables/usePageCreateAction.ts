// AI-generated: developed with the DeepSeek Harness agent (model GLM-5.4); human-directed.
import { h, type Component, type Ref } from "vue";
import { Plus } from "lucide-vue-next";

import HkIconButton from "../components/HkIconButton";
import { PageActionSlot, useActionBar } from "./useActionBar";
import { useChromeActionSize } from "./useChromeActionSize";

/** What a page passes to `usePageCreateAction`. */
export interface UsePageCreateActionOptions {
  /** Accessible name + tooltip — the label the in-page button printed.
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
  /** Glyph override; defaults to the plus. The glyph stays 16px — the
   *  glyph size is part of the cluster's geometry, not a page's choice. */
  icon?: Component;
}

/**
 * The standard CREATE affordance of the page-chrome grammar
 * (`design/page-chrome.md`, the create rule): a page's primary create
 * action is a plus icon button in the shell header's top-right cluster —
 * never a standalone button inside the page body.
 *
 * The visible label the in-page button used to carry becomes the button's
 * accessible name (`aria-label`) and tooltip (`title`). The page keeps
 * owning its own dialog: this composable registers the button only, and
 * `onCreate` is what opens that dialog.
 *
 * Geometry is deliberately identical to `usePageRefresh`'s — an
 * `HkIconButton` on the `useChromeActionSize` ladder with a 16px glyph — so
 * the cluster reads as one row of chrome. The registration declares the
 * Create slot, whose canonical rank (the rank table in `useActionBar.ts`)
 * places the plus leftmost no matter which composable the view calls first:
 * [create][filter?][search][refresh][window].
 *
 * Call once from a view's (or card's) setup; the registration dies with
 * that scope, so leaving the page — or switching the tab that mounted the
 * card — clears the button. Outside any action-bar provider the call is a
 * silent no-op (`useActionBar`'s contract).
 */
export function usePageCreateAction(options: UsePageCreateActionOptions): void {
  const bar = useActionBar();
  // The chrome ladder is the single source for the button size: the whole
  // top-right cluster steps together, and a flat size beside ladder-sized
  // neighbours reads as a different button family.
  const chromeSize = useChromeActionSize();
  bar.setActions(() => {
    if (options.visible?.() === false) return [];
    const Icon = options.icon ?? Plus;
    const label = typeof options.label === "function" ? options.label() : options.label;
    const disabled =
      typeof options.disabled === "function"
        ? options.disabled()
        : options.disabled?.value === true;
    return [
      h(
        HkIconButton,
        {
          size: chromeSize.value,
          variant: "ghost",
          "aria-label": label,
          title: label,
          disabled,
          onClick: () => {
            void options.onCreate();
          },
        },
        { icon: () => h(Icon, { size: 16 }) },
      ),
    ];
  }, PageActionSlot.Create);
}
