# クリップボード:ファミリー唯一のコンテキスト

クリップボードへの書き込みは、着地したか、していないかのどちらか——フィードバックは
そのどちらであるかを正直に伝えなければならない。ファミリーには**ひとつ**のクリップボード
コンテキストしかない：hikari の clipboard hub。すべてのコピー経路——Vue hooks、
DOM 委譲のドキュメントシェル、組み込みランタイム——はこれを通して書き込み、履歴を共有し、
独自の `navigator.clipboard` / `execCommand` シーケンスを決して持たない。

## 正直な書き込みの契約

書き込みは、**着地が検証できた**場合にのみ成功を報告する：

- `navigator.clipboard.writeText` は必ず待つ。promise が履行されることこそ、ブラウザが
  クリップボードにテキストが乗ったと本人が認めた証である。
- 非 secure コンテキストでは textarea + `execCommand("copy")` のフォールバックに進み、
  `execCommand` の返す FALSE は失敗として読む。

この契約が根絶する欠陥——再発を許さない形：何も待たず true を返す fire-and-forget
書き込み（`writeText(text).catch(() => {}); return true`）と、falsy な戻り値を無視する
フォールバック。両方とも実際に出荷された——lagrange の `lagrangeCopy` は拒否された
書き込みに何ヶ月も成功を報告し、hikari 自身のフォールバックも #409 まで同じだった。
一度も変わっていないクリップボードに「コピーしました」トーストを出すのは、読者が根拠に
して行動する嘘であり、二度と出荷してはならない。

同期 bool の限界：後続の結果を運べないシグネチャのスロット（tairitsu 境界の
`ClipboardOps::copy_to_clipboard -> bool`）は、非同期の書き込みに対して正直にはなれない
——そこでの `true` は「ブラウザに引き渡した」の意味に限定され、スロットのドキュメントに
明記される。新しい契約はすべて非同期形を取る。

## 唯一のコンテキスト

`getClipboardHub()` は、bundle 内のすべての呼び出し側が共有するモジュールスコープの
シングルトンである：

- `copy(text, { source, record })` —— 唯一の書き込みシーケンス。呼び出しごとの履歴
  オプションを添えられる。
- `history()` —— 確認済みの書き込み、新しい順。リングバッファ（既定 50）に
  `{ text, at, source }` を格納。連続する重複は畳む（新しいタイムスタンプが勝つ）。
  失敗した書き込みは決して記録しない。
- `configureClipboardHub({ historyLimit, recordHistory })` —— ページ全体のつまみ。
  `recordHistory: false` で記録そのものを切る：クリップボードの内容がメモリに残すに
  値しないほどセンシティブなページで、書き込み側が各々判断すべきではない。
  `historyLimit` を 0 にすることは同じ意味の全体スイッチであり、呼び出しごとの
  `record: true` でもバイパスできない。
- `subscribe(listener)` —— 確認済み書き込みとクリアのたびに通知される。ホストは
  「何をコピーしたか」の UI をポーリングなしで出せる。
- `clearHistory()` —— 記録済みの全エントリを消す。
- `writeClipboardText(text)` —— 履歴に触れない素の書き込みシーケンス（テストと、履歴が
  本当に不要な稀な呼び出し側向けにエクスポート）。
- `clipboardHubConfig()` —— 現在効いている設定の読み取り専用ビュー。

## 動作する例

フックの経路は、どの Vue コンポーネントも使うものです：`useClipboardWithToast` は
`useClipboard` を包み、書き込みを hub に委譲し、ローカライズされた成功または失敗の
トーストを押し込みます。下のカードは 1 行をコピーします。トーストは、その書き込みが実際に
着地したかどうかを、現在の言語で伝えます。

```hikari tsx
import { ref } from "vue";
import { HToast, useClipboardWithToast, useToast } from "@celestia-island/hikari";

export default {
  setup() {
    const toast = useToast();
    const clipboard = useClipboardWithToast(toast);
    const copied = ref(false);

    async function write() {
      copied.value = await clipboard.copy("hikari copy contract", "Copied the sample line");
    }

    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <button type="button" onClick={() => { void write(); }}>
          Copy the sample line
        </button>
        <p>{copied.value ? "The write landed." : "Nothing written yet."}</p>
        <HToast />
      </div>
    );
  },
};
```

