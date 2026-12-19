/**
 * HkInput autoGrow (textarea branch) — the same ResizeObserver deferral as
 * HkTextarea. Kept as a SOURCE contract here: HkInput's field is a different
 * element tree (the box chrome, affixes, error line), and a behavioural
 * duplicate of the textarea suite would only re-pin the same timer dance.
 * What MUST stay true is that the width reaction is deferred out of the
 * observer delivery — the exact shape that crashed the SCADA notes editor
 * (see HkTextarea.autogrow.test.ts for the full behavioural pin).
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const here = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(join(here, "HkInput.tsx"), "utf8");

describe("HkInput autoGrow — ResizeObserver deferral", () => {
  it("MUT:input-autogrow-deferred — the observer callback never writes the height inline", () => {
    // The pre-fix shape was `resize()` called directly inside the observer
    // callback; the fix coalesces it into a macrotask. A source pin is the
    // right tool: the behaviour is already pinned on HkTextarea, and this
    // only has to refuse the inline-write shape creeping back in.
    const observer = /ro = new ResizeObserver\(\(\) => \{([\s\S]*?)\n      \}\);/.exec(source);
    expect(observer, "the autogrow observer exists").not.toBeNull();
    const body = observer![1];
    // The deferred write is the ONE legitimate `resize()` call, and it sits
    // inside the timer callback. Everything OUTSIDE that callback must not
    // write: strip the timer body and the remainder must be write-free.
    const timerBody = /setTimeout\(\(\) => \{([\s\S]*?)\n        \}, 0\);/.exec(body);
    expect(timerBody, "the reaction is deferred to a macrotask").not.toBeNull();
    expect(timerBody![1]).toContain("resize();");
    const outside = body.replace(timerBody![0], "");
    expect(outside, "no inline resize() in the delivery itself").not.toMatch(/\bresize\(\);/);
  });
});
