---
title: Карточка показателя
icon: chart-column
component:
  layer: layer3
  group: page-scaffold
  order: 420
  vue: HkStatCard
  rust: StatCard
---

# StatCard Карточка показателя

`HkStatCard` — одна KPI-ячейка для административной сетки показателей: подпись, одно главное число и необязательная строка детали, обёрнутые в поверхность карточки, которую делят всё семейство. Это самая мелкая единица ряда приборной панели, поэтому она остаётся тихой — карточка `plain` заявляет своё состояние цветной точкой рядом с подписью и никогда не перекрашивает текст.

Четыре формы делят эту поверхность и различаются только подачей числа: `plain` (по умолчанию, текстом вперёд), `chip` (тонированный чип-значок рядом со значением и подписью), `ring` (одно кольцо использования со значением внутри) и `bar` (полоса прогресса в цвете тона под рядом «подпись + значение»). Обращайтесь к `plain` для счёта, к `ring` или `bar`, когда число — доля известного максимума, и к `chip`, когда ряд значков должен читаться с одного взгляда.

- Временной ряд — это диаграмма, а не ячейка показателя: `BarChart` / `TrendChart` рисуют форму данных, тогда как карточка показателя лишь заявляет одну цифру.
- Статусный свет без числа — `StatusPill`; карточка с заголовком, телом и подвалом — `SectionCard`.
- Форма Rust, `StatCard`, — тот же компонент: те же классы, та же таблица стилей, та же палитра тонов. Его документированные дельты перечислены в разделе «Дельты между двумя формами».

## Импорт

```tsx
import { HkStatCard, type StatTone, type StatVariant } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StatCard, StatTone, StatVariant
use hikari_components::prelude::*; // StatCardProps, MdiIcon, rsx!, VNode
```
`HkStatCard` — `defineComponent`, чей модуль ещё экспортирует помощник `statToneColor` и псевдонимы `StatTone` / `StatVariant`; barrel реэкспортирует компонент и под `HkStatCard`, и под устаревшим псевдонимом `HStatCard`, а два типа-псевдонима — как `StatTone` / `StatVariant`. Форма Rust — обычная функция, `StatCard(StatCardProps { … })`; `StatTone` и `StatVariant` живут в корне крейта и **не** в prelude, поэтому хост, называющий их, импортирует их из `hikari_components::*` (блок выше так и делает).

## Четыре формы

`variant` выбирает форму; больше о карточке ничего не меняется. `plain` рендерит ряд `.hk-stat-card-head` (подпись + точка), затем значение, затем подсказку. `chip` рендерит `.hk-stat-card-chip-body`, держащий необязательный чип-значок, стопку «значение + подпись» и необязательный слот `aside`. `ring` рендерит `HkGaugeRing`, зафиксированный на 104px с обводкой 7px и значением (плюс `unit`) по центру, затем ряд подписи, который может нести значок в 13px. `bar` рендерит ряд «подпись + значение» над `HkProgressBar` размера `xs`, шириной в один сегмент.

`tone` общий для всех четырёх и по умолчанию `muted`. Палитра экспортируется как `statToneColor(tone)`, чтобы соседний хром мог совпасть с карточкой точно, а не заново объявлять отображение; эквивалент в Rust — `StatTone::color()`, и шесть значений идентичны.

