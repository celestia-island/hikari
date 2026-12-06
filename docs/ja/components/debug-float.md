---
title: デバッグフロート
icon: wrench
component:
  layer: layer3
  group: window-desktop
  order: 470
  vue: HkDebugFloat
---

# DebugFloat

`HkDebugFloat` は、それ以外では製品のクロームに漏れ出してしまうデバッグ読み取り値（FPS、ティックカウンター、キャッシュ統計）のための、パネル非依存の上流ホームです。ビューポート固定のウィンドウで、ホストは**一度だけ**マウントし、デフォルトスロットを通じて任意の内容を流し込みます。`<body>` へ直接テレポートされます。

そのテレポート先は意図的です。ウィンドウは `document.body` に行き、**`#hk-overlay-root` の中には入りません**。デバッグオーバーレイは機能的なポップアップではないので、ポップアップマネージャーのバンド、スクロールロック、フェンスされたスタッキング空間に加わってはなりません。そのため `--hk-z-debug-float`（デフォルト 80000）で描画され、あらゆるコンテンツクロームの段より上、オーバーレイルートの 90000 よりは厳密に下になります。ユーザーが開くモーダル、トースト、ツールチップはすべてこれに勝ります。

**DebugFloat は Vue 専用です。** Rust の双子はありません。`packages/components/src` は `DebugFloat` の `#[component]` を出荷しておらず、プレリュードに `DebugFloatProps` もありません。デバッグ HUD が欲しい wasip2 ホストは自前の固定パネルを組みます。このコンポーネントの要点はポインターとビューポートの振る舞い（ドラッグ、ホバー時の譲り、クリックスルー）であり、サーバー側のスナップショットでは表現できないからです。
ロール、パンくず、スクロールロックを担うべき**機能的**なポップアップは `Popover` / `Modal` です。これらは `#hk-overlay-root` に属します。
ページやキャンバスの上にあり、製品のクロームの一部であるドックは `DockBar` です。デバッグの読み取り値は完全に消えられる必要があります。
長文のログは [LogWindow](./log-window.md) の領分です。このウィンドウは少数のライブな数値のためのものです。

## インポート

```tsx
import { HkDebugFloat, type HkDebugFloatCorner, type HkDebugFloatSection } from "@celestia-island/hikari";
```

バレルはコンポーネントを `HkDebugFloat` として、およびそれが消費する 3 つの型、すなわち `HkDebugFloatCorner`（アンカーコーナー）、`HkDebugFloatSection`（`{ key, label }`）、`HkDebugFloatPersisted`（localStorage のレコード）をエクスポートします。Rust 側にインポートすべきものがないため、このページに `rust` 行はありません。

## クローム、コーナー、幅

`chrome` はウィンドウの外観を選びます。`"header"`（デフォルト）は古典的なタイトルバーです。タイトルスパンを持つドラッグハンドルと、`closable={false}` でない限り閉じる × が付きます。`"none"` は素の HUD で、タイトルバーがまったくなく、本体全体がドラッグハンドルになり、閉じるコントロールとセクションチップはウィンドウの角に固定された、ホバーで現れるオーバーレイに移ります。

`position` はウィンドウをビューポートのコーナー（デフォルト `bottom-right`）に、`offset` px の余白を空けて固定します。`width` は数値の px（デフォルト 280）か、文字列 `"auto"` です。`"auto"` は `max-content` で内容に合わせてウィンドウをサイズし、ビューポートのガードを付けるので、長い等幅の行（GPU アダプター文字列、完全なパーセンタイル一覧など）が座席で切り取られることはありません。

```hikari tsx
import { HkDebugFloat } from "@celestia-island/hikari";

export default () => (
  <HkDebugFloat title="DEBUG" position="top-left">
    <p>60 FPS</p>
  </HkDebugFloat>
);
```

ウィンドウは `<body>` にテレポートされるため、プレビューではカード内にインラインでではなく、*プレビューフレームの*ビューポートのコーナーに固定されて見えます。これはレイアウトの破綻ではなく、設計どおりに動いているコンポーネントの姿です。閉じれば、`persistKey` が設定されていれば永続レコードごと消えます。

