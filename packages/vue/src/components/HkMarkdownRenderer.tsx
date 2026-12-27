import { createApp, defineComponent, getCurrentInstance, nextTick, onBeforeUnmount, ref, type App, watch } from "vue";
import { preload as preloadIslandMarkdown, render as renderIslandMarkdown } from "../islands/markdown";
import HSpinner from "./HkSpinner";
import HkMermaidDiagram from "./HkMermaidDiagram";
import { applyInlineChipsToBody } from "./inlineChips";
import { attachOverlayScrollbars, type OverlayScrollbarHandle } from "../composables/useOverlayScrollbar";
import { useScrollScope } from "../composables/useScrollScope";
import { getMermaidEngine } from "../mermaid/engine";
import { openHyperlink } from "../runtime/hyperlink";
import "./HkMarkdownRenderer.scss";

/**
 * HkMarkdownRenderer — the Vue face of the markdown island.
 *
 * THE HTML IS NO LONGER PRODUCED HERE. Markdown parsing and HTML sanitising are
 * `../islands/markdown`'s `render(src)`, imported directly
 * (this component lives in a consumer's own page, where tairitsu's glue runtime
 * is not installed, so the WIT route — and with it the adapter — is the Rust
 * renderer's path, not this one). The Rust mirror
 * (`packages/components/src/display/markdown_renderer.rs`) WILL reach the SAME
 * module through `island-markdown.render`/the glue adapter once a published
 * `tairitsu-web` carries that binding; until then its GFM subset is a separate
 * implementation that no WIT path reaches (PR #1925, Known limits).
 * `scripts/island_contract.py` is the gate that holds the two ROUTES together
 * byte-for-byte, and it runs today because the adapter exists in tairitsu even
 * though the released Rust crate cannot yet call it.
 *
 * WHAT STAYED HERE, AND WHY IT IS NOT "RENDER LOGIC":
 *
 *   * STREAMING COALESCING (`scheduleParse`/`STREAM_COALESCE_MS`) — a chunk
 *     arriving every animation frame must not re-render the body every time.
 *     This is a scheduling policy of the COMPONENT (when to call render), not
 *     something the island's `render(src)` can express — the WIT face has no
 *     streaming and no options, deliberately.
 *   * THE PARSE MEMO (`parsedSourceKey`) — a chrome flip (`inlineChips`) or a
 *     prop flip re-seats the markup already in hand instead of paying a second
 *     render for the same body.
 *   * INLINE CHIPS (`applyInlineChipsToBody`) — a post-sanitise DOM pass that
 *     turns `{{ token }}` / `@ref` text runs into spans. It is hikari's own
 *     vocabulary, applied with `textContent` only, and it must run AFTER the
 *     island so it can never introduce markup the island did not sanitise.
 *   * MERMAID MOUNTING (`syncMermaidBlocks`) — the island emits a CARRIER block
 *     for a mermaid fence when a host engine is installed; swapping that carrier
 *     for a live `HkMermaidDiagram` sub-app is Vue mounting work, not string
 *     work, and it has no meaning in the Rust renderer.
 *   * OVERLAY SCROLLBARS + THE DELEGATED LINK CLICK — page chrome and the host's
 *     link coordinator, both component concerns.
 *
 * The plain-text fallback (`renderPlain`) and the "parse threw" path also stay:
 * they are what this component shows when the island cannot be used at all, and
 * the island's own failure is a thrown error rather than a degraded string.
 */

/** The plain fallback: the whole body escaped into one `<pre>`. */
function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderPlain(content: string): string {
  return `<pre class="hk-md-plain">${escapeHtml(content)}</pre>`;
}

/**
 * Render one body through the island — ASYNCHRONOUS here, SYNCHRONOUS there.
 *
 * Two different contracts live in these three lines, and the earlier revision of
 * this comment conflated them: it called this function synchronous while its
 * signature was already `async`, three lines above the body.
 *
 *   * the ISLAND's `render(src)` is SYNCHRONOUS — the WIT op it serves is, and
 *     the glue adapter answers `err` for a thenable. That is the contract.
 *   * THIS WRAPPER is async, and only because of WHEN the engines load: `marked`
 *     and `dompurify` are fetched on the first non-plain parse (most consumers
 *     never render markdown at all), so the wrapper awaits `preload()` and THEN
 *     calls the synchronous `render`. The Rust route has no equivalent await
 *     because a host installs the island after loading it; see the island's
 *     `preload` docstring.
 *
 * The `try` lives at the call site (`parse`), which falls back to
 * `renderPlain` — an island failure must degrade to visible text, never to a
 * blank card.
 */
