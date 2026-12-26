---
title: ポップアップセレクト
icon: square-chevron-down
component:
  layer: layer2
  group: popovers
  order: 170
  vue: HkPopupSelect
  rust: PopupSelect
---

# PopupSelect

`HkPopupSelect` は制御されたセレクターです。フィールドの形をしたトリガーと、アンカー付きのリストのポップアウト、スマートフォンではボトムシートからなります。素の `<select>` では大きすぎると読める密な行、つまりフィルター条件の値、ツールバーの単位、テーブルセルの所有者などのために存在し、このグループでサーフェスではなく*完全なコントロール*である最小のコンポーネントです。

- ネイティブの `<select>` が行の構造（2 行目の説明、チェックのマーカー、スクロールの上限）を運べない場所で、周囲の行がすでにフィールドを名指している場所（`hideLabel`）に使います。普通のフォームフィールドには [Select](./select.md)、内容が値のリストではないパネルには [Popover](./popover.md) を使ってください。
- **これはこのグループの残りを消費します。** Vue ではレイヤーに `HkPopover` を（`placement="bottom"`、`offset: 4`、`backdrop: false`、`sheetOnMobile`、シートのタイトルにはフィールドのラベル）、スクロールするビューポートに `HkScrollContainer` を描画します。Rust ではまさにそれらのプロップでミラーされた `Popover` をマウントします（アンカー付きの形状はそのミラーを通じて `feedback::popover::popover_position_style` から来ます）。そのためこのページのサーフェスの振る舞いは [Popover](./popover.md) のもので、フィールドの振る舞いは自身のものです。
- リストの行は [SelectPanel](./select-panel.md) と同じ `data-highlighted` / `data-select-index` / `data-checked` の文法を運びます。2 つのコンポーネントは兄弟であり、互いのレイヤーではありません。

## インポート

```tsx
import { HkPopupSelect } from "@celestia-island/hikari";
import type { HkPopupSelectOption } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PopupSelect, PopupSelectOption, PopupSelectSize, PopupSelectRow,
                                   // popup_select_display_label, popup_select_trigger_value,
                                   // popup_select_rows, popup_select_open_highlight,
                                   // popup_select_key_action, popup_select_viewport_style,
                                   // popup_select_trigger_classes
use hikari_components::prelude::*; // PopupSelectProps, PopoverAnchorRect, rsx!, VNode, EventHandler
```

Rust の形は `PopupSelect(PopupSelectProps { … })` です。Vue は `options` プロップに加えて `HkPopupSelectOption` の既定スロットを取りますが、Rust のミラーは `options` だけを描画します。そのスロットのカスタム行は毎レンダーで `HkPopupSelectSlot` スコープを受け取ります——`select(value)` は値を送出して閉じ、`close()` は閉じるだけ、`highlight(i)` と `active(i)` はキーボードカーソルを動かして描きます——既定の行と同じ配線です。アンカーは `PopoverAnchorRect` で（Vue は自分の `triggerRef` を計測します）、再利用する `Popover` へそのまま渡されます。上下矢印は `options.length` でカーソルを循環させるため、スロットが `options` を超えて追加した行はポインタでのみ到達できます。スクロール位置合わせは行の `data-select-index` をキーにします。

## トリガー：何を言うか、どう進むか

トリガーのテキストは、モデルが空ならプレースホルダー、そうでなければ一致する選択肢のラベル、それもなければ生の値です。`popup_select_display_label` はそのフォールバックの連鎖のエクスポートされた表明で、`popup_select_trigger_value` が最後のガード（解決されたラベルが空なら再びプレースホルダーに戻る）を加えます。シェブロンは `md` で 16px、`sm` で 14px で、`data-state` は `open` / `closed` を報告します。

キーを純粋な `popup_select_key_action(key, open)` として表し直すと次のようになります。

- `Enter` / Space — 切り替えます。
- **閉じている**間の `ArrowDown` / `ArrowUp` — 開き（Vue はその後、ウォッチャーを通じてモデルからカーソルを仕込み直します。`popup_select_open_highlight` がその仕込みです）。
- **開いている**間の `ArrowDown` / `ArrowUp` — カーソルを折り返しながら進めます。
- 開いている間の `Escape` — 閉じて**消費する**ので、このセレクターをホストするサーフェスは自分の Escape を保てます。閉じている間はバブルを続ける静かな no-op です。

