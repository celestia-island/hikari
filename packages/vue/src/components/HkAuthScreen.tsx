import { Comment, createCommentVNode, createTextVNode, Fragment, Text, defineComponent, type PropType, type VNode } from "vue";

import "./HkAuthScreen.scss";

/** @deprecated renamed to HkAuthScreenComplianceEntry (#1826 follow-up) — kept for one release. */
export type HkAuthScreenBeianEntry = HkAuthScreenComplianceEntry;

/** One compliance footer line entry (an ICP filing number, a public-
 *  security filing, …). Deployments source the values from their own
 *  configuration; hikari only renders what it is given. */
export interface HkAuthScreenComplianceEntry {
  /** Display text, e.g. "京ICP备XXXXXXXX号-1". */
  title: string;
  /** Optional link target (government registry sites open in a new
   *  tab with `noopener`). */
  url?: string;
}

/**
 * HkAuthScreen — the screen-level shell of every Celestia auth page
 * (login, register, OAuth authorize): a header strip, a BOTH-AXES
 * centered stage for the auth card, and a footer that carries the
 * compliance lines (ICP filing, …).
 *
 * Why a shell at all: the centering contract had drifted per app —
 * erp's user shell pinned the card to the top with a `2rem auto 0`
 * margin, chest derives a `min-height: calc(100dvh - footer - strip)`
 * formula from its own chrome — so the family-wide geometry moves into
 * hikari (2026-11 user direction). The shell is three stacked flex rows
 * and the stage is the flexible middle one, which makes true vertical
 * centering structural instead of a subtraction: whatever the header
 * and footer grow to, the card sits in the middle of what remains.
 *
 * The stage never caps its children's width — cards carry their own
 * `--hk-auth-card-max-width` contract (see HkLoginFlow). `header` and
 * `footer` are plain strips: hosts put their brand row / legal links
 * there; `compliance` renders as the footer's own muted line of small
 * links below any footer slot content.
 *
 * ```tsx
 * <HkAuthScreen compliance={[{ title: "京ICP备…号", url: "https://beian.miit.gov.cn/" }]}>
 *   {{ header: () => <MyBrandStrip />, default: () => <HkLoginFlow … /> }}
 * </HkAuthScreen>
 * ```
 */
/** Whether a vnode would render anything at all. `vue` normalizes a
 *  slot's raw `null`/`undefined`/`false`/`''` into comment placeholders or
 *  keeps them in the children array verbatim, so neither the array's
 *  length nor a truthy `children` answers "will this be visible": a
 *  length-1 array holding `false` renders as `<!---->` (R12's probe).
 *  Comment placeholders are empty by definition; an empty fragment renders
 *  as a comment too; anything else (elements, text, non-empty fragments,
 *  slot functions left to the slot author) counts as content. */
function rendersSomething(raw: unknown): boolean {
  // Recursion descends into FRAGMENT children, which vue keeps VERBATIM
  // (normalizeSlotValue only runs at the slot boundary — R13 measured a
  // raw `null` inside a fragment surviving as `null.type` and crashing the
  // whole screen under the previous recursion). So the boundary must
  // normalize each child itself: nullish/booleans render as comments,
  // anything else as text, and only real vnodes descend.
  const vnode = normalizeLikeVue(raw);
  const type = vnode.type as unknown;
  // Comment placeholders render as `<!---->` — nothing.
  if (type === Comment) return false;
  // Blank text renders as nothing.
  if (type === Text && !String(vnode.children ?? "").trim()) return false;
  // Fragment: recurse element-wise through the (verbatim) children.
  if (type === Fragment) {
    const children = vnode.children;
    if (Array.isArray(children)) return children.some(rendersSomething);
    if (typeof children === "function") return true;
    return !!children;
  }
  return true;
}

/// `vue`'s normalizeVNode is not a public export, so this is the four-line
/// equivalent (runtime-core.esm-bundler.js:5298): nullish/booleans become
/// comment placeholders, everything non-object becomes text, real vnodes
/// pass through.
function normalizeLikeVue(value: unknown): VNode {
  if (value === null || value === undefined || typeof value === "boolean") {
    return createCommentVNode("");
  }
  if (typeof value === "object") {
    return value as VNode;
  }
  return createTextVNode(String(value));
}

export const HkAuthScreen = defineComponent({
  name: "HkAuthScreen",
  props: {
    /** Compliance lines rendered at the very bottom (muted, small,
     *  centered). Empty renders nothing — no empty footer padding. */
    compliance: {
      type: Array as PropType<HkAuthScreenComplianceEntry[]>,
      default: () => [],
    },
    /** Accessible name for the compliance nav landmark. The landmark
     *  stays unlabeled when unset (a nav of filing links is self-
     *  describing enough for screen readers); hosts with a localized
     *  name pass it explicitly. */
    complianceAriaLabel: { type: String, default: undefined },
  },
  setup(props, { slots }) {
    return () => (
      <div class="hk-auth-screen">
        {(() => {
          // A slot that renders NOTHING must not emit the header element:
          // `slots.header && …` only checks that the slot was PROVIDED
          // (erp's UserShell passes one whose anonymous posture returns
          // raw `null` — #410). The element is zero-height either way
          // (`.hk-auth-screen-header` has no margin/padding/border and the
          // parent has no gap — R9 measured the earlier "holds its margin"
          // wording as false), so the cost is semantic: an empty `<header>`
          // is an empty banner landmark in the accessibility tree.
          // Render once, then decide on the REAL children: vue's slot
          // normalization wraps a raw `null`/`undefined` return into a
          // length-1 `[Comment]` placeholder, so array length alone cannot
          // tell "empty" — the placeholder vnodes must be filtered out
          // (R3 measured `header: () => null` surviving a length-only
          // guard as `<!---->`).
          const header = (slots.header?.() ?? []).filter((vnode) =>
            rendersSomething(vnode),
          );
          return header.length > 0 ? (
            <header class="hk-auth-screen-header">{header}</header>
          ) : null;
        })()}
        <main class="hk-auth-screen-stage">{slots.default?.()}</main>
        {(slots.footer || props.compliance.length > 0) && (
          <footer class="hk-auth-screen-footer">
            {slots.footer?.()}
            {props.compliance.length > 0 && (
              <nav
                class="hk-auth-screen-compliance"
                aria-label={props.complianceAriaLabel || undefined}
              >
                {props.compliance.map((entry, index) =>
                  entry.url ? (
                    <a
                      key={`${entry.title}-${index}`}
                      class="hk-auth-screen-compliance-link"
                      href={entry.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {entry.title}
                    </a>
                  ) : (
                    <span key={`${entry.title}-${index}`} class="hk-auth-screen-compliance-item">
                      {entry.title}
                    </span>
                  ),
                )}
              </nav>
            )}
          </footer>
        )}
      </div>
    );
  },
});

export default HkAuthScreen;
