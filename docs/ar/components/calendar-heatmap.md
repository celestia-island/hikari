---
title: خريطة تقويم حرارية
icon: calendar-range
component:
  layer: layer3
  group: canvas-visualization
  order: 290
  vue: HkCalendarHeatmap
  rust: CalendarHeatmap
---

# CalendarHeatmap خريطة تقويم حرارية

`HkCalendarHeatmap` خريطة تقويم حرارية على طريقة GitHub: مربّع لكل يوم، ومسطرة أيام الأسبوع تبدأ بالاثنين، وعلامات أشهر، ونوعان من الخلايا المرمَّزة لا يتظاهران أبداً بأنهما بيانات. والكثافة تُشتق من القيمة ولا يختارها المستدعي: مستوى اليوم هو `ceil(value / max * 4)` مقيَّداً بـ `1…4`، واليوم الصفري أو السالب مستوى `0` — الغسيل الفارغ، وهو لون مختلف عن سلّم رمز الأساس الأصلي عمداً.

- استعمله حين يكون السؤال "كيف بدا هذا يوماً بيوم على مدى أسابيع أو أشهر" — الاستخدام، أو الإنفاق، أو الحوادث، أو تسجيلات الحضور. ويُطلب من المسلسلة أن تكون كثيفة (الأقدم → الأحدث، معبَّأة بالأصفار، شاملة اليوم)؛ فالمستدعي يملك الجلب، وهذا المكوّن يملك الشبكة.
- يرسم **امتدادات فحسب، فلا `<svg>` ولا canvas**، فكل خلية عنصر حقيقي يستطيع المضيف الاستعلام عنه أو تنسيقه.
- العدد الواحد كنسبة من الإجمالي هو [GaugeRing](./gauge-ring.md)؛ والمسلسلة على نافذة متدرّجة من الدقائق هي [TrendChart](./trend-chart.md).

## الاستيراد

```tsx
import { HkCalendarHeatmap, type HkCalendarHeatmapDay } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CalendarHeatmap, HeatmapDay
use hikari_components::prelude::*; // CalendarHeatmapProps, rsx!, VNode
```

الشكلان بيانات دخلاً وDOM خرجاً: اليوم هو `{ date, value }` على الجانبين، و`date` سلسلة ISO بالصيغة `YYYY-MM-DD`. وداخل `rsx!` يجوز حذف كل خاصية إلا لا شيء إطلاقاً — فـ `days` الفارغة ترسم الشبكة الفارغة بدل أن ترمي خطأ.

## المسلسلة الكثيفة والفراغات وسلّم الكثافة

`days` هي المسلسلة، و`first` هو تاريخ أول نشاط في الحساب (أو `null` لمن ليس له نشاط قط)، و*اليوم* يغلق النافذة — يوفّره شكل Vue ضمنياً، ويوفّره شكل Rust عبر خاصية `today`. وتُحشى الشبكة عودةً إلى أول اثنين وإلى الأحد، فالنافذة التي تبدأ في منتصف الشهر تسقط على شبكة تقويم كاملة. وتنقسم الخلايا إلى ثلاثة أنواع:

- **يوم** — قيمة حقيقية، مرسومة على سلّم المستويات.
- **فراغ سابق** — تاريخ أقدم من `first`: الحساب لم يكن موجوداً بعد.
- **فراغ لاحق** — تاريخ لاحق لـ `today`: النافذة لم تبلغه بعد.

### كيف تُرسم الأنواع الثلاثة

الفراغ خلية معتمة بـ `data-gap` و`aria-hidden="true"`؛ وعلى جانب Vue تكون كذلك هدف تحويم حين توجد فتحة `tooltip`، لأن "لا توجد بيانات لهذا التاريخ" جواب. أما التاريخ الذي أرسله الخادم فعلاً فهو **غير** معتم أبداً، حتى بعد `today` — فالمسلسلة التي تمتد على ساعة منحرفة تحتفظ ببياناتها.

يثبّت `max` سلّم الكثافة عبر النوافذ. وإذا تركته، اشتُق الحد الأقصى من `days`، أي أن شهراً هادئاً وشهراً مزدحماً يُرسمان على سلّمين مختلفين؛ وعلى المضيف الذي يبدّل النطاقات أن يمرّر الذروة كي تبقى الألوان قابلة للمقارنة.

