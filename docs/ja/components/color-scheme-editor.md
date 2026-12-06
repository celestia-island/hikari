---
title: カラースキームエディター
icon: paintbrush
component:
  layer: layer3
  group: window-desktop
  order: 653
  parent: theme-toggle
  vue: HkColorSchemeEditor
  rust: ColorSchemeEditor
---

# ColorSchemeEditor

`HkColorSchemeEditor` はカスタムカラースキームのフォームの編集可能な本体です。ロケールごとの翻訳を持つ名前のフィールド、どのパレットを編集しているかを選ぶ Dark / Light のストリップ、7 つのアクセントのスウォッチ、そしてオンブランドの内容色とアプリが登録した任意の拡張トークングループを保持する「Extended colors」のセクションからなります。theme-toggle の複合に属し、[ColorSchemeDialog](./color-scheme-dialog.md) の中のフォームです。

エディターはモードごとに 7 つのアクセントトークン（`primary`、`secondary`、`accent`、`success`、`error`、`warning`、`info`）を編集し、他のすべてのサーフェストークンはそれらから**導出**されます。この分割が要点です。スキームは 40 の独立した色としてではなく、パレットとして書かれるのです。

### 使うべきとき

- ホストが自前のウィンドウ（設定タブ、ドロワー、サイドパネル）を所有する場合を除き、[ColorSchemeDialog](./color-scheme-dialog.md) の中にマウントしてください。その場合、このコンポーネントがフォームのすべてです。
- ウィンドウの外装、開く → 再初期化 → 保存のライフサイクル、`confirm` のペイロードはここではなくそのダイアログのものです。
- スウォッチのコントロール自体は [ColorPicker](./color-picker.md) で、モードのストリップはライブラリのセグメント化された `HkTabs` です。

## インポート

```tsx
import { HkColorSchemeEditor, type HCustomTheme } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;                        // (nothing from the crate root)
use hikari_components::prelude::*;               // ColorSchemeEditorProps, rsx!, VNode
use hikari_components::theme::ColorSchemeEditor; // the component lives under `theme`
```

`ColorSchemeEditor(ColorSchemeEditorProps { … })` は `hikari_components::theme` で宣言されています。クレートのルートはテーマプロバイダーの名前だけを再エクスポートし、プレリュードはプロップの型だけを持ち込みます。`rsx!` の中ではブロックレベルの `use` が唯一機能する綴りです。裸のタグは次を報告し、

```text
error[E0425]: cannot find function, tuple struct or tuple variant `ColorSchemeEditor` in this scope
```

`theme::ColorSchemeEditor { … }` のようなパスの形は `error: unexpected token` を報告します。値の型も同じ規則に従います。トークンの表を組み立てるホストは `SchemeTokens`、`SchemeRgb`、`SchemeMode` を自分の `use` のリストに入れる必要があります。どれもプレリュードから来ないからです。インポートせずに `mode: SchemeMode::Light` と名付けるのは `error[E0433]: cannot find type` `SchemeMode` `in this scope` になります。

## 名前、ロケールの翻訳、モードのストリップ

`showName`（デフォルト true）は、ラベルが「Theme name」、プレースホルダーが「Custom theme」の組み込みの名前入力を描画します。名前のフィールドを別の場所（エディターの上の「basic」タブなど）で所有するホストは `showName: false` を渡し、公開された `setThemeName()` を通じて値を流します。ドラフトは依然としてそれを運びます。

ロケールごとの名前のマップは別のフィールドです。`Record<locale, string>` で、ユーザーが入力するたびに確定され、ローカライズ入力のコンポーネントによって写し返されます。基底の名前は言語に依存しないフォールバックのままで、マップは翻訳を加えるだけであり、空の項目はドラフトが出ていく前に削除されます。言語のリストのデフォルトは hikari 自身のカタログ（`HK_LOCALE_CATALOG`）です。アプリレベルの言語切り替えを持つホストは、そこで使うのと同じリストを渡します。

モードのストリップは Dark / Light のセグメント化された `radiogroup` で、アプリのテーマを切り替えるのでは**ありません**。このフォームが編集するパレットを選ぶだけです。混乱を招きやすいので、それはストリップの下のヒントに明記されています。

```hikari tsx
import { HkColorSchemeEditor } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const form: CSSProperties = { width: "420px" };

export default () => (
  <div style={form}>
    <HkColorSchemeEditor />
  </div>
);
```

