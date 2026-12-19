/**
 * HkTextarea attribute routing — a caller attribute is a FIELD attribute.
 *
 * The component has two elements (wrapper div + textarea). Without
 * `inheritAttrs: false`, Vue pins every fallthrough attribute to the single
 * render root — the wrapper — so a call site that passes aria-label /
 * aria-describedby / aria-invalid (the notes editor does, one per row)
 * leaves the textarea itself with no accessible name and no link to the
 * error line. Pinned here so a future root-element change cannot silently
 * break the a11y contract again.
 */
import { createApp, h, nextTick, reactive } from "vue";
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

  it("MUT:textarea-box-attrs — caller class and style size the BOX, not the field", () => {
    // Same split HkInput makes: a host that lays the component out with a
    // class keeps sizing the wrapper; the inner field is named/described by
    // the remaining attributes. Moving class/style onto the textarea would
    // silently break every width-sized call site.
    const { host, cleanup } = mountWith({ class: "host-box", style: "width: 20rem" });
    const root = host.firstElementChild as HTMLElement;
    const ta = host.querySelector("textarea") as HTMLTextAreaElement;
    expect(root.classList.contains("host-box")).toBe(true);
    expect(root.getAttribute("style")).toContain("width");
    expect(ta.classList.contains("host-box")).toBe(false);
    expect(ta.getAttribute("style")).toBeNull();
    cleanup();
  });

  it("MUT:textarea-attrs-live — an attribute that changes AFTER mount still reaches the field", async () => {
    // THE CASE THE STATIC MOUNTS CANNOT SEE (two reviewers found this): the
    // notes editor passes a per-row aria-describedby / aria-invalid that only
    // appear when the operator blanks a paragraph after the editor opened.
    // A setup-time destructure of `attrs` copies the mount-time values once
    // (attrs is a per-render snapshot whose reads track, so a computed
    // re-evaluates), so the error line would render and never be linked to
    // its field. The split is read through a computed.
    const state = reactive({ described: undefined as string | undefined, box: "box-a" });
    const host = document.createElement("div");
    document.body.appendChild(host);
    const app = createApp({
      render: () => h(HkTextarea, { modelValue: "x", "aria-describedby": state.described, class: state.box }),
    });
    app.mount(host);
    const ta = () => host.querySelector("textarea") as HTMLTextAreaElement;
    expect(ta().getAttribute("aria-describedby")).toBeNull();

    state.described = "err-42";
    state.box = "box-b";
    await nextTick();
    expect(ta().getAttribute("aria-describedby"), "the late error link reaches the field").toBe("err-42");
    expect((host.firstElementChild as HTMLElement).classList.contains("box-b"), "the box class follows too").toBe(true);

    state.described = undefined;
    await nextTick();
    expect(ta().getAttribute("aria-describedby"), "and clears again").toBeNull();
    app.unmount();
    host.remove();
  });
});
