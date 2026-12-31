---
title: Дерево JSON
icon: braces
component:
  layer: layer2
  group: trees
  order: 20
  vue: HkJsonTree
  rust: JsonTree
---

# JsonTree Дерево JSON

`HkJsonTree` — это интерактивный **просмотрщик JSON**: дай ему сырую JSON-строку (`text`) или уже разобранный объект (`value`), и он рендерит разворачиваемое дерево полезной нагрузки — одну строку на ключ, значения, окрашенные по типу (`null` / `boolean` / `number` / `string`), с подсказкой о типе рядом, контейнеры, свёрнутые в одну обрезанную строку в закрытом виде и схлопывающиеся в бейдж `{n}` / `Array(n)` в открытом. Ввод не-контейнер рендерит **вообще ничего**, поэтому компонент можно кормить любым выводом инструмента без защиты.

- Общий вид вложенных строк — произвольные подписи, значки и статусы вместо JSON-полезной нагрузки — это [Tree](./tree.md); оба делят грамматику шеврона-переключателя и отступов дочерних элементов, но больше ничего.
- Дерево JSON по умолчанию **только для чтения** и намеренно *запрещает выделение текста* (см. "Копирование, выделение и движение"); полезную нагрузку извлекают через его аффорданс копирования.
- Режим `editable` во Vue (правка ключей/значений через меню) только для Vue; у зеркала нет пути редактирования — см. "Чего у зеркала нет".

## Импорт

```tsx
import { HkJsonTree, buildJsonTree, type HJsonNode } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // JsonTree, JsonValue, JsonNode
use hikari_components::prelude::*; // JsonTreeProps, rsx!, VNode
```

Форма Rust — обычная функция, `JsonTree(JsonTreeProps { … })`. В prelude только `JsonTreeProps`; `JsonValue` и `JsonNode` (и помощники парсера `json_*`) — из корня крейта. Барель Vue экспортирует компонент под **обеими** записями — `HkJsonTree` и псевдоним `HJsonTree` — плюс `buildJsonTree` и тип `HJsonNode`; компилируется любое имя.

## Кормление полезной нагрузкой

Vue читает `value` первым и откатывается к `text`; путь `text` запускает `JSON.parse` и оставляет только объекты и массивы, поэтому голый скаляр или синтаксическая ошибка рендерят ничего. `maxDepth` (по умолчанию 8) ограничивает, насколько глубоко дерево **строится** — более глубокие контейнеры всё равно рендерятся, но без дочерних элементов под ними.

Зеркало принимает `text` (разбирается внутри, только контейнеры) или предварительно разобранный `value`, который побеждает; оно реализует собственный читатель RFC 8259, потому что крейт не зависит от `serde_json`. Этот читатель принимает нестрогие записи, которые отвергает `JSON.parse` (`1.` и `+1`), сохраняет дублирующиеся ключи объекта в порядке источника, тогда как `JSON.parse` оставляет последнее значение и переносит целочисленные ключи вперёд, ошибается на переполнении вроде `1e999`, тогда как `JSON.parse` даёт `Infinity`, и ограничивает вложенность 128 уровнями.

```hikari tsx
import { HkJsonTree } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

const payload = {
  service: "edge-proxy",
  healthy: true,
  regions: ["fra", "nrt", "iad"],
  limits: { rps: 1200, burst: 60 },
};

export default () => (
  <div style={frame}>
    <HkJsonTree value={payload} />
  </div>
);
```

```hikari rust
let text = r#"{"service":"edge-proxy","healthy":true,"regions":["fra","nrt","iad"],"limits":{"rps":1200,"burst":60}}"#;
rsx! {
    div { style: "width:360px",
        JsonTree { text: text.to_string() }
    }
}
```

## Сворачивание: открытое множество и управляемый двойник в зеркале

Vue засевает множество раскрытия **корнем плюс его непосредственными контейнерами** и сбрасывает его всякий раз, когда дерево перестраивается (свежие id узлов); каждое последующее сворачивание — внутреннее состояние, и компонент о нём ничего не испускает — его единственный emit — `update:value`, который используется только путём редактирования.

