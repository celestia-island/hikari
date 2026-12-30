---
title: セクションヘッダー
icon: heading
component:
  layer: layer2
  group: scroll-layout
  order: 70
  vue: HkSectionHeader
---

# SectionHeader

`HkSectionHeader` はセクションの標準のヘッダーです。小さなセミボールドの見出し、その下の任意の 1 行の説明、末尾のアクションの塊、そして任意で先頭のアイコンと見出しの隣の件数からなります。同じ構造が利用側のあちこちで数十回、少しずつ違うサイズと間隔で手書きされていたから存在します。1 つのコンポーネントがそのファミリーを置き換えるので、Vue の形を 1 つ出荷し、Rust のミラーを持たないのです。

- 本体も所有するヘッダー——独自の縁とフッターを持つ余白のあるパネル——は [HkSectionCard](./section-card.md) です。このコンポーネントはキャプションの行だけのもので、クロームをホストがすでに描いているパネル向けです。
- 独自の見出し、説明、本体を持つコンテンツのブロック全体は、Rust 側では `Section` です。
- 見出しのレベルは `level` です。キャプションが文書のアウトラインにまったく加わるべきでないときは `level="div"` を渡してください。

## インポート

```tsx
import { HkSectionHeader } from "@celestia-island/hikari";
```

Rust の対応物はありません。`packages/components/src` は `SectionHeader` を運んでいないので、Rust のホストは同じ行を自前の `h3` とフレックスの行から組み立てます。

## バリアント

3 つのバリアント、`default`（支配的なイディオム）、`micro`（密なパネルのための小さな大文字のまゆ）、`mono`（台帳や詳細のレールが使う等幅のキャプションのイディオム）があります。各バリアントはルートのクラス `hk-section-header-{variant}` で、見出しの行のスタイルを変えるだけです。行、説明、アクションは 3 つすべてで位置を保ちます。

```hikari tsx
import { HkSectionHeader } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkSectionHeader title="Token usage" description="Per model, this billing range." />
    <HkSectionHeader title="Environment" variant="micro" description="Read-only facts." />
    <HkSectionHeader title="request_id / 8f21" variant="mono" description="Copied from the gateway log." />
  </div>
);
```

## 説明、件数、アクション

`description` は見出しの行の下に独自の段落として描画され、`description` スロットは文字列の代わりにノードで同じ仕事をします。両方が与えられるとプロップが優先します。`count` は見出しの隣に描画される末尾の数値（「12 total」のイディオム）で、`mono` バリアントでは等幅の書体をまといます。`actions` スロットは見出しの行の末尾の端に押し出され、小さなボタンやトグルの場所です。スロットが使われたときにだけ描画されます。`dense` はコンパクトなパネルのために、見出しの行と説明の間の隙間を詰めます。

`icon` プロップはコンポーネントを受け取り、15px の控えめなスパンに描画されます。これでヘッダーは、ホストが独自の行を描かずに、小さな先頭の印を運べます。プロップはアイコン名ではなくコンポーネントです。例では小さな描画関数を渡しており、lucide のエクスポートも同じように機能します。

```hikari tsx
import { HkSectionHeader, HkButton } from "@celestia-island/hikari";
import { Layers } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkSectionHeader
      title="Members"
      count="12 total"
      description="Everyone with access to this workspace."
      v-slots={{ actions: () => <HkButton size="sm" variant="secondary">Invite</HkButton> }}
    />
    <HkSectionHeader
      title="Deployments"
      dense
      icon={Layers}
      v-slots={{ actions: () => <HkButton size="sm">Redeploy</HkButton> }}
    />
  </div>
);
```

## 見出しのレベル

`level` は見出しの描画に使う要素を選びます。`h2`、`h3`（デフォルト）、`div` です。最初の 2 つはキャプションを文書のアウトラインに保ち（ページ自身の見出しの下に合うレベルを選んでください）、`div` は視覚的なスタイルを保ったままキャプションをアウトラインから外します。周囲のリージョンがすでにアクセシブル名を運んでいるときの正しい選択です。

```hikari tsx
import { HkSectionHeader } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkSectionHeader level="h2" title="Account" description="Outline level two." />
    <HkSectionHeader level="h3" title="Sessions" description="Outline level three, the default." />
    <HkSectionHeader level="div" title="Metadata" description="Styled as a heading, not one in the outline." />
  </div>
);
```

