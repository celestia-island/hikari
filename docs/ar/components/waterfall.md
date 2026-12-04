---
title: Waterfall شلال
icon: gallery-vertical
component:
  layer: layer2
  group: scroll-layout
  order: 90
  vue: HkWaterfall
  rust: Waterfall
---

# Waterfall شلال

`HkWaterfall` هو العرض الأساسي لشلالات البطاقات المجمَّعة في نطاقات: تيار عناصر مجمَّع في أقسام مرتَّبة (نطاقات اليوم في عرض تقارير أو سجل)، وكل قسم موضوع في أعمدة مستقلة، وكل ذلك داخل منطقة تمرير واحدة يملكها المكوّن. وهو الأب الذي تتشاركه شلالات المحادثة — يملك الآلية (التجميع، والأعمدة، والنفذية، وتتبّع النطاق النشط) ولا يملك أي محتوى، فالمحتوى يأتي عبر الفتحات.

- ومجموعة بطاقات محدودة تعيش داخل سطح تمرير المضيف نفسه — متن حوار، أو قسم صفحة — ولا تحتاج إلا حشواً كثيفاً هي [HkMasonry](./masonry.md): فكرة الأعمدة نفسها، بلا ملكية تمرير وبلا افتراضية.
- والقائمة العمودية العادية بلا أعمدة `HkCardList`؛ والشلال لمحتوى تختلف بطاقاته في الارتفاع فيجب أن يُحشى لا أن يُطوَّق.
- وفتحات الميناء التي يمرّرها الشلال (`dockTop` / `dockBottom`) تنتمي إلى [HkScrollContainer](./scroll-container.md)؛ والميناء الذي يعوم فوق صفحة هو [HkDockBar](./dock-bar.md).

## الاستيراد

```tsx
import { HkWaterfall, type WaterfallBucket, type WaterfallCardSlotProps } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Waterfall, WaterfallBucket, WaterfallItem, WaterfallColumns, waterfall_group_buckets
use hikari_components::prelude::*; // rsx!, VNode
```

شكل Rust دالة عادية، `Waterfall(WaterfallProps { … })`. ويختلف الشكلان بنيوياً في أمر واحد: فـ Vue تأخذ تيار `items` مسطَّحاً مع نداء `bucketOf(item, index)` وتجمّعه بنفسها، بينما يأخذ نظير Rust الأقسام كبيانات (`buckets: Vec<WaterfallBucket>`) — فالمضيف الذي ما زال يحمل تياراً مسطَّحاً واحداً يجمّعه بـ `waterfall_group_buckets`، التي تقرأ حقل `bucket` لكل عنصر وتحفظ ترتيب أول ظهور كما تفعل خريطة Vue.

## النطاقات والأعمدة

تأتي الأقسام من `bucketOf`: تُستدعى بالعنصر وفهرسه في التيار **كله** (خلافاً لـ `itemKeyOf`)، وتحفظ المفاتيح ترتيب أول ظهورها. والمفتاح `null` أو `undefined` أو `""` يستقرّ في القسم غير المسمّى نفسه، وبلا `bucketOf` إطلاقاً تكون القائمة قسماً مسطَّحاً واحداً. ويحمل كل قسم مفتاحه على سمة `data-*` (الافتراضية `data-waterfall-bucket`) فيستطيع القفز مخاطبته.

و`columns` عدد أو `"auto"`؛ و`"auto"` تشتقّ العدد من العرض المقيس و`columnMinWidth`. وداخل القسم تُمسح العناصر **من الأقدم إلى الأحدث** ويُطرح كل منها في أقصر عمود حالياً، فالعنصر المضاف في المقدمة (الأحدث) آخر خطوة في المسح ولا يغيّر أي عنصر أقدم عموده. والقسم الذي بطاقاته أقل من الأعمدة يترك أعمدة "فارغة" تنطوي إلى عرض صفر بدل أن تأكل حصة من الصف.

```hikari tsx
import { HkWaterfall, HkCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

interface Report { id: string; day: string; title: string }

const reports: Report[] = [
  { id: "r3", day: "Today", title: "Nightly export" },
  { id: "r2", day: "Today", title: "Index rebuild" },
  { id: "r1", day: "Yesterday", title: "Backup" },
];

const frame: CSSProperties = { height: "320px", maxWidth: "520px" };

export default () => (
  <div style={frame}>
    <HkWaterfall
      items={reports}
      columns={2}
      bucketOf={(item) => (item as Report).day}
      itemKeyOf={(item) => (item as Report).id}
      ariaLabel="Reports"
      v-slots={{
        bucketHeader: ({ bucketKey }: { bucketKey: string }) => <h3>{bucketKey}</h3>,
        card: ({ item }: { item: unknown }) => (
          <HkCard title={(item as Report).title}>
            <p>Finished with no warnings.</p>
          </HkCard>
        ),
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:320px;max-width:520px",
        Waterfall {
            aria_label: Some("Reports".to_string()),
            columns: WaterfallColumns::Count(2),
            buckets: vec![
                WaterfallBucket {
                    key: "Today".to_string(),
                    header: Some(rsx! { h3 { "Today" } }),
                    items: vec![
                        WaterfallItem { key: "r2".to_string(), bucket: "Today".to_string(), content: rsx! { Card { title: Some("Index rebuild".to_string()), p { "Finished with no warnings." } } } },
                        WaterfallItem { key: "r3".to_string(), bucket: "Today".to_string(), content: rsx! { Card { title: Some("Nightly export".to_string()), p { "Finished with no warnings." } } } },
                    ],
                },
                WaterfallBucket {
                    key: "Yesterday".to_string(),
                    header: Some(rsx! { h3 { "Yesterday" } }),
                    items: vec![
                        WaterfallItem { key: "r1".to_string(), bucket: "Yesterday".to_string(), content: rsx! { Card { title: Some("Backup".to_string()), p { "Finished with no warnings." } } } },
                    ],
                },
            ],
        }
    }
}
```

