---
title: IconButtonGroup アイコンボタングループ
icon: columns-3
component:
  layer: layer1
  group: buttons
  order: 30
  vue: HkIconButtonGroup
  rust: IconButtonGroup
---

# IconButtonGroup

`HkIconButtonGroup` はボタングループファミリーのアイコンだけのメンバーで、1 つのコントロールを成すアイコンボタンの行です。グループの意味を決める 3 つのモード——`buttons`（アクションの並び）、`single`（ラジオグループ）、`multiple`（トグルセット）——と、意味とは独立した 3 つの見た目の扱い——`track`（デフォルト）、`plain`、`slider`——を持ちます。

- 行を共有しているだけで互いに独立したアクションは、それぞれが自前の枠と間隔を持つ別々の [HkIconButton](./icon-button.md) です。グループはセレクターか、コマンドが一体となるツールバーです。
- 同じ並びのテキスト版はタブのファミリーを参照してください。このコンポーネントはキャプションのない同じ文法です。

## インポート

```tsx
import { HkIconButtonGroup, type HkIconButtonGroupOption } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // IconButtonGroup, IconButtonGroupMode, …
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon, HkIconButtonGroupOption
```

## アクションの並び

デフォルトの `buttons` モードではグループは選択を持たず、押すたびに `select` がそのオプションの `key` とともに発火します。各項目は `label` からツールチップを得て、そのラベルはアイコンだけのボタンのアクセシブル名でもあります。だからこそ必須なのです。

```hikari tsx
import { HkIcon, HkIconButtonGroup, type HkIconButtonGroupOption } from "@celestia-island/hikari";

const actions: HkIconButtonGroupOption[] = [
  { key: "copy", label: "Copy", icon: <HkIcon name="Copy" size={20} /> },
  { key: "rename", label: "Rename", icon: <HkIcon name="Pencil" size={20} /> },
  { key: "star", label: "Favourite", icon: <HkIcon name="Star" size={20} /> },
];

export default () => <HkIconButtonGroup options={actions} aria-label="File actions" />;
```

```hikari rust
rsx! {
    IconButtonGroup {
        aria_label: Some("File actions".to_string()),
        options: vec![
            HkIconButtonGroupOption::new("copy", MdiIcon::ContentCopy, "Copy"),
            HkIconButtonGroupOption::new("rename", MdiIcon::Pencil, "Rename"),
            HkIconButtonGroupOption::new("star", MdiIcon::Star, "Favourite"),
        ],
    }
}
```

## 単一選択

`mode="single"` ではグループはラジオグループになります。有効なキーは 1 つで、`v-model` がそれを運び、すでに有効な項目を押しても何も起きません。`slider` バリアントは有効な項目の背後にスライドするつまみを置きます。これが存在するのはこのモードだけです。

```hikari tsx
import { HkIcon, HkIconButtonGroup, type HkIconButtonGroupOption } from "@celestia-island/hikari";

const views: HkIconButtonGroupOption[] = [
  { key: "table", label: "Table", icon: <HkIcon name="Table" size={20} /> },
  { key: "board", label: "Board", icon: <HkIcon name="Kanban" size={20} /> },
  { key: "timeline", label: "Timeline", icon: <HkIcon name="LayoutDashboard" size={20} /> },
];

export default () => (
  <HkIconButtonGroup options={views} mode="single" variant="slider" modelValue="table" aria-label="View" />
);
```

```hikari rust
rsx! {
    IconButtonGroup {
        aria_label: Some("View".to_string()),
        mode: IconButtonGroupMode::Single,
        variant: IconButtonGroupVariant::Slider,
        value: Some("table".to_string()),
        options: vec![
            HkIconButtonGroupOption::new("table", MdiIcon::Table, "Table"),
            HkIconButtonGroupOption::new("board", MdiIcon::ViewDashboard, "Board"),
            HkIconButtonGroupOption::new("timeline", MdiIcon::ViewColumn, "Timeline"),
        ],
    }
}
```

## 複数選択

`mode="multiple"` では各項目が独立に切り替わり、`v-model` は有効なキーの配列です。各項目は `aria-pressed` を公開します。ここでは 3 つのうち 2 つが有効です。

