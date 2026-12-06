---
title: تسليم المصادقة
icon: log-out
component:
  layer: layer3
  group: auth-identity
  order: 30
  vue: HkAuthHandoff
---

# AuthHandoff تسليم المصادقة

`HkAuthHandoff` هو شاشة تسجيل الدخول التي **ليست** نموذجاً: شاشة التتابع قبل أن يغادر المتصفح إلى تسجيل دخول مركزي، وحالة "الاكتمال" أثناء تبادل رد النداء، والحالات النهائية الأربع — نجاح، وفشل، وانتهاء، ومنع. وهو قواعد بطاقة المصادقة (شعار، عنوان، وصف) مركّبة على [AuthScreen](./auth-screen.md)، ومقادة بالكامل بخاصية `status` واحدة.

- استعمله كلما خلا خطوة تسجيل دخول من الحقول: إعادة توجيه تسجيل الدخول الموحّد، أو معالج رد نداء OAuth، أو صفحة يهبط عليها المستخدم بعد أن يكون تبادل الرمز قد انتهى أصلاً.
- وهو **مكوّن خاضع للتحكم**: لا يبني عناوين URL ولا يقرأ رمزاً. فالمضيف يمرّر `href` (أو يتنقّل بنفسه عند حدث `redirect`) ويقرّر ماذا يعني `retry` و`back`.
- والسطح الذي فيه حقول هو [AuthCard](./auth-card.md)؛ وهذا المكوّن لا يرسم إلا حالة.

هذا المكوّن **خاص بـ Vue** — فلا نظير `AuthHandoff` في crate الـ Rust.

## الاستيراد

```tsx
import {
  HkAuthHandoff,
  type HkAuthHandoffAction,
  type HkAuthHandoffStatus,
} from "@celestia-island/hikari";
```

`status` هي الخاصية المطلوبة الوحيدة؛ وكل ما عداها له افتراض، والافتراضات هي التي تجعل المكوّن مكتفياً بذاته: فيعود `title` إلى نص الحالة من حزمة `hikari::authHandoff.*`، و`delayMs` هي `0`، و`actions` تعود إلى `["back"]` في `failed` / `expired` / `forbidden` وإلى بلا أزرار في الحالات الثلاث الأخرى.

## الحالات الست

`status` هي `"redirecting" | "completing" | "success" | "failed" | "expired" | "forbidden"`، وهي تقرّر ثلاثة أشياء مستقلة:

- **النص** — العنوان الافتراضي من الحزمة ("Redirecting to sign-in…"، "Completing sign-in…"، "Signed in"، "Sign-in could not be completed"، "Your session expired. Sign in to continue."، "You do not have access to this page"). وتمرير `title` يتجاوزه كلياً؛ وتمرير `description` يضيف سطراً تحته.
- **المنطقة الحيّة** — `redirecting` و`completing` عابرتان: فالجذر `role="status"` بـ `aria-live="polite"` ويحمل صنف `is-transient`، وتُرسم دوّارة موسّطة في المتن. أما `success` و`failed` و`expired` و`forbidden` فنهائية: لا دوّارة، وحالات الرفض الثلاث تقلب الجذر إلى `role="alert"`.
- **المتن** — دوّارة للحالتين العابرتين؛ وشعار نجاح (مسمّى بالنص نفسه من الحزمة) في `success`، وحينها فقط يكون `title` قد مُرّر أيضاً؛ وصف الإجراءات فيما عدا ذلك.

ويحمل الجذر أيضاً `hk-auth-handoff--<status>`، فتستطيع أوراق أنماط المضيف استهداف حالة واحدة. ووصف الرفض (فشل، أو انتهاء، أو منع) لا يُرسم عنواناً فرعياً: بل يُرسم [Alert](./alert.md) خطأً والمنطقة الحيّة معطّلة فيه، لأن الجذر يملك الإعلان بالفعل.

