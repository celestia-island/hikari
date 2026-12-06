---
title: 画面識別
icon: scan-line
component:
  layer: layer3
  group: window-desktop
  order: 690
  vue: HkScreenIdentifyHost
  rust: ScreenIdentifyHost
---

# ScreenIdentifyHost

`HkScreenIdentifyHost` は「この画面はどれか」に答える接着材です。ウィンドウごとに 1 度マウントすれば、アプリのどの部分も、大きな番号付きのカードを数秒間、すべてのものの上にディスプレイの隅で点滅させられます。番号付けも伝送も所有しません。画面同士がどう見つけ合うか、各画面がどの番号を運ぶかはアプリが決め、停留時間、カウントダウン、レイヤー、カードは hikari が所有します。

- ページごと、ルートごとではなく、シェルの外装の隣で 1 度だけマウントしてください。2 つ目のホストは 2 枚目のカードを描画します。
- それが描くカードは `HkScreenIdentifyCard` で、表示に徹しており、呼び出し側がすでにペイロードとレイヤーを所有しているなら直接マウントできます。点滅はこのコンポーネントではなく画面識別のコンテキストを通じてどこからでも起こしてください。
- それが駐まるレイヤーはアンビエント HUD、`AmbientLayer` が所有するのと同じ帯です。隅以外にレイヤーについてホストが選ぶものはありません。

## インポート

```tsx
import {
  HkScreenIdentifyHost,
  HkScreenIdentifyCard,
  useScreenIdentify,
  showScreenIdentify,
  dismissScreenIdentify,
  type ScreenIdentifyPlacement,
} from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // ScreenIdentifyHostProps, ScreenIdentifyCardProps, ScreenIdentifyPlacement
use tairitsu_vdom::VElement;        // wrappers around the component call
```

Vue 側はバレルの中の本物のコンポーネントに、状態の半分の 3 つの部品（リアクティブなアクセスのための `useScreenIdentify`、どのモジュールからでも呼べる命令的な呼び出しのための `showScreenIdentify` / `dismissScreenIdentify`）を加えたものです。Rust 側は種類が異なります。`ScreenIdentifyHost` と `ScreenIdentifyCard` はクレートのルートのコンポーネント（`theme::` のパスは不要です）で、状態の半分は自由関数の集合（`show_screen_identify`、`dismiss_screen_identify`、`use_screen_identify`）で、モジュールのシングルトンではなく `thread_local!` のシグナル裏打ちです。1 つのページは 1 つのウィンドウだからです。

フェンスを書く前に知っておくことの 1 つは、ホストがそのシグナルをレンダーのときに読むので、手を触れていないページは**何も**描画しないということです。静的な例でも、ペイロード付きで `ScreenIdentifyCard` を直接マウントすればカードを示せ、下の 2 つ目のセクションがそうしています。

## 1 度だけマウントすることと、それが繋ぐ 2 つの半分

ホストの仕事のすべてはレンダーの中の 1 行です。状態がアクティブでなければ空の vnode を返し、そうでなければ `AmbientLayer` の中で `ScreenIdentifyCard` を描画します。ポリシーは何も決めません。伝送も番号付けもアプリの規則もありません。

`placement` はカードが駐まる隅です。`bottom-left`（デフォルトの席）、`bottom-right`、`top-left`、`top-right` です。値は*論理的*なので、右から左へ書くロケールでは左右の組が反転し、上下の縁はそのままです。「bottom-left」は読みが始まる隅を意味し、物理的な隅ではありません。`label` はカードに転送されるアクセシブル名の上書きです。未設定にしておけば、カードは番号と任意の画面名から自身のローカライズされた名前を組み立てます。

```hikari rust
fn mounted_host() -> VNode {
    let host = ScreenIdentifyHost(ScreenIdentifyHostProps {
        placement: ScreenIdentifyPlacement::BottomRight,
        label: None,
    });
    tairitsu_vdom::VNode::Fragment(vec![host])
}
rsx! { div { {mounted_host()} } }
```

