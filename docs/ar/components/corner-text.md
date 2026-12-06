---
title: نص ركني
icon: pilcrow-left
component:
  layer: layer3
  group: window-desktop
  order: 40
  vue: HkCornerText
---

# CornerText نص ركني

`HkCornerText` هو مسار نصّي واحد لزاوية واحدة من شريط ترويسة أو تذييل: تدفّق مضمّن من مدخلات يحاذي نفسه مع الزاوية، وينتقل بين المدخلات بدل أن ينتقل داخلها، ويُقرأ افتراضياً بحبر هادئ من حبر الهيكل. وُجد لأن المسارات النصّية للشريط كانت قد انحرفت إلى أغلفة flex لكل تطبيق، فكانت تحشر أسطر الالتزام كاملة في صفّ `nowrap` واحد أو تقصّ صفاً ثانياً خارج شريط ذي ارتفاع ثابت.

- استعن به كلما حمل الهيكل نصّاً يجب أن ينجو في نافذة ضيّقة: أرقام القيد، أو سلسلة الإصدار، أو اسم نظام، أو حبّة حالة تسير في المسار نفسه.
- النسخة الواحدة **مسار واحد لزاوية واحدة**. وتكديس نسختين في عمود يعطي الزاوية صفّين (الهوية فوق بيانات القيد)، مع احتفاظ كلٍّ منهما بمحاذاة الزاوية.
- المسار محتوى فقط: فلا يرسم خلفية ولا حدّاً ولا حشواً خاصاً به، لذا ليس شعاراً (انظر [Badge](./badge.md)) وليس حبّة حالة.

هذا المكوّن **في Vue وحده** — فحزمة Rust ليس فيها نظير `CornerText`.

## الاستيراد

```tsx
import { HkCornerText, type HkCornerTextEntry } from "@celestia-island/hikari";
```

كل خاصية اختيارية: `align` هي `"start"`، و`items` هي `[]`، و`as` هي `"div"`، و`muted` هي `true`، و`ariaLabel` غير مضبوطة. ويمكن بناء المسار نفسه بطريقتين — قائمة `items` منظّمة، أو الفتحة الافتراضية بعناصر مضمّنة كيفما شئت — وهما يجتمعان، وتأتي `items` أولاً.

## المحاذاة والانتقال بين الصفوف

`align` هي `"start" | "center" | "end"` وتغطّي زوايا الترويسة/التذييل الستّ كلها (يسار ووسط ويمين في أي من الشريطين). وهي تقود **كلاً من** محاذاة flex ومحاذاة نصّ الصفوف الملتفّة، فالمسار في الزاوية اليمنى الذي تفيض مدخلاته إلى صفّ ثانٍ يظل ملتصقاً بالحافة اليمنى — وهي العَرَض الذي كُتب المكوّن لإصلاحه.

كل مدخل ذرّة `white-space: nowrap`. والمسار يلتف **بين** الذرّات ولا يلتف داخل ذرّة أبداً، فلا يمكن لرقم قيد أن ينكسر في منتصف تسلسله؛ وعدد المدخلات والعرض المتاح هما ما يحدّد عدد الصفوف التي يأخذها المسار. وفجوة الصفّ وفجوة العمود منفصلتان (`2px` و`var(--space-8, 0.5rem)`)، والمسار بـ `max-width: 100%` و`min-width: 0`، فيلائم زاويته بدل أن يدفع الشريط إلى الاتساع.

```hikari tsx
import { HkCornerText, type HkCornerTextEntry } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const filings: HkCornerTextEntry[] = [
  { key: "icp", text: "Example ICP 12345-1", href: "https://example.com/registry" },
  { key: "psb", text: "Example public-security 67890" },
  { key: "system", text: "Celestia console" },
];
const band: CSSProperties = { display: "grid", gap: "8px", width: "280px", padding: "8px", border: "1px dashed #ccc" };

export default () => (
  <div style={band}>
    <HkCornerText align="start" items={filings} />
    <HkCornerText align="center" items={filings.slice(0, 2)} />
    <HkCornerText align="end" items={filings.slice(2)} />
  </div>
);
```

النسخ الثلاث تشترك في شريط ضيّق عمداً بعرض `280px`: وهذا هو مقصد المكوّن — فيتدفّق المسار الأول على صفّين أو ثلاثة، كلٌّ منها يبدأ من الحافة اليسرى، بينما تبقى صفوف مسار `end` ملتصقة باليمين.

## المدخلات والروابط والحالة الفارغة

المدخل هو `{ key, text, href? }`. ومع `href` يُرسم `a.hk-corner-text-entry[data-link="true"]`، ويُفتح في تبويب جديد بـ `rel="noopener noreferrer"` — وهو العقد نفسه الذي تتبعه بيانات الالتزام في بقية المكتبة. وبلا `href` يكون `span` عادياً.

`key` هو مفتاح القائمة ولا يُرسم. ويمكن لمدخلين أن يشتركا في `text` ما دام مفتاحاهما مختلفين.

المسار **لا يرسم شيئاً حين لا يكون لديه ما يرسمه**. والاختبار على العناصر المرسومة، لا على وجود الفتحة: فقائمة `items` بلا مدخلات مع فتحة تُعيد `[]` أو `null` أو `false` أو `""` أو سلسلة مسافات فحسب لا تُنتج عنصراً إطلاقاً، فلا تحتفظ زاوية بصندوق غير مرئي بهوامش flex. والأرقام تُحتسب دائماً محتوى (`0` حقيقية)، وأي عنصر أو مكوّن يُحتسب حتى لو لم يرسم شيئاً مرئياً.

