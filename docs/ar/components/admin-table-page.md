---
title: صفحة جدول الإدارة
icon: table-2
component:
  layer: layer3
  group: page-scaffold
  order: 390
  vue: HkAdminTablePage
  rust: AdminTablePage
---

# AdminTablePage صفحة جدول الإدارة

`HkAdminTablePage` هو سقالة صفحة الجدول من نوع CRUD التي تتدلّى منها كشوف الإدارة: [PageHeader](./page-header.md) مع زخرفة مرشّح اختيارية، ودوّارة تحميل، وتنبيه خطأ، وحالة فارغة، و[Table](./table.md)، مع تبادل حالات المتن الثلاث عبر تلاشٍ متقاطع، والكل ملفوف في رصيف تقدّم التمرير الخاص بالصفحة. وهو لا يشحن **أي ورقة أنماط** — فهو تركيب خالص، والكساء يأتي من المكوّنات الأساسية التي يرتّبها.

- استعمله حين تكون الصفحة "قائمة يمكنك الإنشاء فيها والتحرير والتنقّل بين صفحاتها". وكل ما لا تغطيه السقالة (أدوات المرشّح، وحوارات الإنشاء والتحرير، ورسّامات الخلايا) يصل كفتحات.
- ونموذج الخطأ هو الجزء الذي يستحق التعلّم: `error` هو الفشل **القاسي** ويحلّ محل الجدول؛ و`staleError` **شريط فوق صفوف ما زالت على الشاشة** بعد فشل إعادة تحميل، فلا يُخفي التحميل الفاشل بيانات كان المستخدم يملكها بالفعل. والاثنان متعارضان بالبناء.
- الشبكة القابلة للتحرير لا الصفحة هي [EditableTable](./editable-table.md)؛ والكشف الذي يُقرأ أفضل صفوفاً لا أعمدة هو [MasterDetail](./master-detail.md).

## الاستيراد

```tsx
import { HkAdminTablePage, type HTableColumn } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AdminTablePage, TableColumn, TableRow, TableReorder
use hikari_components::prelude::*; // AdminTablePageProps, rsx!, VNode
```

`HTableColumn` واجهة تعيش في `HkAdminTablePage.tsx` وهي جزء من البرميل؛ وجانب Rust يأخذ `TableColumn` / `TableRow` من الجدول المنظور نفسه. وداخل `rsx!` يجوز حذف كل خاصية إلا لا شيء — فزوج `rows` / `columns` فارغ يرسم الحالة الفارغة، وهي الشكل الموثّق لـ "لا بيانات بعد".

## شريط الترويسة والمرشّح وقراءة العدّ

يرسم `title` عنصر [PageHeader](./page-header.md) وتُمرَّر إليه `subtitle` و`icon` و`dense`. وحين يكون `title` فارغاً وفتحة `actions` مملوءة، تتحوّل الترويسة إلى صف إجراءات عارٍ محاذى لليمين، فالسقالة بلا ترويسة ما زال لها موضع لزر الإنشاء — والسقالة التي لا تملك أياً منهما لا ترسم أي شريط إطلاقاً.

و`countReadout` (افتراضها true) تضع قراءة "N in total" في الطرف **الأيمن** من صف إجراءات الترويسة، بعد إجراءات الصفحة الخاصة. وتفضّل `total` (عدّ الخادم خلف قائمة مقسّمة إلى صفحات) وتعود إلى عدد الصفوف المسلَّمة، وهي **مخفية عند الصفر** كي لا تومض قائمة جديدة "0 in total" بجانب حالتها الفارغة. والصفحات التي ترسم عدّها في موضع آخر تضبطها على `false`.

وفتحة `filter` تجلس بين الترويسة والمتن، داخل `div.hk-admin-table-page-filter` — وهو صنف مقيد بالمضيف لا صنف مكوّن، فيُنسّق المضيف مسافاته بنفسه.

