---
title: KeywordSearchModal キーワード検索モーダル
icon: file-search
component:
  layer: layer2
  group: dialogs
  order: 90
  vue: HkKeywordSearchModal
  rust: KeywordSearchModal
---

# KeywordSearchModal

`HkKeywordSearchModal` はモーダル式のファインダーです。1 つの検索フィールドと結果リストを持つ 40rem のウィンドウで、項目を選ぶとレコードを返してウィンドウを閉じます。独自のファジーエンジンを備えており（スコア計算の数学はどちら側でも同じです）、さらに意味検索のエンジンが返した結果を描画する任意の第 2 の枝も持ちます。

- コマンドパレットや「〜へジャンプ」のファインダーに場所が必要なときに使います。結果リストこそが要点で、開いているあいだページは脇に退きます。
- 検索がインラインでページが変わらない場合は [SearchInput](./search-input.md) を、ヘッダーのボタンでファインダーを開く場合は [SearchTrigger](./search-trigger.md) を使ってください。
- Rust の形式は同じ面の制御されたミラーです。クエリ、デバウンスの縁、意味検索のエンジンはすべてホストにあります。このリリースのコンポーネントはインスタンスごとの状態を持たないためです。

## インポート

```tsx
import { HkKeywordSearchModal } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // KeywordSearchModal, KeywordSearchRecord, KeywordSearchField,
                                   // KeywordSearchPick, SemanticSearchItem, keyword_search_fuzzy
use hikari_components::prelude::*; // KeywordSearchModalProps, rsx!, VNode, EventHandler
```

Rust の形式は通常の関数 `KeywordSearchModal(KeywordSearchModalProps { … })` です。`rsx!` の中ではすべてを省略でき、`open: false`（デフォルト）では何も描画しません。

ファジーエンジン: まず部分文字列、次に部分列

空のクエリはすべてのレコードにスコア 0 で一致し、ホストの順序で並びます。開いたときにレコードがまったくない場合を除き、リストが空になることはありません。語を含むクエリは空白で分割して小文字化し、**すべての語が一致**しなければなりません（AND）。レコードのスコアは、各語の最良の重み付きフィールド一致の合計です。

1 つの語と 1 つのフィールドは 2 つの枝で採点されます。部分文字列の一致が無条件で勝ち、スコアは `1000 + query.length * 10`、さらに一致がインデックス 0 か境界文字（`whitespace _ - / . :`）の直後から始まる場合は `50` が加わります。そうでなければ部分列の走査で連続した一致を採点し、一致した 1 文字ごとに `10 + run * 4`、一致が境界文字の直後にあれば `+15` です（このときの境界文字のクラスはより広く `whitespace _ - / . : , ( )` です）。フィールドは最良の一致に `weight`（デフォルト 1）を掛けた値を採り、同点は最初のフィールドが勝ちます。一致はスコアの降順で並び、どちらのエンジンの並べ替えも安定なので、同じスコアではレコードの順序が保たれます。

`set` に対して `my-set` が `offset` より上位に来るのはそのためです（1080 対 1030）。境界のボーナスが長さの項より価値があるからです。調整なしでもリストが自然に感じられる理由でもあります。接頭辞や語の先頭は、語の途中の一致に必ず勝ちます。

```hikari tsx
import { HkKeywordSearchModal } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const spaces = [
  { key: "workspace", title: "Temporary workspace", path: "~/spaces/tmp" },
  { key: "settings", title: "Workspace settings", path: "~/settings" },
  { key: "network", title: "Network panel", path: "~/net" },
];

export default () => (
  <HkKeywordSearchModal
    modelValue={open.value}
    title="Find a space"
    placeholder="Type a name…"
    records={spaces}
    keyOf={(record: unknown) => (record as { key: string }).key}
    fieldsOf={(record: unknown) => {
      const space = record as { title: string; path: string };
      return [
        { text: space.title, weight: 2 },
        { text: space.path },
      ];
    }}
    v-slots={{
      result: ({ record }: { record: unknown }) => <span>{(record as { title: string }).title}</span>,
    }}
    onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    onSelect={() => {}}
  />
);
```

```hikari rust
rsx! {
    KeywordSearchModal {
        open: true,
        title: Some("Find a space".to_string()),
        placeholder: Some("Type a name…".to_string()),
        query: "work".to_string(),
        debounced_query: "work".to_string(),
        records: vec![
            KeywordSearchRecord {
                key: "workspace".to_string(),
                fields: vec![
                    KeywordSearchField { text: "Temporary workspace".to_string(), weight: Some(2.0) },
                    KeywordSearchField { text: "~/spaces/tmp".to_string(), weight: None },
                ],
            },
            KeywordSearchRecord {
                key: "network".to_string(),
                fields: vec![
                    KeywordSearchField { text: "Network panel".to_string(), weight: Some(2.0) },
                    KeywordSearchField { text: "~/net".to_string(), weight: None },
                ],
            },
        ],
        result_row: Some(std::rc::Rc::new(|record: &KeywordSearchRecord| rsx! {
            span { {record.key.clone()} }
        })),
    }
}
```

