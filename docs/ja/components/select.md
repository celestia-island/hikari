---
title: Select セレクト
icon: square-chevron-down
component:
  layer: layer1
  group: choice-controls
  order: 50
  vue: HkSelect
  rust: Select
---

# Select

`HkSelect` はドロップダウンの選択フィールドです。キャプション、選ばれたオプションのラベル（何も選ばれていなければプレースホルダー）とシェブロンを示すトリガーボタン、そして開いた後のオプションリストを備えます。デスクトップではリストはアンカー付きのポップアウトで、768px 未満ではボトムシートになります。固定された順序付きリストから 1 つの値が出て、全体が一度に見せられないほど長いときに使ってください。

- ページに収まるくらいの少数のオプションは、それぞれを 1 つのコントロールにするほうが良いです。1 つ選ぶなら [HkRadio](./radio.md)、複数選ぶなら [HkCheckbox](./checkbox.md) です。
- オン / オフの決定は [HkSwitch](./switch.md)、連続したトラック上の値は [HkSlider](./slider.md) です。どちらも面を開かずに自分の状態を語ります。
- 入力に従ってリストを絞り込むフィルターフィールドは [HkSearchInput](./search-input.md) です。

## インポート

```tsx
import { HkSelect } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Select, SelectOption, SelectPanelPlacement
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon, EventHandler
```

