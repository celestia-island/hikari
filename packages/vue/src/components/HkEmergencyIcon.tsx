import { TriangleAlert } from "lucide-vue-next";
import { defineComponent, type PropType } from "vue";

/**
 * HkEmergencyIcon — the built-in FLOOR of the `emergency.icon` decor slot:
 * the glyph hikari paints inside the emergency band's tone badge when no
 * theme (and no host wildcard) registered one. It is a decor, not a
 * component hosts mount directly — see HkThemeDecor / theme-decor.md.
 *
 * The contract a theme's replacement implements:
 *
 *  - it renders NO wrapper of its own that carries layout: the band's
 *    `.hk-emergency-icon` container owns the 72px box, the centring and
 *    the disc material (paintable through the `--hk-emergency-icon-*`
 *    family); the decor IS the glyph node, like this floor's `<svg>`;
 *  - it declares a `severity` prop (`"danger" | "warning"`) — the band
 *    forwards the active alert's severity through `decorProps`, so a
 *    theme may draw two glyphs (hazard plate / caution plate) or ignore
 *    the prop and draw one;
 *  - the container is `aria-hidden`, so nothing in here is ever
 *    announced — the headline and the description carry the meaning.
 *
 * The floor sits BELOW the exact-theme and `"*"` levels of the registry,
 * so a theme replaces it by registering the slot and never has to
 * unregister anything.
 */
export default defineComponent({
  name: "HkEmergencyIcon",
  props: {
    severity: { type: String as PropType<"danger" | "warning">, default: undefined },
  },
  setup() {
    return () => <TriangleAlert size={32} />;
  },
});
