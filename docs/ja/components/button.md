---
title: Button ボタン
icon: rectangle-horizontal
component:
  layer: layer1
  group: buttons
  order: 10
  vue: HkButton
  rust: Button
---

# Button

`HkButton` はデザインシステムの正準ボタンです。ネイティブの `<button>` 要素に、5 つのセマンティックバリアント、4 段階のサイズ、任意の先頭または末尾グリフ、キーボードショートカットのチップ、ビジー状態、アクセシブル名を備えます。フォームの送信、ダイアログのフッター、ツールバーのコマンドなど、ユーザーがアクションを起こす場面ではいつでもこれを使ってください。

- 密なクローム行でアイコンだけのトリガーが要るなら [HkIconButton](./icon-button.md) を使ってください。同じファミリーの正方形版です。
- ページに 1 つだけのフローティングの主アクションなら [HkFab](./fab.md) を使ってください。
- 「もう 1 つ追加」を示す破線のアフォーダンスなら [HkAddTile](./add-tile.md) を使ってください。

## インポート

```tsx
import { HkButton } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Button, ButtonVariant, ButtonSize
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

Rust 形式は通常の関数 `Button(ButtonProps { … })` です。`rsx!` の中ではどのプロップも省略でき、省略したプロップはデフォルト値を取ります。コンポーネントの子はデフォルトスロットを埋めます。以下の例では、このページで示したインポートを省略しています。

## バリアント

バリアントがインクと塗りを決めます。`primary`（デフォルト）は面上の 1 つの主アクションに、`secondary` は主アクションに同伴するアクションに、`outline` はより静かな枠付きアクションに、`ghost` は他のコンテンツの内側に置かれるアクションに、`danger` は破壊的なアクションに使います。

```hikari tsx
import { HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkButton variant="primary">Primary</HkButton>
    <HkButton variant="secondary">Secondary</HkButton>
    <HkButton variant="outline">Outline</HkButton>
    <HkButton variant="ghost">Ghost</HkButton>
    <HkButton variant="danger">Danger</HkButton>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;flex-wrap:wrap",
        Button { variant: ButtonVariant::Primary, "Primary" }
        Button { variant: ButtonVariant::Secondary, "Secondary" }
        Button { variant: ButtonVariant::Outline, "Outline" }
        Button { variant: ButtonVariant::Ghost, "Ghost" }
        Button { variant: ButtonVariant::Danger, "Danger" }
    }
}
```

## サイズ

`xs` / `sm` / `md` / `lg` の 4 段階で、`md` がデフォルトです。段階がパディング、最小高さ、フォントサイズを決め、グリフはどの段階でも 16px のままです。

```hikari tsx
import { HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkButton size="xs">Extra small</HkButton>
    <HkButton size="sm">Small</HkButton>
    <HkButton size="md">Medium</HkButton>
    <HkButton size="lg">Large</HkButton>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;flex-wrap:wrap",
        Button { size: ButtonSize::Xs, "Extra small" }
        Button { size: ButtonSize::Sm, "Small" }
        Button { size: ButtonSize::Md, "Medium" }
        Button { size: ButtonSize::Lg, "Large" }
    }
}
```

## グリフ、ラベル、ショートカット

`icon` と `suffix` はキャプションの前後に 16px のグリフを置き、`shortcut` は末尾に `kbd` チップを描画します。グリフを持ちテキストを持たないボタンは、アイコンボタンと同じ正方形に折りたたまれます。キャプションにアクセシブル名の役目も兼ねさせたいときは、デフォルトスロットの代わりに `label` を渡してください。`collapseLabel` を使うときはこれが必須で、これは表示上のラベルが消えるブレークポイントです。

Vue 形式では `icon` と `suffix` はレジストリ名です（`"Plus"` のような lucide のエクスポート名）。Rust 形式では要素スロットなので、例ではクレート自身の `Icon` を渡しています。

```hikari tsx
import { HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkButton icon="Plus" label="New document" />
    <HkButton label="Continue" suffix="ArrowRight" />
    <HkButton shortcut="Ctrl+K" label="Search" />
    <HkButton icon="Check" label="Done" variant="outline" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;flex-wrap:wrap",
        Button {
            icon: Some(rsx! { Icon { icon: MdiIcon::Plus, size: 16 } }),
            label: Some("New document".to_string()),
        }
        Button {
            label: Some("Continue".to_string()),
            suffix: Some(rsx! { Icon { icon: MdiIcon::ArrowRight, size: 16 } }),
        }
        Button { shortcut: Some("Ctrl+K".to_string()), label: Some("Search".to_string()) }
        Button {
            variant: ButtonVariant::Outline,
            icon: Some(rsx! { Icon { icon: MdiIcon::Check, size: 16 } }),
            label: Some("Done".to_string()),
        }
    }
}
```

## 状態

`loading` はグリフをリングに置き換え、`aria-busy` を設定し、マウントしたままボタンを無効化します。`disabled` はネイティブの無効状態です。`block` はボタンをコンテナの全幅に広げます。

```hikari tsx
import { HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };
const full: CSSProperties = { width: "100%" };

