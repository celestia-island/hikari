---
title: Card カード
icon: rectangle-vertical
component:
  layer: layer1
  group: data-display
  order: 30
  vue: HkCard
  rust: Card
---

# Card

`HkCard` は標準のサーフェスです。関連する内容を任意のヘッダーと任意のフッターの下にまとめる、枠あり・ブラー背景のパネルです。ライブラリのコンテナ余白トークンを所有し、`scrollable` のときは本体がこのカード唯一のスクロール領域になるので、ホストが自前のスクロール層を入れ子にすることはありません。

- 行にラベルを添える短い状態行や件数は、カードではなく [Badge](./badge.md) です。
- 最初の項目を誘う空のサーフェス（破線の「もう 1 つ追加」）はカードではなくタイルです。
- カードは見た目だけの部品です。面全体に付けるクリックハンドラはホストのもので、このページのインタラクションの節を参照してください。

## インポート

```tsx
import { HkCard } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Card, HkPad
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, MouseEvent
```

Rust 形式は通常の関数 `Card(CardProps { … })` です。`rsx!` の中ではどのプロップも省略でき、省略したプロップはデフォルト値を取り、コンポーネントの子が本体スロットを埋めます。

## ヘッダー、本体、フッター

`title` はヘッダーの中に `h3.hk-card-title` を描画します。`#header` スロットはそのヘッダーの中身を丸ごと置き換え、`title` より優先されます。デフォルトスロットが本体です。`#footer` スロットは渡したときだけ描画され、自前の上枠で区切られます。

```hikari tsx
import { HkCard } from "@celestia-island/hikari";
import { HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkCard
      title="Deployment"
      v-slots={{
        default: () => <p>The last release went out twelve minutes ago.</p>,
        footer: () => <HkButton size="sm" variant="secondary">View log</HkButton>,
      }}
    />
    <HkCard
      v-slots={{
        header: () => <strong>Custom header</strong>,
        default: () => <p>The header slot replaces the title entirely.</p>,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        Card {
            title: Some("Deployment".to_string()),
            footer: Some(rsx! { p { "View log" } }),
            p { "The last release went out twelve minutes ago." }
        }
        Card {
            header: Some(rsx! { strong { "Custom header" } }),
            p { "The header slot replaces the title entirely." }
        }
    }
}
```

## 余白

本体の内側余白は共有の `--hk-pad` トークンを読み、デフォルトはカードが従来から使ってきた 16px です。`padding` プロップは `none` / `xs` / `sm` / `md` / `lg` の各段階をそのトークンに対応させ、`padded={false}` は内側余白を丸ごと落とします（`hk-card-body-unpadded` クラス）。`padded` が false でも明示した `padding` は効きます。余白なしの規則も同じトークンを読み、そのフォールバックが `0` だからです。

Rust ミラーも同じ段階を `Option<HkPad>` として受け取ります。`None` は従来の見た目を保ち、Vue でプロップを省略したときと同じです。`HkPad` はプレリュードではなくクレートの `utils` モジュールにあるので、例では `hikari_components::utils::HkPad` と綴っています。

```hikari tsx
import { HkCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkCard title="Default inset">
      <p>The body sits on its own padding.</p>
    </HkCard>
    <HkCard title="No inset" padded={false}>
      <p>Content runs edge to edge.</p>
    </HkCard>
    <HkCard title="Wide inset" padding="lg">
      <p>Roomy content.</p>
    </HkCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        Card { title: Some("Default inset".to_string()),
            p { "The body sits on its own padding." }
        }
        Card {
            title: Some("No inset".to_string()),
            padded: false,
            p { "Content runs edge to edge." }
        }
        Card {
            title: Some("Wide inset".to_string()),
            padding: Some(hikari_components::utils::HkPad::Lg),
            p { "Roomy content." }
        }
    }
}
```

## スクロールする本体とホバー

`scrollable` を付けるとカードは縦並びの列になります。ヘッダーとフッターは自然な高さのまま、本体が残りを埋めてスクロールし、内容の余白はスクロール領域の内側へ移るので、スクロールバーがカードの端に張り付きます。カードはその文脈から高さを受け取る必要があります（グリッドでの伸長、max-height、あるいはフレックスの親）。さもなければスクロールする余地がありません。Rust ミラーではその箱がラッパーでなければなりません。`CardProps` に `style` フィールドがないので、カード自身は高さを描画せず、例では周囲の `div` に高さを与えています。

`hoverable` はポインターカーソルと枠の強調を加えます。枠は明るくなり、押している間はさらに明るくなり、フォーカス可能なときはカードが目に見えるフォーカスリングを持ちます。変形は伴わないので、ホバーが隣の要素を押しのけることはありません。

