---
title: تنبيه طارئ
icon: siren
component:
  layer: layer3
  group: status-feedback
  order: 120
  vue: HkEmergencyAlert
---

# EmergencyAlert تنبيه طارئ

`HkEmergencyAlert` هو الاستحواذ بملء الشاشة في عائلة التنبيهات: حين تُبطل حالةٌ العملَ العادي إلى أن تُحلّ — نفاد حصة، أو انقطاع كل روابط المنصة — تستحوذ طبقة تعتيم مع شريط واحد مخطّط برموز الإشارة على الشاشة، بأيقونة نبرة، وكلمة تمهيدية مصغّرة، وعنوان رئيسي، ووصف اختياري، وحبّة رمز الخطورة، وإجراءات المضيف، وتأجيل مدمج "إخفاء الآن".

وهو **المُصيّر/المضيف** لسياق تنبيه الطوارئ، لا مكوّن ذا حالة خاصة به: تُرفَع التنبيهات وتُؤجَّل وتُمحى عبر `useEmergencyAlert` (أو الدوال على مستوى الوحدة)، وهذا المكوّن يرسم كلّ ما يحمله ذلك السياق في اللحظة الراهنة. ركّبه **مرة واحدة** على مستوى الصدَف، بجوار التنبيهات العابرة.

- استخدم السياق حين تحجب حالة العمل نفسه؛ أما الإشعار القابل للإغلاق فهو [Toast](./toast.md) أو [Alert](./alert.md)، والعطل الإقليمي [ErrorBoundary](./error-boundary.md).
- الشريط لا يحجب أبداً: الطبقة `pointer-events: none` والشريط وحده هو المتفاعل، فيستمر العمل تحته ما دام التنبيه قائماً (وهذا توجيه صريح من المستخدم — فالتنبيه الذي لا يمكن العمل من خلاله حوارٌ لا هذا).
- هذا المكوّن **خاص بـ Vue وحده** — فحزمة Rust لا تحوي شريط طوارئ.

## الاستيراد

```tsx
import {
  HEmergencyAlert,
  raiseEmergencyAlert,
  clearEmergencyAlert,
  snoozeEmergencyAlert,
  useEmergencyAlert,
  type EmergencyAction,
  type EmergencyAlertOptions,
  type EmergencySeverity,
} from "@celestia-island/hikari";
```

`HEmergencyAlert` **لا يأخذ أي خصائص** ولا يُطلق شيئاً. الـ API كله هو السياق الذي يقرأه: `raiseEmergencyAlert(opts)` و`clearEmergencyAlert(id)` و`snoozeEmergencyAlert(id)` و`unsnoozeEmergencyAlert(id)`، أو العرض التفاعلي `useEmergencyAlert()` (`alerts` و`raise` و`clear` و`snooze`).

## رفع تنبيه

يُعرَّف التنبيه بـ**معرّف يختاره المستدعي بنطاق اسمي**. وإعادة رفع المعرّف نفسه تحدّث العنصر الموجود في مكانه — الخطورة والعنوان والوصف والرمز والكلمة التمهيدية والإجراءات وقابلية الإخفاء — أما إعادة التأجيل فلا يحييها تحديث: التنبيه الذي أخفاه المستخدم يبقى مخفياً إلى أن تُحلّ واقعةه.

`EmergencyAlertOptions` هو المُدخَل كله: `id` و`severity` (`"danger"` أو `"warning"`) و`title`، والاختيارية `description` و`code` و`kicker` و`actions` و`dismissible` (افتراضياً `true`) وخطّاف `onSnooze`. ويُفترض أن تكون العناوين والأوصاف مترجَمة مسبقاً — فالمكوّن لا يترجم إلا وسومه الخاصة والكلمة التمهيدية الافتراضية.

الكلمة التمهيدية الافتراضية هي كلمة الخطورة ("CRITICAL ALERT" / "WARNING") حين تكون `kicker` فارغة. والحقول الاختيارية اختيارية فعلاً: فالتنبيه المرفوع بلا `code` لا يُظهر حبّة، والذي بلا `description` لا يُظهر سطر وصف.

```hikari tsx
import { HNotificationBell, HEmergencyAlert, raiseEmergencyAlert } from "@celestia-island/hikari";

raiseEmergencyAlert({
  id: "demo:links-down",
  severity: "danger",
  title: "Every platform link is down",
  description: "Sessions cannot be relayed until at least one link returns.",
  code: "ALL_PLATFORMS_DOWN",
  dismissible: false,
});

export default () => (
  <div style={{ display: "flex", justifyContent: "flex-end", padding: "12px" }}>
    <HNotificationBell />
    <HEmergencyAlert />
  </div>
);
```

