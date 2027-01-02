import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { compile, createApp, defineComponent, h, nextTick, ref } from "vue";

import HkInput, { _resetInputTypeWarningsForTests } from "./HkInput";

const mounts: ReturnType<typeof createApp>[] = [];
const containers: HTMLElement[] = [];

beforeEach(() => {
  _resetInputTypeWarningsForTests();
});

afterEach(async () => {
  for (const app of mounts.splice(0)) app.unmount();
  for (const el of containers.splice(0)) el.remove();
  vi.restoreAllMocks();
});

async function mountField(
  props: Record<string, unknown>,
  selector = ".hk-input-element",
): Promise<HTMLInputElement> {
  const container = document.createElement("div");
  document.body.appendChild(container);
  containers.push(container);

  const Wrapper = defineComponent({
    setup() {
      return () => h(HkInput, { modelValue: "", ...props });
    },
  });
  const app = createApp(Wrapper);
  mounts.push(app);
  app.mount(container);
  await nextTick();

  return container.querySelector<HTMLInputElement>(selector)!;
}

async function mountTemplate(
  template: string,
  selector = ".hk-input-element",
): Promise<HTMLInputElement> {
  const container = document.createElement("div");
  document.body.appendChild(container);
  containers.push(container);

  const app = createApp({
    components: { HkInput },
    render: compile(template),
  });
  mounts.push(app);
  app.mount(container);
  await nextTick();

  return container.querySelector<HTMLInputElement>(selector)!;
}

