# الروابط التشعبية: منسّقٌ واحدٌ للعائلة

تنشيط رابط داخل hikari لا ينادي `window.open` ولا يعيّن `location.href`: بل يصنّف الـhref، ويتيح للمضيف حسمه، ويسلّمه إلى فاتح واحد واعٍ بالبيئة — هذا المنسّق بمجال الوحدة. فالوجه في المتصفح يفتح العناوين الخارجية في تبويب جديد ويسلّم `mailto:`/`tel:`/المخططات الأخرى إلى نظام التشغيل؛ والصدَف الأصلي يوجّه العناوين الخارجية إلى متصفح النظام ويرفض التنقّل بالـwebview إلى أصل تطبيقه نفسه. وكل سطح مرساة في العائلة يمرّ عبر المدخل الواحد.

## السياق

`openHyperlink(href, opts?)` هو المدخل الواحد: `classifyHyperlink(href)` يعيد واحداً من `external` أو `mailto` أو `tel` أو `internal` أو `other`؛ و`useHyperlinkCoordinator()` يعيد زوج `{ resolve, open }` النشط مع تجاوزات المضيف أو الافتراضيات المدمجة مملوءة؛ ثم يجري الفاتح. والدالة تحلّ بالعنوان الذي فُتح فعلاً (أو `null` عندما ابتُلع التنشيط — حلّال مضيف يعيد null، أو رابط داخلي مرفوض من الأصل نفسه في الصدَف، أو مخطط خطر، أو فاتح فشل). والحلّال الافتراضي يعيد الـhref كما هو؛ و`provideHyperlinkCoordinator(coordinator | null)` يسجّل نصف المضيف مرة واحدة عند الإقلاع، و`null` يعيده إلى الافتراضيات.

يبقى التصنيف صارماً: فأي شيء بلا مخطط صريح (`#section`، أو المسارات النسبية أو الجذرية) هو `internal`؛ و`http`/`https` هي `external`؛ و`mailto` و`tel` نوعان خاصّان بهما؛ وكل مخطط آخر هو `other`، فالمخططات المخصصة (`vscode:`، `zoommtg:`، …) تبلغ معالج نظام التشغيل. والفاتح يفرض قائمة حجب للمخططات الخطرة عند المدخل الواحد قبل أي تنقّل — فالمخطط القادر على السكربت، بما فيه هجاء مموّه، لا يبلغ أبداً `open` المقدَّم من المضيف — والمحمول الذي يجيب ذلك الفحص داخلي للوحدة (`isDangerousHref` ليست تصديراً من البرميل). `openExternalHyperlink(url)` هو فاتح الصدَف الأصلي: يجرّب فاتح `__TAURI__` الموثّق، وجسر الصدَف القديم، و`plugin:opener|open_url` عبر IPC، ويرتدّ إلى `window.open` أخيراً.

يحمل التنشيط `source` اختيارية (`markdown` أو `about` أو `host` كافتراضي) ووسماً معتماً اختيارياً `linkContext`. وحلّال المضيف يستعمل الوسم لضبط نطاق الحسم: فـ chest يوسم مستندات البروتوكول المضمّنة فيه بـ `protocol` ويحلّ روابطها النسبية على موقع التوثيق، ويترك كل رابط آخر بلا مسّ. ونصف المضيف تسجيل إقلاع، لا شأن مكوّن، فيعيش في كتلة `ts` عادية بدل بطاقة حيّة:

```ts
import { provideHyperlinkCoordinator } from "@celestia-island/hikari";

provideHyperlinkCoordinator({
  resolve(info) {
    if (info.linkContext === "protocol") {
      return new URL(info.href, "https://docs.celestia.world/meta/").href;
    }
    return info.href;
  },
});
```

الحلّال يعيد العنوان الذي يُفتح، أو `null` لابتلاع التنشيط؛ ونصف `open(url, info)` الاختياري يستبدل الفاتح نفسه، والحكم false أو الخطأ المرمي يُبلَّغ عنه كرابط مرفوض. والبطاقات التجريبية أدناه لا تنادي هذا التسجيل أبداً: فهو عام للصفحة وملك إقلاع المضيف.

## مثال عملي: تصنيف الـhref

