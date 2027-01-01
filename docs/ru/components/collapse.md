---
title: Раскрываемая панель
icon: fold-vertical
component:
  layer: layer2
  group: trees
  order: 40
  vue: HkCollapse
  rust: Collapse
---

# Collapse

`HkCollapse` во Vue и `Collapse` в Rust — один компонент с двумя половинами: раскрывающийся элемент, который складывает блок содержимого хоста за кликабельный заголовок. Один вызов рендерит `div.hk-collapse` → `div.hk-collapse-header` (текстовый шеврон плюс содержимое) → `div.hk-collapse-content`, у которого `max-height` и `opacity` анимируются между `0` / `1000px` и `0` / `1`. Обе половины принимают одну и ту же поверхность из пяти полей (`expanded`, `duration`, `animated`, `class`, `onExpand` / `on_expand`) вокруг одного и того же дочернего содержимого, и обе делают с ним одни и те же две неожиданные вещи — дочерние элементы рендерятся дважды, а флаг открытия приватный. Это зеркало, существующее ради паритета с унаследованным компонентом: оно существует, чтобы страница на Rust и страница на Vue могли нарисовать одно и то же сворачивание, а не чтобы новые поверхности его выбирали.

- Раскрывающийся элемент, к которому стоит тянуться новой поверхности, — [HkExpansionPanel](./expansion-panel.md): настоящая кнопка в заголовке с `aria-expanded`, управляемое или начально заданное открытое состояние и анимация по `grid-template-rows`, которая никогда не обрезает.
- Сворачивание JSON-нагрузки — это [HkJsonTree](./json-tree.md), который владеет собственным раскрытием и сворачиванием построчно, а не выдаёт один сложенный блок.
- Дерево, чьи строки открываются по отдельности, — это [TreeNode](./tree-node.md): раскрытие на уровне строки из той же эпохи, со своей собственной стрелкой.


## Импорт

```tsx
import { HkCollapse } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Collapse, CollapseComponent
use hikari_components::prelude::*; // CollapseProps, rsx!, VNode, EventHandler
```

## Заголовок, шеврон и флаг открытия

В Vue заголовок — это `div`, чей инлайновый стиль делает его похожим на кликабельный (`cursor: pointer`, flex-строка, отступ 8px), а нажатие переключает внутренний сигнал открытия и затем сообщает **новое** значение через `onExpand`. В Rust сворачивание **нативное**: компонент рендерит `<details class="hk-collapse" open?>` с заголовком на `<summary class="hk-collapse-header">` (W289, то же решение, что и у JSON-дерева), поэтому любой хост, встраивающий статический вывод `render_to_html()` — включая страницы документации, — сворачивает его без рантайма, в том числе с клавиатуры. Собственный `onclick` summary работает рядом с нативным переключением и никогда его не останавливает: рантайм-хост по-прежнему получает `on_expand(!expanded)` и перерисовывает свой управляемый кадр, а статическое встраивание просто отбрасывает обработчик и позволяет браузеру свернуть. Шеврон — литеральный текст `"›"` в `span.hk-collapse-arrow`, повёрнутый на `0deg` в закрытом состоянии и на `90deg` в открытом (Vue: инлайновый transform на `duration`; Rust: правило листа `details[open]`).

Флаг открытия приватный в Vue (`ref(props.expanded)`, засевается один раз, обратно не читается) и нативный в Rust (`expanded` засевает атрибут `open`; браузер переключает его по нажатию пользователя, и после этого никто не читает prop обратно). Поэтому хост может задать начальное состояние, но не может закрыть группу снаружи, не может узнать, что сделал пользователь, иначе как через колбэк, и не может держать несколько групп синхронно. Родитель, которому нужен аккордеон, владеет состоянием и не использует этот компонент.

`animated: false` убирает строки перехода, но **не** различие между открытым и закрытым состоянием: высота и прозрачность всё равно переключаются, просто мгновенно.

```hikari tsx
import { HkCollapse } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkCollapse expanded>Deployment settings</HkCollapse>
    <HkCollapse>Worker pool</HkCollapse>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        Collapse { expanded: true, "Deployment settings" }
        Collapse { "Worker pool" }
    }
}
```

