---
title: طرفية
icon: terminal
component:
  layer: layer3
  group: docs-code
  order: 510
  vue: HkTerminal
  rust: Terminal
---

# Terminal طرفية

`HkTerminal` هو سطح عرض الطرفية في المكتبة: يملك دورة حياة xterm.js كلها — الإنشاء، والملاءمة، وفكّ بروتوكولات الصور، والتنسيق من قنوات سمة hikari، والتفكيك — ويسلّمك **البيانات**. فتغذّيه بالبايتات عبر المقبض المكشوف `write` (ومرور `Uint8Array` يحفظ UTF-8 المنقسم وحمولات APC / SIXEL / kitty سليمة) وتستمع إلى `data` / `resize` لتدفع نقل بياناتك. وهو مكوّن غنيّ في طبقة `HkMarkdownRenderer`، لا غلافاً رقيقاً.

وشكل Rust، `Terminal`، ليس محاكياً: فـ wasm32-wasip2 لا xterm.js لها ولا لوحة ولا `ResizeObserver`، فيرسم النظير **الشاشة** سطحاً قائمياً على الأسطر يرسم الأسطر المثبَّتة ويطبّق مسار المخزن نفسه الذي تطبّقه شاشة حقيقية. فتعامل مع الاثنين كواجهة واحدة بنموذجَي عرض — والصفحة تبيّن بالضبط أين يفترقان.

- ووعرض للقراءة فقط لأسطر سجل مجمَّعة، بتبويبات وعناصر تحكم إيقاف/نسخ/تفريغ، هو [LogWindow](./log-window.md).
- وعيّنة شيفرة ليست جلسة تفاعلية هي [MarkdownRenderer](./markdown-renderer.md)؛ ومستند Markdown بكتل مسيَّجة هو `MarkdownRenderer`.

## الاستيراد

```tsx
import { HkTerminal } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Terminal, TERMINAL_DEFAULT_* constants
use hikari_components::prelude::*; // TerminalProps, rsx!, VNode
```

`HkTerminal` هو التصدير الافتراضي للوحدة في البرميل (الاسم البديل `HTerminal`). و`Terminal` دالة عادية في جذر الـ crate، `Terminal(TerminalProps { … })`، و`TerminalProps` في الـ prelude. ويعتمد جانب Vue إضافةً على ورقة أنماط xterm نفسها (`@xterm/xterm/css/xterm.css`)، التي تستوردها الوحدة بنفسها — فلا يحمّلها المضيف.

## الخصائص والمقبض المكشوف والأحداث

في Vue: `cols` (80) و`rows` (24) الشبكة الابتدائية، و`autoFit` (true) تُبقي الشبكة مطابقة لصندوق المضيف عبر `ResizeObserver`، و`enableImages` (true) تفكّ رسوميات kitty / SIXEL / iTerm2 IIP ضمنياً، و`fontSize` (13) و`fontFamily` (مكدّس الأحادي في hikari) يضبطان المطبوع، و`scrollback` (2000) تقايس المخزن و`cursorBlink` (true) مؤشر الكتابة. و`autoFit` و`enableImages` **خاصّتان بالتركيب وحده** — فقلبهما بعد التركيب لا أثر له، فاضبطهما قبل الرسم.

ويكشف الإعداد مقبضاً أمرِيّاً: `write(data: string | Uint8Array)`، و`writeln(data)`، و`clear()`، و`reset()`، و`fit()`، و`focus()`، و`hasSelection()`، و`getSelection()`، و`getSelectionPosition()`، و`clearSelection()`، و`paste(data)`، ومُحصِّل `dimensions` (`{ cols, rows } | null`، وnull قبل التركيب). تقرأ طرق التحديد الحالة الحيّة في xterm (`hasSelection()` / `getSelection()` / `getSelectionPosition()` تعيد `false` / `""` / `undefined` عند غياب التحديد)، و`clearSelection()` يمسحه، و`paste(data)` يسير في مسار اللصق الخاص بـ xterm فيعيد النص عبر `data(text)`؛ ولا يلمس المكوّن حافظة المتصفح إطلاقاً. ويعود حدثان: `data(text)` لضغطات المفاتيح واللصق (UTF-8 كما يصدرها xterm) و`resize({ cols, rows })` عند تغيّر الشبكة — من `autoFit` أو من تغيير خيار. ويتجنّب المكوّن إطلاق `resize` ثانيةً حيث يُطلق `term.resize()` حدث xterm نفسه — فتحصل على واحد لكل تغيير.

