---
title: SearchInput
icon: search
component:
  layer: layer1
  group: text-inputs
  order: 30
  vue: HkSearchInput
  rust: SearchInput
---

# SearchInput

`HkSearchInput` is the bare search field: a magnifier glyph on the left, a native `type="search"` element and a clear button that appears while the field holds text. It is a box and a field with no caption, no hint and no error line — the shape a list header or a command bar wants, not the shape a form row wants.

- For a labelled field inside a form, use [HkInput](./input.md) with a `#prefixIcon` magnifier.
- For a search entry point in page chrome that opens a palette, prefer the palette trigger over an always-open field.
- For filtering a data table, keep this field but bind it with a short `debounce`.

## Import

```tsx
import { HkSearchInput } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SearchInput, SearchInputSize
use hikari_components::prelude::*; // rsx!, VNode
```

The Rust form is a plain function, `SearchInput(SearchInputProps { … })`. Unlike Vue, its `debounce` prop is accepted and inert: the mirror fires `search` on Enter only and leaves the debounce window to the host.

## Sizes

Three steps — `sm`, `md` (the default), `lg` — carried by `hk-search-input-{size}`. `sm` suits a dense toolbar, `lg` a full-width hero search.

```hikari tsx
import { HkSearchInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkSearchInput modelValue="" placeholder="Small" size="sm" />
    <HkSearchInput modelValue="" placeholder="Medium" />
    <HkSearchInput modelValue="" placeholder="Large" size="lg" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        SearchInput {
            placeholder: Some("Small".to_string()),
            size: SearchInputSize::Sm,
        }
        SearchInput { placeholder: Some("Medium".to_string()) }
        SearchInput {
            placeholder: Some("Large".to_string()),
            size: SearchInputSize::Lg,
        }
    }
}
```

## The clear button

The trailing button renders only while the field holds text and is enabled. Pressing it emits `update:modelValue` with an empty string, then `clear`; in Vue the field is refocused so the user can type the next query straight away. Pass `clearAriaLabel` to name the button yourself — it defaults to the localized "Clear search".

```hikari tsx
import { HkSearchInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };
const query = ref("invoice");

export default () => (
  <div style={column}>
    <HkSearchInput
      modelValue={query.value}
      onUpdate:modelValue={(value) => (query.value = value)}
      onClear={() => (query.value = "")}
      placeholder="Search invoices"
      clearAriaLabel="Clear the invoice query"
    />
    <HkSearchInput modelValue="" placeholder="Nothing typed, nothing to clear" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        SearchInput {
            model_value: "invoice".to_string(),
            placeholder: Some("Search invoices".to_string()),
            clear_aria_label: "Clear the invoice query".to_string(),
        }
        SearchInput { placeholder: Some("Nothing typed, nothing to clear".to_string()) }
    }
}
```

## Debounce and disabled

Vue watches `modelValue` and emits `search` on every change — through a `setTimeout` of `debounce` milliseconds when that prop is above 0 — and flushes the pending timer on Enter. The Rust mirror reads no field value from a key event, so its Enter passes the controlled `model_value` and never schedules a timer. A disabled field drops the size marker's interactivity, the clear button and all input at once. The mirror's fence keeps to the field itself: `debounce` is accepted and inert there, and the Last-search counter is a Vue-side interaction a static snapshot cannot run.

```hikari tsx
import { HkSearchInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", flexWrap: "wrap", alignItems: "center" };
const hits = ref("—");

export default () => (
  <div style={row}>
    <div style={{ width: "220px" }}>
      <HkSearchInput
        modelValue=""
        placeholder="Debounced search"
        debounce={250}
        onSearch={(value) => (hits.value = value || "—")}
      />
    </div>
    <div style={{ width: "220px" }}>
      <HkSearchInput modelValue="locked" disabled />
    </div>
    <span>Last search: {hits.value}</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;flex-wrap:wrap;align-items:center",
        div { style: "width:220px",
            SearchInput {
                placeholder: Some("Debounced search".to_string()),
            }
        }
        div { style: "width:220px",
            SearchInput { model_value: "locked".to_string(), disabled: true }
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `placeholder` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `debounce` | `Number` | `0` | — |
| `clearAriaLabel` | `String` | `""` | — |
| `role` | `String` | `undefined` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `update:modelValue` | `string` |
| `search` | `string` |
| `clear` | — |

### Rust

**Props** — `SearchInput`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | Vue: `modelValue`, default `""` (controlled). |
| `placeholder` | `Option<String>` | `None` | Native placeholder; `None` falls back to the i18n default exactly like Vue's `placeholder ?? t("hikari::searchInput.placeholder", "Search…")`. |
| `disabled` | `bool` | `false` | — |
| `size` | `SearchInputSize` | `SearchInputSize::Md` | Size step (`hk-search-input-{size}`). |
| `debounce` | `f64` | `0.0` | Vue's `debounce` (ms). |
| `clear_aria_label` | `String` | `""` | Vue's `clearAriaLabel`; the empty default falls back to the i18n string, exactly Vue's <code>clearAriaLabel &#124;&#124; t(...)</code>. |
| `oninput` | `Option<EventHandler<String>>` | `None` | Vue: `update:modelValue` — the field's new text. |
| `onsearch` | `Option<EventHandler<String>>` | `None` | Vue: the `search` emit (the mirror fires it on Enter only). |
| `onclear` | `Option<EventHandler<()>>` | `None` | Vue: the `clear` emit (after the clearing `update:modelValue`). |

<!-- api:end -->

## Accessibility

- The field is a native `<input type="search">`, so assistive technology announces it as a search box and mobile keyboards offer a search key. It has no caption, so give it a name: an `aria-label` on the element, or a visible label wired up with `for` / `id`.
- In Vue every undeclared attribute lands on the field, not the box — `aria-label`, `aria-controls`, `aria-activedescendant` and `role="combobox"` (declare `role` as a prop) reach the input. `class` and `style` stay on the box. The Rust mirror has no attribute bag: the field carries the attributes it renders.
- The clear button is named by `clearAriaLabel` (or the localized default) and is removed from the Tab order on purpose (`tabindex="-1"`): Escape or the keyboard's own clearing keeps the field focused, and a Tab past the field never stops on it.
- `search` fires on every change and is not a live region: debounce it at the source rather than announcing every intermediate value.
- Label this field, not just its box: the box is chrome, the field is the control.

## Related components

- [HkInput](./input.md) — the labelled field, with a magnifier as its `#prefixIcon`.
- [HkNumberInput](./number-input.md) — the numeric field with a stepper column.
- [HkPhoneInput](./phone-input.md) — a field whose left affix is a country picker.
- [HkOtpInput](./otp-input.md) — one cell per character for one-time codes.