カードの中の何も `navigator.clipboard` や `execCommand` に直接触れていません：書き込みを
実行するのは hub であり、ページ全体の履歴に記録し、購読者に通知します。
`useClipboardWithToast` は `hikari::clipboard.copied` と
`hikari::clipboard.copyFailed` から 2 つのメッセージを供給します。呼び出し側が
上書きしない限り、です。

Vue 以外の消費者も同じインスタンスを読みます。次のカードは `getClipboardHub()` を購読し、
生きた履歴と現在効いている設定を、どちらも変えずに表示します。
`clipboardHubConfig()` はページ全体のつまみの読み取り専用の写しです。

```hikari tsx
import { onMounted, onUnmounted, ref } from "vue";
import { clipboardHubConfig, getClipboardHub } from "@celestia-island/hikari";

export default {
  setup() {
    const hub = getClipboardHub();
    const config = clipboardHubConfig();
    const history = ref(hub.history());
    let unsubscribe: (() => void) | null = null;

    onMounted(() => {
      unsubscribe = hub.subscribe(() => {
        history.value = hub.history();
      });
    });
    onUnmounted(() => {
      unsubscribe?.();
    });

    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <p>{`Recorded writes: ${history.value.length} / limit ${config.historyLimit}`}</p>
        <ul>
          {history.value.slice(0, 5).map((entry) => (
            <li key={`${entry.at}-${entry.text}`}>{`${entry.source ?? "unattributed"} — ${entry.text.slice(0, 24)}`}</li>
          ))}
        </ul>
      </div>
    );
  },
};
```

このリストはページ全体のリングなので、ドキュメントシェル内の別のカードからのコピーも
ここに現れます。`history()` は確認済みの書き込みのスナップショットを新しい順で返します。
`false` を返した書き込みがその中に現れることは決してなく、`clearHistory()`（このカード
ではなくホストが呼ぶもの）はすべてを捨て去ります。

## 誰が消費するか

- **Vue ホスト** —— `useClipboard` / `useClipboardWithToast` は内部で hub に委譲する。
  hooks の公開面は変わらないので、既存の消費者は無編集で履歴と正直な書き込みを引き継ぐ。
- **非 Vue の消費者** —— `getClipboardHub` を直接 import すれば、ページ上のすべての
  Vue hook と同じインスタンスを手にする：ひとつの履歴、ひとつの書き込みシーケンス。
  （lagrange ドキュメントシェルの DOM 委譲ハンドラは `useClipboardWithToast` hook
  ——その背後に hub——を通って同じシングルトンに届く。ホストはどちらの扉からでも入れる。）
- **組み込み vanilla ランタイム**（bundle を import できない inline スクリプト）——
  同じ書き込みシーケンスと同じ契約を埋め込み、分岐は両端に記す（lagrange の
  `src/comments/clipboard.ts` を参照）。
- **右クリックメニュー** —— `clipboardContextMenuDefault` はクリップボードを備えた
  フィールドのためのモジュールレベルの既定の寄与です。
  [コンテキストメニュープロバイダー](../components/context-menu-provider.md) を参照して
  ください。

## ここに属さないもの

`navigator.clipboard.writeText` や `document.execCommand("copy")` を直接 import する
ホストは、書き込み経路の分岐である：hub がすでに処理するブラウザの癖を学び直し、履歴を
迂回し、呼び出しが増えるたびに偽成功の欠陥を再武装する。例外は bundle にそもそも届かない
ホスト境界（前述の組み込みランタイム）——その場合も、契約を大声でコピーする。

## 関連

- [コンテキストメニュープロバイダー](../components/context-menu-provider.md) —— 既定の
  クリップボード右クリックメニューの寄与。
- [トースト](../components/toast.md) —— コピーフィードバックの落ち先であるレンダラー。
- [コピーバッジ](../components/copy-badge.md) —— すでにこのコンテキストに乗っている、
  できあいのコピーコントロール。
- [ソフトナビゲーション:ファミリー唯一のルーターコンテキスト](./soft-navigation.md) ——
  同じ手順でこの節に移ってきた姉妹 MPA コンテキスト。
