---
title: Localized Input ローカライズ入力
icon: case-upper
component:
  layer: layer2
  group: fields
  order: 120
  vue: HkLocalizedInput
  rust: LocalizedInput
---

# Localized Input

`HkLocalizedInput` は単一フィールドの多言語テキストエディターです。1 つの入力が**一度に 1 つの言語**を編集し、右端に乗る言語のチップがカタログにあるすべての言語のピッカーを開きます。ピッカーのタグはすでに翻訳を持つ言語で、検索できる追加の行は持たない言語です。

- 文字列にロケールごとの版がある内容エディター（ページのタイトル、ラベル、長い説明など）で、言語ごとに列を分けず 1 つのフィールドで全部を扱いたいときに使います。
- `modelValue` は常に**編集中の言語のテキスト**で、`translations` は全体のマップです。2 つは歩調を合わせており、打鍵のたびに `modelValue` を書き、その言語の値をマージした `update:translations` も emit するので、親は blur を監視せずに下書きを保存できます。
- 単一ロケールのテキストボックスには [HkInput](./input.md) を使ってください。言語の選択器だけが必要なら、それは素のセレクトであってこのコンポーネントではありません。

## インポート

```tsx
import { HkLocalizedInput, type HkLocaleOption } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // LocalizedInput, LanguageOption, InputSize
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust の形式は通常の関数 `LocalizedInput(LocalizedInputProps { … })` です。`rsx!` の中ではどのプロップも省略できます。`[D]` 構造の違いが 2 つあります。`translations` は JS のオブジェクトではなく**挿入順**の `Vec<(String, String)>` で（`HashMap` だとタグのリストと消去時のフォールバックの両方が崩れます）、Vue のローカルな `editLang` の ref は制御されたプロップ `edit_lang` になります。ミラーは状態を持たないので、言語の切り替えはすべて `on_language_change` に乗り、ホストが `edit_lang` を書き戻します。

1 つのフィールド、多数の言語

フィールド自体はミラーされた `HkInput` です。先頭に `Languages` のグリフがあり、テキストは中央寄せで、右端にチップ（その言語の自称とキャレットを並べた primary の `Badge`）が乗ります。チップが表示するのはラベルだけで、ロケールのコードは開いたメニューの中で各タグの淡色の接尾辞として現れるので、フィールドの幅がコードのぶんだけ広がることはありません。

ピッカーは複数/タグモードの `HkAffixPicker` です。翻訳が入っている言語ごとに 1 つのタグ、編集中の言語のタグにはアクティブな点（まだ空ならイタリックの「Not set」）が付き、まだ存在しない言語の検索できるリストがあります。言語を選ぶと現在のテキストが確定され、フィールドはその言語の保存済みテキストに切り替わり、入力にフォーカスが戻ります。やることが残っていなければチップは自分を無効にします。何も埋まっておらず、追加できるものもなく、切り替える他のタグもない場合です。

```hikari tsx
import { HkLocalizedInput, type HkLocaleOption } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const locales: HkLocaleOption[] = [
  { code: "en", label: "English" },
  { code: "zh-Hans", label: "简体中文" },
  { code: "ja", label: "日本語" },
];