TSX のカードは空のクエリで始まるので、すべてのレコードをホストの順序で並べます。入力して絞り込み、フィールドのクリアの ✕ を押すと全件に戻ります。Rust のカードはエンジンを動かせないので、状態の両半分を宣言します。`query` はフィールド自身のテキストで、`debounced_query` はリストが実際に検索するテキストです。ここでは `work` で、`Temporary workspace` に語の先頭の部分文字列として一致し、`Network panel` にも一致します。`work` は `network` の部分文字列でもあるからです。両方の行が残るのはエンジンが設計どおりに働いているのであり、バグではありません。

`#result` の行と、選択が返すもの

ファジーの枝は一致ごとに本物の `<button class="hk-kw-search-result">` を 1 つ描画します。その中身はレコードを引数に呼ばれる `#result` スコープ付きスロットです。コンポーネントが項目のレイアウトを推測することはありません。スロットを渡さないホストは空の（スタイルシートのパディングだけの）ボタンを受け取ります。動くが何も語らないリストということで、常に 1 行渡してください。

Vue の `records` は型付けのない配列に `fieldsOf` / `keyOf` 関数を添えたものです。Rust の形式は 3 つを `KeywordSearchRecord { key, fields }` に統合します。ホストがキーと重み付きのフィールドを一度だけ事前計算し、描画の走査がそれを直接読みます。選択はどちら側でもレコード全体を返し（Vue はレコードそのもの、Rust は `KeywordSearchPick::Record`）、**その後に閉じることを求めます**。コンポーネントは `select` と `update:modelValue(false)` をこの順で emit するので、select のハンドラーからファインダーを開き直すホストが閉じる処理と競合することはありません。

`[D]` 結果リストは独自のスクロール領域を持ちません。モーダルのウィンドウが唯一のスクロールバーです（ウィンドウごとにスクロールバーは 1 つ）。Vue はさらに、新しい結果が届くたびにそのスクローラーを先頭に戻します。Rust のミラーには要素のハンドルがないので、スクロールはホストが自分のウィンドウで行います。

```hikari tsx
import { HkKeywordSearchModal } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const docs = [
  { key: "release", title: "Release checklist", tag: "guide" },
  { key: "rollback", title: "Rollback a deploy", tag: "guide" },
  { key: "flags", title: "Feature flags", tag: "reference" },
];

export default () => (
  <HkKeywordSearchModal
    modelValue={open.value}
    title="Search docs"
    emptyText="Nothing matches that yet"
    records={docs}
    keyOf={(record: unknown) => (record as { key: string }).key}
    fieldsOf={(record: unknown) => {
      const doc = record as { title: string; tag: string };
      return [{ text: doc.title }, { text: doc.tag }];
    }}
    v-slots={{
      result: ({ record }: { record: unknown }) => {
        const doc = record as { title: string; tag: string };
        return (
          <span>
            <strong>{doc.title}</strong> <em>{doc.tag}</em>
          </span>
        );
      },
    }}
    onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    onSelect={() => {}}
  />
);
```

```hikari rust
rsx! {
    KeywordSearchModal {
        open: true,
        title: Some("Search docs".to_string()),
        empty_text: Some("Nothing matches that yet".to_string()),
        debounced_query: "zzz".to_string(),
        records: vec![
            KeywordSearchRecord {
                key: "release".to_string(),
                fields: vec![
                    KeywordSearchField { text: "Release checklist".to_string(), weight: None },
                    KeywordSearchField { text: "guide".to_string(), weight: None },
                ],
            },
        ],
        result_row: Some(std::rc::Rc::new(|record: &KeywordSearchRecord| rsx! {
            strong { {record.key.clone()} }
        })),
    }
}
```

TSX のカードは `#result` スロットから 2 部構成の行（強いタイトルと em のタグ）を描画し、`emptyText` を配線します。何にも一致しない文字を入力するとヒントが見えます。Rust のカードはまさにその状態を描きます。`debounced_query` が `zzz` ではどのレコードにも一致しないので、`empty_text` の文字列を持つ `div.hk-kw-search-empty` が、ボタンが並ぶはずだった `hk-kw-search-results` の中に描画されます。帯の要素自体はどちらの場合も存在します（Vue もヒントの周りにそれを残します）。

