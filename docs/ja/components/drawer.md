---
title: Drawer ドロワー
icon: panel-right
component:
  layer: layer2
  group: dialogs
  order: 40
  vue: HkDrawer
  rust: Drawer
---

# Drawer

`HkDrawer` は端に固定されるウィンドウです。4 つの端のいずれかから、暗くしてぼかした背景の上にスライドして入ってくるパネルで、[HkModal](./modal.md) と同じウィンドウの文法（✕ 付きのタイトルバー、スクロールする本文、任意の footer 帯、フォーカスの閉じ込め、Escape とオーバーレイによる取り消し、戻るジェスチャー用の履歴エントリ）を備えます。ただしその幾何は、中央の枠ではなく固定先の端から決まります。

- 面が**サイドレール**（ナビゲーション、フィルター、リストの隣の詳細ペイン）であるときや、モーダルらしく感じさせたくない意図的な**シート**（設定ペイン、コメントスレッド、フィルターの組）であるときに使います。
- タスクが割り込みとして感じられるべきときは [Modal](./modal.md) を、ボトムシートがすべての幅での本来の形ではなく*スマートフォン*における中央ダイアログの答えであるときは [AdaptiveDialog](./adaptive-dialog.md) を使ってください。
- `side="bottom"` はファミリーのスマートフォン向けシート形式です。共有のシート用ギャップに固定され、ファミリーのビューポート式で高さが上限され、ホームバーの安全領域を footer に積みます。サイドの固定（`left` / `right`）はスマートフォンでもデスクトップの幾何を保ちます。

## インポート

```tsx
import { HkDrawer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Drawer, DrawerSide, drawer_panel_style, drawer_panel_classes
use hikari_components::prelude::*; // DrawerProps, rsx!, VNode, Element, EventHandler, KeyboardEvent, MouseEvent
use hikari_components::utils::HkPad; // the named padding step the `padding` prop takes
```

Rust の形式は通常の関数 `Drawer(DrawerProps { … })` です。`rsx!` の中ではどのプロップも省略でき、閉じたドロワーは何も描画しません。`HkPad` はクレートの glob の外にある唯一のプロップ型で、prelude ではなく `hikari_components::utils` にあります。

端、サイズ、オーバーレイ

`side` は `left` / `right`（デフォルト）/ `top` / `bottom` を取ります。`size` はパネルの**固定軸方向**の長さです。縦の端では `width` になり `max-width: 85vw` が付き、横の端では `height` になり `max-height: 70vh` が付きます。つまり `size="480px"` は、`right` では幅 480px のレール、`top` では高さ 480px の帯を意味し、70vh の上限で切り詰められます。契約となるのは CSS の長さ文字列です。廃止された旧ドロワーの名前付きプリセット `small` / `medium` / `large` はもうありません。

`overlay` は暗い背景を描き、`aria-modal` にも反映されます。オフにするとパネルだけがページ上に残り、常設のレールには正しい形ですが、モーダルなものには正しくありません。オーバーレイの押下で取り消されるのは、`closable` と `overlay` の**両方**がオンのときです。Vue にはこの条件のための独立したフラグがなく、Rust の形式はその上に `mask_closable` を加えます（デフォルト `true` なので、デフォルトの挙動は Vue と一致します）。押下には `closable && overlay && mask_closable` が必要です。

`padding` は共有トークン `--hk-pad`（`none` / `xs` / `sm` / `md` / `lg`）を通じて本文を調整します。未設定ならシートの 1rem の本文パディングが保たれます。Rust のホストは `Some(HkPad::Sm)` と書き、型を `hikari_components::utils` からインポートします。下のフェンスは prelude の範囲に収めるためこのプロップを省いています。`panelClass` はテレポートされるパネル向けの逃げ道です（属性はオーバーレイルートの中のパネルではなくコンポーネントのルートに流れます）。またこれはサイドの修飾子の後に付加され、ホストが本文と footer のパディングの上書きをスコープする手段になっています。