```hikari tsx
import { HkScreenIdentifyHost } from "@celestia-island/hikari";

export default () => <HkScreenIdentifyHost placement="bottom-right" />;
```

カードが空で描画されるのは、新しいプロセスでは点滅が飛行していないからです。それは壊れた例ではなく正しい静止状態です。契約のすべての腕（アイドル → show → tick → dismiss）は `ScreenIdentifyState` の純粋な関数なので、ホストはブラウザなしで自分の配線を単体テストできます。

## ペイロード：番号、名前、停留時間

リクエストはフリート全体の `number`（Rust 側では文字列です。Vue は数値も文字列も受け取り、どちらも印刷します）、番号の下の行のための任意の安定した `name`、任意の `duration_ms` を運びます。`None` は 3 秒のデフォルトの停留時間を取ります。`Some(0)` は閉じられるまでカードを開いたまま保ちます。カードが点滅ではなく確認のプロンプトであるときにホストが求める、「カウントダウンなし、自分で閉じる」モードです。

停留時間は共有のローリング数字を通じて**整数の秒**で印刷されるので、9 秒を超える値は十の位が切り捨てられます。識別はひと目のためのものであり、整形器は 1 桁の余りを前提にしています。1 つが飛行中にもう 1 つの `show` が来ても古い期限を延長せず、新しいペイロードで点滅を再開し世代のカウンターを進めるので、飛行中のタイマーの連鎖は不一致に気づいて新しいものと争わずに止まります。

**Mount once, then call from anywhere** — `show_screen_identify`
takes a `ScreenIdentifyRequest`:

```rust
use hikari_components::overlay::{
    ScreenIdentifyHost, ScreenIdentifyRequest, show_screen_identify,
};
use hikari_components::prelude::*;

// Mount once per window: the host paints whatever the singleton holds.
rsx! {
    ScreenIdentifyHost {}
    // …the app
}

// from anywhere (a tray button, a board node, a shortcut):
show_screen_identify(
    ScreenIdentifyRequest::new("7").with_name("Wall B"),
);
```

**`ScreenIdentifyRequest`**

| Prop | Description | Type | Default |
| --- | --- | --- | --- |
| `ScreenIdentifyRequest` / `number` | fleet number or any short label | `String` | — |
| `ScreenIdentifyRequest` / `name` | stable screen name line | `Option<String>` | `None` |
| `ScreenIdentifyRequest` / `duration_ms` | dwell; `Some(0)` holds open | `Option<u64>` | `None` → 3000 |


## カード自体と、ホストが運ぶランタイム

`HkScreenIdentifyCard` はあらゆるホストが共有する視覚的な文法です。固定の明るいサーフェスと黒い番号を持つ、ビューポートにクランプされた大きな正方形なので、印は部屋の向こうから読め、どのテーマでも同じに見えます。大きな要素は番号だけであり、任意の画面名とローリングのカウントダウンは隅のバッジです。ゼロより大きい `seconds_left` はカウントダウンをマウントし、ゼロはバッジを丸ごと隠します。`placement` と `label` はホストとまったく同じに振る舞います。ホストは単にそれらを転送するだけだからです。

**[D]** 状態の半分はミラーが Vue から離れるところで、その離れこそ Rust のホストが対応しなければならないものです。Vue は `setTimeout` + `setInterval` をスケジュールしますが、tairitsu にはコンポーネントにスコープされたタイマーのフックがないので、ミラーは世代のカウンターを通じて 1 つの `platform::set_timeout` の連鎖をスケジュールし、期限を越えた tick が点滅を終わらせます。Vue の 2 つの欠陥はミラーされずに修正されています。tick が停留時間のタイムアウトをクリアして点滅を永遠にアクティブなままにできたこと、tick が 1 フレーム早くゼロの余りを描画できたことです。開いたまま保持される点滅（`duration_ms: 0`）はどちらの実装でも連鎖をスケジュールしません。アクセシブル名は Vue の i18n のコンテキストではなく `hikari-i18n` のキーから組み立てられ、ミラーはホストの決定のすべてを純粋な関数として `screen_identify_host_content` で公開します。アイドルなら何も描画せず、アクティブならアンビエントのレイヤーにカードを描画します。

