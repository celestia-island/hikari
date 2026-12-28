# 概要

hikari ランタイムは、ひと握りの共有コンテキストを同梱しています。モジュールスコープの
シングルトン、provide/inject ストア、ドキュメントレベルのインストールフック、そして
それらを保持するレジストリです。これらは、prop を掘り下げて渡したり私有のコピーを
購読したりする代わりに、あるサーフェスが他のサーフェスと共有する状態です。この節は
それらのコンテキストの地図であり、残りの各ページがそれぞれ 1 つのコンテキストを端から
端まで所有します。

## 4 つの種類

コンテキストは 4 つの形のいずれかであり、形によって誰がそれを所有できるかが決まります：

- **provide/inject コンテキスト** —— コンポーネントが自身の setup で提供する
  `InjectionKey` を、子孫が `use*` フックを通じて読みます。スクロールスコープ、
  スクロールウィンドウ、スクロールプログレスレジストラ、アクションバー、メニューグループの
  状態、コンテキストメニュー、2 つの独立した接続プローブがここに属します。1 つのページ上の
  2 つの独立したシェルがこのうち 1 つを共有することは、決してありません。
- **インストールフック** —— ドキュメントまたはアプリに一度だけ入り、破棄ハンドルを
  返す入口：ツールチップとタッチヒントのブリッジ、画像フォールバック、タップハイライト、
  履歴とナビゲーションの安全網、ソフトナビゲーション、エラー報告、reduced-motion の
  ラッチ。ページを一度だけパッチするか観察し、2 度インストールしても無害です。
- **モジュールレベルのリアクティブシングルトン** —— プロバイダを持たず、書き出された
  関数を通じてすべての消費者が届くページ全体のストア：i18n、テーマ、フォント、
  clipboard hub、ハイパーリンクコーディネーター、トーストファミリー、各スケジューラー、
  ページライフサイクル。
- **レジストリとホスト共有テーブル** —— モジュールレベルの Map と、コンテキストそれ自体を
  列挙するランタイムレジストリ：テーマのトークングループ、デコとシェーダーのプリセット、
  壁紙サーフェスのソース、アイコンパック、メッセージングのトランスポート、そして
  「コンテキストのコンテキスト」（`reportHkRuntime` とその読み手）。

## ランタイムレジストリ：コンテキストのコンテキスト

すべてのモジュールレベルコンテキストは、初めてインストールされたとき、初めて使われた
とき、または import されたときに、ひとつのレジストリへ自己申告します：id、種類
（`context`、`hook`、`bus`、`plugin`）、説明、登録とパルスのタイムスタンプ、生きた
`read()` スナップショット、そして任意の `write()` 面です。各サブシステムの登録 API は
変わっていません——申告は内部の副作用です——ので、レジストリは「どのコンテキストが
生きていて何を保持するか」をひとつの場所から答えます。

`useHkRegistry()` はリアクティブな `entries` リストを、より低水準のヘルパーと並べて
返します：`listHkRuntime()`（素の状態クローン）、`getHkRuntimeEntry(id)`、
`readHkRuntime(id)`（import せずに別サブシステムの生きた状態を読む）、
`writeHkRuntime(id, op)`（プラグイン風に操作する）、`hkRuntimeSnapshot()`（JSON 安全な
全量ダンプ）、そしてコンテキスト自身のための `reportHkRuntime(id, report)` です。下の例は、
読む前に遅延登録のトーストコンテキストが存在するよう `useToast()` を呼び、それからこの
実行中のページのレジストリが保持するものを一覧します。

```hikari tsx
import { computed } from "vue";
import { useHkRegistry, useToast } from "@celestia-island/hikari";

export default {
  setup() {
    // The registry reports lazily: this call registers the toast context.
    useToast();
    const { entries } = useHkRegistry();
    const rows = computed(() =>
      entries.value.map((entry) => ({
        id: entry.id,
        kind: entry.kind,
        status: entry.status,
        pulses: entry.pulses,
      })),
    );
    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <p>{`Registered contexts: ${rows.value.length}`}</p>
        <table>
          <thead>
            <tr>
              <th>id</th>
              <th>kind</th>
              <th>status</th>
              <th>pulses</th>
            </tr>
          </thead>
          <tbody>
            {rows.value.map((row) => (
              <tr key={row.id}>
                <td>{row.id}</td>
                <td>{row.kind}</td>
                <td>{row.status}</td>
                <td>{row.pulses}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  },
};
```

