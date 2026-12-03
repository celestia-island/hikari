---
title: KeywordSearchModal
icon: file-search
component:
  layer: layer2
  group: dialogs
  order: 90
  vue: HkKeywordSearchModal
  rust: KeywordSearchModal
---

# KeywordSearchModal

`HkKeywordSearchModal` is the modal finder: a 40rem window holding one search field and a result list, where a pick hands the record back and closes the window. It carries its own fuzzy engine — the same scoring math on both sides — plus an optional second arm that renders whatever results a semantic search engine returned.

- Reach for it when a command palette or a "jump to…" finder needs room: the result list is the point, and the page stays out of the way while it is open.
- Reach for [SearchInput](./search-input.md) when the search is inline and the page does not change; reach for [SearchTrigger](./search-trigger.md) when a header button should open the finder.
- The Rust form is a controlled mirror of the same surface: the query, the debounce edge and the semantic engine all live on the host, because a component in this release holds no per-instance state.

## Import

```tsx
import { HkKeywordSearchModal } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // KeywordSearchModal, KeywordSearchRecord, KeywordSearchField,
                                   // KeywordSearchPick, SemanticSearchItem, keyword_search_fuzzy
use hikari_components::prelude::*; // KeywordSearchModalProps, rsx!, VNode, EventHandler
```

The Rust form is a plain function, `KeywordSearchModal(KeywordSearchModalProps { … })`. Inside `rsx!` everything may be omitted; `open: false` (the default) renders nothing.

## The fuzzy engine: substring first, subsequence second

An empty query matches every record at score 0, in host order — the list is never blank on open unless there are no records at all. A query with terms splits on whitespace, lowercases, and then **every term must match** (AND); a record's score is the sum of each term's best weighted field match.

One term against one field is scored in two arms. A substring hit wins outright: `1000 + query.length * 10`, plus `50` when the hit starts at index 0 or follows a boundary character (`whitespace _ - / . :`). Otherwise a subsequence walk scores runs — `10 + run * 4` per matched character, `+15` when the match follows a boundary character, this time the wider class `whitespace _ - / . : , ( )`. Fields take their best match multiplied by `weight` (default 1), ties going to the first field. Hits sort by score descending, and both engines' sort is stable, so equal scores keep record order.

That is why `my-set` outranks `offset` for `set` (1080 against 1030): the boundary bonus is worth more than the length term. It is also why the list feels right without any tuning — a prefix or a word start always beats a mid-word hit.

```hikari tsx
import { HkKeywordSearchModal } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const spaces = [
  { key: "workspace", title: "Temporary workspace", path: "~/spaces/tmp" },
  { key: "settings", title: "Workspace settings", path: "~/settings" },
  { key: "network", title: "Network panel", path: "~/net" },
];

export default () => (
  <HkKeywordSearchModal
    modelValue={open.value}
    title="Find a space"
    placeholder="Type a name…"
    records={spaces}
    keyOf={(record: unknown) => (record as { key: string }).key}
    fieldsOf={(record: unknown) => {
      const space = record as { title: string; path: string };
      return [
        { text: space.title, weight: 2 },
        { text: space.path },
      ];
    }}
    v-slots={{
      result: ({ record }: { record: unknown }) => <span>{(record as { title: string }).title}</span>,
    }}
    onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    onSelect={() => {}}
  />
);
```

```hikari rust
rsx! {
    KeywordSearchModal {
        open: true,
        title: Some("Find a space".to_string()),
        placeholder: Some("Type a name…".to_string()),
        query: "work".to_string(),
        debounced_query: "work".to_string(),
        records: vec![
            KeywordSearchRecord {
                key: "workspace".to_string(),
                fields: vec![
                    KeywordSearchField { text: "Temporary workspace".to_string(), weight: Some(2.0) },
                    KeywordSearchField { text: "~/spaces/tmp".to_string(), weight: None },
                ],
            },
            KeywordSearchRecord {
                key: "network".to_string(),
                fields: vec![
                    KeywordSearchField { text: "Network panel".to_string(), weight: Some(2.0) },
                    KeywordSearchField { text: "~/net".to_string(), weight: None },
                ],
            },
        ],
        result_row: Some(std::rc::Rc::new(|record: &KeywordSearchRecord| rsx! {
            span { {record.key.clone()} }
        })),
    }
}
```

