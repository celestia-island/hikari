---
title: ميناء تقدّم التمرير
icon: gauge
component:
  layer: layer2
  group: scroll-layout
  order: 30
  vue: HkScrollProgressDock
---

# ScrollProgressDock ميناء تقدّم التمرير

`HkScrollProgressDock` تعوّم حبّة صغيرة فوق قائمة تتمرّر تسمّي الصفوف التي يراها القارئ — "Rows 11 → 20 of 340" — وتحوّل تلك الحبّة عنصر تحكّم بالقفز. وهي مفعّلة افتراضياً ومستقلة: تجلس بين منطقة التمرير والقائمة، وتستشعر المنطقة، وتصف أي قائمة مسجّلة على الشاشة دون أن تحتاج تلك القائمة إلى معرفة وجود الميناء.

- ولمنطقة التمرير تحت القائمة استخدم [HkScrollContainer](./scroll-container.md)؛ والقائمة التي تريد الحبّة ترسم داخل شجرة الميناء ببساطة.
- ولتثبيت شريط أدوات على منفذ العرض نفسه، استخدم [HkScrollPin](./scroll-pin.md) — فهو أداة أخرى، لا نسخة ثانية من الحبّة.
- وللقول إن محتوى أكثر يختبئ عبر الحافة، فذلك [HkEdgeGlow](./edge-glow.md).

## الاستيراد

```tsx
import { HkScrollProgressDock } from "@celestia-island/hikari";
```

توثّق هذه الصفحة تنفيذ Vue وحده: فـ `packages/components/src` لا يشحن ميناء تقدّم تمرير في Rust، فكل مثال أدناه مكتوب بـ TSX.

## أين تعيش الحبّة

توفّر `HkScrollContainer` منفذ عرضها وعنصر مضيفها بلا شرط، فميناء داخل حاوية يستشعر ذلك المنفذ وينقل حبّته آنياً إلى المضيف — موضَّعةً مطلقاً، موسَّطةً أسفل، لا تتدحرج بعيداً مع المحتوى أبداً. ومستقلةً، خارج أي حاوية، لا شيء للميناء ليستشعره ويبقى كسولاً إلى أن تُسلَّم `viewport`: فعنصر غير فارغ يفوز على الموفَّر، وإغفال أو `null` صريحة تحيل إلى أي حاوية فوقه. ونطاق الميناء نفسه بلا صندوق إطلاقاً، فمستهلك مستقل يوضّع الحبّة بنفسه — وأمثلة أدناه تضع ميناءً داخل حاوية، حيث ينزل النقل الآني على مضيف نسبي.

ولا تظهر الحبّة إلا بتوفّر ثلاثة شروط مسبقة: أن يسجّل شيء مع الميناء، وأن يفيض منفذ العرض عمودياً فعلاً، وأن تكون للقائمة النشطة صف واحد على الأقل. والنطاق مدى الصفوف المرئية مع احتساب الصفوف الجزئية؛ والمقام المجموع المسجَّل، أو عدد صفوف DOM الحيّ كلما كان المجموع المعلن غائباً أو غير محدود أو أقل من واحد أو أصغر من الصفوف الموجودة فعلاً — فقائمة حمّلت صفوفاً أكثر مما أعلنت لا يمكن أن تُظهر نطاقاً يتجاوز نهايتها أبداً.

```hikari tsx
import { HkScrollContainer } from "@celestia-island/hikari";
import { HkScrollProgressDock } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const box: CSSProperties = { maxHeight: "200px", maxWidth: "360px", border: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { height: "480px", padding: "8px" };

export default () => (
  <HkScrollContainer style={box}>
    <HkScrollProgressDock>
      <div style={body}>
        <p>Row one.</p>
        <p>Row two.</p>
        <p>Row three.</p>
        <p>Row four.</p>
        <p>Row five.</p>
        <p>Row six.</p>
        <p>Row seven.</p>
        <p>Row eight.</p>
      </div>
    </HkScrollProgressDock>
  </HkScrollContainer>
);
```

حبّة ذلك المثال تبقى مخفية في العرض الأول: فالحبّة تحتاج قائمة مسجّلة، والفتحة العارية لا تسجّل شيئاً. وهي تبدأ مخفية حتى مع قائمة مسجّلة، وتضيء فقط ما دام موضع التمرير يتغيّر، ثم تتلاشى عبر نافذة الخمول بعدها — وما زالت قابلة للتحويم وهي خاملة، فسطح القفز يُوصل إليه دون تمرير سابق.

