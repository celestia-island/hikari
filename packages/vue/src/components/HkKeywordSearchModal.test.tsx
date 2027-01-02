import { afterEach, describe, expect, it } from "vitest";
import { createApp, defineComponent, h, nextTick } from "vue";

import HkKeywordSearchModal, { fuzzyScore, fuzzyScoreFields, fuzzySearch } from "./HkKeywordSearchModal";

/**
 * Contract pins for the in-file fuzzy search engine and the modal
 * that rides it. The scoring constants are pinned EXACTLY on
 * purpose: any silent retune reshuffles user-visible search order,
 * so a red test here must be a conscious decision, not an accident.
 * (Repo test convention: raw createApp + container queries, no
 * @vue/test-utils dependency.)
 */

const mounts: Array<{ app: ReturnType<typeof createApp>; container: HTMLElement }> = [];

interface Rec {
  id: string;
  title: string;
}

function mountModal(props: Record<string, unknown>) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const Handler = defineComponent({
    setup() {
      return () =>
        h(HkKeywordSearchModal, props as never, {
          result: ({ record }: { record: unknown }) =>
            h("span", (record as Rec).title),
        });
    },
  });
  const app = createApp(Handler);
  app.mount(container);
  mounts.push({ app, container });
  return container;
}

function rows(): HTMLButtonElement[] {
  return [...document.body.querySelectorAll<HTMLButtonElement>(".hk-kw-search-result")];
}

async function typeQuery(value: string) {
  const input = document.body.querySelector<HTMLInputElement>("input.hk-kw-search-input");
  expect(input, "the search input renders").toBeTruthy();
  input!.value = value;
  input!.dispatchEvent(new Event("input", { bubbles: true }));
  await nextTick();
  // The query debounces through scheduleCronAfter(120) before results
  // recompute — settle on a real timer.
  await new Promise((resolve) => setTimeout(resolve, 350));
  await nextTick();
}

afterEach(() => {
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
});

describe("fuzzyScore", () => {
  it("matches an empty query with score 0", () => {
    expect(fuzzyScore("", "anything")).toEqual({ matched: true, score: 0 });
    expect(fuzzyScore("", "")).toEqual({ matched: true, score: 0 });
  });

  it("is case-insensitive", () => {
    expect(fuzzyScore("db", "Config DB Panel").matched).toBe(true);
  });

  it("rewards substring hits far above subsequence hits", () => {
    const sub = fuzzyScore("db", "adb");
    const seq = fuzzyScore("db", "dashboard");
    expect(sub.matched && seq.matched).toBe(true);
    expect(sub.score).toBe(1020); // 1000 + 2*10, no boundary bonus
    expect(seq.score).toBeLessThan(sub.score);
  });

  it("adds the boundary bonus when the hit follows a separator", () => {
    expect(fuzzyScore("db", "the db").score).toBe(1070); // +50 after space
  });

  it("pays run and word-start bonuses on subsequence paths", () => {
    // a(0): run1 +14, word start +15; b(2): the gap resets the run to 1
    // (+14), after "-" +15.
    expect(fuzzyScore("ab", "a-b").score).toBe(58);
    // a(0): +14 +15; b(2): run reset +14; c(3): consecutive → run2 +18.
    expect(fuzzyScore("abc", "axbc").score).toBe(61);
    // No separators, and the x before c breaks the run: a(0) +14, b(2)
    // +14, c(4) run reset +14.
    expect(fuzzyScore("abc", "axbxc").score).toBe(57);
  });

  it("rejects when a query char cannot be matched in order", () => {
    expect(fuzzyScore("azb", "axbxc")).toEqual({ matched: false, score: 0 });
  });
});

describe("fuzzyScoreFields", () => {
  it("applies field weights and keeps the best field index", () => {
    const res = fuzzyScoreFields("db", [
      { text: "config" },
      { text: "config db", weight: 2 },
    ]);
    expect(res.matched).toBe(true);
    expect(res.fieldIndex).toBe(1);
    expect(res.score).toBe(fuzzyScore("db", "config db").score * 2);
  });

  it("reports no match when no field matches", () => {
    expect(fuzzyScoreFields("zz", [{ text: "config" }])).toEqual({
      matched: false,
      score: 0,
      fieldIndex: -1,
    });
  });
});