في الشكلين يحمل القسم الثاني بطاقة واحدة على عمودين، فينطوي عموده الثاني بدل ترك شبح بنصف العرض بجانبه. وفي عيّنة Rust يظهر العمود `data-empty` الختامي في الترميز لهذا السبب بالضبط.

## الأعمدة التلقائية والسكة

مع `columns="auto"` يكون العدد `floor(width / columnMinWidth)`، ولا ينزل عن واحد؛ وتقرأ Vue ذلك العرض عبر `ResizeObserver` على جذرها، بينما يأخذه نظير Rust كخاصية `width` (والصفر "مجهول" ويعطي عموداً واحداً). وتُرسم فتحة `rail` فوق الممرّر كشقيقة — تستقبل النطاقات والمفتاح النشط ودالة `jumpToBucket` على جانب Vue، وفي نظير Rust تكون `Option<Element>` عادية يبنيها المضيف بالبيانات نفسها؛ والنظير لا يشحن `jumpToBucket` خاصة به — بل يترك آلية التمرير للمضيف ويصدّر دوال القرار الخالصة (`waterfall_active_bucket`، و`waterfall_back_top_visible`) بدلاً منها.

ويكشف شكل Vue أيضاً `jumpToBucket` و`backToTop` و`getScrollTop` و`refresh` والمرجعين الحيّين `activeBucket` / `backTopVisible`، ويُطلق `update:activeBucket` / `update:backTopVisible` ليركب زر العودة إلى الأعلى عند المستهلك مرور التمرير نفسه بدل إضافة مستمع خاص به.

```hikari tsx
import { HkWaterfall, HkCard, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "320px", maxWidth: "640px" };

function card(label: string) {
  return (
    <HkCard title={label}>
      <p>Two lines of summary.</p>
      <p>And a second paragraph.</p>
    </HkCard>
  );
}

export default () => (
  <div style={frame}>
    <HkWaterfall
      items={[{ id: "n1" }, { id: "n2" }, { id: "o1" }]}
      columns="auto"
      columnMinWidth={180}
      bucketOf={(item) => ((item as { id: string }).id.startsWith("n") ? "Newest" : "Older")}
      estimatedItemHeight={140}
      ariaLabel="Recent activity"
      v-slots={{
        bucketHeader: ({ bucketKey }: { bucketKey: string }) => <h3>{bucketKey}</h3>,
        rail: () => <div style={{ display: "flex", gap: "6px", paddingBottom: "8px" }}>
          <h3 style={{ margin: 0, fontSize: "12px" }}>Newest</h3>
          <HkButton size="sm" variant="ghost">Jump</HkButton>
        </div>,
        card: ({ item }: { item: unknown }) => card((item as { id: string }).id),
        overlay: () => <HkButton size="sm" variant="secondary">Back to top</HkButton>,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:320px;max-width:640px",
        Waterfall {
            aria_label: Some("Recent activity".to_string()),
            columns: WaterfallColumns::Auto,
            width: 640.0,
            column_min_width: 180.0,
            buckets: waterfall_group_buckets(&[
                WaterfallItem { key: "n1".to_string(), bucket: "Newest".to_string(), content: rsx! { Card { title: Some("n1".to_string()), p { "Two lines of summary." } } } },
                WaterfallItem { key: "n2".to_string(), bucket: "Newest".to_string(), content: rsx! { Card { title: Some("n2".to_string()), p { "Two lines of summary." } } } },
                WaterfallItem { key: "o1".to_string(), bucket: "Older".to_string(), content: rsx! { Card { title: Some("o1".to_string()), p { "Two lines of summary." } } } },
            ]),
            overlay: Some(rsx! { Button { size: ButtonSize::Sm, variant: ButtonVariant::Secondary, "Back to top" } }),
        }
    }
}
```

## الحالة الفارغة

تُرسم فتحة `empty` بدل الأقسام عندما لا توجد نطاقات إطلاقاً — مصفوفة `items` فارغة على جانب Vue، ومتجه `buckets` فارغ على جانب Rust. وتبقى منطقة التمرير والسكة والتراكب مركَّبة حولها، فلا يرمش زر العودة إلى الأعلى أو ميناء المحرر مع المحتوى.

