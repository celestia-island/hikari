import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, h, nextTick, ref } from "vue";

import HkMarkdownRenderer from "./HkMarkdownRenderer";

/**
 * The media activation seam (the report media entry, 2026-12-26 ruling):
 * an image, or a link whose target reads as a media file, fires
 * `mediaActivate` when the host listens; without a listener the click
 * changes nothing a plain reader would see. The link coordinator is mocked
 * so the plain-link path is observable. Pins:
 *  - a bare image fires `image` with its src — MUT:media-no-image (skip the
 *    img branch) reddens it;
 *  - a media link fires its kind — MUT:media-no-kind (mediaKind → null)
 *    reddens it;
 *  - a plain link still goes through the coordinator —
 *    MUT:media-swallow-links (take every link) reddens it;
 *  - without a listener a bare image does nothing and a media link falls
 *    back to the coordinator — MUT:media-always-take (ignore the listener)
 *    reddens it;
 *  - every image click cancels the browser default, listener or not, so a
 *    linked image never navigates the app window —
 *    MUT:media-no-prevent (drop the preventDefault) reddens it;
 *  - only a media extension is media: a .txt link stays a link — the
 *    src-LESS half of the same case is carried by the empty-src guard now
 *    (MUT:media-any-img is therefore redundant with MUT:media-empty-src) —
 *    MUT:media-wide-table (add txt) reddens it;
 *  - the .once modifier counts as a listener (it compiles to
 *    onMediaActivateOnce) — MUT:media-once-blind (only check the bare prop)
 *    reddens it;
 *  - with no listener a linked image still reaches the coordinator —
 *    MUT:media-no-fallback (stop after the image branch) reddens it;
 *  - a listener bound after mount is honoured (the check reads the vnode per
 *    click) — MUT:media-cache-listener (cache at setup) reddens it;
 *  - an empty src is not a media click — MUT:media-empty-src reddens it.
 */
const coordinator = vi.hoisted(() => ({ opened: [] as string[] }));
vi.mock("../runtime/hyperlink", () => ({
  openHyperlink: (url: string) => { coordinator.opened.push(url); return Promise.resolve(); },
}));

const mounts: { app: ReturnType<typeof createApp>; container: HTMLElement }[] = [];

type Media = { kind: "image" | "video" | "audio" | "document"; src: string };

function mount(content: string, onMedia?: (m: Media) => void) {
  const holder = ref(content);
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp({
    render: () => h(HkMarkdownRenderer, { content: holder.value, onMediaActivate: onMedia }),
  });
  app.mount(container);
  mounts.push({ app, container });
  return { container, set: (v: string) => void (holder.value = v) };
}

async function settleFor(root: HTMLElement, selector: string, tries = 120): Promise<void> {
  for (let i = 0; i < tries; i += 1) {
    if (root.querySelector(selector)) return;
    await new Promise((r) => setTimeout(r, 5));
    await nextTick();
  }
}

function click(el: Element): MouseEvent {
  const event = new MouseEvent("click", { bubbles: true, cancelable: true });
  el.dispatchEvent(event);
  return event;
}

afterEach(() => {
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
  coordinator.opened.length = 0;
});

