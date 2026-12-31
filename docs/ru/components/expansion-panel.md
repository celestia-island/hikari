---
title: Раскрывающаяся панель
icon: chevrons-down-up
component:
  layer: layer2
  group: menus-tabs
  order: 100
  vue: HkExpansionPanel
  rust: ExpansionPanel
---

# ExpansionPanel Раскрывающаяся панель

`HkExpansionPanel` — сворачиваемая секция: одна строка заголовка во всю ширину — заголовок, необязательный подзаголовок, необязательные действия в конце, шеврон — как единая кнопка с `aria-expanded`, над телом, которое раскрывается анимацией по технике `grid-template-rows: 0fr → 1fr`. Эта техника — причина, по которой тело может содержать что угодно без измерения: оно плавно сворачивается при любой высоте содержимого, никогда не обрезается посреди анимации и никогда не упирается в тупик, как это бывает с угаданным `max-height`.

- Используйте его для группы настроек или деталей, которые пользователь открывает по требованию внутри в остальном длинного столбца. Секция с заголовком и телом в виде карточки — это `HkSectionCard`; полоса вкладок, переключающая панели, — `HkAdaptiveTabs`.
- Слот действий — это место, где живёт «редактировать эту группу»: он рендерится в конце области заголовка, перед шевроном, и поглощает свои клики, поэтому встроенное действие никогда не переключает панель.
- Тело остаётся смонтированным, когда панель закрыта — таблица стилей сворачивает его в сеточную дорожку нулевой высоты и скрывает от проверки попаданий и фокуса — поэтому приведённые ниже снимки показывают закрытое состояние как настоящую панель, а не пустую оболочку.

## Импорт

```tsx
import { HkExpansionPanel } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ExpansionPanel
use hikari_components::prelude::*; // ExpansionPanelProps, rsx!, VNode, EventHandler
```

Форма в Rust — обычная функция, `ExpansionPanel(ExpansionPanelProps { … })`, а структура находится в прелюдии. У каждого поля есть значение по умолчанию, поэтому внутри `rsx!` любой prop можно опустить. Соответствие Vue прямое, кроме трёх переименований: `modelValue` — это `open`, слоты `#title` / `#subtitle` — это `title_slot` / `subtitle_slot` (`Some(rsx! { … })`), слот `#action` — это `action`, а слот по умолчанию — `children`.

Зеркало **только управляемое** — `open` плюс `on_open_change` — потому что в Rust-фреймворке нет состояния компонента на уровне экземпляра, поэтому у неуправляемого начального значения `defaultOpen` из Vue там нет аналога. Два события, которые отдаёт форма Vue (`update:modelValue`, затем `toggle`), складываются в единственный колбэк `on_open_change`, который срабатывает со значением, которое панель *примет* (`!open`), а не с тем, которое у неё есть. Само сворачивание **нативное** (W289): форма Rust рендерит `<details class="hk-expansion-panel" [open] [data-open] [data-disabled]>` с заголовком на `<summary class="hk-expansion-panel-header">`, поэтому статическое встраивание `render_to_html()` — включая страницы документации — сворачивается без рантайма, в том числе с клавиатуры. Собственный `onclick` summary работает рядом с нативным переключением и никогда его не останавливает: рантайм-хост по-прежнему получает `on_open_change(!open)` и перерисовывает свой управляемый кадр (что пересинхронизирует `open` / `data-open` / `aria-expanded`), а статическое встраивание отбрасывает обработчик и позволяет браузеру свернуть.

## Заголовок: заголовок, подзаголовок и действие

`title` — обычная строка, а i18n решает вызывающая сторона; `subtitle` — необязательная вторая строка под ним (счётчик, состояние, единица — "9 colors"). У обоих есть переопределения слотами (`#title` / `#subtitle` в Vue, `title_slot` / `subtitle_slot` в Rust), и слот имеет приоритет над prop.

Слот `#action` находится между текстом и шевроном. Его обёртка останавливает всплытие клика, поэтому кнопка, размещённая там, нажимается, не сворачивая панель — в Vue через `stopPropagation` в собственном `onClick` обёртки, в Rust тем же вызовом в `onclick` обёртки. Шеврон помечен `aria-hidden` и поворачивается на 180°, пока панель открыта; вращение только визуальное, потому что `aria-expanded` на заголовке уже передаёт состояние.