```hikari tsx
import { HkDrawer } from "@celestia-island/hikari";

export default () => (
  <HkDrawer
    modelValue
    side="left"
    size="288px"
    title="Workspace"
    panelClass="host-workspace-rail"
    onUpdate:modelValue={() => {}}
  >
    <ul>
      <li>Overview</li>
      <li>Deployments</li>
      <li>Members</li>
    </ul>
  </HkDrawer>
);
```

```hikari rust
rsx! {
    Drawer {
        open: true,
        side: DrawerSide::Left,
        size: "288px".to_string(),
        title: Some("Workspace".to_string()),
        panel_class: "host-workspace-rail".to_string(),
        ul {
            li { "Overview" }
            li { "Deployments" }
            li { "Members" }
        }
    }
}
```

どちらのカードも、開いた状態の同じパネルを静的に描いたものです。`hk-drawer-panel hk-drawer-left`、幅 288px、85vw が上限です。Rust 側の `drawer_panel_style(side, size)` と `drawer_panel_classes(side, panel_class)` は、描画せずに幾何を判断したいホスト向けの、Vue の `panelStyle` とクラスリストに相当する純粋な双子です。

ヘッダー、本文、footer 帯

ヘッダーは `title` **または** `header` スロットがあるときに描画されます。スロットはタイトルのスパンに加わるのではなく、それを**置き換え**ます。だからこそ [AdaptiveDialog](./adaptive-dialog.md) はスマートフォン用の外枠のために独自の `title + slot` ブロックを組み立てています。✕ は `closable` が真のあいだ、その帯のインライン方向の終端に置かれます。`closable: false` のときは帯に取り消し手段がなく、Escape もオーバーレイもドロワーを閉じません。

本文がスクロール領域です（`.hk-drawer-body-wrap` が位置を決め、`.hk-drawer-body` がスクロール領域です）。footer 帯は `footer` スロットが渡されたときにだけ存在します。ここには `footerActions` プロップがないので、アクション行が欲しい呼び出し側はスロットに書き込みます。

**[D]** Rust の形式で見える違い:

- **モーションなし。トランジションのクラスは付いたまま。** Vue のサーフェス状態機械は 1 回のトランジションに対して `-from` と `-to` の組を適用し、開いたパネルには余計なクラスを**何も**残しません。ミラーにはトランジションのドライバーがないため、開いたパネルはその生涯ずっと `-enter-active` クラスを、オーバーレイもそれぞれのクラスを持ち続けます。入場のアニメーションはなく（`-from` のフレームがなければ補間の起点となる状態がない）、退場のアニメーションもありません（閉じるとパネルは即座に取り除かれ、leave クラスはまったく emit されません）。見える副作用が 1 つあります。`-enter-active` の規則（transform のみ）が `.hk-drawer-panel` に宣言された `width` / `height` のトランジションを**置き換えてしまう**ため、`size` の変化をアニメーションさせているホストは、パネルが開いているあいだそのモーフを失います。これは仕様の再現度の低下であり、機能ではありません。ミラー自体がサイズをモーフさせることはありません。
- **z 帯なし。** Vue はポップアップマネージャーからオーバーレイとパネルの `z-index` を書き込みます（パネル = オーバーレイ + 1）。ミラーは何も書き込まず、DOM の順序（オーバーレイ、次にパネル）とホストのスタッキングコンテキストで決まります。帯が必要なホストは `panel_class` や独自のトークンでスコープしてください。
- **`<Teleport>` なし。** `Modal` のミラーと同様、ドロワーはその場で描画されます。シートはすでに両方の層を `position: fixed` にしています。

```hikari tsx
import { HkDrawer } from "@celestia-island/hikari";

export default () => (
  <HkDrawer
    modelValue
    side="right"
    size="360px"
    title="Filters"
    onUpdate:modelValue={() => {}}
    v-slots={{
      default: () => <p>Severity, owner and date range.</p>,
      footer: () => <button type="button">Apply</button>,
    }}
  />
);
```