Rust 形式は通常の関数 `Select(SelectProps { … })` です。`rsx!` の中ではどのプロップも省略でき、省略したプロップはデフォルト値を取ります。Vue 形式は制御され（`modelValue` + `update:modelValue`）、Rust 形式は静止画なので、その例はフィールドが保持している値を渡します。どちらの形式も開閉状態——Rust ではさらにハイライト行——をコンポーネントの外に置きます。[開くこととハイライト](#opening-and-highlighting) を参照してください。

## オプションと状態

`options` がリストです。各項目は `value`（発火されるもの）、`label`（行とトリガーが読むもの）、任意の `disabled` を運びます。トリガーは `modelValue` に一致するオプションのラベルを示します。何も一致しなければ生の値を示し、`modelValue` が空なら `placeholder` が代わりに立ちます。`label` はキャプションを描き、`required` は `*` の印を付け、`error` はトリガーを赤にしてその下に行を出力し、`disabled` はフィールド全体を灰色にしてタブ順から外します。

パネルはスナップショットに入りません。このページのスクリーンショットは、下のどのステージもトリガーだけを持ち閉じた状態を示します。次の節の最初のステージは代わりに開いたポップアウトを示します。静止画はボタンを押せないので、その例はフィールドがマウントされた後に自分でトリガーを押します。

```hikari tsx
import { HkSelect } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "320px" };
const options = [
  { value: "ts", label: "TypeScript" },
  { value: "rust", label: "Rust" },
  { value: "go", label: "Go", disabled: true },
];

export default () => (
  <div style={column}>
    <HkSelect label="Language" required options={options} modelValue="rust" />
    <HkSelect label="Language" options={options} placeholder="Pick a language" />
    <HkSelect
      label="Language"
      options={options}
      modelValue="go"
      error="This language is not enabled for the project."
    />
    <HkSelect label="Language" options={options} modelValue="rust" disabled />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:320px",
        Select {
            label: Some("Language".to_string()),
            required: true,
            model_value: "rust".to_string(),
            options: vec![
                SelectOption {
                    value: "ts".to_string(),
                    label: "TypeScript".to_string(),
                    ..Default::default()
                },
                SelectOption {
                    value: "rust".to_string(),
                    label: "Rust".to_string(),
                    ..Default::default()
                },
                SelectOption {
                    value: "go".to_string(),
                    label: "Go".to_string(),
                    disabled: true,
                },
            ],
        }
        Select {
            label: Some("Language".to_string()),
            placeholder: "Pick a language".to_string(),
            options: vec![SelectOption {
                value: "ts".to_string(),
                label: "TypeScript".to_string(),
                ..Default::default()
            }],
        }
        Select {
            label: Some("Language".to_string()),
            model_value: "go".to_string(),
            error: Some("This language is not enabled for the project.".to_string()),
            options: vec![SelectOption {
                value: "go".to_string(),
                label: "Go".to_string(),
                disabled: true,
            }],
        }
        Select {
            label: Some("Language".to_string()),
            model_value: "rust".to_string(),
            disabled: true,
            options: vec![SelectOption {
                value: "rust".to_string(),
                label: "Rust".to_string(),
                ..Default::default()
            }],
        }
    }
}
```

## 開いた面

トリガーを押すと面が切り替わります。デスクトップではトリガーに固定されたポップアウトで、`placement` が側と揃えを決めます。`bottom-start`（デフォルト）、`bottom-center`、`bottom-end`、`top-start`、`top-center`、`top-end` のいずれかで、`top-*` の値では上へ伸びます。ビューポートの下端に固定されたフィールドに必要な形です。768px 未満では同じリストが、`placement` の指定にかかわらず、グラバー、タイトル、✕ を備えたボトムシートとしてドッキングします。`panelTitle` はフィールド自身にキャプションを描かずに開いた面を名指しするので、周囲のタイトル付きの行でラベル付けされたフィールドも、面に名前が登録されます。

Vue の例はマウント後に自分でトリガーを押します。静止画が開いたパネルを示せる唯一の方法です。ポップアウトはフィールドに固定され、同じオプションを現在のものが印された状態で並べ、すべての行はただの `div` です。ライブなページでトリガーを押すと面が切り替わります。

```hikari tsx
import { defineComponent, type VNode } from "vue";
import { HkSelect } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "320px" };
const options = [
  { value: "active", label: "Active" },
  { value: "paused", label: "Paused" },
  { value: "archived", label: "Archived" },
];

export default defineComponent({
  setup() {
    // HkSelect keeps its disclosure state in a local ref and takes no `open`
    // prop, so a snapshot of the opened panel is taken by pressing the
    // trigger once, after the field mounts.
    const openOnMount = (vnode: VNode) => {
      const root = vnode.el as HTMLElement | null;
      const trigger = root?.querySelector(".hk-select-trigger");
      (trigger as HTMLButtonElement | null)?.click();
    };

    return () => (
      <div style={column}>
        <HkSelect
          label="Status"
          options={options}
          modelValue="paused"
          placement="bottom-start"
          onVnodeMounted={openOnMount}
        />
        <HkSelect
          label="Sort by"
          options={options}
          placeholder="Not sorted"
          panelTitle="Sort the result by"
          placement="top-start"
        />
      </div>
    );
  },
});
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:320px",
        Select {
            label: Some("Status".to_string()),
            model_value: "paused".to_string(),
            open: true,
            highlighted_index: 1,
            placement: SelectPanelPlacement::BottomStart,
            anchor: Some(PopoverAnchorRect {
                x: 16.0,
                y: 40.0,
                width: 288.0,
                height: 40.0,
            }),
            options: vec![
                SelectOption {
                    value: "active".to_string(),
                    label: "Active".to_string(),
                    ..Default::default()
                },
                SelectOption {
                    value: "paused".to_string(),
                    label: "Paused".to_string(),
                    ..Default::default()
                },
                SelectOption {
                    value: "archived".to_string(),
                    label: "Archived".to_string(),
                    ..Default::default()
                },
            ],
        }
        Select {
            label: Some("Sort by".to_string()),
            placeholder: "Not sorted".to_string(),
            panel_title: Some("Sort the result by".to_string()),
            placement: SelectPanelPlacement::TopStart,
            options: vec![SelectOption {
                value: "active".to_string(),
                label: "Active".to_string(),
                ..Default::default()
            }],
        }
    }
}
```

## 開くこととハイライト

開閉は Vue の内部にあります。コンポーネントが `isOpen` を所有し、トリガーを押すとそれが反転します。Rust のミラーには保持すべきインスタンス単位の状態がないので、そこでは同じフラグがプロップの組になります。`open` + `on_open_change` で、トリガーの押下、行の確定、Escape、フィールド外のクリックに対して要求された状態を報告し、ホストがそれを書き戻します。Vue の呼び出し側は選ばれた値を `update:modelValue` から読み、`open` を束ねる必要はありません。

ハイライトは第 2 の組で、2 つの形式の本当の違いはここにあります。Vue は `highlightedIndex` をローカルの ref に保ち、パネルが開くときに現在の選択で初期化し、矢印キーとポインタで動かします。Rust のミラーには保持すべきインスタンス単位の状態がないので、インデックスは `highlighted_index` + `on_highlight_change` になります。ホストがそれを保存して渡し返し、行はホストが最後に記録したとおりから `data-highlighted` を描きます。デスクトップのポップアウトでは、行は同じチャネルを通じてポインタのホバーも報告します。

```hikari tsx
import { defineComponent, ref, watch, type VNode } from "vue";
import { HkSelect } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "320px" };
const options = [
  { value: "draft", label: "Draft" },
  { value: "review", label: "In review" },
  { value: "live", label: "Live" },
];

export default defineComponent({
  setup() {
    const stage = ref("live");
    const picked = ref<string[]>([]);
    watch(stage, (value) => picked.value.push(value));

    // The same one-press mount hook: the panel has to be open for the
    // controlled `update:modelValue` to be observable in a still.
    const openOnce = (vnode: VNode) => {
      const root = vnode.el as HTMLElement | null;
      const trigger = root?.querySelector(".hk-select-trigger");
      (trigger as HTMLButtonElement | null)?.click();
    };

    return () => (
      <div style={column}>
        <HkSelect
          label="Stage"
          options={options}
          modelValue={stage.value}
          onUpdate:modelValue={(value: string) => {
            stage.value = value;
          }}
          onVnodeMounted={openOnce}
        />
        <p>Picked so far: {picked.value.length === 0 ? "none" : picked.value.join(" → ")}</p>
      </div>
    );
  },
});
```

```hikari rust
// The three controlled values the field reports back: the open flag, the
// highlighted row and the chosen value. Each callback owns its own handle,
// so every one is cloned before it moves into the closure.
let stage_open = use_signal(|| false);
let stage_highlight = use_signal(|| 1_i32);
let stage_value = use_signal(|| "live".to_string());
let open_sink = stage_open.clone();
let open_close_sink = stage_open.clone();
let highlight_sink = stage_highlight.clone();
let value_sink = stage_value.clone();
rsx! {
    Select {
        label: Some("Stage".to_string()),
        model_value: stage_value.read(),
        open: stage_open.read(),
        highlighted_index: stage_highlight.read(),
        on_open_change: Some(event_handler(move |open: bool| open_sink.set(open))),
        on_highlight_change: Some(event_handler(move |index: i32| highlight_sink.set(index))),
        on_value_change: Some(event_handler(move |value: String| {
            value_sink.set(value);
            open_close_sink.set(false);
        })),
        options: vec![
            SelectOption {
                value: "draft".to_string(),
                label: "Draft".to_string(),
                ..Default::default()
            },
            SelectOption {
                value: "review".to_string(),
                label: "In review".to_string(),
                ..Default::default()
            },
            SelectOption {
                value: "live".to_string(),
                label: "Live".to_string(),
                ..Default::default()
            },
        ],
    }
}
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `label` | `String` | `undefined` | — |
| `panelTitle` | `String` | `undefined` | — |
| `placeholder` | `String` | `""` | — |
| `error` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `required` | `Boolean` | `false` | — |
| `options` | `Array as PropType<HkSelectOption[]>` | `() => [] as HkSelectOption[]` | — |
| `placement` | `String as PropType<SelectPanelPlacement>` | `"bottom-start"` | — |
| `aboveChrome` | `Boolean` | `false` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:modelValue` | `string` |

### Rust

**プロップ** — `Select`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | Vue: `modelValue`, default `""`. |
| `label` | `Option<String>` | `None` | Visible caption above the trigger (Vue: `label`). |
| `panel_title` | `Option<String>` | `None` | Title for the OPENED surface only (mobile sheet heading, popout a11y name). |
| `placeholder` | `String` | `""` | Shown while the model is empty (Vue default `""`). |
| `error` | `Option<String>` | `None` | Error ink + message line (`data-error` on the trigger). |
| `disabled` | `bool` | `false` | — |
| `required` | `bool` | `false` | Appends the `*` marker to the caption (Vue: `required`). |
| `options` | `Vec<SelectOption>` | `[]` | The option model. |
| `placement` | `SelectPanelPlacement` | `SelectPanelPlacement::BottomStart` | Desktop-popout placement (Vue default `"bottom-start"`). |
| `open` | `bool` | `false` | Panel visibility (Vue: the local `isOpen`). |
| `highlighted_index` | `i32` | `-1` | Keyboard/pointer highlight index; `-1` means "none" (Vue: the local `highlightedIndex`). |
| `sheet_on_mobile` | `bool` | `true` | Dock as a bottom sheet below 768px (Vue panel default: `true`). |
| `offset` | `f64` | `4.0` | Gap between the trigger and the popout, in px (Vue panel default 4). |
| `match_anchor_width` | `bool` | `true` | Tie the popout's minimum width to the trigger (Vue panel default true). |
| `anchor` | `Option<SelectAnchorRect>` | `None` | The trigger rect to anchor against. |
| `max_height` | `Option<String>` | `None` | Cap for the DESKTOP POPOUT, as any CSS length (Vue panel `maxHeight`, published through `--hk-select-panel-max-height` on the popout only). |
| `class` | `String` | `""` | — |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: `update:open`). |
| `on_value_change` | `Option<EventHandler<String>>` | `None` | Fires with the chosen option value (Vue: `update:modelValue`). |
| `on_highlight_change` | `Option<EventHandler<i32>>` | `None` | Fires with the desired highlight index (the Rust-side stand-in for Vue's local `highlightedIndex` writes). |
| `native` | `bool` | `false` | Render a native `<select>` instead of the mirrored trigger and popout: the platform's own menu, keyboard and mobile picker, one `<option>` per option, and none of the sheet's classes — `class` and `attrs` land on the element. |
| `attrs` | `Vec<(String, String)>` | `[]` | Attributes set on the native `<select>` by name — `name`, `title`, `data-*`, `aria-*`, test hooks. |

<!-- api:end -->

## アクセシビリティ

- トリガーは本物の `<button type="button">` です。Enter と Space がフィールドを開き、矢印キーがハイライトを進め、Enter がハイライトされた行を確定します。無効な行は確定を黙って拒否します。
- Escape は開いているパネルを閉じ、伝播を止めるので、1 回の押下でドロップダウンとそれが入っているダイアログの両方が閉じることはありません。閉じたフィールドは Escape をホストへ通します。
- `required` は `aria-required` 属性ではなく、キャプション上の `*` の印として描かれます。支援技術が聞く必要があるなら、周囲の文面でも要件を伝えてください。
- キャプションはどちらの形式でも `for` を持たないただの `<label>` で、トリガーは `aria-labelledby` を運びません。フィールドの名前は短く保ち、フィールド自身のキャプションが行ヘッダーにあるときは面のタイトル（`panelTitle`）でそれを繰り返してください。
- 開いた面は `panelTitle`（または `label`）からの `aria-label` を運びます。モバイルのシートは `aria-modal` を持つ `role="dialog"` なので、スクリーンリーダーはトリガーの状態ではなくリストを読み上げます。
- 行はネイティブのコントロールではありません。その状態は、選択のアフォーダンスではなく、渡したラベルを通じて読み上げさせてください。

## 関連コンポーネント

- [HkRadio](./radio.md) — 短いリストからの 1 つの選択。すべてのオプションが見えます。
- [HkCheckbox](./checkbox.md) — 面を必要としない複数の選択。
- [HkSwitch](./switch.md) — 場所を取らないオン / オフの状態。
- [HkSlider](./slider.md) — 連続したトラックに沿った値。
- [HkSearchInput](./search-input.md) — 入力に従ってリストを絞り込むフィールド。
- [HkFormField](./form-field.md) — キャプション、コントロール、そのメッセージ行の共有のラッパー。
