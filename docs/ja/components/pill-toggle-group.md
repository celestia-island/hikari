---
title: PillToggleGroup ピル切替グループ
icon: pill
component:
  layer: layer1
  group: choice-controls
  order: 70
  vue: HkPillToggleGroup
---

# PillToggleGroup

`HkPillToggleGroup` はセグメント化されたピルのトラックです。1 つのクロームを共有する小さなトグルボタンの行で、どのピルも同時にオンになれます。タブストリップの複数選択版にあたります。タブのスライドするインジケーターは「このうちの 1 つ」と言い、ピル自身の色合いは「これがオンで、隣もオンかもしれない」と言います。互いに独立した少数のファセットをまとめて切り替えるとき——フィルターバー、表示列の集合、ビューのオーバーレイ——に使ってください。

- 短いリストからの 1 つの選択は [HkRadio](./radio.md) のグループ、またはセグメント化コントロールです。5 つ以上でリストを開く必要のあるオプションは [HkSelect](./select.md) に入れるべきです。
- キャプションを必要とする独立したオン / オフは [HkCheckbox](./checkbox.md) に入れ、フォームの行の中のただのスイッチは [HkSwitch](./switch.md) です。
- トラックに沿った 1 つの値は [HkSlider](./slider.md) です。

## インポート

```tsx
import { HkPillToggleGroup, type HkPillToggleGroupOption, type HkPillTone } from "@celestia-island/hikari";
```

グループは意図的に薄く作られています。`selected` が唯一の真実の源で、コンポーネントはそれを決して変更しません。押下は `toggle(value)` を報告し、あなたの状態が新しい集合を書き戻します。任意の先頭のピルは `all()` を報告し、それが何を意味するかはホストが決めます。フィルターを消すのか、すべてを選ぶのかです。

## 選択と all ピル

`options` がリストで、各項目は `value`、`label`、任意の `icon`（コンポーネントまたは組み立て済みの vnode）と `tone` です。`selected` は選ばれた値の `Set` で、ピルはその値が入っているときにオンになり、`allLabel` のピルは何も選ばれていないときにちょうどオンになります。これは「制限なし」を意味するファセットが必要とするものです。`allLabel` を省略すると、先頭のピルはまったく描画されません。

```hikari tsx
import { defineComponent, ref } from "vue";
import { HkPillToggleGroup, type HkPillToggleGroupOption } from "@celestia-island/hikari";
import { Box, Circle, Triangle } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

const facets: HkPillToggleGroupOption[] = [
  { value: "solid", label: "Solid", icon: Box },
  { value: "outline", label: "Outline", icon: Circle },
  { value: "hidden", label: "Hidden", icon: Triangle },
];

export default defineComponent({
  setup() {
    const picked = ref(new Set<string>(["solid"]));

    return () => (
      <div style={column}>
        <HkPillToggleGroup
          label="Layers"
          options={facets}
          selected={picked.value}
          allLabel="All"
          onToggle={(value: string) => {
            const next = new Set(picked.value);
            if (next.has(value)) {
              next.delete(value);
            } else {
              next.add(value);
            }
            picked.value = next;
          }}
          onAll={() => {
            picked.value = new Set<string>();
          }}
        />
        <HkPillToggleGroup label="Layers" options={facets} selected={picked.value} />
      </div>
    );
  },
});
```

## 色調

`tone` は、ピルがオンの間にまとう色合いを決めます。省略するか `primary` を指定するとデフォルトのプライマリの塗りになります。`success`、`secondary`、`warning`、`error`、`muted` はアクティブなピルだけの色を塗り直すので、フィルターバーはすべてのピルが同じクロームを共有しつつ、各ファセットの色の個性を保てます。非アクティブなピルはその `tone` が何であれくすんだままなので、トラックの半分がオンでも読みやすさが保たれます。

```hikari tsx
import { HkPillToggleGroup, type HkPillTone, type HkPillToggleGroupOption } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

const lanes: HkPillToggleGroupOption[] = [
  { value: "ok", label: "Healthy", tone: "success" },
  { value: "slow", label: "Slow", tone: "warning" },
  { value: "down", label: "Down", tone: "error" },
  { value: "idle", label: "Idle", tone: "muted" },
];

export default () => (
  <div style={column}>
    <HkPillToggleGroup label="Lane status" options={lanes} selected={new Set(["ok", "slow"])} />
    <HkPillToggleGroup
      label="Lane status"
      options={lanes}
      selected={new Set(["down"])}
      disabled
    />
  </div>
);
```

