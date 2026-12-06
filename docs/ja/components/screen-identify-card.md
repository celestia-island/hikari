---
title: 画面識別カード
icon: monitor-smartphone
component:
  layer: layer3
  group: window-desktop
  order: 691
  parent: screen-identify
  vue: HkScreenIdentifyCard
  rust: ScreenIdentifyCard
---

# ScreenIdentifyCard

`HkScreenIdentifyCard` は「この画面はどれか」に答える大きな番号付きのカードです。黒い番号を持つ 1 つの大きな正方形、その下の任意の画面名、そして隅のローリングのカウントダウンのバッジからなります。ホスト（[ScreenIdentifyHost](./screen-identify.md)）がアンビエント HUD のレイヤーにマウントする画面識別ファミリーに属し、カード自体は表示に徹して与えられたものだけを描きます。

- 呼び出し側が、ホストが通常供給する両方の半分（ペイロードとカウントダウンの状態、およびそれが駐まるレイヤー）をすでに所有しているときに限り、直接マウントしてください。そうでなければホストを 1 度マウントし、画面識別のコンテキストを通じて点滅を起こします。
- カードは意図的にテーマに強い設計です。固定の明るいサーフェスと黒い数字で、ディスプレイの壁に貼られた番号がどのテーマでも同じに読め、部屋の向こうから認識できます。
- 接続を述べる小さなステータスのピルで、画面の同一性ではないものは `StatusPill` です。別のファミリーで別の仕事です。

## インポート

```tsx
import { HkScreenIdentifyCard, type ScreenIdentifyPlacement } from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // ScreenIdentifyCardProps, ScreenIdentifyPlacement, VNode
use tairitsu_vdom::VElement;        // wrappers around the component call
```

`HkScreenIdentifyCard` はカードの Vue バレルのデフォルトのエクスポートです（`ScreenIdentifyPlacement` の型も一緒です）。ホストは同じモジュールを再エクスポートします。Rust 側では `ScreenIdentifyCard` と `ScreenIdentifyCardProps` のどちらも**クレートのルート**にあり、`theme::` のパスも余分なインポートも不要です。カードのプロップがプレリュードにあるからです。このバッチの他の `theme::` のミラーとは違い、`rsx!` のブロックの綴りがこれには機能します。

```rust
rsx! { ScreenIdentifyCard { number: "3".to_string() } }
```

ここの例は明示的な呼び出しの形（`ScreenIdentifyCard(ScreenIdentifyCardProps { … })`）を使います。カードをサイズ付きのコンテナで包んでおり、呼び出しの形がヘルパーの戻り値の型を明白に保つからです。

## 番号、名前、ラベル

`number` は必須で、カードが声高に示すものです。慣習ではフリート全体の 1 始まりの画面番号ですが、短いラベルならどれでも機能します。Rust のミラーはそれを `String` として取ります。カードはそれを印刷するだけだからです。Vue は数値も文字列も受け取り、どちらも同じように印刷します。`name` は下に印刷される安定した画面の名前（ウィンドウのラベル、部屋の名前、ユーザーの肩書き）です。空か不在ならその行は描画されません。

`label` は組み立てられたアクセシブル名を上書きします。未設定にしておけば、カードは番号と、あれば名前から名前を組み立てます。ローカライズされた「Screen {number}」または「Screen {number}, {name}」の文です。別の言い回し（語順の異なるロケール）を求めるホストは、文のスタイルを変えるのではなく `label` を渡すべきです。

```hikari tsx
import { HkScreenIdentifyCard } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkScreenIdentifyCard number={7} />
    <HkScreenIdentifyCard number={7} name="Studio left" />
    <HkScreenIdentifyCard number="Lobby B" name="Reception" label="Reception display, lobby B" />
  </div>
);
```

```hikari rust
fn cards() -> VNode {
    let bare = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "7".to_string(),
        ..Default::default()
    });
    let named = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "7".to_string(),
        name: Some("Studio left".to_string()),
        ..Default::default()
    });
    let overridden = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "Lobby B".to_string(),
        name: Some("Reception".to_string()),
        label: Some("Reception display, lobby B".to_string()),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![bare, named, overridden])
}
rsx! { div { {cards()} } }
```

同じカードの 3 つの形です。番号だけ、番号と名前、そして組み立てられた文が画面を気まずく名付ける場合のための明示的なラベルです。真ん中のカードの名前の行が、機械のそばに立つ人にとって番号を読めるものにし、番号が部屋の向こうから読めるものにします。

## カウントダウンのバッジと隅

`secondsLeft`（Vue）/ `seconds_left`（ミラー）がカウントダウンの契約のすべてです。ゼロより大きければ隅にローリングの数字のバッジをマウントし、ゼロか不在なら丸ごと隠します。停留時間自体のプロップはありません。カードはタイマーを所有せず、状態の半分が計算した数値を描画します。それによってカードは静的なスナップショットで使え、タイミングはブラウザなしでテストできます。

`placement` はカードを配置します。`bottom-left`（デフォルト）、`bottom-right`、`top-left`、`top-right` です。値は物理的ではなく論理的なので、右から左へ書くロケールでは左右の組が反転し、上下の縁はそのままの場所です。スタイルシートは水平の組に `inset-inline-*` を、垂直の組に `top` / `bottom` を使います。Rust 側では `countdown_key` はミラー専用のプロップです。共有のフリップのレジストリが鍵を掛ける同一性で、同じ番号の再点滅は前の点滅からアニメーションで下がるのではなく、静止したスロットから数字を始めます。空の値は番号だけにフォールバックします。