意味検索の枝と、タイミングの所有者

`semanticSearch` が関数のとき（Vue）、コンポーネントはデバウンスされたクエリの変化ごとにそのエンジンにも問い合わせ、トークンのガードによって古い解決が新しいものを上書きしないようにします。その行は `#semanticResult` スロットを通じて、あるいはタイトル、スコアのチップ、抜粋、出典のデフォルトのツリーを通じて描画されます。意味検索の選択は項目ではなくその `raw` のペイロードを emit するので、ホストは自分が渡したものをそのまま受け取ります。

帯には 4 つの状態を持つヒントのスロットが 1 つあります。検索中（読み込み中でまだ何も解決していない）、一致なし（空でないクエリ）、プレースホルダーのテキスト（空のクエリ）、行が存在するときはヒントなし、の 4 つです。

`[D]` **Rust はそのタイミングのどれも持ちません。** ここの描画は非同期タスクを開始できないので、エンジンはホストのものです。`semantic` が枝を告知し、`semantic_results` と `semantic_loading` がその出力を運び、`on_select` は `SemanticSearchItem` 全体を返します（Vue は `raw` を返しますが、Rust の項目はそれを自分の `raw` フィールドに持っているので何も失われません）。120ms のデバウンスも同様にホストのもので、Vue はクロンバスを通じてそれをスケジュールし、Rust のフィールドは `on_query_change` で打鍵のたびに報告し、ホストは自分のタイマーが発火したときに `debounced_query` を書き込みます。開く縁でのクエリと意味検索の状態のリセットもホストのものです。ウィンドウを開くときに自分でクリアしてください。

```hikari rust
rsx! {
    KeywordSearchModal {
        open: true,
        title: Some("Ask your drive".to_string()),
        semantic: true,
        semantic_loading: true,
        searching_text: Some("Asking the index…".to_string()),
        debounced_query: "quarterly revenue".to_string(),
    }
}
```

読み込み中の最初の状態です。まだ何も解決しておらずエンジンがまだ働いているので、帯は検索中のヒント（`searching_text`、なければローカライズされた「Searching…」）を表示し、行はありません。`semantic_loading` を `false` にし `semantic_results` を空にすると、同じ空でないクエリで「一致なし」のヒントが描画されます。`semantic_results` を埋めると各項目は `hk-kw-search-result hk-kw-search-result-semantic` のボタンになり、そのデフォルトのツリーは `hk-kw-search-semantic-head`（タイトルとスコアのチップ、例: `87`%）、抜粋、出典です。そのツリーを置き換えるには `semantic_result_row` を渡し、ファジーの行は `None` にして Vue のスロットなしの空ボタンにします。

インタラクション

インタラクティブな例は開閉フラグとクエリをホストに保ちます。これは Vue 自身が使う形であり、Rust のホストがすべてに使わねばならない形でもあります。このカードの Rust 側は上記の宣言的な形です。スナップショットはハンドラーを実行しません。

```hikari tsx
import { HkKeywordSearchModal } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const open = ref(false);
const picked = ref("Nothing picked yet.");
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };
const commands = [
  { key: "deploy", title: "Deploy the current branch" },
  { key: "rollback", title: "Roll back the last deploy" },
  { key: "rotate", title: "Rotate the signing key" },
];

export default () => (
  <div style={row}>
    <button type="button" onClick={() => { open.value = true; }}>Open finder</button>
    <span>{picked.value}</span>
    <HkKeywordSearchModal
      modelValue={open.value}
      title="Commands"
      records={commands}
      keyOf={(record: unknown) => (record as { key: string }).key}
      fieldsOf={(record: unknown) => [{ text: (record as { title: string }).title }]}
      v-slots={{
        result: ({ record }: { record: unknown }) => <span>{(record as { title: string }).title}</span>,
      }}
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
      onSelect={(record: unknown) => { picked.value = `Picked ${(record as { key: string }).key}.`; }}
    />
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
| `title` | `String` | `undefined` | — |
| `placeholder` | `String` | `undefined` | — |
| `records` | `Array as PropType<unknown[]>` | `() => []` | — |
| `fieldsOf` | `Function as PropType<(rec: unknown) => { text: string; weight?: number }[]>` | `() => []` | — |
| `keyOf` | `Function as PropType<(rec: unknown) => string>` | `() => "0"` | — |
| `emptyText` | `String` | `undefined` | — |
| `semanticSearch` | <code>asPropType&lt; ((query: string) =&gt; Promise&lt;SemanticSearchItem[]&gt;) &#124; undefined &gt;([Function, null])</code> | `undefined` | — |
| `searchingText` | `String` | `undefined` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:modelValue` | `boolean` |
| `select` | `unknown` |

