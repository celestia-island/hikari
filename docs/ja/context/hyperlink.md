# ハイパーリンク：ファミリー唯一のコーディネーター

hikari の中でのリンク起動は、`window.open` を呼んだり `location.href` を代入したり
しません：href を分類し、ホストに解決させ、環境を感知する 1 つのオープナー——この
モジュールスコープのコーディネーター——に渡します。ブラウザ側の面は外部 URL を新しい
タブで開き、`mailto:`/`tel:`/その他のスキームを OS に渡します。ネイティブシェルは
外部 URL をシステムブラウザへルーティングし、webview を自分のアプリのオリジンへ
ナビゲートすることを拒否します。ファミリー内のあらゆるアンカーサーフェスが、この
1 つの入口を通ります。

## コンテキスト

`openHyperlink(href, opts?)` は唯一の入口です：`classifyHyperlink(href)` は
`external`、`mailto`、`tel`、`internal`、`other` のどれかを返します。
`useHyperlinkCoordinator()` は、ホストの上書きまたは内蔵の既定値が満たされた現在の
`{ resolve, open }` の組を返します。それからオープナーが走ります。関数は実際に開いた
URL（または起動が飲み込まれた場合は `null`——ホストのリゾルバが null を返す、シェル内の
同一オリジンの内部リンクが拒否される、危険なスキーム、オープナーの失敗）で解決します。
既定のリゾルバは href をそのまま返します。`provideHyperlinkCoordinator(coordinator | null)`
はブートストラップ時にホストの半分を 1 回登録し、`null` は既定値に戻します。

分類は厳格なままです：明示的なスキームを持たないもの（`#section`、相対パスやルートパス）
は `internal`、`http`/`https` は `external`、`mailto` と `tel` はそれぞれの
種類、それ以外のスキームはすべて `other` です。なのでカスタムプロトコル（`vscode:`、
`zoommtg:`、…）は OS のハンドラーに届きます。オープナーはあらゆるナビゲーションの前に
この唯一の入口で危険なスキームのブロックリストを適用します——スクリプトを実行できる
スキームは、難読化された綴りであっても、ホストが供給した `open` に決して届きません
——そしてその検査に答える述語はモジュール内部です（`isDangerousHref` はバレルからの
エクスポートではありません）。`openExternalHyperlink(url)` はネイティブシェルの
オープナーです：ドキュメント化された `__TAURI__` のオープナー、旧来のシェルブリッジ、
`plugin:opener|open_url` の IPC を試し、最後に `window.open` にフォールバックします。

起動には任意の `source`（`markdown`、`about`、または既定の `host`）と、任意の
不透明な `linkContext` タグが載ります。ホストのリゾルバはそのタグを使って解決の範囲を
決めます：chest はベンダー同梱のプロトコル文書に `protocol` とタグ付けし、その相対
リンクをドキュメントサイトに解決させ、ほかのリンクはそのままにします。ホストの半分は
コンポーネントの関心ではなくブートストラップ時の登録なので、生きたカードではなく普通の
`ts` ブロックに置きます：

```ts
import { provideHyperlinkCoordinator } from "@celestia-island/hikari";

provideHyperlinkCoordinator({
  resolve(info) {
    if (info.linkContext === "protocol") {
      return new URL(info.href, "https://docs.celestia.world/meta/").href;
    }
    return info.href;
  },
});
```

リゾルバは開く URL を返すか、`null` を返して起動を飲み込みます。任意の `open(url, info)`
の半分はオープナー自体を置き換え、false の判定や投げられたエラーは拒否されたリンクとして
報告されます。下のデモカードはこの登録を決して呼びません：ページに対してグローバルな
もので、ホストのブートストラップに属します。

## 動作する例：href を分類する

カードは 5 つのサンプル href を純粋関数 `classifyHyperlink` で分類し、生きた開くボタンを
1 つ提供します。ボタンは `openHyperlink("https://example.com")` を呼び、コーディネーター
の内蔵ウェブオープナーが新しいタブを開き、状態行に引き渡した URL を報告します。カード
自体はページを離れません。