البطاقة تصنّف خمسة href عيّنة بالدالة الخالصة `classifyHyperlink` وتقدّم زر فتح حيّاً واحداً. والزر ينادي `openHyperlink("https://example.com")`، وهو يستعمل الفاتح المدمج للمنسّق على الويب لفتح تبويب جديد ويبلّغ في سطر الحالة بالعنوان الذي سلّمه؛ والبطاقة نفسها لا تغادر الصفحة أبداً.

```hikari tsx
import { ref } from "vue";
import { classifyHyperlink, openHyperlink } from "@celestia-island/hikari";

const samples = [
  "https://example.com/docs",
  "mailto:help@example.com",
  "tel:+12025550123",
  "./scroll.html",
  "vscode://file/example",
];

export default {
  setup() {
    const opened = ref<string | null>(null);

    function open() {
      void openHyperlink("https://example.com").then((url) => {
        opened.value = url;
      });
    }

    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <table>
          <thead>
            <tr>
              <th>href</th>
              <th>kind</th>
            </tr>
          </thead>
          <tbody>
            {samples.map((href) => (
              <tr key={href}>
                <td>{href}</td>
                <td>{classifyHyperlink(href)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <button type="button" onClick={open}>Open https://example.com through the coordinator</button>
        <p>{`opened: ${opened.value ?? "nothing opened yet"}`}</p>
      </div>
    );
  },
};
```

`classifyHyperlink` خالصة، فالجدول يُحسب في كل رسم بلا آثار جانبية؛ والزر هو الفاتح الحي الوحيد، ويفتح `https://example.com` في تبويب متصفح جديد. و`opened` يعرض العنوان الذي يبلّغ المنسّق أنه سلّمه إلى الفاتح، أو يبقى على العنصر النائب عندما يرفض المتصفح المنبثقة.

## من يستهلكه

- **`HkAboutModal`** — مراسيه تنادي `openHyperlink(href, { source: "about" })` فيختار الوجهة الخيارَ البيئي بدل أن يتنقّل الـwebview.
- **`HkMarkdownRenderer`** — معالج النقر المفوَّض ينادي `openHyperlink(href, { source: "markdown", linkContext })`؛ وخاصية `linkContext` توسم المراسي المرسومة، وحوار بروتوكول chest يمرّر `protocol`.
- **خدمة المضيف في chest** — `services/hyperlinkCoordinator.ts` يسجّل حلّالاً للروابط الموسومة بـ `protocol` عبر `provideHyperlinkCoordinator({ resolve })` ويوجّه الروابط الخارجية الأمرية عبر `openHyperlink`.
- **الصدَف الأصلي** — الفاتح الافتراضي يوجّه العناوين الخارجية عبر `openExternalHyperlink`، الذي يجرّب جسور فاتح Tauri قبل `window.open`.

## ما لا ينتمي هنا

المكوّن أو المضيف الذي ينادي `window.open` أو يعيّن `location.href` مباشرةً هو تشعّب للمنسّق: يتجاوز التصنيف، وفحص المخططات الخطرة، ورفض الصدَف الأصلي للأصل نفسه، ويعيد فتح عيب 404 لنافذة الدخول. والمضيف الذي يحتاج وجهات مختلفة يسجّل `resolve`/`open` مرة واحدة عند الإقلاع بدل نداء `provideHyperlinkCoordinator` من مكوّن — فالمنسّق مفردة على مستوى الصفحة، والتسجيل الثاني يستبدل الأول بصمت.

هذه الصفحة تملك المنسّق التشغيلي؛ أما خصائص أسطح المراسي وفتحاتها فتقيم في صفحات مكوّناتها. و`isDangerousHref` داخلية للوحدة وليست تصديراً عاماً من البرميل، فتُوصف هنا كسلوك، لا كـ API يُستورد. ولا يوجد منسّق روابط نظير في Rust، فلا يظهر سياج Rust هنا.

## الصفحات ذات الصلة

- [AboutModal](../components/about-modal.md) — سطح المرساة الذي ينادي المنسّق بـ `source: "about"`.
- [MarkdownRenderer](../components/markdown-renderer.md) — سطح النقر المفوَّض ذو خاصية `linkContext`.
- [ProtocolModal](../components/protocol-modal.md) — حوار مستند البروتوكول الذي يوسم المضيف روابطه بـ `protocol`.
- [التنبيه والتراكبات: سياقات التغذية الراجعة](./toast-and-overlays.md) — سياقات التغذية الراجعة الشقيقة.
- [نظرة عامة](./overview.md) — فهرس القسم وقائمة تحقّق ترتيب الإقلاع.
