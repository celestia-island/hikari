---
title: شاشة بداية
icon: rocket
component:
  layer: layer3
  group: onboarding-system
  order: 380
  vue: HkSplash
  rust: Splash
---

# Splash شاشة بداية

`HkSplash` هو شاشة العلامة الممتدة على منفذ العرض: شعار، وعنوان، وعنوان فرعي ووصف اختياريان، وشعار حالة، وصف إجراءات، ونطاق تذييل. وهي السطح الذي يعرضه منتج عندما يكون التطبيق نفسه هو الرسالة — إشعار صيانة، أو صفحة "coming soon"، أو شاشة بلا اتصال، أو إعلان إصدار.

- والمكوّن **تركيب ساكن**: فالورقة لا تحمل `@keyframes` ولا `transition` إطلاقاً، فلا شيء يتحرّك ولا شيء مخفي وراء خط زمني في JS. فما ترسمه هو ما تُظهره اللقطة.
- وشعار الحالة الجزء الوحيد من الحالة: فـ `status` إحدى `online` / `offline` / `loading` / `coming-soon` (`coming-soon` افتراضياً) وتناظر متغيّر شعار ثابت.
- وصفحة خطأ بمسار إعادة محاولة هي `HkErrorLanding`؛ وأداة سمة زخرفية هي [ThemeDecor](./theme-decor.md).

## الاستيراد

```tsx
import { HkSplash } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;
use hikari_components::prelude::*; // SplashProps, rsx!, VNode
use hikari_components::theme::{Splash, SplashStatus};
```

`Splash` في Rust يعيش في **`theme::`**، فالاسم العاري ليس في glob الـ crate. وقد تُرجمت الشجرة بأربع طرق لتثبيت ذلك:

| الكتابة | النتيجة |
| --- | --- |
| `rsx! { Splash { … } }` بglob الـ crate والـ prelude وحدهما | **يفشل** — `E0425: cannot find function, tuple struct or tuple variant \`Splash\` in this scope` |
| `rsx! { theme::Splash { … } }` | **يفشل** — `error: unexpected token` |
| `use hikari_components::theme::Splash;` ثم `rsx! { Splash { … } }` | **يترجم** |
| `use hikari_components::theme::splash::{Splash, SplashStatus};` ثم الوسم العاري | **يترجم** |

و`SplashProps` **موجودة** في الـ prelude (فبنى خصائص السمة يعاد تصديرها هناك)، فلا يحتاج إلى استيراد مسمّى إلا الدالة وتعداد الحالة.

## الشعار والعنوان والعنوان الفرعي وفتحة الوصف

`logo` عنوان صورة؛ و`title` العنوان و`alt` الشعار معاً. والعنوان العنصر الذي **يُرسم دائماً** — فمع إغفال `title` يرجع إلى فتحة `title`، وبعدم وجود أي منهما يكون `h1` فارغاً، ولهذا لشاشة استهلال بلا عنوان بنية عناوين صحيحة (وعنواناً فارغاً يُملأ).

و`subtitle` سطر واحد تحت العنوان. وما هو أطول ينتمي إلى فتحة `description`، التي تُرسم تحت العنوان الفرعي كمحتوى حرّ. و`logo` و`subtitle` و`title` تُفحص صدقها على **الجانبين**: فالسلسلة الفارغة لا ترسم شيئاً، فشاشة مدفوعة بالبيانات تستطيع تمرير `""` لـ "لا شعار" دون تفريع في المضيف.

```hikari tsx
import { HkSplash } from "@celestia-island/hikari";

export default () => (
  <HkSplash
    logo="/logos/hikari.webp"
    title="Hikari"
    subtitle="Console for the island"
    status="coming-soon"
    statusLabel="Preview"
    v-slots={{
      description: () => <p>The console is in preview. Everything you see is live, and nothing is final.</p>,
      actions: () => (
        <a href="#signup">Join the preview</a>
      ),
      footer: () => <span>Build 41 · 2026</span>,
    }}
  />
);
```