```hikari tsx
import { HkCornerText, type HkCornerTextEntry } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const links: HkCornerTextEntry[] = [
  { key: "icp", text: "Example ICP 12345-1", href: "https://example.com/registry" },
  { key: "plain", text: "Example filing 67890" },
];
const cell: CSSProperties = { display: "grid", gap: "8px", padding: "8px", border: "1px dashed #ccc" };

export default () => (
  <div style={{ display: "grid", gap: "8px" }}>
    <div style={cell}>
      <HkCornerText align="start" items={links} />
    </div>
    <div style={cell}>
      <HkCornerText align="start" items={[]} v-slots={{ default: () => "" }} />
    </div>
    <div style={cell}>
      <HkCornerText align="start" items={[]}>
        <span>Slot content keeps the lane alive</span>
      </HkCornerText>
    </div>
  </div>
);
```

الخلية الوسطى فارغة عن قصد: أُعطيت الفتحةُ للمسار، والفتحة لم ترسم شيئاً، فلا وجود لصندوق. وتعرض الخلية السفلية الوجه الآخر للاختبار نفسه.

## الحبر والعلامات الأرضية ووسم `nav`

المسار افتراضياً باهت — `data-muted="true"` و`opacity: 0.6` — فيبقى نصّ الهيكل أهدأ من نصّ الصفحة. و`muted={false}` يسقط السمة ويعيد الحبر الكامل لزاوية يجب أن تحمل توكيداً.

`as="nav"` يرسم المسار `<nav>` بدل `<div>`، وهو الشكل المناسب لمجموعة روابط التزام. والاسم الذي تقرؤه التقنيات المساعدة مأخوذ من `ariaLabel` — لكن **فقط حين تكون `as` هي `"nav"`**: وعلى `div` تُهمَل الخاصية، وعلى `nav` بلا اسم تبقى العلامة الأرضية بلا تسمية. و`as` لا تقبل غير `"div"` و`"nav"`.

```hikari tsx
import { HkCornerText, type HkCornerTextEntry } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const filings: HkCornerTextEntry[] = [
  { key: "icp", text: "Example ICP 12345-1", href: "https://example.com/registry" },
];
const corner: CSSProperties = { display: "grid", gap: "4px", justifyItems: "end", width: "260px", padding: "8px", border: "1px dashed #ccc" };

export default () => (
  <div style={corner}>
    <HkCornerText align="end" items={[{ key: "build", text: "build 2026.12.04" }]} />
    <HkCornerText align="end" as="nav" ariaLabel="Filings" items={filings} />
    <HkCornerText align="end" muted={false} items={[{ key: "warn", text: "Read-only mode" }]} />
  </div>
);
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `align` | <code>String as PropType&lt;"start" &#124; "center" &#124; "end"&gt;</code> | `"start"` | — |
| `items` | `Array as PropType<HkCornerTextEntry[]>` | `() => []` | — |
| `as` | <code>String as PropType&lt;"div" &#124; "nav"&gt;</code> | `"div"` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `muted` | `Boolean` | `true` | — |

<!-- api:end -->

## إمكانية الوصول

- مدخلات المسار نصّ مضمّن وروابط. وقاعدة ذرّة `nowrap` تعني أن المدخل يُعلَن سلسلة متصلة واحدة، وهذا بالضبط ما يريده رقم قيد.
- تصل `ariaLabel` إلى DOM فقط حين تكون `as="nav"`. ومسار `div` بلا اسم وبلا دور — وهذا صحيح لنصّ الهيكل الزخرفي، وهو أيضاً سبب وجوب أن يكون مسار الروابط `nav` بتسمية حتى يمكن تجاوزه أو القفز إليه.
- مدخلات الروابط روابط عادية: قابلة للوصول بلوحة المفاتيح بالترتيب، ومنسّقة عند التركيز بحسب الورقة (`underline`)، وتفتح تبويباً جديداً دون الإعلان عنه. ضع الإشارة إلى "تبويب جديد" في نصّ المدخل إن كان ذلك مهماً.
- `muted` هي `opacity: 0.6` على المسار، لا لوناً: وعلى خلفية فاتحة تنصّف التباين الفعّال. تحقّق منها قبل استخدام الافتراضي الباهت لأي شيء يجب على الزائر قراءته.
- اختبار المسار الفارغ يجعل المسار يختفي من شجرة إمكانية الوصول كلياً حين لا يكون لديه ما يرسمه، فلا تترك زاوية صندوقاً مجهولاً بلا اسم في ترتيب القراءة.
- المسارات المكدَّسة عناصر منفصلة في ترتيب القراءة (الهوية أولاً، ثم بيانات القيد) — والترتيب هو ترتيب DOM، ولا دور مجموعة يربطها ببعضها.

## المكوّنات ذات الصلة

- [Badge](./badge.md) — عدد أو علامة حالة، حين يحتاج نصّ الزاوية إلى صندوق.
- [CopyBadge](./copy-badge.md) — قيمة يُتوقّع من المستخدم نسخها لا قراءتها فقط.
- [AuthScreen](./auth-screen.md) — هيكل الصفحة الذي يحمل تذييله سطر التزام خاصاً به.