```hikari tsx
import { HkPopupSelect } from "@celestia-island/hikari";
import type { HkPopupSelectOption } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "320px", paddingTop: "8px" };
const options: HkPopupSelectOption[] = [
  { value: "inbox", label: "Inbox" },
  { value: "archive", label: "Archive", description: "Read later, no notifications" },
];
const value = ref("inbox");

export default () => (
  <div style={frame}>
    <HkPopupSelect
      label="Mailbox"
      placeholder="Pick a mailbox"
      options={options}
      modelValue={value.value}
      onUpdate:modelValue={(next: string) => { value.value = next; }}
    />
    <p>{`Selected: ${value.value}`}</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;width:320px;padding-top:8px",
        PopupSelect {
            label: Some("Mailbox".to_string()),
            placeholder: "Pick a mailbox".to_string(),
            options: vec![
                PopupSelectOption {
                    value: "inbox".to_string(),
                    label: "Inbox".to_string(),
                    description: None,
                },
                PopupSelectOption {
                    value: "archive".to_string(),
                    label: "Archive".to_string(),
                    description: Some("Read later, no notifications".to_string()),
                },
            ],
            model_value: "inbox".to_string(),
        }
    }
}
```

どちらのカードも**閉じた**コントロールを示します。`div.hk-popup-select-wrapper` → `label.hk-popup-select-label` → `span.hk-popup-select-value` が「Inbox」を読み、シェブロンを伴う `button.hk-popup-select-trigger[data-state="closed"]` です。これは Rust の例の制限ではありません。正直な既定で、誰かが開くまで `open` はどちらの側でも `false` だからです。TSX のカードはライブです。押し、矢印で進み、行を選びます。Rust のカードはプロップが述べるフレームを描き、選ばれた値を `on_value_change` で報告します。

> **出どころの欠落（Rust）。** 再利用される `Popover` に Teleport がないので、レイヤーは `anchor` から導かれたインラインの `position: fixed` の形状でその場に描かれます。Rust の `PopupSelect` には（下の 2 つ目の例がそうするように）明示的な `anchor` を与えてください。そうしなければポップオーバーはスタイルシートの既定のボックスにフォールバックします。静的描画では `data-hk-outside` の盾の属性は存在しません（待ち受けるページがないからです）。これは想定どおりで、壊れているのではありません。

## 開いたフレームと行の構造

`description` を持つ選択肢は 2 行の本体（`span.hk-popup-select-item-body` → `-label` + `-desc`）に育ち、持たない選択肢は**まったく**素の行（素のラベルのスパン、ラッパーなし、光学的なずれなし）を保ちます。この非対称は上流で意図されています（R2 の契約です）。説明のある構造が、説明すべきものを何も持たない行に漏れてはいけません。

`open`、`highlighted_index`、`anchor` は Rust 側では制御されます（`on_open_change` / `on_highlight_change` の書き込み手）。クレートが何も保存しないからです。Vue は 3 つともローカルに保ち、モジュールレベルの `activePopupId` のシングルトンを通じてインスタンスを連携させ、同時に開くポップアップは 1 つだけにします。

```hikari tsx
import { HkPopupSelect } from "@celestia-island/hikari";
import type { HkPopupSelectOption } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "320px", height: "260px", paddingTop: "8px" };
const options: HkPopupSelectOption[] = [
  { value: "inbox", label: "Inbox" },
  { value: "archive", label: "Archive", description: "Read later, no notifications" },
  { value: "trash", label: "Trash" },
];
const value = ref("inbox");

export default () => (
  <div style={frame}>
    <HkPopupSelect
      label="Mailbox"
      placeholder="Pick a mailbox"
      size="sm"
      options={options}
      modelValue={value.value}
      onUpdate:modelValue={(next: string) => { value.value = next; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:320px;height:260px;padding-top:8px",
        PopupSelect {
            label: Some("Mailbox".to_string()),
            placeholder: "Pick a mailbox".to_string(),
            size: PopupSelectSize::Sm,
            options: vec![
                PopupSelectOption {
                    value: "inbox".to_string(),
                    label: "Inbox".to_string(),
                    description: None,
                },
                PopupSelectOption {
                    value: "archive".to_string(),
                    label: "Archive".to_string(),
                    description: Some("Read later, no notifications".to_string()),
                },
                PopupSelectOption {
                    value: "trash".to_string(),
                    label: "Trash".to_string(),
                    description: None,
                },
            ],
            model_value: "inbox".to_string(),
            open: true,
            highlighted_index: 1,
            anchor: Some(PopoverAnchorRect { x: 0.0, y: 8.0, width: 320.0, height: 32.0 }),
            on_open_change: Some(event_handler(move |_open: bool| {})),
            on_value_change: Some(event_handler(move |_value: String| {})),
        }
    }
}
```

