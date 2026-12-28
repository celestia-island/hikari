# スクロール：1 つのスコープ、1 つのアービター

複合ビューは、独立したスクロールボックスの山ではなく、ひとつのサーフェスとして
スクロールします：ポインターの下のスクロールする要素が先に動き、その端を越えて走った
ジェスチャーは同じイベントの中でプライマリビューポートへ着地します。hikari はその調停を
1 つのコンテキスト——`provideScrollScope` とそのアービター——に所有し、複合ビューの
あらゆるスクロール領域は、独自の `overflow-y: auto` でページと争う代わりにこれに
参加します。置き換えられたプライマリ優先の裁定（#1791）は廃止されました：2026-12-28
以降、ポインターの下の panel は余裕がある間ジェスチャーを受け取ります。

## コンテキスト

`provideScrollScope({ id?, root? })` は、スクロールサーフェスを所有するビューの setup で
一度だけ呼ばれます（`HkFaceShell` は document モードでシェルのルートに向けて呼びます。
stage モードでは何も提供しません。フェイスがそれぞれ自分のスクロールを所有するからです）。
提供されるのは 1 つの `ScrollScope`：`HTMLElement -> role` の読み取り専用レジストリ、
`primary` ref（最新の生きたプライマリ登録が自動で満たす）、`register(el, role)`
（呼び出し側の effect スコープが死ぬと自動で登録解除される）、そしてシリアライズ可能な
`debugState()` です。`root` オプションは ref を読む getter です：capture フェーズの
非 passive なホイールリスナーがその要素にインストールされ、要素とともに移るので、
テンプレート ref は setup のあとで解決できます。`useScrollScope()` は最も近いスコープを
返すか `null` を返します。コンポーネントインスタンスの外では決して警告しません。

ロールは 3 つあります：`primary` はビューのメインコンテンツビューポートであり
リレーの宛先、`panel` はポインターが調停する側の領域、`overlay` はそれ以外のすべて
（ポップオーバー、セレクト、モーダル、テーブル）です——オーバーレイスクロールバー
エンジンが自動で登録し、調停されることは決してありません。
`installScrollScopeArbitration(root, scope)` は薄い DOM の殻です。
`arbitrateWheel(registry, primary, event)` はレジストリのスナップショットとイベントの
数値に対する純粋な判定なので、判定表は DOM イベントなしで単体テストできます。
`wheelDeltaPixels(event, pagePx)` はホイールデルタを正規化し（行モードでは
`SCROLL_WHEEL_LINE_PX` を掛ける）、スクロール距離だけに与え、判定には決して与えません。

## アービターの判定表

最初に当たったものが勝ち、ネイティブの判定はどれもブラウザに手を付けません：

- ctrl または meta が押されている → ネイティブ（ブラウザのズームの組み合わせ）。
- `deltaY` が 0、または `|deltaX|` が `|deltaY|` を上回る → ネイティブ（水平方向の
  意図。垂直方向が支配的なジェスチャーだけが調停されます）。
- `composedPath()` に登録済みの要素がない → ネイティブ。
- 最も深いヒットのロールが `panel` でない → ネイティブ（`primary` と `overlay` は
  すでにポインターの最も具体的な意図です）。
- panel がジェスチャーの方向へ使い切られている（移動は最大 0.5px）→ primary に余裕が
  あるときは**変換された距離の全体**が primary へ渡ります。使える primary がなければ、
  panel がイベントをネイティブに保持します。
- panel に余裕がある → panel が**先に**動き、ジェスチャー距離をその残りの範囲に
  クランプした量だけ駆動され、残りは**同じ**イベントの中で primary へリレーされます。

## オーバーレイエンジン、スクロールウィンドウ、レジストラ

`HkScrollContainer` はスクロールする領域を作る標準の方法であり、その `scopeRole` prop は
ロールをオーバーレイエンジンの attach へ転送します：`HkFaceShell` は document モードの
コンテンツビューポートに `primary` を渡し、`HkSidebar` は `panel` を渡し、
`scopeRole` を省略した場合は `overlay` が既定です。スコープを無視するビューも安全です：
`attachOverlayScrollbars` は自分が attach するあらゆるビューポートを `overlay` として
登録するので、どんなスクロール領域も原則としてコンテキストにぶら下がり、調停されることが
なくても同じです。

スクロールウィンドウは `HkScrollContainer mode="windowed"` の仮想化コンテキストです：
自分のサブツリーに向けて `provideScrollWindow(viewportRef, overscanScreens)` を呼び、
`HkWindowedItem` は `useScrollWindow()` を通じてそれを inject します（ウィンドウ化
コンテナの外では `null` を返します）。どちらの関数も `@celestia-island/hikari/runtime`
にあり、ルートバレルにはありません。スクロールプログレスレジストラは 3 番目のスクロール
コンテキストです：`HK_SCROLL_PROGRESS_REGISTRAR` は `HkScrollProgressDock` が提供し、
`HkTable` と `HkCardList` が inject します。ドックはさらにコンテナのビューポートと
ホストキーを inject し、`HkFaceShell` は `ALLOWED` キー（自身の `scrollProgress`
prop）でこの機能を開閉します。

## 動作する例：1 つのスコープ、2 つのスクロール器

このカードはラッパー要素の上に自分自身のスコープを提供し、その中に 1 つの panel と
1 つの primary を置きます。ポインターを左のペインに乗せてスクロールしてみてください：
panel は余裕がある間ジェスチャーを消費し、panel が端に達すると同じジェスチャーが primary
へ続きます——境界で余分なノッチが失われることはありません。