```hikari rust
use hikari_components::theme::ColorSchemeEditor;
rsx! {
    div { style: "width:420px",
        ColorSchemeEditor { show_name: true }
    }
}
```

## アクセントトークンと導出されるサーフェス

7 つのアクセントのスウォッチは 1 つのグリッドに並びます。どれかを編集すると、現在のモードのサーフェストークンが再導出されます。`background`、`surface`、`text`、`muted`、`border`、`focusedBorder`、`selectedBackground`、`selectedText`、`statusBarBackground` です。導出は決定論的でコンポーネントの外にあり、同じパレットは常に同じスキームを生みます。

オンブランドの 2 つの内容色、`onSolidText`（ブランドの塗りの上のテキスト）と `onSolidIcon`（スイッチのつまみのようなアイコンや図形）はユーザーが選べ、決して導出されません。それらはアクセントの行ではなく「Extended colors」のセクションの**最初のグループ**として描画されます。これは意図的な配置です。ニッチでめったに調整されない色であり、他の拡張パレットと一緒にあるべきものだからです。

トーンごとのインク（`onDanger`、`onSuccess`、`onWarning`、`onInfo`）は家の規則に従います。デフォルトは白で、塗りがそれを必要とするほど明るいときだけ黒です。`solidInk` が一度だけ決め、「WCAG の比率で勝った側」が決めることは決してありません。保存されたインクは、その塗りの上で読める限り生き残ります。コントラストが 4.5 を下回ると家の規則のインクに置き換わります。読めないラベルは設計上の選択ではないからです。

`[D]` 色の計算は側によって異なります。Vue は丸めずにチャネルを掛けます（`p.r * 0.27` は cssvar のテキストに入るまで小数のままです）。Rust のミラーも同じ理由で `f64` のチャネルを保ち、ピッカーの境界でのみ `SchemeRgb::as_rgb8` で丸めます。

```hikari tsx
import { HkColorSchemeEditor } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const form: CSSProperties = { width: "420px" };

export default () => (
  <div style={form}>
    <HkColorSchemeEditor showName={false} initialName="Dusk" />
  </div>
);
```

```hikari rust
use hikari_components::theme::ColorSchemeEditor;
rsx! {
    div { style: "width:420px",
        ColorSchemeEditor { show_name: false, theme_name: "Dusk".to_string() }
    }
}
```

## 拡張グループ

アプリが拡張トークングループを登録すると（`registerTokenGroup` / `registerTokenGroupConfig`）、セクションはグループごとに 1 つの拡張パネル（サブセクションを持つグループではサブセクションごとに 1 つ）を描画し、スロットを 2〜3 列のグリッドに並べます。コントロールはスロットの種類に従います。ローカライズされた完全な色名を示す色相クランプ付きの色ピッカー、数値スロットには単位付きで整形されたスライダー、列挙スロットにはセグメント化されたタブのストリップです。レジストリはリアクティブなので、エディターが最初に描画された後に登録されたグループも再マウントなしで現れます。

`[D]` Rust のミラーはグループのパネルを描画しません。数値のスライダー、列挙のストリップ、拡張の外装にはまだそちらに対応物がないので、ホストは `children` スロットを通じてオンブランドのグリッドの後に独自の拡張パネルを描画します。Vue がコンポーネント内で計算する色の計算のヘルパーは、Rust 側では純粋な関数として抽出されています（再初期化の `scheme_editor_reset` とドラフトの ID の `custom_theme_id`）。ホストは 2 つ目のコピーを書くのではなく、正確な導出を再利用します。

`[D]` ピッカーの公開は Rust 側では単一チャネルです。`open_picker` は `Option<SchemeEditKey>` で、押下は `on_picker_open_change` から出ていくので、一度に開くパネルは 1 つです。Vue のピッカーはインスタンスごとに 1 つの開いたフラグを持つので、複数が同時に開いたままにできます。

