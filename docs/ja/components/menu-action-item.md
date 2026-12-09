---
title: メニューアクション項目
icon: square-mouse-pointer
component:
  layer: layer2
  group: menus-tabs
  order: 60
  vue: HkMenuActionItem
---

# MenuActionItem

`HkMenuActionItem` はメニューの選択可能な 1 行です。`<button type="button" role="menuitem">` で、任意の先頭のアイコンのセル、ラベル、任意の末尾の接尾辞を保持します。独自のリストのラッパーを持たない裸のボタンとして描画されるので、ポップオーバー、ドロワーの footer、手で組んだメニューのリストなど、あらゆるメニューのホストの中で動きます。また、付けたすべての属性（`class`、`ref`、`aria-*`）はボタンの要素へそのまま流れます。

- その寸法は自身のものではありません。この行はライブラリの統一されたメニュー項目の文法（行の高さ、アイコンのセル、ホバーの塗り、アクティブの面、危険の色合い、無効の淡色、インセットのフォーカスリング）の採用者の 1 つなので、これらの行で組んだメニューはセレクトのオプションや周りの他の行のファミリーと揃います。
- 小さなキャプションの下の行の連なりは [MenuSection](./menu-section.md)、ユーザーのメニューの上のアバターと名前の行は [MenuIdentityItem](./menu-identity-item.md) です。3 つとも 1 つのパディングを共有するので、メニューは 1 つのリストとして読めます。
- `<a>` やアコーディオンのグループになりうるナビゲーションの行は [NavItem](./nav-item.md) で、ナビゲーションの帯全体は [NavSidebar](./nav-sidebar.md) です。この行は常にボタンで、それ自身どこにもリンクせず、メニューも組み立てません。押下を報告し、残りはホストに委ねます。

## インポート

```tsx
import { HkMenuActionItem } from "@celestia-island/hikari";
```

このコンポーネントは `HkMenuActionItem` と、短い別名の `HMenuActionItem` としてエクスポートされます。この行の Rust のミラーはありません。クレートのメニューのコードは `Menu`、`MenuPanel`、`MenuItem` で、いずれもこのコンポーネントではないので、このページは Vue 専用です。

`role="menuitem"` はすべての行に無条件で付きますが、コンポーネントはその周りにメニューを組み立てません。`role="menu"` のコンテナも、ロービング `tabindex` も、矢印キーの扱いもありません。それらはホストのものであり、メニューのキーボードとスクリーンリーダーの契約は 1 つの行ではなくコンテナから来るからです。

アイコン、ラベル、接尾辞のスロット

`icon` は先頭の*ノード*で、レジストリの名前ではありません。グリフの要素（たとえば `iconByName("Camera")`、または自分でインポートした lucide のコンポーネント）を渡すと、行がそれを文法の固定の 16px のアイコンのセルに包みます。したがってどんなサイズのグリフも 1 つの列に中央寄せされ、行の状態は行自身の色でそれを染めます（危険な行では赤）。プロップは意図的に緩く型付けされ（`Object`）、hikari 自身とは別の Vue のコピーの上に組むホストが VNode の型の同一性のエラーに当たらないようにしています。

`label` は必須で、行のテキストです。スタイルシートは行を広げるのではなく省略記号で切ります。`suffix` はラベルの後に描画されるスロット（件数、キーボードのヒント、チェックの印）で、あなたの内容です。コンポーネントはそれにスタイルを加えないので、二次的なものとして読ませたいなら淡い色を与えてください。

```hikari tsx
import { HkMenuActionItem, iconByName } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", width: "240px" };
const hint: CSSProperties = { color: "#8a929e", font: "inherit" };

export default {
  setup() {
    return () => (
      <div style={list}>
        <HkMenuActionItem label="Take a screenshot" icon={iconByName("Camera")} />
        <HkMenuActionItem label="Copy link" icon={iconByName("Copy")} />
        <HkMenuActionItem
          label="Rename"
          v-slots={{
            suffix: () => <span style={hint}>⇧R</span>,
          }}
        />
      </div>
    );
  },
};
```

状態: アクティブ、危険、無効

この行は 3 つの状態のプロップを持ち、いずれも見た目だけのものです。

- `active` は現在の行を印付けます。文法のアクティブの面で、淡い primary の塗り、強い枠線、primary のテキスト、より重いラベルです。1 つの行を選ぶリストの「ここにいます」の面であり、トグルではなく、行が自分で押してオフに戻ることはありません。
- `danger` は破壊的なアクション（ログアウト、削除）のために行を染めます。`data-danger`（文法の状態のフック——スタイルシートが実際に描くのはこちら）と、旧式の `hk-menu-action-item--danger` クラスの両方を書きます。後者は tsx がまだ出しているもので、互換のためだけに保持され、それを当てるスタイルシートはありません（`HkMenuActionItem.scss` のヘッダーに明記）。ホバーの塗りもそれに合わせて赤になります。
- `disabled` はネイティブの `disabled` 属性を書くので、行は 45% まで淡くなり、押下を無視し、Tab 順から外れます。

