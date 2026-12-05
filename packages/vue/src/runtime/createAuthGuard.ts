/**
 * Shared auth route guard (family runtime).
 *
 * Upstreamed from shittim-chest (its copy was the most evolved form:
 * setupWizardRoute split, permissions-store factory, session-restore
 * retry, fetchUser failure semantics) to replace the per-repo forks —
 * the ERP adopter carried an older vendored copy under
 * `src/vendor/plana-ui/`. Structurally typed: no vue-router or pinia
 * dependency, so hikari stays UI-library-scoped and any router-shaped
 * object works.
 */

export interface AuthGuardOptions {
  loginRoute: string;
  homeRoute: string;
  setupRoute: string;
  /**
   * Optional distinct wizard route that actually performs initial setup.
   * Some apps split the flow into a redirect/landing page (`setupRoute`,
   * e.g. locale detection) and the wizard itself (`setupWizardRoute`). When
   * `needs_setup` is true the guard must allow BOTH, otherwise the landing
   * page can never navigate into the wizard (infinite redirect loop).
   */
  setupWizardRoute?: string;
  registerRoute?: string;
  useAuthStore: () => {
    isAuthenticated: boolean;
    user: unknown;
    tryRestoreSession: () => Promise<void>;
    checkSetup: () => Promise<{ needs_setup: boolean; registration_enabled?: boolean }>;
    // The guard only awaits the call — the store's `User` result is unused.
    fetchUser: () => Promise<unknown>;
  };
  onLazyLoadError?: (error: Error, target: string) => void;
  /**
   * Permissions store factory; optional — skipped when omitted. A factory
   * (not an instance) because pinia is installed after this module
   * evaluates: the router is created at module scope, so an eager
   * `usePermissionsStore()` here would run without an active pinia.
   */
  permissions?: () => {
    loaded: boolean;
    fetch: () => Promise<void>;
    has: (perm: string) => boolean;
    hasAny: (perms: string[]) => boolean;
  } | undefined;
  /**
   * Face-split hook, called when an AUTHENTICATED visitor reaches a
   * public route (login/setup). Resolve true when the browser was sent
   * elsewhere (full-page hop — the guard cancels navigation); false
   * renders the return target in-router as before. It receives the
   * target the guard is about to send the visitor to, so a split
   * deployment's hop can carry the return address along. Optional;
   * omitted behaves exactly like the pre-split guard. Upstreamed from
   * the ERP adopter's fork (the split face lives there by deployment).
   */
  onAuthenticatedPublicRoute?: (target: string) => Promise<boolean>;
  /**
   * Where an authenticated visitor on a public route is sent — the
   * "you are already signed in, go back to what you were doing"
   * address. Receives the route (its `query.redirect` is the login
   * page's return parameter); return a validated same-origin path, or
   * null/undefined for the home route. The guard does NOT trust the
   * parameter itself: the host resolves it through its own validator,
   * because a raw `?redirect=` can leave the origin or name the funnel.
   * Optional; omitted keeps the historical home-route return.
   */
  publicRouteTarget?: (to: GuardRoute) => string | null | undefined;
}

interface GuardRoute {
  name?: string | symbol | null;
  fullPath?: string;
  // Read by the host's `publicRouteTarget` resolver: the login page's
  // `?redirect=` is where a signed-in visitor was sent from.
  query?: Record<string, unknown>;
  meta?: Record<string, unknown>;
}

interface GuardRouter {
  // Accepts any guard signature (vue-router's NavigationGuard takes extra
  // args; slimmer routers take fewer) — the callback just inspects `to`.
  // The guard callback receives the route; vue-router also passes from/next
  // which we ignore. METHOD syntax keeps both sides assignable cast-free:
  // property-function syntax would fall under strictFunctionTypes' strict
  // contravariance and reject a real vue-router Router (field report e.cw
  // #84).
  beforeEach(fn: (to: GuardRoute, ...rest: unknown[]) => unknown): void;
  onError?(fn: (error: unknown, to: GuardRoute) => void): void;
}

