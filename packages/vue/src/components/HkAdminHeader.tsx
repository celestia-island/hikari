import { computed, defineComponent, ref, type PropType, type Ref, type SlotsType, type VNode } from "vue";
import { Camera, ExternalLink, Languages, LogOut, Menu } from "lucide-vue-next";
import { HBadge, HButton, HSpinner } from "@celestia-island/hikari";
import { useI18n } from "../i18n/context";
import { CHROME_BAND_DRAG_REGION } from "../runtime/windowChrome";
import HkMenu, { type HkMenuItem } from "./HkMenu";
import { HkAvatarButton } from "./HkAvatarButton";
import { useAvatarImage } from "./avatarImage";
import HkAvatarGlyph from "./HkAvatarGlyph";
import HkLogo from "./HkLogo";
import {
  actionClusterItemFromVNode,
  useActionCluster,
  type HkActionClusterItem,
} from "../composables/useActionCluster";

export interface LocaleOption {
  code: string;
  label: string;
}

/**
 * Scoped payload of the `avatar-modal` slot — the exact object the header
 * passes when it mounts the avatar crop modal (known-live-issues L39:
 * consumers hand-copied this shape as local interfaces; single-sourced here).
 * The slot's presence is also what lists the account menu's Avatar row (the
 * row is this editor's trigger); a host that mounts no editor passes no slot
 * and gets no row.
 */
export interface HkAdminHeaderAvatarModalSlot {
  open: boolean;
  onUpdateOpen: (value: boolean) => void;
}

/**
 * Scoped payload of the `user-menu-extra` slot — host-owned rows the
 * header appends to the user dropdown's TAIL (above nothing, below every
 * built-in row). `close` dismisses the dropdown so a navigating entry
 * (account center, …) leaves no orphaned menu behind. Mirrors the erp-side
 * `AdminHeaderUserMenuExtraSlot` contract verbatim (L39 ruling a: the slot
 * is consumed since this header grew the wiring).
 */
export interface HkAdminHeaderUserMenuExtraSlot {
  close?: () => void;
}

/**
 * Scoped payload of the `user-menu-items` slot — host-owned account rows
 * the header seats IMMEDIATELY ABOVE the logout row, inside the dropdown's
 * row run (no divider): account actions belong ahead of the destructive
 * exit. `user-menu-extra` is the TAIL band BELOW logout — a change-password
 * entry passed there reads as an afterthought under "Log out", which is
 * where it sat while the tail was the only host carrier. Same payload shape
 * as `user-menu-extra`: `close` dismisses the dropdown so a navigating entry
 * leaves no orphaned menu behind. Both slots may be supplied at once and
 * each keeps its own position.
 */
export interface HkAdminHeaderUserMenuItemsSlot {
  close?: () => void;
}

/**
 * Scoped payload of the `locale-picker` slot — the host-owned locale
 * popup. When the slot is supplied, the menu's Language row becomes a
 * plain trigger for this popup (the built-in children cascade stands
 * down); `triggerRef` anchors the popup to the avatar trigger so it
 * opens where the menu was. Mirrors the erp-side
 * `AdminHeaderLocalePickerSlot` contract verbatim.
 */
export interface HkAdminHeaderLocalePickerSlot {
  open: boolean;
  onUpdateOpen: (value: boolean) => void;
  triggerRef: Ref<HTMLElement | null> | HTMLElement | null;
}

/** Scoped payload of the `item-trailing` slot — forwarded verbatim to
 *  the dropdown's HkMenu (see that component's slot doc): the row the
 *  lane is asked about and the level it sits on (0 = the root popout,
 *  1+ = cascade panels / mobile sub-sheets). */
export interface HkAdminHeaderItemTrailingSlot {
  item: HkMenuItem;
  level: number;
}

