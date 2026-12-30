import { defineComponent, h, isVNode, type Component, type PropType } from "vue";

import HkKbd from "./HkKbd";

import "./HkShortcutBar.scss";

/**
 * One shortcut chip in the bar: a button that fires a host action, not a
 * toggle or a filter chip.
 */
export interface HkShortcutBarItem {
  /** Stable identity for the rendered button. */
  key: string;
  /** Visible label, and the button's accessible name. */
  label: string;
  /** Shortcut chord such as `"Ctrl+C"`, rendered through HkKbd keycaps. */
  chord?: string;
  /** Optional lucide-style component or a Vue VNode; rendered decorative. */
  icon?: unknown;
  /** Retires this item while the rest of the bar stays live. */
  disabled?: boolean;
}

/**
 * HkShortcutBar — the shortcut chip bar that sits above an on-screen
 * keyboard in a remote session (ToDesk's "Space / Ctrl+f / arrows"
 * strip).
 *
 * The bar is a single horizontally scrollable row of ACTION buttons: each
 * item fires `action(item)` and owns no selected state. A selected-state
 * strip is HkTabs or HkPillToggleGroup; this one only presses.
 *
 * Accessibility: the root is a `role="group"` named by the required
 * `ariaLabel` (host-localized), and every item is a native
 * `<button type="button">`, so focus, Tab order and Enter/Space
 * activation come from the platform. The chord rides HkKbd, which is
 * aria-hidden by contract and wears this bar's keycap chrome — the
 * label is the accessible name.
 */
export default defineComponent({
  name: "HkShortcutBar",
  props: {
    items: { type: Array as PropType<HkShortcutBarItem[]>, required: true },
    /** Accessible name of the group (role="group"), localized by the host. */
    ariaLabel: { type: String, required: true },
    /** Retires every item in the bar at once. */
    disabled: { type: Boolean, default: false },
  },
  emits: {
    action: (_item: HkShortcutBarItem) => true,
  },
  setup(props, { emit }) {
    /** Render a component or VNode icon; anything else stays empty. The
     *  wrapper is aria-hidden, so the icon is always decorative. */
    function renderIcon(icon: unknown) {
      if (icon == null) return null;
      if (isVNode(icon)) return icon;
      if (typeof icon === "function") {
        return h(icon as Component, { size: 14, "aria-hidden": true });
      }
      if (
        typeof icon === "object" &&
        icon !== null &&
        ("render" in icon || "setup" in icon || "template" in icon || "__name" in icon)
      ) {
        return h(icon as Component, { size: 14, "aria-hidden": true });
      }
      return null;
    }

    function activate(item: HkShortcutBarItem) {
      // The native disabled attribute blocks real user clicks; this guard
      // keeps a synthetic dispatch from emitting either (bar or item off).
      // MUT:shortcutbar-action — dropping the emit leaves every button inert
      // while the render tests stay green.
      if (props.disabled || item.disabled) return;
      emit("action", item);
    }

    return () => {
      if (!props.items.length) return null;

      return (
        <div
          class="hk-shortcut-bar"
          role="group"
          aria-label={props.ariaLabel}
          aria-disabled={props.disabled || undefined}
          data-disabled={props.disabled || undefined}
        >
          {props.items.map((item) => {
            const iconNode = item.icon == null ? null : renderIcon(item.icon);
            return (
              <button
                key={item.key}
                type="button"
                class="hk-shortcut-bar__item"
                disabled={props.disabled || item.disabled}
                onClick={() => activate(item)}
              >
                {iconNode && (
                  <span class="hk-shortcut-bar__icon" aria-hidden="true">
                    {iconNode}
                  </span>
                )}
                <span class="hk-shortcut-bar__label">{item.label}</span>
                {item.chord && (
                  <span class="hk-shortcut-bar__chord">
                    <HkKbd keys={item.chord} size="sm" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      );
    };
  },
});
