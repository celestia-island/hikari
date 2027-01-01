---
title: شجرة
icon: list-tree
component:
  layer: layer2
  group: trees
  order: 10
  vue: HkTree
  rust: Tree
---

# Tree شجرة

`HkTree` هو عرض الصفوف المتداخلة في المكتبة: تسلّمه مصفوفة عقد (`{ id, label, children }` مع أربعة حقول رسم)، فيرسم `div.hk-tree-row` واحداً لكل عقدة مرئية، متكرّراً في العقد المفتوحة فقط. وكل صف قلبة سهم، وأيقونة بادئة اختيارية، وتسمية — أو، مع `tag` / `tagLabel`، حبّة منبَّرة بجانب تلك التسمية أو بدلاً منها. و**ورقة الأنماط نفسها** تُشحن على الجانبين (`HkTree.scss`، منسوخة في crate الخاص بـ Rust ومحروسة ضد الانحراف)، فيرسم الشكلان بالتطابق.

- والعقدة التي محتواها **JSON** — تُظهر كائناً أو مصفوفة بتلميحات النوع والنسخ بالنقر — هي [JsonTree](./json-tree.md)؛ وهذه الصفحة شجرة الصفوف العامة.
- وأسطح الشجرة القديمة ([TreeNode](./tree-node.md)، و[VirtualTree](./virtual-tree.md)، و[DragDropTree](./drag-drop-tree.md)) مكوّنات منفصلة بأنواع بياناتها، وكل واحدة منها تشحن الآن على **النصفين** كمرآة تكافؤ مع القديم (`HkTreeNode` / `TreeNode`، و`HkVirtualTree` / `VirtualTree`، و`HkDragDropTree` / `DragDropTree`) — موجود كي ترسم صفحة Rust وصفحة Vue الصفوف نفسها، لا ليكون خيار الأسطح الجديدة.
- وقواعد الصف هي التي يستخدمها [NavItem](./nav-item.md) لروابط الشريط الجانبي — خلية سهم، وخلية أيقونة بحجم يحدده `data-size` (14/16/18px)، وتسمية مقتطعة — لكن صف التنقّل يتنقّل وصف الشجرة يفتح.

## الاستيراد

```tsx
import { HkTree, type TreeNode, type TreeSize } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Tree, TreeItem, TreeSize, TreeSelectionState
use hikari_components::prelude::*; // TreeProps, rsx!, VNode, Icon, MdiIcon
```

شكل Rust دالة عادية، `Tree(TreeProps { … })`، وهو مكوّن **متحكَّم به**: فـ Vue تحفظ مجموعة الفتح في `ref<Set>` محلي، والنظير يأخذها كخاصية `expanded_keys` ويُبلِّغ بكل انتقال عبر `on_toggle`. و`TreeItem` (بيانات الصف) ومساعدات `tree_*` ينشرها جذر الـ crate وحده — وهي **ليست** في الـ prelude، فكتلة الاستيراد أعلاه تهمّ. وداخل `rsx!` يجوز حذف كل خاصية، بما في ذلك `nodes`؛ فشجرة فارغة ترسم الجذر ولا شيء غير ذلك.

## التمدّد والطيّ

في Vue مجموعة الفتح خاصة: فـ `expanded` هي `ref<Set<string>>` تُنشأ عند الإعداد، وضغط السهم يقلبها ويُطلق `toggle` بحمولة العقدة، ولا خاصية تستطيع قراءتها أو بذرها إلا `defaultExpandAll`، التي تبذر **كل أب** مرة — فالمشي يجري عند التركيب وعند كل تغيّر في `nodes`، لكن `ensureExpanded` تنسحب بمجرد أن تكون المجموعة غير فارغة (`if (expanded.value.size > 0) return;`). فاطوِ كل شيء يدوياً فيعيد تحديث `nodes` التالي تمديد الشجرة كلها؛ وغيّر المصفوفة في موضعها فلا تُطلق المراقبة إطلاقاً.