Зеркало принимает множество как свойство `expanded`: `None` воспроизводит начальное множество Vue (`json_initial_expanded`), а переключение сообщается через `on_toggle` с id узла. Id нумеруются после рекурсии (постфиксный порядок) ровно так, как их нумерует Vue, поэтому хост, желающий предварительно свернуть конкретный узел, должен пройти `JsonNode.children`, а не угадывать индекс. **Длинная строка** (больше 72 символов, `JSON_STR_PREVIEW_LEN`) для целей сворачивания трактуется как контейнер: закрытая она показывает свои первые 72 символа и подсказку `string (n)`, открытая — по строке на каждую строку текста.

```hikari rust
let text = r#"{"regions":["fra","nrt","iad"],"limits":{"rps":1200,"burst":60},"note":"kept short"}"#;
rsx! {
    div { style: "display:grid;gap:16px",
        JsonTree { text: text.to_string(), aria_label: Some("Open to depth 2".to_string()) }
        JsonTree { text: text.to_string(), expanded: Some(Vec::new()), aria_label: Some("All folded".to_string()) }
    }
}
```

Два снимка выше — статичные кадры: форма Rust рисует переданное ей состояние сворачивания и ничего не запускает.

## Копирование, выделение и движение

Нажатие на строку-**лист** копирует полезную нагрузку во Vue и испускает `on_copy` с сырым JSON в зеркале (на цели wasm нет буфера обмена). Нажатие на строку-**родитель** вместо этого переключает и никогда не копирует — обработчик нажатия корня пропускает любой `.s-jt-row[data-parent]`. `selectable` включает для хоста выделение текста строк; без него таблица стилей запрещает выделение, чтобы клик, задуманный как переключение или копирование, не оставил позади наполовину выделенную полезную нагрузку, а перетаскивание выделения, начатое внутри дерева с включённым `selectable`, сохраняется, а не запускает свой обработчик.

Зеркало сохраняет состояние складывания, но не движение: шеврон в статическом зеркале поворачивается по нативному атрибуту `open` (div-группы Vue — по `data-open`), **сворачивание высоты только во Vue** (переход, измеряемый JS; у рендерера tairitsu нет механизма переходов), и Vue дополнительно оборачивает каждый узел в `.s-jt-group` в обоих состояниях, чтобы у его перехода сворачивания был стабильный дом. Сворачивание Vue ещё и уважает reduced motion и глобальный переключатель анимации, мгновенно перескакивая вместо анимации. Нативное переключение `<details>` лишь поворачивает шеврон и показывает или скрывает дочерние элементы: бейдж или сокращённое превью в summary остаются такими, какими были отрисованы изначально (код, переписывающий их, в зеркале не выполняется).

```hikari tsx
import { HkJsonTree } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px", display: "grid", gap: "16px" };

const payload = { ids: [10, 11, 12], note: "selectable" };

export default () => (
  <div style={frame}>
    <HkJsonTree value={payload} />
    <HkJsonTree value={payload} selectable ariaLabel="Selectable payload" />
  </div>
);
```

```hikari rust
let text = r#"{"ids":[10,11,12],"note":"selectable"}"#;
rsx! {
    div { style: "width:360px;display:grid;gap:16px",
        JsonTree { text: text.to_string() }
        JsonTree { text: text.to_string(), selectable: true, aria_label: Some("Selectable payload".to_string()) }
    }
}
```

## Чего у зеркала нет

- **Нет `editable`.** Правка через меню во Vue (`Editable` в таблице API) открывает контекстное меню на строку, превращает его во встроенный редактор и отдаёт каждую фиксацию обратно через `update:value`. У зеркала нет ни свойства, ни emit `update:value`: его единственные исходящие сигналы — `on_toggle` и `on_copy`.
- **Нет перехода.** На стороне Rust ничего не сворачивается во времени; рендерится конечное состояние.
- **Другая полезная нагрузка копирования для `value`.** Vue строкует `value` с отступом в два пробела (`JSON.stringify(value, null, 2)`); зеркало сериализует его **компактно** через `json_serialize`.
- **Другой хост рендера.** Корень сохраняет устаревший класс `s-tool-json-tree`, потому что хосты его таргетят, и ограничен максимальной высотой 320px с собственным оверлейным скроллером; зеркало компилирует ту же таблицу стилей, поэтому ограничение и полосы прокрутки совпадают.

```hikari tsx
import { HkJsonTree } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

const long = "a long value that is kept in one clipped line while the node is folded, and paged when it opens";

export default () => (
  <div style={frame}>
    <HkJsonTree value={{ label: long, count: 3 }} />
  </div>
);
```

