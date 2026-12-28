# الحافظة: سياقٌ واحدٌ للعائلة

الكتابة إلى الحافظة إمّا أن تهبط أو لا تهبط — وعلى التغذية الراجعة أن تقول أيّ الحالتين. لدى العائلة سياق حافظة **واحد**: مِحور الحافظة (clipboard hub) في hikari. كل مسار نسخ — خطافات Vue، وأغلفة التوثيق المفوَّضة عبر DOM، وأوقات التشغيل المضمّنة — يكتب عبره، ويشارك سجلّه، ولا يبني أبداً تسلسله الخاص من `navigator.clipboard` / `execCommand`.

## عقد الكتابة الصادقة

الكتابة لا تبلّغ عن النجاح إلا إذا هبطت **بشكل قابل للتحقق**:

- `navigator.clipboard.writeText` تُنتظر؛ ووعدٌ تحقّق هو إقرار المتصفح نفسه: الحافظة تحمل النص الآن.
- خارج السياقات الآمنة يسلك مسار textarea + `execCommand("copy")` البديل، والقيمة FALSE التي يعيدها `execCommand` تُقرأ على أنها الفشل الذي هي عليه.

العيب الذي يقتله هذا العقد — إلى الأبد: كتابات fire-and-forget لا تنتظر شيئاً وتعيد true (`writeText(text).catch(() => {}); return true`)، ومسارات بديلة تتجاهل القيمة الكاذبة. كلاهما شُحن فعلاً يوماً — `lagrangeCopy` في lagrange بلّغ عن نجاح كتابات مرفوضة لأشهر، ومسار hikari البديل فعل المثل حتى #409. إشعار «تم النسخ» لحافظة لم تتغير قط هو كذبة يبني القارئ عليها أفعاله؛ لا تُشحن مجدداً أبداً.

حدّ الـboolean المتزامن: الخانة التي لا تستطيع توقيعها حمل نتيجة لاحقة (`ClipboardOps::copy_to_clipboard -> bool` على حدود tairitsu) لا تستطيع أن تكون صادقة بشأن الكتابة غير المتزامنة — هناك تعني `true` «سُلّمت للمتصفح»، وتوثيق الخانة يقول ذلك. العقود الجديدة تتخذ الشكل غير المتزامن.

## السياق الوحيد

`getClipboardHub()` هي المفردة بمجال الوحدة التي يتقاسمها كل مستدعي في الحزمة:

- `copy(text, { source, record })` — تسلسل الكتابة الوحيد، مع خيارات السجل لكل استدعاء.
- `history()` — الكتابات المؤكدة، الأحدث أولاً: حلقة (50 افتراضياً) من `{ text, at, source }`. التكرارات المتتالية تنطبق (أحدث طابع زمني يفوز)؛ والكتابة الفاشلة لا تُسجَّل أبداً.
- `configureClipboardHub({ historyLimit, recordHistory })` — مقابض الصفحة. `recordHistory: false` تطفئ التسجيل كله: ففي صفحة يحمل محتواها الحافظة ما يكفي من الحساسية، يكون إبقاؤه في الذاكرة خطأً، ولا يجوز لكل كاتب أن يقرّر ذلك وحده. و`historyLimit` صفر هو نفس المفتاح العام للإطفاء — وتعليمة `record: true` لكل استدعاء لا تستطيع تجاوزه.
- `subscribe(listener)` — تُبلَّغ عند كل كتابة مؤكدة وكل مسح، ليتمكّن المضيف من إظهار واجهة «ماذا نُسخ» دون استطلاع.
- `clearHistory()` — يمحو كل المدخلات المسجلة.
- `writeClipboardText(text)` — تسلسل الكتابة الخام دون لمس السجل (مُصدَّر للاختبارات وللمستدعي النادر الذي يحتاجه).
- `clipboardHubConfig()` — عرض للقراءة في الأغلب للإعداد الفعّال.

## مثال عملي

مسار الخطاف هو المسار الذي يستعمله كل مكوّن Vue: `useClipboardWithToast` يغلّف `useClipboard`، ويفوّض الكتابة إلى المحور، ويدفع التنبيه المحلي للنجاح أو الفشل. والبطاقة أدناه تنسخ سطراً واحداً؛ والتنبيه يقول هل هبطت الكتابة فعلاً، باللغة النشطة.

```hikari tsx
import { ref } from "vue";
import { HToast, useClipboardWithToast, useToast } from "@celestia-island/hikari";

export default {
  setup() {
    const toast = useToast();
    const clipboard = useClipboardWithToast(toast);
    const copied = ref(false);

    async function write() {
      copied.value = await clipboard.copy("hikari copy contract", "Copied the sample line");
    }

    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <button type="button" onClick={() => { void write(); }}>
          Copy the sample line
        </button>
        <p>{copied.value ? "The write landed." : "Nothing written yet."}</p>
        <HToast />
      </div>
    );
  },
};
```