### Rust

**プロップ** — `KeywordSearchModal`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`, required). |
| `title` | `Option<String>` | `None` | Modal heading (Vue: `title ?? t("hikari::keywordSearch.title")` — `??` is nullish, `Some("")` stays an empty heading). |
| `placeholder` | `Option<String>` | `None` | Search-field placeholder (Vue: `placeholder ?? t(…placeholder)`). |
| `records` | `Vec<KeywordSearchRecord>` | `Vec::new()` | The searchable records (Vue: `records` + `keyOf` + `fieldsOf`). |
| `empty_text` | `Option<String>` | `None` | Empty-state text (Vue: `emptyText ?? t(…noMatches)`). |
| `searching_text` | `Option<String>` | `None` | Semantic loading text (Vue: `searchingText ?? t(…searching)`). |
| `semantic` | `bool` | `false` | The semantic arm is live (Vue derives it from `typeof semanticSearch === "function"`; the host owns the engine). |
| `semantic_results` | `Vec<SemanticSearchItem>` | `Vec::new()` | The resolved semantic hits (the host's async engine writes them). |
| `semantic_loading` | `bool` | `false` | The semantic engine's loading flag. |
| `query` | `String` | `String::new()` | The LIVE field text (Vue's local `query` ref, CONTROLLED per L48). |
| `debounced_query` | `String` | `String::new()` | The debounced text the list searches on (Vue's local `debouncedQuery` ref — the host's timer writes it). |
| `result_row` | `Option<Rc<dyn Fn(&KeywordSearchRecord) -> Element>>` | `None` | Per-row content for a fuzzy hit (Vue: the scoped `#result` slot). |
| `semantic_result_row` | `Option<Rc<dyn Fn(&SemanticSearchItem) -> Element>>` | `None` | Per-row content for a semantic hit (Vue: the scoped `#semanticResult` slot). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: `update:modelValue`). |
| `on_query_change` | `Option<EventHandler<String>>` | `None` | Fires with the field's new text (Vue: the `query` ref writer). |
| `on_debounced_query_change` | `Option<EventHandler<String>>` | `None` | Fires when the debounce window should commit (the host's timer edge). |
| `on_select` | `Option<EventHandler<KeywordSearchPick>>` | `None` | Fires with the picked record/item, then the modal asks to close (Vue: `select` + `update:modelValue(false)`). |

<!-- api:end -->

## アクセシビリティ

- ウィンドウは [Modal](./modal.md) のダイアログです。`role="dialog"`、`aria-modal="true"` を持ち、タイトルで名付けられます（なければローカライズされた「Search」）。フィールドとリストはその本文にあります。
- 検索フィールドはプレースホルダー付きの素の `input type="text"` です。プレースホルダーはラベルではないので、ファインダーは `title`（「Find a space」）で名付けてください。プレースホルダーは入力の形式に関するヒントにとどめます。
- 結果はリスト項目ではなく `button` 要素です。Tab で渡り歩き、Enter で選びます。ロービングフォーカスによる矢印キーの移動はないので、長いリストでは 1 行につき Tab が 1 回かかります。矢印キーが必要なホストはリスト自体を包むか、別の面を使ってください。
- クリアの ✕ は `aria-label` が「Clear」（ローカライズ済み）の [IconButton](./icon-button.md) です。クエリがあるときにだけ描画されるので、死んだコントロールとして現れることはありません。
- 空・検索中・プレースホルダーのヒントは `.hk-kw-search-empty` の中のプレーンテキストです。`emptyText` と `searchingText` には、何も見つからなかったとだけ伝えるのではなく、次に何をすればよいかを伝える文言を設定してください。
- スコアのチップは行の中の装飾的なテキストです。行自身のテキストがアクセシブルな内容です。順位を伝える手段をパーセント表示に頼らないでください。
- Rust 側でも ✕、行、枠は同じ名前とロールを持ちます。フォーカストラップとフォーカス復元はモーダルのミラーの宣言的な属性のみなので、ホストはウィンドウが開いたときにフォーカスを置きます。

## 関連コンポーネント

- [Modal](./modal.md) — 枠、スクローラー、取り消しの契約です。
- [SearchInput](./search-input.md) — 結果をページ上に残すべきときのインラインのフィールドです。
- [SearchTrigger](./search-trigger.md) — ファインダーの面を開くヘッダーのボタンです。
- [AutoComplete](./auto-complete.md) — フォームのフィールドに値を選び入れるための、アンカー付きの候補リストです。