```hikari tsx
import { HkCalendarHeatmap, type HkCalendarHeatmapDay } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const START = Date.UTC(2026, 0, 5); // Mon 2026-01-05
const frame: CSSProperties = { width: "780px" };

const days: HkCalendarHeatmapDay[] = [];
for (let i = 0; i < 12 * 7; i += 1) {
  const date = new Date(START + i * 86_400_000).toISOString().slice(0, 10);
  const weekday = new Date(START + i * 86_400_000).getUTCDay();
  const value = weekday === 0 || weekday === 6 ? 0 : ((i * 37) % 11) * 12;
  days.push({ date, value });
}

export default () => (
  <div style={frame}>
    <HkCalendarHeatmap days={days} first="2026-01-05" max={480} unit="calls" />
  </div>
);
```

```hikari rust
// Mon 2026-01-05 forward, one dense row per day (weekends zero-filled).
// Seven rows per Monday, weekends zero-filled. `heatmap_week` is the one
// helper both Rust examples share; it is plain date arithmetic on the ISO
// string, so a sample never needs a clock.
fn heatmap_week(monday: &str, week: usize) -> Vec<HeatmapDay> {
    let day_of_month = monday[8..10].parse::<usize>().unwrap_or(1);
    (0..7)
        .map(|offset| {
            let value = match offset {
                5 | 6 => 0.0,
                _ => (((week * 7 + offset) * 37) % 11) as f64 * 12.0,
            };
            HeatmapDay {
                date: format!("{}{:02}", &monday[..8], day_of_month + offset),
                value,
            }
        })
        .collect()
}

let starts = [
    "2026-01-05", "2026-01-12", "2026-01-19", "2026-01-26", "2026-02-02", "2026-02-09",
    "2026-02-16", "2026-02-23", "2026-03-02", "2026-03-09", "2026-03-16", "2026-03-23",
];
let days: Vec<HeatmapDay> = starts
    .iter()
    .enumerate()
    .flat_map(|(week, monday)| heatmap_week(monday, week))
    .collect();
rsx! {
    div { style: "width:780px",
        CalendarHeatmap {
            days,
            first: Some("2026-01-05".to_string()),
            max: Some(480.0),
            today: Some("2026-03-29".to_string()),
            unit: "calls".to_string(),
        }
    }
}
```

`today` خاصية على جانب Rust (فيستطيع المضيف واختباراته تثبيت الساعة) و**ليست خاصية إطلاقاً في Vue**، التي تقرأ التاريخ بتوقيت UTC في كل إعادة حساب — ورأس النظير يسجّل ذلك اختلافاً موثَّقاً. ولهذا لا تمرّر بطاقات TSX أعلاه شيئاً وتثبّت بطاقة Rust يوماً صريحاً. و`unit` لا يزيّن إلا عنوان الخلية ("March 4, 2026 · 120 calls")؛ ولا يُرسم في أي مكان آخر.

## المفتاح وشريط الأدوات والتمرير

صف الرأس مفتاح — "Less" والخمس العيّنات اللونية و"More" — إضافةً إلى ما يضعه المضيف في فتحة `toolbar` إلى يمينه. وتلك الفتحة هي موضع تبويبات النطاق: فالمكوّن نفسه لا يعرف مفهوم النطاق، ويرسم المسلسلة الكثيفة التي سُلّمت إليه بالضبط.

يمرّ الشريط أفقياً عبر شريط التمرير المتراكب الخاص بالمكتبة، لا شريطاً أصلياً أبداً، و**يُفتح على أحدث يوم** افتراضياً (`anchor="end"` هو افتراضي Vue الذي يدمجه هذا النظير)، لأن شبكة بعرض سنة كاملة تبدأ وإلا من الحافة المتقادمة الباهتة. ويعرض شكل Vue الخاصية `anchor` للعودة إلى `start`، ويعيد الإرساء في النهاية كلما تغيّرت `days`.

