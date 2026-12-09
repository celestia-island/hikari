import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, h, nextTick } from "vue";

import HkCarousel from "./HkCarousel";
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

function slides(count: number) {
  return Array.from(
    { length: count },
    (_, i) =>
      h("div", {
        style: "flex:0 0 100%;height:80px;background:#161b22;color:#c9d1d9",
      }, `Slide ${i + 1}`),
  );
}

/** Mount with the default slot filled by `count` plain slide divs. */
function carousel(props: Record<string, unknown>, count = 3) {
  return mount(h(HkCarousel, props, () => slides(count)));
}

/** The track's written transform, as the runtime normalises it (happy-dom
 *  drops the trailing `;` the Rust source's inline string carries). */
function trackTransform(c: HTMLElement): string {
  return (c.querySelector(".hk-carousel-track") as HTMLElement).style.transform;
}

afterEach(() => {
  vi.useRealTimers();
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
});

describe("HkCarousel", () => {
  it("renders root, track and every slide child, translating the track", async () => {
    const c = carousel({ autoplay: 0, showPause: false });
    expect(c.querySelector(".hk-carousel")).not.toBeNull();
    const track = c.querySelector(".hk-carousel-track") as HTMLElement;
    expect(track.style.transform).toBe("translateX(-0%)");
    expect(track.querySelectorAll("div").length).toBe(3);
    // Advance to slide 2 through the next arrow: the transform follows.
    (c.querySelector(".hk-carousel-arrow-next") as HTMLElement).click();
    await nextTick();
    expect(trackTransform(c)).toBe("translateX(-100%)");
  });

  it("renders the ‹ › arrows and disables both with at most one slide", async () => {
    const many = carousel({ autoplay: 0, showPause: false });
    const prev = many.querySelector(".hk-carousel-arrow-prev") as HTMLButtonElement;
    const next = many.querySelector(".hk-carousel-arrow-next") as HTMLButtonElement;
    expect(prev.tagName).toBe("BUTTON");
    expect(prev.disabled).toBe(false);
    expect(next.textContent).toContain("›");
    expect(prev.textContent).toContain("‹");
    // The arrows wrap at BOTH ends: prev from index 0 lands on the last slide.
    prev.click();
    await nextTick();
    expect(trackTransform(many)).toBe("translateX(-200%)");
    next.click();
    await nextTick();
    expect(trackTransform(many)).toBe("translateX(-0%)");

    const one = carousel({ autoplay: 0, showPause: false }, 1);
    expect((one.querySelector(".hk-carousel-arrow-prev") as HTMLButtonElement).disabled).toBe(true);
    expect((one.querySelector(".hk-carousel-arrow-next") as HTMLButtonElement).disabled).toBe(true);
  });

  it("showArrows: false removes the arrow pair", () => {
    const c = carousel({ autoplay: 0, showPause: false, showArrows: false });
    expect(c.querySelector(".hk-carousel-arrow")).toBeNull();
  });

  it("dots carry names and write the index on press; one slide renders no strip", async () => {
    const c = carousel({ autoplay: 0, showPause: false });
    const dots = [...c.querySelectorAll(".hk-carousel-dot")] as HTMLButtonElement[];
    expect(dots.length).toBe(3);
    expect(dots[1].getAttribute("aria-label")).toBe("Slide 2");
    expect(dots[0].className).toContain("hk-carousel-dot-active");
    dots[2].click();
    await nextTick();
    expect(dots[2].className).toContain("hk-carousel-dot-active");
    expect(dots[0].className).not.toContain("hk-carousel-dot-active");
    expect(trackTransform(c)).toBe("translateX(-200%)");

    const one = carousel({ autoplay: 0, showPause: false }, 1);
    expect(one.querySelector(".hk-carousel-indicators")).toBeNull();
  });

  it("indicator_type line paints the bar (with the dots inside, like Rust); hidden removes the strip", () => {
    // The Rust half builds the dot buttons and spreads them into the strip
    // each time the strip renders — the line variant is the full-width bar
    // CONTAINER with the dot row inside it. The mirror keeps that shape.
    const line = carousel({ autoplay: 0, showPause: false, indicatorType: "line" });
    expect(line.querySelector(".hk-carousel-indicators-line")).not.toBeNull();
    expect(line.querySelector(".hk-carousel-indicators-dots")).not.toBeNull();
    expect(line.querySelectorAll(".hk-carousel-dot").length).toBe(3);

    const hidden = carousel({ autoplay: 0, showPause: false, indicatorType: "hidden" });
    expect(hidden.querySelector(".hk-carousel-indicators")).toBeNull();
  });

  it("indicator_position left/right hides the strip (the partly-inert contract)", () => {
    // top/bottom both reach the dot row; left/right render the strip carrying
    // hk-carousel-indicators-hidden (display: none) — the sheet has no
    // vertical indicator rule on either half.
    const top = carousel({ autoplay: 0, showPause: false, indicatorPosition: "top" });
    expect(top.querySelector(".hk-carousel-indicators-dots")).not.toBeNull();
    const left = carousel({ autoplay: 0, showPause: false, indicatorPosition: "left" });
    const strip = left.querySelector(".hk-carousel-indicators") as HTMLElement;
    expect(strip).not.toBeNull();
    expect(strip.className).toContain("hk-carousel-indicators-hidden");
  });

  it("autoplay arms a one-shot timer: one slide per arm, re-armed by a pause toggle", async () => {
    // The Rust effect auto-tracks only the paused flag (the interval and the
    // count are captured copies there), so each arm fires ONCE — advancing
    // one slide — and stops there; re-arming is the host's move. A pause/unpause cycle
    // re-arms. (The Vue watcher ALSO re-arms on an interval or count change
    // — a documented divergence from the Rust half; the fire itself stays
    // one-shot on both.)
    vi.useFakeTimers();
    const c = carousel({ autoplay: 50, showPause: false });
    await vi.advanceTimersByTimeAsync(50);
    await nextTick();
    expect(trackTransform(c)).toBe("translateX(-100%)");
    // Without `infinite` the armed tick would stop at the last slide; keep
    // driving ticks: the timer re-arms through the pause gate alone.
    await vi.advanceTimersByTimeAsync(300);
    await nextTick();
    expect(trackTransform(c)).toBe("translateX(-100%)");
  });

  it("pausing leaves the armed tick alive: one more slide still lands", async () => {
    // The Rust effect has no cleanup — flipping `is_paused` re-runs it into
    // the paused early-return while the DISCARDED timeout handle keeps its
    // deadline, so a fire armed before the pause still lands afterwards and
    // advances one more slide. The mirror keeps that quirk: pausing must NOT
    // cancel the armed tick (component page, "Autoplay" section).
    vi.useFakeTimers();
    const c = carousel({ autoplay: 50, showPause: true });
    const pause = c.querySelector(".hk-carousel-pause") as HTMLElement;
    pause.click();
    await nextTick();
    await vi.advanceTimersByTimeAsync(50);
    await nextTick();
    expect(trackTransform(c)).toBe("translateX(-100%)");
  });

  it("after that landed fire a paused carousel never advances again", async () => {
    vi.useFakeTimers();
    const c = carousel({ autoplay: 50, showPause: true });
    const pause = c.querySelector(".hk-carousel-pause") as HTMLElement;
    pause.click();
    await nextTick();
    // The survivor fires ONCE at its original deadline…
    await vi.advanceTimersByTimeAsync(50);
    await nextTick();
    expect(trackTransform(c)).toBe("translateX(-100%)");
    // …and nothing re-arms behind it: the paused arm gate returns early.
    await vi.advanceTimersByTimeAsync(60000);
    await nextTick();
    expect(trackTransform(c)).toBe("translateX(-100%)");
  });

  it("autoplay defaults to 5000 ms", async () => {
    // Mutation guard for the prop default (Rust's `CarouselProps::default`
    // asserts the same 5000): a flipped default turns this red on one of the
    // two probes — an earlier default moves at the first probe, a later one
    // fails to move at the second.
    vi.useFakeTimers();
    const c = carousel({ showPause: false });
    await vi.advanceTimersByTimeAsync(4999);
    await nextTick();
    expect(trackTransform(c)).toBe("translateX(-0%)");
    await vi.advanceTimersByTimeAsync(1);
    await nextTick();
    expect(trackTransform(c)).toBe("translateX(-100%)");
  });

  it("a pause/unpause cycle re-arms the one-shot timer", async () => {
    vi.useFakeTimers();
    const c = carousel({ autoplay: 50, showPause: true }, 4);
    const pause = c.querySelector(".hk-carousel-pause") as HTMLElement;
    // Pause BEFORE the first fire: the armed tick still lands once (the
    // mirrored quirk), then the paused carousel is quiet.
    pause.click();
    await nextTick();
    await vi.advanceTimersByTimeAsync(350);
    await nextTick();
    expect(trackTransform(c)).toBe("translateX(-100%)");
    // Unpausing re-arms the timer once: another interval, another slide —
    // and no re-arm follows that fire either.
    pause.click();
    await nextTick();
    await vi.advanceTimersByTimeAsync(50);
    await nextTick();
    expect(trackTransform(c)).toBe("translateX(-200%)");
    await vi.advanceTimersByTimeAsync(300);
    await nextTick();
    expect(trackTransform(c)).toBe("translateX(-200%)");
  });

  it("autoplay with infinite wraps past the last slide", async () => {
    vi.useFakeTimers();
    const c = carousel({ autoplay: 50, showPause: false, infinite: true });
    await vi.advanceTimersByTimeAsync(50);
    await nextTick();
    expect(trackTransform(c)).toBe("translateX(-100%)");
  });

  it("autoplay 0 disables the timer AND the pause button", async () => {
    vi.useFakeTimers();
    const c = carousel({ autoplay: 0 });
    expect(c.querySelector(".hk-carousel-pause")).toBeNull();
    await vi.advanceTimersByTimeAsync(60000);
    await nextTick();
    expect(trackTransform(c)).toBe("translateX(-0%)");
  });

  it("the pause button toggles glyph and label", async () => {
    vi.useFakeTimers();
    const c = carousel({ autoplay: 50 });
    const pause = c.querySelector(".hk-carousel-pause") as HTMLElement;
    expect(pause.getAttribute("aria-label")).toBe("Pause");
    expect(pause.querySelector("svg")).not.toBeNull();
    pause.click();
    await nextTick();
    expect(pause.getAttribute("aria-label")).toBe("Play");
    // Paused: the armed tick still lands once — one more slide (the Rust
    // effect has no cleanup; the mirror keeps the quirk) — then quiet.
    await vi.advanceTimersByTimeAsync(50);
    await nextTick();
    expect(trackTransform(c)).toBe("translateX(-100%)");
    await vi.advanceTimersByTimeAsync(60000);
    await nextTick();
    expect(trackTransform(c)).toBe("translateX(-100%)");
  });

  it("initialPaused seeds the private paused flag", async () => {
    vi.useFakeTimers();
    const c = carousel({ autoplay: 50, initialPaused: true });
    expect((c.querySelector(".hk-carousel-pause") as HTMLElement).getAttribute("aria-label")).toBe(
      "Play",
    );
    await vi.advanceTimersByTimeAsync(60000);
    await nextTick();
    expect(trackTransform(c)).toBe("translateX(-0%)");
  });

  it("dot aria-labels read the hikari::carousel.slideLabel key", async () => {
    // The dot names must come from the locale bundle, not a hard-coded
    // literal: under ja the key resolves to the bundle's templated value,
    // which differs from the English fallback a typo would silently render.
    await setLocale("ja");
    const c = carousel({ autoplay: 0, showPause: false });
    const dot = c.querySelector(".hk-carousel-dot") as HTMLElement;
    expect(dot.getAttribute("aria-label")).toBe(
      jaBundle["hikari::carousel.slideLabel"].replace("{n}", "1"),
    );
    await setLocale("en");
  });
});