```hikari tsx
import { HkButton, HkExpansionPanel } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", width: "320px" };

export default {
  setup() {
    const expanded = ref(false);

    return () => (
      <div style={column}>
        <HkExpansionPanel
          title="Display"
          subtitle="9 colors"
          modelValue={expanded.value}
          onUpdate:modelValue={(open: boolean) => {
            expanded.value = open;
          }}
          v-slots={{
            action: () => (
              <span onClick={(event: Event) => event.stopPropagation()}>
                <HkButton variant="ghost" size="sm">
                  Reset
                </HkButton>
              </span>
            ),
          }}
        >
          <p style={{ margin: "0" }}>Brightness, contrast and the accent color live here.</p>
        </HkExpansionPanel>
      </div>
    );
  },
};
```

```hikari rust
let on_open_change = EventHandler::new(|_next: bool| {});

rsx! {
    div { style: "display:grid;gap:12px;width:320px",
        ExpansionPanel {
            title: "Display".to_string(),
            subtitle: Some("9 colors".to_string()),
            open: false,
            on_open_change: Some(on_open_change.clone()),
            action: Some(rsx! {
                button { "Reset" }
            }),
            p { style: "margin:0", "Brightness, contrast and the accent color live here." }
        }
    }
}
```

Снимок Rust останавливается на закрытом состоянии: заголовок рендерится, шеврон в состоянии покоя, а тело находится в DOM на дорожке нулевой высоты. Снимок никогда не выполняет *обработчик* — но поскольку сворачивание нативное `<details>`, нажатие на summary в браузере действительно открывает панель (тело идёт по той же дорожке `0fr → 1fr` через правило листа `details[open]`). Открытое состояние по-прежнему рендерится отдельным примером (следующий раздел), чтобы статический читатель видел оба кадра.

## Управляемое открытие: два состояния

В Vue у открытого состояния два источника. Передайте `modelValue`, и панель следит за ним: каждое изменение значения копируется во внутренний флаг открытия панели, и именно его рендерит заголовок. Опустите `modelValue` — и панель становится неуправляемой: `defaultOpen` однократно задаёт внутренний флаг открытия, а дальше его переключает заголовок.

Что делает нажатие, в обоих режимах одинаково, и в этом есть один шаг, о котором стоит знать: заголовок сначала переключает внутренний флаг открытия, а затем отдаёт `update:modelValue` и `toggle` с новым значением. Хост, который связывает `v-model` (или эти два prop), возвращает флаг в согласие, когда привязка записывает `modelValue`; хост, который слушает события, но никогда не записывает `modelValue`, всё равно получает панель, которая видимо открывается, потому что внутри компонента ничто не мешает внутреннему флагу открытия двигаться. Хост, который передаёт *константный* `modelValue`, никогда не записывает его обратно, поэтому внутренний флаг открытия двигается, а prop остаётся на месте. Наблюдатель (watcher) срабатывает только при изменении значения, а значит, видимое состояние может разойтись с prop, который, как вы думаете, вы контролируете. Привязывайте значение, а не литерал, как только панель должна следовать за хостом.

В Rust источник один — `open` — и внутреннего флага нет вовсе. Хост, который игнорирует `on_open_change`, получает панель, которая никогда не двигается, и именно поэтому зеркало — честная форма для случая «состояние живёт в хосте».

```hikari tsx
import { HkExpansionPanel } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", width: "320px" };

export default {
  setup() {
    const controlled = ref(true);

    return () => (
      <div style={column}>
        <HkExpansionPanel
          title="Controlled, open"
          modelValue={controlled.value}
          onUpdate:modelValue={(open: boolean) => {
            controlled.value = open;
          }}
        >
          <p style={{ margin: "0" }}>The host owns this flag.</p>
        </HkExpansionPanel>
        <HkExpansionPanel title="Uncontrolled, starts open" defaultOpen>
          <p style={{ margin: "0" }}>The panel owns this flag.</p>
        </HkExpansionPanel>
        <HkExpansionPanel title="Uncontrolled, starts closed">
          <p style={{ margin: "0" }}>Pressing the header folds it open.</p>
        </HkExpansionPanel>
      </div>
    );
  },
};
```