Обе группы — статичные кадры: `expanded: true` задаёт открытое состояние, а нажатие в снимке не выполняется. Снимок Rust, будучи нативным `<details>`, *действительно* сворачивается в браузере при нажатии на его summary — **в обе стороны** и из любого начального состояния: открытая группа закрывается, а закрытая по умолчанию открывается и показывает содержимое (закрытый вид задан в таблице стилей, а не замороженным инлайновым style, поэтому собственного переключателя браузера достаточно) — кадр остаётся кадром, пока читатель его не тронет.

## Дочерние элементы, дважды

`children` — слот по умолчанию во Vue — рендерится и в слот заголовка (`span.hk-collapse-header-content`), **и** в тело (`div.hk-collapse-inner`). С единственным текстовым дочерним элементом это случайно читается приемлемо: одни и те же слова появляются как заголовок и снова как тело. С любым структурированным содержимым блок дублируется — две копии каждого элемента управления, две копии каждого заголовка, два набора id — и заголовок растёт и уменьшается вместе с телом, поэтому закрытая группа объявляет текст собственного тела как свой заголовок.

Отдельного prop заголовка нет ни в одной половине, поэтому хост не может передать "здесь заголовок, а там тело". Зеркало сохраняет форму намеренно: изменение сделало бы `HkCollapse` другим компонентом, нежели `Collapse`, а паритет — это и есть смысл этой поверхности.

```hikari tsx
import { HkCollapse } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "420px" };
const rows: CSSProperties = { display: "grid", gap: "4px" };

export default () => (
  <div style={column}>
    <HkCollapse class="host-collapse" expanded>
      <div style={rows}>
        <span>Replicas</span>
        <span>3</span>
      </div>
    </HkCollapse>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        Collapse {
            expanded: true,
            class: "host-collapse".to_string(),
            div { style: "display:grid;gap:4px",
                span { "Replicas" }
                span { "3" }
            }
        }
    }
}
```

Карточка показывает дублирование наглядно: блок из двух строк появляется один раз как заголовок и один раз как тело.

## Тайминги, ограничение и две таблицы стилей

`max-height` — это канал анимации, и в открытом состоянии он жёстко задан как `1000px` в обеих половинах. Содержимое выше этого обрезается, а содержимое, заметно более короткое, большую часть перехода остаётся невидимым, потому что высота анимируется по всем `1000px`, тогда как видимую работу делает нарастание прозрачности. `duration` двигает вместе переход высоты, переход прозрачности и поворот шеврона; prop для сглаживания нет, обе половины жёстко задают `ease-in-out`.

Обе половины компилируют одну и ту же таблицу: `styles()` в Rust потребляет вендоренную копию `HkCollapse.scss` — ровно ту таблицу, которую импортирует половина на Vue, — поэтому внутренний отступ заголовка, размер шеврона и все остальные числа идентичны по построению. Устаревшая статическая таблица `styles/components/collapse.scss` раньше рисовала третью копию с другими числами (отступ `8px 12px`, заливка при наведении и нажатии, шеврон 16px); с этой проводкой она выведена из обращения. Ни в одной из таблиц нет правила для класса свёрнутого состояния — закрытый вид целиком получается из общего базового правила `.hk-collapse-content { opacity: 0 }` плюс инлайнового `max-height: 0`, поэтому два класса состояния несимметричны и только открытый что-либо меняет.

`class` попадает на внешний корень `hk-collapse`: Vue дописывает его, когда он не пуст, Rust вставляет его с литеральным пробелом даже когда он пуст, поэтому скину хоста в любом случае приходится добираться внутрь через селектор потомка.

```hikari tsx
import { HkCollapse } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkCollapse expanded>Default fold</HkCollapse>
    <HkCollapse expanded duration={600}>Slow fold</HkCollapse>
    <HkCollapse expanded animated={false}>No transition</HkCollapse>
    <HkCollapse expanded duration={0}>Instant fold</HkCollapse>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        Collapse { expanded: true, "Default fold" }
        Collapse { expanded: true, duration: 600, "Slow fold" }
        Collapse { expanded: true, animated: false, "No transition" }
        Collapse { expanded: true, duration: 0, "Instant fold" }
    }
}
```

`animated: false` и `duration: 0` выглядят одинаково в статичном кадре и ведут себя по-разному в браузере: первый полностью отбрасывает переход, второй анимирует через переход нулевой длины.

## Зеркало, а не новый раскрывающийся элемент