どれもなければ行は静止の面です。ポインターのホバーで文法の淡い primary の塗りと中くらいの枠線を帯びますが、アクティブな行（ホバーに勝ちます）と無効な行（塗りから完全に外れます）はそうなりません。ボトムシートやモバイルのモーダルの本文の中では、同じクラスがシートのコンテキストの文法に登録されるので、行は独自のメディアクエリなしでタッチの幾何（最小 44px の高さ、20px のアイコンのセル）に広がります。

```hikari tsx
import { HkMenuActionItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", width: "240px" };

export default {
  setup() {
    return () => (
      <div style={list} role="menu" aria-label="Workspace">
        <HkMenuActionItem label="Overview" active />
        <HkMenuActionItem label="Connections" />
        <HkMenuActionItem label="Log out" danger />
        <HkMenuActionItem label="Delete workspace" danger disabled />
      </div>
    );
  },
};
```

インタラクション

押下は元の `MouseEvent` を運ぶ 1 つの `click` イベントを emit します。コンポーネントは状態を持たず、どこにも遷移せず、無効な行は決して emit しません。ネイティブのボタンがハンドラーの実行前に押下を飲み込むからです。

キーボードの挙動はボタン自身のものです。Tab が行に到達し（無効でなければ）、Enter か Space で押され、`:focus-visible` は行の箱の内側に収まるよう文法の 2px のフォーカスリングを 2px インセットして描きます。メニューの移動のキー（矢印、Home/End、タイプアヘッド）はここでは実装されていません。それらが必要なメニューのホストは、行のあいだで自分でフォーカスを動かす必要があります。

```hikari tsx
import { HkMenuActionItem } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", width: "240px" };
const column: CSSProperties = { display: "grid", gap: "12px" };
const note: CSSProperties = { margin: "0", font: "inherit", color: "#5b6472" };

export default {
  setup() {
    const picked = ref("Copy link");

    return () => (
      <div style={column}>
        <div style={list} role="menu" aria-label="Row actions">
          {["Copy link", "Move to folder", "Archive"].map((label) => (
            <HkMenuActionItem
              key={label}
              label={label}
              active={picked.value === label}
              onClick={() => {
                picked.value = label;
              }}
            />
          ))}
        </div>
        <p style={note}>Last pressed: {picked.value}</p>
      </div>
    );
  },
};
```

行が自分をアクティブにするのは、ホストが押されたラベルを現在のものと比べるからだけです。押下は行の上で何も切り替えません。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `icon` | `Object` | `undefined` | — |
| `label` | `String` | — | ✓ |
| `danger` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `active` | `Boolean` | `false` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `click` | `MouseEvent` |

<!-- api:end -->

## アクセシビリティ

- 行は本物の `<button type="button">` なので、フォーカスでき、Enter か Space で押され、ボタンとして通知されます。そのアクセシブル名はラベルのテキストに接尾辞のスロットが保持するものを加えたものです。ラベルの後に読まれる件数（「Share shift S」）は普通で、`aria-hidden` のグリフは何も寄与しません。
- `role="menuitem"` はコンポーネントが作らないメニューを約束します。`role="menu"` のコンテナの中では、menuitem はコンテナがフォーカスを管理しながら矢印キーで到達されるものと期待されますが、この行はそれをホストに委ねます。そのようなコンテナの外でもロールは通知されるので、行はメニューの意味論を持たないグループの中でメニュー項目として読まれます。だからこそここの例はすべて、行を名前付きの `role="menu"` のリストに入れています。
- `active` は見た目だけです。行は `aria-current` も `aria-selected` も `aria-pressed` も書きません。支援技術は現在の行を他と区別できないので、それが重要なときはラベルの中で状態を述べるか、ホスト側から行を印付けてください。
- `danger` は色であって、言葉ではありません。破壊の意図はラベルを通じてしか支援技術に届かないので、ラベルは何が起きるかを述べねばなりません（「Delete」ではなく「Delete workspace」）。
- `disabled` はネイティブの属性を使うので、行は Tab 順から外れ、利用不可として通知されます。無効な行は、ユーザーが試せるエラーではなく、到達できないものです。
- フォーカスリングは行の内側に描かれる（`outline-offset: -2px`）ので、行がパネルの端にぴったり寄っていても見えたままです。

## 関連コンポーネント

- [MenuIdentityItem](./menu-identity-item.md) — これらのアクションの行の上のアバターと名前の行で、同じパディングを持ち、独自のインタラクションはありません。
- [MenuSection](./menu-section.md) — この行がたいてい住む、キャプション付きの `role="group"` の行の連なりです。
- [NavItem](./nav-item.md) — アンカーとアコーディオンの形を持つナビゲーションの行で、行がどこかへリンクしたりサブリストを展開したりしなければならないとき向けです。
- [NavSidebar](./nav-sidebar.md) — リストがポップアップのメニューではなくアプリのサイドバーであるときの、既製のナビゲーションの行の帯です。
