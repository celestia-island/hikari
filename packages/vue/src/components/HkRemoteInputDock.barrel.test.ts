import { describe, expect, it } from "vitest";
import * as barrel from "../index";
import type { HkVirtualMousePadButtonsSlot, VirtualCursorSize } from "../index";
import { asIndexable } from "../utils/typing";

/**
 * The public barrel guard (HkAdaptiveTabs.barrel.test.ts shape): the
 * component's own tests reach it through "./HkRemoteInputDock" — only
 * an external consumer would notice a dropped export line.
 */
describe("the public barrel", () => {
  it("exports the remote-input components under both family names", () => {
    const dock = asIndexable(barrel.HkRemoteInputDock);
    expect(dock, "HkRemoteInputDock must be re-exported").toBeTruthy();
    expect(dock.name).toBe("HkRemoteInputDock");
    expect(barrel.HRemoteInputDock).toBe(barrel.HkRemoteInputDock);

    const cursor = asIndexable(barrel.HkVirtualCursor);
    expect(cursor, "HkVirtualCursor must be re-exported").toBeTruthy();
    expect(cursor.name).toBe("HkVirtualCursor");
    expect(barrel.HVirtualCursor).toBe(barrel.HkVirtualCursor);

    const keyboard = asIndexable(barrel.HkVirtualKeyboard);
    expect(keyboard, "HkVirtualKeyboard must be re-exported").toBeTruthy();
    expect(keyboard.name).toBe("HkVirtualKeyboard");
    expect(barrel.HVirtualKeyboard).toBe(barrel.HkVirtualKeyboard);

    const mousePad = asIndexable(barrel.HkVirtualMousePad);
    expect(mousePad, "HkVirtualMousePad must be re-exported").toBeTruthy();
    expect(mousePad.name).toBe("HkVirtualMousePad");
    expect(barrel.HVirtualMousePad).toBe(barrel.HkVirtualMousePad);
  });

  it("exports the mouse pad seat-slot payload TYPE from the barrel", () => {
    // A TYPE-ONLY export has no runtime symbol, so the runtime assertions
    // above cannot see it. This pin is the COMPILER: the named import above
    // is TS2305 the moment index.ts stops re-exporting the type, which is
    // how the docs sample's import of it would break.
    const payload: HkVirtualMousePadButtonsSlot = {
      press: (_mask: number, _down: boolean, _pointerId?: number) => {},
      held: 0,
      pressed: 0,
    };
    expect(typeof payload.press).toBe("function");
    expect(payload.held).toBe(0);
  });

  it("exports the composables and the mask vocabulary", () => {
    expect(typeof barrel.useVirtualPointer).toBe("function");
    expect(typeof barrel.useRemoteTouchGestures).toBe("function");
    expect(typeof barrel.useOrientationLock).toBe("function");
    expect([barrel.MASK_LEFT, barrel.MASK_MIDDLE, barrel.MASK_RIGHT]).toEqual([1, 2, 4]);
  });

  it("exports the cursor size TYPE from the barrel", () => {
    // Type-only pin (the HkVirtualMousePadButtonsSlot shape): the runtime
    // assertion below sees nothing, so the pin is vue-tsc — dropping the
    // barrel export turns the named import above into TS2724.
    const sizes: VirtualCursorSize[] = ["sm", "md", "lg", 1.25];
    expect(sizes).toHaveLength(4);
  });
});