```hikari rust
let on_open_change = EventHandler::new(|_next: bool| {});

rsx! {
    div { style: "display:grid;gap:12px;width:320px",
        ExpansionPanel {
            title: "Controlled, open".to_string(),
            open: true,
            on_open_change: Some(on_open_change.clone()),
            p { style: "margin:0", "The host owns this flag." }
        }
        ExpansionPanel {
            title: "Controlled, open — same shape".to_string(),
            open: true,
            on_open_change: Some(on_open_change.clone()),
            p { style: "margin:0", "The mirror has no uncontrolled seed to demonstrate." }
        }
        ExpansionPanel {
            title: "Controlled, closed".to_string(),
            open: false,
            on_open_change: Some(on_open_change.clone()),
            p { style: "margin:0", "Pressing the header asks the host to open it." }
        }
    }
}
```

Блок Vue намеренно показывает все три формы, а блок Rust намеренно нет: `defaultOpen` и «панель владеет флагом» — это состояния, которых у зеркала нет, поэтому вторая панель Rust повторяет форму управляемого открытия с другим заголовком, а не притворяется неуправляемой панелью.

## Внутренний отступ тела и почему он не на обрезке

Внутренний отступ тела находится во внутренней обёртке (`hk-expansion-panel-content-inner`), а не на элементе, который обрезает сеточная дорожка. Это не косметика: сеточный элемент с внутренними отступами не может свернуться до нуля, поэтому его вертикальные отступы пережили бы дорожку `0fr` как остаточная полоса под заголовком каждой закрытой панели — та самая «странная полоса под свёрнутой карточкой», которую эта структура исправляет. Горизонтальный отступ совпадает с отступом заголовка (12px), поэтому текст тела выравнивается по заголовку, а сама обрезка остаётся без отступов.

Закрытое тело также переключается на `visibility: hidden`, когда анимация закрытия заканчивается, и именно это не даёт свёрнутой панели пропускать точки остановки фокуса и попадания указателя в содержимое, которого никто не видит. При `prefers-reduced-motion: reduce` шеврон, тело и содержимое полностью лишаются переходов, поэтому панель открывается и закрывается мгновенно, без анимации.

`disabled` затемняет всю панель до 55%, записывает `data-disabled` и ставит `aria-disabled` вместе с нативным `disabled` на заголовок — тело сохраняет то состояние, в котором находится, а нажатие игнорируется раньше, чем успевает что-либо отдать.

```hikari tsx
import { HkExpansionPanel } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", width: "320px" };
const hint: CSSProperties = { margin: "0", color: "#5b6472" };

export default {
  setup() {
    const open = ref(false);

    return () => (
      <div style={column}>
        <HkExpansionPanel title="Prose body" subtitle="padding belongs to the panel" modelValue={open.value} onUpdate:modelValue={(next: boolean) => { open.value = next; }}>
          <p style={hint}>Paragraphs, forms and tables all sit on the panel's own inset, so no consumer has to hand-pad a body.</p>
        </HkExpansionPanel>
        <HkExpansionPanel title="Advanced" modelValue={true} disabled>
          <p style={hint}>Disabled panels keep their state and cannot be folded.</p>
        </HkExpansionPanel>
      </div>
    );
  },
};
```

```hikari rust
let on_open_change = EventHandler::new(|_next: bool| {});

rsx! {
    div { style: "display:grid;gap:12px;width:320px",
        ExpansionPanel {
            title: "Prose body".to_string(),
            subtitle: Some("padding belongs to the panel".to_string()),
            open: true,
            on_open_change: Some(on_open_change.clone()),
            p { style: "margin:0;color:#5b6472", "Paragraphs, forms and tables all sit on the panel's own inset, so no consumer has to hand-pad a body." }
        }
        ExpansionPanel {
            title: "Advanced".to_string(),
            open: true,
            disabled: true,
            p { style: "margin:0;color:#5b6472", "Disabled panels keep their state and cannot be folded." }
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `undefined` | — |
| `defaultOpen` | `Boolean` | `false` | — |
| `title` | `String` | `""` | — |
| `subtitle` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:modelValue` | `boolean` |
| `toggle` | `boolean` |

