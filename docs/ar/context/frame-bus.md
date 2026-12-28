# ناقلات الإطارات والمؤقّتات: المُجدوِلات المشتركة

يشغّل hikari حركته وعمله الدوري على سياقات مشتركة بمجال الوحدة، لا على حلقات `requestAnimationFrame` خاصة ولا مؤقّتات `setInterval`: فناقل إطار الحركة يجدول كل سطح مدفوع بالإطار، ومسجّل حركات CSS يقلب مفتاح حركات CSS الخالصة بجواره، وناقل الكرون يحمل المؤقّتات لمرة واحدة والمتكرّرة، وناقل الفترات المستشعر للظهور يوقف استطلاع البيانات ما دامت الصفحة مخفية. وسياق دورة حياة الصفحة هو المصدر الواحد لـ `visible` و`online` الذي يقرؤه هؤلاء وكل مراقب آخر. وهذه الصفحة تملك الأشكال التشغيلية لتلك المُجدوِلات؛ أما مكتبة التحريك وإعداداتها المسبقة فتقيمان في [نظام التحريك](../guides/01-animation-system.md) و[نظام الحركة](../system/animation.md).

## ناقل الإطارات

`onFrame(callback, priority?)` يسجّل callback يستقبل `FrameContext` (`delta` و`elapsed` و`now`) في كل إطار ويعيد `AnimationHandle` الذي يزيله `disconnect()` منه. وثلاث درجات تتقاسم حلقة rAF واحدة: `sync` تجري في كل إطار حركة وهي الافتراضية؛ و`normal` تجري بميزانية ≈30 إطاراً في الثانية؛ و`idle` تجري بميزانية ≈0.5 إطار في الثانية لأخذ عيّنات خلفية رخيصة. وفرق كل درجة يقيس الزمن المنقضي الخاص بالـcallback، مقيداً في `normal`/`idle` كي تُعطِّل عثرة الحركةَ بدل أن تنقلها فجأة؛ و`origin` و`prev` يتقدّمان فقط ما دام للناقل عمل، فلا تصير فجوة خاملة فرقاً عملاقاً واحداً.

`onceFrame(callback)` يجري مرة واحدة في الإطار التالي. و`scheduleFrame(callback)` يعيد مقبضاً لنفس اللقطة الواحدة مع فصل؛ و`scheduleEvery(callback, intervalMs)` و`scheduleAfter(callback, delayMs)` تجريان على ساعة rAF نفسها (فتتوقّفان ما دام التبويب مخفياً وتُوقفان بالحركة المخفَّضة)، و`reportTransition(durationMs)` يُبقي الناقل مستيقظاً طول انتقال لا يملكه أي callback. و`setReducedMotion(flag)` يوقف كل callback إطار ويعيد تأكيد مفتاح حركات CSS بنداء واحد؛ و`isAnimationParked()` يجيب هل يمكن أن تصل الإطارات أصلاً؛ و`notifyScrollStart()` يحجز callbacks الـ`normal` أثناء استقرار التمرير. و`onFrame` ليس حلقة خاصة: فالمكوّن الذي يحتاج callback لكل إطار ينضمّ إلى هذا الناقل أو يبقي حالته على مُركِّب حركة بمجال المكوّن.

## المؤقّتات ودورة حياة الصفحة ومفتاح حركات CSS

ناقل الكرون هو سطح المؤقّتات العاري: `scheduleCron(cb, intervalMs)` و`scheduleCronAfter(cb, delayMs)` يعيدان مقبضاً فيه `disconnect()` ويلفّان `setInterval`/`setTimeout` بلا ساعة إطار وبلا إيقاف عند الخفاء. وهو موجود لمستدعي درجة الكرون مثل الإغلاق التلقائي للتنبيه، ولا يقدّم حالة قابلة للفحص أبعد من الحياة. وناقل الفترات هو سطح استطلاع البيانات: `scheduleInterval(cb, intervalMs)` (حدّه الأدنى 16 ms) و`scheduleIntervalAfter(cb, delayMs)` يوقفان خانتهما ما دام `document.hidden`، ويُطلقان مرة واحدة فوراً عندما تنجو جدولة مستحقّة من فترة خفاء (استدراك)، ويواصلان الإيقاع — ولأن هذا بيانات لا حركة، فلا توقفها الحركة المخفَّضة. وcallback الفترة الذي يرمي يُبلَّغ عنه ويُسقط خانته وحده بدل إسقاط الآلة المشتركة.

سياق دورة حياة الصفحة هو مصدر الاشتراك الوحيد تحت تلك الآلة: `usePageLifecycle()` يعيد مرجعي `visible` و`online` للقراءة فقط، و`onPageLifecycle(listener)` يعيد دالة إلغاء اشتراك لـ callback بلا إطار، و`pageLifecycleState()` مسبار لقطة أمري. ومستمع كسول واحد لـ `visibilitychange` و`online` و`offline` يتفرّع إلى كل مستهلك؛ وSSR يقرأ الافتراضيات ولا يثبّت المستمعات أبداً.