والنظير لا يستطيع حفظ تلك المجموعة أيضاً (فـ `use_signal` تخصّص إشارة جديدة في كل عرض)، فـ `expanded_keys` هي الحالة و`on_toggle` تسلّمك **معرّف** الصف المضغوط. والطيّ نفسه **أصلي** (W289): فالعقدة القابلة للفتح تُصيَّر `<details class="hk-tree-node" [open]>` والصف كله على `<summary class="hk-tree-row">` وأبناؤه في `div.hk-tree-children`، فأي مخرجات `render_to_html()` ساكنة — صفحات التوثيق ضمنها — تنطوي بلا وقت تشغيل، بلوحة المفاتيح أيضاً. و`onclick` الخاص بالـsummary يسير جنباً إلى جنب مع التبديل الأصلي ولا يوقفه أبداً: فمضيف وقت التشغيل ما زال يتلقى `on_select` + `on_active_change` للصف، وتحت `expand_on_click` طلب التبديل (أو `on_load` الكسول)، ويعيد تصيير إطاره المُتحكَّم به؛ والتضمين الساكن يسقط المعالج ويترك المتصفح يطوي. وفرق DOM مقصود واحد عن شجرة Vue بالحالات: أبناء العقدة المغلقة **دائماً في DOM** (فالـ`<details>` المغلق يخفيها أصلياً) — وهذا ما يجعل الصفحة الساكنة قابلة للطيّ. ولا نظير لـ `defaultExpandAll` في Vue في الخصائص — فمكوّن متحكَّم به لا يبذر نفسه — فاستدعِ `tree_expandable_keys(&nodes)` مرة ومرّر النتيجة كـ `expanded_keys`؛ وهي المشي نفسه بترتيب المستند الذي تشغّله Vue، وتضمّ أباً كسولاً لم يُحمَّل فيه شيء بعد.

```hikari tsx
import { HkTree } from "@celestia-island/hikari";
import { FileCode, FolderOpen, Package } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "280px" };

const nodes = [
  { id: "app", label: "App", icon: Package, children: [
    { id: "app-api", label: "API", icon: FileCode },
    { id: "app-worker", label: "Worker", icon: FolderOpen, children: [
      { id: "app-worker-jobs", label: "Jobs" },
    ] },
  ] },
  { id: "docs", label: "Docs", icon: FileCode },
];

export default () => (
  <div style={frame}>
    <HkTree nodes={nodes} defaultExpandAll />
  </div>
);
```

```hikari rust
let nodes = vec![
    TreeItem::new("app", "App").icon(MdiIcon::Package).children(vec![
        TreeItem::new("app-api", "API").icon(MdiIcon::FileEdit),
        TreeItem::new("app-worker", "Worker").icon(MdiIcon::Layers).children(vec![
            TreeItem::new("app-worker-jobs", "Jobs"),
        ]),
    ]),
    TreeItem::new("docs", "Docs").icon(MdiIcon::FileEdit),
];
// `defaultExpandAll` equivalent: every parent, in document order.
let open = tree_expandable_keys(&nodes);
rsx! {
    Tree { nodes, expanded_keys: open }
}
```

اللقطة أعلاه ساكنة: فشكل Rust يرسم الحالة المفتوحة التي تُسلَّم إليه ولا يشغّل أي *معالج*. ولأن الطيّ `<details>` أصلي، فالضغط على summary حاوية في المتصفح يفتحها فعلاً؛ والحالتان ما زالتا معروضتين إطارين ليرى القارئ الساكن الاثنين.

## سلوك النقر والتحديد

ضغطة الصف تُطلق `select` بحمولة العقدة؛ ومع `expandOnClick` **تقلب** أباً أيضاً، فالضغطة نفسها تختار وتفتح. وضغطة السهم منفصلة وتوقف الانتشار (فمعالج الصف لا يراها أبداً)، فضغطة السهم تقلب دون اختيار.

ويحفظ النظير الاسمين لكنه يغيّر الحمولة إلى **معرّف** الصف (`on_select` / `on_toggle`، وكلتاهما `EventHandler<String>`)، ويضيف حالة تحديد لا تملكها Vue: فـ Vue تُطلق فقط، ولا ترسم شيئاً ولا تحفظ مجموعة. و`selected_keys` خاصية متحكَّم بها، والصف المحدَّد يُبلِّغ بـ `data-selected` و`aria-selected="true"`، ويطوي الأب شجرته الفرعية عبر `tree_selection_state` إلى `data-selection="all|partial"`. والعلامتان خاملتان في الرسم — فليس في الورقة المعتمدة قاعدة صف محدَّد ولا مربّع اختيار — فلا ترميز مربّع اختيار على الصف؛ فخُذ الصنف الفرعي لترسم الحالة بنفسك.

