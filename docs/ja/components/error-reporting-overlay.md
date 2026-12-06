---
title: エラー報告オーバーレイ
icon: bug
component:
  layer: layer3
  group: status-feedback
  order: 100
  vue: HkErrorReportingOverlay
---

# ErrorReportingOverlay

`HkErrorReportingOverlay` は、ほかが捕捉しなかったエラー用のビューポート全体の乗っ取りです。暗くした全画面のレイヤーに [ErrorLanding](./error-landing.md) のカードを 1 枚載せ、Vue アプリのクラッシュ、`window` の未捕捉エラー、未処理の promise 拒否、あるいはアプリが起動する前に **サーバー** が文書に注入した判定を扱います。

これを手でマウントすることはほとんどありません。通常の経路はインストール時の 1 行、`app.use(createErrorReporting())` です。これが捕捉チャネルを配線し、このオーバーレイを `document.body` 上の小さな専用アプリインスタンスでマウントします。ホストのツリー自体がクラッシュしても表示が残るのはそのためです。

- 「裸のエラーが訪問者に届くことは決してない」ことが要件であるときに使います。起動後にクラッシュするものと、その前にサーバーが言っていたものです。
- 単独で失敗しうる領域は、代わりに [ErrorBoundary](./error-boundary.md) で包むべきです。バウンダリは 1 つのペインを代償にし、乗っ取りはページを代償にします。
- オーバーレイはエラーファミリーの実行時の半分です。カードは [ErrorLanding](./error-landing.md) で、ファミリーの 3 人目は [ErrorBoundary](./error-boundary.md) です。

このコンポーネントは **Vue 専用** です。Rust クレートには報告プラグインもオーバーレイのミラーもありません。

## インポート

```tsx
import {
  HkErrorReportingOverlay,
  createErrorReporting,
  reportGlobalError,
  clearGlobalError,
  type HkErrorReportingOptions,
  type HkReportedError,
} from "@celestia-island/hikari";
```

`HkErrorReportingOverlay` 自体は **プロップを取りません**。モジュールレベルの報告状態と、最も最近のインストールのオプションから描画します。その公開サーフェスは、それを囲む関数群です。

## プラグインのインストール

`createErrorReporting(options)` は普通の Vue プラグインを返すので、捕捉スタック全体が 1 回の `app.use(...)` になります。

- `app.config.errorHandler` は、描画ツリー、watchers、ライフサイクルフック、非同期コンポーネントの読み込みが投げたものを捕捉します。既存のハンドラーは捨てずに **連鎖** します。それが先に走り、そこで投げても報告はやはり発火します。
- `window` の `error` イベントは Vue の外のスクリプトエラーを捕捉します。1 つのケースは意図的に捨てます。ブラウザーが `"Script error."` と潰し、`error` オブジェクトが null のエラーは警告としてログし無視します。クロスオリジンのスクリプト（ユーザースクリプト、ブラウザー拡張）はこのページのクラッシュではなく、記録は行動可能なものを何も運ばないからです。
- `unhandledrejection` は誰も待たなかった promise を捕捉します。
- インストールは同時に、**この文書に対するサーバーの判定を確定させます**。ナビゲーションがエラーで答えられたとき、サーバーは JSON アイランドを通してそれを渡し、インストールはそれを 1 回読んで消費し、即座にその着地点を起こします。ホストのツリーが何かを描画したりリダイレクトしたりする前にです。

2 つのオプションがチャネルを狭めます。`captureWindow` と `captureRejection`（どちらも既定 `true`）、また `shouldReport(err, source)` はエラーを完全に捨て（オーバーレイなし、`onError` もなし）、`onError(err, source)` はテレメトリのフックとして、受け入れたすべてのエラーについて発火します。着地点がすでに出ているあいだに届いたものも含みます。

マウント自体も保護されています。オーバーレイのマウント中に失敗した場合はログして片付け、別の報告への再帰にはなりません。また window のリスナーは文書ごとに一度だけしかインストールされません。

```tsx
// Entry point — once, before the app mounts:
const app = createApp(Root);
app.use(createErrorReporting({ onError: (err, source) => report(err, source) }));
app.mount("#app");
```

この例は意図的に何もしません。ドキュメントのプレビューからプラグインをインストールするとグローバルなリスナーを付け、body レベルのアプリをマウントしてしまい、どちらもプレビューが安全に片付けられません。以下の節ではホストが行う呼び出しを示します。

## 手動での発火、クリア、報告

命令的な境界は 3 つの関数です。

- `reportGlobalError(err, source = "manual")` はどこからでも着地点を起こします。SPA がすでに立ち上がったあとで判断する致命的なフォールバックのサーフェスは、乗っ取りを手書きする代わりにここへ回せます。
- `clearGlobalError()` は着地点を閉じ、オーバーレイのアプリを解体します。
- `resetErrorReportingForTests()`（テスト専用）はシングルトン、リスナー、オーバーレイのアプリをリセットします。製品コードから呼ばないでください。

報告は **最初のエラーが勝つ** 方式です。着地点が出ているあいだ、後から来たエラーもログされ `onError` にも届きますが、カードを差し替えることはありません。連鎖する後続のエラーが、1 つのクラッシュカードをエラーごとにちらつかせないのはこのためです。