مسجّل حركات CSS يكمل ناقل الإطارات لحركات keyframes: `listCssAnimations()` يعيد مداخل `name`/`infinite` المسجّلة مرتّبة بالاسم، و`isCssAnimationsEnabled()` يقرأ `html[data-css-animations]`، و`setCssAnimationsEnabled(enabled)` يقلبه. `setReducedMotion(true)` ينادي المفتاح نفسه، فيُوقف مجدوِل الإطارات وحركات CSS الخالصة معاً؛ ومزلاج الإقلاع `useReducedMotion(getUserPref?)` هو المساعد لمرة واحدة الذي يوصّل تفضيل النظام بهما ويقلب صنف `reduce-motion` على `<html>`. والمكوّن الذي يبوّب حركته على التفضيل يستعمل اشتراك `useMediaQuery` لكل استعلام بدلاً من ذلك. و`composables/useAnimationLoop` حلقة rAF أقدم بمسار فرعي وحده (`onAnimationFrame`/`useAnimationLoop`) بلا مستدعٍ في المكتبة؛ وليست مجدوِلاً عاماً ثانياً — callbacks الجديدة تنضمّ إلى هذا الناقل.

## مثال عملي: عدّ الإطارات

البطاقة تشترك في ناقل الإطارات على درجتها `normal`، وتجدول `onceFrame` واحدة و`scheduleFrame` واحدة، وتفصل كل مقبض عند فكّ التركيب؛ و`elapsed` ساعة الناقل نفسه، لا مؤقّت محلي. والدرجة الافتراضية `sync`؛ و`normal` تُبقي البطاقة خفيفة بينما يبقى عدّ الإطارات حياً.

```hikari tsx
import { onMounted, onUnmounted, ref } from "vue";
import { onceFrame, onFrame, scheduleFrame, type AnimationHandle } from "@celestia-island/hikari";

export default {
  setup() {
    const frames = ref(0);
    const elapsed = ref(0);
    const onceTicks = ref(0);
    const scheduledTicks = ref(0);
    let frameHandle: AnimationHandle | null = null;
    let scheduledHandle: AnimationHandle | null = null;

    onMounted(() => {
      frameHandle = onFrame((ctx) => {
        frames.value += 1;
        elapsed.value = ctx.elapsed;
      }, "normal");
      onceFrame(() => {
        onceTicks.value += 1;
      });
      scheduledHandle = scheduleFrame(() => {
        scheduledTicks.value += 1;
      });
    });
    onUnmounted(() => {
      frameHandle?.disconnect();
      scheduledHandle?.disconnect();
    });

    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <p>{`frames=${frames.value} elapsed=${elapsed.value.toFixed(2)}s`}</p>
        <p>{`onceFrame=${onceTicks.value} scheduleFrame=${scheduledTicks.value}`}</p>
      </div>
    );
  },
};
```

البطاقة تنبض نحو ثلاثين مرة في الثانية ما دامت مركّبة وتتوقّف لحظة فكّ تركيب القسم: فلا مؤقّت يُمسح ولا callback يبقى على الناقل. وحين تكون الحركة المخفَّضة مفعّلة يتجمّد العدّ مع كل callback إطار آخر في الصفحة.

## مثال عملي: الاستطلاع والمؤقّتات ودورة الحياة

البطاقة الثانية تجمع ناقل الفترات المستشعر للظهور، ولقطة كرون واحدة، ومرجعَي دورة الحياة المشتركين. وعدّ النبضات يتوقّف ما دام التبويب مخفياً ويستدرك عند العودة، بينما يجري عدّ `scheduleCronAfter` التنازلي على مؤقّت عارٍ؛ وسطر الحالة يقرأ راية الإيقاف، ومفتاح حركات CSS، وعدد الحركات المسجَّلة، بلا تغيير أي منها.

```hikari tsx
import { onMounted, onUnmounted, ref } from "vue";
import {
  isAnimationParked,
  isCssAnimationsEnabled,
  listCssAnimations,
  scheduleCronAfter,
  scheduleInterval,
  usePageLifecycle,
  type CronHandle,
  type IntervalHandle,
} from "@celestia-island/hikari";

export default {
  setup() {
    const { visible, online } = usePageLifecycle();
    const ticks = ref(0);
    const delayed = ref(0);
    let timer: IntervalHandle | null = null;
    let late: CronHandle | null = null;

    onMounted(() => {
      timer = scheduleInterval(() => {
        ticks.value += 1;
      }, 1000);
      late = scheduleCronAfter(() => {
        delayed.value += 1;
      }, 1500);
    });
    onUnmounted(() => {
      timer?.disconnect();
      late?.disconnect();
    });

    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <p>{`visible=${String(visible.value)} online=${String(online.value)}`}</p>
        <p>{`interval ticks=${ticks.value} cron after=${delayed.value}`}</p>
        <p>
          {`parked=${String(isAnimationParked())} css=${String(isCssAnimationsEnabled())} registered=${listCssAnimations().length}`}
        </p>
      </div>
    );
  },
};
```