فالمثال أدناه يصف صفوفه عبر `selector` الخاصة بالميناء بدلاً من ذلك: فأي مكوّن قائمة يشحن توصيلاً أغنى — يحقن المسجِّل الذي يوفّره الميناء ويسلّم مقبضاً بعنصر جذره ومجموع مرجعي — وهو ما تفعله `HkTable` بالضبط. والفتحة العارية لا تملك تلك البنية، لكن قواعد المحدد تكفي لسجل مكتوب يدوياً.

## الصفوف والمجاميع والمحدد

مِقودان يقرّران ما هو الصف. فـ `selector` (الافتراضي `tbody tr`) تختار الأسليل التي تُحتسب للنطاق وللمجموع الاحتياطي؛ والافتراضي يطابق صفوف المتن وحده بالقصد، لأن `tr` عارية كانت ستعدّ صف الترويسة صفاً أول وتشوّه كل فهرس. والقائمة التي تملك قواعد صفوفها تسلّم الميناء مقبضاً بـ `getRows()` بدلاً منها، وهو يغلب المحدد ويقبل `undefined` للرجوع إليه — وهكذا يبقى جدول نطاقاته أقسام `<tr>` في المتن لا صفوف بيانات صادقاً. والتسجيل وإلغاء التسجيل يسريان فوراً أيضاً، فقائمة تُركَّب في منفذ عرض فائض تصير قابلة للوصف دون انتظار تمرير.

```hikari tsx
import { ref } from "vue";
import { HkScrollContainer } from "@celestia-island/hikari";
import { HkScrollProgressDock } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const box: CSSProperties = { maxHeight: "200px", maxWidth: "360px", border: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { display: "grid", gap: "4px", padding: "8px" };
const row: CSSProperties = { padding: "8px", border: "1px solid var(--hi-color-border)" };

const list = ref<HTMLElement | null>(null);
const total = 340;

export default () => (
  <HkScrollContainer style={box}>
    <HkScrollProgressDock selector=".roster-row" idle={1200}>
      <div ref={list} style={body}>
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index} class="roster-row" style={row}>
            Card {index + 1} of {total}
          </div>
        ))}
      </div>
    </HkScrollProgressDock>
  </HkScrollContainer>
);
```

`selector` هي الاختيار الوحيد لفتحة عارية: وجّهها إلى العنصر الذي هو صف واحد، فعدّ الميناء ونطّق وقفز فوق تلك العناصر — وما زالت الحبّة لا تظهر إلا بعد أن تسجّل قائمة، فاقرن ذلك بمكوّن قائمة مسجِّل، أو بمقبض من عندك.

والميناء يتنحّى أيضاً بدل منافسة ميناء آخر: فـ `disabled` تُطفئه، وهيكل أغلق مفتاح السماح يُطفئ كل ميناء في الوجه، وميناء متداخل تحت ميناء ممكَّن يرسم فتحته شظية عارية، فلا يوفّر شيئاً ولا ينصّب مستمعاً. وفي سلسلة موانئ يخدم الأبعد الخارجي الممكَّن الشجرة الفرعية، فلا توجد افتراضيًا إلا حبّة واحدة — والتأليف المكتوب يدوياً يبقي ميناءً واحداً لكل شجرة فرعية للسبب نفسه.

`takeover` هو الاستثناء الوحيد المصرَّح به، لمنطقة تمرير **داخلية محدودة**. مع `takeover: true` يخدم الميناء شجرته الفرعية حتى وميناء خارجي ممكَّن: يبقى ميناء هيكل المستند الاحتياطي يصف الصفحة، ويصف هذا الميناء المنطقة ذات الارتفاع الثابت التي يلفّها، ولكل منهما حبّته الخاصة. وهو اختيار صريح محدود النطاق — [`HkDataTable`](./data-table.md) تضبطه لمنفذ `scrollDock` — ولا يتجاوز أبدًا مفتاح السماح في الهيكل ولا `disabled`: فالوجه الذي أطفأ الميناء يظل لا يعرض أيًا منها.

## سطح القفز