В библиотеке Vue когда-то был `HCollapse`, и его удалили: его таблица стилей и его анимация `max-height` никогда не дотягивали до планки, и баррель (`packages/vue/src/index.ts`) до сих пор несёт комментарий-надгробие об этом — вместе с решением, что старое написание не вернётся. Поэтому `HkCollapse` — не возрождение того компонента: это `Collapse` из Rust, зеркалённый поле за полем, поверхность, существующая ради паритета с унаследованным компонентом, **без псевдонима `HCollapse`**. Странице, которой нужен раскрывающийся элемент, стоит открыть [HkExpansionPanel](./expansion-panel.md): заголовок-`<button>` с `aria-expanded`, тело, которое анимируется на сеточной дорожке вместо угаданного `max-height`, слот действия в конце и строка подзаголовка.

Пример ставит их рядом. Обе — свёрнутые группы; только вторая объявляется, управляется с клавиатуры и безопасна с высоким содержимым.

```hikari tsx
import { HkCollapse, HkExpansionPanel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkCollapse expanded>Worker pool</HkCollapse>
    <HkExpansionPanel title="Worker pool" subtitle="Four workers, two spare" defaultOpen>
      <p style="margin:0">Scaling is capped at six workers per queue.</p>
    </HkExpansionPanel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        Collapse { expanded: true, "Worker pool" }
        ExpansionPanel {
            open: true,
            title: "Worker pool".to_string(),
            subtitle: Some("Four workers, two spare".to_string()),
            p { style: "margin:0", "Scaling is capped at six workers per queue." }
        }
    }
}
```

## Доступность

- **В Vue заголовок — это `div`**, не `<button>`: не фокусируем, без роли и вообще не управляется с клавиатуры — единственный способ свернуть группу это нажатие указателем. **В Rust заголовок — нативный `<summary>`**: фокусируем, управляется Enter / Space, и браузер объявляет открытое состояние из собственной семантики элемента `<details>` (у зеркала также есть `aria-expanded` на summary, засеянный из `expanded`; статическое встраивание не пересинхронизирует этот атрибут при пользовательском сворачивании — авторитетно нативное объявление disclosure).
- В Vue открытое состояние ничем не объявляется: нет ни `aria-expanded`, ни `aria-controls`. Шеврон — это текст `›` в простом span без метки, поэтому скринридер не может определить, какие группы открыты, и читает глиф как случайную пунктуацию. В Rust закрытый `<details>` нативно скрывает тело, поэтому дефект «закрытая группа всё равно объявляется / фокусируема, пока невидима» ниже — только в Vue.
- В Vue закрытое тело **не скрыто** из дерева доступности — только `max-height: 0` и `opacity: 0` — поэтому содержимое закрытой группы всё равно объявляется (дважды, из-за дублирования выше), а любой фокусируемый элемент управления внутри неё остаётся достижимым через Tab, хотя и невидим. Это дефект, а не компромисс. В Rust закрытый элемент `<details>` нативно скрывает своё содержимое, поэтому там этот дефект не возникает.
- Поскольку дочерние элементы рендерятся и в заголовке, закрытая группа объявляет текст своего тела как метку заголовка.
- `duration: 0` и `animated: false` ничего из этого не меняют: отсутствующий путь с клавиатуры — не вопрос таймингов.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `expanded` | `Boolean` | `false` | — |
| `duration` | `Number` | `200` | — |
| `animated` | `Boolean` | `true` | — |
| `class` | `String` | `""` | — |
| `onExpand` | `Function as PropType<(expanded: boolean) => void>` | `undefined` | — |

### Rust

**Свойства** — `Collapse`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `expanded` | `bool` | `false` | — |
| `duration` | `u64` | `200` | — |
| `animated` | `bool` | `true` | — |
| `class` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |
| `on_expand` | `Option<EventHandler<bool>>` | `None` | — |

<!-- api:end -->

## Связанные компоненты

- [HkExpansionPanel](./expansion-panel.md) — раскрывающийся элемент, который следует использовать новым поверхностям.
- [HkJsonTree](./json-tree.md) — поддерживаемый просмотрщик со сворачиванием, с настоящим корнем `role="tree"`.
- [TreeNode](./tree-node.md) — унаследованное раскрытие строки со своей стрелкой.
- [HkTree](./tree.md) — поддерживаемое дерево, которое владеет открытием и закрытием без отдельного компонента раскрытия.
- [HkSectionCard](./section-card.md) — секция с заголовком, которая не сворачивается.
