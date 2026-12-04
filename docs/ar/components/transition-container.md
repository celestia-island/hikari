---
title: TransitionContainer حاوية الانتقال
icon: replace
component:
  layer: layer2
  group: motion
  order: 160
  vue: HkTransitionContainer
  rust: TransitionContainer
---

# TransitionContainer حاوية الانتقال

`HkTransitionContainer` حاوية **التحوّل** المفتاحية: فعندما يتغيّر المفتاح المربوط يتلاشى المحتوى القديم، ويتحرّك عرض الحاوية و/أو ارتفاعها إلى المقاس الطبيعي للمحتوى الداخل، ثم يتلاشى المحتوى الجديد للداخل. والتلاشي داخلها هو [Crossfade](./crossfade.md) — وهذا المكوّن يغلّف ذلك المسرح ويضيف تغيّر المقاس المقيس والتسلسل حوله.

- فاستخدمها عندما يغيّر التبديل **الصندوق** والمحتوى معاً: تبويبات تختلف لوحاتها في الارتفاع، أو محرراً يبدّل النمط، أو بطاقة تتناوب حالتها بين سطر وثلاثة. ولتبديل يحفظ الصندوق نفسه يكفي التلاشي العادي ويكلّف أقل.
- و`swapKey` هوية ما على المسرح، وهو العقد نفسه الذي يملكه [Crossfade](./crossfade.md): فالقيمة نفسها لا تبدّل شيئاً.
- ولا تلمس ممرّراً بنفسها أبداً. فكل تبديل مستقرّ يُطلق `swap` بـ `{ key, previous, durationMs }`، ويمرّره المضيف إلى `scrollTo` في حاوية تمريره فيتكيّف شريط التمرير وينزلق مؤشر الكتابة أو المرساة بدل أن ينتقل آنياً.

## الاستيراد

```tsx
import { HkTransitionContainer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TransitionContainer, MorphAxis, CrossfadePhase
use hikari_components::prelude::*; // TransitionContainerProps, rsx!, VNode
```

`TransitionContainer` دالة عادية، `TransitionContainer(TransitionContainerProps { … })`؛ ويجوز داخل `rsx!` حذف كل خاصية، والفتحة الافتراضية في شكل Vue هي حقل `children` المطلوب. و`swap_key` مكتوبة `required` على جانب Vue وترجع إلى السلسلة الفارغة في Rust — فالمفتاح الفارغ حالة مشروعة "لا شيء على المسرح" هناك، فلا يفرضه النظير. و`MorphAxis` و`CrossfadePhase` في `hikari_components` (لا في الـ prelude)، لكن قيمة تعداد مكتوبة داخل `rsx!` لا تحتاج استيراداً.

## التحوّل وتسلسله

يغذّي `ResizeObserver` على المسرح الداخلي عرض الحاوية السطري وارتفاعها؛ وانتقال CSS على تلك الخصائص يجري التحوّل الفعلي — خارج الخيط وقابل للإلغاء. وعندما لا يتوفّر المُراقب (webview أقدم، أو SSR، أو DOM اختبار) تنحطّ الحاوية إلى تحجيم تلقائي عادي: تلاشٍ بلا تحوّل، لا تخطيط مكسور أبداً.

والتسلسل قرار واحد: فجانب **الدخول** يُحجز نبضة تلاشٍ واحدة كلما احتاج المحتوى الداخل صندوقاً مختلفاً عن المغادر، بإبسلون بكسل واحد فلا تشتري ضوضاء دون البكسل نبضة. وعند النمو ينمو الصندوق بينما يتلاشى القديم، ويتلاشى الجديد بمجرد وصول الصندوق؛ وعند الانكماش يتلاشى القديم بالارتفاع القديم كاملاً ثم ينطوي الصندوق بعدها؛ والصندوق نفسه يُبقي التلاشي المتزامن العادي. والقياس الفارغ (بلا تخطيط: كل شيء يُقرأ صفراً) يُقرأ "صندوق نفسه"، فينحطّ الإخراج إلى التلاشي لا إلى إخراج مكسور. والقواعد المنفَّذة هي `resolveEnterDelay` في Vue و`transition_container_resolve_enter_delay` في Rust.