الحبّة عنصر تحكم حقيقي لا زخرفة: فهي تحمل `role="button"`، واسماً مترجماً يمكن الوصول إليه، وتوصيل المنبثقة. وفتح مؤشر قادر على التحويم اللوحةَ عند التحويم بلا تأخير؛ والنقرة أو النقر يفتحها مثبَّتةً، فتبقى بعد مغادرة المؤشر. و`Esc`، أو نقرة خارجية، أو ضغطة حبّة ثانية، أو قفزة مثبَّتة تُزيلها. وعلى منافذ العرض المحمولة يصعد السطح نفسه من الحافة السفلية ورقةً بدل التركز فوق الحبّة.

وتُظهر اللوحة النطاق الحالي، ومنزلق فرك تقفز كل درجة فيه مباشرةً، وحقل صف مع زر Go. والقفزة تضع الصف N في أعلى نطاق منفذ العرض. وتُقيَّد بالصفوف المحمَّلة — فمجموع معلن أكبر من الصفوف المُسلَّمة لا يُمرَّر إليه إلى أن توجد صفوفه — وهي لحظية لا سلسة، لأن الفرك يُطلق في كل درجة والتمرير السلس كان سيتخلّف عن الإيماءة.

```hikari tsx
import { ref } from "vue";
import { HkButton } from "@celestia-island/hikari";
import { HkScrollProgressDock } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const box: CSSProperties = { maxHeight: "200px", maxWidth: "360px", border: "1px solid var(--hi-color-border)" };
const column: CSSProperties = { display: "grid", gap: "8px", maxWidth: "360px" };
const body: CSSProperties = { display: "grid", gap: "4px", padding: "8px" };

export default () => {
  const page = ref(0);
  return (
    <div style={column}>
      <HkScrollProgressDock viewport={null} idle={600}>
        <div style={box}>
          <div style={body}>
            <p>Rows of page {page.value + 1} scroll under the pill.</p>
            <p>Row two.</p>
            <p>Row three.</p>
            <p>Row four.</p>
            <p>Row five.</p>
            <p>Row six.</p>
            <p>Row seven.</p>
            <p>Row eight.</p>
            <p>Row nine.</p>
            <p>Row ten.</p>
          </div>
        </div>
      </HkScrollProgressDock>
      <HkButton size="sm" onClick={() => { page.value += 1; }}>
        Load the next page
      </HkButton>
    </div>
  );
};
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `disabled` | `Boolean` | `false` | — |
| `takeover` | `Boolean` | `false` | — |
| `viewport` | <code>Object as PropType&lt;HTMLElement &#124; null&gt;</code> | `undefined` | — |
| `idle` | `Number` | `900` | — |
| `selector` | `String` | `"tbody tr"` | — |

<!-- api:end -->

## إمكانية الوصول

- أرقام النطاق spans زخرفية داخل الحبّة: فالاسم الذي يمكن الوصول إليه للمشغّل هو تسمية "Jump to row" المترجمة، لا الأرقام، فيعلن قارئ الشاشة زراً لا سلسلة أرقام.
- والحبّة زر قابل للتركيز: فـ `Enter` و`Space` تقلبان اللوحة من لوحة المفاتيح، و`Esc` تُغلقها. واللوحة تعلن حالتها عبر `aria-haspopup` و`aria-expanded` على المشغّل.
- ولوحة القفز تعلن النطاق الحالي عبر منطقة حيّة مؤدَّبة، فيُقرأ الفرك أو القفزة كنطاق جديد بدل ترك المستخدم يخمّن أين هبط.
- والمنزلق يحمل تسميته التي يمكن الوصول إليه، والحقل الرقمي يحمل تسمية حقل، فكلا عنصرَي التحكم في اللوحة مسمّيان.
- وقفزة الحبّة تحرّك موضع التمرير دون تحريك التركيز، فمستخدم لوحة المفاتيح الذي يقفز يحتفظ بعنصر التحكم الذي كان يشغّله.

## المكوّنات ذات الصلة

- [HkScrollContainer](./scroll-container.md) — يوفّر منفذ العرض والمضيف الذي يستشعره الميناء وينقل إليه.
- [HkScrollPin](./scroll-pin.md) — محتوى لاصق عند حافة منفذ العرض نفسها، عندما يجب أن يبقى المحتوى بدل أن يُوصف.
- `HkTable` — مكوّن قائمة كبير يسجّل قواعد صفوفه مع الميناء.
