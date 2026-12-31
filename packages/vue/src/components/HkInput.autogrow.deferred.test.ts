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

/** The source text inside the brace block that opens at `openIndex`,
 *  INDENT-AGNOSTIC: braces are counted, so reindenting or reformatting the
 *  file cannot red this pin for a reason unrelated to the contract (a
 *  whitespace regex did exactly that — review S3). */
function sliceBraced(text: string, openIndex: number): string {
  let depth = 0;
  for (let i = openIndex; i < text.length; i++) {
    if (text[i] === "{") depth += 1;
    else if (text[i] === "}") {
      depth -= 1;
      if (depth === 0) return text.slice(openIndex + 1, i);
    }
  }
  return "";
}

describe("HkInput autoGrow — ResizeObserver deferral", () => {
  it("MUT:input-autogrow-deferred — the observer callback never writes the height inline", () => {
    // The pre-fix shape was `resize()` called directly inside the observer
    // callback; the fix coalesces it into a macrotask. A source pin is the
    // right tool here: the behaviour is already pinned on HkTextarea, and
    // this only has to refuse the inline-write shape creeping back in.
    const start = source.indexOf("ro = new ResizeObserver(() => {");
    expect(start, "the autogrow observer exists").toBeGreaterThan(-1);
    const body = sliceBraced(source, source.indexOf("{", start));
    expect(body.length, "the observer body was extracted").toBeGreaterThan(0);

    // The deferred write is the ONE legitimate `resize()` call and it sits
    // inside the timer callback. Strip that block: the remainder must be
    // write-free.
    const timerAt = body.indexOf("setTimeout(() => {");
    expect(timerAt, "the reaction is deferred to a macrotask").toBeGreaterThan(-1);
    const timerBody = sliceBraced(body, body.indexOf("{", timerAt));
    expect(timerBody).toContain("resize();");
    expect(timerBody, "the timer arms a coalescing slot").toContain("pendingResize = null");
    const outside = body.replace(timerBody, "");
    expect(outside, "no inline resize() in the delivery itself").not.toMatch(/resize\(\)/);
  });
});
