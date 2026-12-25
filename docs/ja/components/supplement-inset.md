---
title: 補助インセット
icon: list-indent-increase
component:
  layer: layer1
  group: buttons
  order: 60
  vue: HkSupplementInset
---

# SupplementInset

`HkSupplementInset` はボタン面の補助スロットです。2 つ目のコントロール——「…」のメニューボタンや設定のグリフ——で、面が静止している間は場所を取らず、ユーザーがその上にホバーしたとき、フォーカスしたとき、またはホストが現したときに、メインのコントロールの脇へ滑り出します。

- これ自体はボタンではありません。ホストが渡す 2 つの兄弟コントロールをレイアウトするだけです。単体のアイコンボタンには [HkIconButton](./icon-button.md) を使ってください。
- 行がホバーされるまでアクションのまとまり全体を隠すなら [HkHoverRevealAction](./hover-reveal-action.md) を使ってください。こちらはコンテンツを押しのけるのではなく、拡張部分を重ねて表示します。

## インポート

```tsx
import { HkSupplementInset } from "@celestia-island/hikari";
```

このコンポーネントは Vue ライブラリのみに収録されています。Rust のミラーはありません。

## 構造

コンポーネントは 2 つのスロットを持ちます。`default` がメインのコントロールで、`supplement` が追加のコントロールです。両者は 1 つの面の中で兄弟コントロールとして並びます。ボタンはボタンを内包できないので、補助側をメインのボタンの内側に入れ子にしてはいけません。補助側が開く幅はそのコンテンツから測られるので、ホストがピクセルを宣言することはありません。

## ホバーとフォーカスによる表示

`revealOnHover` はデフォルトで有効です。ポインタをインセットの上へ動かすか、その中へフォーカスすると、補助側の列が開きます。メインのコンテンツは左へ押され、補助側がフェードインします。トランジションはアニメーションのコンテキストに乗るので、動きを減らす設定のユーザーは即時の状態を得ます。

```hikari tsx
import { HkButton, HkIconButton, HkSupplementInset } from "@celestia-island/hikari";

export default () => (
  <HkSupplementInset
    v-slots={{
      default: () => <HkButton variant="secondary">Filter</HkButton>,
      supplement: () => <HkIconButton icon="Settings" aria-label="Filter settings" />,
    }}
  />
);
```

## クリックで切り替え

`revealed` が制御の源です。ホストがそれを反転させます。すでに有効なオプションの押下時で、これはホバーが存在しないタッチ操作の経路でもあります。`closed` はホストの押下オフの状態です。ホバーが残っていても補助側を閉じたままにするので、タッチ画面でのオフ切り替えが、タップの残す粘着性のホバーに打ち消されず観察可能になります。

```hikari tsx
import { ref } from "vue";
import { HkButton, HkIconButton, HkSupplementInset } from "@celestia-island/hikari";

export default () => {
  const open = ref(false);
  return (
    <HkSupplementInset
      revealed={open.value}
      closed={!open.value}
      v-slots={{
        default: () => (
          <HkButton
            onClick={() => {
              open.value = !open.value;
            }}
          >
            {open.value ? "Hide details" : "Details"}
          </HkButton>
        ),
        supplement: () => <HkIconButton icon="Pencil" aria-label="Edit details" />,
      }}
    />
  );
};
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `revealed` | `Boolean` | `false` | — |
| `closed` | `Boolean` | `false` | — |
| `revealOnHover` | `Boolean` | `true` | — |
| `reserve` | `Boolean` | `false` | — |

<!-- api:end -->

## アクセシビリティ

- 静止時、補助側は `visibility: hidden` です。アクセシビリティツリーから外れ、タブで移動できません。表示すると visibility は即座に切り替わり、アニメーションするのは幅と不透明度だけです。
- キーボードユーザーは focus-within を通じて補助側に届きます。メインのコントロールからタブを進めると、フォーカスが移る前に列が開きます。
- アイコンだけの補助側には、それ自身の `aria-label` を与えてください。

## 関連コンポーネント

- [Button](./button.md) — メインスロットの通常の中身。
- [HkIconButton](./icon-button.md) — 補助スロットの通常の中身。
- [HkHoverRevealAction](./hover-reveal-action.md) — 行のアクション向けの、重ねて表示する代替手段。