```hikari tsx
import { HkTree } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "280px" };

const nodes = [
  { id: "app", label: "App", children: [
    { id: "app-api", label: "API" },
    { id: "app-worker", label: "Worker" },
  ] },
  { id: "docs", label: "Docs" },
];

export default () => (
  <div style={frame}>
    <HkTree nodes={nodes} expandOnClick />
  </div>
);
```

```hikari rust
let nodes = vec![
    TreeItem::new("app", "App").children(vec![
        TreeItem::new("app-api", "API"),
        TreeItem::new("app-worker", "Worker"),
    ]),
    TreeItem::new("docs", "Docs"),
];
rsx! {
    Tree {
        nodes,
        expand_on_click: true,
        expanded_keys: vec!["app".to_string()],
        selected_keys: vec!["app-api".to_string()],
    }
}
```

## الحالة والحبّات والأحجام

`status` رمز رسم حرّ الشكل يستقرّ على الصف كـ `data-status`؛ وتعرف الورقة ستة منه — `completed` (معتَّم، والتسمية مشطوبة)، و`failed` (نص خطر)، و`in_progress` / `running` (وزن متوسط)، و`warning` (نص تحذير)، و`muted` (معتَّم) — وأي سلسلة أخرى خاملة ببساطة. ويحوّل `tag` التسمية نفسها حبّةً، ويُبقي `tagLabel` التسمية العادية ويضع حبّة قبلها؛ وعند ضبط الاثنين يفوز `tagLabel`. و`size` هي `xs` / `sm` / `md` وقيمتها الافتراضية **`sm`** على الجانبين (ارتفاع الصف 22 / 28 / 34px، والتسمية 0.75 / 0.75 / 0.875rem).

وعلى جانب Rust تختلف الأنواع لا السلوك: فـ `icon` هو `MdiIcon` مرمَّز يُرسم عند `size: 13` في Vue بدل مكوّن، و`TreeItem` هو `Vec<TreeItem>` من الأبناء بدل مصفوفة اختيارية، وحقل `TreeNodeData::disabled` القديم ذهب — فـ Vue تعبّر عن "غير نشط" بـ `status`، التي ترسمها الورقة فعلاً.

```hikari tsx
import { HkTree } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "300px", display: "grid", gap: "16px" };

const nodes = [
  { id: "run", label: "Build", status: "running", tagLabel: "v2" },
  { id: "done", label: "Lint", status: "completed" },
  { id: "fail", label: "Tests", status: "failed" },
  { id: "note", label: "Draft", status: "muted", tag: true },
];

export default () => (
  <div style={frame}>
    <HkTree nodes={nodes} size="sm" />
    <HkTree nodes={nodes} size="md" />
  </div>
);
```

```hikari rust
let nodes = vec![
    TreeItem::new("run", "Build").status("running").tag_label("v2"),
    TreeItem::new("done", "Lint").status("completed"),
    TreeItem::new("fail", "Tests").status("failed"),
    TreeItem::new("note", "Draft").status("muted").tag(),
];
rsx! {
    div { style: "width:300px;display:grid;gap:16px",
        Tree { nodes: nodes.clone(), size: TreeSize::Sm }
        Tree { nodes, size: TreeSize::Md }
    }
}
```

## التفاعل: السهم والمؤشر الذي يضيفه النظير

لا دعم لوحة مفاتيح في Vue إطلاقاً: فجذر الشجرة لا يأخذ تركيزاً، والصفوف `div`s عادية، والطريق الوحيد لفتح عقدة سهمها. ويضيف النظير مؤشر الشجرة المعتاد على الجذر القابل للتركيز (`role="tree"`، و`tabindex="0"`، و`aria-activedescendant` يشير إلى معرّف الصف المسبوق ببادئة المضيف): فـ ArrowDown / ArrowUp تسيران القائمة المبسَّطة بلا التفاف، وArrowRight تفتح أباً مغلقاً وإلا خطت إلى أب مفتوح، وArrowLeft تُغلق أباً مفتوحاً وإلا خطت خارجاً إليه، وHome / End تقفزان إلى الطرفين، وEnter أو Space تختار. والحل يعيش في `tree_keydown_action` ويُبلَّغ به عبر `on_active_change`؛ و`id_prefix` تُبقي معرّفات الصفوف فريدة عندما تتشارك صفحةٌ أشجاراً عدة.