ينتقل الشريط بـteleport إلى `<body>`، فمربّع المثال ليس إلا حيث يُركَّب المضيف — والبطاقة التي يراها القارئ في أعلى الصفحة، فوق ستارة التعتم.

`dismissible: false` هو الشكل الخاص بحالة لا يجوز للمستخدم أن يعمل من خلالها بأمان: لا زر تأجيل، وEscape لا يفعل شيئاً. والمخرج المتاح دائماً هو `clearEmergencyAlert`.

## الشريط: الأولوية والنبرة وسطر "+N"

تنبيه واحد فقط يستحوذ على الشريط. و`danger` تسبق `warning`، ويحسم الرفع الأسبق (`seq`) التعادل داخل الخطورة نفسها. أما التنبيهات المؤجّلة فلا تستحوذ على الشريط أبداً.

وكل ما بقي نشطاً وغير مؤجّل لا يزول صامتاً: يطبع الشريط سطر "+N · تنبيه/تنبيهات أخرى معلّقة"، وهو نفسه منطقة حيّة مؤدّبة، فيعلم القارئ أن الشريط يعرض أسوأ عدة حالات لا الحالة الوحيدة.

النبرة هي الخطورة: `is-danger` أو `is-warning` على الطبقة، و`danger` أو `primary` على الإجراء الأول، وشعار خطأ أو تحذير للرمز. والجذر `role="alert"` مع `aria-live="assertive"`، وهو السطح الجازم الوحيد في العائلة.

`[D]` تقرأ الطبقة `.hk-emergency` نطاقها الرأسي من `--hk-z-emergency` (96000 افتراضياً): فوق صفحة الخطأ (95000)، وأسفل شريط عنوان النافذة (100001) تماماً. وحافتها العليا مُزاحة بقيمة `--hk-chrome-band-inset`، وهو التعاقد ذو الرجلين نفسه الذي يستخدمه الحوار، فيبقى شريط العنوان في الصدَف الأصلي ظاهراً وقابلاً للسحب — والتنبيه لا يغطّيه أبداً. والستارة سوداء ثابتة بنسبة 55%، مستقلة عن السمة بقرار مقصود: فالستارة التي تقرأ رمز خلفية السمة صارت حجاباً أبيض في السمات الفاتحة وكفّت عن القراءة بوصفها استحواذاً.

```hikari tsx
import { HEmergencyAlert, clearEmergencyAlert, raiseEmergencyAlert } from "@celestia-island/hikari";

raiseEmergencyAlert({
  id: "demo:links-down",
  severity: "danger",
  title: "Every platform link is down",
  code: "ALL_PLATFORMS_DOWN",
  dismissible: false,
});
raiseEmergencyAlert({
  id: "demo:quota",
  severity: "warning",
  title: "Export quota exhausted",
  description: "Exports resume next cycle.",
  code: "QUOTA_EXHAUSTED",
});
clearEmergencyAlert("demo:links-down");

export default () => <HEmergencyAlert />;
```

النقطة هي الشريط؛ وسطر "+1 · تنبيه/تنبيهات أخرى معلّقة" هو تحذير الحصة المنتظر خلفه، والنداء على مستوى الوحدة هو ما يترك شريط خطورة واحداً في اللقطة.

## تخصيص الشريط

الشريط هو أحد الأسطح التي يُفترض أن يعيد حزمة السمة رسمها **بالكامل** — الخلفية وأيقونة التحذير والحركة — وهو يوفّر نوعين من الخطافات كي لا تضطر السمة أبدًا إلى التغلّب على قواعد المكوّن عبر خصوصية المحدِّد. متغيرات المادة والحركة أدناه تُقرأ في موضع استخدامها كـ `var(--…, fallback)` ولا تُصرَّح في أي مكان، فتضعها السمة مرة واحدة على `:root[data-theme="…"]` وترث إلى الطبقة المثبَّتة على body:

| الخطاف | ما يرسمه | الافتراضي |
| --- | --- | --- |
| `emergency.icon` (فتحة زخرفية) | الرسمة داخل الشارة | `HkEmergencyIcon` — مثلث lucide؛ يمرّر الشريط `severity` النشطة إلى الزخرف |
| `--hk-emergency-icon-radius` / `-icon-bg` / `-icon-border` / `-icon-shadow` | قرص الشارة تحت الرسمة | دائرة بتدرّج النبرة وحلقة دقيقة وهالة |
| `--hk-emergency-band-texture` (+ `-texture-size` / `-position` / `-repeat`) | طبقة (طبقات) طلاء فوق غشاوة النبرة ولون الشريط | لا شيء |
| `--hk-emergency-band-border-top` / `-border-bottom`, `--hk-emergency-band-shadow` | حافتا الإشارة والارتفاع | خطّا نبرة بسمك 2px، وظل عميق ناعم |
| `--hk-emergency-hairline` / `-hairline-glow` | الخط المزدوج FUI داخل كل حافة (`transparent` يُقاعده) | الخط الناعم وتوهّجه |
| `--hk-emergency-action-*` (bg / border / color / hover-bg / hover-shadow / hover-filter) | شريط الإجراء الرئيسي في شريط التحذير | تعبئة غشاوة، إطار خطي، حبر نص السمة |
| `--hk-emergency-title-*` / `-kicker-*` (font / tracking; `weight` للعنوان فقط) | طباعة العنوان والعلامة الدقيقة | خط الصفحة بلا ذيول، وشريط mono |
| `--hk-emergency-scrim`, `--hk-emergency-scrim-filter` | الستار خلف الشريط | حبر أسود 55 %، ضبابية 2px |
| `--hk-emergency-enter-transform` / `-enter-filter` / `-enter-opacity` / `-enter-origin`, `--hk-emergency-band-transition`, `--hk-emergency-fade-duration` / `-fade-ease` | تنسيق الدخول / الخروج | انتفاخ `scaleY(0.72)` خلال 320ms، وتلاشي الطبقة 240ms |
| `--hk-emergency-icon-idle`, `--hk-emergency-edge-idle` | حلقتا الحالة المستقرة (صيغة `animation` المختصرة؛ `none` توقفهما) | تنفّس الشارة ونبض إشارة الحافة، 2.8s |

تحتفظ عائلة الخطورة (`--hk-emergency-tone` / `line` / `line-soft` / `edge-glow` / `wash` / `band-bg` / `scrim`) بشكلها القديم: تُصرَّح على `.hk-emergency` ويُعاد توجيهها بحسب حالة الشريط (`.hk-emergency.is-warning`)، فتعيد السمة توجيهها **هناك**. أما الهندسة (الشريط بعرض كامل، صندوق الشارة 72px، الإزاحة، نطاق z) وشفافية المؤشّر ومفتاحا تقليل الحركة فتبقى للمكوّن: قواعد الإيقاف تضع الخصائص على `none` بعد كل خطاف، فلا تعيش حلقة مُعاد توجيهها بعد `prefers-reduced-motion` أو `.reduce-motion`.

```css
:root[data-theme="hazard-paper"] {
  --hk-emergency-icon-radius: 4px;
  --hk-emergency-icon-bg: linear-gradient(135deg, #e8e8e2, #f6f6f0);
  --hk-emergency-icon-border: 1px solid #4a4d49;
  --hk-emergency-band-texture: repeating-linear-gradient(135deg, rgb(255 245 0 / 18%) 0 8px, transparent 8px 16px);
  --hk-emergency-band-texture-size: 100% 6px;
  --hk-emergency-band-texture-position: 0 0;
  --hk-emergency-band-border-top: 0;
  --hk-emergency-enter-transform: translateY(-14px);
  --hk-emergency-icon-idle: none;
}
```

السمة التي تسجّل زخرف `emergency.icon` خاصتها ترسم الرسمة داخل صندوق 72px دون تغيير؛ والرسمة التي تحمل شارتها تُقعد القرص بـ `--hk-emergency-icon-bg: none; --hk-emergency-icon-border: 0;`. `HkEmergencyAlert.theme.contract.test.ts` يثبّت شكل الخطافات.

## التأجيل والتركيز وتعاقد لوحة المفاتيح

لا يُصيَّر زر التأجيل المدمج ("إخفاء الآن") إلا حين يكون العنصر قابلاً للإخفاء، والتأجيل يخفي الشريط إلى أن **تزول الحالة** — لا لمدة ثابتة. وهذا هو تعاقد الواقعة: يُحفظ التأجيل لكل معرّف، وتنبّه أحداث العنصر التالية بعد الزوال مرة أخرى، و`onSnooze` هو خطّاف المضيف (تحليلات، عدّاد شريط) لا جزء من آلة الحالة.