```hikari tsx
import { HkIcon, HkIconButtonGroup, type HkIconButtonGroupOption } from "@celestia-island/hikari";

const marks: HkIconButtonGroupOption[] = [
  { key: "star", label: "Favourite", icon: <HkIcon name="Star" size={20} /> },
  { key: "watch", label: "Watch", icon: <HkIcon name="Bell" size={20} /> },
  { key: "tag", label: "Label", icon: <HkIcon name="Tag" size={20} /> },
];

export default () => (
  <HkIconButtonGroup options={marks} mode="multiple" modelValue={["star", "watch"]} aria-label="Marks" />
);
```

```hikari rust
rsx! {
    IconButtonGroup {
        aria_label: Some("Marks".to_string()),
        mode: IconButtonGroupMode::Multiple,
        values: vec!["star".to_string(), "watch".to_string()],
        options: vec![
            HkIconButtonGroupOption::new("star", MdiIcon::Star, "Favourite"),
            HkIconButtonGroupOption::new("watch", MdiIcon::Bell, "Watch"),
            HkIconButtonGroupOption::new("tag", MdiIcon::Tag, "Label"),
        ],
    }
}
```

## 見た目の扱い、サイズ、無効な項目

`track` は枠付きのインセットの並び、`plain` は枠を外して各項目が自分の有効状態に色を付けるようにし、`slider` はつまみを加えます。3 つのサイズ——`sm`、`md`（デフォルト）、`lg`——はアイコンボタンより 1 段階背が高くなります。1 つのオプションだけを `disabled` にして隣を生かすことができ、グループ自身の `disabled` プロップはすべての項目をロックします。

```hikari tsx
import { HkIcon, HkIconButtonGroup, type HkIconButtonGroupOption } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "flex", flexDirection: "column", gap: "16px", alignItems: "flex-start" };
const views: HkIconButtonGroupOption[] = [
  { key: "table", label: "Table", icon: <HkIcon name="Table" size={20} /> },
  { key: "board", label: "Board", icon: <HkIcon name="Kanban" size={20} /> },
  {
    key: "timeline",
    label: "Timeline",
    icon: <HkIcon name="LayoutDashboard" size={20} />,
    disabled: true,
  },
];

export default () => (
  <div style={column}>
    <HkIconButtonGroup options={views} mode="single" variant="plain" modelValue="table" aria-label="View, plain" />
    <HkIconButtonGroup options={views} mode="single" variant="track" modelValue="board" aria-label="View, track" />
    <HkIconButtonGroup options={views} mode="single" variant="track" size="lg" modelValue="table" aria-label="View, large" />
    <HkIconButtonGroup options={views} mode="single" disabled aria-label="View, locked" />
  </div>
);
```

```hikari rust
let views = || {
    vec![
        HkIconButtonGroupOption::new("table", MdiIcon::Table, "Table"),
        HkIconButtonGroupOption::new("board", MdiIcon::ViewDashboard, "Board"),
        HkIconButtonGroupOption {
            key: "timeline".to_string(),
            icon: MdiIcon::ViewColumn,
            label: "Timeline".to_string(),
            tooltip: None,
            disabled: true,
        },
    ]
};
rsx! {
    div { style: "display:flex;flex-direction:column;gap:16px;align-items:flex-start",
        IconButtonGroup {
            aria_label: Some("View, plain".to_string()),
            mode: IconButtonGroupMode::Single,
            variant: IconButtonGroupVariant::Plain,
            value: Some("table".to_string()),
            options: views(),
        }
        IconButtonGroup {
            aria_label: Some("View, track".to_string()),
            mode: IconButtonGroupMode::Single,
            value: Some("board".to_string()),
            options: views(),
        }
        IconButtonGroup {
            aria_label: Some("View, large".to_string()),
            mode: IconButtonGroupMode::Single,
            size: IconButtonGroupSize::Lg,
            value: Some("table".to_string()),
            options: views(),
        }
        IconButtonGroup {
            aria_label: Some("View, locked".to_string()),
            mode: IconButtonGroupMode::Single,
            disabled: true,
            options: views(),
        }
    }
}
```

## インタラクション

`update:modelValue` は次の値を報告し（`single` モードでは文字列、`multiple` モードでは配列）、その直後に `select` が押されたキーとともに発火します。グループは制御されていて、値はホストが持ちます。例はビューを切り替えます。Rust のミラーも同じように制御される（`value` / `values` と `on_value_change`）ので、ここに別のスナップショットはありません。