و`axis` تختار أي المحورين يتحوّل — `height` (الافتراضي)، و`width` للتحوّلات الأفقية، و`both` للبطاقات الحرّة الطفو — و`tag` عنصر المضيف.

```hikari tsx
import { HkTransitionContainer } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "380px" };
const buttons: CSSProperties = { display: "flex", gap: "8px" };
const section = ref("identity");

export default () => (
  <div style={frame}>
    <div style={buttons}>
      <button type="button" onClick={() => { section.value = "identity"; }}>Identity</button>
      <button type="button" onClick={() => { section.value = "billing"; }}>Billing</button>
    </div>
    <HkTransitionContainer swapKey={section.value}>
      {section.value === "identity"
        ? <p>Identity: a name and a handle.</p>
        : (
          <div>
            <p>Billing address</p>
            <p>Payment method</p>
            <p>Tax identifier</p>
          </div>
        )}
    </HkTransitionContainer>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:380px",
        TransitionContainer {
            swap_key: "billing".to_string(),
            axis: MorphAxis::Height,
            pinned_height: Some(180.0),
            children: rsx! {
                div {
                    p { "Billing address" }
                    p { "Payment method" }
                    p { "Tax identifier" }
                }
            },
        }
    }
}
```

**اللقطة إطار ساكن: التحوّل ليس فيها.** فسياج Rust يثبّت الحاوية في وسط التحوّل — `transition-property:height`، و`transition-duration:300ms`، وارتفاع مثبَّت محمول سطرياً — وذلك الصندوق المثبَّت هو بالضبط ما كان `ResizeObserver` سيكتبه في الطريق من المقاس القديم إلى الجديد. ولا شيء في اللقطة يتحرّك؛ والدورة الحركية تحدث عندما يطبّق وقت تشغيل المضيف تغيير النمط على تخطيط حيّ.

## المدى المقيس ملك المضيف (Rust)

تقيس Vue وتجدول بنفسها: فتثبّت المقاس المغادر في `watch(swapKey)`، وتقيس الجيل الداخل بعد التدفّق، وتسلّح مؤقّت انحلال وتحرّر التثبيت. ولا خطافات دورة حياة DOM في tairitsu، فيأخذ النظير القياس كـ **خصائص** والقرارات كـ **دوال خالصة** يستدعيها المضيف:

- `pinned_width` / `pinned_height` — الصندوق المطلوب تثبيته، يُطبَّق فقط على المحاور التي يحوّلها `axis` (والمحور الآخر يبقى تلقائياً)، ويُمسح عند انحلال التحوّل.
- `enter_delay` — الحجز **المحلول** لهذا التبديل، أي ما أعادته `transition_container_resolve_enter_delay`؛ ويُكتب `--hk-crossfade-enter-delay` ويُمرَّر إلى المسرح الداخلي.
- `reduced_motion` / `animations_off` — حقائق المضيف. فالتحوّل يجري على `transition-duration` سطرية لا يستطيع أي استعلام وسائط في ورقة أن يتجاوزها، فالبوابة يجب أن تعيش في المكوّن: فأي حقيقة من الاثنتين تُصفّر المدة. وتقرأ Vue الحقيقتين نفسيهما بنفسها، لكل تبديل.
- `phase` — الحالة المتحكَّم بها للتلاشي الداخلي، فتتبع أصناف التلاشي ساعة المضيف تماماً كما توثّقها [Crossfade](./crossfade.md).
- `previous` / `previous_key` — الجيل المغادر المجمَّد، للسبب نفسه كما في التلاشي.