```hikari tsx
import { HkTerminal } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "200px" };

export default () => (
  <div style={frame}>
    <HkTerminal rows={6} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:200px",
        Terminal { lines: vec!["$ cargo test".to_string(), "test result: ok".to_string()], rows: 6, aria_label: Some("Terminal".to_string()) }
    }
}
```

بطاقة TSX تركّب طرفية **فارغة** — فلوحة xterm تُنشأ عند التركيب وتبقى بيضاء إلى أن يكتب فيها المضيف، وهي الصورة الصادقة لـ "هاك طرفية". وبطاقة Rust تُعطى سطرين مثبَّتين وترسمهما، `div.hk-terminal-line` لكل منهما، ومؤشر الكتابة على السطر الأخير. وهما ليستا الصورة نفسها لأنهما ليسا الآلة نفسها: إحداهما محاكٍ حيّ بلا إدخال بعد، والأخرى لقطة لما تعرضه شاشة.

## التنسيق، ومن أين تأتي ألوان اللوحة

اللوحة طرفية وتبقى **داكنة في كل سمة تطبيق**. فالخلفية والمقدمة ترجعان افتراضياً إلى لوحة طرفية ثابتة (`#14161a` / `#d6dde6`)، والتحديد إلى `#3b4356` بلاحقة ألفا `88`، ولون مؤشر الكتابة مشتق من قناة `--color-primary` في hikari. فالطرفية الفاتحة تُعامَل لوحة ويب لا طرفية. ويعيد المضيفون ضبط القنوات الثلاث بـ `--color-terminal-bg` / `--color-terminal-fg` / `--color-terminal-selection`؛ ويجوز كتابة القنوات كثلاثيات `r g b` أو ألوان كاملة، ويعيد المكوّن اشتقاق اللوحة عند تغيّر صنف عنصر المستند أو نمطه (وهو الميكانيزم الذي تستخدمه التطبيقات لقلب الفاتح/الداكن).

ولا يستطيع النظير قراءة الأنماط المحسوبة، فتصل القنوات الأربع نفسها كخصائص — `background`، و`foreground`، و`cursor`، و`selection` — محلولةً عبر `terminal_channel_to_hex` (`channelToHex` في Vue): فثلاثية `r g b` تصير `#rrggbb`، واللون الكامل يمرّ كما هو، وأي شيء آخر يرجع. وتخرج كخصائص مخصّصة `.hk-terminal`، ولا يُرسم منها إلا مؤشر الكتابة، لأن لوحة xterm لم تبق.