## ホバー時の譲り、ドラッグ、クリックスルーのロック

ウィンドウにホバーすると `hoverOpacity`（デフォルト 0.45、約 150ms の不透明度のみのトランジション）までフェードし、下のページが読めるままになります。離れると不透明度が戻ります。ドラッグ中は不透明のままで、掴んでいる途中でフェードすると手が握っているものが見えなくなるからです。フェードはルートではなく内側の `[data-el="fade"]` カードにあり、そのサブツリーの外にあるホバー時のクロームは内容が暗くなっても読みやすいままです。

ドラッグはポインターをキャプチャしてビューポート内にクランプされ（`clampDebugFloatPosition`）、`button`、`a`、`input`、`select`、`textarea` 上の押下はドラッグを開始しません。掴んだ位置はウィンドウ自身のスタイルに永続し、コーナーのアンカーを完全に上書きします。

`interactive={false}` はクリックスルーのロックです。ウィンドウは自身のポインター上のアフォーダンスを**すべて**停止し（ホバー時の譲り、ドラッグ、閉じる、オーバーレイの表示）、`pointer-events: none` を描画するので、ポインターはそれが計測しているページへ通り抜けます。ホストが `data-hk-debug-float-pointer` で印を付けたサブツリーは `pointer-events: auto` を保ちます。ロックされた HUD の中でちょうど 1 つの解除コントロールを生かしておく仕組みです。

```hikari tsx
import { HkDebugFloat } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkDebugFloat open chrome="none" position="bottom-left" width="auto">
      <p>tick 120,418 · cache 92%</p>
      <p>
        <button type="button" data-hk-debug-float-pointer="">Pin</button>
      </p>
    </HkDebugFloat>
  </div>
);
```

上のヘッダーなしの HUD は、ロックのイディオムの両半分を示しています。ウィンドウ自身は素の本体で（タイトルバーなし、どこでもドラッグ）、`data-hk-debug-float-pointer` で印を付けた唯一の `<button>` は、ホストが後から自分の状態で `interactive` を false に切り替えてもクリック可能なまま残るコントロールです。`width="auto"` は座席を最も長い行に合わせます。

## セクション、永続化、閉じる

`sections`（`{ key, label }[]`）を渡すと、本体はデフォルトスロットからセクションごとの同名キーのスロットに切り替わり、すべてのセクションに `aria-pressed` 付きのトグルチップがホバー時のクロームに与えられます。スロットが欠けているセクションは何も描画しません。空のラッパーさえも描画しないので、チップの一覧と描画される一覧は食い違うことがあります。可視性は `visibleSections`（**可視**キーのリスト）と `update:visibleSections` で制御できます。非制御の場合、内部状態は**非表示**キーとして追跡され、トグルはセクション順にそれを書き換えるので永続化が決定的になります。

`persistKey` を渡すと、開閉状態、ドラッグされた位置、非表示セクションが `hk-debug-float:<persistKey>` として `localStorage` を往復し、再マウント時に復元されます。永続レコードが非表示キーを保存するのは、後から `sections` に追加されたセクションが既定で可視になるようにするためです。`open` は `v-model:open` 可能で、`defaultOpen` を使う場合は永続値が優先されます。

```hikari tsx
import { HkDebugFloat, type HkDebugFloatSection } from "@celestia-island/hikari";
import { ref } from "vue";

const sections: HkDebugFloatSection[] = [
  { key: "perf", label: "Perf" },
  { key: "cache", label: "Cache" },
];
const visible = ref(["perf"]);

export default () => (
  <HkDebugFloat
    title="DEBUG"
    sections={sections}
    v-model:visibleSections={visible.value}
    persistKey="docs-example"
  >
    {{
      perf: () => <p>60 FPS · 8.3 ms</p>,
      cache: () => <p>92% hit · 1,204 entries</p>,
    }}
  </HkDebugFloat>
);
```

