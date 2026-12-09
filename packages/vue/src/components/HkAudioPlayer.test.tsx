import { afterEach, describe, expect, it } from "vitest";
import { createApp, h } from "vue";

import HkAudioPlayer from "./HkAudioPlayer";
import { setLocale } from "../i18n/context";
import jaBundle from "../i18n/locales/ja/components.json";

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

describe("HkAudioPlayer", () => {
  it("renders the md card by default: header, empty info column, native audio", () => {
    const c = mount(h(HkAudioPlayer, { src: "https://example.com/a.mp3" }));
    const root = c.querySelector(".hk-audio-player") as HTMLElement;
    expect(root).not.toBeNull();
    expect(root.className).toBe("hk-audio-player hk-audio-player-md");
    // The header band is unconditional; both of its halves are not.
    expect(c.querySelector(".hk-audio-player-header")).not.toBeNull();
    expect(c.querySelector(".hk-audio-player-cover")).toBeNull();
    expect(c.querySelector(".hk-audio-player-title")).toBeNull();
    expect(c.querySelector(".hk-audio-player-artist")).toBeNull();
    const audio = c.querySelector("audio.hk-audio-player-audio") as HTMLAudioElement;
    expect(audio).not.toBeNull();
    expect(audio.getAttribute("src")).toBe("https://example.com/a.mp3");
    // `controls` defaults on, the other three flags off.
    expect(audio.controls).toBe(true);
    expect(audio.autoplay).toBe(false);
    expect(audio.loop).toBe(false);
    expect(audio.muted).toBe(false);
  });

  it("paints cover, title and artist only when present", () => {
    const c = mount(
      h(HkAudioPlayer, {
        src: "https://example.com/a.mp3",
        title: "Field recording 01",
        artist: "Ada",
        cover: "https://example.com/covers/field-01.png",
      }),
    );
    expect(c.querySelector(".hk-audio-player-cover")).not.toBeNull();
    const img = c.querySelector("img.hk-audio-player-cover-image") as HTMLImageElement;
    expect(img.getAttribute("src")).toBe("https://example.com/covers/field-01.png");
    // The cover's alt text is the track title when there is one.
    expect(img.getAttribute("alt")).toBe("Field recording 01");
    expect(
      (c.querySelector(".hk-audio-player-title") as HTMLElement).textContent,
    ).toBe("Field recording 01");
    expect(
      (c.querySelector(".hk-audio-player-artist") as HTMLElement).textContent,
    ).toBe("Ada");
  });

  it("each size rung lands its own class", () => {
    for (const [size, expected] of [
      ["small", "hk-audio-player-sm"],
      ["medium", "hk-audio-player-md"],
      ["large", "hk-audio-player-lg"],
    ] as const) {
      const c = mount(h(HkAudioPlayer, { src: "x.mp3", size }));
      const root = c.querySelector(".hk-audio-player") as HTMLElement;
      expect(root.className).toBe(`hk-audio-player ${expected}`);
    }
  });

  it("the four playback flags land on the native attributes", () => {
    const c = mount(
      h(HkAudioPlayer, {
        src: "x.mp3",
        autoplay: true,
        controls: false,
        loop_: true,
        muted: true,
      }),
    );
    const audio = c.querySelector("audio") as HTMLAudioElement;
    expect(audio.autoplay).toBe(true);
    // `controls: false` removes the attribute: the player has no
    // user-reachable transport at all.
    expect(audio.controls).toBe(false);
    // The Rust field spells it `loop_` (a keyword there); the attribute
    // it feeds is `loop`.
    expect(audio.loop).toBe(true);
    expect(audio.muted).toBe(true);
  });

  it("appends the host class after the size class and writes the style", () => {
    const c = mount(
      h(HkAudioPlayer, {
        src: "x.mp3",
        size: "small",
        class: "host-audio",
        style: "max-width:320px",
      }),
    );
    const root = c.querySelector(".hk-audio-player") as HTMLElement;
    expect(root.className).toBe("hk-audio-player hk-audio-player-sm host-audio");
    // The DOM serialises the inline style; the value is what matters.
    expect(root.style.maxWidth).toBe("320px");
  });

  it("the cover alt falls back to the hikari::audioPlayer.coverAlt key", async () => {
    // The alt fallback must come from the locale bundle, not a hard-coded
    // literal: under ja the key resolves to the bundle's value, which
    // differs from the English fallback a typo would silently render.
    await setLocale("ja");
    const c = mount(
      h(HkAudioPlayer, {
        src: "x.mp3",
        cover: "https://example.com/c.png",
      }),
    );
    const img = c.querySelector("img") as HTMLImageElement;
    expect(img.getAttribute("alt")).toBe(jaBundle["hikari::audioPlayer.coverAlt"]);
    // With a title the alt is the title on both halves, whatever the locale.
    const titled = mount(
      h(HkAudioPlayer, { src: "x.mp3", cover: "c.png", title: "Looping bed" }),
    );
    expect(
      (titled.querySelector("img") as HTMLImageElement).getAttribute("alt"),
    ).toBe("Looping bed");
    // setLocale mutates module-global i18n state — restore the default.
    await setLocale("en");
  });
});