The TSX card starts on an empty query, which lists every record in host order; type to filter, and press the clear ✕ in the field to get back to the full list. The Rust card cannot run an engine, so it declares both halves of the state: `query` is the field's own text and `debounced_query` is the text the list actually searches — here `work`, which matches `Temporary workspace` as a substring at a word start and also matches `Network panel`, because `work` is a substring of `network` too. Both rows survive, which is the engine working as designed rather than a bug.

## The `#result` row and what a pick hands back

The fuzzy arm renders one real `<button class="hk-kw-search-result">` per hit. Its content is the `#result` scoped slot, called with the record — the component never guesses an item layout. A host that passes no slot gets an empty (sheet-padded) button, which is a working-but-silent list; always pass a row.

Vue's `records` is an untyped array plus `fieldsOf` / `keyOf` functions. The Rust form merges the three into `KeywordSearchRecord { key, fields }`: the host precomputes the key and the weighted fields once, and the render walk reads them directly. A pick hands back the whole record on both sides (Vue: the record itself; Rust: `KeywordSearchPick::Record`), **and then asks to close** — the component emits `select` and `update:modelValue(false)` in that order, so a host that re-opens the finder from its select handler does not race the close.

`[D]` The result list owns no scroll region of its own: the modal window is the only scrollbar (one scrollbar per window). Vue additionally resets that scroller to the top whenever new results land; the Rust mirror has no element handle, so the host scrolls its own window.

```hikari tsx
import { HkKeywordSearchModal } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const docs = [
  { key: "release", title: "Release checklist", tag: "guide" },
  { key: "rollback", title: "Rollback a deploy", tag: "guide" },
  { key: "flags", title: "Feature flags", tag: "reference" },
];

export default () => (
  <HkKeywordSearchModal
    modelValue={open.value}
    title="Search docs"
    emptyText="Nothing matches that yet"
    records={docs}
    keyOf={(record: unknown) => (record as { key: string }).key}
    fieldsOf={(record: unknown) => {
      const doc = record as { title: string; tag: string };
      return [{ text: doc.title }, { text: doc.tag }];
    }}
    v-slots={{
      result: ({ record }: { record: unknown }) => {
        const doc = record as { title: string; tag: string };
        return (
          <span>
            <strong>{doc.title}</strong> <em>{doc.tag}</em>
          </span>
        );
      },
    }}
    onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    onSelect={() => {}}
  />
);
```

```hikari rust
rsx! {
    KeywordSearchModal {
        open: true,
        title: Some("Search docs".to_string()),
        empty_text: Some("Nothing matches that yet".to_string()),
        debounced_query: "zzz".to_string(),
        records: vec![
            KeywordSearchRecord {
                key: "release".to_string(),
                fields: vec![
                    KeywordSearchField { text: "Release checklist".to_string(), weight: None },
                    KeywordSearchField { text: "guide".to_string(), weight: None },
                ],
            },
        ],
        result_row: Some(std::rc::Rc::new(|record: &KeywordSearchRecord| rsx! {
            strong { {record.key.clone()} }
        })),
    }
}
```

The TSX card renders the two-part row (a strong title and an em tag) from the `#result` slot and wires `emptyText`; type something that matches nothing to see the hint. The Rust card paints exactly that state: `debounced_query` of `zzz` matches no record, so a `div.hk-kw-search-empty` carrying the `empty_text` string renders inside `hk-kw-search-results` where the buttons would have gone. The band element itself is there either way — Vue keeps it around the hint too.

## The semantic arm, and who owns the timing

