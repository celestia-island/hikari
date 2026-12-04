---
title: PersistentToastGroup 永続トーストグループ
icon: messages-square
component:
  layer: layer2
  group: popovers
  order: 210
  vue: HkPersistentToastGroup
  rust: PersistentToastGroup
---

# PersistentToastGroup

`HkPersistentToastGroup` は [PersistentToast](./persistent-toast.md) チップのクロームバーの行です。呼び出し元の順序で最初の `maxVisible` 個の子を描画し、残りを受動的な「+N」カウンターに折りたたみます。独自の状態もタイマーも持たず、各チップが自分の詳細カードと自分の寿命を保ちます。

- バーに 1 つか 2 つのステータスチップ分の余地しかないのに、ページは同時により多くの条件を運べるとき（3 つのタスクの読み込み、複数の上流の障害）に使います。
- あふれのカウンターは**受動的なテキスト**です。ボタンではなく、何も開きません。隠れたチップに到達できてほしいホストは、それらを別の場所（ステータスのポップオーバー、詳細ページ）に置きます。このグループはそれをしません。
- あふれのない 1 つのチップは素の [PersistentToast](./persistent-toast.md) です。このラッパーは、数が予算を超え得るときにだけ居場所を得ます。

## インポート

```tsx
import { HkPersistentToast, HkPersistentToastGroup } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PersistentToastGroup, PersistentToast, PersistentToastTone, use_portal
                                   // PERSISTENT_TOAST_GROUP_MAX_VISIBLE, persistent_toast_group_split
use hikari_components::prelude::*; // PersistentToastGroupProps, rsx!, VNode
```

Vue のコンポーネントは `HPersistentToastGroup` に加えて `HkPersistentToastGroup` としてもエクスポートされています。Rust の形は `PersistentToastGroup(PersistentToastGroupProps { … })` です。

グループの内側で `detail` のカードを運ぶチップは `PortalProvider` の外ではパニックします。カードの開く経路が `use_portal()` を呼び、それがプロバイダーのコンテキストを `expect()` するからです。ここのフェンスはカードなしのチップを示します。インタラクティブなチップにはプロバイダーの祖先を与えてください。実際のホストではプロバイダーをルートに一度マウントする `PortalProvider` をルートに一度マウントするので、実際のコードではその下のどのチップもコンテキストを継承します。そのプロバイダーはここでフェンスに書くべきプロップの構造体を持ちません（[PortalProvider](./portal-provider.md) を参照）。

## 切り出しとカウンター

`maxVisible` の既定は `3` です。分け方は 1 行の計算です。`visible = children.slice(0, Math.max(0, props.maxVisible))`、`extra = children.length - visible.length` で、カウンターは `extra > 0` のときだけ描画されます。予算が `0` ならすべてのチップが隠され、すべてが数えられます。隠れた子は単に隠されるのではなく**アンマウント**されます。ホバーのカードとタイマーは自身の状態で、vnode とともに消えるので、窓に再び入るチップは新しく始まります。

```hikari tsx
import { HkPersistentToast, HkPersistentToastGroup } from "@celestia-island/hikari";

export default () => (
  <HkPersistentToastGroup maxVisible={2}>
    <HkPersistentToast tone="loading" label="Loading stats" />
    <HkPersistentToast tone="warning" label="Upstream fault" />
    <HkPersistentToast tone="info" label="Queued" />
  </HkPersistentToastGroup>
);
```

```hikari rust
rsx! {
    div {
        PersistentToastGroup {
            max_visible: 2,
            items: vec![
                rsx! {
                    PersistentToast { tone: PersistentToastTone::Loading, label: "Loading stats".to_string() }
                },
                rsx! {
                    PersistentToast { tone: PersistentToastTone::Warning, label: "Upstream fault".to_string() }
                },
                rsx! {
                    PersistentToast { tone: PersistentToastTone::Info, label: "Queued".to_string() }
                },
            ],
        }
    }
}
```

3 つのチップ、予算は 2 です。どちらのカードも loading のチップ、warning のチップ、そして **+1** を示します。3 つ目のチップはドキュメントにありません。そのカードは決して開けないので、ホバーするものもありません。

## ミラーが真似できないこと

> **ソースで宣言されている Rust の差。** Vue は既定スロットの vnode を受け取りますが、Rust のコンポーネントにはスロットがないので、チップは `items: Vec<Element>` として届きます。この変更は 2 つの場所で見えます。グループは子に手を伸ばして読んだり書き換えたりできず、空の項目もあふれに**数えられます**（Vue はスライスの前にコメントの vnode をフィルターで除くので、本物のチップだけを渡してください）。「アンマウント」のもう半分（隠れたチップのインスタンスを解体すること）も消えます。ここではスライスが追い出しのすべてだからです。

Rust 側は計算も `persistent_toast_group_split(total, max_visible) -> (usize, usize)` として、既定の予算を `PERSISTENT_TOAST_GROUP_MAX_VISIBLE` としてエクスポートしているので、自分のレイアウトに同じ数字が要るホストは再導出せずに問い合わせられます。Vue の既定値はプロップの宣言からしか読まれません。

```hikari rust
rsx! {
    div {
        PersistentToastGroup {
            max_visible: 3,
            items: vec![
                rsx! {
                    PersistentToast {
                        tone: PersistentToastTone::Loading,
                        label: "Loading stats".to_string(),
                    }
                },
                rsx! {
                    PersistentToast {
                        tone: PersistentToastTone::Loading,
                        label: "Importing events".to_string(),
                    }
                },
            ],
        }
    }
}
```

既定の予算 3 の内側に 2 つのチップがあり、カウンターなしでアイコンとラベルだけです。Rust のカードは Vue のカードが描くのと同じ静止画です。グループは `span.hk-persistent-toast-group` 以外に独自のクロームを加えません。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `maxVisible` | `Number as PropType<number>` | `3` | — |

### Rust

**プロップ** — `PersistentToastGroup`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `max_visible` | `usize` | `3` | How many chips stay visible before the "+N" counter takes over. |
| `items` | `Vec<Element>` | `[]` | The chips, in caller order (Vue: the default slot). |

<!-- api:end -->

## アクセシビリティ

- グループ自体はロールもライブリージョンも運びません。レイアウトの `span` です。各チップが自分の `role="status"` + `aria-live="polite"` を保つので、見えているチップのラベルの変化は依然として 1 回アナウンスされます。
- 「+N」のカウンターは素のテキストで、更新としてアナウンスされ**ません**。チップがあふれへ消えるとカウンターは黙って変わります。数が重要なら、バー自身のテキストかホストが所有するライブリージョンに入れてください。
- チップを隠すとアクセシビリティツリーからも Tab 順からも外れます。視覚的に切り取られるのではなく、アンマウントされるからです。
- グループは Tab の停止点を加えません。内側でフォーカスできるのはインタラクティブなチップ自身だけです。

## 関連コンポーネント

- [PersistentToast](./persistent-toast.md) — この行が並べるチップです。
- [Toast](./toast.md) — ステータスがバーに属さないときの、一時的な隅のスタックです。
- [BlockingToast](./blocking-toast.md) — 答えを待つ問いかけです。
