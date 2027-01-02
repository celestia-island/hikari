import { describe, expect, it } from "vitest";
import * as barrel from "../index";
import type { LocalDateTimeParts } from "../index";
import { asIndexable } from "../utils/typing";

describe("the public barrel", () => {
  it("exports the date-time field under both family names", () => {
    const field = asIndexable(barrel.HkDateTimeField);
    expect(field, "HkDateTimeField must be re-exported").toBeTruthy();
    expect(field.name).toBe("HkDateTimeField");
    expect(barrel.HDateTimeField).toBe(barrel.HkDateTimeField);
  });

  it("exports the pure string-segment helpers", () => {
    expect(typeof barrel.parseLocalDateTime, "parseLocalDateTime must be re-exported").toBe("function");
    expect(typeof barrel.formatLocalDateTime, "formatLocalDateTime must be re-exported").toBe("function");
    const parts = barrel.parseLocalDateTime("2026-05-06T09:30");
    expect(parts).toEqual({ date: "2026-05-06", time: "09:30" });
    expect(barrel.formatLocalDateTime(parts!)).toBe("2026-05-06T09:30");
    expect(barrel.parseLocalDateTime("")).toBeNull();
  });

  it("exports the segment type", () => {
    const parts: LocalDateTimeParts = { date: "2026-05-06", time: "09:30" };
    expect(barrel.formatLocalDateTime(parts)).toBe("2026-05-06T09:30");
  });
});