```hikari rust
fn identify_card() -> VNode {
    let card = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "3".to_string(),
        name: Some("Studio left".to_string()),
        seconds_left: 3,
        placement: ScreenIdentifyPlacement::TopRight,
        label: None,
        countdown_key: String::new(),
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {identify_card()} } }
```

```hikari tsx
import { HkScreenIdentifyCard } from "@celestia-island/hikari";

export default () => (
  <HkScreenIdentifyCard number={3} name="Studio left" secondsLeft={3} placement="top-right" />
);
```

これは点滅がライブの間ホストが描くカードです。番号、その下の安定した名前、バッジの 3 秒です。`countdown_key` は共有のフリップのレジストリのためのミラー専用の同一性です。ホストは番号と点滅の世代を組み合わせるので、同じ番号の再点滅は静止したスロットから始まります。空の値はここでちょうどそうであるように番号だけにフォールバックします。

カードの下のアンビエントのレイヤーが印を生き延びさせるものです。それは HUD の帯に乗り、モーダルの背景を含むすべてのポップアップの上に塗り、独自のポインタのイベントを外に保つので、カードがクリックを塞ぐことは決してありません。カードは `role="status"` とアクセシブル名を運び、レイヤーは意図的にラベルを運びません。装飾的なホストのための 2 つ目のランドマークはノイズを加えるだけです。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `placement` | `String as PropType<ScreenIdentifyPlacement>` | `"bottom-left"` | — |
| `label` | `String` | `undefined` | — |

### Rust

**プロップ** — `ScreenIdentifyHost`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `placement` | `ScreenIdentifyPlacement` | `ScreenIdentifyPlacement::BottomLeft` | Screen corner; defaults to the shared bottom-left seat. |
| `label` | `Option<String>` | `None` | Accessible label override forwarded to the card. |

<!-- api:end -->

## アクセシビリティ

- カードは `role="status"` で、番号と任意の名前から組み立てた `aria-label`（「Screen 3」または「Screen 3, Studio left」）、または渡されたときの明示的な `label` プロップから組み立てた `aria-label` を持ちます。番号のスパンと名前のスパンは、その名付けられたステータスのリージョンの中のプレーンなテキストです。
- カウントダウンのバッジは `aria-hidden` です。秒は視覚的なペースの手がかりで、スクリーンリーダーが必要とする情報ではなく、ステータスのリージョンで変わる数値を通知するのはノイズだからです。したがって停留時間は読まれるのではなく感じ取られます。
- カードの上でフォーカスできるものはなく、その上のアンビエントのレイヤーはポインタに不活性なので、点滅はフォーカスを奪わず押下を傍受しません。`dismissScreenIdentify` がボタンではなくプログラム的な経路として存在するのはそのためです。
- ホストはアイドルのときに何も描画しないので、ステータスのリージョンは点滅がライブの間だけアクセシビリティツリーに現れます。`role="status"` のノードが持つべき控えめな通知の挙動であり、恒久的な空のリージョンではありません。
- 配置の値は論理的なので、右から左へ書くロケールでは反転します。上下の縁は動きません。同じ隅の近くに他の外装を置くホストも、同じ論理的な席を使うべきです。

## 関連コンポーネント

- [AmbientLayer](./ambient-layer.md) — ホストがカードを駐まらせる HUD の帯で、モーダルの背景を含むすべてのポップアップの上に塗ることを所有するコンポーネントです。
