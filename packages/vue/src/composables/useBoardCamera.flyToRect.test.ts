import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useBoardCamera } from "./useBoardCamera";

describe("useBoardCamera — flyToRect", () => {
  beforeEach(() => {
    // The tween reads performance.now() for its start and rAF for each
    // frame; both must run on the same fake clock or every frame lands
    // before the flight began (see HkBoard's flight pins).
    vi.useFakeTimers({
      toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance", "setTimeout", "clearTimeout"],
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  const rect = { x: 100, y: 50, w: 200, h: 100 };
  const content = { x: 0, y: 0, w: 400, h: 300 };

  it("refuses a target it cannot frame and leaves the camera untouched", () => {
    // A board with no box (a hidden tab): the fit answers k = 0. Committing
    // that sentinel would park the camera at k 0 for good, so flyToRect
    // returns before touching the camera or the floor
    // (MUT:fly-to-rect-k0-refused).
    const cam = useBoardCamera({ viewportSize: { w: 0, h: 0 }, content });
    expect(cam.camera.value).toEqual({ x: 0, y: 0, k: 1 });
    cam.flyToRect(rect);
    expect(cam.camera.value).toEqual({ x: 0, y: 0, k: 1 });
    expect(cam.isAnimating.value).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
    vi.advanceTimersByTime(400);
    expect(cam.camera.value).toEqual({ x: 0, y: 0, k: 1 });
  });

  it("tweens to a valid target", () => {
    // 800×600 board, 200×100 rect at (100, 50), 40 px padding: the width is
    // limiting ((800 − 80) / 200 = 3.6), so the rect centres at {−320, −60}
    // and the camera lands there once the tween runs out.
    const cam = useBoardCamera({ viewportSize: { w: 800, h: 600 }, content });
    cam.flyToRect(rect, { padding: 40 });
    expect(cam.isAnimating.value).toBe(true);
    expect(cam.camera.value).toEqual({ x: 0, y: 0, k: 1 });
    vi.advanceTimersByTime(400);
    expect(cam.camera.value).toEqual({ x: -320, y: -60, k: 3.6 });
    expect(cam.isAnimating.value).toBe(false);
  });
});