ورياضيات الانحلال مثبَّتة كذلك: فـ `transition_container_settle_delay_ms` هي `max(choreoEndsAt - now, 0) + 40` (سماح 40 ms) في Vue، و`transition_container_choreo_ms` التحوّل مع الدخول المتأخر، و`transition_container_swap_payload` تبني `TransitionContainerSwap` التي يحملها حدث `swap` في Vue. والنظير لا يُطلق شيئاً — فبلا مؤقّتات لا حدث؛ وانحلال المضيف نفسه الزناد ويبني الحمولة بنفسه.

```hikari tsx
import { HkTransitionContainer } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "420px" };
const mode = ref("compact");
const notices = ref<string[]>([]);

export default () => (
  <div style={frame}>
    <button type="button" onClick={() => { mode.value = mode.value === "compact" ? "full" : "compact"; }}>
      Switch mode
    </button>
    <HkTransitionContainer
      swapKey={mode.value}
      axis="both"
      duration={300}
      onSwap={(payload: { key: string | number; previous: string | number; durationMs: number }) => {
        notices.value = [...notices.value, `${payload.previous} to ${payload.key} in ${payload.durationMs}ms`];
      }}
    >
      <div>
        <p>Mode: {mode.value}</p>
        <p>Width and height both morph when the content asks for a different box.</p>
      </div>
    </HkTransitionContainer>
    <p>{notices.value.at(-1) ?? "No swap has settled yet."}</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;width:420px",
        TransitionContainer {
            swap_key: "full".to_string(),
            axis: MorphAxis::Both,
            duration: 300.0,
            enter_delay: 300.0,
            pinned_width: Some(420.0),
            pinned_height: Some(120.0),
            phase: CrossfadePhase::Entering,
            previous_key: Some("compact".to_string()),
            previous: Some(rsx! {
                div {
                    p { "Mode: compact" }
                    p { "Two lines leave; the box grows to three." }
                }
            }),
            children: rsx! {
                div {
                    p { "Mode: full" }
                    p { "Width and height both morph when the content asks for a different box." }
                }
            },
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
| `swapKey` | <code>[String, Number] as PropType&lt;string &#124; number&gt;</code> | — | ✓ |
| `axis` | <code>String as PropType&lt;"height" &#124; "width" &#124; "both"&gt;</code> | `"height"` | — |
| `duration` | `Number` | `DEFAULT_ANIMATION_DURATION_MS` | — |
| `tag` | `String` | `"div"` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `swap` | <code>{ key: string &#124; number; previous: string &#124; number; durationMs: number }</code> |

### Rust

**الخصائص** — `TransitionContainer`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `swap_key` | `String` | `""` | Identity of the content on stage; changing it starts the morph. |
| `previous_key` | `Option<String>` | `None` | The generation still dissolving out (forwarded to the stage). |
| `previous` | `Option<Element>` | `None` | The frozen outgoing content (forwarded to the stage). |
| `phase` | `CrossfadePhase` | `CrossfadePhase::Idle` | The controlled swap phase of the inner crossfade. |
| `axis` | `MorphAxis` | `MorphAxis::Height` | Which axes morph (Vue `axis`). |
| `duration` | `f64` | `300.0` | Morph + dissolve duration, ms (Vue `duration`). |
| `enter_delay` | `f64` | `0.0` | The RESOLVED enter hold for this swap (the value `transition_container_resolve_enter_delay` returned); it is applied as `--hk-crossfade-enter-delay` and reported in the swap payload. |
| `pinned_width` | `Option<f64>` | `None` | Pinned inline width while a morph is in flight (Vue: the measured `{ w }`). |
| `pinned_height` | `Option<f64>` | `None` | Pinned inline height while a morph is in flight. |
| `reduced_motion` | `bool` | `false` | The OS's `prefers-reduced-motion: reduce` fact (the mirror cannot read it). |
| `animations_off` | `bool` | `false` | The host's global animation switch (`html[data-css-animations="0"]`). |
| `tag` | `String` | `"div".to_string()` | Host element tag (Vue `tag`, default `div`). |
| `class` | `String` | `""` | Extra class appended to `hk-tc`. |
| `children` | `Element` | `(empty)` | The content on stage (Vue: the default slot, rendered through the stage's crossfade). |

<!-- api:end -->

`axis: MorphAxis::Both` تكتب `transition-property:width, height`، و`enter_delay: 300.0` الحجز المحلول الذي كان المضيف سيناله من دالة القرار لصندوق متغيّر — والإطار الساكن هو الذي فيه الصندوق مثبَّت، والجيلان في خلية المسرح، والداخل محجوز عند عتامة 0 لنبضة. و`phase: CrossfadePhase::Entering` هي ما يضع أصناف التلاشي داخل الصندوق المثبَّت، فالإطار الساكن نفسه يُظهر أيضاً في أي اتجاه يُحمل كل جيل. و`durationMs` في حدث Vue هو الإخراج **كله**، بما في ذلك الدخول المتأخر، وهو ما ينبغي أن يمتدّ عليه انزلاق التمرير.

## الحركة المخفَّفة، وما تتركه النسخة المطابقة للورقة

بوابة الحركة المخفَّفة في المكوّن لا في الورقة، لأن المدة السطرية كانت ستغلب استعلام الوسائط. وتحت `prefers-reduced-motion: reduce` أو مفتاح المضيف `html[data-css-animations="0"]` تكون مدة التحوّل صفراً — فيتغيّر الصندوق فوراً — بينما ما زال جانب التلاشي تعالجه استعلام الوسائط الخاصة بـ [Crossfade](./crossfade.md). وقيمة `duration` الافتراضية 300 ms المعتادة في العائلة، مطابقة لرمز `--duration-normal`.

وعدم تناظر واحد يجدر تذكّره عند نقل مضيف: **أين تعيش خاصية الحجز**. فـ Vue تضبط `--hk-crossfade-enter-delay` على مضيفها وعليها إعادته إلى `0ms` بعد كل تبديل، وإلا ورث تلاشٍ متداخل داخل الفتحة نبضة متقادمة. والنظير يضع الخاصية على مضيفه أيضاً، لكنه يمرّر **القيمة المحلولة نفسها** إلى `enter_delay` في التلاشي الداخلي، الذي يعيد إعلانها على الجذر الداخلي — فلا تختلف الخاصية الموروثة والخاصية أبداً.

## إمكانية الوصول

- الجيل المغادر خامل (`inert` + `aria-hidden`)، تماماً كما في التلاشي الذي تغلّفه: فلا يمشي قارئ الشاشة في نسخة متقادمة من اللوحة أبداً، ولا ينزل Tab فيها.
- والتركيز داخل النسخة المغادرة يضيع عند نزول تلك العلامة. فانقل التركيز إلى المحتوى الداخل **قبل** تغيير `swapKey`، واعتبر حدث `swap` بمعنى "الصندوق الجديد هو الصندوق النهائي"، لا "الآن أعلن".
- والحاوية لا تعلن شيئاً بنفسها: لا منطقة حيّة ولا سمة حالة ينطقها قارئ. فتغيّر المقاس بصري صرف.
- ومع الحركة المخفَّفة يتغيّر الصندوق في إطار واحد ويُقصَّر التلاشي بدل إزالته — فلا يكون المحتوى غير مرئي أبداً وهو ينتظر حركة.
- وعنصر المضيف `<div>` عادي افتراضياً بلا دور وبلا اسم؛ ومحطات Tab عناصر التحكم في الفتحة نفسها.

## المكوّنات ذات الصلة

- [Crossfade](./crossfade.md) — المسرح الذي تغلّفه هذه الحاوية؛ والتلاشي وحارس التعليق لذلك المكوّن لا هذا.
- [DirectionalSwap](./directional-swap.md) — التكديس في خلية واحدة نفسه بحركة اتجاهية، عندما يهمّ اتجاه التغيّر أكثر من المقاس.
- [ListTransition](./list-transition.md) — شقيق القائمة المفتاحية: صفوف عدة تدخل وتغادر بدل صندوق واحد يتحوّل.
- [PaneHolder](./pane-holder.md) — عندما يجب أن تبقى الألواح مركَّبة بدل تبديلها وإعادة قياسها.
