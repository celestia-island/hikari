import { describe, expect, it } from "vitest";

import { formatLocalDateTime, parseLocalDateTime } from "./localDateTime";

describe("parseLocalDateTime", () => {
  it("splits a canonical local date-time into its two segments", () => {
    expect(parseLocalDateTime("2026-08-16T09:30")).toEqual({
      date: "2026-08-16",
      time: "09:30",
    });
  });

  it("accepts day boundaries and real leap days", () => {
    expect(parseLocalDateTime("2026-12-31T23:59")?.time).toBe("23:59");
    expect(parseLocalDateTime("2024-02-29T00:00")).toEqual({
      date: "2024-02-29",
      time: "00:00",
    });
    expect(parseLocalDateTime("2000-02-29T12:00")?.date).toBe("2000-02-29");
  });

  it("returns null for empty, partial, padded, or offset-bearing strings", () => {
    for (const value of [
      "",
      "2026-08-16",
      "2026-08-16T",
      "2026-08-16T09",
      "2026-08-16T09:3",
      "2026-08-16 09:30",
      "2026-08-16T09:30:00",
      "2026-08-16T09:30.000",
      "2026-08-16T09:30Z",
      "2026-08-16T09:30+08:00",
      " 2026-08-16T09:30",
      "2026-08-16T09:30 ",
      "2026-8-16T09:30",
      "2026-08-16t09:30",
      "not-a-date",
    ]) {
      expect(parseLocalDateTime(value), JSON.stringify(value)).toBeNull();
    }
  });

  it("rejects impossible calendar days and clock times", () => {
    for (const value of [
      "2026-02-29T09:30",
      "2026-02-30T09:30",
      "2026-04-31T09:30",
      "2026-00-10T09:30",
      "2026-13-01T09:30",
      "2026-01-00T09:30",
      "2026-01-32T09:30",
      "1900-02-29T09:30",
      "0000-01-01T00:00",
      "2026-01-01T24:00",
      "2026-01-01T23:60",
      "2026-01-01T-1:00",
    ]) {
      expect(parseLocalDateTime(value), JSON.stringify(value)).toBeNull();
    }
  });
});

describe("formatLocalDateTime", () => {
  it("joins complete valid segments into the canonical string", () => {
    expect(formatLocalDateTime({ date: "2026-08-16", time: "09:30" })).toBe(
      "2026-08-16T09:30",
    );
    expect(formatLocalDateTime({ date: "2024-02-29", time: "23:59" })).toBe(
      "2024-02-29T23:59",
    );
  });

  it("returns the empty sentinel unless both halves are valid", () => {
    for (const parts of [
      { date: "", time: "09:30" },
      { date: "2026-08-16", time: "" },
      { date: "", time: "" },
      { date: "2026-08-16", time: "9:30" },
      { date: "2026-8-16", time: "09:30" },
      { date: "2026-02-30", time: "09:30" },
      { date: "2026-08-16", time: "24:00" },
      { date: "2026-08-16", time: "23:60" },
    ]) {
      expect(formatLocalDateTime(parts), JSON.stringify(parts)).toBe("");
    }
  });

  it("round-trips every canonical value", () => {
    for (const value of [
      "2026-01-01T00:00",
      "2026-02-28T12:30",
      "2024-02-29T06:05",
      "2026-12-31T23:59",
    ]) {
      const parts = parseLocalDateTime(value);
      expect(parts).not.toBeNull();
      expect(formatLocalDateTime(parts!)).toBe(value);
    }
  });
});
