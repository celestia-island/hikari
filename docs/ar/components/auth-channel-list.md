---
title: قائمة قنوات المصادقة
icon: rows-2
component:
  layer: layer3
  group: auth-identity
  order: 603
  vue: HkAuthChannelList
  parent: login-flow
---

# AuthChannelList قائمة قنوات المصادقة

`HkAuthChannelList` قائمة الوجهات في تدفّق الدخول: صف واحد لكل مزوّد هوية يمرّره المضيف — علامةً اختيارية واسم مكتوب وهدفاً.

- فاستخدمها حيث تُسمّى الوجهة بدل تخمينها: فالصف يذكر اسم القناة، بينما كانت المربعات الأيقونية الصغيرة التي حلّت مكانها تخفي ذلك الاسم خلف تلميح تحويم.
- وعقد عنصر التحكم هو عقد بقية طقم المصادقة — فالقائمة لا تخاطب خادماً أبداً. فالمضيف يحقن `methods` ويتولّى `select(key)`، أو يعطي صفاً `href` ويدع الصف يتنقّل بنفسه.
- وأجساد أبيها الأخرى [SignInCard](./sign-in-card.md) لبيانات الاعتماد و[MfaVerifyCard](./mfa-verify-card.md) للتصعيد.

## الاستيراد

```tsx
import { HkAuthChannelList, type HkAuthChannelListEntry } from "@celestia-island/hikari";
```

`HkAuthChannelList` في Vue وحدها: فـ `packages/components/src` لا يشحن نظيراً `AuthChannelList` ولا `pub fn AuthChannelList`، فجانب Rust من هذه الصفحة لا نظير له في هذه الموجة. والمدخل `{ key, label, icon?, disabled?, href? }`.

## الصفوف والأسماء والعلامات

يصير كل مدخل صفاً واحداً. والعلامة vnode جاهز اختياري — SVG لعلامة تجارية، أو `<img>`، أو أي شيء يرسمه المضيف — وهي `aria-hidden`، فأيقونة غائبة تترك الفتحة فارغة والتسمية ما زالت تحمل الصف. والتسمية هي الاسم المرئي والاسم الذي يمكن الوصول إليه للصف معاً.

والصف بلا `href` هو `<button type="button">`: فضغطه يُطلق `select(key)` وينتقل المضيف بنفسه. والصف بـ `href` عنصر `<a>` حقيقي، فالنقر الأوسط وCtrl-النقر والزواحف تعمل؛ و`select(key)` تُطلق أولاً — تزامنياً، قبل أن يتبع المتصفح الرابط — والتنقّل الافتراضي **غير** ممنوع.

```hikari tsx
import { HkAuthChannelList } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", width: "360px" };
const methods = [
  { key: "cloud", label: "Celestia Cloud", href: "https://example.com/oauth/cloud" },
  { key: "github", label: "GitHub", href: "https://example.com/oauth/github" },
  { key: "feishu", label: "Feishu", disabled: true },
];

export default () => (
  <div style={column}>
    <HkAuthChannelList methods={methods} />
  </div>
);
```

القائمة مظهر عادي بالقصد: صف مؤطَّر لكل قناة، مدفوع بالرموز وواعٍ بالنمط الداكن، بلا تأطير مربّع وبلا كشف بالتحويم. وقد حلّت محل المربعات الأيقونية الصغيرة كشكل أزرار وجهة تدفّق الدخول، لأن المربّع يخفي اسم القناة خلف تلميح والصف يذكره.

## الوجهات المعطَّلة

تأخذ `disabled` على مدخل الصف خارج الفعل دون إخراجه من الرؤية — فالنشر قد يريد إظهار أن Feishu موجود بينما ما زال يُوصَّل. فصف الزر المعطَّل يحمل سمة `disabled` الأصلية؛ أما صف *الرابط* المعطَّل فلا يستطيع (فالمرساة لا حالة تعطيل أصلية لها)، فيفقد `href` كلياً ويحفظ `aria-disabled="true"` فتبقى الحالة مُعلَنة. وفي الحالتين معالج الضغط خامل.

## صف واحد أم عدة

القائمة المكوّن نفسه في الشكلين، ولهذا لا تحتاج [LoginFlow](./login-flow.md) إلى قائمة ثانية. فقناة `sso` بمزوّد واحد تمرّر مدخلاً واحداً بالضبط — فيسمّي الصف الوجهة و`sso-click` يرسل المضيف لبناء رابط OAuth. وقناة متعددة المزوّدين تسقط كل مزوّد على مدخل و`provider-select` تحمل `(channel, provider)`.

```hikari tsx
import { HkAuthChannelList } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { width: "360px" };
const methods = [
  { key: "passkey", label: "Passkey", disabled: true },
  { key: "totp", label: "Authenticator app", disabled: true },
  { key: "recovery", label: "Recovery code" },
];

export default () => (
  <div style={column}>
    <HkAuthChannelList methods={methods} />
  </div>
);
```

## إمكانية الوصول

- الاسم الذي يمكن الوصول إليه لكل صف هو `label`، مضبوطاً `aria-label` على عنصر التحكم نفسه، فلا ينحرف النص المرئي عن الاسم المنطوق.
- وعلامة المزوّد ملفوفة في span `aria-hidden`: فرموز العلامة التجارية لا تُسهم في الاسم، والصف بلا علامة يُقرأ تماماً كالصف بعلامة.
- والصف عنصر تحكم أصلي — `<button type="button">` أو `<a href>` — فهو في ترتيب التبويب، ويُنشَّط بـ Enter وSpace (الزر) أو Enter (الرابط)، ويُفتح في تبويب جديد بإيماءات الرابط في المتصفح نفسه.
- والصف المعطَّل إما `disabled` أصلياً (زر) أو بلا `href` مع `aria-disabled="true"` (رابط)؛ في الشكلين الضغط خامل لكن الصف يبقى مقروءاً، فتُعلَن الحالة بدل أن يعني اختفاء الصف.
- والقائمة عمود عادي من عناصر تحكم لا `role="list"`: فلا دلالات قائمة تُعلَن، وهو صحيح هنا — فالصفوف بدائل لا تسلسل، ومستخدم قارئ الشاشة يتنقّل بينها فيسمع وجهة بعد وجهة.

## المكوّنات ذات الصلة

- [LoginFlow](./login-flow.md) — اللوحة التي ترسم هذه القائمة لكل قناة `sso`، بمزوّد واحد أو بعدة مزوّدين على السواء.

```hikari tsx
import { HkAuthChannelList } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", width: "360px" };

export default () => (
  <div style={column}>
    <HkAuthChannelList methods={[{ key: "org", label: "Continue to your organization" }]} />
    <HkAuthChannelList
      methods={[
        { key: "github", label: "GitHub" },
        { key: "qq", label: "QQ" },
      ]}
    />
  </div>
);
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `methods` | `Array as () => HkAuthChannelListEntry[]` | — | ✓ |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `select` | `string` |

<!-- api:end -->

**في Vue وحدها.** لا توأم في Rust لهذا المكوّن، فكل مثال في هذه الصفحة TSX وحده؛ ومضيف Rust يحتاج القائمة نفسها يبني صفوفه بنفسه ويربط إلى [SignInCard](./sign-in-card.md) و[MfaVerifyCard](./mfa-verify-card.md)، وهما نظيرا المصادقة الموجودان فعلاً.

