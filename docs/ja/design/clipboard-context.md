# クリップボード:ファミリー唯一のコンテキスト

クリップボードへの書き込みは、着地したか、していないかのどちらか——フィード
バックはそのどちらであるかを正直に伝えなければならない。ファミリーには
**ひとつ**のクリップボードコンテキストしかない:hikari の clipboard hub。
すべてのコピー経路——Vue hooks、DOM 委譲のドキュメントシェル、組み込み
ランタイム——はこれを通して書き込み、履歴を共有し、独自の
`navigator.clipboard` / `execCommand` シーケンスを決して持たない。

## 正直な書き込みの契約

書き込みは、**着地が検証できた**場合にのみ成功を報告する:

- `navigator.clipboard.writeText` は必ず待つ。promise が履行されることこそ、
  ブラウザがクリップボードにテキストが乗ったと本人が認めた証である。
- 非 secure コンテキストでは textarea + `execCommand("copy")` のフォール
  バックに進み、`execCommand` の返す FALSE は失敗として読む。

この契約が根絶する缺陷——再発を許さない形:何も待たず true を返す
fire-and-forget 書き込み(`writeText(text).catch(() => {}); return true`)と、
falsy な戻り値を無視するフォールバック。両方とも実際に出荷された——lagrange
の `lagrangeCopy` は拒否された書き込みに何ヶ月も成功を報告し、hikari 自身の
フォールバックも #409 まで同じだった。一度も変わっていないクリップボードに
「コピーしました」トーストを出すのは、読者が根拠にして行動する嘘であり、
二度と出荷してはならない。

同期 bool の限界:後続の結果を運べないシグネチャのスロット(tairitsu 境界の
`ClipboardOps::copy_to_clipboard -> bool`)は、非同期の書き込みに対して正直
にはなれない——そこでの `true` は「ブラウザに引き渡した」の意味に限定され、
スロットのドキュメントに明記される。新しい契約はすべて非同期形を取る。

## 唯一のコンテキスト

`getClipboardHub()` は、bundle 内の全呼び出しが共有するモジュールスコープの
シングルトンである:

- `copy(text, { source, record })` —— 唯一の書き込みシーケンス。呼び出しごと
  の履歴オプションを添えられる。
- `history()` —— 確認済みの書き込み、新しい順。リングバッファ(既定 50)に
  `{ text, at, source }` を格納。連続する重複は畳む(新しいタイムスタンプが
  勝つ)。失敗した書き込みは決して記録しない。
- `configureClipboardHub({ historyLimit, recordHistory })` —— ページ全体の
  つまみ。`recordHistory: false` で記録そのものを切る:クリップボードの内容
  がメモリに残すに値しないほどセンシティブなページで、書き込み側が各々判断
  すべきではない。
  `historyLimit` を 0 にすることは同じ意味の全体スイッチであり、呼び出しごとの
  `record: true` でもバイパスできない。
- `subscribe(listener)` —— 確認済み書き込みとクリアのたびに通知される。ホスト
  は「何をコピーしたか」の UI をポーリングなしで出せる。
- `clearHistory()` —— 記録済みの全エントリを消す。
- `writeClipboardText(text)` —— 履歴に触れない素の書き込みシーケンス(テストと、履歴が本当に不要な稀な呼び出し側向けにエクスポート)。
- `clipboardHubConfig()` —— 現在効いている設定の読み取り専用ビュー。

## 誰が消費するか

- **Vue ホスト** —— `useClipboard` / `useClipboardWithToast` は内部で hub に
  委譲する。hooks の公開面は変わらないので、既存の消費者は無編集で履歴と正直
  な書き込みを引き継ぐ。
- **非 Vue の消費者** —— `getClipboardHub` を直接 import すれば、ページ上の
  すべての Vue hook と同じインスタンスを手にする:ひとつの履歴、ひとつの
  書き込みシーケンス。(lagrange ドキュメントシェルの DOM 委譲ハンドラは
  `useClipboardWithToast` hook——その背後に hub——を通って同じシングルトンに
  届く。ホストはどちらの扉からでも入れる。)
- **組み込み vanilla ランタイム**(bundle を import できない inline
  スクリプト)—— 同じ書き込みシーケンスと同じ契約を埋め込み、分岐は両端に
  記す(lagrange の `src/comments/clipboard.ts` を参照)。

## ここに属さないもの

`navigator.clipboard.writeText` や `document.execCommand("copy")` を直接
import するホストは、書き込み経路の分岐である:hub がすでに処理するブラウザ
の癖を学び直し、履歴を迂回し、呼び出しが増えるたびに偽成功の缺陷を再武装する。
例外は bundle にそもそも届かないホスト境界(前述の組み込みランタイム)——
その場合も、契約を大声でコピーする。