```hikari rust
rsx! {
    Drawer {
        open: true,
        side: DrawerSide::Right,
        size: "360px".to_string(),
        title: Some("Filters".to_string()),
        footer: Some(rsx! { Button { "Apply" } }),
        "Severity, owner and date range."
    }
}
```

4 つの固定先と、それぞれの用途

`bottom` は**スマートフォン**の幾何がデスクトップの幾何と異なる唯一の固定先です。767px 以下では単なる固定の帯ではなくなり、シートファミリーに加わります。共有フック `--hk-sheet-bottom-gap` に固定され、ファミリーの式（`100vh`/`100dvh` から上部インセットを引いたもの）で上限され、`!important` が付くので `size` によるインラインの `max-height` は負けます。12px のファミリー共通の角丸を取り、ホームバーの安全領域を footer のパディングに積みます。サイドの固定先はどの幅でも独自の幾何を、footer の契約も含めて保ちます。

`top` はドロップダウン形式の帯（ツールバー、通知ストリップ）で、`bottom` と水平方向の幾何の規則を共有しますが、シートファミリーのスマートフォン向け扱いは伴いません。`left` / `right` はレールです。パネルは内側の端だけが角丸で、内側の端に罫線が引かれ、同じ 85vw の上限を持ちます。

```hikari tsx
import { HkDrawer } from "@celestia-island/hikari";

export default () => (
  <HkDrawer
    modelValue
    side="bottom"
    size="20rem"
    title="Quick actions"
    onUpdate:modelValue={() => {}}
  >
    <p>Docks to the bottom edge; on a phone it becomes the family sheet.</p>
  </HkDrawer>
);
```

```hikari rust
rsx! {
    Drawer {
        open: true,
        side: DrawerSide::Bottom,
        size: "20rem".to_string(),
        title: Some("Quick actions".to_string()),
        "Docks to the bottom edge; on a phone it becomes the family sheet."
    }
}
```

インタラクション

インタラクティブなカードは `modelValue` を `ref` に保ちます。✕、オーバーレイの押下、Escape がすべて `false` を emit し、ホストがそれを書き戻します。Vue はまた、開くときに `backGuard` の履歴エントリを積むので（デフォルトで有効、`closable` で条件付け）、システムの戻るジェスチャーがページを遷移させるのではなくドロワーを閉じます。フォーカスは退場後に開いた要素へ戻ります。Rust の形式にはどちらもなく、`on_close` が唯一の取り消し経路で、スナップショットがそれを実行することもありません。

```hikari tsx
import { HkDrawer } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);

export default () => (
  <div>
    <button type="button" onClick={() => { open.value = true; }}>Open drawer</button>
    <HkDrawer
      modelValue={open.value}
      side="right"
      size="320px"
      title="Inspect"
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    >
      <p>The overlay press, the ✕ and Escape all close this panel.</p>
    </HkDrawer>
  </div>
);
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | — | ✓ |
| `side` | `String as PropType<DrawerSide>` | `"right"` | — |
| `title` | `String` | `undefined` | — |
| `closable` | `Boolean` | `true` | — |
| `overlay` | `Boolean` | `true` | — |
| `size` | `String` | `"320px"` | — |
| `headerless` | `Boolean` | `false` | — |
| `padding` | `String as PropType<HkPad>` | `undefined` | — |
| `panelClass` | `String` | `undefined` | — |
| `backGuard` | `Boolean` | `true` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:modelValue` | `boolean` |
| `afterLeave` | — |

### Rust