describe("fuzzySearch", () => {
  const records = [
    { id: "1", title: "Config DB" },
    { id: "2", title: "Dashboard" },
    { id: "3", title: "User DB copy" },
  ];
  const fieldsOf = (rec: unknown) => [{ text: (rec as Rec).title }];

  it("passes every record through in input order for an empty query", () => {
    const res = fuzzySearch("   ", records, fieldsOf);
    expect(res.map((r) => r.record.id)).toEqual(["1", "2", "3"]);
    expect(res.every((r) => r.score === 0)).toBe(true);
  });

  it("requires every term to match (AND semantics)", () => {
    const res = fuzzySearch("config db", records, fieldsOf);
    expect(res.map((r) => r.record.id)).toEqual(["1"]);
  });

  it("sorts matches by descending total score", () => {
    const res = fuzzySearch("db", records, fieldsOf);
    // "Config DB" and "User DB copy" hold substring hits; "Dashboard"
    // only a subsequence — it must rank last or drop out.
    const last = res[res.length - 1]!;
    expect(last.record.id).toBe("2");
    for (let i = 1; i < res.length; i++) {
      expect(res[i - 1]!.score).toBeGreaterThanOrEqual(res[i]!.score);
    }
  });
});

describe("HkKeywordSearchModal", () => {
  const records: Rec[] = [
    { id: "1", title: "Config DB" },
    { id: "2", title: "Dashboard" },
    { id: "3", title: "User DB copy" },
  ];

  function mountOpen() {
    return mountModal({
      modelValue: true,
      records,
      fieldsOf: (rec: unknown) => [{ text: (rec as Rec).title }],
      keyOf: (rec: unknown) => (rec as Rec).id,
    });
  }

  it("lists all records in input order before a query is typed", async () => {
    mountOpen();
    await nextTick();
    await new Promise((resolve) => setTimeout(resolve, 100));
    await nextTick();
    const list = rows();
    expect(list.length).toBe(3);
    expect(list[0]!.textContent).toContain("Config DB");
    expect(list[2]!.textContent).toContain("User DB copy");
  });

  it("filters through the debounced query", async () => {
    mountOpen();
    await nextTick();
    await new Promise((resolve) => setTimeout(resolve, 100));
    await typeQuery("dashboard");
    const list = rows();
    expect(list.length).toBe(1);
    expect(list[0]!.textContent).toContain("Dashboard");
  });

  it("shows the empty state when nothing matches", async () => {
    mountOpen();
    await nextTick();
    await new Promise((resolve) => setTimeout(resolve, 100));
    await typeQuery("zzzz");
    expect(document.body.querySelector(".hk-kw-search-empty")?.textContent).toContain("No matches");
  });

  it("emits select with the record and closes on row click", async () => {
    const events: Array<{ select?: unknown; closed?: boolean }> = [];
    const container = document.createElement("div");
    document.body.appendChild(container);
    const Handler = defineComponent({
      setup() {
        return () =>
          h(HkKeywordSearchModal, {
            modelValue: true,
            records,
            fieldsOf: (rec: unknown) => [{ text: (rec as Rec).title }],
            keyOf: (rec: unknown) => (rec as Rec).id,
            onSelect: (rec: unknown) => events.push({ select: rec }),
            "onUpdate:modelValue": (v: boolean) => events.push({ closed: !v }),
          } as never, {
            result: ({ record }: { record: unknown }) => h("span", (record as Rec).title),
          });
      },
    });
    const app = createApp(Handler);
    app.mount(container);
    mounts.push({ app, container });
    await nextTick();
    await new Promise((resolve) => setTimeout(resolve, 100));
    rows()[0]!.click();
    await nextTick();
    const sel = events.find((e) => "select" in e);
    expect((sel?.select as Rec).id).toBe("1");
    expect(events.some((e) => e.closed)).toBe(true);
  });
});
