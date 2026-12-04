---
title: AdaptiveTabs アダプティブタブ
icon: unfold-vertical
component:
  layer: layer2
  group: menus-tabs
  order: 90
  vue: HkAdaptiveTabs
---

# AdaptiveTabs

`HkAdaptiveTabs` は 1 つのタブのリストを 2 通りに描画するものです。広いビューポートではタブの帯そのものです。スライドするインジケーター、矢印キーの移動、キーごとのアイコンのスロットを備えた標準のピルのグループです。768px 未満では同じリストがセレクト風のトリガーに畳まれ、アクティブなタブのアイコン、ラベル、キャレットを表示します。そのポップアップはオプションを行として並べ、スマートフォンではボトムシートとして立ち上がります。

- 値の契約は決して形を変えません。`modelValue` と `update:modelValue` がどちらの形も駆動するので、`?tab=` のディープリンクやストアに束縛した値もブレークポイントをまたいで動き続けます。
- ページの飾りがヘッダーや footer の中央のスロットにアンカーするボタングループに使います。スマートフォンで 10 個のタブの帯が押し込まれると場所を無駄に使うからです。スクロールの挙動や末端のアクションを伴って帯のままでなければならない帯は `HkTabs` そのもので、素のドロップダウンのフィールドは `HkSelect` です。
- 構成するのであって、再実装はしません。広い側の枝は `HkTabs`、狭い側の枝は `HkButton` と `HkSelectPanel` で、このコンポーネントが所有するのは分岐とオプションの行だけです。

## インポート

```tsx
import { HkAdaptiveTabs } from "@celestia-island/hikari";
```

このコンポーネントは `HkAdaptiveTabs` と、短い別名の `HAdaptiveTabs` としてエクスポートされます。このページは Vue 専用です。Rust のミラーはなく、クレートのタブの面は `SegmentedTabs` で、デスクトップの `HkTabs` の帯だけをミラーします。ブレークポイントもトリガーもシートもありません。

`tabs` は `TabItem` の配列（`{ key, label, icon?, badge?, disabled? }` で、`HkTabs` が取るのと同じ型）です。重複したキーは重複した行を描画するのではなく捨てられ（最初のものが勝ちます）、`ariaLabel` と、アクセシブルな `label` を持たないバッジは、開発時のみのコンソールの警告を出します。シートの行と帯がその規則を共有します。

例はブロック形式のデフォルトエクスポート（`export default { setup() { return () => … } }`）で書かれています。`ref` を保持するからです。状態を持たない例はアロー関数で書かれます。どちらの形も docs の殻のモジュールの契約を満たします。

1 つのリスト、2 つの枝

分岐は `useBreakpoint().isMobile`、つまりビューポートの幅が 768px 未満かどうかです。ライブラリのシートファミリーが使うのと同じしきい値なので、狭い形はシートが来るはずのまさにそのときに来ます。値、アイコン、バッジはどちらの枝でも何も変わりません。

- 広い側の枝は `<HkTabs>` を描画し、`variant`、`block`、`renderPanels`、`ariaLabel` をそのまま渡し、すべてのスロット（キーごとの `icon-<key>` のスロットも含む）を転送します。
- 狭い側の枝は `HkButton`（ghost、small）を描画し、アクティブなタブのアイコン、そのラベル、ピッカーが開いているときに回転する `ChevronDown` のキャレットを載せます。ボタンは `aria-haspopup="dialog"` を持ち、`aria-expanded` が開閉の状態に従います。
- 狭い側の枝の行はボタンで、現在のオプションに `data-checked`、無効なタブに `disabled` が付きます。押すとピッカーが閉じ、タブが無効でもすでに現在のものでもなければ `update:modelValue` を emit します。

`variant` は広い側の枝の動作モードです。`pill`（デフォルトで、`tablist` / `tab` / `aria-selected` の意味論）か `segmented`（`radiogroup` / `radio` / `aria-checked`）です。狭い側の枝はそれを無視します。畳まれた帯はどちらでも 1 つのピッカーだからです。