```hikari rust
use hikari_components::theme::splash::{Splash, SplashStatus};
rsx! {
    Splash {
        logo: Some("/logos/hikari.webp".to_string()),
        title: Some("Hikari".to_string()),
        subtitle: Some("Console for the island".to_string()),
        status: SplashStatus::ComingSoon,
        status_label: "Preview".to_string(),
        description: Some(rsx! {
            p { "The console is in preview. Everything you see is live, and nothing is final." }
        }),
        actions: Some(rsx! {
            Button { variant: ButtonVariant::Primary, "Join the preview" }
        }),
        footer: Some(rsx! { span { "Build 41 · 2026" } }),
    }
}
```

## شعار الحالة وقناتا التسمية

تختار `status` متغيّر الشعار عبر جدول ثابت: `online` ← success، و`offline` ← error، و`loading` ← warning، و`coming-soon` ← primary. وأي شيء غير معروف يهبط على primary أيضاً، لأن الجدول يُستشار بحارس `|| "primary"` — فخطأ مطبعي في سلسلة `status` في Vue يُظهر شعاراً أساسياً بدل أن يُطلق خطأً. وتعداد `SplashStatus` في Rust لا يحمل إلا الرموز الأربعة الحقيقية، فذلك الحارس يُجرَّب عبر `splash_badge_variant(raw)` لا عبر الخاصية.

و**النص المرئي** هو `statusLabel` عند ضبطها، والرمز الخام في غير ذلك (`online`، و`offline`، و`loading`، و`coming-soon`). وذلك هو الموضع الوحيد الذي تكون فيه الواجهة موجَّهة للمستخدم على الجانبين: فمنتج يعرض "coming-soon" بشرطة بدل "Coming soon" يعرض الرمز، لا خطأً.

و`statusLabel` على الجانبين؛ و`status` هي التعداد على جانب Rust (`SplashStatus::Offline`) واتحاد السلاسل على جانب Vue.

```hikari tsx
import { HkSplash } from "@celestia-island/hikari";

const statuses = ["online", "offline", "loading", "coming-soon"] as const;

export default () => (
  <div style={{ display: "grid", gap: "24px" }}>
    {statuses.map((status) => (
      <HkSplash key={status} title={`Status: ${status}`} status={status} />
    ))}
  </div>
);
```

```hikari rust
use hikari_components::theme::splash::{Splash, SplashStatus};
rsx! {
    div { style: "display:grid;gap:24px",
        Splash { title: Some("Status: online".to_string()), status: SplashStatus::Online }
        Splash { title: Some("Status: offline".to_string()), status: SplashStatus::Offline }
        Splash { title: Some("Status: loading".to_string()), status: SplashStatus::Loading }
        Splash { title: Some("Status: coming-soon".to_string()), status: SplashStatus::ComingSoon }
    }
}
```

كل واحدة من هذه الشاشات الأربع تطالب بمنفذ العرض كله، لأن الجذر تركيب صفحة بارتفاع كامل لا صندوق. فتكديس اثنتين في مثال واحد شكل للتوثيق وحده — ففي صفحة حقيقية توجد شاشة استهلال واحدة بالضبط.

## نطاق التذييل وبدائل العنوان

`footer` فتحة ترسم نطاق `<footer>` في أسفل التركيب، خارج `<main>` الموسَّط. وهو مكان رقم البناء، أو سطر قانوني، أو صف روابط — محتوى ينتمي إلى أثاث الصفحة لا إلى الرسالة. و`actions` صف داخل `<main>`، تحت شعار الحالة، ويأخذ أي عقدة: زراً، أو رابطاً، أو نموذجاً صغيراً.

و`title` (الخاصية) تغلب فتحة `title`. والفتحة موجودة ليستطيع المضيف رسم علامة نصية منسَّقة دون التخلي عن سلوك `alt` للخاصية على الشعار؛ وعندما تُضبط الخاصية تُتجاهل الفتحة كلياً، على الجانبين.