### `forbidden` — مسجَّل الدخول، لكن لا يُسمح له هنا

`forbidden` هي الحالة لمن **هو مسجَّل الدخول** ورغم ذلك لا يجوز له فتح هذا السطح: صفحة مقصورة على المسؤولين، أو مستأجِر آخر، أو ميزة لا تشملها الخطة. وهي تتعمّد استخدام الصدَف نفسه وقواعد البطاقة نفسها التي في `failed` (مكوّن واحد، ولا سطح ثانٍ لرفض الوصول)، وتتبع قواعد الخطأ في العائلة: عنوان، وسطر مقروء، وإجراء تعافٍ. ومجموعة إجراءاتها الافتراضية `["back"]` — فإعادة المحاولة لا تمنح إذناً، لذا فإعادة المحاولة اختيار صريح من المضيف (`actions={["retry", "back"]}`) للرفوضات التي تستطيع محاولة ثانية أن تزيلها فعلاً.

```hikari tsx
import { HkAuthHandoff } from "@celestia-island/hikari";

export default () => (
  <HkAuthHandoff
    status="forbidden"
    title="Administrators only"
    description="This page needs the admin role. Ask a workspace owner to grant it."
    onBack={() => { window.location.assign("/"); }}
  />
);
```

الرفض الذي يعود في صورة رمز من المزوّد يُقرأ أفضل مع الجدول المشترك: `description={oauthErrorLine(code, t)}` (انظر [أوضاع تسجيل الدخول](./layer3/login-modes.md#sign-in-error-codes)).

```hikari tsx
import { HkAuthHandoff } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={stack}>
    <HkAuthHandoff status="redirecting" title="Redirecting to sign-in…" />
    <HkAuthHandoff status="completing" title="Completing sign-in…" />
  </div>
);
```

ولأن الصدَف يشغل `min-height: 100dvh`، فكل بطاقة في ذلك العمود كتلة بحجم صفحة؛ والمضيف يركّب واحدة منها في كل مرة، ولا يرصّها إلا في مستند كهذا.

## عقد إعادة التوجيه

`redirecting` هي الحالة الوحيدة التي تتصرّف من تلقاء نفسها. عند التركيب — ومرة أخرى كلما تغيّرت `status` أو `href` أو `delayMs` — يسجّل المكوّن مؤقّتاً بمدة `delayMs` بالمللي ثانية ثم:

1. يُطلق `redirect` بالهدف (`href`، أو السلسلة الفارغة حين لم تُعطَ)؛
2. يقرأ ما أعاده المعالج. فـ `emit()` لا يستطيع إرجاع قيمة، لذا يُنادى المستمع الخام مباشرةً من vnode المكوّن، و**`false` حق نقض لـ `redirect`** — فعلى المعالج أن يعيد `false` للإلغاء.
3. إن لم ينقض شيء وكان `href` مضبوطاً، يعيّن `window.location`؛

وبلا `href` لا ينتقل المكوّن بأي مكان ويقوم المضيف بالحركة في معالج `redirect` الخاص به. والمؤقّت يُلغى عند فك التركيب، فشاشة التتابع التي يُنتقل بعيداً عنها لا تطلق لاحقاً.

`[D]` نقض `redirect` لا يعمل إلا بإعادة `false` مباشرةً من دالة: فالمعالج المكتوب كدالة سهمية بجسم كتلة لا يُرجع شيئاً لا ينقض، ومن يسجّله عبر غلاف يبتلع القيمة المعادة يفقد النقض أيضاً.
```hikari tsx
import { HkAuthHandoff } from "@celestia-island/hikari";
import { ref } from "vue";

const target = ref("/login");
const note = ref("Navigation is vetoed below, so this panel stays put.");

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <HkAuthHandoff
      status="redirecting"
      href={target.value}
      delayMs={60000}
      description={note.value}
      onRedirect={(href: string) => {
        note.value = `Would have navigated to ${href}`;
        return false;
      }}
    />
  </div>
);
```

يستخدم المثال `delayMs` طويلة كي لا تنتقل المعاينة بعيداً أثناء القراءة؛ والنقض هو ما يُبقيها على الشاشة بعد إطلاق المؤقّت.

## الإجراءات والفتحات وأفعال إعادة المحاولة والرجوع

`actions` قائمة الأزرار المدمجة، بترتيب الرسم، مأخوذة من `"retry" | "back"`. وكل واحدة تصير [Button](./button.md) مسمّى من الحزمة ("Try again" / "Back to sign in")؛ والأولى تُقرأ `primary` في شكل الفشل والانتهاء والمنع الافتراضي وحده، وكل ما عدا ذلك `secondary`.

وفتحة `actions` تغلب كلياً: فحين يزوّدها المضيف لا تُرسم القائمة المدمجة إطلاقاً. و`header` و`footer` تُمرَّران إلى الصدَف، وهي الطريقة التي تنضم بها شريط علامة أو مجموعة روابط إلى صفحة التسليم.

و`retry` و`back` حدثان عاديان. ومعناهما قرار المضيف بالكامل — فإعادة المحاولة تعيد عادةً تشغيل التبادل، والرجوع يوجّه عادةً إلى صفحة تسجيل الدخول.

```hikari tsx
import { HkAuthHandoff } from "@celestia-island/hikari";
import { ref } from "vue";

const status = ref<"failed" | "expired" | "forbidden">("failed");
const trail = ref("no action yet");

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <div style={{ display: "flex", gap: "8px" }}>
      <button type="button" onClick={() => { status.value = "failed"; }}>failed</button>
      <button type="button" onClick={() => { status.value = "expired"; }}>expired</button>
      <button type="button" onClick={() => { status.value = "forbidden"; }}>forbidden</button>
      <span>{trail.value}</span>
    </div>
    <HkAuthHandoff
      status={status.value}
      description="The provider did not return a usable assertion."
      onRetry={() => { trail.value = "retry"; }}
      onBack={() => { trail.value = "back"; }}
    />
  </div>
);
```

## The screen is optional

The component brings its own screen by default: `HkAuthScreen` around the card, which is where the `min-height: 100dvh`, the header strip and the footer come from. A host that **already** owns the page — an app shell with its own `<main>`, a login page that wraps the card in its own `AuthScreen`, a stage that swaps hand-off states in place — passes `screen={false}`; leaving the default on nests two shells, which is two `100dvh` rows and a second `<main>` landmark in one document (celestia-erp #403 R2/R3: 996px of page in a 900px viewport).

`screen={false}` renders the card and nothing else:

- the same state root — `hk-auth-handoff--<status>`, the `is-transient` class, `role="status"` / `role="alert"` and the polite live region — so every status, action and announcement behaves exactly as it does on the full screen;
- **no** `HkAuthScreen`, therefore **no** `<main>`, no header strip, no footer and no `100dvh` of its own; the card is the only element the component renders;
- the `header` and `footer` slots are not rendered — there is no shell to feed, so that chrome belongs on your screen. The `actions` slot still lands, because it belongs to the card.

The live region stays the card's own: the card is the element that changes when `status` changes, so the host screen needs none — and must not wrap a second one around it, or every flip is announced twice.

```hikari tsx
import { HkAuthHandoff, HkAuthScreen } from "@celestia-island/hikari";
import { ref } from "vue";

const status = ref<"failed" | "expired" | "forbidden">("failed");

export default () => (
  <HkAuthScreen>
    {{
      header: () => <strong>Workspace</strong>,
      default: () => (
        <HkAuthHandoff status={status.value} screen={false} onBack={() => { /* route away */ }} />
      ),
    }}
  </HkAuthScreen>
);
```

The same shape inside a host shell that brings its OWN landmark is the erp case — the host's `<main>` is the only one on the page:

```hikari tsx
import { HkAuthHandoff } from "@celestia-island/hikari";

export default () => (
  <main class="app-stage">
    <HkAuthHandoff status="forbidden" screen={false} description="This page needs the admin role." />
  </main>
);
```

<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `status` | `String as PropType<HkAuthHandoffStatus>` | — | ✓ |
| `title` | `String` | `undefined` | — |
| `description` | `String` | `undefined` | — |
| `logoSrc` | `String` | `undefined` | — |
| `href` | `String` | `undefined` | — |
| `delayMs` | `Number` | `0` | — |
| `actions` | `Array as PropType<readonly HkAuthHandoffAction[]>` | `undefined` | — |
| `screen` | `Boolean` | `true` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `redirect` | `string` |
| `retry` | — |
| `back` | — |

<!-- api:end -->

## إمكانية الوصول

- المنطقة الحيّة على جذر البطاقة، ودرجة لطفها تتبع الحالة: `polite` أثناء العبور، ولا شيء إضافياً عند النجاح، و`role="alert"` (حادّ ضمنياً) للفشل والانتهاء والمنع. ووصف الفشل **لا** يفتح منطقة حيّة ثانية عن قصد — فتنبيه الخطأ بالداخل `ownsLiveRegion={false}` — كي يُعلَن قلب الحالة مرة واحدة.
- `role="status"` و`role="alert"` كلاهما من العنصر نفسه عبر الحالات، فتغيّر الحالة تغيّر لدور العنصر ونصه معاً. والمضيفون الذين يبدّلون `status` على مثال مركَّب ينالون إعلاناً واحداً لكل تغيير؛ ومن يعيد التركيب لكل حالة ينال منطقة جديدة كل مرة.
- الشعار زخرفي بالبناء: فهو `<img>` بـ `alt=""` و`aria-hidden="true"`، فلا ينافس العنوان أبداً على الاسم الميسَّر للبطاقة.
- شعار النجاح نص عادي داخل البطاقة، لا منطقة حيّة، فيُعلَن كجزء من متن البطاقة فقط حين يصل إليه التركيز أو ترتيب القراءة.
- أزرار الإجراءات أزرار عادية بترتيب القراءة بعد المتن. ولا إدارة تركيز: فلا شيء يُركَّز عليه عند التركيب، ولا شيء يُستعاد عند فك التركيب، فالمضيف الذي يتنقّل أمرِيّاً ينبغي أن يفكّر أين يهبط التركيز في الصفحة التي يذهب إليها.
- الدوّارة التي ترسمها الحالتان العابرتان عنصر `div` بلا دور وبلا نص: فهي زخرفة، والإعلان يأتي من المنطقة الحيّة في جذر البطاقة. ولا حالة "مشغول" على البطاقة بينما إعادة التوجيه معلّقة.
- مؤقّت إعادة التوجيه غير مرئي للتقنيات المساعدة — فلا شيء يعلن "الانتقال خلال N ثانية". والمضيف الذي يريد ذلك ينبغي أن يرسم عدّاً تنازلياً خاصاً به كـ `description` ويُبقي `delayMs` متوافقاً معه.

## المكوّنات ذات الصلة

- [AuthScreen](./auth-screen.md) — الصدَف الذي تُبنى عليه هذه الشاشة.
- [AuthCard](./auth-card.md) — قواعد البطاقة نفسها لسطح فيه حقول.
- [Alert](./alert.md) — سطر الخطأ الذي يرسمه تسليم فاشل أو منتهٍ أو ممنوع لوصفه.
- [أوضاع تسجيل الدخول](./layer3/login-modes.md#sign-in-error-codes) — جدول رموز أخطاء RFC 6749 / OIDC و`oauthErrorText`.
- [Button](./button.md) — الزر الذي تصير إليه إجراءات `retry` / `back` المدمجة.