/**
 * The header's whole slot surface, in `SlotsType` form. `brand`,
 * `identity`, `center`, `emergency-stop-extra` and `theme-toggle` take
 * no params.
 *
 * `brand` (opt-in site mark): when supplied — or when the `brandSrc`
 * prop is set — the DESKTOP face (avatarAction "menu") renders the
 * static site logo in place of the avatar identity trigger. The mark
 * is an identity, not a control: no href, no button semantics. On that
 * face the account machinery does not mount at all (ZERO ACCOUNT
 * SURFACE): `identity`, `user-menu-extra`, `user-menu-items`,
 * `avatar-modal` and `locale-picker` have no carrier — they all live
 * inside the dropdown.
 * The drawer face never renders the mark — the avatar trigger is the
 * drawer's only opener there, and the drawer path stays untouched.
 * The host that swaps the identity trigger away mounts its own account
 * entries in the actions wing (a ghost HkIconButton on the page-chrome
 * action ladder) or skips the brand entirely.
 *
 * `user-menu-extra` (rows appended to the dropdown tail) and
 * `locale-picker` (host locale popup replacing the built-in cascade) were
 * consumed as of the L39 ruling-a revival (2026-11-20): the erp bodies
 * that had sat invisible since 0.55.241 now render.
 *
 * `user-menu-items` (host account rows seated directly above the logout
 * row, through HkMenu's `before-item` splice) is the position that slot
 * could never offer — the tail is below logout. It coexists with
 * `user-menu-extra`; each keeps its own position.
 */
export type HkAdminHeaderSlots = SlotsType<{
  brand?: () => VNode[];
  identity?: () => VNode[];
  center?: () => VNode[];
  "emergency-stop-extra"?: () => VNode[];
  "theme-toggle"?: () => VNode[];
  "avatar-modal"?: (params: HkAdminHeaderAvatarModalSlot) => VNode[];
  "user-menu-extra"?: (params: HkAdminHeaderUserMenuExtraSlot) => VNode[];
  "user-menu-items"?: (params: HkAdminHeaderUserMenuItemsSlot) => VNode[];
  "locale-picker"?: (params: HkAdminHeaderLocalePickerSlot) => VNode[];
  /** Trailing control for a data-driven dropdown row — only consulted
   *  while the host supplies `items` (the built-in rows are fixed). */
  "item-trailing"?: (params: HkAdminHeaderItemTrailingSlot) => VNode[];
}>;