```hikari tsx
import { HkAdaptiveTabs, iconByName, type TabItem } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const tabs: TabItem[] = [
  { key: "overview", label: "Overview", icon: iconByName("LayoutDashboard") },
  { key: "members", label: "Members", icon: iconByName("User") },
  { key: "billing", label: "Billing", icon: iconByName("CreditCard") },
];

const frame: CSSProperties = { width: "420px" };

export default {
  setup() {
    const tab = ref("members");

    return () => (
      <div style={frame}>
        <HkAdaptiveTabs
          modelValue={tab.value}
          onUpdate:modelValue={(value: string) => {
            tab.value = value;
          }}
          tabs={tabs}
          ariaLabel="Account section"
        />
      </div>
    );
  },
};
```

アイコンとバッジはどちらの形にも乗る

タブのグリフは、与えられていれば `icon-<key>` スロットから、そうでなければ `TabItem.icon` から来ます。どちらの枝でも同じ優先順位なので、リストが畳まれてもタブがアイコンを失うことはありません。名前付きのスロットが項目の vnode に勝ち、それによってホストは配列を組み直さずにグリフを差し替えられます。

`TabItem.badge` はどちらの枝でも [CornerBadge](./corner-badge.md) に乗ります。広い帯ではラベルの隣、ピッカーでは行のラベルの隣です。コンポーネントは 2 つの形がずれないよう帯自身の規則を行に適用します。件数の 0 も描画され（`showZero`: タブの件数は存在の情報であり、通知のノイズではありません）、オフセットのデフォルトは配置に従い（側面の印はぴったり付き、角の印は 4px の余白を保ちます）、ラベルのないタブにはバッジが付きません。バッジはラベルにアンカーするからです。常に `badge.label`（「3 active」のようなアクセシブル名）を渡してください。さもないと印は `aria-hidden` の装飾になり、件数はどこにも通知されません。

```hikari tsx
import { HkAdaptiveTabs, iconByName, type TabItem } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const tabs: TabItem[] = [
  {
    key: "inbox",
    label: "Inbox",
    icon: iconByName("MessageSquare"),
    badge: { count: 12, label: "12 unread" },
  },
  {
    key: "drafts",
    label: "Drafts",
    icon: iconByName("FileCode"),
    badge: { count: 0, label: "No drafts" },
  },
  { key: "sent", label: "Sent", icon: iconByName("Send") },
  { key: "archive", label: "Archive", icon: iconByName("FileArchive"), disabled: true },
];

const frame: CSSProperties = { width: "420px" };

export default {
  setup() {
    const tab = ref("inbox");

    return () => (
      <div style={frame}>
        <HkAdaptiveTabs
          modelValue={tab.value}
          onUpdate:modelValue={(value: string) => {
            tab.value = value;
          }}
          tabs={tabs}
          ariaLabel="Mailbox"
        />
      </div>
    );
  },
};
```

変種の選び方と、意図的に欠けているプロップ

`block` は広い帯を行いっぱいにし（フォームの行のレイアウト）、`placement` は狭いポップアップがトリガーに対してどこで開くかを決めます。デフォルトは `bottom-start`（下向きに開く）で、`bottom-center`、`bottom-end`、またはビューポートの下端に固定されたトリガー（footer 中央のグループなど）向けの `top-*` の鏡像も指定できます。選んだ辺に収まらないときポップアップは自動でフリップします。

`renderPanels` のデフォルトはここでは `false` で、`HkTabs` の `true` ではありません。このコンポーネントはトリガーを描画するもので、パネルのスロットはここでは管理されません。広い側の枝のパネルのスロットをホストが用意するときにだけ `true` を渡してください。`HkTabs` 専用の面のコントロールはまったく転送されません。`disabled`（帯全体）、`scrollable`、`scrollbar`、`startAction` / `endAction`、`mergeKeys` です。ページの飾りのグループは自分を丸ごと無効にせず、帯の装飾も身に着けません。それらが必要なら `HkTabs` を直接使いたいということです。

```hikari tsx
import { HkAdaptiveTabs, type TabItem } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const tabs: TabItem[] = [
  { key: "day", label: "Day" },
  { key: "week", label: "Week" },
  { key: "month", label: "Month" },
];

const column: CSSProperties = { display: "grid", gap: "16px", width: "420px" };
const caption: CSSProperties = { margin: "0", font: "inherit", color: "#5b6472" };
const footer: CSSProperties = {
  position: "relative",
  height: "160px",
  padding: "8px",
  border: "1px dashed #c3cad4",
  borderRadius: "8px",
};

export default {
  setup() {
    const range = ref("week");

    return () => (
      <div style={column}>
        <HkAdaptiveTabs
          modelValue={range.value}
          onUpdate:modelValue={(value: string) => {
            range.value = value;
          }}
          tabs={tabs}
          variant="segmented"
          block
          ariaLabel="Range"
        />
        <p style={caption}>Current range: {range.value}</p>
        <div style={footer}>
          <HkAdaptiveTabs
            modelValue={range.value}
            onUpdate:modelValue={(value: string) => {
              range.value = value;
            }}
            tabs={tabs}
            placement="top-center"
            ariaLabel="Range, from the footer"
          />
        </div>
      </div>
    );
  },
};
```

