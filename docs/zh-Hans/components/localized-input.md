---
title: LocalizedInput 多语言输入框
icon: case-upper
component:
  layer: layer2
  group: fields
  order: 120
  vue: HkLocalizedInput
  rust: LocalizedInput
---

# LocalizedInput 多语言输入框

`HkLocalizedInput` 是单字段的多语言文本编辑器：一个输入框**一次只编辑一种语言**，右边缘骑着一颗语言芯片，点开就是目录里所有语言的挑选器。挑选器的标签是已经持有译文的那些语言；可搜索的添加行则是还没有译文的那些。

- 只要某个字符串需要按语言分别保存一个值——页面标题、一个标签、一段长描述——任何内容编辑器里都可以用它，让一个字段服务全部语言，而不是每种语言一列。
- `modelValue` 始终是**正在编辑的那种语言的文本**；`translations` 是整份映射。两者保持同步：每次按键都会写入 `modelValue`，同时以合并进该语言取值后的映射发出 `update:translations`，所以父组件不必等失焦就能持久化草稿。
- 单语的文本框请用 [HkInput](./input.md)；如果只需要一个语言选择器，那是一个普通 select，不是这个组件。

## 导入

```tsx
import { HkLocalizedInput, type HkLocaleOption } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // LocalizedInput, LanguageOption, InputSize
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust 形态是普通函数 `LocalizedInput(LocalizedInputProps { … })`。在 `rsx!` 里每个 prop 都可以省略。`[D]` 有两处结构性差异：`translations` 是**按插入顺序**的 `Vec<(String, String)>` 而不是 JS 对象（用 `HashMap` 会把标签列表和删除时的回落都打乱），并且 Vue 里本地的 `editLang` ref 在这里是受控 prop `edit_lang`——镜像不保存任何状态，所以每次语言切换都走 `on_language_change`，由宿主把 `edit_lang` 写回去。

## 一个字段，多种语言

字段本身是镜像后的 `HkInput`：一个 `Languages` 字形打头，文本居中，右边缘承载芯片（一颗带该语言自称名的 primary `Badge`，外加一个折叠箭头）。芯片只显示标签——语言代码出现在打开后的菜单里，作为每个标签上的弱化后缀——所以字段宽度从不为代码买单。

挑选器是 multi/tags 模式的 `HkAffixPicker`：每条已填的译文一个标签，正在编辑的那种语言的标签带一个活动圆点（仍为空时是一句斜体的“Not set”），再加上一份尚未出现语言的可搜索列表。拾起一种语言会提交当前文本、把字段切换到该语言存下的文本，并重新聚焦输入框。芯片在无事可做时自我禁用：没有已填内容、没有可添加项，也没有其他标签可切换。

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

Rust 卡片是一帧静止画面；它的芯片读的是 `edit_lang` 那种语言的标签，挑选器并没有打开。`locales.clone()` 在这里是因为两个字段消费同一份列表——第一个字段保留自己的副本，第二个拿剩下的。

## 多行、尺寸与删除时的回落

`multiline` 把基础输入框换成同一副芯片外壳里的自增长文本域，`rows` 播种它的高度，`autoGrow` 让它随内容伸展；`size` 跑的是基础输入框的 `sm` / `md` / `lg` 档。`label` 是盒子上方的说明文字，`placeholder` 是盒子里的提示。

通过某个语言的标签 × 删除它会把它从 `translations` 里去掉；如果它正是正在编辑的那种语言，字段会移到一个回落位置——当 `sourceLang` 仍持有译文时用它，否则用剩下第一个，再否则用 `sourceLang` 本身——并播报这次移动。删除任何其他语言都不会移动字段。取值以**裁剪后**的形式存储：裁剪后为空的译文会从映射里剔除，所以存下的映射和字段永远不会因为空白字符而对不上。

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

一个值为空字符串的 `de` 键在映射里，但不算已填语言，这正是标签列表忽略它的原因；这是两侧共用的同一条 `filledCodes` 规则，也是为什么未填语言会在字段切走的那一刻离开列表——空值永远不会通过输入进入映射。禁用字段会把整行变暗并禁用芯片。

## 交互

两条 Vue 通道足以驱动这个编辑器：`update:modelValue` 推动文本，`update:translations` 携带合并后的映射，`languagechange` 告诉宿主字段移到了哪种语言。下面的卡片把三者都展示出来。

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

`[D]` Rust 一侧的通道还是同样三处写入（`oninput`、`on_translations_change`、`on_language_change`），外加挑选器的直通口 `picker_open` / `picker_query` / `picker_anchor` 及其写入器——镜像无法拥有浮层的状态，所以由宿主拥有。镜像的标签 × **立即**删除：Vue 的 × 会打开共享的 `HkMessageBox` 确认框，真正执行删除的是框里的 Confirm；这层保护在此被关掉（`confirm_remove: false`），因为这台宿主上没有对话框服务。想要这层保护的宿主，在删除这个边上自己插入。

值得知道的源码缺陷：镜像无条件地把 `props.placeholder` 以 `Some(...)` 交给基础输入框，但 Vue 的 placeholder 默认是空字符串，而基础字段会把一个真字符串当作真实提示。因此一个未设置的 Rust placeholder 会盖过基础字段自己的文案，而不是回落到它——同一形状也出现在这一族其他地方的本地化 placeholder 回落里。

## 无障碍

- 字段就是基础输入框自己的外壳：传了 `label` 时说明文字是真正的 `<label>`，字段保留基础输入框的键盘行为。打头的 `Languages` 字形是 `aria-hidden` 的，也不带任何替代文本——给语言命名的正是芯片。
- 芯片是一个按钮，名称来自 i18n 键 `hikari::localizedInput.chooseLanguage`（“Choose editing language”），两侧相同（crate 的 bundle 里是 `components.hk.localizedInput.*`）；挑选器的搜索框名称为“Add language”，它的空状态读作“No matching language”。
- 标签的主文本是该语言当前的译文，它的可访问名同时携带自称名与语言代码——所以一个未填的语言会把自己播报为“Not set”，而不是凭空消失。
- `[D]` Vue 的标签 × 会打开 `HkMessageBox` 确认框——按下本身只是提问，真正删除的是框里的 Confirm。Rust 镜像在这次按下上直接删除，中间没有对话框。不要为 Rust 宿主记录这层确认保护；如果这种丢失不可接受，请自己提供。
- `[D]` 在 Rust 里焦点是宿主的活：Vue 会抑制芯片的 mousedown，并在拾取后重新聚焦字段，还会用 watch 跟随 `sourceLang` 的变化；镜像两件都不做（没有可聚焦的元素句柄，也没有可 watch 的本地状态），所以宿主通过 `localized_input_switch` 驱动 `sourceLang` 这个边。
- 挑选器浮层本身不挂载自己的滚动区域，在 Vue 里参与共享的层叠上下文；在 Rust 里它继承挑选器镜像已记录的差异（没有列表过渡，也没有弹层管理器分带）。

## 相关组件

- [HkInput](./input.md)——这个组件所包装的单语文本字段。
- [HkFilePickerField](./file-picker-field.md)——另一个把一个输入框与后置的芯片加挑选器交互配成一对的字段。
- [HkSliderField](./slider-field.md)——盒装行模式，用于一个值而不是一段文本。
- [HkTagInput](./tag-input.md)——用于条目是若干自由形式的字符串、而不是每种语言一个的时候。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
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

| 事件 | 载荷 |
| --- | --- |
| `update:modelValue` | `string` |
| `update:translations` | `Record<string, string>` |
| `languagechange` | `string` |

### Rust

**属性** — `LocalizedInput`

| 属性 | 类型 | 默认值 | 说明 |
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