```hikari tsx
import { HkAdminTablePage, HkSearchInput, type HTableColumn } from "@celestia-island/hikari";

const columns: HTableColumn[] = [
  { key: "name", title: "Model" },
  { key: "provider", title: "Provider" },
  { key: "quota", title: "Quota", align: "right" },
];

const rows = [
  { id: "opus", name: "opus", provider: "island", quota: "1.2M" },
  { id: "sonnet", name: "sonnet", provider: "island", quota: "3.4M" },
  { id: "haiku", name: "haiku", provider: "island", quota: "900k" },
];

export default () => (
  <HkAdminTablePage
    title="Models"
    subtitle="Registered and serving"
    columns={columns}
    rows={rows}
    total={128}
    v-slots={{
      actions: () => <button type="button">Create model</button>,
      filter: () => (
        <div style={{ display: "flex", gap: "8px", marginBottom: "12px" }}>
          <HkSearchInput placeholder="Filter by provider" />
        </div>
      ),
    }}
  />
);
```

```hikari rust
let columns = vec![
    TableColumn::new("name", "Model"),
    TableColumn::new("provider", "Provider"),
    TableColumn::new("quota", "Quota").align(ColumnAlign::Right),
];
let rows = vec![
    TableRow::new(vec!["opus", "island", "1.2M"]).key("opus"),
    TableRow::new(vec!["sonnet", "island", "3.4M"]).key("sonnet"),
    TableRow::new(vec!["haiku", "island", "900k"]).key("haiku"),
];
rsx! {
    AdminTablePage {
        title: "Models".to_string(),
        subtitle: Some("Registered and serving".to_string()),
        icon: None,
        dense: false,
        loading: false,
        error: None,
        stale_error: None,
        columns: columns,
        rows: rows,
        empty_title: String::new(),
        empty_description: None,
        draggable: false,
        manageable: false,
        actions: Some(rsx! { Button { variant: ButtonVariant::Primary, "Create model" } }),
        filter: Some(rsx! {
            div { style: "display:flex;gap:8px;margin-bottom:12px",
                SearchInput { placeholder: Some("Filter by provider".to_string()) }
            }
        }),
        body: None,
        empty_action: None,
        create_modal: None,
        edit_modal: None,
        on_reorder: None,
        on_manage: None,
    }
}
```

الشكل الـ Rust **لا يحوي `total`** ولا قراءة عدّ — فشريط ترويسته هو `PageHeader` المنظور زائد الإجراءات، وانتهى. والعدّ على المضيف أن يرسمه حين يُستخدم النظير.

## أجيال المتن الثلاثة وشريط التقادم

يختار المتن فرعاً من خمسة، ومفتاح التلاشي المتقاطع يدمجها في ثلاثة أجيال (`error` / `placeholder` / `content`) لأن الانتقال من دوّارة إلى فارغ وصول بيانات، لا تغيّر هوية فتحة يستحق أن يُحرَّك:

| الشرط | المرسوم | مفتاح التلاشي المتقاطع |
| --- | --- | --- |
| `error` مضبوط | `Alert` بالرسالة | `error` |
| `loading` و**لا** صفوف | `Spinner` موسّط | `placeholder` |
| لا صفوف | الحالة الفارغة (`emptyTitle` / `emptyDescription` / فتحة `empty-action`) | `placeholder` |
| فتحة `body` | مركّب المضيف داخل `div.hk-admin-table-page-body` | `content` |
| خلاف ذلك | `Card` (بلا حشو) يغلّف `Table` | `content` |

و`loading` لا تتولّى إلا ما دامت **لا صفوف**: فإعادة تحميل وبيانات على الشاشة تحتفظ بالجدول وتُظهر `staleError` فوقه بدل ذلك. وتلك القاعدة الوحيدة هي الفرق بين وحدة تحكّم تُفرَّغ عند كل استقصاء وأخرى تبقى مقروءة.