Rust のカードはプロップとして書かれた**開いた**フレームです。`open: true`、カーソルは 1 行目、そしてアンカーの矩形です。スナップショットはトリガーを押せないからです。描くのは再利用されたポップオーバーのレイヤー（`div[data-hk-popout-layer]` → `div.hk-popover-panel.hk-popover-bottom.hii-dropdown-content.hk-popup-select-content`）で、内側に `div.hk-popup-select-viewport`、選択肢ごとに 1 つの `div.hk-popup-select-item`、2 つ目に `data-highlighted`、1 つ目に `data-checked` が付きます。TSX のカードは閉じた状態で始まります。押せば同じレイヤーを本物で見られ、2 行の行と素の行が並んで現れます。

`[D]` **インスタンスをまたぐシングルトンはありません。** Vue の `activePopupId` は 1 つが開くと他に開いているポップアップをすべて閉じます。Rust のミラーは何も保存しないので、「同時に 1 つだけ開く」が欲しいホストは共有の開いている id を自分の状態に保ち、他を閉じて描画します。

`[D]` **`scrollIntoView` はありません。** Vue は `[data-select-index="…"]` を問い合わせてカーソルを表示内へスクロールしますが、ミラーは同じ `data-select-index` のフックを出すのでホストはできますが、カーソル自身は動くだけです。

`[D]` **`HkScrollContainer` はありません。** そのコンポーネントに Rust のミラーがないので、`.hk-popup-select-viewport` はコンテナの 2 つの仕事をインラインに書いて直接描画されます（`popup_select_viewport_style()` はフレックスの列、`--space-2` の間隔とインセット、そしてパネル自身の 240px の上限が切り取るのではなくスクロールするように `overflow-y: auto` です）。オーバーレイスクロールバーの外枠も同じ規則で存在しません。

## サイズ、ラベル、エラー、キャプションなしの形

`size` は密度の段階です。`md` はフォームフィールドの標準（2.5rem のトリガー）、`sm` は密な行のためのコンパクトなもの（2rem）で、`DatePicker` や `Input` が持つのと同じ分かれ方です。`error` はトリガーを色付けし（`data-error` がメッセージの文字列をそのまま保ちます）、コントロールの下に `p.hk-popup-select-error` の行を描画します。`required` はキャプションの内側に `*` のマーカーを追加します。

`hideLabel` はキャプションを抑止しつつ `label` を**セマンティック**に保ちます。トリガーがそれを `aria-label` として取り、シートがそれを見出しとして保ちます。これは [FilterPanel](./filter-panel.md) の `[field | operator | value]` のグリッドが必要とする形です。フィールドはすでに行の中で名指されているので、コントロールの上の 2 つ目のキャプションは重複として読まれます。

```hikari tsx
import { HkPopupSelect } from "@celestia-island/hikari";
import type { HkPopupSelectOption } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "320px" };
const options: HkPopupSelectOption[] = [
  { value: "owner", label: "Owner" },
  { value: "team", label: "Team" },
];
const value = ref("");

export default () => (
  <div style={frame}>
    <HkPopupSelect
      label="Scope"
      placeholder="Pick a scope"
      required
      hideLabel
      error="Pick a scope before saving."
      options={options}
      modelValue={value.value}
      onUpdate:modelValue={(next: string) => { value.value = next; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;width:320px",
        PopupSelect {
            label: Some("Scope".to_string()),
            placeholder: "Pick a scope".to_string(),
            required: true,
            hide_label: true,
            error: Some("Pick a scope before saving.".to_string()),
            options: vec![
                PopupSelectOption {
                    value: "owner".to_string(),
                    label: "Owner".to_string(),
                    description: None,
                },
                PopupSelectOption {
                    value: "team".to_string(),
                    label: "Team".to_string(),
                    description: None,
                },
            ],
            model_value: String::new(),
        }
    }
}
```

どちらのカードもキャプションなしでエラーのあるコントロールを描画します。`label.hk-popup-select-label` はなく、代わりにトリガーに `aria-label="Scope"`、さらに `data-error="Pick a scope before saving."`、そして下にメッセージの行です。`hideLabel` が付いたときに `required` が何をするかに注意してください。`*` はキャプションの内側にあるので、マークすべきキャプションがありません。この形ではどちらの側でも `required` のフラグに**目に見える効果はありません**。この形で「必須」を述べる必要があるなら、プレースホルダーかエラーのテキストで述べてください。

`[D]` **sm の段階より下ではトリガーのマークアップが異なります。** Vue は `md` で `class={["hk-popup-select-trigger", ""]}`（空の配列の要素）を描画し、Rust のミラーは空の段階を落とすのでクラスリストが二重の空白を直列化することはありません。見た目のことですが、2 つのツリーの厳密な `class="…"` の文字列比較は、どの `md` のセレクターでも異なることになります。