لا شيء في البطاقة يلمس `navigator.clipboard` أو `execCommand` مباشرة: فالمحور يجري الكتابة، ويسجّلها في سجل الصفحة، ويُبلِغ المشتركين. `useClipboardWithToast` يوفّر الرسالتين من `hikari::clipboard.copied` و`hikari::clipboard.copyFailed` ما لم يتجاوزهما موضع النداء.

مستهلكو غير Vue يقرؤون المثيل نفسه. والبطاقة التالية تشترك في `getClipboardHub()` وتعرض السجل الحيّ والإعداد الفعّال بلا تغيير أي منهما؛ و`clipboardHubConfig()` نسخة للقراءة في الأغلب من مقابض الصفحة.

```hikari tsx
import { onMounted, onUnmounted, ref } from "vue";
import { clipboardHubConfig, getClipboardHub } from "@celestia-island/hikari";

export default {
  setup() {
    const hub = getClipboardHub();
    const config = clipboardHubConfig();
    const history = ref(hub.history());
    let unsubscribe: (() => void) | null = null;

    onMounted(() => {
      unsubscribe = hub.subscribe(() => {
        history.value = hub.history();
      });
    });
    onUnmounted(() => {
      unsubscribe?.();
    });

    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <p>{`Recorded writes: ${history.value.length} / limit ${config.historyLimit}`}</p>
        <ul>
          {history.value.slice(0, 5).map((entry) => (
            <li key={`${entry.at}-${entry.text}`}>{`${entry.source ?? "unattributed"} — ${entry.text.slice(0, 24)}`}</li>
          ))}
        </ul>
      </div>
    );
  },
};
```

القائمة هي حلقة الصفحة كلها، فنسخ من أي بطاقة أخرى في هيكل التوثيق يظهر هنا أيضاً. `history()` يعيد لقطة للكتابات المؤكدة، الأحدث أولاً؛ والكتابة التي أعادت `false` ليست فيها أبداً، و`clearHistory()` (نداء مضيف، لا هذه البطاقة) سيسقط كل شيء.

## من يستهلكه

- **مضيفات Vue** — `useClipboard` / `useClipboardWithToast` تفوّضان داخلياً إلى المحور؛ والسطح العام للخطافات لم يتغيّر، فيرث المستهلكون القائمون السجل والكتابة الصادقة بلا تعديل.
- **المستهلكون خارج Vue** — تستورد `getClipboardHub` مباشرة وتحصل على المثيل نفسه الذي يملكه كل خطاف Vue في الصفحة: سجل واحد، وتسلسل كتابة واحد. (معالجات غلاف وثائق lagrange المفوَّضة عبر DOM تصل إلى المفرد نفسه عبر خطاف `useClipboardWithToast` — فالمحور خلفه — فالمضيفون يدخلون من أي من البابين.)
- **أوقات تشغيل vanilla المضمّنة** (سكربتات inline لا تستطيع استيراد حزمة) — تضمّن تسلسل الكتابة نفسه بالعقد نفسه، والانحراف موثّق على الطرفين (انظر `src/comments/clipboard.ts` في lagrange).
- **قائمة النقر الأيمن** — `clipboardContextMenuDefault` هي المساهمة الافتراضية بمجال الوحدة للحقول الحاملة حافظة؛ انظر [ContextMenuProvider](../components/context-menu-provider.md).

## ما لا ينتمي هنا

المضيف الذي يستورد `navigator.clipboard.writeText` أو `document.execCommand("copy")` مباشرة هو تشعّبٌ في مسار الكتابة: يعيد تعلّم طبائع المتصفح التي يعالجها المحور أصلاً، ويتجاوز السجل، ويعيد تسليح عيب النجاح الكاذب مع كل مستدعي جديد. الاستثناء: حدّ مضيف لا يصل إلى الحزمة أصلاً (حالة وقت التشغيل المضمّن أعلاه) — وذلك أيضاً ينسخ العقد بصوت عالٍ.

## الصفحات ذات الصلة

- [ContextMenuProvider](../components/context-menu-provider.md) — المساهمة الافتراضية لقائمة النقر الأيمن للحافظة.
- [Toast](../components/toast.md) — العارض الذي تهبط فيه تغذية النسخ.
- [CopyBadge](../components/copy-badge.md) — عنصر نسخ جاهز يمتطي هذا السياق أصلاً.
- [التنقّل اللطيف: سياقٌ واحدٌ للراوتر في العائلة](./soft-navigation.md) — سياق MPA الشقيق الذي انتقل إلى هذا القسم في الخطوة نفسها.