```hikari tsx
import { HkColorSchemeEditor } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const form: CSSProperties = { width: "420px" };

export default () => (
  <div style={form}>
    <HkColorSchemeEditor
      initialName="Dusk"
      localeOptions={[{ code: "en", label: "English" }, { code: "zh-Hans", label: "简体中文" }]}
    />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ColorSchemeEditor, SchemeMode};
rsx! {
    div { style: "width:420px",
        ColorSchemeEditor {
            mode: SchemeMode::Light,
            theme_name: "Dusk".to_string(),
            show_name: true,
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `initialDark` | `Object as PropType<ThemeSchemeTokens>` | `undefined` | — |
| `initialLight` | `Object as PropType<ThemeSchemeTokens>` | `undefined` | — |
| `initialGroups` | `Object as PropType<ThemeTokenGroupModes>` | `undefined` | — |
| `initialName` | `String` | `""` | — |
| `initialNameI18n` | `Object as PropType<Record<string, string>>` | `undefined` | — |
| `localeOptions` | `Array as PropType<HkLocaleOption[]>` | `() => HK_LOCALE_CATALOG.map((e) => ({ code: e.code, label: e.label }))` | — |
| `showName` | `Boolean` | `true` | — |

### Rust

**プロップ** — `ColorSchemeEditor`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `mode` | `SchemeMode` | `SchemeMode::Dark` | Which palette the editor edits (Vue: `modeTab`, default dark) — controlled; see the header delta. |
| `dark` | `SchemeTokens` | `SchemeTokens::default()` | The live dark draft (host-held). |
| `light` | `SchemeTokens` | `SchemeTokens::default()` | The live light draft (host-held). |
| `theme_name` | `String` | `""` | The scheme name field value (Vue: `initialName` seeded `themeName`). |
| `show_name` | `bool` | `true` | Render the built-in name input (Vue: `showName`, default true). |
| `open_picker` | `Option<SchemeEditKey>` | `None` | The currently disclosed picker (single-channel disclosure; see the header delta). |
| `on_token_change` | `Option<EventHandler<SchemeTokenEdit>>` | `None` | Every picker edit (accent and on-solid alike). |
| `on_mode_change` | `Option<EventHandler<SchemeMode>>` | `None` | Mode tab press (Vue: `update:modelValue` on the segmented strip). |
| `on_name_change` | `Option<EventHandler<String>>` | `None` | Name field input (Vue: `update:modelValue` on `HInput`). |
| `on_picker_open_change` | `Option<EventHandler<Option<SchemeEditKey>>>` | `None` | Picker disclosure press (the trigger toggling a panel). |
| `children` | `Element` | `(empty)` | Host extension-group panels, rendered after the on-solid grid (Vue: one expansion panel per registered token group). |

<!-- api:end -->

## アクセシビリティ

- すべてのスウォッチはラベル付きのボタンです。アクセシブル名はトークンのローカライズされた名前と値を組み合わせ（例えば「Primary #000000」）、ボタンは `aria-haspopup="dialog"` でピッカーのパネルを追跡する `aria-expanded` を持ちます。自前のピッカーのグリッド（Rust の `children` スロット）を描画するホストも、同じ名前を運ばなければなりません。
- Dark / Light のストリップは `aria-checked` を運ぶ `role="radio"` のトリガーとロービング tabindex を持つ `radiogroup` です。アクティブな段がグループの Tab 停止点で、残りは矢印キーで到達できます。Rust のミラーはグループを **「Editing palette」** と名付けます。この名前は、このストリップが編集するものであってアプリを切り替えないことを述べています。
- 名前のフィールドは本物の `<label>` + `<input>` の組なので、余分な `aria-label` を必要としません。ローカライズされた名前のフィールドも同様に、言語ごとのチップメニューを持つラベル付きの入力です。
- ストリップの下のモードのヒントはツールチップではなく目に見える散文なので、「これらのタブは編集するパレットを選ぶ」という説明は、ホバー時だけでなくすべてのユーザーが利用できます。
- 拡張グループの数値と列挙のスロットは、Rust 側ではコントロールの周りのフィールドのラッパーによってラベル付けされ、Vue の `HSlider` はスロットのラベルを `ariaLabel` として取ります。どちらも目に見えるキャプションだけに頼りません。
- Vue のピッカーのパネルは独自の処理で外側の押下と Escape によって閉じます。Rust のミラーは `open_picker` をプロップとして取り、押下を報告するので、閉じることを配線するのはホストの仕事です（ミニマップや persistent-toast のミラーが記述しているのと同じ劣化です）。

## 関連コンポーネント

- [ColorSchemeDialog](./color-scheme-dialog.md) — このフォームを枠で囲み、その保存のライフサイクルを所有する「Edit scheme」のウィンドウです。