```hikari rust
let long = "a long value that is kept in one clipped line while the node is folded, and paged when it opens";
let text = format!(r#"{{"label":"{long}","count":3}}"#);
rsx! {
    div { style: "width:360px",
        JsonTree { text }
    }
}
```

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `text` | `String` | `""` | — |
| `value` | `null` | `undefined` | — |
| `maxDepth` | `Number` | `8` | — |
| `ariaLabel` | `String` | `""` | — |
| `selectable` | `Boolean` | `false` | — |
| `editable` | `Boolean` | `false` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:value` | — |

### Rust

**Свойства** — `JsonTree`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `text` | `String` | `""` | Raw JSON text, parsed internally (containers only). |
| `value` | `Option<JsonValue>` | `None` | Pre-parsed value; takes precedence over `text` (Vue: `value`). |
| `max_depth` | `usize` | `JSON_TREE_MAX_DEPTH (8)` | Child depth to build (Vue default 8). |
| `expanded` | `Option<Vec<usize>>` | `None` | Controlled expansion set; `None` uses Vue's initial set. |
| `aria_label` | `Option<String>` | `None` | Accessible name for the tree role. |
| `selectable` | `bool` | `false` | Deliberate opt-in to row text selection (Vue `selectable`; the sheet denies selection by default). |
| `on_toggle` | `Option<EventHandler<usize>>` | `None` | A parent row was clicked (its node id). |
| `on_copy` | `Option<EventHandler<String>>` | `None` | A leaf row was clicked (the raw JSON text). |
| `class` | `String` | `""` | — |

<!-- api:end -->

## Доступность

- Корень — `role="tree"` и несёт `aria-label` из `ariaLabel` / `aria_label` — пустая строка не пишет атрибут ни в одной из форм, поэтому называй дерево всякий раз, когда на странице их больше одного.
- **Складываемые группы — нативные `<details>/<summary>`.** Их строки — `summary.s-jt-row` (листовые строки остаются `div.s-jt-row`), по-прежнему без `role="treeitem"` и без `aria-level`, поэтому объявляемая структура остаётся «деревом, содержащим простой текст»; скринридер получает текст ключ/значение, а положение и состояние складывания живут на группе. Открытое состояние семантично: атрибут `open` у `details` и повёрнутый шеврон, а форма Vue помечает открытые группы через `data-open`. Нативное складывание не переписывает текст summary — показанные бейдж или превью соответствуют состоянию на момент рендера.
- **Складываемые группы работают с клавиатуры сразу.** Контейнеры и группы длинных строк — это `summary.s-jt-row`: браузер нативно даёт фокус по Tab и складывание по Enter/Space; копирование на листовой строке остаётся доступным только указателем, у дерева по-прежнему нет `tabindex` и блуждающего курсора, и хосту, которому нужен построчный курсор, придётся водить `expanded` своими элементами управления.
- Аффорданс копирования — это нажатие на строку-лист без кнопки, подписи или объявления — пользователь скринридера до него не дотянется. Если копирование важно, поставь рядом с деревом настоящую кнопку и вызывай тот же путь в коде (`on_copy` в зеркале — шов для этого).
- Длинные строки и контейнеры **обрезаются намеренно** (`.s-jt-clamp` / `.s-jt-preview`): свёрнутый текст — не полное значение, поэтому никогда не считай видимое полезной нагрузкой.
- Выделение по умолчанию запрещено, что лишает значения и читателя, желающего скопировать фрагмент; `selectable` — намеренное включение, и оно ничего не меняет в том, что объявляют вспомогательные технологии.
- Цвет — единственный сигнал типа значения (`.s-jv-null` / `bool` / `num` / `str`), поэтому тип ещё и пишется простым текстом рядом со значением (`s-jt-type`), и это та часть, что выживает без таблицы стилей.

## Связанные компоненты

- [Tree](./tree.md) — общий вид вложенных строк с подписями, значками и статусами.
- [TreeNode](./tree-node.md) — устаревший узел, отзеркаленный на обеих половинах (`HkTreeNode` / `TreeNode`): один лист со своей разметкой стрелки / содержимого / подписи.
- `HkToolBlock` — панель вывода инструментов чата, которая потребляет этот просмотрщик для своих JSON-результатов.
- [Collapse](./collapse.md) — устаревшее анимированное сворачивание, если хост хочет переход высоты, которого у Rust-дерева JSON нет.