```hikari tsx
import { HkCalendarHeatmap, type HkCalendarHeatmapDay } from "@celestia-island/hikari";
import { ref } from "vue";

const START = Date.UTC(2026, 1, 2); // Mon 2026-02-02

function build(weeks: number): HkCalendarHeatmapDay[] {
  const out: HkCalendarHeatmapDay[] = [];
  for (let i = 0; i < weeks * 7; i += 1) {
    const date = new Date(START + i * 86_400_000).toISOString().slice(0, 10);
    out.push({ date, value: ((i * 13) % 9) * 4 });
  }
  return out;
}

const weeks = ref(26);
const series = build(26);

const tabs = [
  { label: "26 weeks", weeks: 26 },
  { label: "52 weeks", weeks: 52 },
];

export default () => (
  <div style={{ width: "700px" }}>
    <HkCalendarHeatmap
      days={series}
      first="2026-02-02"
      unit="requests"
      v-slots={{
        toolbar: () => (
          <div style={{ display: "flex", gap: "6px" }}>
            {tabs.map((tab) => (
              <button
                key={tab.label}
                type="button"
                onClick={() => { weeks.value = tab.weeks; }}
                aria-pressed={weeks.value === tab.weeks}
              >
                {tab.label}
              </button>
            ))}
          </div>
        ),
      }}
    />
  </div>
);
```

```hikari rust
fn heatmap_week(monday: &str, week: usize) -> Vec<HeatmapDay> {
    let day_of_month = monday[8..10].parse::<usize>().unwrap_or(1);
    (0..7)
        .map(|offset| HeatmapDay {
            date: format!("{}{:02}", &monday[..8], day_of_month + offset),
            value: (((week * 7 + offset) * 13) % 9) as f64 * 4.0,
        })
        .collect()
}

let days: Vec<HeatmapDay> = ["2026-02-02", "2026-02-09", "2026-02-16", "2026-02-23"]
    .iter()
    .enumerate()
    .flat_map(|(week, monday)| heatmap_week(monday, week))
    .collect();
rsx! {
    div { style: "width:700px",
        CalendarHeatmap {
            days,
            first: Some("2026-02-02".to_string()),
            today: Some("2026-08-01".to_string()),
            unit: "requests".to_string(),
            toolbar: Some(rsx! {
                div { style: "display:flex;gap:6px",
                    Button { size: ButtonSize::Sm, "26 weeks" }
                    Button { size: ButtonSize::Sm, "52 weeks" }
                }
            }),
        }
    }
}
```

شريط الأدوات فتحة عادية على الجانبين: يأخذ Rust عنصر `Element` مبنيّاً مسبقاً، وتأخذ Vue دالة تصيير. ولا يمنح أي من الشكلين الفتحة أي حالة — فمبدّل النطاق هو `ref` الخاص بالمضيف.

## تلميحات التحويم وما يحذفه النظير

تحدّد فتحة `tooltip` في Vue محتوى **منبثقة تحويم واحدة مشتركة منقولة** للشبكة كلها (حِملها `{ cell }`، وهو `CalendarCell` نفسه الذي ترسمه الشبكة). وذلك مهم على عرض سنة: فالمنبثقة الساذجة لكل خلية تركّب نحو 370 نسخة، فيملك المكوّن نسخة واحدة ويعيد إرساءها في كل إطار وهي مرئية. وبدون الفتحة يبقى السلوك الأقدم: خلايا اليوم تحتفظ بـ `title` الأصلية، وخلايا الفراغ لا تقول شيئاً.

نظير Rust **لا فتحة تلميح ولا وقت تشغيل منبثقات** — خلايا أيامه تحمل `title` المتاح نفسه (مبنياً من القالب نفسه، بأسماء CLDR التي توفّرها طبقة التواريخ في الحزمة)، وخلايا فراغه تبقى صامتة. وليس فيه خاصية `anchor` أيضاً: فالشريط يُفتح دائماً على أحدث يوم.

وفرقان آخران يجدر معرفتهما قبل النقل:

- **اللغة.** تُنسّق Vue عبر `Intl.DateTimeFormat` بمنطقة UTC صريحة؛ ويُنسّق Rust عبر `hikari_i18n` بـ `DateLocale` المدعوم بـ CLDR، المختار بخاصية `language` (`None` = لغة سياق i18n). وليس في Vue خاصية `language` — فهي تتبع سياقها الخاص.
- **ملخّص `aria-label`.** يبني كلا الجانبين "Daily usage across N weeks" من عائلة مفاتيح i18n نفسها (`components.hk.calendarHeatmap.*` / `hikari::calendarHeatmap.*`)، فتُعلن الشبكتان الجملة نفسها.

