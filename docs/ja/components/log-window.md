---
title: ログウィンドウ
icon: logs
component:
  layer: layer3
  group: window-desktop
  order: 460
  vue: HkLogWindow
  rust: LogWindow
---

# LogWindow

`HkLogWindow` はタブ式のサービスログビューアーです。独立した行バッファの上に 1 本のタブストリップ、一時停止トグル、自動スクロールトグル、コピーコントロール、クリアコントロールを置き、固定高さのスクロールする本体に収めます。**行はプロップ**であり、呼び出し側が追加し続けます。コンポーネントがバッファを所有することはなく、クリアは `clearTab(key)` を発行してホストにそのタブをリセットさせ、コピーは現在のタブの行を連結して読み取ります。

Vue 側ではビューアーは*モーダルそのもの*です。本体の周りに `HModal` を描画し、`modelValue` / `title` / `width` をホストから受け取ります。Rust 版は本体だけを描画し、ウィンドウのクロームは呼び出し側に任せます。本体は同一ですが、フレームは異なります。

タブもコントロールもモーダルもない単一のライブテールは Rust の `InfiniteTail` / [Terminal](./terminal.md) です。ログビューアーにはタブとコントロールが要ります。
*サーフェスそのもの*であるターミナル（xterm、キーボード入力、イメージプロトコル）は [HkTerminal](./terminal.md) です。このコンポーネントは収集済みの行を読むだけのビューアーです。
自らを分類する色付きエントリはこのコンポーネントの仕事ではありません。分類するのは自分が描くものだけです（下記参照）。

## インポート

```tsx
import { HkLogWindow, type HLogTab } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // LogWindow, LogTab, LogLevel
use hikari_components::prelude::*; // LogWindowProps, rsx!, VNode
```

`HkLogWindow` はバレルからの名前付きエクスポートです（従来のエイリアス `HLogWindow` と `HLogTab` 型も同様です）。Rust 版は通常の関数 `LogWindow(LogWindowProps { … })` で、`LogTab` と `LogLevel` はプレリュードに**含まれない**クレートルートの名前ですが、`LogWindowProps` は含まれます。

## タブ、アクティブタブ、レベルクラス

`tabs` は `{ key, title, lines }` の順序付きリストです。Vue では配列プロップ、Rust では `Vec<LogTab>` です。アクティブタブは Vue では**クロージャ内のローカル**（`ref<string>`）で、リストがそのタブを含まなくなったら先頭タブに、リストが空になったら何も指さないようにリセットするウォッチャーを持ちます。そのウォッチャーは即座に実行されるので、最初の描画から先頭タブがアクティブです。タブを切り替えると新しいバッファの末尾へジャンプします。ログビューアーとはそういうものだからです。

行の重要度は与えられるのではなく導出されます。`levelOf` は行を大文字化し、最初に一致したものを選びます。`ERROR` → `error`、`WARN` → `warn`、`DEBUG` または `TRACE` → `debug`、それ以外 → `info` です。エントリには `s-log-entry s-log-entry-{level}` が付きます。ミラーは同じ分類器を `log_level_of` として、同じ順序で移植しています。

**[D] ミラーはフィルターを追加します。** `levels: Option<Vec<LogLevel>>` は列挙されたレベルのみを残します。`None` または空リストはすべてを残します（クリアされたセレクターがウィンドウを空白にすることはありません）。Vue にそのようなプロップはありません。行を分類はしますが、隠すことは決してありません。したがって Rust 側では、フィルタされたビューはタブのバッファが持つよりも少ない `s-log-entry` 行を描画し、それでもコピーされる内容は**フィルタされていない**バッファ（`log_copy_text(active_lines)`）から来ます。これは「このタブをコピーする」という意味では正直な振る舞いですが、その上にログフィルター UI を組む前に知っておく価値があります。