ونقرة الصف تُبلِّغ أيضاً بالصف النشط، فيتبع المؤشر المؤشرَ ولا يوصّل المضيف الاثنين منفصلين أبداً. وفي شكل Rust يسير هذان التبليغان نفسهما (`on_select` ثم `on_active_change`) على `onclick` الـsummary لصف الحاوية وعلى `onclick` الـ`div` للصف الطرفي؛ وتحت `expand_on_click` تطلب نقرة الحاوية إضافةً التبديل (`on_toggle`)، أو التحميل الكسول (`on_load`) لأب لم يُحمَّل فيه شيء بعد.

```hikari tsx
import { HkTree } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "8px", width: "280px" };
const logLine: CSSProperties = { fontFamily: "var(--font-mono)", fontSize: "12px" };

const nodes = [
  { id: "app", label: "App", children: [
    { id: "app-api", label: "API" },
    { id: "app-worker", label: "Worker", children: [{ id: "jobs", label: "Jobs" }] },
  ] },
  { id: "docs", label: "Docs" },
];

const log = ref("press a chevron");

export default () => (
  <div style={frame}>
    <div style={logLine}>{log.value}</div>
    <HkTree
      nodes={nodes}
      onToggle={(node: { id: string }) => { log.value = `toggle ${node.id}`; }}
      onSelect={(node: { id: string }) => { log.value = `select ${node.id}`; }}
    />
  </div>
);
```

شكل Rust تصريحي فقط — فاللقطة لا تُشغّل معالجاً — فالحالات نفسها تُبلغ بتمرير الخصائص التي كان المضيف سيحفظها. والطيّ الأصلي `<details>` هو التفاعل الوحيد الذي *تجيب* عليه لقطة ساكنة في المتصفح؛ وكل ما عداه (التحديد، التبديل المُتحكَّم به) يحتاج مضيف وقت تشغيل.

## التحميل الكسول والقائمة المرئية

التحميل الكسول امتداد في النظير: فـ Vue تتلقّى الشجرة كلها دائماً. والعقدة المبنية بـ `.expandable()` معلنة أباً لم يُحمَّل فيه شيء بعد، وترسم سهم الأب، و**طلب تمدّد** عليها يُطلق `on_load` مرة ما دام `lazy` مفعّلاً — وهو مُشغّل الجلب الوحيد. وتعلّم `loading_keys` الصفوف الجارية كـ `data-loading`، وهو خامل في الرسم (فلا مؤشر انشغال في الورقة). ولا شيء يُخصَّص أو يُحفظ داخل المكوّن: فالمضيف يملأ `children` ويُسقط المفتاح. و`tree_ancestor_path` تعطي أسلاف عقدة ليستطيع المضيف فتح السلسلة إليها؛ و`tree_subtree_keys` تعطي شجرة عقدة كاملة، وهي ما تستهلكه عملية طيّ التحديد.

