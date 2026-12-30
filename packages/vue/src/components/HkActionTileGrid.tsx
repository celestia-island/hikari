import { defineComponent, h, isVNode, type Component, type PropType } from "vue";

import "./HkActionTileGrid.scss";

/** Visual tone of an action tile; `danger` reuses the existing danger tokens. */
export type ActionTileGridTone = "default" | "danger";

export interface HkActionTileItem {
  /** Stable identity for the rendered button. */
  key: string;
  /** Visible tile label, and the button's accessible name. */
  label: string;
  /** Optional lucide-style component or a Vue VNode; rendered decorative. */
  icon?: unknown;
  /** Optional supporting line under the label. */
  description?: string;
  /** Retires this tile while the rest of the grid stays live. */
  disabled?: boolean;
  /** `danger` paints the tile in the house danger tokens. */
  tone?: ActionTileGridTone;
}

export type ActionTileGridColumns = 2 | 3 | 4;

/**
 * HkActionTileGrid — a grid of action tiles (ToDesk's "switch orientation
 * / show all windows / show desktop" group).
 *
 * Every tile is a button that fires `action(item)`; the grid holds no
 * selection state and draws no check cell. When the tiles pick a value out
 * of a set, reach for HkSelectionGrid instead; when a tile only invites
 * adding or dropping, HkAddTile.
 *
 * Layout: CSS grid, fixed `columns` (default 2) or adaptive tracks when
 * `minItemWidth` is set (same floor semantics as HkSelectionGrid).
 *
 * Accessibility: the root is a `role="group"` named by the required
 * `label` (host-localized); each tile is a native `<button type="button">`
 * with `disabled` forwarding to the platform attribute, so focus and
 * Enter/Space activation come free.
 */
export default defineComponent({
  name: "HkActionTileGrid",
  props: {
    items: { type: Array as PropType<HkActionTileItem[]>, required: true },
    columns: { type: Number as PropType<ActionTileGridColumns>, default: 2 },
    /** Adaptive floor mode: when set (px), the column count derives from
     *  the available width instead of the fixed `columns` count; every
     *  track is at least this wide and the min(..., 100%) guard keeps a
     *  narrow host from overflowing. Takes precedence over `columns`;
     *  non-finite or non-positive values fall back to `columns`. */
    minItemWidth: { type: Number, default: undefined },
    /** Accessible name of the group (role="group"), localized by the host. */
    label: { type: String, required: true },
    /** Tighter padding and gap for dense surfaces. */
    dense: { type: Boolean, default: false },
  },
  emits: {
    action: (_item: HkActionTileItem) => true,
  },
  setup(props, { emit }) {
    /** Render a component or VNode icon; anything else stays empty. The
     *  wrapper is aria-hidden, so the icon is always decorative. */
    function renderIcon(icon: unknown) {
      if (icon == null) return null;
      if (isVNode(icon)) return icon;
      if (typeof icon === "function" || (typeof icon === "object" && icon !== null)) {
        return h(icon as Component, { size: 18, "aria-hidden": true });
      }
      return null;
    }

    function activate(item: HkActionTileItem) {
      // The native disabled attribute blocks real user clicks; this guard
      // keeps a synthetic dispatch from emitting too.
      // MUT:tilegrid-disabled — dropping either the disabled attribute or
      // this guard lets a disabled tile fire `action`.
      if (item.disabled) return;
      emit("action", item);
    }

    return () => {
      if (!props.items.length) return null;

      const fluid =
        props.minItemWidth != null &&
        Number.isFinite(props.minItemWidth) &&
        props.minItemWidth > 0;

      return (
        <div class="hk-action-tile-grid" role="group" aria-label={props.label}>
          <div
            class="hk-action-tile-grid__grid"
            data-cols={fluid ? undefined : props.columns}
            data-fluid={fluid || undefined}
            data-dense={props.dense || undefined}
            style={
              fluid
                ? { "--hk-action-tile-grid-item-min": `${props.minItemWidth}px` }
                : undefined
            }
          >
            {props.items.map((item) => (
              <button
                key={item.key}
                type="button"
                class="hk-action-tile"
                data-tone={item.tone === "danger" ? "danger" : undefined}
                disabled={item.disabled}
                onClick={() => activate(item)}
              >
                {item.icon != null && (
                  <span class="hk-action-tile__icon" aria-hidden="true">
                    {renderIcon(item.icon)}
                  </span>
                )}
                <span class="hk-action-tile__label">{item.label}</span>
                {item.description && (
                  <span class="hk-action-tile__description">{item.description}</span>
                )}
              </button>
            ))}
          </div>
        </div>
      );
    };
  },
});
