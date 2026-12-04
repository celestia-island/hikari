---
title: Search حقل البحث
icon: text-search
component:
  layer: layer1
  group: text-inputs
  order: 180
  rust: Search
---

# Search حقل البحث

`Search` سطح ترحيل قديم: حقل بحث مؤطَّر بعدسة بادئة، وإجراء ختامي، وقائمة اقتراحات للاستعلامات التي تمرّرها. وهو يملك نصه، ويصفّي الاقتراحات بالاحتواء، ويفتح القائمة من بوابة فلا تقتطعها حاوية الحقل. وهي أسطح ترحيل قديمة محفوظة للصفحات القائمة؛ وينبغي للكود الجديد أن يفضّل [SearchInput](./search-input.md)، حقل البحث العاري الذي يترك لوحة الاقتراحات للمضيف.

- فاستخدمه أثناء ترحيل صفحة تستخدم هذا الشكل أصلاً: صندوق بحث يصفّي قائمة اقتراحاته بنفسه ويفتح لوحة بوابة عند التركيز.
- والحقل غير متحكَّم به — يخزّن ما يُكتب — وكل ضغطة مفتاح تُبلَّغ إلى `on_search`، فيستطيع المضيف التصفية خارجياً أيضاً.
- ولصندوق بحث عادي، يشحن [SearchInput](./search-input.md) الرمز البادئ وأداة المسح نفسيهما بلا قائمة منسدلة.

## الاستيراد