```hikari tsx
import { HkTerminal } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "180px", width: "480px" };

export default () => (
  <div style={frame}>
    <HkTerminal rows={8} cols={60} fontSize={12} scrollback={5000} cursorBlink={false} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:180px;width:480px",
        Terminal {
            lines: vec![
                "$ cargo build --release".to_string(),
                "   Compiling hikari v0.1.0".to_string(),
                "    Finished `release` in 12.4s".to_string(),
            ],
            cols: 60,
            rows: 8,
            scrollback: 5000,
            font_size: 12.0,
            cursor_blink: false,
            foreground: Some("214 221 230".to_string()),
            aria_label: Some("Build log".to_string()),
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
| `cols` | `Number` | `80` | — |
| `rows` | `Number` | `24` | — |
| `autoFit` | `Boolean` | `true` | — |
| `enableImages` | `Boolean` | `true` | — |
| `fontSize` | `Number` | `13` | — |
| `fontFamily` | `String` | `FAMILY_FALLBACK` | — |
| `scrollback` | `Number` | `2000` | — |
| `cursorBlink` | `Boolean` | `true` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `data` | `string` |
| `resize` | `{ cols: number; rows: number }` |

### Rust

**الخصائص** — `Terminal`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `lines` | `Vec<String>` | `[]` | Committed screen lines (the counterpart of Vue's `write`; feed raw chunks through `terminal_split_chunk` first when needed). |
| `cols` | `usize` | `TERMINAL_DEFAULT_COLS (80)` | Grid columns; hard-wraps the painted lines (Vue default 80). |
| `rows` | `usize` | `TERMINAL_DEFAULT_ROWS (24)` | Grid rows; sizes the follow window (Vue default 24). |
| `scrollback` | `usize` | `TERMINAL_DEFAULT_SCROLLBACK (2000)` | Scrollback cap in lines; `0` lifts the cap (Vue default 2000). |
| `follow` | `bool` | `true` | Pin the viewport to the newest lines (Vue: the fitted grid). |
| `cursor_blink` | `bool` | `true` | Blinking caret (Vue default true). |
| `font_size` | `f64` | `TERMINAL_DEFAULT_FONT_SIZE (13.0)` | Terminal font size in px (Vue default 13). |
| `font_family` | `Option<String>` | `None` | Terminal font family (defaults to the hikari mono stack). |
| `background` | `Option<String>` | `None` | `--color-background` channel (`r g b` triplet or a full color). |
| `foreground` | `Option<String>` | `None` | `--color-text` channel. |
| `cursor` | `Option<String>` | `None` | `--color-primary` channel. |
| `selection` | `Option<String>` | `None` | `--color-selected-bg` channel. |
| `aria_label` | `Option<String>` | `None` | Accessible name for the log region (Vue has no prop; xterm's screen is a labelled region). |
| `class` | `String` | `""` | — |

<!-- api:end -->

بطاقة Rust هي حيث يظهر مسار المخزن: فـ `lines` تمرّ بتجريد ANSI، ثم سقف `scrollback`، ثم التفاف صارم عند `cols`، وأخيراً تُرسم نافذة التتبع من `rows` سطراً. ومع `scrollback: 5000` وثلاثة أسطر لا يُقتطع شيء؛ ومع `rows: 8` كل سطر داخل النافذة. وثلاثية `foreground: "214 221 230"` تُحلّ إلى `#d6dde6`، وهي القيمة نفسها التي ينتجها البديل `#d6dde6` في Vue.

## نموذج النظير: أسطر بدل VT

`Terminal` في Rust **شاشة تسلّمها أسطراً**، وقائمة اختلافاتها الوصف الأمين للفرق:

- **`lines` تحلّ محل `write` الأمرِيّ.** فالمستدعي يغذّي أسطراً مثبَّتة والنظير يرسمها؛ و`terminal_split_chunk` المكافئ الخالص لـ `write` لمضيف يحمل مقاطع PTY خام (كتابة CR، ومسح، وتبويب، وسطر جديد، وتجريد ANSI)، و`terminal_trim_scrollback` الخيار `scrollback`، و`terminal_wrap_line` الالتفاف التلقائي عند `cols`، و`terminal_tail_window` منفذ العرض الملائم مع التتبع. والأربع دوالّ خالصة.
- **`autoFit` و`enableImages` ليستا خصائص.** فهما سلوكا DOM خاصان بالتركيب لا نظير لهما، وخاصية لا تغيّر شيئاً أسوأ من غائبة. وتثبيت التتبع `follow: bool` (الافتراضي true) بدلاً منه؛ و`autoFit` تصير "مرّر الصندوق الذي يرسم فيه المضيف".
- **لا أحداث `data` ولا `resize`.** فلا لوحة مفاتيح: فالنظير يرسم نصاً ولا يجمع ضغطات مفاتيح أبداً، فمضيف Rust يحتاج إدخالاً يملك حقل الإدخال ويُلحق الأسطر الناتجة. وتُكشف `data-cols` / `data-rows` / `data-follow` / `data-cursor-blink` كسمات لـ CSS المضيف بدلاً منها.
- **التحديد واللصق خاصان بـ Vue فقط.** `hasSelection()` و`getSelection()` و`getSelectionPosition()` و`clearSelection()` و`paste(data)` موجودة على مقبض Vue وحده: نظير Rust المبني على الأسطر لا يحتفظ بحالة تحديد ولا يجمع إدخالاً، فلا مقابل له.
- **`aria_label` إضافة من جانب النظير.** فـ Vue لا خاصية لها — فشاشة xterm ليست منطقة مسمّاة — فـ `role="log"` مع `aria_label` في النظير يعطيان مضيف Rust اسماً لم يكن لجانب Vue أبداً (انظر قسم إمكانية الوصول).
- **الأيقونات والرموز:** مؤشر الكتابة `span.hk-terminal-cursor` مرسوم من السمة المحلولة؛ ولا شيء آخر يُرسم.