```hikari tsx
import { ref } from "vue";
import { classifyHyperlink, openHyperlink } from "@celestia-island/hikari";

const samples = [
  "https://example.com/docs",
  "mailto:help@example.com",
  "tel:+12025550123",
  "./scroll.html",
  "vscode://file/example",
];

export default {
  setup() {
    const opened = ref<string | null>(null);

    function open() {
      void openHyperlink("https://example.com").then((url) => {
        opened.value = url;
      });
    }

    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <table>
          <thead>
            <tr>
              <th>href</th>
              <th>kind</th>
            </tr>
          </thead>
          <tbody>
            {samples.map((href) => (
              <tr key={href}>
                <td>{href}</td>
                <td>{classifyHyperlink(href)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <button type="button" onClick={open}>Open https://example.com through the coordinator</button>
        <p>{`opened: ${opened.value ?? "nothing opened yet"}`}</p>
      </div>
    );
  },
};
```

`classifyHyperlink` は純粋なので、表はあらゆるレンダーのたびに副作用なしで計算されます。
ボタンが唯一の生きたオープナーで、`https://example.com` を新しいブラウザタブで開きます。
`opened` はコーディネーターがオープナーへ引き渡したと報告した URL を示し、ブラウザが
ポップアップを拒否したときはプレースホルダーのまま止まります。

## 誰が消費するか

- **`HkAboutModal`** —— そのアンカーは `openHyperlink(href, { source: "about" })` を
  呼ぶので、webview がナビゲートするのではなく環境が目的地を選びます。
- **`HkMarkdownRenderer`** —— その委譲クリックハンドラーは
  `openHyperlink(href, { source: "markdown", linkContext })` を呼びます。`linkContext`
  prop は描画されたアンカーにタグを付け、chest のプロトコルモーダルは `protocol` を
  渡します。
- **chest のホストサービス** —— `services/hyperlinkCoordinator.ts` は `protocol`
  タグ付きのリンクのために `provideHyperlinkCoordinator({ resolve })` でリゾルバを登録し、
  命令的な外部リンクを `openHyperlink` へルーティングします。
- **ネイティブシェル** —— 既定のオープナーは外部 URL を `openExternalHyperlink` へ
  ルーティングし、同関数は `window.open` より前に Tauri オープナーのブリッジを試します。

## ここに属さないもの

`window.open` を呼んだり `location.href` を代入したりするコンポーネントやホストは、
コーディネーターの分岐です：分類、危険なスキームのチェック、ネイティブシェルの同一
オリジン拒否を迂回し、ログインウィンドウの 404 欠陥をまた開いてしまいます。別の目的地を
必要とするホストは、コンポーネントから `provideHyperlinkCoordinator` を呼ぶ代わりに、
ブートストラップ時に一度 `resolve` と `open` を登録します——コーディネーターは
ページレベルのシングルトンであり、2 回目の登録は静かに 1 回目を置き換えます。

このページは実行時のコーディネーターを所有します。アンカーサーフェスの props と slots は
それぞれのコンポーネントページにあります。`isDangerousHref` はモジュール内部で、公開
されたバレルのエクスポートではないので、ここでは振る舞いとして記録し、import する API
としては記録しません。ハイパーリンクコーディネーターに Rust のミラーはないので、Rust の
フェンスはここに現れません。

## 関連

- [アバウトモーダル](../components/about-modal.md) —— `source: "about"` で
  コーディネーターを呼ぶアンカーサーフェス。
- [マークダウンレンダラー](../components/markdown-renderer.md) —— `linkContext` prop を
  持つ委譲クリックサーフェス。
- [プロトコルモーダル](../components/protocol-modal.md) —— ホストがリンクを `protocol`
  とタグ付けするプロトコル文書モーダル。
- [トーストとオーバーレイ：フィードバックコンテキスト](./toast-and-overlays.md) ——
  姉妹のフィードバックコンテキスト。
- [概要](./overview.md) —— 節のインデックスと起動順序のチェックリスト。
