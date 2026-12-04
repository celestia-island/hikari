---
title: TemplateText نص قالب
icon: file-braces
component:
  layer: layer1
  group: text-inputs
  order: 110
  vue: HkTemplateText
  rust: TemplateText
---

# TemplateText نص قالب

`HkTemplateText` هو النصف للقراءة فقط من أسطح قالب التعبئة: فقالب `{{ token }}` يُرسم كأجزاء نصه الحرفية بالإضافة إلى حبّة سطرية واحدة لكل رمز، فيُقرأ قالب محفوظ في صف أو بطاقة أو عرض تفاصيل تماماً كما يُقرأ في المحرر الذي أنتجه. والعرض عرض صرف — فحلّ القواعد وتسلسلها متعاكسان بايتاً ببايت، فلا شيء معروض هنا يعيد كتابة ما تحفظه التخزين أبداً.

- والنظير القابل للتحرير هو [HkTemplateField](./template-field.md)؛ وكلاهما يتشاركان قواعد واحدة وأسلوب حبّة واحداً.
- والسلسلة العادية بلا عناصر نائبة لا تحتاج مكوّناً إطلاقاً.

## الاستيراد

```tsx
import { HkTemplateText, type HkTemplateTokenDef } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TemplateText, TemplateTokenDef
use hikari_components::prelude::*; // rsx!, VNode
```

## النص الحرفي والحبّات

لا يكون رمزاً إلا `{{ word }}` بمعرّف عارٍ داخلها — `[A-Za-z0-9_]` — وما عدا ذلك يبقى نصاً حرفياً، فقواعد محرّك أغنى لا تُكتب بصمت مجرد العرض عبر هذا المكوّن. وتكتب الحبّة دائماً الصيغة المعتمدة `{{ name }}`، أيّ تباعد استخدمته القيمة المحفوظة.

```hikari tsx
import { HkTemplateText, type HkTemplateTokenDef } from "@celestia-island/hikari";

const tokens: HkTemplateTokenDef[] = [
  { name: "email", label: "Email", description: "The address the message goes to" },
  { name: "md5_email", label: "Email hash", description: "Lower-case MD5 of the address" },
];

export default () => (
  <HkTemplateText content="Hi {{email}}, your key is {{ md5_email }}." tokens={tokens} />
);
```

```hikari rust
let tokens = vec![
    TemplateTokenDef {
        name: "email".to_string(),
        label: Some("Email".to_string()),
        description: Some("The address the message goes to".to_string()),
        group: None,
    },
    TemplateTokenDef {
        name: "md5_email".to_string(),
        label: Some("Email hash".to_string()),
        description: Some("Lower-case MD5 of the address".to_string()),
        group: None,
    },
];
rsx! {
    TemplateText { content: "Hi {{email}}, your key is {{ md5_email }}.".to_string(), tokens: tokens }
}
```

تصير `description` في المفردات `title` للحبّة، فالصف المرسوم ما زال يشرح نفسه عند التحويم. و`label` و`group` حقول من جهة القائمة؛ ومسار القراءة فقط لا يرسمهما أبداً.

## الرموز المجهولة والأسطر المتعددة

الرمز خارج المفردات يصير حبّة رغم ذلك، معلَّماً `data-unknown` — فعلى العارض ألا يُخفي بصمت قيمة لا يفهمها. و`multiline` تستبدل السطر السطري بكتلة تلتفّ، وهو ما تحتاجه عناوين URL الطويلة في عمود ضيّق.

```hikari tsx
import { HkTemplateText, type HkTemplateTokenDef } from "@celestia-island/hikari";

const tokens: HkTemplateTokenDef[] = [
  { name: "base", label: "Base URL", description: "The site's public origin" },
  { name: "lang", label: "Locale", description: "Two-letter language tag" },
];

export default () => (
  <div style={{ display: "grid", gap: "12px", maxWidth: "22rem" }}>
    <HkTemplateText content="{{ base }}/{{ lang }}/{{ path }}" tokens={tokens} />
    <HkTemplateText content="{{ base }}/very/long/path/{{ lang }}/index" tokens={tokens} multiline />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:22rem",
        TemplateText {
            content: "{{ base }}/{{ lang }}/{{ path }}".to_string(),
            tokens: vec![
                TemplateTokenDef { name: "base".to_string(), label: Some("Base URL".to_string()), description: Some("The site's public origin".to_string()), group: None },
                TemplateTokenDef { name: "lang".to_string(), label: Some("Locale".to_string()), description: Some("Two-letter language tag".to_string()), group: None },
            ],
            multiline: false,
        }
        TemplateText {
            content: "{{ base }}/very/long/path/{{ lang }}/index".to_string(),
            tokens: vec![
                TemplateTokenDef { name: "base".to_string(), label: Some("Base URL".to_string()), description: Some("The site's public origin".to_string()), group: None },
                TemplateTokenDef { name: "lang".to_string(), label: Some("Locale".to_string()), description: Some("Two-letter language tag".to_string()), group: None },
            ],
            multiline: true,
        }
    }
}
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `content` | `String` | — | ✓ |
| `tokens` | `Array as PropType<readonly HkTemplateTokenDef[]>` | `() => []` | — |
| `multiline` | `Boolean` | `false` | — |

### Rust

**الخصائص** — `TemplateText`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `content` | `String` | `""` | The raw template string, verbatim from storage (Vue: `content`, required there; `""` here parses to an empty shell). |
| `tokens` | `Vec<TemplateTokenDef>` | `[]` | Vocabulary for descriptions / unknown marking. |
| `multiline` | `bool` | `false` | Wrap as a block (long URLs in narrow columns) instead of one inline run — the shell's `data-multiline`. |

<!-- api:end -->

## إمكانية الوصول

- يرسم المكوّن نصاً سطرياً مع حبّات غير تفاعلية، فلا يضيف محطة تركيز ولا دوراً: فيُقرأ جزءاً من الجملة المحيطة، وهو ما تحتاجه المعاينة.
- ونص الحبّة هو كتابة `{{ name }}` المعتمدة، و`title` الخاصة بها تحمل وصف المفردات — فينال التحويم والتقنيات المساعِدة الشرح نفسه.
- والرمز المجهول يبقى مرئياً معلَّماً لا مخفياً، فقالب بعنصر نائب متقادم يُقرأ مكسوراً بدل أن يُقرأ بصمت مكتملاً.

## المكوّنات ذات الصلة

- [HkTemplateField](./template-field.md) — النصف القابل للتحرير: الحبّات نفسها، مع لوحة مفردات ومحرر حبّة.
- [HkTagInput](./tag-input.md) — حقل وسوم فوق مصفوفة مفاتيح مرتَّبة.
- [HkMoneyInput](./money-input.md) — مبلغ مالي فوق نص عشري قانوني.