```hikari tsx
import { HkWaterfall, HkEmptyState } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "220px", maxWidth: "480px" };

export default () => (
  <div style={frame}>
    <HkWaterfall
      items={[]}
      ariaLabel="Reports"
      v-slots={{ empty: () => <HkEmptyState title="No reports yet" description="Runs appear here as they finish." /> }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:220px;max-width:480px",
        Waterfall {
            aria_label: Some("Reports".to_string()),
            buckets: Vec::new(),
            empty: Some(rsx! { EmptyState { title: Some("No reports yet".to_string()), description: Some("Runs appear here as they finish.".to_string()) } }),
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
| `items` | `Array as PropType<readonly unknown[]>` | — | ✓ |
| `bucketOf` | <code>Function as PropType&lt;(item: unknown, index: number) =&gt; string &#124; null &#124; undefined&gt;</code> | `undefined` | — |
| `itemKeyOf` | `Function as PropType<(item: unknown, index: number) => string>` | `undefined` | — |
| `columns` | <code>[Number, String] as PropType&lt;number &#124; "auto"&gt;</code> | `1` | — |
| `columnMinWidth` | `Number` | `320` | — |
| `estimatedItemHeight` | `Number` | `120` | — |
| `estimatedItemHeightOf` | `Function as PropType<(item: unknown, index: number) => number>` | `undefined` | — |
| `overscanScreens` | `Number` | `1` | — |
| `animate` | `Boolean` | `true` | — |
| `activeBucket` | `String` | `undefined` | — |
| `activeThreshold` | `Number` | `24` | — |
| `backTopShow` | `Number` | `undefined` | — |
| `backTopHide` | `Number` | `undefined` | — |
| `sectionAttr` | `String` | `"data-waterfall-bucket"` | — |
| `ariaLabel` | `String` | `undefined` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `update:activeBucket` | — |
| `update:backTopVisible` | — |

### Rust

**الخصائص** — `Waterfall`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `buckets` | `Vec<WaterfallBucket>` | `[]` | The sections to render (Vue: `items` + `bucketOf`). |
| `columns` | `WaterfallColumns` | `WaterfallColumns::Count(1)` | Column count, or `Auto` from `width` / `column_min_width`. |
| `column_min_width` | `f64` | `WATERFALL_DEFAULT_COLUMN_MIN_WIDTH (320.0)` | Minimum column width (px) used by `Auto` (Vue: `columnMinWidth`). |
| `width` | `f64` | `0.0` | Container width in px for `Auto` (Vue measures it; 0 = unknown → one column). |
| `section_attr` | `String` | `WATERFALL_DEFAULT_SECTION_ATTR.to_string()` | The `data-*` attribute carrying each section's bucket key (Vue: `sectionAttr`); validated by `waterfall_section_attr`. |
| `aria_label` | `Option<String>` | `None` | Accessible label for the waterfall region (Vue: `ariaLabel`). |
| `rail` | `Option<Element>` | `None` | The `rail` slot, drawn behind the scroller (a timeline mirroring the buckets). |
| `overlay` | `Option<Element>` | `None` | The `overlay` slot (floating affordances such as a back-to-top FAB). |
| `empty` | `Option<Element>` | `None` | The `empty` slot, rendered instead of the sections when there are no buckets. |

<!-- api:end -->

## إمكانية الوصول

- تأخذ المنطقة اسمها من `ariaLabel` (`aria-label` على جذر الشلال)؛ وبلاها يكون الجذر `div` بلا اسم، فمرّر واحدة كلما كان الشلال منطقة متمايزة في الصفحة.
- وكل بطاقة محتوى فتحة المضيف، فترتيب القراءة هو ترتيب رسم الأعمدة — والوضع من الأقدم إلى الأحدث يعني أن ترتيب DOM يتبع الأعمدة لا تيار العناصر؛ والبطاقة التي يجب بلوغها بترتيب التيار ينبغي أن تحمل عنوانها.
- والنفذية في Vue تُبقي الشاشات القريبة من منفذ العرض مركَّبة وحدها (`overscanScreens`)؛ ونظير Rust بلا نفذية ويركّب كل بطاقة، فقسم طويل جداً يكلّف DOM كاملاً على ذلك الجانب.
- والقفزات البرمجية تقرأ `prefers-reduced-motion` على جانب Vue وترجع إلى تمرير فوري؛ ويصدّر نظير Rust دوال القرار الخالصة لمضيف يملك عنصر تمريره بنفسه.

## المكوّنات ذات الصلة

- [Masonry](./masonry.md) — حشو مقيس بلا افتراضية لمجموعات بطاقات محدودة داخل سطح تمرير المضيف.
- [Card](./card.md) — البطاقة المعتادة داخل فتحة `card`.
- `CardList` — قائمة البطاقات العادية بعمود واحد.
- [ScrollContainer](./scroll-container.md) — مضيف التمرير الذي يمرّر الشلال فتحات مينائه.