```hikari tsx
import { HkCalendarHeatmap, type HkCalendarHeatmapDay } from "@celestia-island/hikari";

const START = Date.UTC(2026, 3, 6); // Mon 2026-04-06

const days: HkCalendarHeatmapDay[] = Array.from({ length: 35 }, (_, i) => ({
  date: new Date(START + i * 86_400_000).toISOString().slice(0, 10),
  value: i % 5 === 0 ? 0 : (i % 7) * 3,
}));

const describe = (cell: { kind: string; date: string; value?: number }): string =>
  cell.kind === "day" ? `${cell.date}: ${cell.value ?? 0} builds` : `${cell.date}: no data`;

export default () => (
  <div style={{ width: "520px" }}>
    <HkCalendarHeatmap
      days={days}
      first="2026-04-06"
      unit="builds"
      v-slots={{
        tooltip: ({ cell }: { cell: { kind: string; date: string; value?: number } }) => (
          <span>{describe(cell)}</span>
        ),
      }}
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
| `days` | `Array as PropType<HkCalendarHeatmapDay[]>` | — | ✓ |
| `first` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `unit` | `String` | `""` | — |
| `max` | <code>Number as PropType&lt;number &#124; null&gt;</code> | `null` | — |
| `cellSize` | `Number` | `14` | — |
| `cellGap` | `Number` | `3` | — |
| `anchor` | <code>String as PropType&lt;"start" &#124; "end"&gt;</code> | `"end"` | — |

### Rust

**الخصائص** — `CalendarHeatmap`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `days` | `Vec<HeatmapDay>` | `[]` | The dense daily series, oldest → newest, inclusive of today. |
| `first` | `Option<String>` | `None` | The account's first activity date (Vue: `first`, null = never). |
| `unit` | `String` | `""` | The unit the legend/tooltip names ("" = unitless values). |
| `max` | `Option<f64>` | `None` | Peak day pinned across windows; `None` derives it from `days`. |
| `cell_size` | `f64` | `14.0` | Square-cell scale (Vue: `cellSize`, default 14). |
| `cell_gap` | `f64` | `3.0` | Gap between cells (Vue: `cellGap`, default 3). |
| `today` | `Option<String>` | `None` | The UTC "today" the window is clamped against (Vue calls `todayIso()`); `None` = the host's UTC today. |
| `language` | `Option<hikari_i18n::Language>` | `None` | The label locale; `None` = the i18n context's active language. |
| `toolbar` | `Option<Element>` | `None` | The `toolbar` slot, right of the legend (range tabs / controls). |

<!-- api:end -->

## إمكانية الوصول

- الشبكة `role="img"` بـ `aria-label` يسمّي النطاق ("Daily usage across N weeks")، ومسطرة أيام الأسبوع `aria-hidden`. فيحصل مستخدم قارئ الشاشة على جملة ملخّص واحدة لا على 370 خلية — فانشر الأرقام في موضع آخر حين تهم.
- خلايا الفراغ `aria-hidden="true"` على الجانبين، فتمييز "لا بيانات قبل وجود الحساب" بصري فقط؛ و`aria-hidden` نفسه يُخرجها من ترتيب القراءة كلياً.
- خلايا اليوم تحمل `title` لا `aria-label`: فنص التلميح يبلغ قارئ الشاشة وصفاً لا اسم الخلية، ولا يوجد دور يجعل خلية مفردة قابلة للمخاطبة.
- عناوين الخلايا المحلية في شكل Rust تأتي من القالب نفسه الذي في شكل Vue (`{date} · {n} {unit}` / `{date} · {n}`)، فالعنوان المقروء على جانب يقول الشيء نفسه الذي يقوله على الجانب الآخر.
- يُفتح الشريط على أحدث يوم؛ فيحلّ مستخدم لوحة المفاتيح في منطقة ممرَّرة أفقياً، فاحرص على إبقاء النطاق المهم بلوغه دون سحب.

## المكوّنات ذات الصلة

- [GaugeRing](./gauge-ring.md) — قراءة "النسبة من الإجمالي" نفسها لرقم واحد، حين تكون شبكة يوميّة تاريخاً أكثر مما تحتاجه الصفحة.