`visible` و`online` يعيدان رسم البطاقة لحظة إطلاق المتصفح لحادثة دورة الحياة، و`disconnect()` عند فكّ التركيب يزيل الخانتين من ناقليهما. والسطر لا ينادي `setReducedMotion` أو `setCssAnimationsEnabled` أبداً؛ فتلك مفاتيح عامة يملكها إقلاع المضيف.

## من يستهلكه

- **المكوّنات والمُركِّبات المدفوعة بالإطار** — `HkMediaVisualizer` و`HkSerpentineUnlock` و`HkPasswordSurface` و`HkSettingsDialog` و`HkScrollContainer` و`HkWindowedItem` و`HkTable` و`HkPopover` و`HkModal` و`HkWaterfall` و`HkStepFlow`، إضافة إلى `useApproachEnd` و`useOverlayScrollbar` و`useSizeMorph` و`useReportedTransition`، تقرأ ناقل الإطارات (`onFrame` و`onceFrame` و`scheduleFrame` و`reportTransition`).
- **مستهلكو ناقل الإطارات في عائلة السمة** — `useBackgroundLuminance` يأخذ عيّناته على درجة `idle`، و`wallpaperShaderRenderer` يرسم على درجة `normal`؛ وعقد مضيف `Minimap3DEngine` يوصّل `addPostRender` بـ `onFrame`.
- **مستهلكو المؤقّتات** — الإغلاق التلقائي لمخزن التنبيهات يستعمل `scheduleCronAfter`؛ وشريط التمرير التراكبي والانتقالات المبلَّغ عنها وساعة السمة تستعمل `scheduleCronAfter` و`scheduleInterval`؛ و`useAutoRefresh` و`useWallpaper` و`HkPasswordSurface` تستطلع عبر `scheduleInterval`، فيتوقّف كل سطح موصول عن الاستطلاع ما دام التبويب مخفياً.
- **مستهلكو دورة الحياة** — `intervalBus` يشترك عبر `onPageLifecycle`؛ وchest يعيد تصدير السياق، وأسطح المضيف تقرأ `usePageLifecycle` و`onPageLifecycle` و`pageLifecycleState`.
- **سجل وقت التشغيل** — ناقل الحركة وناقل الكرون وناقل الفترات ودورة حياة الصفحة تبلّغ عن نفسها بوصفها `animationBus` و`cronBus` و`intervalBus` و`pageLifecycle` (`readHkRuntime`)؛ وناقل الحركة يكشف أعداد الدرجات الحيّة وعملية `writeHkRuntime("animationBus", { type: "setReducedMotion", value })`.

## ما لا ينتمي هنا

أي حلقة `requestAnimationFrame` خاصة جديدة أو `setInterval` هي تشعّب لهذه السياقات: يعيد تعلّم ضبط الدرجات، وإيقاف الحركة المخفَّضة، وإيقاف التبويب المخفي، وانضباط الفكّ الموجود أصلاً. واستطلاع البيانات ينتمي إلى `scheduleInterval`، لا إلى `scheduleEvery` (التي توقفها الحركة المخفَّضة) ولا إلى مؤقّت كرون عارٍ (الذي يظلّ يُطلق في تبويب مخفي). وواجهة التحريك وإعداداتها المسبقة تنتميان إلى [نظام التحريك](../guides/01-animation-system.md) و[نظام الحركة](../system/animation.md)؛ وهذه الصفحة تذكر أشكال المُجدوِلات المشتركة وحدها. ولا نظير Rust لهذه الناقلات: فـ `AnimationProvider` في `hikari-animation` واجهة مختلفة، ومساحة عمل السياجات لا تعتمد عليها، فلا يظهر هنا سياج Rust.

## الصفحات ذات الصلة

- [نظام التحريك](../guides/01-animation-system.md) — دليل التحريك وإعداداته المسبقة.
- [نظام الحركة](../system/animation.md) — نظام التحريك في Rust.
- [TransitionContainer](../components/transition-container.md) — ميزانية الانتقال ومفتاح حركات CSS في سطح مكوّن.
- [WallpaperBackdrop](../components/wallpaper-backdrop.md) — طبقة الخلفية الجدارية التي تأخذ عيّناتها على درجة `idle`.
- [Toast](../components/toast.md) — كومة التنبيهات التي تمتطي `cronBus` في إغلاقها التلقائي.
- [التمرير: نطاقٌ واحدٌ وحَكَمٌ واحد](./scroll.md) — سياق التمرير الذي يستعمل `notifyScrollStart`.