```hikari tsx
import { HkAdminTablePage, type HTableColumn } from "@celestia-island/hikari";

const columns: HTableColumn[] = [
  { key: "name", title: "Model" },
  { key: "provider", title: "Provider" },
];

const rows = [
  { id: "opus", name: "opus", provider: "island" },
  { id: "sonnet", name: "sonnet", provider: "island" },
];

export default () => (
  <div style={{ display: "grid", gap: "32px" }}>
    <HkAdminTablePage title="Loading, no rows yet" columns={columns} rows={[]} loading />
    <HkAdminTablePage
      title="Refresh failed, data still on screen"
      columns={columns}
      rows={rows}
      staleError="The last refresh failed; showing the previous result."
    />
    <HkAdminTablePage
      title="Hard failure"
      columns={columns}
      rows={rows}
      error="The roster could not be loaded."
    />
  </div>
);
```

```hikari rust
let columns = vec![
    TableColumn::new("name", "Model"),
    TableColumn::new("provider", "Provider"),
];
let rows = vec![
    TableRow::new(vec!["opus", "island"]).key("opus"),
    TableRow::new(vec!["sonnet", "island"]).key("sonnet"),
];
rsx! {
    div { style: "display:grid;gap:32px",
        AdminTablePage {
            title: "Loading, no rows yet".to_string(),
            subtitle: None,
            icon: None,
            dense: false,
            loading: true,
            error: None,
            stale_error: None,
            columns: columns.clone(),
            rows: Vec::new(),
            empty_title: String::new(),
            empty_description: None,
            draggable: false,
            manageable: false,
            actions: None,
            filter: None,
            body: None,
            empty_action: None,
            create_modal: None,
            edit_modal: None,
            on_reorder: None,
            on_manage: None,
        }
        AdminTablePage {
            title: "Refresh failed, data still on screen".to_string(),
            subtitle: None,
            icon: None,
            dense: false,
            loading: false,
            error: None,
            stale_error: Some("The last refresh failed; showing the previous result.".to_string()),
            columns: columns.clone(),
            rows: rows.clone(),
            empty_title: String::new(),
            empty_description: None,
            draggable: false,
            manageable: false,
            actions: None,
            filter: None,
            body: None,
            empty_action: None,
            create_modal: None,
            edit_modal: None,
            on_reorder: None,
            on_manage: None,
        }
        // `error` wins the whole body: the stale banner never renders
        // beside it, because its precondition (rows on screen) is exactly
        // what this branch removes.
        AdminTablePage {
            title: "Hard failure".to_string(),
            subtitle: None,
            icon: None,
            dense: false,
            loading: false,
            error: Some("The roster could not be loaded.".to_string()),
            stale_error: None,
            columns: columns,
            rows: rows,
            empty_title: String::new(),
            empty_description: None,
            draggable: false,
            manageable: false,
            actions: None,
            filter: None,
            body: None,
            empty_action: None,
            create_modal: None,
            edit_modal: None,
            on_reorder: None,
            on_manage: None,
        }
    }
}
```

## الصفوف والمفاتيح وإعادة الترتيب وعمود إجراءات الصف

`rowKey` (افتراضها `"id"`) تسمّي الحقل الذي يستخدمه الجدول كهوية للصف؛ والجدول المنظور لا يملك خاصية كهذه، لأن صف Rust يحمل مفتاحه بنفسه (`TableRow::key`). وتحت ذلك الفرق يمرّر الجانبان ثلاثة سلوكيات إلى الجدول:

- `draggable` يضيف عمود المقبض الأيسر ويُطلق `reorder(from, to)` — فهارس مسطّحة في `rows` — وتُعيد السقالة إطلاقها حرفياً.
- `manageable` يضيف عمود ⋯ اللاحق. ويقبل Vue قيمة منطقية **أو** دالة بوابة لكل صف (`HkRowManageGate`)؛ أما Rust فيأخذ قيمة منطقية والحكم لكل صف يسير على `TableRow::manage`، لأن خاصية دالة لا تصلح حقلاً لخصائص `PartialEq`. والحدث يختلف أيضاً: فيسلّم Vue `(row, opener)`، ويسلّم Rust مفتاح الصف المحسوم.
- فتحات `cell-<key>` تذهب إلى الجدول في Vue وحده. فالجدول المنظور يرسم **خلايا نصية**، فلا تملك صفحة Rust فتحات لكل خلية — وفتحة `body` هي منفذ الخروج لمركّب مخصّص.

