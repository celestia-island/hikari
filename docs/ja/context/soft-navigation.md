# ソフトナビゲーション:ファミリー唯一のルーターコンテキスト

サイト内ジャンプは、その場でページを差し替えるか、完全なナビゲーションになるかの
どちらか——そしてあらゆる失敗は完全なナビゲーションに着地しなければならず、死んだ
ページに着地してはならない。ファミリーには**ひとつ**のソフトナビゲーションコンテキスト
しかない：hikari の `runtime/softNavigation.ts`。白フラッシュのないジャンプを望む
あらゆる MPA ホスト——今日の lagrange ドキュメントシェル、将来のあらゆるホストランタイム
——はこれをインストールし、コールバックをふたつ配線し、独自の fetch/swap/フォールバック
シーケンスを決して持たない。

## フォールバックのはしご

ソフトナビゲーションは最適化であり、正しさの依存には決してならない。あらゆる失敗は
完全なブラウザナビゲーション（素の MPA 経路）に着地する：

- **インストール前** —— ホストが起動する前のプログラム的な `navigateTo` は
  `location.assign` に乗る。
- **ゲート** —— 同一オリジンのドキュメントでない URL（クロスオリジン、非 `.html`）は、
  自らのゲートで素のナビゲーションに乗る。
- **fetch/パースの失敗** —— 古いページはまだ生きている。`location.assign` が
  再ナビゲートする。
- **解体後の swap 失敗**（シェルマウントの消失、throw する update コールバックでその
  リトライも失敗）—— `location.assign` が正直な出口である：対象ページ自身の起動時
  リカバリが、まっさらなドキュメントに対して走る。
- **swap 後のマウント失敗** —— 同じく `location.assign`。以前の挙動（ログを出して先へ
  進む）は「URL は進んだがページは死んでいる」を残した：起動契約はもはやそれを満たせない
  ドキュメントで実行済みであり、回復するものは何もなかった。フレッシュなロードが契約全体
  を再実行する。

## コミットの順序は荷重を担う

View Transition の下では、update コールバック——したがって DOM の swap——は
**遅延**される。`updateCallbackDone` が落ち着く前に history を push しホストの mount を
再実行すると、**古い**マークアップをハイドレートしてしまう：読者は何も配線されていない
新しいコンテンツを見ることになり、このルーターが取り除く白フラッシュよりも厳密に悪い。
パイプラインは `pushState` + `rerun` の**前に** `updateCallbackDone` を待つ（実
Chromium で計測済み。happy-dom には View Transition がないため、この欠陥は
lagrange #224 で六回の全緑レビューを生き延びた）。

**解決済み**の `updateCallbackDone` は「コールバックが走った」を意味し、「swap が
着地した」は意味しない——シェルが消失すれば、完全に解決したトランジションの中で swap は
false を返す。コールバックの判定は await を越えて渡り、失敗したコミットはフォールバックの
はしごに引き渡し直される。

## 唯一のコンテキスト

`installSoftNavigation(host, options)` はページごとに一度だけパイプラインをインストール
する（二度目のインストールは警告を出した上で no-op——最初に登録したホストを保持し続ける）：

- `applyPayload(payload)` / `applyMarkup(markup)` —— ふたつの swap ライター（実際の
  ホストは payload と markup を別々のノードに置く）。false を返すとノードの消失を報告する。
  ルーターは失敗をその場で呑み込むのではなく、フォールバックへ回る。
- `unmountPage()` —— あらゆる markup 書き込みの**前に**、出ていくページの生きたアプリを
  解体する。
- `rerun()` —— swap 済みのドキュメントを生かす。rejection はフォールバックのはしごに
  乗る。
- `select(doc)` —— 任意。取得したドキュメントから部品を抽出する。既定では
  `#lagrange-page-data`（payload）と `#app`（markup）——ドキュメントシェルの形——を
  読む。
- `applyMeta(doc)` —— 任意。既定では取得したドキュメントから `document.title`、
  `<html lang>`、meta description を書く。古いページのタブタイトルと言語を置き去りに
  するソフトナビゲーションは欠陥である（この既定が塞ぐ lagrange #224 の残り）。
- `onPush()` —— 任意。既定ではフレッシュなナビゲーションのときビューポートを先頭へ
  スクロールする（戻る/進むのエントリはブラウザの `scrollRestoration` を通じて自らの
  スクロール位置を復元する）。
- `options.documentSuffix` —— ソフトナビゲート可能な pathname の接尾辞。既定は
  `".html"`。

`navigateTo(href)` はプログラム的な入口である（サイドバーのリンク、ロケールピッカー）：
インストール前は `location.assign` に乗り、インストール後はクリックと同じパイプラインを
走らせる。インターセプトは、修飾キー付きクリック、非主ボタン、`target` != `_self`、
`download` リンク、**フラグメントを持つ全てのターゲット**（pushState のコミットでは
フラグメントスクロールを提供できない——ブラウザの hash-jump は実ナビゲーションでのみ
走る。そのためフラグメントリンクは全ページナビゲーションに乗り、スクロールはネイティブに
処理される）、クロスオリジン / 非ドキュメントの href を除外する。

