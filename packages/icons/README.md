# hikari-icons

Type-safe lucide glyph data for the Tairitsu framework: one closed `MdiIcon` enum
(95 variants, compile-time keys) over 93 packed lucide outlines.

## Installation

```toml
[dependencies]
hikari-icons = "0.1.0"
```

## Quick Start

```rust
use dioxus::prelude::*;
use hikari_icons::{Icon, MdiIcon};

rsx! {
 Icon { icon: MdiIcon::Search, size: 24, class: "text-primary" }
 Icon { icon: MdiIcon::MoonWaningCrescent, class: "w-6 h-6" }
}
```

## Documentation

For complete API documentation, icon shortcuts, and dynamic icon usage, see [docs.rs](https://docs.rs/hikari-icons)

## Features

- **lucide geometry** - the stroke outlines `lucide-vue-next` renders, packed as
  `LUC1` in `resources/lucide_icons.dat` (scripts/icons/pack_lucide_data.py)
- **Type-Safe Enum** - `MdiIcon` is a closed set; a name that is not packed does
  not compile
- **Inline SVG Rendering** - No external requests or icon fonts
- **No download to build** - the committed archive is the build input; the
  `icons/lucide/*.svg` tree is optional development material
- **Convenient Shortcuts** - Helper functions for common icons

## Dynamic Icons

warning: **Important**: When dynamically changing icons (e.g., theme toggle), use a reactive `key` on the wrapper component, not on `Icon` itself. See [documentation](https://docs.rs/hikari-icons) for details.

## License

Licensed under the [Synthetic Source License (SySL), Version 1.0](../../LICENSE).

The bundled glyph geometry is lucide's, ISC-licensed — see
[THIRD-PARTY-NOTICES](THIRD-PARTY-NOTICES).