この表は固定サンプルではなく生きたレジストリです：ドキュメントシェルがすでにインストール
した各コンテキストが、実際の id とパルス数とともに現れ、この節のほかのデモが何か
サブシステムを登録すればここに 1 行増えます。

## provide/inject の例：メニューグループの状態

サイドバーグループの折りたたみは、最も小さな provide/inject コンテキストです。
`HkFaceShell` は `provideMenuGroupState()` を無条件に呼びます。`HkSidebar` はそれを
inject し、シェルの外にいる場合は自分で 1 つ提供します。`HkMenu` はそれを読み、レールの
クロスフェード再マウントをまたいでグループの折りたたみを保持します。サイドバースロットを
所有し自ら内容を書くホストは、自分の setup 層から連鎖を始めます。スロット内容の親は
シェルではなくホストだからです。上にストアがなければ `useMenuGroupState()` は `null` を
返します。

この例は 1 つのコンポーネントの setup からストアを提供し、子から読みます。ボタンは
ユーザーの言葉をその共有ストアに記録します——`HkMenu` がサイドバーのレール反転を
またいで保持するのと同じ折りたたみです。

```hikari tsx
import { defineComponent } from "vue";
import { provideMenuGroupState, useMenuGroupState } from "@celestia-island/hikari";

const GroupReader = defineComponent({
  name: "GroupReader",
  setup() {
    const store = useMenuGroupState();
    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <p>{`members = ${String(store ? store.get("members") : "no store above")}`}</p>
        <button type="button" onClick={() => { store?.set("members", true); }}>Open the group</button>
        <button type="button" onClick={() => { store?.set("members", false); }}>Close the group</button>
      </div>
    );
  },
});

export default defineComponent({
  name: "MenuGroupDemo",
  setup() {
    provideMenuGroupState();
    return () => <GroupReader />;
  },
});
```

読み手は `members = undefined` から始まり、それは「まだ触れていない」という意味です。
ボタンのどちらかが書き込むまで折りたたみは存在せず、ストアはレールの反転がマウントする
どの世代にとっても 1 つのオブジェクトです。

## インデックス

すべてのコンテキストには所有ページがちょうど 1 つあります。この表はコンテキストをその
ページへ対応付けます。節の外を指す行は、文法がすでに別の場所に家を持ち、ここで複製しない
コンテキストです。

| コンテキスト | 所有ページ |
| --- | --- |
| スクロールスコープ、アービター、スクロールウィンドウ | [スクロール：1 つのスコープ、1 つのアービター](./scroll.md) |
| クリップボードハブとコピー契約 | [クリップボード:ファミリー唯一のコンテキスト](./clipboard.md) |
| MPA ホストのためのソフトナビゲーション | [ソフトナビゲーション:ファミリー唯一のルーターコンテキスト](./soft-navigation.md) |
| i18n シングルトンとロケールカタログ | [i18n：ロケールコンテキスト](./i18n.md) |
| テーマ、フォント、壁紙、テーマレジストリ | [テーマ：ドキュメントコンテキストとフォント](./theme.md) |
| トーストファミリー、オーバーレイ、ポップアップマネージャー、メッセージング | [トーストとオーバーレイ：フィードバックコンテキスト](./toast-and-overlays.md) |
| フレーム、cron、interval バスとページライフサイクル | [フレームバスとタイマーバス：共有スケジューラー](./frame-bus.md) |
| ハイパーリンクコーディネーター | [ハイパーリンク：ファミリー唯一のコーディネーター](./hyperlink.md) |
| アクションバー（provide/inject） | [ページクローム：アクションバーの文法](../design/page-chrome.md) と `useActionBar.ts` |
| 通知ジャーナルの設計 | [通知センター：閉じる文法](../design/notification-center.md) |
| Rust の `ThemeProvider` と `ThemeContext` | [テーマシステム](../system/theme.md) |
| フォントトークンのルール | [Font Stacks](../guides/fonts.md) |
| Rust の i18n と `use_i18n()` ガイド | [I18n](../guides/i18n.md) |
| アニメーションライブラリとプリセット | [アニメーションシステム](../guides/01-animation-system.md) と [アニメーション](../system/animation.md) |
| コンポーネントごとの契約 | 各コンテキストページの「誰が消費するか」リストがリンクするコンポーネントページ |

