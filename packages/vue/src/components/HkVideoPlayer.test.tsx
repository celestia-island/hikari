import { afterEach, describe, expect, it } from "vitest";
import { createApp, h } from "vue";

import HkVideoPlayer from "./HkVideoPlayer";

const mounts: Array<{ app: ReturnType<typeof createApp>; container: HTMLElement }> = [];

function mount(node: ReturnType<typeof h>) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp({ render: () => node });
  app.mount(container);
  mounts.push({ app, container });
  return container;
}

afterEach(() => {
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
});

describe("HkVideoPlayer", () => {
  it("renders the frame with the video as its only child", () => {
    const c = mount(h(HkVideoPlayer, { src: "https://example.com/v.mp4" }));
    const root = c.querySelector(".hk-video-player") as HTMLElement;
    expect(root).not.toBeNull();
    expect(root.className).toBe("hk-video-player");
    // No fallback text node: the "no video support" note is a comment in
    // the Rust source, not markup, and this half renders none either.
    expect(root.textContent).toBe("");
    const video = c.querySelector("video.hk-video-player-video") as HTMLVideoElement;
    expect(video).not.toBeNull();
    expect(video.getAttribute("src")).toBe("https://example.com/v.mp4");
    // `controls` defaults on, the other three flags off.
    expect(video.controls).toBe(true);
    expect(video.autoplay).toBe(false);
    expect(video.loop).toBe(false);
    expect(video.muted).toBe(false);
  });

  it("the poster lands on the native attribute, empty string included", () => {
    const c = mount(
      h(HkVideoPlayer, {
        src: "v.mp4",
        poster: "https://example.com/poster.jpg",
      }),
    );
    const video = c.querySelector("video") as HTMLVideoElement;
    expect(video.getAttribute("poster")).toBe("https://example.com/poster.jpg");
    // Rust's field is a plain String: the default still writes the
    // attribute (empty), which browsers read as "no poster".
    const bare = mount(h(HkVideoPlayer, { src: "v.mp4" }));
    const bareVideo = bare.querySelector("video") as HTMLVideoElement;
    expect(bareVideo.getAttribute("poster")).toBe("");
  });

  it("the four playback flags land on the native attributes", () => {
    const c = mount(
      h(HkVideoPlayer, {
        src: "v.mp4",
        autoplay: true,
        controls: false,
        loop_: true,
        muted: true,
      }),
    );
    const video = c.querySelector("video") as HTMLVideoElement;
    expect(video.autoplay).toBe(true);
    expect(video.controls).toBe(false);
    // The Rust field spells it `loop_` (a keyword there); the attribute
    // it feeds is `loop`.
    expect(video.loop).toBe(true);
    expect(video.muted).toBe(true);
  });

  it("appends the host class to the frame and writes the style", () => {
    const c = mount(
      h(HkVideoPlayer, {
        src: "v.mp4",
        class: "host-video",
        style: "max-width:240px",
      }),
    );
    const root = c.querySelector(".hk-video-player") as HTMLElement;
    expect(root.className).toBe("hk-video-player host-video");
    expect(root.style.maxWidth).toBe("240px");
  });
});