export default () => (
  <div style={row}>
    <HkButton loading label="Saving" />
    <HkButton disabled label="Disabled" />
    <HkButton variant="outline" disabled label="Unavailable" />
    <div style={full}>
      <HkButton block label="Full width" />
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;flex-wrap:wrap",
        Button { loading: true, label: Some("Saving".to_string()) }
        Button { disabled: true, label: Some("Disabled".to_string()) }
        Button { variant: ButtonVariant::Outline, disabled: true, label: Some("Unavailable".to_string()) }
        div { style: "width:100%",
            Button { block: true, label: Some("Full width".to_string()) }
        }
    }
}
```

## インタラクション

`click` イベントはネイティブの `MouseEvent` を運びます。例は押下回数を数えます。Rust 形式にはここにスナップショットがありません。スナップショットは静止画で、イベントハンドラーを実行することは決してないからです。同じイベントを受け取る Rust のプロップは `onclick` です。

```hikari tsx
import { ref } from "vue";
import { HkButton } from "@celestia-island/hikari";

export default () => {
  const count = ref(0);
  return (
    <HkButton
      onClick={() => {
        count.value += 1;
      }}
    >
      Clicked {count.value} {count.value === 1 ? "time" : "times"}
    </HkButton>
  );
};
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `variant` | `String as PropType<ButtonVariant>` | `"primary"` | — |
| `size` | `String as PropType<ButtonSize>` | `"md"` | — |
| `loading` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `block` | `Boolean` | `false` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `shortcut` | `String` | `undefined` | — |
| `icon` | `String` | `undefined` | — |
| `suffix` | `String` | `undefined` | — |
| `label` | `String` | `undefined` | — |
| `collapseLabel` | `String as PropType<ButtonLabelCollapse>` | `undefined` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `click` | `MouseEvent` |

### Rust

**プロップ** — `Button`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `variant` | `ButtonVariant` | `ButtonVariant::Primary` | Semantic variant (`hk-btn-{variant}`); also the ink/fill pair. |
| `size` | `ButtonSize` | `ButtonSize::Md` | Size step (`hk-btn-{size}`). |
| `loading` | `bool` | `false` | Busy state: renders the SMIL ring, hides the prefix glyph and forces `disabled` (Vue: <code>disabled &#124;&#124; loading</code>) while keeping the button mounted and `aria-busy`. |
| `disabled` | `bool` | `false` | Native `disabled` (plus `loading`, which disables as well). |
| `block` | `bool` | `false` | Full-width presentation (`hk-btn-block`); also suppresses the label-collapse class (a full-width button has nothing to collapse into). |
| `aria_label` | `Option<String>` | `None` | Accessible name override; when unset the `label` text is used (Vue: `ariaLabel ?? label`). |
| `label` | `Option<String>` | `None` | Plain-text label rendered in `.hk-btn-label` after the glyph. |
| `collapse_label` | `Option<ButtonLabelCollapse>` | `None` | Breakpoint below which the label hides and the button collapses to the icon-only square. |
| `shortcut` | `Option<String>` | `None` | Keyboard shortcut hint, rendered as `HKbd` (`size: sm`) in a trailing chip. |
| `icon` | `Option<Element>` | `None` | Prefix glyph slot, rendered inside `.hk-btn-icon` and hidden while `loading` (Vue: the `icon` name prop through `HIcon`; see the file header delta). |
| `suffix` | `Option<Element>` | `None` | Suffix glyph slot, rendered inside `.hk-btn-suffix` (stays visible while loading, like Vue). |
| `children` | `Element` | `(empty)` | Default slot: the button body when no `label` text is given. |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | Click handler (Vue: the `click` emit). |
| `onmouseenter` | `Option<EventHandler<MouseEvent>>` | `None` | Pointer-enter handler on the root `<button>` (Vue: an `onMouseenter` listener reaches the root through the `$attrs` fallthrough). |
| `onmouseleave` | `Option<EventHandler<MouseEvent>>` | `None` | Pointer-leave handler on the root `<button>` (Vue: `onMouseleave` through the fallthrough). |
| `attrs` | `Vec<(String, String)>` | `[]` | Attributes set on the root `<button>` by name, after the component's own: `title`, `id`, `form`, `data-*`, `aria-*`, test hooks (Vue: the `$attrs` fallthrough). |
| `class` | `String` | `""` | Extra class appended after the whole `.hk-btn*` family (Vue merges `attrs.class` last). |
| `style` | `String` | `""` | Host `style` attribute (Vue: <code>attrs.style &#124;&#124; undefined</code> — omitted when empty). |
| `button_type` | `String` | `"button".to_string()` | `type` attribute (Vue: <code>attrs.type &#124;&#124; "button"</code>). |
| `autofocus` | `bool` | `false` | Autofocus attribute (Vue: attrs passthrough). |

<!-- api:end -->

## アクセシビリティ

- ボタンは本物の `<button>` です。フォーカスでき、Enter と Space に反応します。アクセシブル名は `ariaLabel` プロップ、なければ `label` プロップ、なければデフォルトスロットのテキストです。
- アイコンだけのボタンには明示的な `ariaLabel` が必要です。グリフだけでは何も名指しできません。
- `loading` の間、ボタンは `aria-busy="true"` とネイティブの `disabled` 属性を公開するので、支援技術は消えたコントロールではなくビジー状態を読み上げます。
- `collapseLabel` を使うと、ブレークポイントより下で表示上のラベルが消えますが、アクセシブル名は `label` のままです。

## 関連コンポーネント

- [HkIconButton](./icon-button.md) — ファミリーの正方形でアイコンだけのメンバー。
- [HkFab](./fab.md) — フローティングアクションボタン。任意のスピードダイヤル付きです。
- [HkAuthSubmitButton](./auth-submit-button.md) — サインインのチャレンジライフサイクルを実行するブロックボタン。
- [HkSupplementInset](./supplement-inset.md) — ホバーで現れる副次的なコントロールを備えたボタン面。
