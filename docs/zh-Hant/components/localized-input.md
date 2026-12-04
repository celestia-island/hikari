---
title: LocalizedInput 多語言輸入框
icon: case-upper
component:
  layer: layer2
  group: fields
  order: 120
  vue: HkLocalizedInput
  rust: LocalizedInput
---

# Localized Input 多語言輸入框

`HkLocalizedInput` 是單一欄位的多語言文字編輯器：一個一次只編輯**一種語言**的輸入，右緣搭著一顆語言晶片，開啟目錄所提供每種語言的選擇器。選擇器的標籤是已有翻譯的語言；可搜尋的新增列是還沒有的。

- 字串有逐語言變體的任何內容編輯器都用它——頁面標題、標籤、長描述——而一個欄位必須同時服務它們全部，而不是每種語言一欄。
- `modelValue` 永遠是**正在編輯那種語言的文字**；`translations` 是整份映射。兩者同步：每次按鍵都寫 `modelValue`，同時以合併該語言值的 `update:translations` 發出，所以父層可以保存草稿而不必等失焦。
- 單一語言文字框請用 [HkInput](./input.md)；只需要語言選擇器，那是普通下拉，不是這個元件。

## 匯入

```tsx
import { HkLocalizedInput, type HkLocaleOption } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // LocalizedInput, LanguageOption, InputSize
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust 形態是普通函式 `LocalizedInput(LocalizedInputProps { … })`。在 `rsx!` 裡每個 prop 都可以省略。`[D]` 兩個結構差異：`translations` 是**依插入順序**的 `Vec<(String, String)>` 而不是 JS 物件（`HashMap` 會把標籤清單與清除回落都打亂），而 Vue 的本機 `editLang` ref 是受控 prop `edit_lang`——鏡像不保持狀態，所以每次切換語言都經由 `on_language_change`，由宿主把 `edit_lang` 寫回。

## 一個欄位，多種語言

欄位本身是鏡像的 `HkInput`：`Languages` 字形在前導，文字置中，而右緣帶晶片（主色 `Badge` 加該語言的自稱與箭頭）。晶片只顯示標籤——語言代碼在開啟的選單裡作為每個標籤的低調後綴出現——所以欄位的寬度永不為代碼付費。

選擇器是複選／標籤模式的 `HkAffixPicker`：每個已填翻譯一個標籤、正在編輯那種語言的標籤帶作用中圓點（它仍空著時是斜體的「Not set」），以及尚未出現的語言的可搜尋清單。選一種語言會提交當前文字、把欄位切到該語言已存的文字並重新聚焦輸入。晶片在沒有事情可做之後就停用自己：沒有已填、沒有可加、也沒有別的標籤可切。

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

Rust 卡片是靜止幀；它的晶片讀 `edit_lang` 那種語言的標籤，而選擇器不開。`locales.clone()` 在那裡，是因為兩個欄位消費同一份清單——第一個欄位留著它的副本，第二個拿走剩下的。

## 多行、尺寸與清除回落

`multiline` 把基底輸入換成同一套晶片外觀裡的自動成長 textarea，`rows` 種下高度而 `autoGrow` 讓它隨內容伸展；`size` 跑基底輸入的 `sm` / `md` / `lg` 級距。`label` 是盒子上方的說明，`placeholder` 是盒內的提示。

經由標籤 × 清除一種語言會把它從 `translations` 丟掉；若那是正在編輯的語言，欄位移到回落——`sourceLang` 仍保有翻譯時用它，否則第一個剩下的，否則 `sourceLang` 本身——並播報這次移動。清除任何其他語言永不移動欄位。值以**修剪後**儲存：修剪後空無一物的翻譯會從映射裡剪掉，所以儲存的映射與欄位永不會因空白而不一致。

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

值為空字串的 `de` key 在映射裡但不是已填語言，這就是標籤清單忽略它的原因；那是兩側同樣用的 `filledCodes` 規則，也是為什麼未填的語言會在欄位切走的那一刻離開清單——空值永不經由打字進入映射。停用的欄位讓整列變暗並停用晶片。

## 互動

兩條 Vue 通道就足以驅動編輯器：`update:modelValue` 移動文字、`update:translations` 帶合併後的映射，而 `languagechange` 告訴宿主欄位移到哪種語言。下面的卡片展示三者。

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

`[D]` Rust 通道是同樣三次寫入（`oninput`、`on_translations_change`、`on_language_change`），加上選擇器透傳 `picker_open` / `picker_query` / `picker_anchor` 與它們的寫入器——鏡像無法擁有彈出層的狀態，所以由宿主擁有。鏡像的標籤 × **立即**清除：Vue 的 × 開啟一個共用的 `HkMessageBox` 確認，其 Confirm 按鈕執行清除，而那道防護在這裡被選擇退出（`confirm_remove: false`），因為這個宿主上沒有對話框服務。想要那道防護的宿主，自己在清除邊緣插入。

值得知道的原始碼缺陷：鏡像無條件把 `props.placeholder` 以 `Some(...)` 交給基底輸入，但 Vue 的佔位預設空字串，而基底欄位把真字串當成真實提示。所以未設定的 Rust 佔位會勝過基底欄位自己的文案，而不是回落到它——同樣的形狀也出現在這個家族別處的多語言佔位回落裡。

## 無障礙

- 欄位是基底輸入自己的外殼：傳了 `label` 時說明是真正的 `<label>`，而欄位保持基底輸入的鍵盤行為。前導的 `Languages` 字形是 `aria-hidden`，不帶文字替代——命名語言的是晶片。
- 晶片是按鈕，兩側由 i18n key `hikari::localizedInput.chooseLanguage`（「Choose editing language」）命名（crate bundle 裡是 `components.hk.localizedInput.*`）；選擇器的搜尋欄位名為「Add language」，而它的空狀態讀作「No matching language」。
- 一個標籤的主文字是該語言當前的翻譯，而它的無障礙名稱帶自稱與語言代碼——所以未填的語言會以「Not set」宣告自己，而不是消失。
- `[D]` Vue 的標籤 × 開啟 `HkMessageBox` 確認——按壓本身只是詢問，而對話框的 Confirm 才是清除的那個。Rust 鏡像在那次按壓就清除，中間沒有對話框。不要把確認防護寫成 Rust 宿主的文件，而在損失不可接受時自己提供。
- `[D]` 焦點在 Rust 是宿主的事：Vue 抑制晶片的 mousedown 並在選取後重新聚焦欄位，還 watch `sourceLang` 變更；鏡像兩者都不做（沒有元素手柄可聚焦，沒有本機狀態可 watch），所以宿主經由 `localized_input_switch` 驅動 `sourceLang` 邊緣。
- 選擇器彈出層不掛自己的捲動區，並在 Vue 裡參與共用的層疊上下文；在 Rust 裡它繼承選擇器鏡像已記載的差異（沒有清單過渡、沒有 popup-manager 帶）。

## 相關元件

- [HkInput](./input.md) —— 這個元件所包裝的單一語言文字欄位。
- [HkFilePickerField](./file-picker-field.md) —— 另一個把輸入與尾端晶片加選擇器可負擔性配在一起的欄位。
- [HkSliderField](./slider-field.md) —— 裝框列樣式，用於值而不是文字。
- [HkTagInput](./tag-input.md) —— 當條目是幾個自由格式字串而不是每種語言一個時。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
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

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:modelValue` | `string` |
| `update:translations` | `Record<string, string>` |
| `languagechange` | `string` |

### Rust

**屬性** — `LocalizedInput`

| 屬性 | 類型 | 預設值 | 說明 |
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