**プロップ** — `Drawer`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `side` | `DrawerSide` | `DrawerSide::Right` | The edge the panel docks to (Vue: `side`). |
| `title` | `Option<String>` | `None` | Header title (`span.hk-drawer-title`); the `header` slot wins when set. |
| `closable` | `bool` | `true` | Render the ✕ and allow Escape to close (Vue default true). |
| `overlay` | `bool` | `true` | Render the dim overlay (Vue default true). |
| `mask_closable` | `bool` | `true` | Let an overlay click dismiss the drawer (needs `closable` too; see the header note — Vue derives this from `closable`, the default keeps Vue's behaviour). |
| `size` | `String` | `"320px".to_string()` | Docked-axis length: `width` on the vertical sides, `height` on the horizontal ones (Vue's `size`, default `"320px"`). |
| `headerless` | `bool` | `false` | Suppress the visible header ROW — no title span, no ✕ — even when `title` is set (Vue's `headerless`). |
| `padding` | `Option<HkPad>` | `None` | Body container-padding override (`--hk-pad`; see `utils::pad`). |
| `panel_class` | `String` | `""` | Extra classes for the panel (Vue: `panelClass`). |
| `header` | `Option<Element>` | `None` | Header slot content; replaces the title span when provided. |
| `footer` | `Option<Element>` | `None` | Footer slot content (rendered inside `.hk-drawer-footer`). |
| `children` | `Element` | `(empty)` | Body content (Vue: the default slot). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the user asks to close (✕ / overlay click / Escape). |

<!-- api:end -->

## アクセシビリティ

- パネルがダイアログです。`role="dialog"`、`aria-modal` は `overlay` に束縛され（背景をオフにしたパネルは非モーダルとして通知されます）、`aria-label` は `title` から来ます。フォーカスを受け取れるように `tabindex="-1"` も付きます。Vue はタイトルがないときに `aria-label` 属性を完全に落とすので、タイトルのないドロワーは名前なしになります。見出しを `header` スロットから得るドロワーは、別の方法で自分に名前を付ける必要があります（独自のコンテンツへの `aria-labelledby`、またはタイトル）。
- Vue はパネルの中で Tab を閉じ込め、開くフェーズが終わったときに最初のフォーカス可能な要素へフォーカスし、退場後にフォーカスを開いた要素へ戻します。✕ は i18n キー `hikari::drawer.close`（「Close」）で名前が付けられた本物のボタンです。Escape が閉じるのは `closable` のあいだだけで、すでにキーを消費した入れ子のコントロールには譲ります。
- オーバーレイはポインターによる取り消しの面で、ロールもタブ停止点もありません。同じ結果に至るキーボードの経路は Escape です。オーバーレイの押下は `closable`（および `overlay`）で条件付けられるので、閉じられないレールが不意のタップで取り消されることはありません。
- スマートフォンでは bottom の固定先はシートであり、全画面のページではありません。上部インセットの下で上限されたままなので、その上にあるウィンドウスタックの飾りは見えたまま残り、footer もホームバーの安全領域を空けておきます。
- **[D]** Rust のパネルは `aria-label` を**無条件に**書き込みます。ドロワーにタイトルがなければ `aria-label=""` になります。rsx の属性は条件付きで省略できないためです。ホストからこの属性に到達して追加することはできません。header スロットだけで見出しを持つドロワーは、そのコンテンツの内側からラベルを付けてください。支援技術は空のラベルを無視するので、実際の結果はラベルの間違ったダイアログではなく、名前のないダイアログになります。
- Rust のパネルは Tab の閉じ込めもフォーカスの復元も持たず、Escape はフォーカスがパネルの中にあるあいだしか届きません。Rust のみのページは、ドロワーを開いた後に自分でフォーカスをドロワーへ移す必要があります（パネルは `tabindex="-1"` を通じてフォーカス可能です）。
- タッチデバイスでは、left/right のパネルはドラッグで取り消す面にもなります（幅の 35%、または素早いフリック）。オーバーレイと同じくポインター専用で、キーボードによる閉じ方は Escape のままです。このジェスチャーは `closable` で条件付けられます。

## 関連コンポーネント

- [Modal](./modal.md) — 同じウィンドウ文法を持つ中央の枠です。
- [AdaptiveDialog](./adaptive-dialog.md) — このドロワーの bottom 固定をスマートフォン用の外枠として使うダイアログです。
- [ConfirmDialog](./confirm-dialog.md) — 決定が 2 つのボタンの選択であるときの、コンパクトな確認です。
- [ProgressDialog](./progress-dialog.md) — 閉じられないプログレスウィンドウです。
- [MenuPanel](./menu-panel.md) — 通常はレールの本文を満たす行のコンテナです。
