# 02-ClassesBuilder: the type-safe utility-class system

## Table of Contents

- [Overview](#overview)
- [Design philosophy](#design-philosophy)
- [Core architecture](#core-architecture)
- [How it works](#how-it-works)
- [Extension mechanism](#extension-mechanism)
- [Performance](#performance)
- [Usage examples](#usage-examples)
- [Summary](#summary)
- [Relationship to Tairitsu](#relationship-to-tairitsu)

## Overview

`ClassesBuilder` is Hikari's utility-class generator: it builds type-safe CSS class names out of the `hk-` utility vocabulary. The enum-driven utility-class system replaces hand-written string concatenation, so a misspelled class is a compile error instead of a silently dead style rule, and no class name is resolved through a lookup table at runtime.

**Note**: `ClassesBuilder` and the `UtilityClass` trait stay in the `hikari-palette` crate; they are not migrating to `tairitsu-style`. The two libraries have different design goals, which is the reason for that split (see [Relationship to Tairitsu](#relationship-to-tairitsu)).

## Design philosophy

### Core principles

1. **Type safety** - class-name spelling is checked at compile time
2. **No runtime lookup** - every suffix is a compiled-in `&'static str`
3. **IDE friendly** - auto-completion and jump-to-definition
4. **Extensibility** - modular organisation

### Architecture layers

```mermaid
graph TB
    subgraph "Application layer"
        A[component code]
    end

    subgraph "Builder layer"
        B[ClassesBuilder]
    end

    subgraph "Utility-class layer"
        C1[Display]
        C2[Flex]
        C3[Spacing]
        C4[Colors]
        C5[Typography]
        C6[Components]
    end

    subgraph "CSS layer"
        D["SCSS files<br/>.hk-* classes"]
    end

    A --> B
    B --> C1
    B --> C2
    B --> C3
    B --> C4
    B --> C5
    B --> C6

    C1 -.-> D
    C2 -.-> D
    C3 -.-> D
    C4 -.-> D
    C5 -.-> D
    C6 -.-> D
```

## Core architecture

### 1. UtilityClass trait

**Location**: `packages/palette/src/classes/mod.rs`

```rust
pub trait UtilityClass {
    /// The CSS class suffix (without the `hk-` prefix)
    fn as_suffix(&self) -> &'static str;

    /// The full CSS class name (with the `hk-` prefix)
    fn as_class(&self) -> String {
        format!("hk-{}", self.as_suffix())
    }

    /// Several class names (for compound utilities)
    fn as_classes(&self) -> Vec<String> {
        vec![self.as_class()]
    }
}
```

**Responsibilities**:

- one interface for every utility class
- prepends the `hk-` prefix automatically
- supports compound class names (returning several classes)

### 2. ClassesBuilder struct

```rust
pub struct ClassesBuilder {
    classes: Vec<String>,
}
```

**Core methods**:

| Method | Responsibility | Returns |
|--------|----------------|---------|
| `new()` | create a builder | `ClassesBuilder` |
| `add(class)` | add one utility class | `ClassesBuilder` |
| `add_all(classes)` | add several utility classes | `ClassesBuilder` |
| `add_raw(class)` | add a raw class name (no `hk-` prefix) | `ClassesBuilder` |
| `add_if(class, condition)` | add conditionally | `ClassesBuilder` |
| `add_if_raw(class, condition)` | add a raw class name conditionally | `ClassesBuilder` |
| `build()` | build the final class string | `String` |
| `as_slice()` | get the class names as a slice | `&[String]` |

### 3. Utility-class categories

#### Layout utilities (Display)

```rust
pub enum Display {
    Hidden,
    Block,
    InlineBlock,
    Flex,
    InlineFlex,
    Grid,
    InlineGrid,
}

// Example output:
// Display::Flex   => "hk-flex"
// Display::Hidden => "hk-hidden"
```

#### Flexbox utilities (Flex)

```rust
pub enum FlexDirection {
    Row,
    Column,
    RowReverse,
    ColumnReverse,
}

pub enum FlexWrap {
    Wrap,
    Nowrap,
    WrapReverse,
}

pub enum AlignItems {
    Start,
    End,
    Center,
    Stretch,
    Baseline,
}

// Example output:
// FlexDirection::Column => "hk-flex-col"
// AlignItems::Center     => "hk-items-center"
```

#### Spacing utilities (Spacing)

```rust
pub enum Padding {
    P0,
    P1,
    P2,
    P3,
    P4,
    P5,
    P6,
    P8,
    P10,
    P12,
}

pub enum Margin {
    M0,
    M1,
    M2,
    M3,
    M4,
    M5,
    M6,
    M8,
    Auto,
}

// Example output:
// Padding::P4 => "hk-p-4"
// Margin::M2  => "hk-m-2"
```

#### Sizing utilities (Sizing)

```rust
pub enum Width {
    Full,
    Screen,
    Auto,
    W6,
    W8,
    W12,
    W16,
    W24,
    W64,
}

pub enum Height {
    Full,
    Screen,
    Auto,
    H6,
    H8,
    H10,
    H12,
}

// Example output:
// Width::Full  => "hk-w-full"
// Height::Auto => "hk-h-auto"
```

#### Overflow utilities (Overflow)

```rust
pub enum Overflow {
    Hidden,
    Auto,
    Scroll,
}

// Example output:
// Overflow::Hidden => "hk-overflow-hidden"
// Overflow::Auto   => "hk-overflow-auto"
// Overflow::Scroll => "hk-overflow-scroll"
```

`hk-overflow-hidden` and `hk-overflow-auto` have rules in `packages/components/src/styles/index.scss`; `hk-overflow-scroll` does not have one yet.

#### Component utilities (Components)

```rust
pub enum SectionClass {
    Section,
    SectionSm,
    SectionMd,
    SectionLg,
    SectionHeader,
    SectionTitle,
    SectionDescription,
    SectionBody,
    Spacer,
}

pub enum TagClass {
    Tag,
    Default,
    Primary,
    Success,
    Warning,
    Danger,
    Info,
    Close,
}

// Example output:
// SectionClass::Section  => "hk-section"
// TagClass::Primary      => "hk-tag-primary"
```

Not every `.hk-*` family has a palette enum: `hk-card` (in `HkCard.scss`, a Vue-mirror sheet) is styled but has no `CardClass` to build it with.

## How it works

### Build flow

```mermaid
sequenceDiagram
    participant A as Application code
    participant B as ClassesBuilder
    participant C as UtilityClass enum
    participant D as Output string

    A->>B: ClassesBuilder::new()
    B->>B: create a Vec<String>

    A->>B: .add(Display::Flex)
    B->>C: Display::Flex.as_classes()
    C->>C: as_suffix() => "flex"
    C->>C: as_class() => "hk-flex"
    C-->>B: vec!["hk-flex"]
    B->>B: push onto the Vec

    A->>B: .add(FlexDirection::Column)
    B->>C: FlexDirection::Column.as_classes()
    C-->>B: vec!["hk-flex-col"]
    B->>B: push onto the Vec

    A->>B: .add(Gap::Gap4)
    B->>C: Gap::Gap4.as_classes()
    C-->>B: vec!["hk-gap-4"]
    B->>B: push onto the Vec

    A->>B: .build()
    B->>B: join(" ")
    B-->>A: "hk-flex hk-flex-col hk-gap-4"
```

### Type checking

**At compile time**:

```rust
// fails to compile: typo
let classes = ClassesBuilder::new()
    .add(Display::Flx)  // Display has no Flx variant
    .build();

// compiles: IDE auto-completion
let classes = ClassesBuilder::new()
    .add(Display::Flex)  // the IDE offers the Flex variant
    .build();
```

### Conditional addition

```rust
let is_active = true;
let is_disabled = false;

let classes = ClassesBuilder::new()
    .add(Display::Flex)
    .add_if(FlexDirection::Row, || is_active)
    .add_if(TagClass::Danger, || is_disabled)
    .add(TagClass::Tag)
    .build();

// Output: "hk-flex hk-flex-row hk-tag"
// (hk-flex-row is skipped when is_active is false)
// (hk-tag-danger is skipped when is_disabled is false)
```

## Extension mechanism

### Adding a new utility class

#### Step 1: create the enum

Add it to the matching module under `packages/palette/src/classes/`. The walkthrough below uses an `AspectRatio` utility that does not exist in the tree yet, so it shows the shape a real one takes:

```rust
// packages/palette/src/classes/layout.rs
pub enum AspectRatio {
    Square,
    Video,
    Wide,
}

impl UtilityClass for AspectRatio {
    fn as_suffix(&self) -> &'static str {
        match self {
            AspectRatio::Square => "aspect-square",
            AspectRatio::Video => "aspect-video",
            AspectRatio::Wide => "aspect-wide",
        }
    }
}
```

#### Step 2: export it

`classes/mod.rs` already declares `pub mod layout;` and `pub use layout::*;`, so an enum added to an existing module needs no export edit. A brand-new module needs both lines:

```rust
// packages/palette/src/classes/mod.rs
pub mod layout;     // already present
pub use layout::*;  // already present - glob re-exports every enum in the module
```

#### Step 3: add the SCSS class

Utility classes live in `packages/components/src/styles/index.scss`:

```scss
// packages/components/src/styles/index.scss
.hk-aspect-square {
  aspect-ratio: 1 / 1;
}

.hk-aspect-video {
  aspect-ratio: 16 / 9;
}

.hk-aspect-wide {
  aspect-ratio: 21 / 9;
}
```

#### Step 4: use the new utility class

```rust
use hikari_palette::classes::{AspectRatio, ClassesBuilder};

let classes = ClassesBuilder::new()
    .add(AspectRatio::Video)
    .build();
// Output: "hk-aspect-video"
```

### Compound utilities

Some utilities emit more than one CSS class. The `Responsive` enum below is illustrative as well:

```rust
pub enum Responsive {
    Sm,  // small screens
    Md,  // medium screens
    Lg,  // large screens
}

impl UtilityClass for Responsive {
    fn as_suffix(&self) -> &'static str {
        // Unused by a compound utility; it only satisfies the trait
        "responsive"
    }

    fn as_classes(&self) -> Vec<String> {
        match self {
            Responsive::Sm => vec![
                "hk-responsive-sm".to_string(),
                "hk-sm-hidden".to_string(),
            ],
            Responsive::Md => vec![
                "hk-responsive-md".to_string(),
                "hk-md-block".to_string(),
            ],
            Responsive::Lg => vec![
                "hk-responsive-lg".to_string(),
                "hk-lg-block".to_string(),
            ],
        }
    }
}

// Usage:
// ClassesBuilder::new().add(Responsive::Md).build()
// Output: "hk-responsive-md hk-md-block"
```

## Performance

### 1. Compile-time work

- **No runtime lookup**: each suffix is a `&'static str` selected by a `match` in `as_suffix`, so nothing is parsed or mapped once the class is built
- **No defensive cloning**: `add` takes the builder by value and pushes the `String`s `as_classes()` returns; `add_raw` copies exactly one `&str`

### 2. Memory

```rust
impl ClassesBuilder {
    pub fn build(self) -> String {
        // join directly, with no intermediate buffer
        self.classes.join(" ")
    }
}
```

The builder derives `Default`, so the `Vec` starts empty and grows as classes are added - there is no `Vec::with_capacity` estimate to tune.

### 3. Bulk addition

```rust
pub fn add_all(mut self, classes: &[impl UtilityClass]) -> Self {
    for class in classes {
        for class_str in class.as_classes() {
            self.classes.push(class_str);
        }
    }
    self
}

// Same work, one call - the shorter form when the classes already live in a slice:
let classes = ClassesBuilder::new()
    .add_all(&[Display::Flex, Display::Block, Display::Hidden])
    .build();

// Same work, three calls - not slower:
let classes = ClassesBuilder::new()
    .add(Display::Flex)
    .add(FlexDirection::Row)
    .add(Gap::Gap4)
    .build();
```

## Usage examples

### Example 1: basic layout

```rust
use hikari_palette::classes::{ClassesBuilder, Display, FlexDirection, Gap, Padding};

let classes = ClassesBuilder::new()
    .add(Display::Flex)
    .add(FlexDirection::Row)
    .add(Gap::Gap4)
    .add(Padding::P4)
    .build();

// Output: "hk-flex hk-flex-row hk-gap-4 hk-p-4"

// Inside rsx!:
rsx! {
    div { class: "{classes}",
        "Content"
    }
}
```

### Example 2: conditional class names

```rust
use hikari_palette::classes::{ClassesBuilder, TagClass};

let is_active = use_signal(|| false);
let is_disabled = use_signal(|| false);

let tag_classes = use_memo(move || {
    ClassesBuilder::new()
        .add(TagClass::Tag)
        .add_if(TagClass::Primary, || is_active.get())
        .add_if(TagClass::Danger, || is_disabled.get())
        .build()
});

// is_active=true, is_disabled=false
// Output: "hk-tag hk-tag-primary"

// is_active=false, is_disabled=true
// Output: "hk-tag hk-tag-danger"
```

### Example 3: composing component classes

```rust
use hikari_palette::classes::{ClassesBuilder, Display, Padding};
use hikari_palette::classes::components::{SectionClass, SpaceClass};

let section_classes = ClassesBuilder::new()
    .add(SectionClass::Section)
    .add(Padding::P4)
    .build();

let space_classes = ClassesBuilder::new()
    .add(SpaceClass::Vertical)
    .add(Display::Flex)
    .build();

rsx! {
    div { class: "{section_classes}",
        div { class: "{space_classes}", "Content" }
    }
}
```

### Example 4: custom class names

```rust
let classes = ClassesBuilder::new()
    .add(Display::Flex)
    .add_raw("my-custom-class")  // no hk- prefix added
    .add(Gap::Gap4)
    .build();

// Output: "hk-flex my-custom-class hk-gap-4"
```

## Summary

The enum-driven utility-class system delivers:

1. **Compile-time safety** - misspelled class names cannot reach the DOM
2. **No runtime lookup** - suffixes are compiled-in constants
3. **IDE friendly** - auto-completion and type hints
4. **Extensibility** - modular organisation that makes new utilities cheap to add
5. **Mirrors the SCSS** - most variants name a `.hk-*` rule in the sheets (a few are still unstyled)

This system replaces hand-written string concatenation and is a foundation of Hikari's styling stack.

## Relationship to Tairitsu

### Why ClassesBuilder is not migrating to tairitsu-style

During the Hikari-to-Tairitsu build-chain migration (Phase 2) we made an architectural decision to **keep `ClassesBuilder` in `hikari-palette`**. The reasons:

#### 1. Different design goals

| Feature | tairitsu-style | hikari-palette |
|---------|---------------|----------------|
| **Goal** | Tailwind-style utilities | Hikari component-specific classes |
| **Naming** | hyphenated (e.g., `flex`, `items-center`) | enums (e.g., `Display::Flex`) |
| **Prefix** | none, or configurable | fixed `hk-` prefix |
| **API** | string-driven | type-safe enums |

#### 2. Incompatible APIs

```rust
// tairitsu-style (Tailwind style)
let classes = "flex items-center gap-4";

// hikari-palette (type-safe enums)
let classes = ClassesBuilder::new()
    .add(Display::Flex)
    .add(AlignItems::Center)
    .add(Gap::Gap4)
    .build();
```

#### 3. Component coupling

Hikari has 32 component-class enums across the eight modules under `classes/components/` (Section, Space, Tag, Tabs, Menu and the rest). They are tightly coupled to the `hk-`-prefixed style system, so moving them would cost a lot and buy little.

#### 4. Architectural advantages

Keeping the two apart provides:

- **Flexibility**: Hikari can evolve its class system independently
- **Type safety**: an enum-driven system gives stronger compile-time guarantees
- **Component specialisation**: class names tuned to Hikari's own components
- **Compatibility**: existing component code keeps working

### What migrated

Phase 2 moved only **StyleStringBuilder and CssProperty** to `tairitsu-style`:

```rust
// packages/animation/src/style/mod.rs
pub use tairitsu_style::{StyleStringBuilder, CssProperty, Property};
```

That provides:

- **403 W3C standard CSS properties**
- **one naming convention for properties**
- **635 fewer lines of duplicated code**

### Full architecture

```mermaid
graph TB
  subgraph anim["hikari-animation"]
    subgraph reexport["re-exported from tairitsu_style"]
      R1["StyleStringBuilder (inline-style builder)"]
      R2["CssProperty (403 W3C CSS properties)"]
      R3["Property"]
    end
    subgraph specific["hikari-specific (web-sys integration)"]
      S1["StyleBuilder (HtmlElement-based)"]
      S2["AttributeBuilder"]
      S3["set_style, get_style, etc."]
    end
  end
  subgraph palette["hikari-palette"]
    subgraph classsys["hikari component class system (RETAINED)"]
      C1["ClassesBuilder (accepts impl UtilityClass)"]
      C2["UtilityClass trait (hk- prefix)"]
      C3["32 component class enums (Section, Tag, Tabs, ...)"]
    end
  end
```

### Best practices

**Use ClassesBuilder:**

- static layout and component classes
- class names known at compile time
- anywhere type safety matters

**Use StyleStringBuilder:**

- inline styles computed at runtime
- places that need exact pixel values
- overriding global styles

```rust
// Best practice: use both together
use hikari_palette::classes::{BorderRadius, ClassesBuilder, Cursor, PaddingX};

let classes = ClassesBuilder::new()
    .add(Cursor::Pointer)
    .add(PaddingX::Px4)
    .add(BorderRadius::Rounded)
    .build();

let style = StyleStringBuilder::new()
    .add_px(CssProperty::Width, computed_width)
    .add(CssProperty::Opacity, "0.8")
    .build_clean();

rsx! {
    button { class: "{classes}", style: "{style}",
        "Click me"
    }
}
```

### More information

For the full migration details, see [07-Migration Guide](./07-migration-guide.md).