```hikari tsx
import { HkStatCard } from "@celestia-island/hikari";
import { Cpu, Server } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "460px" };

export default () => (
  <div style={frame}>
    <HkStatCard label="Hub health" value="2/2" tone="success" hint="entelecheia / arona" />
    <HkStatCard variant="chip" icon={Server} tone="info" label="Running" value={3} />
    <HkStatCard variant="ring" tone="success" pct={37.5} value="38%" unit="cores" icon={Cpu} label="Cores" hint="12 / 32 · monthly" />
    <HkStatCard variant="bar" tone="warning" pct={72} label="Storage" value="72%" hint="47 / 65 GB" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:460px",
        StatCard { label: "Hub health".to_string(), value: "2/2".to_string(), tone: StatTone::Success, hint: Some("entelecheia / arona".to_string()) }
        StatCard { variant: StatVariant::Chip, icon: Some(MdiIcon::Check), tone: StatTone::Info, label: "Running".to_string(), value: "3".to_string() }
        StatCard { variant: StatVariant::Ring, tone: StatTone::Success, pct: Some(37.5), value: "38%".to_string(), unit: Some("cores".to_string()), icon: Some(MdiIcon::Check), label: "Cores".to_string(), hint: Some("12 / 32 · monthly".to_string()) }
        StatCard { variant: StatVariant::Bar, tone: StatTone::Warning, pct: Some(72.0), label: "Storage".to_string(), value: "72%".to_string(), hint: Some("47 / 65 GB".to_string()) }
    }
}
```
Обе карточки — одни и те же четыре формы, но **значок — место, где две среды выполнения расходятся**: Vue принимает ссылку на компонент (`icon={Server}`, рендеримую в 16px на `chip` и 13px на `ring`), зеркало принимает типизированный `Option<MdiIcon>`. Два набора значков пересекаются мало — в упакованном наборе lucide нет глифа `server` или `hard-drive`, поэтому карточки Rust выше носят галочку там, где карточки TSX носят сервер и процессор. Выбирайте значок Rust из списка имён `MdiIcon` (каждое имя — строка Display, рисующая один глиф lucide), а не копируя имя lucide, использованное на стороне Vue.

## Значения, проценты и строка подсказки

`value` — `String | Number` на стороне Vue и простой `String` в зеркале; карточка никогда его не форматирует, поэтому хост, которому нужны разделители тысяч или единица, пишет их в строку. `pct` питает только `ring` и `bar` и **зажимается в 0–100** функцией `clampPct` (`stat_clamp_pct` в зеркале): `null` / `undefined` зажимается в 0, поэтому полоса без `pct` рендерит пустую дорожку, а не исчезает.

`hint` — строка детали под значением. Она рендерится как `.hk-stat-card-hint` и становится `title` элемента, с одним исключением, которое соблюдают обе стороны: на `chip` подсказка **не** несёт атрибута `title` (чтобы подсказка браузера не повторяла видимую строку), тогда как `ring` и `bar` добавляют собственный класс-модификатор детали (`hk-stat-card-ring-detail`, `hk-stat-card-bar-detail`). Отсутствующий `hint` не рендерит узла подсказки вовсе.

```hikari tsx
import { HkStatCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "340px" };

export default () => (
  <div style={frame}>
    <HkStatCard variant="bar" label="Memory" value="84%" pct={84} tone="error" hint="13.4 / 16 GB" />
    <HkStatCard variant="bar" label="Queue" value="0" pct={0} tone="muted" hint="idle" />
    <HkStatCard variant="bar" label="Disk" value="over" pct={140} tone="warning" hint="clamped to 100%" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:340px",
        StatCard { variant: StatVariant::Bar, label: "Memory".to_string(), value: "84%".to_string(), pct: Some(84.0), tone: StatTone::Error, hint: Some("13.4 / 16 GB".to_string()) }
        StatCard { variant: StatVariant::Bar, label: "Queue".to_string(), value: "0".to_string(), pct: Some(0.0), tone: StatTone::Muted, hint: Some("idle".to_string()) }
        StatCard { variant: StatVariant::Bar, label: "Disk".to_string(), value: "over".to_string(), pct: Some(140.0), tone: StatTone::Warning, hint: Some("clamped to 100%".to_string()) }
    }
}
```
Третья полоса — зажим, сделанный видимым: `pct: 140` рисует полную дорожку, ровно как `-5` нарисовал бы пустую. Заметьте, что `hint` здесь — *свободный текст*: он не выводится из `pct`, поэтому карточка, чья подсказка говорит «72%», а `pct` равен 40, рисует полосу 40%. Держите эти два в шаге на стороне хоста; карточка этого не сделает.