### Rust

**Свойства** — `ExpansionPanel`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`; the uncontrolled seed is the host's job — see the header delta). |
| `title` | `String` | `""` | Header title (plain string; callers resolve i18n themselves, like Vue). |
| `subtitle` | `Option<String>` | `None` | Optional secondary header line. |
| `disabled` | `bool` | `false` | Disable the toggle (body stays in its current state). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the NEXT open state on a header press (Vue emits `update:modelValue` then `toggle`; the mirror folds both into one). |
| `title_slot` | `Option<Element>` | `None` | Title slot (wins over the `title` string, like Vue's slot precedence). |
| `subtitle_slot` | `Option<Element>` | `None` | Subtitle slot (wins over the `subtitle` string). |
| `action` | `Option<Element>` | `None` | Trailing action row; its clicks never toggle the panel. |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## Доступность

- Вся строка заголовка — один `<button type="button">`, поэтому заголовок, подзаголовок и любой слот действий нажимаются как единое целое: Enter или Space по строке переключает панель, а доступное имя строки — это её текстовое содержимое: сначала заголовок, затем подзаголовок.
- `aria-expanded` находится на заголовке и следует за состоянием в обеих формах (`"true"` / `"false"`); шеврон помечен `aria-hidden`, поэтому вращение — декорация, а состояние объявляется один раз из атрибута. В Rust заголовок — нативный `<summary>`, поэтому браузер *также* объявляет открытое состояние из собственной семантики элемента `<details>`; статическое встраивание не пересинхронизирует атрибут `aria-expanded` при пользовательском сворачивании (авторитетно нативное объявление disclosure), а рантайм-хост перерисовывается и пересинхронизирует его.
- Тело остаётся в DOM при закрытии и скрывается только средствами CSS (`grid-template-rows: 0fr` и `visibility: hidden` — на обрезке и на внутренней обёртке). Это не `display: none`, и оно не удаляется, поэтому содержимое может оказаться где-то между «пропущено» и «объявлено», в зависимости от того, как режим чтения обходит скрытые, но присутствующие блоки. Относитесь к закрытой панели как к визуально скрытой, а не как к отсутствующей: не полагайтесь на свёрнутость, чтобы удержать тело вне дерева доступности.
- `disabled` записывает и `aria-disabled="true"`, и нативный `disabled` на кнопку заголовка, что также выводит заголовок из порядка Tab — до отключённой панели нельзя добраться, это не ошибка, которую пользователь может попробовать спровоцировать. В Rust нет атрибута `disabled` для `<summary>`: зеркало пишет `aria-disabled="true"` и `data-disabled` на обёртке, выводит заголовок из порядка Tab через `tabindex="-1"` (summary, который нельзя сфокусировать, нельзя свернуть с Enter / Space — один `pointer-events: none` никогда не останавливал клавиатуру), а лист также блокирует указательные нажатия.
- Обёртка слота действий останавливает всплытие кликов, но не добавляет роль: интерактивный элемент управления внутри неё должен быть собственной настоящей кнопкой (как в `HkButton`), иначе для вспомогательных технологий он будет без имени, а с клавиатуры недостижим.
- Зеркало в Rust выдаёт те же маркеры отрисовки — `data-open` / `data-disabled` на обёртке, `aria-expanded` и атрибуты отключённого состояния на заголовке — потому что обе формы рендерят одну и ту же таблицу стилей; разница в том, что флаг приходит от хоста и что элемент — нативный `<details>/<summary>`, а не `<div>/<button>`.

## Связанные компоненты

- [MenuSection](./menu-section.md) — группа строк с подписью, для группировки внутри меню, а не для раскрытия тела.
- [MenuActionItem](./menu-action-item.md) — строки меню, которые часто содержит тело панели.
- [AdaptiveTabs](./adaptive-tabs.md) — полоса вкладок, которая переключает панели, а не складывает сворачиваемые в стопку.
- `HkSectionCard` — секция с заголовком и телом в виде карточки, когда ничего не сворачивается.
- `HkTabs` — полоса, которую `HkAdaptiveTabs` сворачивает на узких вьюпортах.