export function createAuthGuard(router: GuardRouter, opts: AuthGuardOptions) {
  let sessionRestorePromise: Promise<void> | null = null;
  let setupChecked = false;

  router.beforeEach(async (to: GuardRoute) => {
    const auth = opts.useAuthStore();
    const permStore = opts.permissions?.();

    if (!auth.isAuthenticated) {
      if (!sessionRestorePromise) {
        sessionRestorePromise = auth.tryRestoreSession().catch(() => {
          // A failed restore must not stay memoized for the SPA
          // lifetime: the cookies may be perfectly valid and the first
          // attempt may just have raced a network blip. Nulling here
          // lets the next navigation (e.g. the login page's silent
          // restore, or simply clicking another route) retry.
          sessionRestorePromise = null;
        });
      }
      await sessionRestorePromise;
    }

    if (!setupChecked && !auth.isAuthenticated) {
      setupChecked = true;
      try {
        const result = await auth.checkSetup();
        const setupAllowed = [opts.setupRoute, opts.setupWizardRoute].filter(Boolean);
        if (result.needs_setup && !setupAllowed.includes(to.name as string)) {
          return { name: opts.setupRoute };
        }
        if (!result.needs_setup && to.name === opts.setupRoute) {
          return { name: opts.loginRoute };
        }
        if (
          !result.registration_enabled &&
          opts.registerRoute &&
          to.name === opts.registerRoute
        ) {
          return { name: opts.loginRoute };
        }
      } catch {
        // ignore
      }
    }

    if (to.meta?.requiresAuth !== false && !auth.isAuthenticated) {
      const redirect = to.fullPath && to.fullPath !== "/" ? to.fullPath : undefined;
      return { name: opts.loginRoute, query: redirect ? { redirect } : undefined };
    }

    if (auth.isAuthenticated && permStore && !permStore.loaded) {
      await permStore.fetch();
    }

    const publicRoutes = [opts.loginRoute, opts.setupRoute];
    if (opts.registerRoute) publicRoutes.push(opts.registerRoute);
    if (publicRoutes.includes(to.name as string) && auth.isAuthenticated) {
      // Face split: an authenticated visitor on a public route of the AUTH
      // face belongs on the other face. A plain in-router `return "/"` would
      // render the admin SPA on the auth origin, where every authed API call
      // is 307'd cross-origin and browsers strip the Authorization header on
      // cross-origin redirects — a guaranteed 401 → logout → /login →
      // cookie hand-off → "/" loop. Give the host hook the chance to perform
      // the full-page hop; when it declines (single-origin deployment,
      // already on the target face, health hiccup) fall back to the in-router
      // return target.
      //
      // The return address is decided BEFORE the hook runs, and handed to
      // it: a signed-in visitor who lands on /login?redirect=<page> was sent
      // away from that page by a 401, and "where they were" must survive
      // both exits — the split hop carries it across, the in-router return
      // renders it. Only the host's validated target is ever returned
      // (never `to.query.redirect` read here): the parameter is
      // attacker-craftable. No target → the home route.
      const target = opts.publicRouteTarget?.(to) || null;
      if (
        opts.onAuthenticatedPublicRoute &&
        (await opts.onAuthenticatedPublicRoute(target ?? "/"))
      ) {
        return false;
      }
      return target ?? "/";
    }

    if (auth.isAuthenticated && !auth.user) {
      // Identity hydration on a session-restored client. The fetch's
      // own failure path already clears the local session (see
      // useAuthBase — deliberately NOT a cookie-clearing logout), so the
      // only job here is to not let the rejection kill the navigation
      // — an aborted guard is reported to router.onError, where it was
      // misclassified as a lazy-load chunk failure and retried in a
      // loop. Redirect to the login page instead; if the fetch
      // succeeded the route renders with a real identity.
      try {
        await auth.fetchUser();
      } catch {
        if (!auth.isAuthenticated) {
          const redirect = to.fullPath && to.fullPath !== "/" ? to.fullPath : undefined;
          return { name: opts.loginRoute, query: redirect ? { redirect } : undefined };
        }
        // Transient failure while still authenticated: let the route
        // through — the shell's own authed-watch retries hydration.
      }
    }

    // Enforce meta-declared route permissions (`requiresPermission`). The
    // meta has been declared since the admin console landed (/backend with
    // "system.read") but was never consumed — AdminLayout hides its own
    // nav for callers lacking the permission, yet the route itself rendered
    // for ANY authenticated user (field report 2026-09: a non-admin opened
    // the console route from the user menu and got a broken half-page).
    // Deny only when a permission set is actually loaded; a store outage
    // (fetch failed, loaded=false) fails open exactly like before instead
    // of bricking navigation.
    const required = to.meta?.requiresPermission as string | string[] | undefined;
    if (
      auth.isAuthenticated &&
      permStore &&
      required !== undefined &&
      permStore.loaded &&
      !(Array.isArray(required) ? permStore.hasAny(required) : permStore.has(required))
    ) {
      return { name: opts.homeRoute };
    }
  });

  if (opts.onLazyLoadError) {
    router.onError?.((error: unknown, to: GuardRoute) => {
      opts.onLazyLoadError!(error as Error, to.fullPath ?? "");
    });
  }
}