## Слоты, сквозная передача и кликабельная карточка

Три слота Vue украшают карточку, и зеркало принимает те же три как свойства `Option<Element>`: `aside` (только чип — замыкающий элемент рядом со стопкой значения, для бейджа уровня или дельты), `footer` (свободная строка под подсказкой, для любой формы) и `action` (угловой аффорданс, прижатый к замыкающему краю строки подсказки — правому нижнему углу карточки, обычно кнопка-значок). Слот `action` обёрнут в `.hk-stat-card-action`, чей обработчик щелчка вызывает `stopPropagation`, поэтому кнопка действия никогда не запускает щелчок кликабельной карточки дважды.

`clickable` превращает всю карточку в кнопку: корень `clickable` получает `role="button"` и `tabindex="0"`, щелчок порождает `click`, а Enter / Space на самой карточке порождает то же событие после `preventDefault`. Клавиатурные события, всплывающие от фокусируемого элемента **внутри** карточки, игнорируются (`e.target !== e.currentTarget`), поэтому кнопку в `aside` можно активировать, не проваливаясь при этом сквозь карточку.

```hikari tsx
import { HkStatCard, HkIconButton } from "@celestia-island/hikari";
import { MoreHorizontal } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "300px" };

export default () => (
  <div style={frame}>
    <HkStatCard
      label="Deploys today"
      value={17}
      tone="info"
      hint="last 12:04"
      clickable
      onClick={() => { void 0; }}
    >
      {{
        action: () => (
          <HkIconButton size={24} variant="ghost" aria-label="Customize card">
            {{ icon: () => <MoreHorizontal size={14} /> }}
          </HkIconButton>
        ),
        footer: () => <span>+3 vs. yesterday</span>,
      }}
    </HkStatCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:300px",
        StatCard {
            label: "Deploys today".to_string(),
            value: "17".to_string(),
            tone: StatTone::Info,
            hint: Some("last 12:04".to_string()),
            clickable: true,
            action: Some(rsx! {
                button { "⋯" }
            }),
            footer: Some(rsx! {
                span { "+3 vs. yesterday" }
            }),
        }
    }
}
```
Карточка Rust **рендерится с `role="button"`, `tabindex="0"` и без `aria-label`**, что является дефектом, а не выбором дизайна: доступное имя этой кнопки — любой текст, оказавшийся внутри карточки, поэтому скринридер объявляет подпись, значение и подсказку слитно и не заявляет, *что* карточка делает. У Vue тот же пробел — он тоже не ставит ни `aria-label`, ни `aria-labelledby`, — поэтому считайте «кликабельную карточку» элементом управления, которому имя должен дать хост, и см. раздел о доступности.

Две меньшие дельты на этой странице:

- `padding` пишет одно пользовательское свойство `--hk-pad` на карточку, чтобы общий внутренний отступ можно было переопределить для карточки (Vue: `none` / `xs` / `sm` / `md` / `lg`; незаданный сохраняет исторический отступ). У зеркала то же свойство, но его тип — `HkPad`, перечисление в `hikari_components::utils`, которое **не** реэкспортируется корнем крейта или prelude, поэтому `padding` зеркала достижим только для хоста, пишущего импорты уровня `let` или полагающегося на собственную копию типа.
- **[D]** слот `action` во Vue существует, только когда хост его передаёт; без `action` подсказка рендерится голой. Зеркало оборачивает подсказку в `.hk-stat-card-foot[data-has-action]`, только когда `action` — `Some`, и — в отличие от Vue — всё равно выдаёт обёртку foot, когда `action` есть, а `hint` нет. Поэтому два DOM совпадают всякий раз, когда оба слота заполнены или оба пусты, и различаются в этом одном граничном случае.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `variant` | `String as PropType<StatVariant>` | `"plain"` | — |
| `padding` | `String as PropType<HkPad>` | `undefined` | — |
| `label` | `String` | — | ✓ |
| `value` | `[String, Number]` | — | ✓ |
| `tone` | `String as PropType<StatTone>` | `"muted"` | — |
| `hint` | `String` | `undefined` | — |
| `clickable` | `Boolean` | `false` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `pct` | `Number` | `undefined` | — |
| `unit` | `String` | `undefined` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `click` | <code>MouseEvent &#124; KeyboardEvent</code> |