التركيز يتبع الشريط:

- حين يظهر شريط، يُحفظ العنصر المركَّز عليه خارج الشريط وينتقل التركيز إلى الإجراء الأول في الشريط، بعد `nextTick`؛
- حين يزول آخر شريط، يعود التركيز إلى ذلك العنصر **فقط إن كان الشريط ما زال يملكه** — فإن كان المستخدم قد نقل التركيز إلى عمله والتنبيه قائم، فلا يُسحَب عائداً؛
- تركيب المضيف وتنبيه مرفوع مسبقاً يُجري الإخراج المسرحي نفسه مرة واحدة عند التركيب، محميّاً في البيئات التي لا يوجد فيها `document`.

Escape يؤجّل، لكن فقط ما دام التركيز داخل الشريط وفقط حين يكون العنصر قابلاً للإخفاء؛ ومعالج المفتاح محصور في الشريط فلا يتسابق مع Escape الخاص بكومة الحوارات. والستارة نفسها `aria-hidden` ولا تلتقط أحداث مؤشر.

```hikari tsx
import { HEmergencyAlert, raiseEmergencyAlert, snoozeEmergencyAlert } from "@celestia-island/hikari";
import { ref } from "vue";

const trail = ref("idle");

export default () => (
  <div style={{ display: "grid", gap: "8px" }}>
    <button
      type="button"
      onClick={() => {
        raiseEmergencyAlert({
          id: "demo:relay",
          severity: "warning",
          title: "Relay degraded",
          description: "Latency above the 400 ms budget.",
          code: "RELAY_DEGRADED",
          onSnooze: () => { trail.value = "snoozed"; },
        });
      }}
    >
      Raise a warning
    </button>
    <button type="button" onClick={() => { snoozeEmergencyAlert("demo:relay"); }}>
      Snooze it
    </button>
    <span>{trail.value}</span>
    <HEmergencyAlert />
  </div>
);
```
<!-- api:start -->
## API

### Vue

<!-- api:end -->

## إمكانية الوصول

- جذر الشريط `role="alert"` مع `aria-live="assertive"`: فالرفع يقاطع كل ما كان قارئ الشاشة يقوله. وهذا هو مقصد سطح الطوارئ، وهو أيضاً سبب وجوب حصره في الحالات التي تُبطل العمل — أما التحذير الذي يستطيع الانتظار فمكانه تنبيه عابر.
- الكلمة التمهيدية `aria-hidden` وكتلة الأيقونة `aria-hidden`؛ والعنوان الرئيسي `h1` والوصف فقرة، فالمحتوى المنطوق هو العنوان المصبوغ بالخطورة وشرحه، لا الوسم الزخرفي الصغير.
- حبّة الرمز وسطر "+N أكثر" نصّ. وسطر "+N" منطقة `aria-live="polite"` قائمة بذاتها، فيُعلَن تغيّر العدّ مستقلاً عن نص الشريط الجازم.
- التركيز ينتقل فعلاً: يتلقى الإجراء الأول في الشريط التركيز عند الرفع ويُعاد التركيز عند المحو — لكن فقط حين يملكه الشريط بعد. والستارة لا تحبس التركيز، والصفحة تحتها تبقى قابلة للتركيز بحسب التصميم.
- Escape يؤجّل من داخل الشريط فقط وللتنبيه القابل للإخفاء وحده؛ فالشريط غير القابل للإخفاء لا اختصار لوحة مفاتيح له البتة، وإجراء المضيف الخاص هو المخرج.
- نص زر التأجيل "إخفاء الآن" لا "إغلاق"، وهذا يطابق السلوك: التنبيه يُصغَّر لا يُهمَل — فيظهر في لوحة [NotificationBell](./notification-bell.md) وفي [EmergencySnoozeTray](./emergency-snooze-tray.md). ومستخدم قارئ الشاشة الذي يؤجّل ثم يبحث عن التنبيه في لوحة الجرس يجد فيها إجراء "إظهار مجدداً".

## المكوّنات ذات الصلة

- [EmergencySnoozeTray](./emergency-snooze-tray.md) — صينية شريط الكروم التي تُبقي الوقائع المؤجّلة في المتناول.
- [NotificationBell](./notification-bell.md) — لوحة السجل التي تسرد أيضاً الوقائع المؤجّلة مع مسار استعادة.
- [Alert](./alert.md) — الرسالة المضمنة القابلة للإغلاق للحالات التي لا تحجب العمل.