`[D]` **無効の属性の直列化が異なります。** Vue は素の真偽値の `disabled` を描画し、Rust のミラーは `disabled=""` を書きます。どちらも有効な HTML でどちらも `[disabled]` に一致しますが、属性の正確な文字列を問い合わせたり検証したりするホストは食い違いを見ます。`[disabled]` でテストし、`[disabled="true"]` では決してテストしないでください。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `label` | `String` | `undefined` | — |
| `placeholder` | `String` | `""` | — |
| `error` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `required` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |
| `hideLabel` | `Boolean` | `false` | — |
| `options` | `Array as PropType<HkPopupSelectOption[]>` | `undefined` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:modelValue` | `string` |

### Rust

**プロップ** — `PopupSelect`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | Vue: `modelValue`, default `""`. |
| `label` | `Option<String>` | `None` | The caption above the control (Vue: `label`). |
| `placeholder` | `String` | `""` | Shown while the model is empty (Vue default `""`). |
| `error` | `Option<String>` | `None` | Error ink + message line (`data-error` on the trigger). |
| `disabled` | `bool` | `false` | — |
| `required` | `bool` | `false` | Appends the `*` marker to the caption (Vue: `required`). |
| `size` | `PopupSelectSize` | `PopupSelectSize::Md` | Control density (Vue default `"md"`). |
| `hide_label` | `bool` | `false` | Suppress the caption while keeping `label` semantic: the trigger takes it as `aria-label` and the sheet keeps it as its heading (Vue: `hideLabel`). |
| `options` | `Vec<PopupSelectOption>` | `[]` | The choice model. |
| `open` | `bool` | `false` | Popup visibility (Vue: the local `isOpen`). |
| `highlighted_index` | `i32` | `-1` | Keyboard/pointer highlight; `-1` means "none" (Vue: the local `highlightedIndex`). |
| `anchor` | `Option<PopoverAnchorRect>` | `None` | The trigger rect the popout anchors against — Vue's `triggerRef` (`feedback::popover::anchor_rect_from_element_id` measures one by id). |
| `class` | `String` | `""` | Host class on the wrapper (Vue: attrs fallthrough on the root). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: the local ref's writer). |
| `on_value_change` | `Option<EventHandler<String>>` | `None` | Fires with the chosen option value (Vue: `update:modelValue`). |
| `on_highlight_change` | `Option<EventHandler<i32>>` | `None` | Fires with the desired highlight index. |

<!-- api:end -->

## アクセシビリティ

- トリガーは本物の `button type="button"` です。キャプションが隠されているときは `aria-label={label}` で名付けられるので、`hideLabel` がコントロールの名前を奪うことはありません。隠すときも `label` は設定したままにしてください。
- ポップアップは [Popover](./popover.md) のもので、フィールドのラベルで名付けられた `role="dialog"` のパネルで、スマートフォンではグラバーと ✕ 付きのブロッキングなシートとしてドッキングされます。行自体は `data-*` マーカーを運ぶ素の div です。このコントロールは見た目だけのリストボックスで、`role="listbox"` / `aria-activedescendant` はどちらの側でも出ません。ページが listbox のセマンティクスを必要とするなら、ホストがこのコントロールの周りで供給します。
- 矢印キーは選択ではなく視覚的なカーソルであるハイライトを動かします。値が変わるのは行が押されたときか `Enter` が使われたときだけで、`Escape` は 1 つのレイヤーだけを閉じます。
- `error` はテキストとして、*かつ*トリガーの `data-error` として描画されます。メッセージはどちらの側でも `aria-describedby` や `aria-invalid` に配線されていません。検証の失敗をアナウンスしなければならないなら、周囲のフォームフィールドがそれを運ぶ必要があります。
- `required` は視覚的なものです。トリガーに `aria-required` はなく、`hideLabel` の形ではマーカーがまったく描画されません。
- `disabled` のトリガーはクリックでもどのキーでも開きません（`popup_select_key_action` は無効でないときにだけ参照されます）。ただしキャプションは依然として描画されるので、無効なフィールドも名前を保ちます。

## 関連コンポーネント

- [Popover](./popover.md) — このコントロールがマウントするレイヤーです。
- [SelectPanel](./select-panel.md) — 値のリストではなく独自の内容のための、もう 1 つのドロップダウンのサーフェスです。
- [Select](./select.md) — ネイティブ風のコントロールで足りるときの標準のフィールドです。
- [FilterPanel](./filter-panel.md) — `hideLabel` が想定された行のグリッドです。