## インタラクション

ヘッダーは状態を持たず、自身のイベントはローカル追加動詞だけです。`add` は標準のプラスボタンが押されると `add` を emit します。`actions` スロットの中のアクションは今までどおりホスト自身のコントロールで、ホストが配線します。下のステージはそこに普通の `HkButton` を置き、呼び出しの場所でその押下を数えます。それがこのスロットのインタラクションの契約のすべてです。

```hikari tsx
import { ref } from "vue";
import { HkSectionHeader, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "420px" };

export default () => {
  const exportsRun = ref(0);
  return (
    <div style={column}>
      <HkSectionHeader
        title="Exports"
        count={exportsRun.value === 0 ? undefined : `${exportsRun.value} run`}
        dense
        v-slots={{
          actions: () => (
            <HkButton size="sm" onClick={() => { exportsRun.value += 1; }}>
              Export
            </HkButton>
          ),
        }}
      />
    </div>
  );
};
```

## ローカル追加動詞

`add` は標準化されたローカル追加動詞をレンダリングします。actions クラスタの先頭にある 24px ghost のプラスアイコンボタンで、押されると `add` を emit します。アイコンのみのボタンは自分が何に対して働くかを告げなければならないため、アクセシブルな名前のデフォルトはセクションの `title` です（`addLabel` で上書き可能）。無効化は `addDisabled` が担います。カスタム `actions` はその後にレンダリングされます。これがエディタ · ダイアログ · ウィザード · カード内のリストの「もう一行追加」の文法です。リストの下のラベル付き追加ボタンは引退した形です。ページ レベルの作成は依然ページアクション バーの所管で、ここには来ません。

```hikari tsx
import { ref } from "vue";
import { HkSectionHeader } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "420px" };

export default () => {
  const templates = ref(["https://example.com/a.css"]);
  return (
    <div style={column}>
      <HkSectionHeader
        title="Mirror URL templates"
        variant="micro"
        add
        addDisabled={templates.value.length >= 8}
        onAdd={() => { templates.value.push("https://example.com/new.css"); }}
      />
    </div>
  );
};
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `title` | `String` | — | ✓ |
| `level` | <code>String as PropType&lt;"h2" &#124; "h3" &#124; "div"&gt;</code> | `"h3"` | — |
| `description` | `String` | `undefined` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `count` | `String` | `undefined` | — |
| `variant` | `String as PropType<SectionHeaderVariant>` | `"default"` | — |
| `dense` | `Boolean` | `false` | — |
| `add` | `Boolean` | `false` | — |
| `addDisabled` | `Boolean` | `false` | — |
| `addLabel` | `String` | `undefined` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `add` | `MouseEvent` |

<!-- api:end -->

**イベント** — `add`: 標準の追加動詞が押されました（`add` が設定された場合にのみレンダリング）。

## アクセシビリティ

- 見出しはデフォルトで本物の `h2` / `h3` なので、スクリーンリーダーのユーザーが飛び回る対象になります。レベルはページ自身のアウトラインと一貫させ、`level="div"` はリージョンがすでに別のもので名付けられているときだけ使ってください。
- `count` は見出しの要素の中の `span` なので、件数は見出しの名前の一部として読まれます（「Members 12 total」）。タイトルを埋もれさせない程度に短く保ってください。
- `description` は見出しの一部ではなくその隣の `<p>` なので、長い補助のテキストが見出しの名前を長くしません。`description` スロットも同じように振る舞います。
- 先頭のアイコンはテキストもロールもない装飾的なマークアップなので、セクションが何であるかの唯一の手がかりには決してなりません。意味を運ぶのは見出しです。
- 追加動詞はアイコンのみのボタンで、アクセシブルな名前のデフォルトはセクションのタイトルなので、自分が働くセクションを告知します。動詞の名前が見出しと異なる必要がある場合は `addLabel` で上書きしてください。

## 関連コンポーネント

- [SectionCard](./section-card.md) — 同じキャプションの構造を、ヘッダーとフッターのクロームを持つ余白のある本体の周りに包んだもの。
- [Card](./card.md) — 素の面。キャプションがカード自身のヘッダーに属するときは `title` を与えてください。
- `Section` — 見出し付きのブロック全体のための Rust の対応物。`title` と `description` のプロップを備えます。