```hikari tsx
import { HkLogWindow, type HLogTab } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const paused = ref(false);
const tabs = ref<HLogTab[]>([
  { key: "api", title: "api", lines: ["INFO ready", "WARN slow"] },
]);

export default () => (
  <HkLogWindow
    v-model={open.value}
    v-model:paused={paused.value}
    tabs={tabs.value}
    height="180px"
    onClearTab={(key: string) => {
      tabs.value = tabs.value.map((tab) => (tab.key === key ? { ...tab, lines: [] } : tab));
    }}
  />
);
```

```hikari rust
let tabs = vec![
    LogTab { key: "api".to_string(), title: "api".to_string(), lines: vec!["INFO ready".to_string(), "WARN slow".to_string()] },
];
rsx! {
    LogWindow { model_value: true, tabs, height: "180px".to_string() }
}
```

このカードが正直に示せないもの、それは Vue のモーダルです。プレビューでは TSX 形式が `HModal` の内側で描画されるため、カードはタイトルバーと幅を持つ完全なログ*ウィンドウ*として開きます。一方、Rust のカードは 180px の素の `div.s-log-viewer` です。同じ本体、違うフレーム。これがこのページの最初の差分です。

## 自動スクロール、フォロー、一時停止トグル

`autoscroll` は Vue ではローカルの `ref(true)`、ミラーでは制御された `bool`（デフォルト `true`）です。両者は同じ配線ではありません。Vue の `autoFollow` プロップは `autoscroll && !paused` で、固定（ピン留め）を実装するのは `HScrollContainer` です。ユーザーが下端付近にいる間はビューポートが最新行に乗り、一時停止するとピンが外れます。ミラーにはスクロールエンジンがないので、同じアーミング規則（`log_follow_active`）を計算し、スクロール領域に `data-follow="true" | "false"` として公開します。`max_lines` がリストを制限する場合も末尾のウィンドウだけを描画するので、フォロー中のビューアーはスクロール効果なしで最新行を示せます。

`paused` は Vue 側では**任意で制御可能**です。プロップがローカル ref の初期値を与え、ウォッチャーがそこから再同期し、トグルは次の値を `update:paused` として発行するとともに自身で ref に書き込みます。ミラーでは `paused: bool` がそのまま状態で、トグルは次の値を `on_pause_toggle` で報告し、反転は呼び出し側が所有します。一時停止中のコントロールは `data-active="true"` を帯び、そのタイトルは「Pause」から「Resume」に変わります。自動スクロールは自身の `data-active` を保ちます。

```hikari tsx
import { HkLogWindow, type HLogTab } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const paused = ref(true);
const tabs: HLogTab[] = [
  {
    key: "engine",
    title: "engine",
    lines: [
      "INFO boot: 12 modules",
      "DEBUG loading uuid=8c1a",
      "WARN retry 2/3 in 400ms",
      "ERROR upstream 503",
    ],
  },
];

export default () => (
  <HkLogWindow
    v-model={open.value}
    v-model:paused={paused.value}
    tabs={tabs}
    height="150px"
    title="Service logs"
    width="34rem"
  />
);
```

```hikari rust
let tabs = vec![LogTab {
    key: "engine".to_string(),
    title: "engine".to_string(),
    lines: vec![
        "INFO boot: 12 modules".to_string(),
        "DEBUG loading uuid=8c1a".to_string(),
        "WARN retry 2/3 in 400ms".to_string(),
        "ERROR upstream 503".to_string(),
    ],
}];
rsx! {
    LogWindow {
        model_value: true,
        tabs,
        paused: true,
        autoscroll: true,
        height: "150px".to_string(),
    }
}
```

このペアは意図的に**両側とも一時停止**しており、スナップショットは動くテールではなく安定しています。Rust のカードは一時停止コントロールに `data-active="true"`、自動スクロールコントロールもアクティブで、領域は `data-follow="false"` を帯びています（`follow` は `autoscroll && !paused`）。4 種類のエントリは両方に見えます。4 行から `s-log-entry-info`、`-debug`、`-warn`、`-error` が、同じ最初一致の規則で分類されます。