```hikari tsx
import { HkCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };
const body: CSSProperties = { maxHeight: "120px" };

export default () => (
  <div style={column}>
    <HkCard title="Scrollable" scrollable style={body}>
      <p>Line one.</p>
      <p>Line two.</p>
      <p>Line three.</p>
      <p>Line four.</p>
      <p>Line five.</p>
      <p>Line six.</p>
    </HkCard>
    <HkCard title="Hoverable" hoverable>
      <p>Hover or focus it to see the border emphasis.</p>
    </HkCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        div { style: "max-height:120px",
            Card { title: Some("Scrollable".to_string()), scrollable: true,
                p { "Line one." }
                p { "Line two." }
                p { "Line three." }
                p { "Line four." }
                p { "Line five." }
                p { "Line six." }
            }
        }
        Card { title: Some("Hoverable".to_string()), hoverable: true,
            p { "Hover or focus it to see the border emphasis." }
        }
    }
}
```

## インタラクション

カードは面のどこを押しても `click` を発火します。ホバー可能なカードを面全体のターゲットとして振る舞わせるのはこの仕組みです。このハンドラはフォーカス可能性については何も語らず、コンポーネントは `tabindex` プロップを取りません。属性はルートの `<div>` へ流れますが、Vue の JSX 型はコンポーネントが宣言したプロップしか受け付けないので、カードをタブ順に入れる可搬な方法はラッパー要素です。`hoverable` のスタイルはその契約の見た目の半分です。

Rust ミラーは同じ押下を `onclick` で報告します。スナップショットはイベントハンドラを決して実行しないので、インタラクティブなのは下の Vue の例だけです。

```hikari tsx
import { ref } from "vue";
import { HkCard } from "@celestia-island/hikari";

export default () => {
  const opens = ref(0);
  return (
    <div
      role="button"
      tabindex="0"
      onKeydown={(event: KeyboardEvent) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          opens.value += 1;
        }
      }}
    >
      <HkCard
        title="Open me"
        hoverable
        onClick={() => {
          opens.value += 1;
        }}
      >
        <p>
          Opened {opens.value} {opens.value === 1 ? "time" : "times"}.
        </p>
      </HkCard>
    </div>
  );
};
```

```hikari rust
rsx! {
    Card {
        title: Some("Open me".to_string()),
        hoverable: true,
        onclick: Some(EventHandler::new(|_event: MouseEvent| {})),
        p { "A press on any part of the card reaches this handler." }
    }
}
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `title` | `String` | `undefined` | — |
| `hoverable` | `Boolean` | `false` | — |
| `padded` | `Boolean` | `true` | — |
| `padding` | `String as PropType<HkPad>` | `undefined` | — |
| `scrollable` | `Boolean` | `false` | — |
| `class` | `String` | `""` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `click` | `MouseEvent` |

### Rust

**プロップ** — `Card`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `title` | `Option<String>` | `None` | Header title (`h3.hk-card-title`). |
| `hoverable` | `bool` | `false` | Hover lift (`hk-card-hoverable`). |
| `padded` | `bool` | `true` | Body padding (Vue default true; false emits `hk-card-body-unpadded`). |
| `padding` | `Option<HkPad>` | `None` | Shared container-padding override (`--hk-pad`; see `utils::pad`). |
| `scrollable` | `bool` | `false` | Turn the body into a scroll region (`hk-card-scrollable`). |
| `class` | `String` | `""` | — |
| `header` | `Option<Element>` | `None` | Header slot content (wins over `title`). |
| `footer` | `Option<Element>` | `None` | Footer slot content. |
| `children` | `Element` | `(empty)` | — |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | Fired on a click anywhere on the card. |

<!-- api:end -->

## アクセシビリティ

- カードはただの `<div>` です。ランドマークロールもアクセシブル名もありません。`title` は本物の `h3` なので見出しのアウトラインには入ります。ページ自身の見出しに対して段階を妥当に保ち、カードのキャプションを見出しにしたくないときは `#header` スロットを使ってください。
- `hoverable` のカードはクリックできそうに見えるので、キーボードからも操作できなければなりません。カードは `tabindex` プロップを宣言していないので、可搬な形はフォーカス可能なラッパー（`role="button"` と `tabindex="0"` に Enter と Space の処理を添えたもの）でカードを包むか、実際のアクション用のボタンをカードの中に置くことです。フォーカス可能なカードにフォーカスリングは用意されますが、キー入力の処理はありません。
- スクロールする本体がスクロールコンテナです。キーボード利用者が届くのは本体がフォーカス可能なときだけなので、ポインターなしでスクロールさせる必要がある中身には `tabindex="0"` を付けてください。

## 関連コンポーネント

- [Badge](./badge.md) — カードのヘッダーによく置かれる、トーン付きの小さなラベル。
- [Tag](./tag.md) — カード内のフィルターや選択に使う、外せるチップ。
- [HkAvatar](./avatar.md) — カードの持ち主の行に置く身元チップ。
