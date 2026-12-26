// CSS animation registrar (动画注册商).
//
// Every keyframes animation shipped by hikari is registered here so a
// single global switch can suspend them all — e.g. when the animation
// context detects performance problems — without each component
// re-implementing reduced-motion handling. The runtime frame scheduler
// (`runtime/animationBus.ts`) covers JS-driven animation; this registry
// complements it for pure-CSS animations.
//
// The switch works by flipping `html[data-css-animations]` between "0"
// and "1"; the pause rules live in `theme/theme.scss`.

export interface CssAnimationOptions {
  /** True for looping animations (`animation-iteration-count: infinite`). */
  infinite?: boolean;
}

export interface RegisteredCssAnimation {
  name: string;
  infinite: boolean;
}

const registry = new Map<string, RegisteredCssAnimation>();

/**
 * Register a CSS keyframes animation. Idempotent: re-registering the
 * same name overwrites the previous entry.
 */
export function registerCssAnimation(name: string, opts?: CssAnimationOptions): RegisteredCssAnimation {
  const entry: RegisteredCssAnimation = { name, infinite: opts?.infinite ?? false };
  registry.set(name, entry);
  return entry;
}

/** All registered CSS animations, sorted by name for stable output. */
export function listCssAnimations(): RegisteredCssAnimation[] {
  return Array.from(registry.values()).sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Flip the global CSS animation switch. `false` sets
 * `html[data-css-animations="0"]`, which pauses every registered (and
 * any unregistered) keyframes animation via `animation-play-state` and
 * downgrades smooth scrolling — see `theme/theme.scss`.
 *
 * No-op on the server (no `document`).
 */
export function setCssAnimationsEnabled(enabled: boolean): void {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.cssAnimations = enabled ? "1" : "0";
}

/** Current switch state; `true` when animations are enabled (or unknown). */
export function isCssAnimationsEnabled(): boolean {
  if (typeof document === "undefined") return true;
  return document.documentElement.dataset.cssAnimations !== "0";
}

// ── Centralized registrations ────────────────────────────────────────
// One line per keyframes animation declared under packages/vue/src, with
// the owning component noted. Keep this list in sync with the SCSS
// sources — `registerAnimations.test.ts` enforces the parity by parsing
// every `@keyframes` declaration from the source tree.

// styles/admin-tokens.scss — nav badge pulse (loops forever).
registerCssAnimation("s-nav-item-badge-pulse", { infinite: true });
// styles/admin-tokens.scss — auth card entrance (plays once).
registerCssAnimation("s-auth-card-in");
// HkPaneHolder's reveal (opacity-only, one shot) — the keep-mounted pane
// slot's entry, the dissolve-family language for persistent panes.
registerCssAnimation("hk-pane-holder-in");
// styles/admin-tokens.scss — status-bar recovery flash (plays once):
// the traffic light's green background blink when a dropped connection
// comes back.
registerCssAnimation("s-status-bar-recover-flash");
// styles/admin-tokens.scss — status-bar in-flight breathe (loops
// forever): the connecting/reconnecting light's warning tint pulse —
// a fixed background means a settled state (the gray idle), an
// in-flight one visibly breathes (2026-10-17 user direction).
registerCssAnimation("s-status-bar-reconnecting-breathe", { infinite: true });
// components/HkStatusPill.scss — live-dot pulse (loops forever).
registerCssAnimation("hk-status-pill-pulse", { infinite: true });
// components/HkRollingNumber.scss — digit roll-up (plays once, forwards).
registerCssAnimation("hk-rolling-number-up");
// components/HkSpinner.scss — spinner rotation (loops forever).
registerCssAnimation("hk-spinner-rotate", { infinite: true });
// components/HkToast.scss — toast spinner rotation (loops forever).
registerCssAnimation("hk-toast-spin", { infinite: true });
// components/HkSkeleton.scss — skeleton shimmer (loops forever).
registerCssAnimation("hk-skeleton-shimmer", { infinite: true });
// components/HkImagePreview.scss — thumbnail loading shimmer (loops forever).
registerCssAnimation("hk-image-preview-shimmer", { infinite: true });
// components/HkProgressBar.scss — indeterminate bar sweep (loops forever).
registerCssAnimation("hk-progress-indeterminate", { infinite: true });
// components/HkPasswordSurface.scss — caps-lock warning flash (plays once).
registerCssAnimation("hk-pwd-flash");

// Timeline navigation wipes (HkTimeline, 2026-09-23 round 16): the
// window-mode cells slide in from the navigation side — one-shot.
registerCssAnimation("hk-timeline-wipe");
registerCssAnimation("hk-timeline-wipe-back");
registerCssAnimation("hk-timeline-wipe-v");
registerCssAnimation("hk-timeline-wipe-back-v");
// components/HkPasswordSurface.scss — breathing hint glow (loops forever).
registerCssAnimation("hk-pwd-breathe", { infinite: true });
// components/HkPickerPane.scss — date/time picker view drill forward
// (plays once, shared by HkDatePicker and HkDateTimePicker).
registerCssAnimation("hk-picker-pane-fwd-in");
registerCssAnimation("hk-picker-pane-fwd-out");
// components/HkPickerPane.scss — date/time picker view drill back.
registerCssAnimation("hk-picker-pane-back-in");
registerCssAnimation("hk-picker-pane-back-out");
// components/HkCountdownDigit.tsx and HkCountdownNumber.tsx — the countdown
// digit flip swap (plays once; keyframes ride both components' inline <style>).
registerCssAnimation("hk-flip-out");
registerCssAnimation("hk-flip-in");
// forever while listening; upstreamed from chest's plana-legacy).
// components/HkPlaceholderMarquee.scss — overflowing placeholder sweep
// (loops forever; pure CSS, loop geometry on inline custom properties).
registerCssAnimation("hk-placeholder-marquee-scroll", { infinite: true });
// styles/admin-tokens.scss — admin header emergency-stop chip while
// engaged (loops forever).
registerCssAnimation("s-admin-header-emergency-pulse", { infinite: true });
registerCssAnimation("hk-loading-veil-in");
registerCssAnimation("hk-loading-veil-spin", { infinite: true });
// components/HkPersistentToast.scss — chrome-bar chip spinner (loops
// forever while the loading tone shows).
registerCssAnimation("hk-persistent-toast-spin", { infinite: true });
// components/HkPersistentToast.scss — hover detail card entrance (plays
// once; hides instantly on close, so no leave keyframe).
registerCssAnimation("hk-persistent-toast-card-in");
// The styles/theme/mixins.scss ambient/glow/entrance keyframes were
// retired with the legacy Gen-1 sheet vendoring (hikari #476) — their
// registrar entries went with them.
// components/HkScreenIdentifyCard.scss — the identify card's entrance
// (opacity + 6px rise, plays once; the card unmounts at dwell end, so
// no leave keyframe).
registerCssAnimation("hk-screen-identify-in");
// components/HkRangeRibbon.scss — pending-segment breathe (loops forever):
// a queued / in-flight row keeps pulsing while it has not settled, so a
// brushed window still reads as live. Reduced motion keeps the dashed
// pending look and drops the loop (house pattern, see HkSkeleton).
registerCssAnimation("hk-range-ribbon-pulse", { infinite: true });
// HkBadge's presence pulse (opacity-only, loops forever): the `pulse`
// prop's dot breathes while its state is in-flight — a settled dot sits
// static. Reduced motion drops the loop (house pattern, see HkSkeleton).
registerCssAnimation("hk-badge-dot-pulse", { infinite: true });
// components/HkEdgeGlow.scss — the shared edge-glow breathe (loops
// forever): the one painter behind HkScrollContainer's overflow glow and
// any host-mounted band (the static selection hint keeps animate off).
// Reduced motion keeps the band and drops the loop (house pattern, see
// HkSkeleton); the global CSS-animation switch pauses it as usual.
registerCssAnimation("hk-edge-glow-breathe", { infinite: true });
// components/HkEmergencyAlert.scss — the takeover band's steady-state
// life signs: the tone badge breathe and the hairline edge signal pulse
// (both loop forever while the alert stands). Reduced motion keeps the
// band and drops the loops (house pattern, see HkSkeleton).
registerCssAnimation("hk-emergency-breathe", { infinite: true });
registerCssAnimation("hk-emergency-signal", { infinite: true });
// components/HkDragLayer.scss — the drag preview card's fade-in (plays
// once): the floating preview scales from 0.9 and fades up when a drag
// starts. One shot: the card holds its end state for the whole drag.
registerCssAnimation("hi-drag-preview-fade-in");
// components/HkUserGuide.scss — the guided-tour card's fade-in (plays
// once): the card rises 8px as it appears. One shot: the card holds its
// end state while the step shows.
registerCssAnimation("hi-user-guide-fade-in");