const text = ref("Publish changes");
const translations = ref<Record<string, string>>({ en: "Publish changes", "zh-Hans": "发布更改" });
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkLocalizedInput
      label="Action label"
      modelValue={text.value}
      sourceLang="en"
      translations={translations.value}
      localeOptions={locales}
      onUpdate:modelValue={(value: string) => { text.value = value; }}
      onUpdate:translations={(value: Record<string, string>) => { translations.value = value; }}
      onLanguagechange={() => {}}
    />
    <HkLocalizedInput
      label="Footnote"
      modelValue=""
      sourceLang="en"
      translations={{}}
      localeOptions={locales}
      placeholder="Add the footnote used under the summary"
      onUpdate:modelValue={() => {}}
      onUpdate:translations={() => {}}
      onLanguagechange={() => {}}
    />
  </div>
);
```

```hikari rust
let locales = vec![
    LanguageOption { code: "en".to_string(), label: "English".to_string(), ..Default::default() },
    LanguageOption { code: "zh-Hans".to_string(), label: "简体中文".to_string(), ..Default::default() },
    LanguageOption { code: "ja".to_string(), label: "日本語".to_string(), ..Default::default() },
];
let translations = vec![
    ("en".to_string(), "Publish changes".to_string()),
    ("zh-Hans".to_string(), "发布更改".to_string()),
];
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        LocalizedInput {
            model_value: "Publish changes".to_string(),
            source_lang: "en".to_string(),
            edit_lang: "en".to_string(),
            translations: translations,
            locale_options: locales.clone(),
            label: Some("Action label".to_string()),
        }
        LocalizedInput {
            model_value: String::new(),
            source_lang: "en".to_string(),
            edit_lang: "en".to_string(),
            locale_options: locales,
            label: Some("Footnote".to_string()),
            placeholder: "Add the footnote used under the summary".to_string(),
        }
    }
}
```

Rust のカードは静止したフレームで、チップは `edit_lang` の言語のラベルを読み、ピッカーは開いていません。`locales.clone()` があるのは 2 つのフィールドが同じリストを消費するからです。1 つ目のフィールドが自分のコピーを保ち、2 つ目が残りを受け取ります。

複数行、サイズ、消去時のフォールバック

`multiline` はベースの入力を、同じチップの飾りの中の自動で伸びるテキストエリアに差し替え、`rows` はその高さの初期値を与え、`autoGrow` は内容に合わせて伸ばします。`size` はベース入力の `sm` / `md` / `lg` の段階を動かします。`label` はボックスの上のキャプションで、`placeholder` はその中のプロンプトです。

タグの × で言語を消すと `translations` から取り除かれます。それが編集中の言語だった場合、フィールドはフォールバックへ移ります。`sourceLang` がまだ翻訳を持っていればそれへ、なければ残っている最初のものへ、それもなければ `sourceLang` 自体へ移り、移ったことを通知します。他の言語を消してもフィールドは決して移りません。値は**トリムして**保存されます。トリムすると空になる翻訳はマップから刈り取られるので、保存されたマップとフィールドが空白をめぐって食い違うことはありません。

```hikari tsx
import { HkLocalizedInput, type HkLocaleOption } from "@celestia-island/hikari";

const locales: HkLocaleOption[] = [
  { code: "en", label: "English", flag: "🇬🇧" },
  { code: "zh-Hans", label: "简体中文", flag: "🇨🇳" },
  { code: "ja", label: "日本語", flag: "🇯🇵" },
  { code: "de", label: "Deutsch", flag: "🇩🇪" },
];

export default () => (
  <div style={{ display: "grid", gap: "16px", maxWidth: "420px" }}>
    <HkLocalizedInput
      label="Summary"
      modelValue="A short paragraph shown above the feed."
      sourceLang="en"
      multiline
      autoGrow
      rows={4}
      size="md"
      translations={{
        en: "A short paragraph shown above the feed.",
        "zh-Hans": "显示在信息流上方的一段短文。",
        de: "",
      }}
      localeOptions={locales}
      onUpdate:modelValue={() => {}}
      onUpdate:translations={() => {}}
      onLanguagechange={() => {}}
    />
    <HkLocalizedInput
      label="Badge"
      modelValue="New"
      sourceLang="en"
      size="sm"
      disabled
      translations={{ en: "New", ja: "新着" }}
      localeOptions={locales}
      onUpdate:modelValue={() => {}}
      onUpdate:translations={() => {}}
      onLanguagechange={() => {}}
    />
  </div>
);
```

```hikari rust
let locales = vec![
    LanguageOption { code: "en".to_string(), label: "English".to_string(), flag: Some("🇬🇧".to_string()) },
    LanguageOption { code: "zh-Hans".to_string(), label: "简体中文".to_string(), flag: Some("🇨🇳".to_string()) },
    LanguageOption { code: "ja".to_string(), label: "日本語".to_string(), flag: Some("🇯🇵".to_string()) },
    LanguageOption { code: "de".to_string(), label: "Deutsch".to_string(), flag: Some("🇩🇪".to_string()) },
];
let mut de = String::new();
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        LocalizedInput {
            model_value: "A short paragraph shown above the feed.".to_string(),
            source_lang: "en".to_string(),
            edit_lang: "en".to_string(),
            multiline: true,
            auto_grow: true,
            rows: 4,
            translations: vec![
                ("en".to_string(), "A short paragraph shown above the feed.".to_string()),
                ("zh-Hans".to_string(), "显示在信息流上方的一段短文。".to_string()),
                ("de".to_string(), de.trim().to_string()),
            ],
            locale_options: locales.clone(),
            label: Some("Summary".to_string()),
        }
        LocalizedInput {
            model_value: "New".to_string(),
            source_lang: "en".to_string(),
            edit_lang: "en".to_string(),
            size: InputSize::Small,
            disabled: true,
            translations: vec![
                ("en".to_string(), "New".to_string()),
                ("ja".to_string(), "新着".to_string()),
            ],
            locale_options: locales,
            label: Some("Badge".to_string()),
        }
    }
}
```

値が空文字列の `de` のキーはマップにありますが、埋まった言語ではないのでタグのリストがそれを無視します。これはどちら側でも使っている同じ `filledCodes` の規則であり、埋まっていない言語がフィールドを切り替えた瞬間にリストから消える理由でもあります。空の値が入力からマップに入ることはありません。無効なフィールドは行全体を淡くし、チップを無効にします。

インタラクション

Vue の 2 つの経路でエディターを駆動するのに十分です。`update:modelValue` がテキストを動かし、`update:translations` がマージされたマップを運び、`languagechange` がフィールドがどの言語へ移ったかをホストに伝えます。下のカードは 3 つとも示しています。

```hikari tsx
import { HkLocalizedInput, type HkLocaleOption } from "@celestia-island/hikari";
import { ref } from "vue";