## إمكانية الوصول

- **Vue:** ترسم xterm DOM الخاصة بها، بما فيها `<textarea>` مساعد مخفي يستقبل التركيز والمفاتيح — وهكذا تُشغَّل الطرفية بلوحة المفاتيح إطلاقاً. ومحتوى الشاشة تكشفه طبقة إمكانية الوصول في xterm نفسها، التي لا يتجاوزها المكوّن؛ ولا تضيف تسمية خاصة، فطرفية Vue **بلا اسم** إلا أن يسمّيها الترميز المحيط.
- **Rust:** الجذر `role="log"` — "منطقة حيّة تُضاف فيها معلومات جديدة بترتيب ذي معنى" — ويأخذ `aria_label` اسماً له. ومنطقة `log` تُعلَن عند التحديث، وهو صحيح لسجل بناء وخاطئ لشاشة يقرؤها المستخدم سطراً سطراً؛ فاعتبر `aria_label` مع غلاف غير حيّ إن لم يُلحق المحتوى.
- ومؤشر الكتابة `span.hk-terminal-cursor` فارغ وغير مخفي: لا يُسهم بنص، فلا يسمّي شيئاً ولا يلوّثه، لكنه عنصر في شجرة إمكانية الوصول بلا دور. وهو زخرفة ويجوز أن يكون `aria-hidden` في CSS المضيف.
- وعلى جانب Rust النافذة المرسومة **ذيل فقط**: فمع `follow: true` وأسطر أكثر من `rows` لا تكون الأسطر السابقة في DOM إطلاقاً. فلا يستطيع قارئ الشاشة بلوغ سجلّ تمرير يستطيع المبصر تمريره في منفذ xterm في Vue. فإن وجب توفّر التاريخ كاملاً، فارسمه خارج المكوّن أو اضبط `rows` لتغطيته.
- وتجريد تسلسلات ANSI بدل تفسيرها، فخطورة مرمّزة بالألوان في تيار PTY تصل مستخدم Rust نصاً عادياً — لا تضيع معلومة، لكن لا يبقى تأكيد.
- التركيز: طرفية Vue هدف تركيز حقيقي (حقل xterm المساعد) و`focus()` تضع مؤشر الكتابة هناك؛ ونظير Rust **بلا عنصر قابل للتركيز إطلاقاً**، فلا يظهر في ترتيب التبويب ولا يعترض مفاتيح أبداً.

- هذا المكوّن يملك السطح (الإطار، ونصف القطر، واللوحة الداكنة). فلا تغلّفه في صندوق مؤطَّر ثانٍ — فالإطار المزدوج كان خللاً مُبلَّغاً عنه.

## المكوّنات ذات الصلة

- [LogWindow](./log-window.md) — عارض السجل بتبويبات للأسطر المجمَّعة، عندما يحتاج سطح أن يُقرأ لا أن يُكتب فيه.