ここでは `visibleSections` が制御されており `["perf"]` で始まるので、押されているのは Perf チップだけであり、描画されるのもそのスロットだけです。「Cache」を押すと、プロップを直接書き換えるのではなく、次に導出されたリストが発行されます。`v-model` を外すと、同じトグルは代わりに `hk-debug-float:docs-example` の下に永続します。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `open` | `Boolean` | `undefined` | — |
| `title` | `String` | `undefined` | — |
| `chrome` | <code>String as PropType&lt;"header" &#124; "none"&gt;</code> | `"header"` | — |
| `position` | `String as PropType<HkDebugFloatCorner>` | `"bottom-right"` | — |
| `offset` | `Number` | `16` | — |
| `width` | <code>[Number, String] as PropType&lt;number &#124; "auto"&gt;</code> | `280` | — |
| `hoverOpacity` | `Number` | `0.45` | — |
| `closable` | `Boolean` | `true` | — |
| `interactive` | `Boolean` | `true` | — |
| `defaultOpen` | `Boolean` | `true` | — |
| `persistKey` | `String` | `undefined` | — |
| `sections` | `Array as PropType<HkDebugFloatSection[]>` | `undefined` | — |
| `visibleSections` | `Array as PropType<string[]>` | `undefined` | — |
| `zIndex` | `Number` | `HK_DEBUG_FLOAT_DOCUMENT_Z` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:open` | `boolean` |
| `update:visibleSections` | `string[]` |

<!-- api:end -->

## アクセシビリティ

- ウィンドウは `aria-label` で名付けられた `role="group"` で、名前は `title` プロップか、ローカライズされた「DEBUG」フォールバックです。ガードがあるのはロールではなく `aria-label` です。空の `title` でも要素に `role="group"` は残るので、ウィンドウは**名前のないグループ**になります。グループはランドマークではなく Tab ストップも増やさないので実際のコストは小さいのですが、いずれにせよタイトルは渡してください。「DEBUG」は立派なデフォルトであり、空の名前がそれより良いことはありません。
- セクションチップは `aria-pressed={on}` を持つ本物の `<button type="button">` 要素です。押下状態はテキストにも書き込まれては*いない*ので、支援技術は「Perf、トグルボタン、押下」と報告し、ホストはラベル内で状態を重複して述べる必要がありません。
- 閉じるコントロールは `HIconButton` で、その唯一の名前は i18n キー `hikari::alert.close`（「Close」）からの `aria-label` であり、グリフは `aria-hidden` です。ヘッダー付きの閉じるとヘッダーなしの閉じるは同じ名前を共有しますが、2 つが同時に現れることはないので衝突もしません。
- ホバー時のクローム、すなわちセクションチップとヘッダーなしの閉じるは、ホバー時、ドラッグ中、そして**キーボードのフォーカスが内側に入ったとき**（focus-within）に表示されます。最後のケースが、ポインターなしでヘッダーなし HUD に到達できるようにしているものです。ウィンドウに Tab で入るとオーバーレイが現れ、その中のコントロールが見えてフォーカス可能になります。
- カード自体はスクロール領域でもランドマークでもライブリージョンでもありません。変化する数値（ティックカウンターなど）は、ホストが印を付けたときにだけアナウンスされます。コンポーネントはどこにも `aria-live` を追加しません。
- ドラッグはポインター専用です。ウィンドウはキーボードによる移動やリサイズを公開せず、位置が永続するので、キーボードユーザーは最後のポインタードラッグが残した場所から始まります。デバッグ HUD を一級のサーフェスとして提供するホストは、本体の中にリセットや「コーナーに吸着」のコントロールも用意すべきです。
- `interactive={false}` ではウィンドウ全体がポインターの手の届かないところへ行きますが、キーボードの手は届いたままです。印を付けた `data-hk-debug-float-pointer` のサブツリーは依然としてタブ可能です。これが意図された解除の経路であり、ロックのマーカーをラッパーではなく本物のコントロールに付けるべき理由でもあります。

## 関連コンポーネント

- [LogWindow](./log-window.md) — タブ式のログビューアーです。デバッグデータが少数のライブな数値から、追記される行へと膨らんだときに使います。
