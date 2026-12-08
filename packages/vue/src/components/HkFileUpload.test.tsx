import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, h, nextTick } from "vue";

import HkFileUpload from "./HkFileUpload";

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

/** Sets the native input's change value to a fake-path string and fires
 *  `change`. happy-dom (like a real browser) rejects plain `value =` on file
 *  inputs, so the property is shadowed on the instance — the component's
 *  handler reads the same `value` channel the browser's change event carries. */
function pickFiles(c: HTMLElement, value: string) {
  const input = c.querySelector('input[type="file"]') as HTMLInputElement;
  Object.defineProperty(input, "value", { value, configurable: true });
  input.dispatchEvent(new Event("change"));
  return input;
}

describe("HkFileUpload", () => {
  it("renders the dashed box, the upload glyph and the default copy", () => {
    const c = mount(h(HkFileUpload, {}));
    expect(c.querySelector(".hk-file-upload")).not.toBeNull();
    expect(c.querySelector('input[type="file"]')).not.toBeNull();
    expect(c.querySelector(".hk-file-upload-icon")).not.toBeNull();
    expect(
      (c.querySelector(".hk-file-upload-text") as HTMLElement).textContent,
    ).toBe("Click or drag file to upload");
  });

  it("forwards accept and multiple to the native input", () => {
    const c = mount(h(HkFileUpload, { accept: ".csv,.json", multiple: true }));
    const input = c.querySelector('input[type="file"]') as HTMLInputElement;
    expect(input.accept).toBe(".csv,.json");
    expect(input.multiple).toBe(true);
    const plain = mount(h(HkFileUpload, {}));
    expect((plain.querySelector('input[type="file"]') as HTMLInputElement).multiple).toBe(
      false,
    );
  });

  it("uploadText replaces the copy; class and style land on the wrapper", () => {
    const c = mount(
      h(HkFileUpload, { uploadText: "Attach the signed pages", class: "host-zone", style: "max-width:420px" }),
    );
    expect(
      (c.querySelector(".hk-file-upload-text") as HTMLElement).textContent,
    ).toBe("Attach the signed pages");
    const wrapper = c.querySelector(".hk-file-upload-wrapper") as HTMLElement;
    expect(wrapper.className).toContain("host-zone");
    expect(wrapper.style.maxWidth).toBe("420px");
    // The modifiers stay off the box: class goes to the wrapper, not the box.
    expect((c.querySelector(".hk-file-upload") as HTMLElement).className).toBe(
      "hk-file-upload",
    );
  });

  it("a change reports the split, trimmed names and flips the box to success", async () => {
    const onFiles = vi.fn();
    const c = mount(h(HkFileUpload, { onFiles, showPreview: true }));
    pickFiles(c, "C:\\fakepath\\a.csv, b.json");
    await nextTick();
    expect(onFiles).toHaveBeenCalledWith(["C:\\fakepath\\a.csv", "b.json"]);
    const box = c.querySelector(".hk-file-upload") as HTMLElement;
    expect(box.className).toContain("hk-file-upload-success");
    const rows = c.querySelectorAll(".hk-file-upload-file");
    expect(rows.length).toBe(2);
    expect(rows[0].textContent).toBe("C:\\fakepath\\a.csv");
    expect(rows[1].textContent).toBe("b.json");
  });

  it("showPreview: false keeps the box copy-only after a change", async () => {
    const onFiles = vi.fn();
    const c = mount(h(HkFileUpload, { onFiles, showPreview: false }));
    pickFiles(c, "a.csv");
    await nextTick();
    expect(onFiles).toHaveBeenCalledWith(["a.csv"]);
    expect(c.querySelector(".hk-file-upload-preview")).toBeNull();
  });

  it("an empty change value reports nothing and records nothing", async () => {
    const onFiles = vi.fn();
    const c = mount(h(HkFileUpload, { onFiles }));
    pickFiles(c, "");
    await nextTick();
    expect(onFiles).not.toHaveBeenCalled();
    expect(c.querySelector(".hk-file-upload-preview")).toBeNull();
    expect(
      (c.querySelector(".hk-file-upload") as HTMLElement).className,
    ).not.toContain("hk-file-upload-success");
  });

  it("a comma-only value filters to nothing and stays idle", async () => {
    const onFiles = vi.fn();
    const c = mount(h(HkFileUpload, { onFiles }));
    pickFiles(c, " , ,, ");
    await nextTick();
    expect(onFiles).not.toHaveBeenCalled();
    expect(
      (c.querySelector(".hk-file-upload") as HTMLElement).className,
    ).toBe("hk-file-upload");
  });
});