describe("HkMarkdownRenderer media activation", () => {
  it("fires image with the src when a bare image is clicked", async () => {
    const seen: Media[] = [];
    const { container } = mount("![pic](https://x.test/a.png)", (m) => seen.push(m));
    await settleFor(container, "img");
    click(container.querySelector("img")!);
    expect(seen).toEqual([{ kind: "image", src: "https://x.test/a.png" }]);
    expect(coordinator.opened).toEqual([]);
  });

  // MUT:media-no-strip (keep the query and hash) reddens the first entry —
  // Clip.MOV?t=3#x reads as no extension at all.
  it("fires the media kind for a link and strips query and hash first", async () => {
    const seen: Media[] = [];
    const { container } = mount("[v](https://x.test/Clip.MOV?t=3#x) [d](/files/report.pdf) [a](/x/track.ogg) [j](/x/pic.jpeg)", (m) => seen.push(m));
    await settleFor(container, "a");
    for (const a of container.querySelectorAll("a")) click(a);
    expect(seen).toEqual([
      { kind: "video", src: "https://x.test/Clip.MOV?t=3#x" },
      { kind: "document", src: "/files/report.pdf" },
      { kind: "audio", src: "/x/track.ogg" },
      { kind: "image", src: "/x/pic.jpeg" },
    ]);
    expect(coordinator.opened).toEqual([]);
  });

  it("leaves a plain link to the coordinator even with a listener", async () => {
    const seen: Media[] = [];
    const { container } = mount("[site](https://x.test/about) [noext](https://x.test/download)", (m) => seen.push(m));
    await settleFor(container, "a");
    for (const a of container.querySelectorAll("a")) click(a);
    expect(seen).toEqual([]);
    expect(coordinator.opened).toEqual(["https://x.test/about", "https://x.test/download"]);
  });

  it("does nothing for a bare image and falls back to the link without a listener", async () => {
    const { container } = mount("![pic](https://x.test/a.png) [v](https://x.test/c.mp4)");
    await settleFor(container, "img");
    click(container.querySelector("img")!);
    expect(coordinator.opened).toEqual([]);
    click(container.querySelector("a")!);
    expect(coordinator.opened).toEqual(["https://x.test/c.mp4"]);
  });

  it("cancels the browser default on every image click, listener or not", async () => {
    // A linked image navigating the app window is the 2026-11-12
    // protocol-modal 404 shape; the cancel here catches it —
    // MUT:media-no-prevent reddens this.
    const withListener = mount("![pic](https://x.test/a.png)", () => {});
    await settleFor(withListener.container, "img");
    expect(click(withListener.container.querySelector("img")!).defaultPrevented).toBe(true);
    const bare = mount("[![pic](https://x.test/a.png)](https://x.test/about)");
    await settleFor(bare.container, "img");
    expect(click(bare.container.querySelector("img")!).defaultPrevented).toBe(true);
    // The combination the image branch alone protects: a linked image WITH a
    // listener returns right after the emit, so the anchor branch never runs
    // and cannot cancel for it — MUT:media-prevent-linked-listener (skip the
    // cancel only here) reddens this.
    const linked = mount("[![pic](https://x.test/a.png)](https://x.test/about)", () => {});
    await settleFor(linked.container, "img");
    const before = coordinator.opened.length;
    expect(click(linked.container.querySelector("img")!).defaultPrevented).toBe(true);
    expect(coordinator.opened.length).toBe(before);
  });

  it("treats the once modifier as a listener", async () => {
    const seen: Media[] = [];
    const container = document.createElement("div");
    document.body.appendChild(container);
    const app = createApp({
      render: () =>
        h(HkMarkdownRenderer, {
          content: "![pic](https://x.test/a.png)",
          onMediaActivateOnce: (m: Media) => seen.push(m),
        }),
    });
    app.mount(container);
    mounts.push({ app, container });
    await settleFor(container, "img");
    click(container.querySelector("img")!);
    expect(seen).toEqual([{ kind: "image", src: "https://x.test/a.png" }]);
  });

  it("still reaches the coordinator from a linked image with no listener", async () => {
    const { container } = mount("[![pic](https://x.test/a.png)](https://x.test/about)");
    await settleFor(container, "img");
    click(container.querySelector("img")!);
    expect(coordinator.opened).toEqual(["https://x.test/about"]);
  });

  it("honours a listener bound after mount", async () => {
    const seen: Media[] = [];
    const listener = ref<((m: Media) => void) | undefined>(undefined);
    const container = document.createElement("div");
    document.body.appendChild(container);
    const app = createApp({
      render: () =>
        h(HkMarkdownRenderer, {
          content: "![pic](https://x.test/a.png)",
          onMediaActivate: listener.value,
        }),
    });
    app.mount(container);
    mounts.push({ app, container });
    await settleFor(container, "img");
    click(container.querySelector("img")!);
    expect(seen).toEqual([]);
    // The first click had no listener, so the image branch stopped at the
    // cancel; nothing reached the coordinator either (no link around it).
    expect(coordinator.opened).toEqual([]);
    listener.value = (m) => seen.push(m);
    await nextTick();
    click(container.querySelector("img")!);
    expect(seen).toEqual([{ kind: "image", src: "https://x.test/a.png" }]);
  });

  it("ignores an image with an empty src", async () => {
    const seen: Media[] = [];
    const { container } = mount("![]( )", (m) => seen.push(m));
    await settleFor(container, "img");
    const img = container.querySelector("img");
    if (img) click(img);
    expect(seen).toEqual([]);
  });

  it("leaves a .txt link and a src-less image alone", async () => {
    const seen: Media[] = [];
    const { container } = mount("[t](https://x.test/notes.txt) <img alt=\"bare\">", (m) => seen.push(m));
    await settleFor(container, "a");
    click(container.querySelector("a")!);
    expect(seen).toEqual([]);
    expect(coordinator.opened).toEqual(["https://x.test/notes.txt"]);
    const img = container.querySelector("img");
    if (img) expect(click(img).defaultPrevented).toBe(false);
  });

  it("takes an image inside a link as media, not as the link", async () => {
    const seen: Media[] = [];
    const { container } = mount("[![pic](https://x.test/a.png)](https://x.test/about)", (m) => seen.push(m));
    await settleFor(container, "img");
    click(container.querySelector("img")!);
    expect(seen).toEqual([{ kind: "image", src: "https://x.test/a.png" }]);
    expect(coordinator.opened).toEqual([]);
  });
});