When `semanticSearch` is a function (Vue) the component also asks that engine on every debounced query change, with a token guard so a stale resolution cannot overwrite a newer one. Its rows render through the `#semanticResult` slot, or through a default tree of title, score chip, snippet and source. A semantic pick emits the item's `raw` payload rather than the item, so the host gets back whatever it threaded in.

The band has one hint slot with four states: searching (loading, nothing resolved yet), no matches (a non-empty query), the placeholder text (an empty query), and no hint at all when rows exist.

`[D]` **Rust owns none of that timing.** A render here cannot start an async task, so the engine is the host's: `semantic` announces the arm, `semantic_results` and `semantic_loading` carry its output, and `on_select` hands back the whole `SemanticSearchItem` (Vue hands back `raw`, which the Rust item carries in its own `raw` field, so nothing is lost). The 120ms debounce is likewise the host's: Vue schedules it through its cron bus, the Rust field reports every keystroke on `on_query_change` and the host writes `debounced_query` when its own timer fires. The open-edge reset of query and semantic state is the host's too — clear them yourself when you open the window.

```hikari rust
rsx! {
    KeywordSearchModal {
        open: true,
        title: Some("Ask your drive".to_string()),
        semantic: true,
        semantic_loading: true,
        searching_text: Some("Asking the index…".to_string()),
        debounced_query: "quarterly revenue".to_string(),
    }
}
```

The loading-first state: nothing resolved yet and the engine is still working, so the band shows the searching hint (`searching_text`, or the localized "Searching…") and no rows. Flip `semantic_loading` to `false` with an empty `semantic_results` and the same non-empty query renders the "No matches" hint instead; fill `semantic_results` and each item becomes a `hk-kw-search-result hk-kw-search-result-semantic` button whose default tree is `hk-kw-search-semantic-head` (title plus a score chip, e.g. `87`%), the snippet and the source. Pass `semantic_result_row` to replace that tree, and `None` for the fuzzy rows to get Vue's empty slot-less button.

## Interaction

The interactive example keeps the open flag and the query in the host, which is the shape Vue itself uses and the shape a Rust host must use for everything. The Rust side of this card is the declarative shape above: a snapshot runs no handler.