```hikari tsx
import { HkScreenIdentifyCard, type ScreenIdentifyPlacement } from "@celestia-island/hikari";

const corners: ScreenIdentifyPlacement[] = ["top-left", "top-right", "bottom-left", "bottom-right"];

export default () => (
  <div>
    {corners.map((placement) => (
      <HkScreenIdentifyCard key={placement} number={4} name="Wall 4" secondsLeft={2} placement={placement} />
    ))}
  </div>
);
```

```hikari rust
fn corners() -> VNode {
    let top_left = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "4".to_string(),
        name: Some("Wall 4".to_string()),
        seconds_left: 2,
        placement: ScreenIdentifyPlacement::TopLeft,
        ..Default::default()
    });
    let bottom_right = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "4".to_string(),
        name: Some("Wall 4".to_string()),
        seconds_left: 2,
        placement: ScreenIdentifyPlacement::BottomRight,
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![top_left, bottom_right])
}
rsx! { div { {corners()} } }
```

4 つの隅のうち 2 つで、それぞれ残り 2 秒です。各カードが運ぶ `data-placement` 属性が、スタイルシートが隅のジオメトリに鍵を掛けるもので、値と見える位置が食い違うことはありません。

## 契約による表示専用と、ホストの仕事

カードは何も所有しません。渡された番号、名前、秒を描画して戻ります。識別を識別*らしく*感じさせるもの（停留時間、tick、自動の閉じ、2 つ目のリクエストでの再開、カードをウィンドウの上に保つレイヤー）はすべて状態の半分とホストに属します。この分割のおかげで、同じカードが振る舞いの分岐なしに、静的なドキュメントのプレビュー、テスト、ライブのアプリで使えるのです。

**[D]** ミラーはカウントダウンをクレート自身の数字のコンポーネントを通すので、生成する DOM を同じように名付けます。再現できないのは Vue が無料で得ている再マウントで、`countdown_key` が存在するのはまさにその理由です。アクセシブルなラベルは `hikari-i18n` のキー（`components.hk.screenIdentify.label` / `labelNamed`）から、Vue が行うのと同じ `{number}` / `{name}` の置換で組み立てられ、空でない `label` はどちらの実装でも勝ちます。

```hikari tsx
import { HkScreenIdentifyCard } from "@celestia-island/hikari";

export default () => (
  <HkScreenIdentifyCard number={12} name="Board room" secondsLeft={0} placement="bottom-left" />
);
```

```hikari rust
fn held_card() -> VNode {
    let card = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "12".to_string(),
        name: Some("Board room".to_string()),
        seconds_left: 0,
        placement: ScreenIdentifyPlacement::BottomLeft,
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {held_card()} } }
```

ゼロ秒のカードは開いたまま保持される状態（リクエストでの `duration_ms: 0`）で、数え下ろす停留時間がないのでバッジがありません。カードはホストが閉じるまで残ります。どちらの実装もちょうどこれを描画します。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `number` | <code>[Number, String] as PropType&lt;number &#124; string&gt;</code> | — | ✓ |
| `name` | `String` | `undefined` | — |
| `secondsLeft` | `Number` | `0` | — |
| `placement` | `String as PropType<ScreenIdentifyPlacement>` | `"bottom-left"` | — |
| `label` | `String` | `undefined` | — |

### Rust

**プロップ** — `ScreenIdentifyCard`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `number` | `String` | `""` | Fleet-wide screen number (or any short label). |
| `name` | `Option<String>` | `None` | Stable screen name printed under the number (optional). |
| `seconds_left` | `u32` | `0` | Whole seconds left; 0 hides the countdown badge (Vue: `secondsLeft`). |
| `placement` | `ScreenIdentifyPlacement` | `ScreenIdentifyPlacement::BottomLeft` | Screen corner (Vue: `placement`, default `bottom-left`). |
| `label` | `Option<String>` | `None` | Accessible label override. |
| `countdown_key` | `String` | `""` | Mirror-only: identity for the shared `CountdownDigit` flip registry (the same seam `CountdownDigitProps::instance_key` documents). |

<!-- api:end -->

## アクセシビリティ

- カードは組み立てられた文（「Screen 7」または「Screen 7, Studio left」）または明示的な `label` で名付けられた `role="status"` です。`role="status"` は控えめなライブリージョンなので、番号は何かがフォーカスされたときにだけではなく、カードが現れたときに通知されます。
- カウントダウンのバッジは `aria-hidden` のスパンの中にあります。tick ごとに変わり、刻む数値を通知すると重要な唯一の通知が埋もれてしまうからです。停留時間は読まれるのではなく感じ取られるべきものです。
- カードはフォーカス可能な要素もクリックのターゲットも公開しません。それを消す必要があるユーザーは停留時間が終わることかホストの `dismissScreenIdentify` に頼ります。Tab で行ける閉じるボタンは意図的にありません。
- 名前の行は名付けられたリージョンの中のプレーンなテキストで、2 つ目の名前ではありません。スクリーンリーダーは番号の後にラベルのない断片ではなく、1 つの文を聞きます。
- 配置は論理的（inline-start を意識する）なので、視覚的な隅が反転しても通知の位置は変わりません。同じ隅に兄弟の外装を置くホストも同じ論理的な値を使うべきです。

## 関連コンポーネント

- [ScreenIdentifyHost](./screen-identify.md) — このカードをアンビエント HUD のレイヤーにマウントし、停留時間、カウントダウン、トリガーのチャネルを所有するコンポーネントです。
