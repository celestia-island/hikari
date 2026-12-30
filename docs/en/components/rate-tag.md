---
title: RateTag
icon: activity
component:
  layer: layer1
  group: data-display
  order: 115
  vue: HkRateTag
  rust: RateTag
---

# RateTag

`HkRateTag` is a transfer-rate readout: one horizontal line carrying the bright `formatBytes` figure (IEC byte scale — B / KiB / MiB / GiB, tabular-nums) followed by the muted "/s" unit pair — `1.2 MiB/s`. The readout is a generic business part rather than a form field: hosts render compact per-row rates in tables, docks and status rows, and the figure tracks the prop live.

- The value is the pure `formatBytes` figure for the magnitude — the muted "/s" segments carry the "per second".
- Non-finite or negative input renders the deterministic `0 B` value; the full `0 B/s` line still renders — the caller owns the empty state.
- The readout is SHELL-LESS: the wrapping chip owns padding, background and radius — in the loading dock that is an `HkTag size="sm"`.

## Import

```tsx
import { HkRateTag } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // RateTag
use hikari_components::prelude::*; // rsx!, VNode
```

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `bytesPerSecond` | `Number as PropType<number>` | — | ✓ |

### Rust

**Props** — `RateTag`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `bytes_per_second` | `f64` | `0.0` | Bytes per second; non-finite / negative renders the deterministic "0 B" value. |

<!-- api:end -->

## Usage — the loading dock speed chip

The first consumer is the workspace loading dock: download rows park the readout at the row's right end inside an `HkTag size="sm"` shell, so every row reads its speed at the same visual address while the label sentence ellipsizes.

```hikari tsx
import { HkRateTag, HkTag } from "@celestia-island/hikari";

export default () => (
  <HkTag size="sm" class="s-loading-dock__speed" aria-hidden="true">
    <HkRateTag bytesPerSecond={1258291.2} />
  </HkTag>
);
```