```hikari tsx
import { HkKeywordSearchModal } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const open = ref(false);
const picked = ref("Nothing picked yet.");
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };
const commands = [
  { key: "deploy", title: "Deploy the current branch" },
  { key: "rollback", title: "Roll back the last deploy" },
  { key: "rotate", title: "Rotate the signing key" },
];

export default () => (
  <div style={row}>
    <button type="button" onClick={() => { open.value = true; }}>Open finder</button>
    <span>{picked.value}</span>
    <HkKeywordSearchModal
      modelValue={open.value}
      title="Commands"
      records={commands}
      keyOf={(record: unknown) => (record as { key: string }).key}
      fieldsOf={(record: unknown) => [{ text: (record as { title: string }).title }]}
      v-slots={{
        result: ({ record }: { record: unknown }) => <span>{(record as { title: string }).title}</span>,
      }}
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
      onSelect={(record: unknown) => { picked.value = `Picked ${(record as { key: string }).key}.`; }}
    />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | — | ✓ |
| `title` | `String` | `undefined` | — |
| `placeholder` | `String` | `undefined` | — |
| `records` | `Array as PropType<unknown[]>` | `() => []` | — |
| `fieldsOf` | `Function as PropType<(rec: unknown) => { text: string; weight?: number }[]>` | `() => []` | — |
| `keyOf` | `Function as PropType<(rec: unknown) => string>` | `() => "0"` | — |
| `emptyText` | `String` | `undefined` | — |
| `semanticSearch` | <code>asPropType&lt; ((query: string) =&gt; Promise&lt;SemanticSearchItem[]&gt;) &#124; undefined &gt;([Function, null])</code> | `undefined` | — |
| `searchingText` | `String` | `undefined` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `update:modelValue` | `boolean` |
| `select` | `unknown` |

### Rust

**Props** — `KeywordSearchModal`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`, required). |
| `title` | `Option<String>` | `None` | Modal heading (Vue: `title ?? t("hikari::keywordSearch.title")` — `??` is nullish, `Some("")` stays an empty heading). |
| `placeholder` | `Option<String>` | `None` | Search-field placeholder (Vue: `placeholder ?? t(…placeholder)`). |
| `records` | `Vec<KeywordSearchRecord>` | `Vec::new()` | The searchable records (Vue: `records` + `keyOf` + `fieldsOf`). |
| `empty_text` | `Option<String>` | `None` | Empty-state text (Vue: `emptyText ?? t(…noMatches)`). |
| `searching_text` | `Option<String>` | `None` | Semantic loading text (Vue: `searchingText ?? t(…searching)`). |
| `semantic` | `bool` | `false` | The semantic arm is live (Vue derives it from `typeof semanticSearch === "function"`; the host owns the engine). |
| `semantic_results` | `Vec<SemanticSearchItem>` | `Vec::new()` | The resolved semantic hits (the host's async engine writes them). |
| `semantic_loading` | `bool` | `false` | The semantic engine's loading flag. |
| `query` | `String` | `String::new()` | The LIVE field text (Vue's local `query` ref, CONTROLLED per L48). |
| `debounced_query` | `String` | `String::new()` | The debounced text the list searches on (Vue's local `debouncedQuery` ref — the host's timer writes it). |
| `result_row` | `Option<Rc<dyn Fn(&KeywordSearchRecord) -> Element>>` | `None` | Per-row content for a fuzzy hit (Vue: the scoped `#result` slot). |
| `semantic_result_row` | `Option<Rc<dyn Fn(&SemanticSearchItem) -> Element>>` | `None` | Per-row content for a semantic hit (Vue: the scoped `#semanticResult` slot). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: `update:modelValue`). |
| `on_query_change` | `Option<EventHandler<String>>` | `None` | Fires with the field's new text (Vue: the `query` ref writer). |
| `on_debounced_query_change` | `Option<EventHandler<String>>` | `None` | Fires when the debounce window should commit (the host's timer edge). |
| `on_select` | `Option<EventHandler<KeywordSearchPick>>` | `None` | Fires with the picked record/item, then the modal asks to close (Vue: `select` + `update:modelValue(false)`). |

<!-- api:end -->

## Accessibility

- The window is a [Modal](./modal.md) dialog: `role="dialog"`, `aria-modal="true"`, named by the title (defaulting to the localized "Search"). The field and the list live in its body.
- The search field is a plain `input type="text"` with a placeholder — a placeholder is not a label, so name the finder with its `title` ("Find a space") and keep the placeholder a hint about the input format.
- Results are `button` elements, not list items: Tab walks them and Enter picks one. There is no roving-focus arrow navigation, so a long list costs one Tab per row — a host that needs arrow keys wraps the list itself or uses a different surface.
- The clear ✕ is an [IconButton](./icon-button.md) with `aria-label` "Clear" (localized); it is rendered only while a query exists, so it never appears as a dead control.
- The empty, searching and placeholder hints are plain text inside `.hk-kw-search-empty`; set `emptyText` and `searchingText` to wording that tells the user what to do next, not just that nothing was found.
- The score chip is decorative text inside the row; the row's own text is the accessible content. Do not rely on the percentage to communicate ranking.
- On the Rust side the ✕, the rows and the frame carry the same names and roles; the focus trap and focus restore are the modal mirror's declarative attributes only, so the host places focus when the window opens.

## Related components

- [Modal](./modal.md) — the frame, the scroller and the dismissal contract.
- [SearchInput](./search-input.md) — the inline field, when the results should stay on the page.
- [SearchTrigger](./search-trigger.md) — the header button that opens a finder surface.
- [AutoComplete](./auto-complete.md) — an anchored suggestion list, for a value picked into a form field.