## 起動順序とホストのチェックリスト

ホストは共有コンテキストを決まった順序で描き上げます。詳細は各ページにあり、ここはその
要約チェックリストです：

- 初回描画の前に `initTheme()` と `initFontContext()`。ホストが背景を望む場合は
  `initWallpaper(...)`。
- ホストの言語と独自の名前空間には `setLocale(...)` と `mergeMessages(...)`。
- ドキュメントブリッジ——`installHkTooltipBridge`、`installHkTouchHintBridge`、
  `installHkImageFallback`、`installHkTapHighlight`——はドキュメントごとに一度、
  タイトルや画像を表示し得る初回描画の前に。
- `useReducedMotion()` は起動時に一度。コンポーネントごとのフックではなくラッチです。
- `installSoftNavigation(host, options)` は MPA ページごとに一度。ルーターがある場合は
  履歴とナビゲーションの安全網、そして `createAuthGuard` も一緒に。
- フィードバックホストはシェルレベルで一度マウントする：`<HToast />`、
  `<HBlockingToast />`、`<HEmergencyAlert />`、`<HkScreenIdentifyHost />`、
  `<HkProgressDialog />`、`<HkNotificationBell />`。
- ホストストアを提供する：ヘッダーを所有するシェルで `provideActionBar()`、ホスト所有の
  サイドバースロットの上で `provideMenuGroupState()`、接続ウィジェットには
  `HK_CONNECTION_PROBE` と `HK_ENGINE_HEALTH`、ルートに `<HkContextMenuProvider>`、
  アプリクロームには `provideHyperlinkCoordinator(...)` と `configurePopupInsets(...)`。

## ここに属さないもの

この節はコンテキストを索引するだけであり、コンポーネントの契約、アクションバーの文法、
Rust クレートのチュートリアルを繰り返しません。アクションバーのスロット順は
[ページクローム：アクションバーの文法](../design/page-chrome.md)にあり、実行時の順序は
`useActionBar.ts` の `SLOT_RANK` です。通知ジャーナルの文法は
[通知センター：閉じる文法](../design/notification-center.md)、Rust のテーマプロバイダーは
[テーマシステム](../system/theme.md)、フォントトークンのルールは
[Font Stacks](../guides/fonts.md)、Rust の i18n ガイドは [I18n](../guides/i18n.md)、
アニメーションの API とプリセットは各アニメーションページにあります。コンテキストが
コンポーネントサーフェスを出荷する場合、その props と slots はそのコンポーネントページが
所有し、コンテキストページは複製せずリンクします。

## 関連

- [ページクローム：アクションバーの文法](../design/page-chrome.md) —— アクションバー
  コンテキストの文法とスロットの所有ページ。
- [通知センター：閉じる文法](../design/notification-center.md) ——
  通知ジャーナルの設計の所有ページ。
- [テーマシステム](../system/theme.md) —— Rust のテーマクレートのプロバイダーとトークン。
- [Font Stacks](../guides/fonts.md) —— 3 つのフォントトークンの役割。
- [I18n](../guides/i18n.md) —— Rust の i18n ガイド。
- [アニメーションシステム](../guides/01-animation-system.md) と
  [アニメーション](../system/animation.md) —— アニメーションライブラリとプリセット。
- [フェイスシェル](../components/face-shell.md) と [管理シェル](../components/admin-shell.md) ——
  スクロールスコープ、メニューグループの状態、アクションバーを提供するシェル。