### رصيف التقدّم

`progressDock` (افتراضها true) يركّب `HkScrollProgressDock` الخاص بالصفحة حول تلاشي المتن المتقاطع، فيسجّل الجدول نفسه عليه وتطفو الحبّة فوق مساحة العرض القابلة للتمرير. وهو يُحسَم **مرة واحدة** عند الإعداد مثل كل بوابات الرصيف: اضبطه ضبطاً ساكناً، ولا تقلبه إلا بإعادة تركيب. والنظير الـ Rust لا رصيف له إطلاقاً.

```hikari tsx
import { HkAdminTablePage, type HTableColumn } from "@celestia-island/hikari";
import { ref } from "vue";

const columns: HTableColumn[] = [
  { key: "name", title: "Queue" },
  { key: "lag", title: "Lag (s)", align: "right" },
];

const order = ref([
  { id: "ingest", name: "ingest", lag: 2 },
  { id: "render", name: "render", lag: 11 },
  { id: "export", name: "export", lag: 0 },
]);

export default () => (
  <HkAdminTablePage
    title="Queues"
    columns={columns}
    rows={order.value}
    draggable
    onReorder={(from: number, to: number) => {
      const next = [...(order.value ?? [])];
      const [moved] = next.splice(from, 1);
      if (moved) next.splice(to, 0, moved);
      order.value = next;
    }}
    v-slots={{
      "cell-lag": ({ value }: { value: unknown }) => (
        <span style={{ fontVariantNumeric: "tabular-nums" }}>{String(value)}</span>
      ),
    }}
  />
);
```

```hikari rust
let columns = vec![
    TableColumn::new("name", "Queue"),
    TableColumn::new("lag", "Lag (s)").align(ColumnAlign::Right),
];
let rows = vec![
    TableRow::new(vec!["ingest", "2"]).key("ingest"),
    TableRow::new(vec!["render", "11"]).key("render"),
    TableRow::new(vec!["export", "0"]).key("export"),
];
rsx! {
    AdminTablePage {
        title: "Queues".to_string(),
        subtitle: None,
        icon: None,
        dense: false,
        loading: false,
        error: None,
        stale_error: None,
        columns: columns,
        rows: rows,
        empty_title: String::new(),
        empty_description: None,
        draggable: true,
        manageable: true,
        actions: None,
        filter: None,
        body: None,
        empty_action: None,
        create_modal: None,
        edit_modal: None,
        on_reorder: None,
        on_manage: None,
    }
}
```

<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `title` | `String` | `""` | — |
| `subtitle` | `String` | `undefined` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `dense` | `Boolean` | `false` | — |
| `loading` | `Boolean` | `false` | — |
| `error` | <code>String as PropType&lt;string &#124; undefined&gt;</code> | `undefined` | — |
| `staleError` | <code>String as PropType&lt;string &#124; undefined&gt;</code> | `undefined` | — |
| `rows` | `Array as PropType<readonly HkTableRow[]>` | — | ✓ |
| `columns` | `Array as PropType<HTableColumn[]>` | — | ✓ |
| `rowKey` | `String` | `"id"` | — |
| `emptyTitle` | `String` | `""` | — |
| `emptyDescription` | <code>String as PropType&lt;string &#124; undefined&gt;</code> | `undefined` | — |
| `draggable` | `Boolean` | `false` | — |
| `manageable` | `[Boolean, Function] as PropType<HkRowManageGate>` | `false` | — |
| `total` | `Number` | `undefined` | — |
| `countReadout` | `Boolean` | `true` | — |
| `progressDock` | `Boolean` | `true` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `reorder` | `number, number` |
| `manage` | `Record<string, unknown>, HTMLElement` |

### Rust