## コピー、クリア、そして正直なフィードバック

コピーもクリアも、**アクティブタブに行がないときは無効**です（両形式ともボタンに `disabled=""`）。コピーは行を `"\n"` で連結してクリップボードに渡し、クリアはアクティブタブのキーを発行するだけで他には何もしません。行数が変わるとボタンは再評価されるので、バッファをクリアするホストは追加の配線なしにボタンが無効になるのを目にします。

コピーのフィードバックは、2 つの形式が本当に分かれる箇所であり、これはスタイルの選択ではなくランタイム上の事実です。Vue は `useClipboardWithToast(useToast())` を通じてコピーするため、コピーコントロールのツールチップは**決して**「Copied」に変わりません。トーストが唯一のシグナルです（2 シグナルのコピーコントロールは意図的に廃止されました）。ミラーにはクリップボード API がないので、`on_copy` が連結済みのテキストをホストに渡し、表示は一定のままです。フィードバックが欲しい Rust ホストは、ファミリーの `ToastComponent` を描画して結果を自分で表示します。

```hikari tsx
import { HkLogWindow, type HLogTab } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const tabs = ref<HLogTab[]>([
  { key: "worker", title: "worker", lines: [] },
  { key: "cron", title: "cron", lines: ["INFO tick 12:04", "INFO tick 12:05"] },
]);

export default () => (
  <HkLogWindow v-model={open.value} tabs={tabs.value} height="140px" width="32rem" />
);
```

```hikari rust
let tabs = vec![
    LogTab { key: "worker".to_string(), title: "worker".to_string(), lines: Vec::new() },
    LogTab { key: "cron".to_string(), title: "cron".to_string(), lines: vec!["INFO tick 12:04".to_string(), "INFO tick 12:05".to_string()] },
];
rsx! {
    LogWindow { model_value: true, tabs, height: "140px".to_string(), max_lines: 200 }
}
```

先頭のタブは意図的に空です。Rust のカードではアクティブタブが先頭なので、コピーとクリアは `disabled=""` になり、スクロール領域は「No log lines yet」と書かれた `div.s-log-empty` を描画します。TSX のカードでも「worker」タブを押せば同じ状態に到達できます。2 つ目のタブを選ぶと両コントロールが再び有効になり、2 行の `s-log-entry-info` が描画されます。

もう 2 つ、述べておくべき差分があります。