### Rust

**Свойства** — `StatCard`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `variant` | `StatVariant` | `StatVariant::Plain` | — |
| `padding` | `Option<HkPad>` | `None` | Shared container-padding override (`--hk-pad`). |
| `label` | `String` | `""` | — |
| `value` | `String` | `""` | The headline value (Vue: <code>string &#124; number</code>). |
| `tone` | `StatTone` | `StatTone::Muted` | — |
| `hint` | `Option<String>` | `None` | — |
| `clickable` | `bool` | `false` | Whole-card click (drill-through). |
| `icon` | `Option<MdiIcon>` | `None` | chip/ring: the leading glyph (Vue passes a component). |
| `pct` | `Option<f64>` | `None` | ring/bar: gauge percentage (clamped to 0–100). |
| `unit` | `Option<String>` | `None` | ring: the unit rendered inside the ring under the value. |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | Fired on a clickable card (click or Enter/Space). |
| `action` | `Option<Element>` | `None` | The `action` slot: a corner affordance in the hint row. |
| `footer` | `Option<Element>` | `None` | The `footer` slot: free-form row under the hint. |
| `aside` | `Option<Element>` | `None` | The `aside` slot (chip variant only). |

<!-- api:end -->

## Доступность

- Каждая карточка — **группа текста**, а не ориентир: подпись — `<span>`, значение — `<div>`, и уровня заголовка нигде нет. Поэтому сетка из десяти карточек не добавляет записей в оглавление; если сетка должна быть навигируемой как регион, хост оборачивает её в именованную `section`.
- Сигнал здоровья — цветная точка с `aria-hidden="true"` — тон (`success` / `warning` / `error` …) **не объявляется нигде**. Карточке, чей тон несёт смысл, нужен этот смысл в подписи или подсказке («Hub health — degraded»), иначе пользователь скринридера читает нейтральное «2/2».
- Значки чипа и кольца декоративны с обеих сторон (`aria-hidden="true"` на обёртке-span), поэтому значок никогда не является доступным именем чего-либо.
- `clickable` делает корень `role="button"` с `tabindex="0"`. Enter и Space активируют его, а клавиши, нажатые внутри вложенного фокусируемого элемента, оставляются этому элементу. **Ни одна реализация не называет кнопку**: на корне нет ни `aria-label`, ни `aria-labelledby`, ни `aria-describedby`, поэтому вычисленное имя — весь текст карточки склеенный. Если подпись и значение карточки не читаются как действие («Deploys today 17 last 12:04»), передайте `footer` или `hint`, дополняющий предложение, — библиотека не может исправить это изнутри.
- Обёртка слота `action` останавливает всплытие щелчка, но сама не является целью фокуса; кнопка, которую кладёт в неё хост, приносит своё имя, и эта кнопка — единственная часть кликабельной карточки, не являющаяся одновременно её активацией.
- `hint` ещё и служит `title`, поэтому достижим наведением указателя, но не фокусом клавиатуры — на `plain` / `ring` / `bar` тот же текст ещё и виден, что держит его доступным всем. На `chip` подсказка не несёт `title`; это намеренно и ничего не стоит, потому что текст на экране.

## Связанные компоненты

- [Tabs](./tabs.md) — полоса, которой обычно фильтруется сетка показателей; пилюльный хром, сочетающийся с этими ячейками в заголовке приборной панели.