**الخصائص** — `AdminTablePage`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `title` | `String` | `""` | The page title; empty hides the page header (see `AdminTablePageProps::actions`). |
| `subtitle` | `Option<String>` | `None` | Secondary line under the title (forwarded to `PageHeader`). |
| `icon` | `Option<Element>` | `None` | Leading glyph node inside `span.hk-page-header-icon` (Vue: the `icon` Component prop). |
| `dense` | `bool` | `false` | Compact page header (`hk-page-header-dense`). |
| `loading` | `bool` | `false` | A fetch is in flight. |
| `error` | `Option<String>` | `None` | The hard failure: replaces the table entirely. |
| `stale_error` | `Option<String>` | `None` | A refresh failed while rows are still on screen: a banner ABOVE them. |
| `rows` | `Vec<TableRow>` | `[]` | The rows (see the header delta: the mirrored table's positional shape). |
| `columns` | `Vec<TableColumn>` | `[]` | The columns. |
| `empty_title` | `String` | `""` | The empty state's heading; `""` falls back to the i18n default. |
| `empty_description` | `Option<String>` | `None` | The empty state's supporting copy. |
| `draggable` | `bool` | `false` | Left grip column with drag-to-reorder (forwarded to the table). |
| `manageable` | `bool` | `false` | Trailing row-actions column (the per-row verdict rides `TableRow::manage`). |
| `actions` | `Option<Element>` | `None` | Page header actions (e.g. a "Create" button). |
| `filter` | `Option<Element>` | `None` | Filter chrome (HkFilterBar) between the header and the table. |
| `body` | `Option<Element>` | `None` | Replaces the default table card wholesale (card-list rosters, multi-table compounds); the loading / error / empty generations still come from the scaffold. |
| `empty_action` | `Option<Element>` | `None` | Action inside the empty state (Retry, …). |
| `create_modal` | `Option<Element>` | `None` | Create dialog, rendered after the table. |
| `edit_modal` | `Option<Element>` | `None` | Edit dialog, rendered after the table. |
| `on_reorder` | `Option<EventHandler<TableReorder>>` | `None` | Fires with Vue's `reorder(from, to)` payload. |
| `on_manage` | `Option<EventHandler<String>>` | `None` | Fires with the resolved row key when a ⋯ trigger is pressed (Vue: `manage(row, opener)`). |

<!-- api:end -->

## إمكانية الوصول

- ترويسة الصفحة عنصر `h1` عبر [PageHeader](./page-header.md) المنظور/المُنشأ، فتمنح السقالة الصفحة عنواناً واحداً أعلى بالضبط — ولهذا توجد سقالة بلا عنوان لصف الإجراءات وحده لا كشكل افتراضي.
- تتزاوج أجيال المتن الثلاثة عبر التلاشي المتقاطع، ولا شيء منها منطقة حيّة: فالتحميل الذي ينتهي والتركيز في مكان آخر **لا يُعلَن**. والمضيف الذي يحتاج إلى إعلان الوصول يضع محتوى `role="status"` خاصاً به بجانبه.
- تُرسم تنبيهات الخطأ والتقادم عبر `HkAlert` / `Alert`؛ وهي تحمل نصاً مرئياً، وهي القناة التي تجعلها قابلة للوصول — فلا انتقال تركيز إلى الشريط.
- الحالة الفارغة (`HkEmptyState` بـ `boxed`) تحمل `emptyTitle` المحسومة (مع العودة إلى "No data" المترجم) زائد `emptyDescription`؛ وإجراء فتحة `empty-action` هو المخرج الوحيد منها، فامنحه زراً حقيقياً (إعادة المحاولة، إنشاء).
- الجدول نفسه هو [Table](./table.md): دلالات ترويسة الأعمدة، ومفاتيح الفرز بالنقر، ومشغّل إجراءات الصف كلها عقد ذلك المكوّن، والسقالة لا تضيفها ولا تتجاوزها.

## المكوّنات ذات الصلة

- [Table](./table.md) — الشبكة التي يغلّفها المتن الافتراضي، والموضع الذي يُنظر فيه إلى سلوك الأعمدة والتحديد والفرز.