パイプラインはインストール時にランタイムレジストリ（`readHkRuntime("softNavigation")`）
へ自己申告し、ソフトナビゲーションのたびに、そして完全なナビゲーションへのフォールバック
のたびにパルスを打つので、現場での発生回数を数えられる。

## 動作する例

既定の形はエクスポートされているので、ホストはドキュメントシェルのセレクターを書き直す
代わりに再利用できます。カードはマウント時に小さなサンプルドキュメントをパースし、
`defaultSelect` が抽出したものを表示します：`#lagrange-page-data` の payload JSON と、
`#app` の中の markup です。

```hikari tsx
import { onMounted, ref } from "vue";
import { defaultSelect } from "@celestia-island/hikari/runtime";

const sampleHtml = `<!doctype html>
<html lang="en">
  <head><title>Components — Button</title></head>
  <body>
    <script id="lagrange-page-data" type="application/json">{"page":"button"}</script>
    <div id="app"><main>Button page body</main></div>
  </body>
</html>`;

export default {
  setup() {
    const payload = ref<string | null>(null);
    const markup = ref<string | null>(null);

    onMounted(() => {
      const doc = new DOMParser().parseFromString(sampleHtml, "text/html");
      const selected = defaultSelect(doc);
      payload.value = selected ? selected.payload : null;
      markup.value = selected ? selected.markup : null;
    });

    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <p>{`payload: ${payload.value ?? "not read yet"}`}</p>
        <p>{`markup: ${markup.value ?? "not read yet"}`}</p>
      </div>
    );
  },
};
```

どちらのノードも持たないドキュメントでは `defaultSelect` は `null` を返し、パイプラインは
それを「そのページを描けないホスト」として扱い、ナビゲーションを完全ナビゲーションの
フォールバックに渡します。`doc` 引数はパイプラインがすでに取得したパース済みの対象
ドキュメントです——コールバックが自ら取得することはありません。

ドキュメント化されたシェルは起動時にパイプラインをインストールします。生きたカードが
`installSoftNavigation` を再び呼んではなりません（2 回目のインストールは警告を出し、
最初のホストを保ちます）。`navigateTo` はインストール済みのシェルが公開するプログラム的な
入口であり、下のボタンはドキュメントシェル自身のインストールを使って別のページへその場で
ジャンプします。

```hikari tsx
import { navigateTo } from "@celestia-island/hikari/runtime";

export default () => (
  <div style={{ display: "grid", gap: "8px" }}>
    <button
      type="button"
      onClick={() => { void navigateTo("../components/button.html"); }}
    >
      Open the Button page through soft navigation
    </button>
    <p>Clicking leaves this page without a white flash; the docs shell swaps it in place.</p>
  </div>
);
```

クリックするとこのページを離れます：ドキュメントシェルはすでにコンテキストをインストール
しているので、`navigateTo` は `location` を代入する代わりに、その fetch、swap、
コミット順序に乗ります。まだルーターをインストールしていないホストでは、同じ呼び出しが
`location.assign` にフォールバックします——上のフォールバックのはしごの最初の段です。

## 誰が消費するか

- **lagrange ドキュメントシェル** —— `applyPayload`/`applyMarkup` を
  `#lagrange-page-data` スクリプトタグと `#app` マウントポイントに、`rerun` をページ
  セットアップに配線し、サイドバーとロケールピッカーのために `navigateTo` を import
  する。fetch/swap のコードは一切持たない。
- **将来のあらゆる MPA ホスト** —— 同じモジュールスコープのパイプラインを import すれば、
  同じフォールバックのはしご、同じコミット順序、同じインターセプトゲートを手にする。

## ここに属さないもの

サイト内ジャンプのために `fetch` + `innerHTML` の swap + `history.pushState` を
import するホストは、ルーターの分岐である：ランタイムがすでに処理する VT の順序、古い
ナビゲーションの破棄、フォールバックのはしごを学び直し、呼び出しが増えるたびに死んだ
ページの欠陥を再武装する。例外は bundle にそもそも届かないホスト境界——その場合も、
契約を大声でコピーする。

## 関連

- [概要](./overview.md) —— 節の地図と起動順序のチェックリスト。
- [クリップボード:ファミリー唯一のコンテキスト](./clipboard.md) —— 同じ手順で移って
  きた姉妹 MPA コンテキスト。
- [フェイスシェル](../components/face-shell.md) —— ホストの select が swap するマウント
  ポイントを持つシェル。
- [ページクローム：アクションバーの文法](../design/page-chrome.md) —— ソフト
  ナビゲーションが一貫させなければならないページクローム。