```hikari rust
let nodes = vec![
    TreeItem::new("app", "App").children(vec![
        TreeItem::new("app-api", "API"),
        TreeItem::new("app-worker", "Worker").expandable(),
    ]),
    TreeItem::new("docs", "Docs"),
];
let loaded = vec![tree_subtree_keys(&nodes[0])];
rsx! {
    div { style: "display:grid;gap:16px",
        Tree {
            nodes: nodes.clone(),
            lazy: true,
            expanded_keys: vec!["app".to_string()],
            loading_keys: loaded[0].clone(),
        }
        Tree {
            nodes,
            lazy: true,
            expanded_keys: vec!["app".to_string()],
            loading_keys: loaded[0].clone(),
            id_prefix: "second-".to_string(),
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
| `nodes` | `Array as PropType<TreeNode[]>` | `() => []` | — |
| `size` | `String as PropType<TreeSize>` | `"sm"` | — |
| `defaultExpandAll` | `Boolean` | `false` | — |
| `indent` | `Number` | `16` | — |
| `expandOnClick` | `Boolean` | `false` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `select` | `TreeNode` |
| `toggle` | `TreeNode` |

### Rust

**الخصائص** — `Tree`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `nodes` | `Vec<TreeItem>` | `[]` | The roots (Vue: `nodes`, default `[]`). |
| `size` | `TreeSize` | `TreeSize::Sm` | Size step, carried as the root's `data-size`. |
| `indent` | `u32` | `16` | Indent step in px (Vue: `indent`, default 16). |
| `expand_on_click` | `bool` | `false` | A row click also toggles a parent (Vue: `expandOnClick`). |
| `expanded_keys` | `Vec<String>` | `[]` | Controlled open ids (Vue: the local `expanded` set). |
| `selected_keys` | `Vec<String>` | `[]` | Controlled selected ids (mirror extension — Vue emits `select` only). |
| `active_key` | `Option<String>` | `None` | The keyboard cursor's row (mirror extension). |
| `lazy` | `bool` | `false` | Lazy-load shell: an expansion request on an unloaded parent emits `TreeProps::on_load`. |
| `loading_keys` | `Vec<String>` | `[]` | Rows whose children the host is fetching (`data-loading`). |
| `id_prefix` | `String` | `""` | Prefix for the row ids (`id_prefix + item.id`), so several trees on one page keep `aria-activedescendant` unique. |
| `on_toggle` | `Option<EventHandler<String>>` | `None` | Fires with the toggled row id (Vue: the `toggle` emit, node payload). |
| `on_select` | `Option<EventHandler<String>>` | `None` | Fires with the selected row id (Vue: the `select` emit, node payload). |
| `on_active_change` | `Option<EventHandler<String>>` | `None` | Fires with the row id the cursor moved to (mirror extension). |
| `on_load` | `Option<EventHandler<String>>` | `None` | Fires with a lazy parent's id when its children should be fetched (mirror extension). |
| `class` | `String` | `""` | Appended to `div.hk-tree`. |

<!-- api:end -->

## إمكانية الوصول

- الجذر `role="tree"` بـ `tabindex="0"` وبلا اسم يمكن الوصول إليه خاص به — فلا خاصية `aria-label`، فتُعلَن الشجرة شجرة بلا اسم. فسمِّها من العنوان المحيط أو ضع التسمية في ترميز المضيف فوقها.
- وكل صف `role="treeitem"` بـ `aria-level`. وأبناء العقدة المفتوحة يعيشون في `div.hk-tree-children` **ملفوفين بـ `role="group"`** (شكل ARIA `treeitem > group > treeitem`)، فتحصل التقنيات المساعِدة على رقم المستوى وعلى حدّ مجموعة معلن معًا؛ وخطّ الإرشاد CSS زخرفية.
- وspan السهم بلا `aria-expanded` ولا تسمية في أي من الشكلين: فحالة الفتح سمة `data-open` ورمز مدوَّر، وهما بصريان فقط. **وفي Rust صف الحاوية `<summary aria-expanded>` أصلي**: قابل للتركيز، ينطوي بـ Enter / Space، ويُعلَن من دلالة عنصر `<details>` نفسه (فالتضمين الساكن لا يعيد مزامنة سمة `aria-expanded` عند طيّ المستخدم — والإعلان الأصلي للـdisclosure هو المرجع)، إضافةً إلى مؤشر الشجرة (ArrowRight / ArrowLeft). وفي Vue الصفوف `div`s عادية ولا مسار لوحة مفاتيح إطلاقاً — وهنا نظير Rust متقدّم على نصف Vue.
- وفي Vue لا شيء في الشجرة قابل للتركيز — فالجذر لا يأخذ محطة تبويب ولا صف عنصر تحكم — فشجرة Vue بالمؤشر وحده. وجذر النظير القابل للتركيز و`aria-activedescendant` والمؤشر هي المسار المتاح، و`aria-selected` / `data-selected` الحقائق المُعلَنة الوحيدة عن التحديد.
- وخلية الأيقونة رمز زخرفي بلا تسمية، وصف الحالة يُعلَن بنص تسميته وحده: فـ `completed` / `failed` / `muted` لا تصير كلمات أبداً، فالمضيف الذي يحتاج أن تُنطق الحالة عليه أن يضعها في التسمية أو في نص شقيق.

## المكوّنات ذات الصلة

- [JsonTree](./json-tree.md) — قواعد الصف نفسها مطبَّقة على حمولة JSON: حاويات، وتلميحات نوع، ونسخ بالنقر.
- [NavItem](./nav-item.md) — صف الشريط الجانبي، بفرعي الرابط والأكورديون بدل دلالات الشجرة.
- [TreeNode](./tree-node.md) — العقدة القديمة بأجزاء سهمها / محتواها / تسميتها، معكوسة على النصفين (`HkTreeNode` / `TreeNode`).
- [DragDropTree](./drag-drop-tree.md) — سطح إعادة الترتيب القديم، معكوس على النصفين (`HkDragDropTree` / `DragDropTree`)، عندما يجب نقل الصفوف فضلاً عن فتحها.