```hikari tsx
import { ref } from "vue";
import { HkIcon, HkIconButtonGroup, type HkIconButtonGroupOption } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const views: HkIconButtonGroupOption[] = [
  { key: "table", label: "Table", icon: <HkIcon name="Table" size={20} /> },
  { key: "board", label: "Board", icon: <HkIcon name="Kanban" size={20} /> },
  { key: "timeline", label: "Timeline", icon: <HkIcon name="LayoutDashboard" size={20} /> },
];
const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center" };

export default () => {
  const view = ref("table");
  return (
    <div style={row}>
      <HkIconButtonGroup
        options={views}
        mode="single"
        variant="slider"
        modelValue={view.value}
        onUpdate:modelValue={(value) => {
          view.value = String(value);
        }}
        aria-label="View"
      />
      <span>Current view: {view.value}</span>
    </div>
  );
};
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `options` | `asPropType<HkIconButtonGroupOption[]>(Array)` | — | ✓ |
| `modelValue` | <code>[String, Array] as PropType&lt;string &#124; string[] &#124; null&gt;</code> | `null` | — |
| `mode` | <code>String as PropType&lt;"buttons" &#124; "single" &#124; "multiple"&gt;</code> | `"buttons"` | — |
| `variant` | <code>String as PropType&lt;"track" &#124; "plain" &#124; "slider"&gt;</code> | `"track"` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `disabled` | `Boolean` | `false` | — |
| `tooltipPlacement` | `String as PropType<TooltipPlacement>` | `"top"` | — |
| `tooltipDelay` | `Number` | `300` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:modelValue` | <code>string &#124; string[]</code> |
| `select` | `string` |

### Rust

**プロップ** — `IconButtonGroup`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `options` | `Vec<HkIconButtonGroupOption>` | `[]` | The items, in render order. |
| `value` | `Option<String>` | `None` | The active key — read in `single` mode only (`None` = nothing active). |
| `values` | `Vec<String>` | `[]` | The active keys — read in `multiple` mode only (empty = nothing active). |
| `mode` | `IconButtonGroupMode` | `IconButtonGroupMode::Buttons` | The semantic mode (radiogroup / toggle set / plain action strip). |
| `variant` | `IconButtonGroupVariant` | `IconButtonGroupVariant::Track` | The visual treatment, orthogonal to `mode`. |
| `size` | `IconButtonGroupSize` | `IconButtonGroupSize::Md` | The size step (also picks the glyph size). |
| `disabled` | `bool` | `false` | Kill the whole group: every item renders disabled and no click fires (Vue: `disabled`). |
| `tooltip_placement` | `TooltipPlacement` | `TooltipPlacement::Top` | Where the per-item tooltip is anchored (Vue: `tooltipPlacement`). |
| `tooltip_delay` | `u32` | `TOOLTIP_DEFAULT_DELAY_MS (300)` | Milliseconds before the tooltip appears (Vue: `tooltipDelay`, 300 — the same default the mirrored `Tooltip` carries). |
| `aria_label` | `Option<String>` | `None` | The group's accessible name. |
| `class` | `String` | `""` | Extra class appended to the root class list (Vue: class fallthrough). |
| `on_select` | `Option<EventHandler<String>>` | `None` | An item was activated (or toggled). |
| `on_value_change` | `Option<EventHandler<IconButtonGroupValue>>` | `None` | The v-model ring: fires BEFORE `on_select`, with the value Vue's `update:modelValue` would carry for this mode. |

<!-- api:end -->

## アクセシビリティ

- すべてのオプションに `label` が必要です。これはアイコンだけのボタンのアクセシブル名であり、そのツールチップのデフォルトのテキストでもあります。オプションの `tooltip` を空にするとツールチップは抑止されますが、名前は決して抑止されません。
- `single` モードは `role="radiogroup"` と項目の `aria-checked` を公開し、`multiple` は `aria-pressed` を公開します。
- どのモードでもすべての項目がタブ移動の対象です。キーボードでそれぞれに届きますが、グループはロービング tabindex を実装していません。

## 関連コンポーネント

- [HkIconButton](./icon-button.md) — グループを構成する単体のアイコンボタン。
- [Button](./button.md) — 同じファミリーのテキストボタン。
- [HkFab](./fab.md) — スピードダイヤルがラベル付きアクションの縦の並びになっているフローティングボタン。