export const HkAdminHeader = defineComponent({
  name: "HkAdminHeader",
  slots: Object as HkAdminHeaderSlots,
  props: {
    /** Page title rendered beside the avatar — the view the console is
     *  currently ON (dashboard, providers, …). The signed-in nickname
     *  deliberately does NOT go here: identity lives in the dropdown's
     *  identity block, the bar labels WHERE you are. Empty hides the
     *  node; long titles truncate. */
    title: { type: String, default: "" },
    showHamburger: { type: Boolean, default: false },
    compact: { type: Boolean, default: false },
    /** Desktop shell face whose header IS the window title bar (Tauri
     *  decorations:false): pass true iff the header renders the
     *  HkWindowControls cluster, so the right inset follows the
     *  window-controls chrome contract (.s-glass-header--chrome /
     *  --hk-window-controls-edge-inset) instead of the content inset —
     *  a standard-mode cluster glued to the frame corner is the flush
     *  variant's look worn by the wrong mode (field report 2026-10-25).
     *  The face also claims the titlebar layer (.hk-chrome-band) and
     *  carries hikari's deep drag region (CHROME_BAND_DRAG_REGION): the
     *  whole header surface drags and double-click-maximizes under
     *  Tauri's injected handler — the header IS the caption band, and its
     *  wings/wrappers would otherwise shadow a bare attribute off the
     *  event target (2026-11-12 user report). */
    chrome: { type: Boolean, default: false },
    actions: { type: Array as PropType<VNode[]>, default: () => [] },
    /** Signed-in identity. Drives the avatar fallback letter, the
     *  dropdown identity block and the pending-state branch — it is
     *  never rendered as bar text (the title slot above owns that). */
    username: { type: String, default: "" },
    avatarUrl: { type: String, default: "" },
    userEmail: { type: String, default: "" },
    userGroups: { type: Array as PropType<{ id: string; name: string }[]>, default: () => [] },
    /** What the avatar trigger does:
     *  - "menu"   (default, desktop): toggle the user dropdown
     *    (identity, avatar edit, language, logout).
     *  - "drawer" (mobile): emit `avatarClick` so the shell opens its nav
     *    drawer, whose `userPanel` footer carries the same user content.
     *    Both the page title and the identity stay hidden in this mode —
     *    they live in the drawer, so header copies read as duplicated
     *    stray controls. */
    avatarAction: { type: String as PropType<"menu" | "drawer">, default: "menu" },
    /** Placeholder row shown while the identity is still loading (a
     *  fetchUser race on hard refresh) — the action items stay hidden
     *  until there is an identity to act on. */
    signingInLabel: { type: String, default: undefined },
    /** Pending-state escape hatch: typically wired to logout (clears
     *  cookies and returns to the login page) when the network wedges
     *  the session restore and the user wants to break out manually. */
    onForceSignOut: { type: Function, default: undefined },
    forceSignOutLabel: { type: String, default: undefined },
    showEmergencyStop: { type: Boolean, default: false },
    emergencyStopActive: { type: Boolean, default: false },
    emergencyStopActiveLabel: { type: String, default: "" },
    emergencyStopActiveTitle: { type: String, default: "" },
    emergencyStopLabel: { type: String, default: "" },
    emergencyStopTitle: { type: String, default: "" },
    emergencyStopLoading: { type: Boolean, default: false },
    avatarMenuLabel: { type: String, default: undefined },
    /** Accessible label for the avatar trigger button. */
    avatarTriggerLabel: { type: String, default: undefined },
    localeMenuLabel: { type: String, default: undefined },
    /** Offered locales for the Language cascade (the same shape the chat
     *  frontend feeds its user menu). An empty list hides the row —
     *  hosts without a locale concept simply omit it. Selecting a child
     *  emits `localeSelect` with the code. */
    localeOptions: { type: Array as PropType<LocaleOption[]>, default: () => [] },
    /** Currently active locale code (the Language cascade's check). */
    currentLocale: { type: String, default: undefined },
    /** Host-owned dropdown rows. When supplied, the dropdown renders
     *  EXACTLY these rows (cascades included — `children` work) and
     *  every built-in row stands down: the Avatar row (and its
     *  `avatar-modal` trigger), the Language cascade (and the
     *  `locale-picker` trigger), the go-to-frontend row and the logout
     *  row. Selections re-emit as `select(key, item)`. This is the
     *  seat for a product whose two faces must show ONE account menu:
     *  both faces build the same `HkMenuItem[]` and the console's header
     *  renders it unchanged. The pending-identity shape (no username
     *  and no email) still wins: its single force-sign-out row is the
     *  escape hatch, host rows wait for an identity like the built-ins
     *  do. Omit the prop and the header renders exactly the menu it
     *  always did. */
    items: { type: Array as PropType<HkMenuItem[]>, default: undefined },
    logoutLabel: { type: String, default: undefined },
    adminGroupLabel: { type: String, default: undefined },
    /** "Go to frontend" menu row (external-face link, rendered directly
     *  above logout). Hidden unless a label is provided — admin-only
     *  panels without a consumer-facing face simply omit the prop and
     *  keep the menu at the rows they do configure (the language cascade
     *  while they pass options, the Avatar row while they mount an
     *  `avatar-modal` editor) and logout. */
    goToFrontendLabel: { type: String, default: undefined },
    /** Static site logo URL for the header's BRAND slot (opt-in). When
     *  set — or when the `brand` slot is supplied (the slot wins) — the
     *  DESKTOP face (avatarAction "menu") renders the site mark in place
     *  of the avatar identity trigger: one static identity at the wing
     *  head, where the account trigger used to sit.
     *
     *  Contract, four clauses:
     *  - ZERO ACCOUNT SURFACE: the branded desktop face renders no
     *    account machinery at all — the avatar trigger does not render,
     *    and the `identity` / `user-menu-extra` / `user-menu-items` /
     *    `avatar-modal` / `locale-picker` slots have NO carrier on this
     *    face (they all live inside the dropdown, which is not mounted).
     *    A host that needs an account face either does not opt into the brand
     *    (its consumers keep today's header) or mounts its own entries
     *    in the actions wing — the house shape is a ghost HkIconButton
     *    sized on the page-chrome action ladder, NOT a second
     *    header-internal menu.
     *  - DESKTOP ONLY: the drawer face (avatarAction "drawer") never
     *    renders the mark and keeps the avatar trigger untouched — that
     *    trigger is the drawer's only opener, so the mobile drawer path
     *    is invariant under this prop.
     *  - NON-INTERACTIVE: the mark is an identity, not a control. It is
     *    rendered through the div variant of HkLogo (no href), carries
     *    no button semantics (no tabindex, no role), and the face pins
     *    the pointer cursor off.
     *  - ZERO CHANGE WITHOUT IT: hosts that pass neither the slot nor
     *    the prop render the exact header they always did.
     *
     *  Rendered at HkLogo's "sm" step — the closest visual weight to the
     *  28px trigger it replaces, inside the header's 48px band. */
    brandSrc: { type: String, default: undefined },
    /** Accessible name for the static brand mark (the logo image's alt).
     *  Provide it: a site logo carries the site's name. The default ""
     *  is the DECORATIVE contract — assistive tech skips an empty-alt
     *  image silently, so the mark stays unannounced; that is a valid
     *  choice only when the mark is purely decorative (the site name
     *  lives elsewhere, e.g. the document title). */
    brandAlt: { type: String, default: "" },
  },
  emits: {
    logout: () => true,
    goToFrontend: () => true,
    hamburger: () => true,
    avatarClick: () => true,
    emergencyStop: () => true,
    localeSelect: (_code: string) => true,
    /** A host-owned row (`items`) was selected — the key and the item,
     *  exactly as HkMenu reports it. */
    select: (_key: string, _item: HkMenuItem) => true,
  },
  setup(props, { emit, slots }) {
    const { t } = useI18n();
    const menuAvatar = useAvatarImage(() => props.avatarUrl);
    // The page-owned actions fold into one "…" trigger when their wing
    // would outgrow the start wing (useActionCluster measures the resolved
    // balanced-header tracks). Fixed chrome — the emergency stop and the
    // theme-toggle slot — stays outside the foldable suffix on purpose.
    const clusterRoot = ref<HTMLElement | null>(null);
    // Existing hosts (erp's AdminLayout) pass fixed chrome VNodes — the
    // notification bell, the settings cluster — at the TAIL of `actions`.
    // Trailing unlabeled VNodes cannot name a menu row, so they stay outside
    // the foldable list (rendered fixed after the trigger); labeled actions
    // ahead of them still fold. Fixed chrome supplied through the trailing
    // `theme-toggle` slot or this unlabeled tail never folds; a LABELED
    // fixed-chrome VNode passed inside `actions` is by contract a page
    // action and may fold.
    const actionParts = computed(() => {
      const items = (props.actions ?? []).map((vnode, index) =>
        actionClusterItemFromVNode(vnode, `admin-action-${index}`),
      );
      let cut = items.length;
      while (cut > 0 && items[cut - 1]?.label === "") cut -= 1;
      return { foldable: items.slice(0, cut), fixed: items.slice(cut) };
    });
    const clusterItems = computed<HkActionClusterItem[]>(() => actionParts.value.foldable);
    const actionCluster = useActionCluster({
      rootRef: clusterRoot,
      items: () => clusterItems.value,
      aboveChrome: () => props.chrome,
    });
    const userMenuOpen = ref(false);
    const userTriggerRef = ref<HTMLElement>();
    const avatarModalOpen = ref(false);
    // The host-owned locale popup's open state (L39 ruling a): when the
    // `locale-picker` slot is supplied, the menu's Language row triggers
    // THIS popup instead of the built-in children cascade — anchored to
    // the avatar trigger, so the popup opens exactly where the menu was.
    const localePickerOpen = ref(false);
    // The DROPDOWN identity image rides the SAME failed-load latch as the
    // trigger (HkAvatarButton) and the avatar primitives — an avatar
    // re-upload or account switch must heal BOTH faces, and one shared
    // implementation is what keeps them from drifting (R2's S2 on #909
    // was the missing reset; R2 on #1429 caught this fourth hand-rolled
    // copy).

    // The identity cluster is INJECTED, not assumed (2026-10-24): the
    // trigger renders only when the host actually supplied an identity
    // (username / email / avatar) or explicitly opted into the pending
    // identity flow (signingInLabel / onForceSignOut — the fetchUser
    // race machinery whose "?" trigger opens the force-sign-out escape).
    // A host that passes none of those has no account surface, and the
    // old unconditional render left it a stray "?" button opening an
    // empty "Signing in…" menu.
    const identityMounted = computed(
      () =>
        !!props.username ||
        !!props.userEmail ||
        !!props.avatarUrl ||
        props.signingInLabel !== undefined ||
        props.onForceSignOut !== undefined,
    );

    // The brand mark is opt-in through EITHER channel: the host `brand`
    // slot (arbitrary mark nodes) or the `brandSrc` prop (a plain site
    // logo URL rendered through HkLogo). See the prop contract above for
    // the replacement semantics — the desktop face swaps the identity
    // trigger for the mark, the drawer face ignores the brand entirely.
    const brandMounted = computed(() => !!(slots.brand || props.brandSrc));
    // The branded DESKTOP face carries ZERO account machinery: the mark
    // replaces the trigger, so the dropdown (and every slot that lives
    // inside it — identity, user-menu-extra, user-menu-items,
    // avatar-modal, locale-picker) has no carrier and does not mount at
    // all. On every other face this is false and the header renders
    // exactly as it always did.
    const brandedMenuFace = computed(
      () => brandMounted.value && props.avatarAction === "menu",
    );

    function onAvatarClick(e: MouseEvent) {
      e.stopPropagation();
      if (props.avatarAction === "drawer") {
        emit("avatarClick");
        return;
      }
      userMenuOpen.value = !userMenuOpen.value;
    }

    /** The dropdown is the SAME engine as the chat frontend's user menu
     *  (HkMenu): identity header via the header slot, cascading Language
     *  children, danger logout row — every account surface (chat header,
     *  console header, mobile drawer) reads identically. */
    const userMenuItems = computed<HkMenuItem[]>(() => {
      // Empty identity (fetchUser race on a hard refresh): a single
      // force-sign-out escape row — action items floating above no
      // identity read as a broken menu.
      if (!props.username && !props.userEmail) {
        return [
          {
            key: "force-signout",
            label: props.forceSignOutLabel ?? t("hikari::adminHeader.forceSignOut", "Sign out"),
          },
        ];
      }
      // The Avatar row is the EDITOR's trigger — it opens the host's
      // `avatar-modal` surface — so it follows the slot's PRESENCE: a host
      // that mounts no editor omits the slot and gets no row (its click
      // would open nothing), while a host that mounts one keeps the row
      // whatever its body renders.
      const items: HkMenuItem[] = [];
      // Host-owned rows replace the whole built-in set (see the `items`
      // prop): one account menu, built once by the host, rendered by
      // every face that mounts this header.
      if (props.items) return props.items;
      if (slots["avatar-modal"]) {
        items.push({
          key: "avatar",
          label: props.avatarMenuLabel ?? t("hikari::adminHeader.avatar", "Avatar"),
          icon: Camera,
        });
      }
      if (props.localeOptions.length > 0) {
        items.push({
          key: "locale",
          label: props.localeMenuLabel ?? t("hikari::adminHeader.language", "Language"),
          icon: Languages,
          // A host-supplied `locale-picker` slot turns this row into a
          // plain trigger for the host popup — the built-in cascade
          // stands down (two locale surfaces in one menu would read as
          // duplicated controls). Select routing is in onUserMenuSelect.
          ...(slots["locale-picker"]
            ? {}
            : {
                children: props.localeOptions.map((o) => ({
                  key: `locale:${o.code}`,
                  label: o.label,
                  checked: o.code === props.currentLocale,
                })),
              }),
        });
      }
      // Frontend link — mirrors the drawer user panel's "go to frontend"
      // row (same position: directly above logout). Opt-in via the label
      // prop: omitting the label leaves this row out and changes no other.
      if (props.goToFrontendLabel) {
        items.push({ key: "go-to-frontend", label: props.goToFrontendLabel, icon: ExternalLink });
      }
      items.push({
        key: "logout",
        label: props.logoutLabel ?? t("hikari::adminHeader.logout", "Logout"),
        icon: LogOut,
        danger: true,
      });
      return items;
    });

    /** Leaf selection IS the action; HkMenu closes the menu around the
     *  emit, so each branch only fires its own side effect. */
    function onUserMenuSelect(key: string, item?: HkMenuItem) {
      // The pending-identity escape row is the ONE built-in key that still
      // dispatches while the host owns the rows: the menu renders it over
      // host rows (see userMenuItems), so a press must reach the same
      // force-sign-out the no-items menu fires — otherwise the escape
      // hatch is a row that does nothing in the very race it exists for.
      if (props.items && key !== "force-signout") {
        // Host-owned rows: the header adds no meaning to the keys — the
        // row HkMenu selected is handed back as it was supplied.
        emit("select", key, item ?? { key, label: key });
        return;
      }
      if (key === "avatar") {
        avatarModalOpen.value = true;
      } else if (key === "locale" && slots["locale-picker"]) {
        // Host-popup mode: the menu closes around the select (HkMenu's
        // own behaviour) and the popup takes over the anchor's spot.
        localePickerOpen.value = true;
      } else if (key.startsWith("locale:")) {
        emit("localeSelect", key.slice("locale:".length));
      } else if (key === "go-to-frontend") {
        emit("goToFrontend");
      } else if (key === "logout") {
        emit("logout");
      } else if (key === "force-signout") {
        props.onForceSignOut?.();
      }
    }

    // The header hangs the shared three-zone geometry (grid: two equal
    // side tracks around a shrinkable centre) — the same contract the
    // chat frontend top bar uses, so a page header-centre group sits on
    // the true viewport middle on BOTH faces at every width. (Comment
    // lives OUTSIDE the class expression: the self-sufficiency audit
    // reads that expression's literals, and prose apostrophes inside it
    // parse as string boundaries.)
    //
    // Chrome mode is also the caption-band contract: the header IS the
    // window title bar there, so it claims the titlebar layer
    // (.hk-chrome-band) and an open modal's veil paints UNDER it — the
    // drag row and its HkWindowControls stay alive while any HkModal
    // covers the app, the same immunity HkTitleBar gives a real caption
    // strip (styles/admin-tokens.scss, the chrome-band block).
    // Since the MASK leg (2026-12-24) the band also wears its own veil
    // under an open window: everything but the spared window controls
    // blurs and stops taking clicks, while the row keeps dragging.
    return () => (
      <header
        class={[
          "s-glass-header",
          "s-balanced-header",
          props.compact ? "s-glass-header--compact" : "",
          props.chrome ? "s-glass-header--chrome" : "",
          props.chrome ? "hk-chrome-band" : "",
        ]}
        data-tauri-drag-region={props.chrome ? CHROME_BAND_DRAG_REGION : undefined}
        data-hk-tooltip-band-overlap={props.chrome ? "true" : undefined}
      >
        <div ref={userTriggerRef} class="s-admin-header-user s-header-wing-start">
          {/* The hamburger rides INSIDE the left wing: the balanced grid
           * above owns the header's columns, and a fourth in-flow child
           * would fall into the left wing's track and skew every column
           * after it. Inside the wing it keeps its place (leftmost, ahead
           * of the avatar) at the wing's own 16px rhythm.
           *
           * BRAND-AS-TRIGGER (2026-11-25 user direction): when the face
           * carries a brand mark, the mark ITSELF is the drawer trigger —
           * the standalone hamburger is redundant chrome (多此一举) and,
           * worse, it only mounts after JS (the shell's mounted gate),
           * leaving a pre-hydration phone with NO visible nav affordance.
           * The brand renders in SSR, so making it the trigger gives the
           * phone a visible menu affordance from first paint. The standalone
           * hamburger stays only for faces WITHOUT a brand (there is
           * nothing else to tap). */}
          {props.showHamburger && !brandedMenuFace.value && (
            <HButton
              variant="ghost"
              size="sm"
              onClick={() => emit("hamburger")}
            >
              <Menu size={20} class="s-admin-header-hamburger-icon" />
            </HButton>
          )}
          {identityMounted.value && !brandedMenuFace.value && (
            <HkAvatarButton
              avatarUrl={props.avatarUrl}
              username={props.username}
              label={props.avatarTriggerLabel ?? t("hikari::adminHeader.avatarTrigger", "Account menu")}
              popup={props.avatarAction === "drawer" ? "dialog" : "menu"}
              expanded={props.avatarAction === "menu" ? userMenuOpen.value : undefined}
              onClick={onAvatarClick}
            />
          )}
          {/* The brand mark (opt-in brandSrc / brand slot, desktop face
           * only): the static site logo takes the identity trigger's
           * spot — an identity, not a control (div-variant HkLogo, no
           * href, no button semantics; the pointer cursor is pinned off
           * in admin-tokens). The drawer face never renders it — the
           * avatar trigger above IS the drawer path there, so that wing
           * stays byte-identical. The slot wins when both channels are
           * supplied. On this face the account machinery below (the
           * dropdown and its carrier slots) does not mount at all —
           * the ZERO ACCOUNT SURFACE clause of the brand contract. */}
          {brandedMenuFace.value && (
            props.showHamburger ? (
              /* Mobile drawer face: the brand IS the menu trigger (see the
               * brand-as-trigger note at the hamburger above). A real button
               * so the affordance is honest; the static-brand styling stays
               * via the shared class, the trigger chrome is pinned off. */
              <button
                type="button"
                class="s-admin-header-brand s-admin-header-brand--trigger"
                aria-label={t("hikari::adminHeader.openNav", "Open navigation")}
                onClick={() => emit("hamburger")}
              >
                {slots.brand ? slots.brand() : (
                  <HkLogo src={props.brandSrc} alt={props.brandAlt} size="sm" />
                )}
              </button>
            ) : (
              <span class="s-admin-header-brand">
                {slots.brand ? slots.brand() : (
                  <HkLogo src={props.brandSrc} alt={props.brandAlt} size="sm" />
                )}
              </span>
            )
          )}
          {/* The reserved workspace-switcher slot (drawer face only).
              The chat header's left wing is avatar + ws-trigger button,
              and that wing's min-content floor is what keeps the
              header-centre strip off the space on a phone. The console
              has no workspace concept, but the drawer face hides the
              title too — without a stand-in the wing's floor is just
              the 28px avatar and a wide centre strip slides left into
              the slot and reads as hugging the avatar (2026-10-29 user
              direction: 头像右侧留白，前后台布局统一). An aria-hidden
              blank of the trigger's own footprint keeps both faces'
              left wings at the same floor. */}
          {props.avatarAction === "drawer" && (
            <span class="s-admin-header-ws-slot" aria-hidden="true" />
          )}
          {/* WHERE am I — the open view's title, not the nickname. The
              1.5 line-height (in the class) keeps descenders (g, y, p)
              inside the truncate clip box: the default text-sm box is
              exactly the em advance, so zoom/subpixel rounding in a
              scaled root shaves the ink off at the bottom (user report
              2026-09-12: the "g" tail of the nickname was visibly cut). */}
          {props.avatarAction === "menu" && props.title && (
            <span class="s-admin-header-title">{props.title}</span>
          )}
        </div>

        {/* The account dropdown: NOT mounted on the branded desktop face
         * (zero account surface — identity / user-menu-extra /
         * user-menu-items have no carrier there); every other face
         * mounts it exactly as before.
         * In chrome mode it is a caption-band attachment — the header IS
         * the window titlebar there, so the panel must paint ABOVE it
         * (aboveChrome): the same exception the chat face's HeaderLeft
         * passes for its menus (2026-11-17 user direction;
         * overlay/topRoot.ts). */}
        {!brandedMenuFace.value && (
          <HkMenu
            open={userMenuOpen.value}
            onUpdate:open={(v: boolean) => { userMenuOpen.value = v; }}
            anchorRef={userTriggerRef.value ?? null}
            placement="bottom-start"
            title={props.avatarTriggerLabel ?? t("hikari::adminHeader.avatarTrigger", "Account menu")}
            items={userMenuItems.value}
            aboveChrome={props.chrome}
            onSelect={onUserMenuSelect}
          >
            {{
              header: () => (
              !props.username && !props.userEmail ? (
                // Pending identity: a spinner beside the label reads as
                // "actively working", not a frozen panel.
                <div class="s-user-header s-user-header--pending">
                  <HSpinner size="sm" />
                  <div class="s-user-header-email">{props.signingInLabel ?? t("hikari::adminHeader.signingIn", "Signing in…")}</div>
                </div>
              ) : slots.identity ? (
                // Host-owned identity block (shell-unify wave 7): hosts
                // with a richer identity vocabulary (localized group
                // names, account-type badges, copy badges) inject their
                // ONE component here; the built-in block below stays for
                // hosts without one.
                slots.identity()
              ) : (
                // Identity block FIRST — avatar, nickname, login email,
                // permission badges — the same grammar the chat
                // frontend's user-menu header uses (the shared
                // s-user-header profile variant).
                <div class="s-user-header s-user-header--profile">
                  <span class="s-user-avatar-chip" aria-hidden="true">
                    {menuAvatar.src.value ? (
                      <img
                        src={menuAvatar.src.value}
                        alt=""
                        class="s-user-avatar-img"
                        onError={menuAvatar.onError}
                      />
                    ) : (
                      <HkAvatarGlyph class="s-user-avatar" text={(typeof props.username === "string" ? props.username.charAt(0).toUpperCase() : "") || "?"} />
                    )}
                  </span>
                  <div class="s-user-header-body">
                    {props.username && <div class="s-user-header-name">{props.username}</div>}
                    {props.userEmail && <div class="s-user-header-email">{props.userEmail}</div>}
                    {props.userGroups && props.userGroups.length > 0 && (
                      <div class="s-user-header-groups">
                        {props.userGroups.map((g: { id: string; name: string }) => (
                          <HBadge
                            key={g.id}
                            variant={g.name === "Administrators" ? "error" : "primary"}
                            size="sm"
                          >
                            {g.name === "Administrators"
                              ? (props.adminGroupLabel ?? t("hikari::adminHeader.adminGroup", "Administrators"))
                              : g.name}
                          </HBadge>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )
            ),
            /* Host-owned tail rows (L39 ruling a): appended AFTER every
             * built-in row — the account-center / change-password entries
             * erp has been passing since 0.55.241. `close` dismisses the
             * dropdown so a navigating entry leaves no orphaned menu. */
            footer: () =>
              slots["user-menu-extra"]?.({
                close: () => { userMenuOpen.value = false; },
              }) ?? [],
            /* Host-owned account rows, seated IMMEDIATELY above the
             * logout row. HkMenu's `before-item` hook fires right before
             * each root row; the `key === "logout"` guard narrows it to
             * that one splice point, so the rows join the row run bare —
             * no wrapper, no divider, DOM order = Tab order = visual
             * order (the host rows are native buttons). The menu's
             * pending-identity shape has no logout row and so no splice
             * point either: host account rows wait for an identity like
             * every built-in action row. Forwarded only while the host
             * supplies the slot — a header without it hands the menu the
             * exact slot set it always did. */
            ...(slots["user-menu-items"]
              ? {
                  "before-item": ({ key }: { key: string }): VNode[] =>
                    key === "logout"
                      ? slots["user-menu-items"]?.({
                          close: () => { userMenuOpen.value = false; },
                        }) ?? []
                      : [],
                }
              : {}),
            /* Host-owned trailing controls, forwarded only while the
             * host supplies `items` (the built-in rows have no lane) —
             * a header without it hands the menu the exact slot set it
             * always did. */
            ...(props.items && slots["item-trailing"]
              ? {
                  "item-trailing": (params: HkAdminHeaderItemTrailingSlot): VNode[] =>
                    slots["item-trailing"]?.(params) ?? [],
                }
              : {}),
          }}
          </HkMenu>
        )}

        {/* Page-owned centre group (page filter tab strips, segmented
         *  option pickers) — the console face of the balanced header the
         *  chat frontend's top bar already uses: the shared grid pins
         *  this column to the true viewport middle and lets the strip
         *  slide inside its own box when space runs short. Rendered only
         *  when the host provides it, so headers without a centre keep
         *  the exact DOM they always had. */}
        {slots.center && (
          <div class="s-admin-header-center s-header-wing-center">
            {slots.center()}
          </div>
        )}

        <div ref={clusterRoot} class="s-admin-header-actions s-header-wing-end">
          {props.showEmergencyStop && (
            <button
              class={[
                "s-admin-header-emergency",
                props.emergencyStopLoading
                  ? "is-loading"
                  : "",
                props.emergencyStopActive ? "is-active" : "",
              ]}
              disabled={props.emergencyStopLoading}
              title={props.emergencyStopActive
                ? props.emergencyStopActiveTitle
                : props.emergencyStopTitle}
              onClick={() => emit("emergencyStop")}
            >
              {props.emergencyStopActive
                ? props.emergencyStopActiveLabel
                : props.emergencyStopLabel}
            </button>
          )}
          {slots["emergency-stop-extra"]?.()}
          {actionCluster.visibleItems.value.map((item) => (
            <span key={item.key} class="s-admin-header-action">
              {item.vnode}
            </span>
          ))}
          {actionCluster.renderOverflow()}
          {actionParts.value.fixed.map((item) => (
            <span key={item.key} class="s-admin-header-action">
              {item.vnode}
            </span>
          ))}
          {slots["theme-toggle"]?.()}
        </div>

        {/* The avatar-modal host surface rides the account dropdown (its
         * Camera row opens it) — no dropdown on the branded desktop face,
         * no modal carrier either. Other faces mount it as before. */}
        {!brandedMenuFace.value && slots["avatar-modal"]?.({
          open: avatarModalOpen.value,
          onUpdateOpen: (v: boolean) => { avatarModalOpen.value = v; },
        })}

        {/* Host-owned locale popup (L39 ruling a): the Language row's
         * trigger target. Anchored to the avatar trigger — the popup
         * opens where the dropdown was, so the handoff reads as the
         * menu sliding into a picker rather than a second surface. The
         * popup's ONLY trigger is that Language row, so the branded
         * desktop face (no dropdown) has no carrier for it either —
         * an inert popup with a dead trigger is exactly the dead-tree
         * shape this contract refuses to mount. */}
        {!brandedMenuFace.value && slots["locale-picker"]?.({
          open: localePickerOpen.value,
          onUpdateOpen: (v: boolean) => { localePickerOpen.value = v; },
          triggerRef: userTriggerRef.value ?? null,
        })}
      </header>
    );
  },
});