describe("HkInput native date/time type guard", () => {
  const blocked = ["date", "time", "datetime-local", "week", "month"] as const;

  it("falls back to text for every native date/time type and warns once per type", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    for (const type of blocked) {
      const field = await mountField({ type });
      expect(field.getAttribute("type"), type).toBe("text");
    }

    expect(warn).toHaveBeenCalledTimes(blocked.length);
    const messages = warn.mock.calls.map(([message]) => String(message));
    for (const type of blocked) {
      expect(messages.some((message) => message.includes(`type="${type}"`))).toBe(true);
    }
    for (const message of messages) {
      expect(message).toContain("[HkInput]");
      expect(message).toContain("HkDatePicker");
      expect(message).toContain("HkDateTimePicker");
      expect(message).toContain("HkTimePicker");
    }

    const again = await mountField({ type: "date" });
    expect(again.getAttribute("type")).toBe("text");
    expect(warn).toHaveBeenCalledTimes(blocked.length);
  });

  it("matches blocked types case-insensitively and keeps the caller's spelling in the warning", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    for (const type of ["DATE", "Time", "DateTime-Local", "WEEK", "Month"]) {
      const field = await mountField({ type });
      expect(field.getAttribute("type"), type).toBe("text");
    }

    expect(warn).toHaveBeenCalledTimes(5);
    expect(String(warn.mock.calls[0]?.[0])).toContain('type="DATE"');
  });

  it("warns once when the same blocked type arrives in different spellings", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    // MUT:hkinput-warn-key-lowercase — dropping the toLowerCase() on the
    // warnBlockedDateType dedup key stores "DATE" and "date" as separate
    // entries, and this red-fingers with 2 calls instead of the pinned 1.
    await mountField({ type: "DATE" });
    expect(warn).toHaveBeenCalledTimes(1);

    await mountField({ type: "date" });
    expect(warn).toHaveBeenCalledTimes(1);

    await mountField({ type: "Date" });
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("does not throw when a JS consumer passes a non-string type", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    // W795 S3-1: Vue's prop type checks are DEV-only, so a JS caller can
    // hand a non-string `type`; the guard must not throw on toLowerCase.
    // The value then rides the same binding path the base component always
    // used — how the DOM coerces it afterwards is DOM trivia, not the
    // guard's contract, so only the throw and the alarm are pinned here.
    await expect(mountField({ type: 42 })).resolves.toBeTruthy();
    await expect(mountField({ type: null })).resolves.toBeTruthy();

    expect(
      warn.mock.calls.filter((call) => String(call[0]).includes("[HkInput]")),
    ).toHaveLength(0);
  });

  it("leaves every other input type unchanged and does not warn", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    for (const type of ["text", "email", "search", "tel", "url", "number"]) {
      const field = await mountField({ type });
      expect(field.getAttribute("type"), type).toBe(type);
    }

    // "textarea" is not an input type: the component routes it to a real
    // <textarea> element (no `type` attribute at all), so it cannot ride
    // the unchanged-list loop above. Pin it here instead: it must stay OUT
    // of the blocked set — a mistaken blockedNativeDateTypes entry for it
    // (a common real-world confusion with <textarea>) would fire the drift
    // alarm on this very mount and flip the fallback path.
    const taField = await mountField({ type: "textarea" }, ".hk-input-textarea");
    expect(taField.tagName).toBe("TEXTAREA");
    expect(warn).not.toHaveBeenCalled();
  });

  it("keeps the password surface's own input type and does not warn for a blocked type", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    const field = await mountField(
      { variant: "password", type: "date" },
      ".hk-pwd-input",
    );

    expect(field.getAttribute("type")).toBe("password");
    expect(warn).not.toHaveBeenCalled();
  });

  it("lets variant=number win over a blocked type, without warning", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    const field = await mountField({ type: "date", variant: "number" });

    expect(field.getAttribute("type")).toBe("number");
    expect(warn).not.toHaveBeenCalled();
  });

  it("guards a type that becomes a native date/time type after mount", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const container = document.createElement("div");
    document.body.appendChild(container);
    containers.push(container);
    const type = ref("text");
    const Wrapper = defineComponent({
      setup() {
        return () => h(HkInput, { modelValue: "", type: type.value });
      },
    });
    const app = createApp(Wrapper);
    mounts.push(app);
    app.mount(container);
    await nextTick();

    const field = container.querySelector<HTMLInputElement>(".hk-input-element")!;
    expect(field.getAttribute("type")).toBe("text");
    expect(warn).not.toHaveBeenCalled();

    type.value = "datetime-local";
    await nextTick();
    expect(field.getAttribute("type")).toBe("text");
    expect(warn).toHaveBeenCalledTimes(1);

    type.value = "date";
    await nextTick();
    expect(field.getAttribute("type")).toBe("text");
    expect(warn).toHaveBeenCalledTimes(2);

    type.value = "datetime-local";
    await nextTick();
    expect(field.getAttribute("type")).toBe("text");
    expect(warn).toHaveBeenCalledTimes(2);
  });

  // MUT:hkinput-type-attr-filter — restoring the class/style-only destructure in
  // filteredAttrs reds the case-variant type tests below.
  it("ignores case-variant type attrs on the regular field", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    for (const key of ["TYPE", "Type", "tYpE"]) {
      for (const value of ["date", "datetime-local", "DATE"]) {
        const field = await mountField({ [key]: value, "data-keep": "1" });
        expect(field.getAttribute("type"), `${key}=${value}`).toBe("text");
        expect(field.getAttribute("data-keep"), `${key}=${value}`).toBe("1");
      }
    }

    expect(warn).not.toHaveBeenCalled();
  });

  it("keeps the password surface's own input type when a case-variant type attr is passed", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    for (const key of ["TYPE", "Type"]) {
      for (const value of ["date", "text"]) {
        const field = await mountField(
          { variant: "password", [key]: value },
          ".hk-pwd-input",
        );
        expect(field.getAttribute("type"), `${key}=${value}`).toBe("password");
      }
    }

    expect(warn).not.toHaveBeenCalled();
  });

  it("keeps variant=number despite a case-variant type attr", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    for (const [key, value] of [
      ["TYPE", "text"],
      ["Type", "date"],
      ["tYpE", "search"],
    ] as const) {
      const field = await mountField({ variant: "number", [key]: value });
      expect(field.getAttribute("type"), `${key}=${value}`).toBe("number");
    }

    expect(warn).not.toHaveBeenCalled();
  });

  it("drops case-variant type attrs from compiled templates too", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    const field = await mountTemplate('<HkInput TYPE="date" model-value="" />');
    expect(field.getAttribute("type")).toBe("text");
    expect(warn).not.toHaveBeenCalled();
  });
});