async function renderMarkdown(content: string): Promise<string> {
  await preloadIslandMarkdown();
  return renderIslandMarkdown(content);
}

const STREAM_COALESCE_MS = 50;

export default defineComponent({
  name: "HkMarkdownRenderer",
  props: {
    content: { type: String, required: true },
    loading: { type: Boolean, default: false },
    plain: { type: Boolean, default: false },
    /**
     * Opt-in inline chip pass: fill-template tokens (`{{ name }}`) and
     * asset references (`@level/name`, bare `@name`) inside the
     * rendered prose chip up as `.hk-tpl-chip` spans (refs carry
     * `data-ref`, the muted variant). Applied AFTER sanitize, as pure
     * DOM surgery with `textContent` only — the pass cannot introduce
     * markup, and `code`/`pre`/`a` subtrees are skipped so literal
     * code and link text stay verbatim. Off by default: every existing
     * consumer renders exactly as before.
     */
    inlineChips: { type: Boolean, default: false },
    /**
     * Opaque per-surface tag carried on every link activation this body
     * hands to the coordinator (a media link taken by mediaActivate never
     * reaches it) — the host coordinator scopes its resolution with it (the
     * chest tags vendored protocol docs so their relative links map to
     * the docs site). Never interpreted by hikari itself.
     */
    linkContext: { type: String, default: undefined },
  },
  emits: {
    /**
     * An image, or a link whose target reads as a media file, was clicked
     * inside the body. `kind` is `image` | `video` | `audio` | `document`,
     * read from the target EXTENSION alone (the renderer never fetches it).
     * `src` is the attribute value as written — a relative path stays
     * relative, so the host resolves it against the page it trusts. The host
     * decides what opens. Without a listener nothing is emitted: a bare
     * image has no default action, while an image inside a link and a media
     * link fall back to the ordinary link path.
     */
    mediaActivate: (_media: { kind: "image" | "video" | "audio" | "document"; src: string }) => true,
  },
  setup(props, { emit }) {
    // Whether the host listens for media clicks is read from the vnode
    // props (the HkMasterDetail convention): a component emit returns
    // void, so whether it was taken has to be asked here, not of the return.
    const instance = getCurrentInstance();
    // @mediaActivate.once compiles to onMediaActivateOnce and Vue
    // strips it from attrs the same way; a host using the modifier still
    // gets its click.
    const hasMediaListener = () =>
      Boolean(instance?.vnode.props?.onMediaActivate) ||
      Boolean(instance?.vnode.props?.onMediaActivateOnce);
    // The scroll scope captured ONCE at setup (null without a scope):
    // attaches re-fire from watcher callbacks, where inject has no
    // component instance to read — the captured value carries the scope
    // membership across every re-attach (useScrollScope 2026-12 slice).
    const scrollScope = useScrollScope();

    const renderedHtml = ref("");
    const parseError = ref(false);
    // Monotonic parse counter: `renderedHtml` does not change when the
    // SAME body is re-parsed for a prop flip, so a watch on it would never
    // fire — and the chip pass mutates the DOM in place, leaving chips
    // behind after `inlineChips` goes back to false.
    const parseSeq = ref(0);

    let coalesceTimer: ReturnType<typeof setTimeout> | null = null;
    let parsePending = false;
    let lastParseStartedAt = Number.NEGATIVE_INFINITY;
    // Monotonic token: a coalesced parse can still overlap the previous one.
    // The island's `render` is synchronous, so two parses cannot interleave
    // INSIDE it — but a coalesce timer, a `parseNow` chrome flip and a stream
    // chunk can all queue parses in one tick, and the older one must never
    // overwrite the newer body if it lands last (a future island that regains an
    // async edge would also be covered by this).
    let parseToken = 0;
    // Parse memo. `renderedHtml` is a pure function of (content, plain) — the
    // island's parse and sanitise configuration are module-fixed, so nothing
    // else can change the markup. Remembers the source the CURRENT html came
    // from, which lets an `inlineChips` flip (same body, different chrome)
    // re-seat the existing markup instead of paying a second island render for
    // it.
    let parsedSourceKey: string | null = null;

    function nowMs(): number {
      return typeof performance !== "undefined" && typeof performance.now === "function"
        ? performance.now()
        : Date.now();
    }

    function parseSourceKey(content: string, plain: boolean): string {
      return plain ? `plain\u0000${content}` : `md\u0000${content}`;
    }

    async function parse() {
      const token = (parseToken += 1);
      lastParseStartedAt = nowMs();
      const content = props.content;
      if (!content) {
        renderedHtml.value = "";
        parseError.value = false;
        parsedSourceKey = null;
        // Re-seat the body even when empty: the DOM pass is what prunes the
        // sub-apps and the overlay handles the now-gone content owned.
        parseSeq.value += 1;
        return;
      }
      const plain = props.plain;
      const sourceKey = parseSourceKey(content, plain);
      if (sourceKey === parsedSourceKey) {
        // Same body, different chrome: the markup is already in hand. Bump
        // the sequence so the chip pass re-runs from the pristine html.
        parseSeq.value += 1;
        return;
      }
      parseError.value = false;
      let html: string;
      try {
        // `renderMarkdown` awaits the island's LAZY engine load and then calls
        // the synchronous `render`. `plain` never touches markdown at all, which
        // is why it stays synchronous.
        html = plain ? renderPlain(content) : await renderMarkdown(content);
      } catch {
        parseError.value = true;
        html = renderPlain(content);
      }
      if (token !== parseToken) return; // a newer parse already owns the body
      renderedHtml.value = html;
      parsedSourceKey = sourceKey;
      parseSeq.value += 1;
    }

    /** @see STREAM_COALESCE_MS — coalesced entry for streaming content. */
    function scheduleParse(): void {
      parsePending = true;
      if (coalesceTimer !== null) return;
      const elapsed = nowMs() - lastParseStartedAt;
      if (elapsed >= STREAM_COALESCE_MS) {
        // Idle leading edge: start now, on the same tick the unfixed
        // renderer always did (first paint, SSR/hydration, a settled body
        // receiving one edit). The window exists only to collect a burst.
        parsePending = false;
        void parse();
        return;
      }
      coalesceTimer = setTimeout(() => {
        coalesceTimer = null;
        if (!parsePending) return;
        parsePending = false;
        void parse();
      }, STREAM_COALESCE_MS - elapsed);
    }

    /** Immediate entry for one-shot prop flips (drop a pending coalesce). */
    function parseNow(): void {
      if (coalesceTimer !== null) {
        clearTimeout(coalesceTimer);
        coalesceTimer = null;
      }
      parsePending = false;
      void parse();
    }

    // Overlay scrollbars (shared chrome) on the markdown blocks that can
    // rail horizontally: code blocks and table scrollers. The body is
    // innerHTML-rendered and fully replaced on every parse, so the
    // attachment set is reconciled after each render pass: handles whose
    // block left the DOM detach, fresh blocks attach.
    const bodyRef = ref<HTMLElement>();
    const overlayScrollbars: Array<{ el: HTMLElement; handle: OverlayScrollbarHandle }> = [];

    // Mounted mermaid sub-apps. Each diagram placeholder gets its own
    // createApp instance (the body is innerHTML, not vdom — a sub-app is
    // the only way to mount a component inside it); they are tracked so
    // a re-parse (body replaced wholesale) and the final unmount never
    // leak an app on a detached node.
    //
    // `source` is kept alongside the node so a re-parse can RECOGNISE a
    // diagram whose fence text did not change and hand the existing node
    // (with its live sub-app, board and canvas) into the new slot: the
    // mount is the expensive half of a mermaid block (engine layout), and
    // while streaming every chunk that grows a LATER part of the body
    // re-emits the fences above it byte-identically.
    const mermaidApps: Array<{ el: HTMLElement; app: App; source: string }> = [];

    function syncMermaidBlocks(body: HTMLElement): void {
      const carriers = [...body.querySelectorAll<HTMLElement>('.hk-md-mermaid-src[data-mermaid="pending"]')];
      // Reuse pool: mounted hosts grouped by fence source, in document
      // order, so identical fences pair up one-to-one and predictably.
      const spare = new Map<string, Array<{ el: HTMLElement; app: App; source: string }>>();
      for (const mounted of mermaidApps) {
        const list = spare.get(mounted.source);
        if (list) list.push(mounted);
        else spare.set(mounted.source, [mounted]);
      }
      const kept = new Set<{ el: HTMLElement; app: App; source: string }>();
      if (getMermaidEngine()) {
        for (const carrier of carriers) {
          const source = carrier.querySelector("code")?.textContent ?? "";
          const reuse = spare.get(source)?.shift();
          if (reuse) {
            // Same fence text → the same rendered diagram: splice the live
            // node into the re-seated body instead of unmounting it here
            // and mounting a byte-identical one a millisecond later.
            carrier.replaceWith(reuse.el);
            kept.add(reuse);
            continue;
          }
          const host = document.createElement("div");
          host.className = "hk-md-mermaid";
          host.dataset.mermaid = "mounted";
          carrier.replaceWith(host);
          // Report contexts are narrow reading panes: the minimap is noise,
          // so this host opts out of the overview AND its fit reserve. It still
          // inherits the shared readable viewport policy deliberately (40vh
          // auto cap, linear zoom, fitCap 1) rather than the old unbounded
          // suggested height and 1.25 fit ceiling.
          const app = createApp(HkMermaidDiagram, { source, minimap: false, interactive: true });
          app.mount(host);
          kept.add({ el: host, app, source });
        }
      }
      // Everything not carried into this pass belongs to a fence that is
      // gone from the body (or to a render with no engine): retire it.
      for (const mounted of mermaidApps) {
        if (!kept.has(mounted)) mounted.app.unmount();
      }
      mermaidApps.length = 0;
      mermaidApps.push(...kept);
    }

    function syncOverlayScrollbars() {
      for (let i = overlayScrollbars.length - 1; i >= 0; i--) {
        if (!overlayScrollbars[i].el.isConnected) {
          overlayScrollbars[i].handle.detach();
          overlayScrollbars.splice(i, 1);
        }
      }
      for (const el of bodyRef.value?.querySelectorAll<HTMLElement>(".hk-md-code, .hk-md-table-scroll") ?? []) {
        if (overlayScrollbars.some((c) => c.el === el)) continue;
        overlayScrollbars.push({ el, handle: attachOverlayScrollbars(el, { axis: "horizontal", scope: scrollScope }) });
      }
    }

    watch(parseSeq, () => {
      void nextTick(() => {
        const body = bodyRef.value;
        if (!body) return;
        // Re-seat the DOM on the pristine rendered HTML first: the chip
        // pass mutates it in place, so a prop flip must start from the
        // un-chipped markup (assigning the string Vue already patched is
        // idempotent; when the body did not change it is the only write).
        body.innerHTML = renderedHtml.value;
        // The chip pass runs BEFORE the overlay scan: it splits text
        // nodes, so the scan must reconcile against the final DOM.
        if (props.inlineChips) applyInlineChipsToBody(body);
        syncOverlayScrollbars();
        // Mermaid mounts last: it replaces its carrier subtrees
        // wholesale, which would orphan anything attached inside them.
        syncMermaidBlocks(body);
      });
    });

    // Content is the streaming dimension: coalesced (see scheduleParse).
    // `flush: "post"` keeps the parse behind any prop update that landed in
    // the same tick, so it always reads the settled props.
    //
    // REGISTERED AFTER THE `parseSeq` WATCHER. The order matters for the
    // SYNCHRONOUS paths only — and it is worth being exact about which those are,
    // because the earlier wording claimed the whole markdown path:
    //
    //   * `plain: true` and the empty-body path complete without awaiting
    //     anything, so with this watcher registered ABOVE the DOM pass the very
    //     first body would be parsed, `parseSeq` bumped, and the bump seen by
    //     nobody — the chip pass, the overlay scan and the mermaid mount would be
    //     skipped for that first body;
    //   * the normal markdown path cannot fail that way, because
    //     `await renderMarkdown(content)` (which awaits `preload()`) pushes the
    //     bump into a microtask after setup.
    //
    // MUT:island-watcher-order — MECHANISM ONLY. No committed test observes this
    // order: moving these two watchers above the DOM pass leaves all 128 markdown
    // tests green, and a plain-first probe green too (measured twice, by two
    // reviewers independently).
    //
    // The mechanism is real even so: this watcher is `immediate`, so it runs during
    // setup, and the `parseSeq` watcher is created AFTER it — an immediate
    // synchronous bump would land before any observer exists and be missed. That
    // is why the order is kept.
    //
    // What an earlier version of this comment claimed — "the first body rendered as
    // an empty card" — cannot happen in this component: the template renders
    // `innerHTML={renderedHtml.value}`, so Vue patches the body itself. A skipped
    // DOM pass loses only the chip pass, the overlay scan and the mermaid mount,
    // and on the synchronous paths (plain, empty) those are no-ops: the plain
    // branch emits a `<pre>` that `CHIP_SKIP_SELECTOR` excludes, and there are no
    // code blocks or carriers to mount.
    watch(
      () => props.content,
      () => { scheduleParse(); },
      { immediate: true, flush: "post" },
    );

    // Chrome flips are deliberate one-shot actions, not a stream: render at
    // once (the memo turns an `inlineChips` flip into a DOM re-seat).
    watch(
      () => [props.plain, props.inlineChips],
      () => { parseNow(); },
      { flush: "post" },
    );

    onBeforeUnmount(() => {
      // A stream can still be mid-flight at teardown: the pending coalesce
      // must not fire a parse (and a body write) on an unmounted component.
      if (coalesceTimer !== null) {
        clearTimeout(coalesceTimer);
        coalesceTimer = null;
      }
      parsePending = false;
      parseToken += 1;
      for (const c of overlayScrollbars) c.handle.detach();
      overlayScrollbars.length = 0;
      for (const m of mermaidApps) m.app.unmount();
      mermaidApps.length = 0;
    });

    /**
     * The media kind a URL reads as, or null for a plain link. By
     * extension only — the renderer never fetches a target to learn
     * its type; the host can re-judge with its own knowledge.
     */
    function mediaKind(url: string): "image" | "video" | "audio" | "document" | null {
      const path = url.split("?", 1)[0]!.split("#", 1)[0]!;
      const ext = path.slice(path.lastIndexOf(".") + 1).toLowerCase();
      if (!ext || ext === path) return null;
      if (["png", "jpg", "jpeg", "gif", "webp", "avif", "svg", "bmp"].includes(ext)) return "image";
      if (["mp4", "webm", "mov", "m4v", "mkv"].includes(ext)) return "video";
      if (["mp3", "wav", "ogg", "m4a", "aac", "flac"].includes(ext)) return "audio";
      if (["pdf", "docx", "doc", "pptx", "ppt", "xlsx", "xls"].includes(ext)) return "document";
      return null;
    }

    // THE link path (runtime/hyperlink.ts): every anchor this body
    // renders activates through the coordinator — a plain browser opens a
    // new tab, the native shell hands the URL to the system browser, and
    // the webview itself NEVER navigates (the 2026-11-12 protocol-modal
    // 404 was exactly an anchor left to its default behavior). All
    // modifier combos intercept too: ctrl/middle-click on the desktop
    // would otherwise navigate the app window the same way.
    function onBodyClick(event: MouseEvent): void {
      const target = event.target as HTMLElement | null;
      // An image, inside a link or not, is media first: the host may open
      // it in a viewer. The click only reaches the link path when no
      // listener takes it.
      const image = target?.closest?.("img[src]") as HTMLImageElement | null;
      // An empty src (a bare ![]() renders one) names no picture.
      const imageSrc = image?.getAttribute("src") ?? "";
      if (image && imageSrc) {
        event.preventDefault();
        if (hasMediaListener()) {
          emit("mediaActivate", { kind: "image", src: imageSrc });
          return;
        }
        // No listener: an image inside a link still activates the link (the
        // link path below); a bare image has no default to fall back to.
        if (!image.closest("a[href]")) return;
      }
      const anchor = target?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      event.preventDefault();
      const href = anchor.getAttribute("href") ?? "";
      const kind = mediaKind(href);
      if (kind && hasMediaListener()) {
        emit("mediaActivate", { kind, src: href });
        return;
      }
      void openHyperlink(href, {
        source: "markdown",
        ...(props.linkContext !== undefined ? { linkContext: props.linkContext } : {}),
      });
    }

    return () => (
      <div class="hk-markdown" data-plain={props.plain || undefined} data-loading={props.loading}>
        <div
          ref={bodyRef}
          class="hk-markdown-body"
          innerHTML={renderedHtml.value}
          onClick={onBodyClick}
        />
        {props.loading && (
          <div class="hk-markdown-overlay">
            <HSpinner center />
          </div>
        )}
      </div>
    );
  },
});