```rust
use hikari_components::*;          // Search
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

شكل Rust دالة عادية، `Search(SearchProps { … })`. ويجوز داخل `rsx!` حذف كل خاصية إلا الثلاث المطلوبة — `value`، و`placeholder`، و`suggestions`. والأمثلة أدناه تحذف الاستيرادات التي عرضتها الصفحة للتو.

## القيمة والعنصر النائب والاقتراحات

تبذر `value` الحقل، و`placeholder` تسميه وهو فارغ، و`suggestions` بركة الاستعلامات. وتُصفّى الاقتراحات بالاحتواء، بلا حساسية لحالة الأحرف، مقابل ما يحمله الحقل فعلاً؛ وما دام الحقل فارغاً تبقى القائمة مغلقة (ولا تُعرض البركة إطلاقاً). واللقطة لا تستطيع فتح القائمة — فهي تُفتح بالتركيز — فأمثلته تُظهر الحقل في راحته.

```hikari rust
let entries = use_signal(Vec::new);
provide_context(crate::portal::PortalContext {
    entries: entries.inner().clone(),
    add_entry: Callback::new(|_entry: crate::portal::PortalEntry| {}),
    remove_entry: Callback::new(|_id: String| {}),
    clear_all: Callback::new(|_unit: ()| {}),
});
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px;max-width:28rem",
        Search {
            value: "".to_string(),
            placeholder: "Search documents".to_string(),
            suggestions: vec!["Rust".to_string(), "Ruby".to_string(), "Python".to_string()],
        }
        Search {
            value: "ru".to_string(),
            placeholder: "Search documents".to_string(),
            suggestions: vec!["Rust".to_string(), "Ruby".to_string(), "Python".to_string()],
        }
        Search {
            value: "".to_string(),
            placeholder: "Disabled".to_string(),
            suggestions: vec!["Rust".to_string(), "Ruby".to_string()],
            disabled: true,
        }
    }
}
```

## الإجراء الختامي: مسح أو إرسال أو تحميل

تحمل الفتحة الختامية دائماً عنصر تحكم واحداً بالضبط. فما دام الحقل يحمل نصاً وممكَّناً يكون زر المسح (`allow_clear`، مفعّل افتراضياً)؛ وعندما يكون الحقل فارغاً يكون سهم الإرسال، الذي يُبلِّغ بالقيمة إلى `on_search`؛ وما دامت `loading` مضبوطة يكون رمز مؤشر انشغال وينحّي الإجراآن جانباً؛ ومع إطفاء `allow_clear` يحتفظ الحقل غير الفارغ بسهم الإرسال أيضاً.

```hikari rust
let entries = use_signal(Vec::new);
provide_context(crate::portal::PortalContext {
    entries: entries.inner().clone(),
    add_entry: Callback::new(|_entry: crate::portal::PortalEntry| {}),
    remove_entry: Callback::new(|_id: String| {}),
    clear_all: Callback::new(|_unit: ()| {}),
});
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px;max-width:28rem",
        Search {
            value: "rust".to_string(),
            placeholder: "Search documents".to_string(),
            suggestions: vec!["Rust".to_string()],
        }
        Search {
            value: "python".to_string(),
            placeholder: "Tap the arrow to submit".to_string(),
            suggestions: vec!["Rust".to_string()],
            allow_clear: false,
        }
        Search {
            value: "rust".to_string(),
            placeholder: "Loading".to_string(),
            suggestions: vec!["Rust".to_string()],
            loading: true,
        }
    }
}
```

## الإبلاغ عن الاستعلامات والاختيارات

تُطلق `on_search` بقيمة الحقل كاملة عند كل ضغطة مفتاح، وعند سهم الإرسال، وبالاقتراح المنتقى عند النقر على اقتراح في القائمة؛ وتُطلق `on_suggestion_click` بذلك الاقتراح نفسه قبلها بقليل، وتُطلق `on_clear` عندما يفرّغ زر المسح الحقل. ويقلب `glow` إبراز الحقل (مفعّل افتراضياً)، وتستقرّ `class` / `style` على الغلاف الخارجي.

وأمثلة هذه الصفحة تبني سطح البوابة الذي تحتاجه القائمة قبل الشجرة: فـ `Search` يقرأ سياق بوابة من أسلافه، فـ `Search` عارية بلا سياق تذعر. والمضيف الحقيقي يضع مزوّد بوابة حول الصفحة كلها بدلاً من ذلك؛ والمقتطف أدناه البديل الأدنى للقطة.

```hikari rust
let entries = use_signal(Vec::new);
provide_context(crate::portal::PortalContext {
    entries: entries.inner().clone(),
    add_entry: Callback::new(|_entry: crate::portal::PortalEntry| {}),
    remove_entry: Callback::new(|_id: String| {}),
    clear_all: Callback::new(|_unit: ()| {}),
});
rsx! {
    div { style: "max-width:28rem",
        Search {
            value: "ru".to_string(),
            placeholder: "Search documents".to_string(),
            suggestions: vec!["Rust".to_string(), "Ruby".to_string(), "Python".to_string()],
            on_search: EventHandler::new(|_query: String| {}),
            on_clear: Some(EventHandler::new(|_unit: ()| {})),
            on_suggestion_click: Some(EventHandler::new(|_suggestion: String| {})),
            allow_clear: true,
            glow: false,
            class: "host-search".to_string(),
            style: "max-width:20rem".to_string(),
        }
    }
}
```
<!-- api:start -->
## API

### Rust

**الخصائص** — `Search`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `value` | `String` | `""` | — |
| `placeholder` | `String` | `""` | — |
| `disabled` | `bool` | `false` | — |
| `loading` | `bool` | `false` | — |
| `allow_clear` | `bool` | `true` | — |
| `suggestions` | `Vec<String>` | `[]` | — |
| `on_search` | `EventHandler<String>` | <code>EventHandler::new(&#124;_&#124; {})</code> | — |
| `on_clear` | `Option<EventHandler<()>>` | `None` | — |
| `on_suggestion_click` | `Option<EventHandler<String>>` | `None` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `glow` | `bool` | `true` | — |

<!-- api:end -->

## ملاحظات

- الحقل غير متحكَّم به: يُبذر من `value` ثم يحفظ نصه. وتغيير `value` من المضيف لا يعيد المؤشر — فاقرأ الحقل عبر `on_search` واعتبر `value` قيمة ابتدائية.
- والقائمة مدخل بوابة موضَّع تحت الحقل، فتنفلت من فيض الحقل نفسه؛ ويحتاج `Search` سياق بوابة فوقه في الشجرة ويذعر بلا واحد. وتُغلق القائمة بـ Escape (ما دام الحقل مركَّزاً)، وباختيار اقتراح، وبزر المسح.
- واختيار اقتراح يضبط الحقل على ذلك الاقتراح، ثم يُبلِّغ به إلى `on_suggestion_click` (إن وُجد) وإلى `on_search`.
- والاقتراحات تُعرض فقط ما دام الحقل يحمل نصاً، فالحقل الفارغ لا يفتح شيئاً — وسهم الإرسال هو إجراء الحالة الفارغة.
- و`glow` تقلب إعداد الإبراز الذي يحمله غلاف الحقل؛ وضباب ذلك الإعداد وشدّته ولونه مثبَّتة في هذا المكوّن لا في الخصائص.

## إمكانية الوصول

- الحقل `<input type="search">`: فيحمل دلالات البحث في المنصّة، و`placeholder` التسمية الوحيدة، فأعطِ الصفحة تسمية مرئية أو `aria-label` خاصاً به.
- وعنصرا المسح والإرسال الختاميان زرّا أيقونة بلا `aria-label`؛ فلا يستطيع مستخدم قارئ الشاشة تمييزهما من رمزيهما. وعندما يهمّ الإجراء، فاعكسه في مظهر مرئي.
- ولوحة المفاتيح: Escape تُغلق قائمة الاقتراحات ما دام الحقل مركَّزاً؛ وEnter للمتصفح نفسه — فلا يعترضها المكوّن.
- والقائمة بلا أدوار صندوق قائمة، فاقتراحاتها بالمؤشر وحده عملياً؛ فأعطِ مساراً مرئياً مكافئاً لكل ما يهمّ.

## المكوّنات ذات الصلة

- [SearchInput](./search-input.md) — حقل البحث العاري: رمز بادئ، وأداة مسح، ولا قائمة منسدلة.
- [AutoComplete](./auto-complete.md) — حقل اقتراحات قائمته سطرية لا في بوابة.
- [Input](./input.md) — حقل النص العام، بتسمية وتلميح وسطر خطأ.