## パンできる並び

トラックはピルに寄り添う 1 行で、あふれるとパンします。ホイールは横に動かし（縦のノッチは横軸に変換されます）、マウスのドラッグはパンし、タッチのスワイプはネイティブにスクロールします。並びがあふれると、ホストがスタイルを当てられるよう `data-h-overflow` の印を立てます。コンポーネント自身は端のフェードを出荷していません。押下がパンになるのはポインタが 5px はみ出してからなので、普通のクリックはそのままトグルになります。そしてパンが残すクリックはちょうど 1 回だけ飲み込まれるので、ドラッグが誤ってファセットを切り替えることはありません。スマートフォンではトラックは折り返すグループに戻り、そこではパンは不要です。

トラックはレーンを埋めるのではなくピルに寄り添うので、狭いテーブルのセルの中の 2 つのオプションのグループは、枠付きの空の箱ではなく自分の幅に枠を付けます。`disabled` はすべてのピルを不活性にし、all ピルも含みます。無効なエディターがホストの拒否する切り替えを差し出すべきではありません。

`renderTrailing` はピルのラベルの後にあなた自身のノードを追加します。描画されるピルごとに 1 回呼ばれ、all ピルには `null`、それ以外にはオプションの `value` が渡されます。描画のたびに再評価されるので、ノードはホストが保持している状態に従います。並び順の矢印、件数、小さなバッジなどです。

```hikari tsx
import { HkPillToggleGroup, type HkPillToggleGroupOption } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const lane: CSSProperties = { maxWidth: "240px" };

const regions: HkPillToggleGroupOption[] = [
  { value: "north", label: "North" },
  { value: "south", label: "South" },
  { value: "east", label: "East" },
  { value: "west", label: "West" },
  { value: "central", label: "Central" },
  { value: "remote", label: "Remote" },
];

export default () => (
  <div style={lane}>
    <HkPillToggleGroup label="Regions" options={regions} selected={new Set(["east", "west"])} />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `label` | `String` | — | ✓ |
| `options` | `Array as PropType<HkPillToggleGroupOption[]>` | `() => []` | — |
| `selected` | `Object as PropType<Set<string>>` | `() => new Set<string>()` | — |
| `allLabel` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `renderTrailing` | <code>Function as PropType&lt;(value: string &#124; null) =&gt; VNode &#124; undefined&gt;</code> | `undefined` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `toggle` | `string` |
| `all` | — |

<!-- api:end -->

## アクセシビリティ

- トラックは `role="group"` で、そのアクセシブル名は `label` です。これは必須です。ラベルのないピルの集まりは、何を切り替えるのかについて何も語らないからです。
- 各ピルはネイティブの `<button type="button">` で `aria-pressed` を公開するので、そのオン / オフの状態は色合いから推測されるのではなく読み上げられます。all ピルも同じ意味のトグルで、何も選ばれていないときに押されています。
- すべてのピルは Tab で届き、Enter か Space で動作します。トラック自体はフォーカスを取らず、パンはピルをタブ順から外すことのないポインタのジェスチャーです。
- アイコンはラベルへの装飾的な追加です。ピルの名前は常にそのテキストなので、アイコンだけのオプションは表現できません。すべてのオプションに `label` を与えてください。
- `disabled` はすべてのピルにネイティブの `disabled` 属性を設定し、それらをタブ順から外し、利用不可であることを支援技術に伝えます。

## 関連コンポーネント

- [HkCheckbox](./checkbox.md) — それぞれにキャプションを持つ独立した選択。
- [HkRadio](./radio.md) — 短いリストからの 1 つの選択。
- [HkSwitch](./switch.md) — フォームの行の中の単一のオン / オフ。
- [HkSlider](./slider.md) — 連続したトラックに沿った 1 つの値。
- [HkSelect](./select.md) — 面を開く、より長いリスト。
- [HkButton](./button.md) — 状態ではなくアクション。