クリアしても何かをアンインストールするわけではありません。リスナーは付いたままで、次に受け入れたエラーが着地点を再び起こします。

```hikari tsx
import { clearGlobalError, reportGlobalError } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const trail = ref("nothing yet");
const stack: CSSProperties = { display: "grid", gap: "8px", justifyItems: "start" };

export default () => (
  <div style={stack}>
    <button type="button" onClick={() => { trail.value = "raised"; reportGlobalError(new TypeError("boom"), "manual"); }}>
      Raise the landing
    </button>
    <button type="button" onClick={() => { trail.value = "cleared"; clearGlobalError(); }}>
      Clear it
    </button>
    <span>{trail.value}</span>
  </div>
);
```
最初のボタンは記録するだけ、2 つ目は本物の着地点を起こし、3 つ目はそれをクリアします。ローカルのリストがその違いを 1 枚のカードで見えるようにします。

## カードが示すものと、ホスト自身のカード

組み込みのカードは `page` モードの着地点で、正規化された記録から給餌されます。

- `code` はエラーの名前で、`status` があるのは **サーバー** からの引き継ぎのときだけです。実行時のエラーが `HTTP {n}` チップを得ることは決してなく、投げられたオブジェクトがたまたま `status` フィールドを持っていても同じです。
- `title` は `options.title` か「Something went wrong」、`description` は `options.describe(err)` かエラー自身のメッセージで、「An unhandled error occurred」にフォールバックします。
- `copyText` はプレーンテキストの記録です。見出し（サーバーからの引き継ぎでは `HTTP {status}` の接頭辞付き）にスタック、ソース、Vue の `info` 文字列が続き、サーバーからの引き継ぎでは整形出力したレスポンス本文になります。
- 詳細ペインには `{ name, message, source, stack?, info? }` の [JsonTree](./json-tree.md)、サーバーからの引き継ぎでは `{ status, code, message, response? }` が入ります。
- アクションは「Back to home」と「Retry」です。ホームは既定で `window.location.assign("/")` で、`homeHref: false` のとき隠されます。再試行は既定で完全な `window.location.reload()` です。`onHome` / `onRetry` はどちらも置き換えます。

トーンはステータスに従います。4xx はクラッシュではなくリクエスト側の問題なので、カードは `warning` で出ます。5xx と、ステータスのないすべての実行時エラーは `error` のままです。

`options.landing(err)` はカード全体をホスト自身のものに差し替えます。乗っ取りのシェル、捕捉チャネル、クラッシュを生き延びるマウントはすべて残り、組み込みのカードとそのアクションは完全に退きます。そして `title`、`describe`、`homeHref`、`onHome`、`onRetry` はすべて無視されます。

`[D]` オーバーレイは乗っ取りの中に自前の `<HToast teleport={false} />` を描画します。乗っ取りはファミリーのオーバーレイのルートより上にあり、teleport されたトーストは不透明な背景の下に描かれてしまうからです。ホストが組み立てた `landing` がトーストを押し出すなら、自前のインプレースのトーストをマウントする必要があります。

```tsx
// Opting into a host card: the shell, the channels and the takeover stay hikari's.
app.use(
  createErrorReporting({
    landing: (err) => <ConsoleErrorCard report={err} />,
    onError: (err, source) => report(err, source),
  }),
);
```

<!-- api:start -->
## API

### Vue

<!-- api:end -->

## アクセシビリティ

- 乗っ取りのルートは `role="alertdialog"`、`aria-live="assertive"`、`aria-modal="true"` を持つ `div.hk-error-reporting-overlay` です。`aria-label` も `aria-labelledby` も持たないので、シェル自身は名前を読み上げません。保持する内容はカードの `h1` の見出しから始まります。
- `aria-modal="true"` は背後を inert だと宣言し、実際に乗っ取りはそれを覆います。ここでは Escape でも背景の押下でも閉じられません。出口はカード自身のアクションで、それはホストのもの（または既定の home と retry）です。
- オーバーレイはフォーカス管理をしません。フォーカスを中へ動かすことも、閉じ込めることもありません。クラッシュしたツリーにフォーカスがあったキーボード利用者は、もう存在しないかもしれない要素の上に残され、次の Tab は文書の先頭から始まります。本物のダイアログの契約が必要なら、それはホスト自身の関心事です。
- カードのアクション行は `aria-live="polite"` で、その領域自体が assertive のシェルの中にあります。したがってアクション行に着地したメッセージは polite な行によって読み上げられ、その周りのシェルはすでに注意を要求しています。
- クロスオリジンで隠されたスクリプトエラーは意図的に無視されます。何も読み上げられず、コンソールに警告が 1 行出るだけです。
- 報告は最初のエラーが勝つ方式なので、連鎖する後続のエラーが assertive な領域に流れ込むことはありません。カードはエピソードごとに 1 回だけ起こされます。

## 関連コンポーネント

- [ErrorLanding](./error-landing.md) — 乗っ取りの中のカード。
- [ErrorBoundary](./error-boundary.md) — ページ全体を代償にすべきでないエラーのための、サブツリー単位のガード。
- [JsonTree](./json-tree.md) — 生の詳細ペインのビューアー。
