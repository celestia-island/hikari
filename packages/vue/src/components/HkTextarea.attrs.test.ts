/**
 * HkTextarea attribute routing — a caller attribute is a FIELD attribute.
 *
 * The component has two elements (wrapper div + textarea). Without
 * .inheritAttrs: false. Vue pins every fallthrough attribute to the single
 * render root — the wrapper — so a call site that passes arialabel /
 * aria-describedby / aria-invalid (the notes editor does, one per row)
 * leaves the textarea itself with no accessible name and no link to the
 * error line. Pinned here so a future root-element change cannot silently
 * break the a11y contract again.
 */
import { createApp, h } from "vue";
import { describe, expect, it } from "vitest";

import HkTextarea from "./HkTextarea";

function mountWith(attrs: Record<string, unknown>) {
  const host = document.createElement("div");
  document.body.appendChild(host);
  const app = createApp({ render: () => h(HkTextarea, { modelValue: "hello", ...attrs }) });
  app.mount(host);
  return { host, cleanup: () => { app.unmount(); host.remove(); } };
}

describe("HkTextarea attribute routing", () => {
  it("MUT:textarea-attrs-on-field — aria-label, aria-describedby and aria-invalid land on the textarea, not the wrapper", () => {
    const { host, cleanup } = mountWith({
      "aria-label": "Paragraph 1",
      "aria-describedby": "err-1",
      "aria-invalid": "true",
    });
    const root = host.firstElementChild as HTMLElement;
    const ta = host.querySelector("textarea") as HTMLTextAreaElement;
    expect(root.tagName).toBe("DIV");
    expect(ta).not.toBeNull();
    expect(ta.getAttribute("aria-label")).toBe("Paragraph 1");
    expect(ta.getAttribute("aria-describedby")).toBe("err-1");
    expect(ta.getAttribute("aria-invalid")).toBe("true");
    // ...and the box does not double-declare them.
    expect(root.getAttribute("aria-describedby")).toBeNull();
    expect(root.getAttribute("aria-label")).toBeNull();
    cleanup();
  });

  it("a data-testid reaches the field, and the box still works as the layout root", () => {
    const { host, cleanup } = mountWith({ "data-testid": "notes-field" });
    const ta = host.querySelector("textarea") as HTMLTextAreaElement;
    expect(ta.getAttribute("data-testid")).toBe("notes-field");
    expect((host.firstElementChild as HTMLElement).classList.contains("hk-textarea")).toBe(true);
    cleanup();
  });
});