ブレークポイントの下で

狭い側の枝こそこのコンポーネントの要点ですが、デスクトップのビューポートの静止画では示せません。分岐は `window.innerWidth` から読むので、形が変わるのは実際にウィンドウが狭いときだけです。768px 未満にリサイズすると帯はトリガーに畳まれ、押すとオプションのリストがシートとして開きます。

2 つの細部が入れ替えを安全にします。どちらの方向でもブレークポイントをまたぐと**開閉のフラグがリセット**されます。分岐の入れ替えが同じフラッシュの中でパネルをアンマウントし、パネル自身のモバイルで閉じるウォッチャーは自身のアンマウントを通って走れないからです。リセットがなければ狭いビューポートに戻ったときにシートが求められずに開き直り、その開き直しは余計な戻るガードの履歴のエントリも残してしまいます。またトリガーのラベルは、どのタブもその値に一致しないとき生の `modelValue` にフォールバックするので、古いディープリンクの値でも空のボタンではなく何かを表示します。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `modelValue` | `String` | — | ✓ |
| `tabs` | `Array as PropType<TabItem[]>` | — | ✓ |
| `variant` | <code>String as PropType&lt;"pill" &#124; "segmented"&gt;</code> | `"pill"` | — |
| `block` | `Boolean` | `false` | — |
| `renderPanels` | `Boolean` | `false` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `placement` | `String as PropType<SelectPanelPlacement>` | `"bottom-start"` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:modelValue` | `string` |

<!-- api:end -->

## アクセシビリティ

- `ariaLabel` は狭い側の枝の 3 つの面すべてに同時に名前を付けます。トリガーのボタン、シートのヘッダーのタイトル、そして（広い側の枝の `HkTabs` を通じて）帯そのものです。省くと開発時の警告が発火し、トリガーとシートは名前なしになります。
- 広い側の枝は `HkTabs` の意味論を保ちます。`pill` モードでは `role="tab"` と `aria-selected` を伴う `role="tablist"`、`segmented` モードでは `role="radio"` と `aria-checked` を伴う `role="radiogroup"`、ロービング tabindex を伴う矢印/Home/End の移動、無効なタブは飛ばされます。
- 狭い側のトリガーは `aria-haspopup="dialog"` と生きた `aria-expanded` を持つボタンなので、キャレットの回転が視覚的なものであっても開閉の状態は通知されます。キャレット自体は `aria-hidden` です。
- 狭い側の行はボタンで、`role="option"` の項目ではありません。現在のものは（クラスのフックである）`data-checked` を運び、`aria-checked` ではありません。ピッカーはリストボックスではなくボタンのダイアログなので、現在のオプションは選択の状態ではなく位置とラベルで通知されます。ラベルは見分けられる程度に区別してください。
- `label` のないバッジは `aria-hidden` になり、開発時の警告が発火します。件数は目に見えるのに、アクセシビリティツリーのどこにも存在しなかったことになるからです。件数を織り込んだ `badge.label`（「12 unread」）を渡してください。
- 重複したキーは本番では黙って捨てられます（開発時には警告がそれを名指しします）。同じ身元を共有する 2 つの行を描画するより捨てるほうが安全ですが、キーの衝突は常にホストのバグです。

## 関連コンポーネント

- [CornerBadge](./corner-badge.md) — `TabItem.badge` がどちらの形でも乗る件数の印です。
- [NavSidebar](./nav-sidebar.md) — 切り替えがタブではなくページを選ぶときの、既製のナビゲーションの帯です。
- [NavItem](./nav-item.md) — 切り替えがサイドバーの行き先であるときの、単一のナビゲーションの行です。
- `HkTabs` — このコンポーネントが広いビューポートで包む帯で、意図的に転送しないスクロールと装飾のオプションを備えます。
- `HkSelect` — そもそも畳むべきタブの帯がないときの、素のドロップダウンのフィールドです。
