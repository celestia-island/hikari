import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, h, nextTick, ref } from "vue";

import HkMediaPlayer from "./HkMediaPlayer";

/**
 * The segment / frame surface the player exposes, and the mutation each pin
 * holds:
 *  - `seekTo` lands on an absolute time and clamps to the duration —
 *    MUT:player-seek-unclamped (no clamp) reddens the clamp assertion;
 *  - `captureFrame` paints the current video frame onto a canvas at the
 *    element's intrinsic size and hands back a PNG —
 *    MUT:player-frame-no-draw (skip drawImage) and
 *    MUT:player-frame-wrong-size (a fixed size) each redden it;
 *  - audio has no frame to grab (an audio element has no video size, which
 *    is what the null rests on) — the type check alone is an equivalent
 *    mutation on that path, so this is a recorded one, not a pinned one;
 *  - a tainted canvas rejects with the browser's error rather than resolving
 *    null — MUT:player-frame-swallow (catch and resolve null) reddens it;
 *  - a non-finite seek is ignored — MUT:player-seek-nan (drop the guard)
 *    reddens it.
 */
const mounts: Array<{ app: ReturnType<typeof createApp>; container: HTMLElement }> = [];
afterEach(() => {
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
  vi.restoreAllMocks();
});

type Player = {
  currentTime: number;
  duration: number;
  seekTo: (t: number) => void;
  captureFrame: () => Promise<Blob | null>;
};

function mountPlayer(type: "video" | "audio", videoSize?: { w: number; h: number }) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const player = ref<Player | null>(null);
  const app = createApp({
    setup: () => () => h(HkMediaPlayer, { ref: player, src: "blob:media", type }),
  });
  app.mount(container);
  mounts.push({ app, container });
  const el = container.querySelector(type === "video" ? "video" : "audio") as HTMLVideoElement;
  // happy-dom has no decoder: give the element a duration (and a frame size
  // for video) so the exposed surface has something to read.
  Object.defineProperty(el, "duration", { configurable: true, get: () => 120 });
  if (videoSize) {
    Object.defineProperty(el, "videoWidth", { configurable: true, get: () => videoSize.w });
    Object.defineProperty(el, "videoHeight", { configurable: true, get: () => videoSize.h });
  }
  return { player, el, container };
}

describe("HkMediaPlayer — the exposed segment surface", () => {
  it("seeks to an absolute time and clamps it to the duration", async () => {
    const { player, el } = mountPlayer("video", { w: 320, h: 180 });
    await nextTick();
    player.value!.seekTo(30);
    expect(el.currentTime).toBe(30);
    player.value!.seekTo(500);
    expect(el.currentTime).toBe(120);
    player.value!.seekTo(-5);
    expect(el.currentTime).toBe(0);
  });

  it("captures the current frame as a PNG at the element's intrinsic size", async () => {
    const { player } = mountPlayer("video", { w: 320, h: 180 });
    await nextTick();
    const drawImage = vi.fn();
    const toBlob = vi.fn((cb: BlobCallback, _type?: string) => cb(new Blob(["png"], { type: "image/png" })));
    const makeCanvas = document.createElement.bind(document);
    let canvas!: HTMLCanvasElement;
    vi.spyOn(document, "createElement").mockImplementation((tag: string) => {
      const c = makeCanvas(tag);
      if (tag === "canvas") {
        canvas = c as HTMLCanvasElement;
        Object.defineProperty(c, "getContext", { configurable: true, value: () => ({ drawImage }) });
        Object.defineProperty(c, "toBlob", { configurable: true, value: toBlob });
      }
      return c;
    });
    const blob = await player.value!.captureFrame();
    expect(blob).not.toBeNull();
    expect(drawImage).toHaveBeenCalledTimes(1);
    // The frame is painted onto a canvas the size of the VIDEO, not of
    // some fixed box — MUT:player-frame-wrong-size reddens this.
    expect([canvas.width, canvas.height]).toEqual([320, 180]);
    expect(toBlob.mock.calls[0][1]).toBe("image/png");
  });

  it("rejects when the canvas is tainted instead of resolving null", async () => {
    const { player } = mountPlayer("video", { w: 320, h: 180 });
    await nextTick();
    const makeCanvas = document.createElement.bind(document);
    vi.spyOn(document, "createElement").mockImplementation((tag: string) => {
      const c = makeCanvas(tag);
      if (tag === "canvas") {
        const ctx = { drawImage: vi.fn() };
        Object.defineProperty(c, "getContext", { configurable: true, value: () => ctx });
        Object.defineProperty(c, "toBlob", {
          configurable: true,
          value: () => { throw new DOMException("tainted", "SecurityError"); },
        });
      }
      return c;
    });
    await expect(player.value!.captureFrame()).rejects.toThrow(/Security|tainted/);
  });

  it("ignores a non-finite seek", async () => {
    const { player, el } = mountPlayer("video", { w: 320, h: 180 });
    await nextTick();
    player.value!.seekTo(30);
    expect(() => player.value!.seekTo(Number.NaN)).not.toThrow();
    expect(() => player.value!.seekTo(Number.POSITIVE_INFINITY)).not.toThrow();
    expect(el.currentTime).toBe(30);
  });

  it("has no frame to grab from audio", async () => {
    const { player } = mountPlayer("audio");
    await nextTick();
    expect(await player.value!.captureFrame()).toBeNull();
  });
});
