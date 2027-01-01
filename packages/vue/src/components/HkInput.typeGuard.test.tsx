import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp, defineComponent, h, nextTick, ref } from "vue";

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

  it("leaves every other input type unchanged and does not warn", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    for (const type of ["text", "email", "search", "tel", "url", "number"]) {
      const field = await mountField({ type });
      expect(field.getAttribute("type"), type).toBe(type);
    }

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
});
