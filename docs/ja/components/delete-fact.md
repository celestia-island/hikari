---
title: 削除ファクト
icon: highlighter
component:
  layer: layer3
  group: status-feedback
  order: 611
  vue: HkDeleteFact
  parent: delete-gate-window
---

# DeleteFact

- 読者が自分の対象を認識するために必要になるファクトごとに 1 つのチップを使います。名前（別名があればそれも）、所有者、サイズやカウンター、そして付随するリソースの名前です。
- チップは意図的に小さく、状態を持ちません。ラベル部分と値部分からなる `<span>` のペアで、フォーカスするものも、閉じるものもありません。
- これをホストするゲートは [DeleteGateWindow](./delete-gate-window.md) で、実際に削除を確定するコントロールは [SerpentineUnlock](./serpentine-unlock.md) です。

## インポート

```tsx
import { HkDeleteFact } from "@celestia-island/hikari";
```

`HkDeleteFact` は Vue 専用です。`packages/components/src` には `delete_fact.rs` も `pub fn DeleteFact` もないため、このページの Rust 側は今回のウェーブでは対応するものを持ちません。2 つのプロップはどちらも必須の文字列で、`label` はファクトの名前（「Name」「Owner」「Repositories」など）、`value` はそのファクトの中身（「ml-lab」「demiurge」「7」など）です。

## ラベルと値

コンポーネントは自身のラッパーの中にちょうど 2 つのスパンを描画します。ファクトの名前用が `.hk-delete-fact-label`、値用が `.hk-delete-fact-value` です。区切り記号もアイコンもスロットもなく、両者の視覚的な区切りはスタイルシートの役目です。そのためチップは、単独のカードではなく、メッセージの途中に置かれる 2 語のフレーズのままにとどまります。

```hikari tsx
import { HkDeleteFact } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", flexWrap: "wrap", gap: "8px" };

export default () => (
  <div style={row}>
    <HkDeleteFact label="Name" value="ml-lab" />
    <HkDeleteFact label="Alias" value="机器学习实验室" />
    <HkDeleteFact label="Owner" value="demiurge" />
    <HkDeleteFact label="Repositories" value="7" />
  </div>
);
```

上記の値はどちらもプレーンな文字列で、それがプロップの全面です。チップはマークアップも、入れ子のタグも、リンクも描画できません。値そのものがリストになるファクト（「ci-cache, datasets, checkpoints」など）は 1 つの文字列として書き、残りはメッセージ自体の文面が担います。

## ゲートのメッセージの中

チップの本当の居場所は削除ウィンドウのデフォルトスロットです。そのウィンドウがメッセージのラッパー自体を描画するので、チップはそのまま入れられます。クラス名もレイアウトの気遣いも不要で、それぞれがユーザーがハンドルに触れる前に読む文の一部になります。

```hikari tsx
import { HkDeleteGateWindow, HkDeleteFact } from "@celestia-island/hikari";

export default () => (
  <HkDeleteGateWindow
    open
    title="Delete workspace"
    label="this workspace"
    grabHint="Hold the handle and follow the lane"
    trackingHint="Keep going"
    seed={5}
  >
    <HkDeleteFact label="Name" value="ml-lab" />
    <HkDeleteFact label="Owner" value="demiurge" />
    <HkDeleteFact label="Attached" value="ci-cache, datasets, checkpoints" />
  </HkDeleteGateWindow>
);
```

## ファクトごとに 1 つのチップ

このタグをコンポーネントにする価値のあるルールは、削除ゲートが何も匿名のまま残してはならないというものです。ユーザーが対象を認識するための別名、気づいてくれる所有者、一目で確認できるカウンター、そしてそれに付いてくるものの名前。ファクトごとに専用のチップを持つのは、チップは目線を止められるものであり、散文の段落はボタンへ向かう途中で目線が飛ばしてしまうものだからです。

```hikari tsx
import { HkDeleteGateWindow, HkDeleteFact } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const wrap: CSSProperties = { display: "grid", gap: "12px", fontSize: "14px" };

export default () => (
  <div style={wrap}>
    <p style={{ margin: 0 }}>You are about to delete</p>
    <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
      <HkDeleteFact label="Name" value="ml-lab" />
      <HkDeleteFact label="Owner" value="demiurge" />
    </div>
    <p style={{ margin: 0 }}>
      <HkDeleteFact label="Repositories" value="7" /> and{" "}
      <HkDeleteFact label="Snapshots" value="12" /> will be removed with it.
    </p>
  </div>
);
```

2 つ目の段落は、このタグが作られた仕事をしている様子を示しています。チップは文の*中に*あるので、読み順は表のものではなくその文のものになります。**Vue 専用。** このコンポーネントに Rust の双子はないため、このページのすべての例は TSX 専用です。Rust の削除ゲートは同じファクトを、自身の確定コントロールの脇にプレーンなスパンとして描画します。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `label` | `String` | — | ✓ |
| `value` | `String` | — | ✓ |

<!-- api:end -->

## アクセシビリティ

- チップはラッパーの `<span>` の中にある 2 つのプレーンな `<span>` です。ロールも `aria-label` もフォーカス可能な部分もないため、周囲の文の中では、そのままのテキスト「Name ml-lab」として読み上げられます。
- ラベルと値は視覚的には分かれていますが、ペアとして通知されるわけではありません。そのためラベルは完全な文ではなく短い名詞（「Name」「Owner」）にしてください。読み上げでは 2 つの語が続けて聞こえ、ラッパーは何も伝えません。
- チップ内にインタラクティブなものはないので、Tab の停止点になることはなく、下に位置するゲートのハンドルから押下を奪うこともありません。
- チップは色だけに依存するシグナルを持ちません。強調はタイポグラフィによるもので、強制カラーモードでもラベルと値の区別は、どちらもテキストのまま残るため保たれます。
- チップは見出しでもランドマークでもありません。ファクトをいくつか持つゲートでも、アクセシブルな構造はウィンドウのタイトルとメッセージスロットという 1 つのままです。

## 関連コンポーネント

- [DeleteGateWindow](./delete-gate-window.md) — このチップが埋めるために存在する確認ウィンドウです。そのメッセージスロットがチップの唯一の想定された居場所です。