```hikari tsx
import { defineComponent, ref, type CSSProperties } from "vue";
import { HkScrollContainer, provideScrollScope } from "@celestia-island/hikari";

const rows = Array.from({ length: 24 }, (_, index) => `Row ${index + 1}`);
const pane: CSSProperties = { height: "200px", width: "100%" };

export default defineComponent({
  name: "ScrollScopeDemo",
  setup() {
    const root = ref<HTMLElement | null>(null);
    provideScrollScope({ id: "docs-scroll-demo", root: () => root.value });
    return () => (
      <div ref={root} style={{ display: "flex", gap: "12px", height: "220px" }}>
        <div style={{ width: "40%", height: "100%" }}>
          <HkScrollContainer scopeRole="panel" style={pane}>
            <div style={{ display: "grid", gap: "8px" }}>
              {rows.map((row) => (
                <p key={row}>{`Panel ${row}`}</p>
              ))}
            </div>
          </HkScrollContainer>
        </div>
        <div style={{ width: "60%", height: "100%" }}>
          <HkScrollContainer scopeRole="primary" style={pane}>
            <div style={{ display: "grid", gap: "8px" }}>
              {rows.map((row) => (
                <p key={`p-${row}`}>{`Primary ${row}`}</p>
              ))}
            </div>
          </HkScrollContainer>
        </div>
      </div>
    );
  },
});
```

各ペインは自分のオーバーレイスクロールバーと自分のキーボードスクロールを保ちます。
アービターが変えるのはホイールイベントの着地点だけです。スコープは最後の生きたプライマリ
登録から `primary` を読むので、この 2 つのロールが DOM 順に縛られることはありません。

## 動作する例：ウィンドウ化された行

同じコンテナを `windowed` モードにすると、スクロールウィンドウのコンテキストを提供します。
各 `HkWindowedItem` はビューポートとオーバースキャンバッファの内側でのみ本物の
コンテンツを描き、それ以外の場所では計測済みのプレースホルダーを描きます。200 行が
安く済むのは、遠くの行が欠けたコンテンツではなくプレースホルダーだからです。

```hikari tsx
import { type CSSProperties } from "vue";
import { HkScrollContainer, HkWindowedItem } from "@celestia-island/hikari";

const items = Array.from({ length: 200 }, (_, index) => `Windowed row ${index + 1}`);
const pane: CSSProperties = { height: "200px", width: "100%" };

export default () => (
  <HkScrollContainer mode="windowed" overscanScreens={1} style={pane}>
    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
      {items.map((item) => (
        <HkWindowedItem key={item} overscanScreens={1} estimatedHeight={64}>
          <p>{item}</p>
        </HkWindowedItem>
      ))}
    </div>
  </HkScrollContainer>
);
```

ウィンドウの外にある行は、一度計測されるまで推定高さのプレースホルダーを描きます。
コンテナは計測後に `onceFrame` を通じて実際の高さを学び、タイマーには頼りません。

## 誰が消費するか

- **シェル** —— `HkFaceShell` は document モードでスコープを提供し、シェルルートに
  アービターをインストールします。`HkAdminShell` はそれを組み合わせ、同じコンテキストを
  継承します。
- **スクロールするコンポーネント** —— `HkScrollContainer`、`HkSidebar`、`HkDrawer`、
  `HkModal`、`HkPopover`、`HkSelectPanel`、`HkTable`、`HkMasterDetail`、
  `HkNotificationBell`、`HkSearchTrigger`、`HkMarkdownEditor`、
  `HkMarkdownRenderer`、`HkTemplateField`、`HkErrorLanding` が `useScrollScope` を
  読みます。
- **ウィンドウ化ファミリー** —— `HkWindowedItem` はスクロールウィンドウを inject します。
  ウィンドウ自体は `windowed` モードの `HkScrollContainer` が提供します。
- **スクロールプログレスドック** —— `HkScrollProgressDock` がレジストラを提供し、
  `HkTable` と `HkCardList` がそれを inject して行のジオメトリを報告します。
- **下流のホスト** —— lagrange と chest は `useScrollScope` を直接呼ばずに、
  `HkFaceShell` を通じてスコープを継承します。

## ここに属さないもの

どのペインがスクロールするかを決めるために自分のドキュメントレベルのホイールリスナーを
追加するホストは、アービターの分岐です：ポインター優先の裁定、イプシロンの余裕判定、
同じイベントでのリレーを学び直し、1 つのページに 2 つのアービターがあれば互いに争います。
調停されるべきでないペインは単に `overlay` のままにします——オーバーレイスクロールバーが
すでにそれを登録しています。このコンテキストにはまだ Rust のミラーがありません：Rust 側の
`face_shell.rs` は scroll scope を Vue 専用と明示しており、ミラーには tairitsu レジストリと
ホイールフックの作業が必要です。それが着地するまで Rust fence を約束しないでください。

## 関連

- [スクロールコンテナ](../components/scroll-container.md) —— スコープのコンポーネント面。
  `scopeRole`、`mode`、そしてオーバーレイのクロームを備えます。
- [ウィンドウ項目](../components/windowed-item.md) —— ウィンドウ化されたコンテキストの 1 行。
- [スクロールプログレスドック](../components/scroll-progress-dock.md) —— レジストラの提供者と
  そのジャンプサーフェス。
- [サイドバー](../components/sidebar.md) —— `panel` の登録。
- [フェイスシェル](../components/face-shell.md) —— スコープを提供しアービターをインストール
  するドキュメントの所有者。
- [ページクローム：アクションバーの文法](../design/page-chrome.md) —— スクロールコンテキスト
  がその中に住むシェルの文法。