```hikari tsx
import { HkSplash } from "@celestia-island/hikari";

export default () => (
  <HkSplash
    subtitle="Scheduled maintenance ends at 04:00 UTC"
    status="loading"
    statusLabel="Maintenance"
    v-slots={{
      title: () => <span>Back in an hour</span>,
      actions: () => (
        <div style={{ display: "flex", gap: "8px" }}>
          <button type="button">Check status</button>
          <button type="button">Notify me</button>
        </div>
      ),
      footer: () => <span>hikari.island · status page</span>,
    }}
  />
);
```

```hikari rust
use hikari_components::theme::splash::{Splash, SplashStatus};
rsx! {
    Splash {
        subtitle: Some("Scheduled maintenance ends at 04:00 UTC".to_string()),
        status: SplashStatus::Loading,
        status_label: "Maintenance".to_string(),
        title_slot: Some(rsx! {
            span { "Back in an hour" }
        }),
        actions: Some(rsx! {
            div { style: "display:flex;gap:8px",
                Button { "Check status" }
                Button { "Notify me" }
            }
        }),
        footer: Some(rsx! { span { "hikari.island · status page" } }),
    }
}
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `logo` | `String` | `""` | — |
| `title` | `String` | `""` | — |
| `subtitle` | `String` | `""` | — |
| `status` | <code>String as PropType&lt;"online" &#124; "offline" &#124; "loading" &#124; "coming-soon"&gt;</code> | `"coming-soon"` | — |
| `statusLabel` | `String` | `""` | — |

### Rust

**الخصائص** — `Splash`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `logo` | `Option<String>` | `None` | Logo image source; `None`/empty skips the `img` entirely. |
| `title` | `Option<String>` | `None` | Heading text; wins over the `title` slot (Vue: <code>props.title &#124;&#124;</code>). |
| `subtitle` | `Option<String>` | `None` | Subtitle line; `None`/empty skips the `p`. |
| `status` | `SplashStatus` | `SplashStatus::ComingSoon` | — |
| `status_label` | `String` | `""` | Badge text override (Vue default `""` → falls back to the token). |
| `title_slot` | `Option<Element>` | `None` | Heading fallback (Vue: the `title` slot). |
| `description` | `Option<Element>` | `None` | Extra copy under the subtitle (Vue: the `description` slot). |
| `actions` | `Option<Element>` | `None` | Action row under the status badge (Vue: the `actions` slot). |
| `footer` | `Option<Element>` | `None` | Bottom band content (Vue: the `footer` slot). |

<!-- api:end -->

## إمكانية الوصول

- العنوان `h1` حقيقي وهو العنصر الموجود دائماً، فللصفحة دائماً عنوان أعلى — فارغ حين لا تُملأ `title` ولا الفتحة. فلا تتركه فارغاً في صفحة حقيقية أبداً.
- و`alt` الشعار هو العنوان، ويرجع إلى "Logo" المترجمة (`hikari::logo.fallbackAlt` / `components.hk.logo.fallbackAlt`) حين لا عنوان. وصورة شعار تكرّر نص `h1` المجاور تُعلَن مرتين؛ فمرّر عنواناً ودع alt يكرّره، أو اقبل التكرار — فالمكوّن لا يعلّم الصورة زخرفية.
- وشعار الحالة بصري: فمتغيّر الشعار يحمل اللون، والنص `statusLabel` أو الرمز الخام. ولا `role="status"` ولا منطقة حيّة، فلا يُعلَن تغيّر الحالة — فشاشة تنتقل من "loading" إلى "online" تحتاج المضيف لتحريك التركيز أو الإعلان.
- والتذييل يُرسم عنصر `<footer>`، وهو `contentinfo` فقط عندما تكون شاشة الاستهلال المستوى الأعلى للصفحة. ومتداخلاً في مقال أو قسم آخر يصير تذييلاً محصوراً.
- ولا شيء في التركيب يأخذ التركيز عند التركيب، وصف الإجراءات محتوى عادي: فضع فيه عنصر تحكم حقيقياً بدل الاعتماد على الشاشة نفسها لتكون قابلة للتنقّل بلوحة المفاتيح.

## المكوّنات ذات الصلة

- [ThemeDecor](./theme-decor.md) — للسمات التي تريد وضع أداة زخرفية في صفحة، بدل استبدال الصفحة برسالة.