- **`model_value` はコンポーネント全体のゲートです。** ミラーは `model_value` が false のとき空のノードを返し、「ウィンドウが画面に出ていない」ことに合わせます。Vue ではゲートは `HModal` の `modelValue` なので、モーダルが閉じている間も*本体*はツリーに存在します。ミラーの早期 return はより厳密な解釈です。
- **アイコン。** Vue は Lucide の Pause / Play / ScrollText / Copy / Eraser を使いますが、ミラーは `MdiIcon::{Pause, Play, List, ContentCopy, Close}` に割り当てます。最小セットにはスクロールテキストや消しゴムのグリフがないからです。したがって自動スクロールボタンはリストのグリフを、クリアボタンは ✕ をまとうことになります。位置もタイトルも同じで、絵が違うだけです。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `false` | — |
| `tabs` | `Array as PropType<HLogTab[]>` | — | ✓ |
| `paused` | `Boolean` | `false` | — |
| `height` | `String` | `"55vh"` | — |
| `title` | `String` | `undefined` | — |
| `width` | `String as PropType<ModalWidth>` | `"60rem"` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:modelValue` | `boolean` |
| `update:paused` | `boolean` |
| `clearTab` | `string` |

### Rust

**プロップ** — `LogWindow`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `model_value` | `bool` | `false` | Window open state (Vue `modelValue`); closed renders nothing. |
| `tabs` | `Vec<LogTab>` | `[]` | The tabs, each an ordered list of log lines (Vue: required). |
| `active_tab` | `Option<String>` | `None` | Controlled active tab key; unknown keys fall back to the first tab. |
| `paused` | `bool` | `false` | Controlled pause state (suppresses follow while armed). |
| `autoscroll` | `bool` | `true` | Autoscroll toggle (Vue's internal `autoscroll` ref, default true). |
| `levels` | `Option<Vec<LogLevel>>` | `None` | Level allow-list; `None` (or an empty list) keeps every line. |
| `max_lines` | `usize` | `0` | Tail-window bound while following; `0` paints every line. |
| `height` | `String` | `String::from(LOG_WINDOW_DEFAULT_HEIGHT)` | Body height as a CSS length (Vue default `55vh`). |
| `on_tab_select` | `Option<EventHandler<String>>` | `None` | A tab was clicked (next active key). |
| `on_pause_toggle` | `Option<EventHandler<bool>>` | `None` | The pause control was toggled (next `paused` value). |
| `on_autoscroll_toggle` | `Option<EventHandler<bool>>` | `None` | The autoscroll control was toggled (next `autoscroll` value). |
| `on_clear` | `Option<EventHandler<String>>` | `None` | The clear control was pressed (the active tab key). |
| `on_copy` | `Option<EventHandler<String>>` | `None` | The copy control was pressed (the joined lines). |
| `class` | `String` | `""` | — |

<!-- api:end -->

## アクセシビリティ

- スクロール領域は Vue 側では名前付きの `region` です。`HScrollContainer` は `scrollRole="region"` と、デフォルトでウィンドウタイトル（「Logs」）になる `scrollLabel` を得るので、ログ本体はランドマークナビゲーションで到達でき、名前でアナウンスされます。ミラーの `div.s-log-viewer-scroll` はフォロー状態を `data-follow` として帯びますが、**ロールも名前もありません**。キーボードやスクリーンリーダーのユーザーがそこに見出すのは、名前のないオーバーフローボックスです。同等性が必要なホストは、ミラーの出力をラベル付きの領域で包んでください。
- 4 つのタブトリガーは、表示されているタイトルだけをテキストに持つ素の `<button>` 要素です。`role="tablist"` も `role="tab"` も `aria-selected` も `aria-controls` もありません。アクティブタブは `data-active="true"` だけで示され、支援技術からは見えません。スクリーンリーダーのユーザーは各タブを押せますが、どれが現在かは告げられません。その区別が重要なら、アクティブタブの名前を周囲の見出しに入れるか、ホスト側の CSS 駆動マークアップで `aria-pressed` を加えてください。
- 一時停止 / 自動スクロールのコピーとクリアはアイコンのみのボタンで、それぞれ `title`（「Pause」/「Resume」「Autoscroll」「Copy」「Clear」）を帯び、中のグリフは描画上の詳細です。`title` は名前ではなく説明としてアナウンスされ、タッチでは公開されません。この 4 つはコンポーネント内で最も弱い名前です。i18n キーは Vue では `hikari::log.*`、ミラーでは `components.hk.log_window.*` で、英語のフォールバックは同じです。
- コピー / クリアの無効状態は本物の `disabled` 属性なので、どちらも Tab 順から外され、無言で何もしないのではなく利用不可としてアナウンスされます。
- タブを切り替えてもフォーカスはどこにも動かず、何もアナウンスされません。新しいバッファの行がただ現れるだけです。変更をアナウンスする必要があるなら、ライブリージョンの更新はホストの仕事です。
- 空の状態はスクロール領域内のテキスト（「No log lines yet」）なので、空のタブは壊れたウィジェットではなく空として読まれます。

## 関連コンポーネント

- [Terminal](./terminal.md) — インタラクティブな xterm サーフェスです。収集済みの行のリストではなく、キーボード入力とエスケープシーケンスの処理が必要なストリーム向けです。