const locales: HkLocaleOption[] = [
  { code: "en", label: "English" },
  { code: "zh-Hans", label: "简体中文" },
  { code: "ja", label: "日本語" },
  { code: "de", label: "Deutsch" },
];

const text = ref("Save changes");
const map = ref<Record<string, string>>({ en: "Save changes" });
const lang = ref("en");

export default () => (
  <div style={{ display: "grid", gap: "12px", maxWidth: "420px" }}>
    <HkLocalizedInput
      label="Button label"
      modelValue={text.value}
      sourceLang="en"
      translations={map.value}
      localeOptions={locales}
      onUpdate:modelValue={(value: string) => { text.value = value; }}
      onUpdate:translations={(value: Record<string, string>) => { map.value = value; }}
      onLanguagechange={(code: string) => { lang.value = code; }}
    />
    <p style={{ margin: 0, fontSize: "12px" }}>
      Editing {lang.value} · {Object.keys(map.value).join(", ") || "no translations yet"}
    </p>
  </div>
);
```

`[D]` Rust の経路も同じ 3 つの書き込み（`oninput`、`on_translations_change`、`on_language_change`）に、ピッカーのパススルー `picker_open` / `picker_query` / `picker_anchor` とそれらの書き手を加えたものです。ミラーはポップアップの状態を持てないので、ホストが持ちます。ミラーのタグの × は**即座に**消去します。Vue の × は共有の `HkMessageBox` の確認を開き、その確定ボタンが消去を行いますが、このホストにはダイアログサービスが存在しないため、そのガードはここではオプトアウトされています（`confirm_remove: false`）。ガードが必要なホストは消去の縁に独自のものを挟んでください。

知っておく価値のあるソース側の欠陥があります。ミラーは `props.placeholder` を無条件に `Some(...)` としてベース入力に渡しますが、Vue の placeholder のデフォルトは空文字列で、ベースのフィールドは本物の文字列を実際のプロンプトとして扱います。したがって設定されていない Rust の placeholder は、ベースフィールド自身の文言へのフォールバックではなく、それを上書きしてしまいます。同じ形はファミリーの他の場所のローカライズされた placeholder のフォールバックにも現れます。

## アクセシビリティ

- フィールドはベース入力自身の殻です。`label` を渡すとキャプションは本物の `<label>` になり、フィールドはベース入力のキーボードの挙動を保ちます。先頭の `Languages` のグリフは `aria-hidden` でテキストの代替を持ちません。言語に名前を付けるのはチップです。
- チップは、どちら側でも i18n キー `hikari::localizedInput.chooseLanguage`（「Choose editing language」）で名付けられたボタンです（クレートのバンドルでは `components.hk.localizedInput.*`）。ピッカーの検索フィールドは「Add language」と名付けられ、空の状態は「No matching language」と読みます。
- タグの主要なテキストはその言語の現在の翻訳で、アクセシブル名は自称とロケールのコードを運びます。そのため埋まっていない言語も消えるのではなく「Not set」として自分を通知します。
- `[D]` Vue のタグの × は `HkMessageBox` の確認を開きます。押下自体は問い合わせるだけで、消去するのはダイアログの確定です。Rust のミラーはその押下で、あいだにダイアログを挟まずに消去します。Rust のホストに確認のガードを文書化しないでください。損失を受け入れられないなら独自のものを用意してください。
- `[D]` Rust ではフォーカスはホストの仕事です。Vue はチップの mousedown を抑止し、ピックの後にフィールドへフォーカスを戻し、`sourceLang` の変化を watch で追います。ミラーはどちらも行わない（フォーカスする要素のハンドルも、watch するローカル状態もない）ので、ホストが `localized_input_switch` を通じて `sourceLang` の縁を駆動します。
- ピッカーのポップアップは独自のスクロール領域をマウントせず、Vue では共有のスタッキングコンテキストに参加します。Rust ではピッカーのミラーの文書化された差分（リストのトランジションなし、ポップアップマネージャーの帯なし）を継承します。

## 関連コンポーネント

- [HkInput](./input.md) — このコンポーネントが包む単一ロケールのテキストフィールドです。
- [HkFilePickerField](./file-picker-field.md) — 入力に末尾のチップとピッカーの手段を組み合わせる、もう 1 つのフィールドです。
- [HkSliderField](./slider-field.md) — テキストではなく値のための、箱入りの行のパターンです。
- [HkTagInput](./tag-input.md) — 項目が言語ごとに 1 つではなく、複数の自由な文字列であるとき。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `sourceLang` | `String` | `"en"` | — |
| `translations` | `Object as PropType<Record<string, string>>` | `() => ({})` | — |
| `localeOptions` | `Array as PropType<HkLocaleOption[]>` | `() => []` | — |
| `multiline` | `Boolean` | `false` | — |
| `autoGrow` | `Boolean` | `false` | — |
| `rows` | `Number` | `3` | — |
| `label` | `String` | `undefined` | — |
| `placeholder` | `String` | `""` | — |
| `disabled` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:modelValue` | `string` |
| `update:translations` | `Record<string, string>` |
| `languagechange` | `string` |

