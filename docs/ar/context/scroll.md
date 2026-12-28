# التمرير: نطاقٌ واحدٌ وحَكَمٌ واحد

العرض المركّب يتمرّر كسطح واحد، لا ككومة مربّعات تمرير مستقلة: فالمتمرِّر تحت المؤشر يذهب أولاً، وحركة تتجاوز نهايته تهبط على منفذ العرض الأساسي في الحادثة نفسها. يملك hikari ذلك التحكيم في سياق واحد — `provideScrollScope` وحَكَمه — وينضمّ إليه كل إقليم تمرير في عرض مركّب بدلاً من مصارعة الصفحة بمنطقته `overflow-y: auto`. حكم «الأساسية أولاً» المُستبدَل (#1791) ميت: فمنذ 2026-12-28 تأخذ اللوحة تحت المؤشر الحركة ما دام فيها مدى.

## السياق

`provideScrollScope({ id?, root? })` يُنادى مرة واحدة في setup العرض المالك لسطح التمرير (`HkFaceShell` يناديه لجذر هيكله في وضع document؛ ووضع stage لا يوفّر شيئاً، لأن أوجهه تملك تمريرها). يوفّر `ScrollScope` واحداً: سجلاً للقراءة فقط من `HTMLElement -> role`، ومرجع `primary` (يُملأ تلقائياً بآخر تسجيل أساسي حيّ)، و`register(el, role)` (يُلغى تسجيله تلقائياً عندما يموت نطاق التأثير المنادي)، و`debugState()` قابلاً للتسلسل. وخيار `root` دالّة قراءة للمرجع: مستمع العجلة بطور الالتقاط والوضع غير السلبي يُثبَّت على ذلك العنصر ويتحرّك معه، فيستطيع مرجع القالب أن يُحلّ بعد setup. `useScrollScope()` يعيد أقرب نطاق أو `null`؛ ولا يحذّر أبداً خارج نسخة مكوّن.

ثلاثة أدوار قائمة: `primary` هو منفذ عرض المتن الرئيسي للعرض وهدف الترحيل، و`panel` إقليم جانبي يحكّمه المؤشر، و`overlay` كل شيء آخر (منبثقات، ومنتقيات، وحوارات، وجداول) — يسجّله محرّك شريط التمرير التراكبي تلقائياً ولا يُحكَّم أبداً. `installScrollScopeArbitration(root, scope)` هو القشرة الرقيقة على DOM؛ و`arbitrateWheel(registry, primary, event)` هو القرار الخالص على لقطة السجل وأرقام الحادثة، فجدول القرار قابل للاختبار الوحدي بلا أحداث DOM. `wheelDeltaPixels(event, pagePx)` يطبّع فروق العجلة (الوضع السطري يضرب بـ `SCROLL_WHEEL_LINE_PX`) ويغذّي المسافة المتمرَّرة وحدها، لا أي قرار.

## جدول قرار الحَكَم

أول إصابة تفوز، وكل حكم أصلي يترك المتصفح بلا مسّ:

- ctrl أو meta مضغوط → أصلي (توليفة تكبير المتصفح).
- `deltaY` يساوي 0 أو `|deltaX|` يغلب `|deltaY|` → أصلي (قصد أفقي؛ لا يُحكَّم إلا التمرير الغالب عمودياً).
- لا عنصر مسجَّل في `composedPath()` → أصلي.
- دور أعمق إصابة ليس `panel` → أصلي (`primary` و`overlay` هما أصلاً أفضل قصد للمؤشر).
- اللوحة مستنفدة باتجاه الحركة (0.5 بكسل من التنقّل على الأكثر) → المسافة المحوَّلة كلها تذهب إلى الأساسية عندما يكون لها مدى؛ وبلا أساسية صالحة تحتفظ اللوحة بالحادثة أصلياً.
- للوحة متّسع → اللوحة أولاً، يقودها مقدار مسافة الحركة مقيداً بمداها المتبقي، والباقي يُرحَّل إلى الأساسية في الحادثة نفسها.

## محرّك التراكب ونوافذ التمرير والمسجّلات

`HkScrollContainer` هو الطريقة القياسية لبناء متمرِّر، وخاصيته `scopeRole` تمرّر الدور إلى إلحاق محرّك التراكب: `HkFaceShell` يمرّر `primary` لمنفذ عرض محتواه في وضع document، و`HkSidebar` يمرّر `panel`، و`scopeRole` المحذوفة تُؤوَّل إلى `overlay`. والعرض الذي يتجاهل النطاق آمن: فـ `attachOverlayScrollbars` يسجّل كل منفذ عرض يتعلّق به بوصفه `overlay`، فأي إقليم تمرير من حيث المبدأ معلّق من السياق حتى وهو لا يُحكَّم أبداً.

نافذة التمرير هي سياق المحاكاة الافتراضية لـ `HkScrollContainer mode="windowed"`: ينادي `provideScrollWindow(viewportRef, overscanScreens)` لشجرته الفرعية، و`HkWindowedItem` يحقنها عبر `useScrollWindow()` (الذي يعيد `null` خارج حاوية مُنافِذة). والدالتان تعيشان في `@celestia-island/hikari/runtime`، لا في برميل الجذر. ومسجّل تقدّم التمرير هو سياق التمرير الثالث: `HK_SCROLL_PROGRESS_REGISTRAR` يوفّرها `HkScrollProgressDock` ويحقنها `HkTable` و`HkCardList`؛ والميناء يحقن أيضاً منفذ عرض الحاوية ومفاتيح المضيف، و`HkFaceShell` يبوّب الميزة بمفتاح `ALLOWED` (خاصيتها `scrollProgress`).

## مثال عملي: نطاق واحد، متمرِّران

هذه البطاقة توفّر نطاقها الخاص على عنصر غلاف وتضع فيها لوحة واحدة وأساسية واحدة. ضع المؤشر فوق اللوحة اليسرى وتمرّر: تستهلك اللوحة الحركة ما دام فيها مدى، وتستمر الحركة نفسها إلى الأساسية بمجرد بلوغ اللوحة نهايتها — بلا فجوة ضائعة عند الحد.

```hikari tsx
import { defineComponent, ref, type CSSProperties } from "vue";
import { HkScrollContainer, provideScrollScope } from "@celestia-island/hikari";

const rows = Array.from({ length: 24 }, (_, index) => `Row ${index + 1}`);
const pane: CSSProperties = { height: "200px", width: "100%" };

export default defineComponent({
  name: "ScrollScopeDemo",
  setup() {
    const root = ref<HTMLElement | null>(null);
    provideScrollScope({ id: "docs-scroll-demo", root: () => root.value });
    return () => (
      <div ref={root} style={{ display: "flex", gap: "12px", height: "220px" }}>
        <div style={{ width: "40%", height: "100%" }}>
          <HkScrollContainer scopeRole="panel" style={pane}>
            <div style={{ display: "grid", gap: "8px" }}>
              {rows.map((row) => (
                <p key={row}>{`Panel ${row}`}</p>
              ))}
            </div>
          </HkScrollContainer>
        </div>
        <div style={{ width: "60%", height: "100%" }}>
          <HkScrollContainer scopeRole="primary" style={pane}>
            <div style={{ display: "grid", gap: "8px" }}>
              {rows.map((row) => (
                <p key={`p-${row}`}>{`Primary ${row}`}</p>
              ))}
            </div>
          </HkScrollContainer>
        </div>
      </div>
    );
  },
});
```

تحتفظ كل لوحة بشريط تمريرها التراكبي وتمريرها بلوحة المفاتيح؛ والحَكَم يغيّر فقط أين تهبط حادثة العجلة. والنطاق يقرأ `primary` من آخر تسجيل أساسي حيّ، فالدوران غير مربوطين أبداً بترتيب DOM.

## مثال عملي: صفوف مُنافِذة

الحاوية نفسها في وضع `windowed` توفّر سياق نافذة التمرير؛ وكل `HkWindowedItem` يرسم محتوى حقيقياً فقط داخل منفذ العرض زائد ذاكرة الفائض، وعنصراً نائباً مقيساً في غير ذلك. مئتا صف تبقى رخيصة لأن الصفوف البعيدة عناصر نائبة، لا محتوى غائب.

```hikari tsx
import { type CSSProperties } from "vue";
import { HkScrollContainer, HkWindowedItem } from "@celestia-island/hikari";

const items = Array.from({ length: 200 }, (_, index) => `Windowed row ${index + 1}`);
const pane: CSSProperties = { height: "200px", width: "100%" };

export default () => (
  <HkScrollContainer mode="windowed" overscanScreens={1} style={pane}>
    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
      {items.map((item) => (
        <HkWindowedItem key={item} overscanScreens={1} estimatedHeight={64}>
          <p>{item}</p>
        </HkWindowedItem>
      ))}
    </div>
  </HkScrollContainer>
);
```

الصفوف خارج النافذة ترسم عنصراً نائباً بالارتفاع المقدَّر حتى تُقاس مرة واحدة؛ والحاوية تتعلّم ارتفاعاتها الحقيقية عبر `onceFrame` بعد القياس بدلاً من مؤقّت.

## من يستهلكه

- **الصدَف** — `HkFaceShell` يوفّر النطاق في وضع document ويثبّت الحَكَم على جذر الهيكل؛ و`HkAdminShell` يركّبه ويرث السياق نفسه.
- **مكوّنات التمرير** — `HkScrollContainer` و`HkSidebar` و`HkDrawer` و`HkModal` و`HkPopover` و`HkSelectPanel` و`HkTable` و`HkMasterDetail` و`HkNotificationBell` و`HkSearchTrigger` و`HkMarkdownEditor` و`HkMarkdownRenderer` و`HkTemplateField` و`HkErrorLanding` تقرأ `useScrollScope`.
- **عائلة النوافذ** — `HkWindowedItem` يحقن نافذة التمرير؛ والنافذة نفسها يوفّرها `HkScrollContainer` في وضع `windowed`.
- **ميناء تقدّم التمرير** — `HkScrollProgressDock` يوفّر المسجّل؛ و`HkTable` و`HkCardList` يحقنانه ويبلّغان بهندسة صفوفهما.
- **المضيفون المنبثقون** — lagrange وchest يرثان النطاق عبر `HkFaceShell` بلا نداء `useScrollScope` مباشرة.

## ما لا ينتمي هنا

المضيف الذي يضيف مستمع عجلة خاصاً به على مستوى الصفحة ليقرّر أي لوحة تتمّرّر هو تشعّب للحَكَم: يعيد تعلّم حكم تقديم المؤشر، واختبار المدى بالإبسيلون، والترحيل في الحادثة نفسها، وحَكَمان في صفحة واحدة يتقاتلان. واللوحة التي يجب ألا تُحكَّم تبقى ببساطة `overlay` — فشريط التمرير التراكبي يسجّلها أصلاً. ولا نظير Rust لهذا السياق بعد: فـ `face_shell.rs` في Rust يعلن صراحة أن نطاق التمرير خاص بـ Vue وحده، والنظير يحتاج عمل سجل tairitsu وخطّاف العجلة؛ فلا تعِد بسياج Rust قبل أن يهبط ذلك.

## الصفحات ذات الصلة

- [ScrollContainer](../components/scroll-container.md) — سطح المكوّن لهذا النطاق، بـ `scopeRole` و`mode` وكروم التراكب.
- [WindowedItem](../components/windowed-item.md) — صف واحد من سياق النوافذ.
- [ScrollProgressDock](../components/scroll-progress-dock.md) — مزوّد المسجّل وسطح القفز فيه.
- [Sidebar](../components/sidebar.md) — تسجيل `panel`.
- [FaceShell](../components/face-shell.md) — مالك المستند الذي يوفّر النطاق ويثبّت الحَكَم.
- [هيكل الصفحة: قواعد شريط الإجراءات](../design/page-chrome.md) — قواعد الهيكل التي يعيش سياق التمرير داخلها.