### Rust

**プロップ** — `LocalizedInput`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | The text of the language being edited (Vue: `modelValue`, ""). |
| `source_lang` | `String` | `"en".to_string()` | The app's source language — the field's first edit target and the erase fallback (Vue: `sourceLang`, default "en"). |
| `translations` | `Vec<(String, String)>` | `[]` | Per-language values, INSERTION-ORDERED (see the header prop mapping). |
| `locale_options` | `Vec<LanguageOption>` | `[]` | The app's locale catalog — the same list its language switcher uses (Vue: `localeOptions`). |
| `multiline` | `bool` | `false` | Render the editor as an auto-growing textarea (long-form translations) instead of a single-line input. |
| `auto_grow` | `bool` | `false` | Grow the multiline field with its content (multiline only). |
| `rows` | `u32` | `3` | Visible row count of the multiline field (Vue default 3). |
| `label` | `Option<String>` | `None` | — |
| `placeholder` | `String` | `""` | — |
| `disabled` | `bool` | `false` | — |
| `size` | `InputSize` | `InputSize::Medium` | Field size step (`basic::InputSize`, Vue <code>"sm" &#124; "md" &#124; "lg"</code>). |
| `edit_lang` | `String` | `"en".to_string()` | The language being edited (Vue's local `editLang` ref, seeded from `sourceLang`; the host owns moves — every switch rides `on_language_change`). |
| `picker_open` | `bool` | `false` | The picker popup's visibility (pass-through). |
| `picker_query` | `String` | `""` | The picker popup's live filter text (pass-through). |
| `picker_anchor` | `Option<PopoverAnchorRect>` | `None` | The chip rect to anchor the popup against (pass-through; `feedback::popover::anchor_rect_from_element_id` measures one by id). |
| `oninput` | `Option<EventHandler<String>>` | `None` | Fires with the edited language's new text (Vue: `update:modelValue`). |
| `on_translations_change` | `Option<EventHandler<Vec<(String, String)>>>` | `None` | Fires with the next translation map (Vue: `update:translations`). |
| `on_language_change` | `Option<EventHandler<String>>` | `None` | Fires after the edited language changed (switch or add — Vue: `languagechange`). |
| `on_picker_open_change` | `Option<EventHandler<bool>>` | `None` | The picker's open writer (pass-through). |
| `on_picker_query_change` | `Option<EventHandler<String>>` | `None` | The picker's filter writer (pass-through). |

<!-- api:end -->
