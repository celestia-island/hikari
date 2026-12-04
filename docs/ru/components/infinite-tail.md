---
title: InfiniteTail Хвост бесконечного списка
icon: infinity
component:
  layer: layer2
  group: tables-lists
  order: 70
  vue: HkInfiniteTail
  rust: InfiniteTail
---

# InfiniteTail Хвост бесконечного списка

`HkInfiniteTail` — это DOM-половина каркаса бесконечного списка: то, что монтируют сразу после тела списка (внутри любого вьюпорта прокрутки, которым уже владеет твоя страница — он никогда его не создаёт), чтобы у списка был низ, говорящий либо «следующее окно уже в пути», либо «есть ещё, прокрути», либо «это было всё». Он рендерит один из четырёх аффордансов, выбираемых состоянием и режимом: строки-заглушки скелетона, невидимый часовой, который страница может наблюдать, явную кнопку загрузки ещё или конечную заметку со счётчиком.

- Этот компонент — только хвост. Конечный автомат страницы — какое окно в полёте, исчерпан ли проход, как повторяется сбой — твой. Контракт компонента в том, что ты выводишь `state` из своих флагов ровно по правилу, документированному ниже.
- Полоса, которой он делегирует в ручном режиме и в конечном состоянии, — это [LoadMore](./load-more.md): кнопка, морфинг спиннера, счётчик `shown / total` и финальное предложение все принадлежат тому компоненту. Эта страница описывает конечный автомат вокруг него; та страница описывает оформление внутри него.
- Строки-заглушки — это [SkeletonList](./skeleton-list.md), построенный из атома [Skeleton](./skeleton.md). Подгони `skeletonItemHeight` под настоящую высоту строки, иначе список прыгнет, когда придут реальные строки.
- Когда данные оконные, а не добавляемые — виртуализированный список, который держит фиксированную длину прокрутки и подменяет строки, — обёртка элемента — это [WindowedItem](./windowed-item.md), и хвоста нет вовсе: что рисуется, решает позиция прокрутки, а не загрузка.
- **Снимок — это статичный кадр.** Обе формы рендерят одну из четырёх ветвей и ничего больше; наблюдатель часового, перепроверка авто-заполнения и испускания `loadMore` — поведение рантайма, которого статический рендер не выполняет. См. раздел об этом ниже.

## Импорт

```tsx
import { HkInfiniteTail } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // InfiniteTail, InfiniteTailState, infinite_tail_state
use hikari_components::prelude::*; // InfiniteTailProps, rsx!, VNode, EventHandler
```

Форма Rust — обычная функция, `InfiniteTail(InfiniteTailProps { … })`; внутри `rsx!` форма элемента — `InfiniteTail { … }`, и любое свойство можно опустить. Строка `state` из Vue здесь — перечисление `InfiniteTailState` — `Idle` (по умолчанию), `Loading`, `End` — а emit `loadMore` из Vue — это `on_load_more`. Строй состояние через `infinite_tail_state(exhausted, loading, loading_more)`, а не вручную: эта функция и есть документированный вывод состояния, перенесённый дословно.

## Вывод состояния

Привязывай ровно это, в этом порядке:

```
state = exhausted ? "end" : (loading || loadingMore) ? "loading" : "idle"
```

`exhausted` побеждает любой флаг в полёте. `loading` — первая страница, `loadingMore` — каждая следующая; обе должны приводить к `loading`, потому что первая страница, сообщающая `idle`, рендерит часового над пустым списком, а короткая первая страница никогда не заполнится автоматически. Зеркало экспортирует то же правило как `infinite_tail_state`, поэтому хост, который собирает собственный автомат страницы, не может разойтись с ветвями хвоста.

Зеркало также экспортирует матрицу «состояние → аффорданс» как `infinite_tail_affordance(state, auto)` — те же четыре ветви, что берёт функция рендера Vue — плюс `infinite_tail_should_load(state, in_view)`, то есть охранное условие `maybeLoad` из Vue.

```hikari tsx
import { HkInfiniteTail } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "24px", width: "440px" };

export default () => (
  <div style={stack}>
    <HkInfiniteTail state="loading" auto skeletonCount={3} skeletonItemHeight="48px" />
    <HkInfiniteTail state="loading" auto={false} shown={3} total={19} />
    <HkInfiniteTail state="idle" auto={false} shown={3} total={19} onLoadMore={() => {}} />
    <HkInfiniteTail state="end" shown={19} total={19} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:440px",
        InfiniteTail { state: InfiniteTailState::Loading, auto: true, skeleton_count: 3, skeleton_item_height: "48px".to_string() }
        InfiniteTail { state: InfiniteTailState::Loading, auto: false, shown: Some(3), total: Some(19) }
        InfiniteTail { state: InfiniteTailState::Idle, auto: false, shown: Some(3), total: Some(19) }
        InfiniteTail { state: InfiniteTailState::End, shown: Some(19), total: Some(19) }
    }
}
```

Четыре карточки — это вся матрица. Первая — auto плюс loading: строки-заглушки, без элемента управления, без текста. Вторая — manual плюс loading: кнопка загрузки ещё уже со своим спиннером, поэтому аффорданс не исчезает посреди запроса. Третья — manual плюс idle: кнопка. Четвёртая — конечная заметка, одинаковая в обоих режимах.

## Режим auto: часовой, его упреждение и его перепроверка

С `auto` (по умолчанию) и `idle` хвост рендерит невидимого часового с `aria-hidden` — полоску раскладки в 1px со стабильным прямоугольником — и `IntersectionObserver` наблюдает за ним внутри вьюпорта браузера, а не внутри какого-либо конкретного элемента прокрутки. Именно это позволяет ему работать под вложенным скроллером, не зная, какой предок прокручивается.

`lookahead` задаёт дистанцию до того, как часовой достигнет вьюпорта, в пикселях: `rootMargin` наблюдателя становится `lookahead px 0px lookahead px 0px`, поэтому зона простирается выше **и** ниже вьюпорта — быстрый рывок вверх обратно в зону тоже считается. По умолчанию 480, примерно половина экрана. Изменение на лету переподписывается с новым отступом.

Одно пересечение пропускает случай, когда страница приземляется, пока хвост всё ещё на экране: наблюдатель не срабатывает повторно без изменения геометрии. Поэтому каждый переход **в** `idle` перепроверяет прямоугольник часового на следующем кадре анимации и продолжает спрашивать, пока хвост действительно не покинет вьюпорт. Это контракт авто-заполнения для коротких первых экранов, и именно поэтому свежий хвост на пустом списке заполняется сам, без прокрутки пользователя.

```hikari tsx
import { HkInfiniteTail } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const viewport: CSSProperties = {
  width: "440px",
  height: "240px",
  overflow: "auto",
  border: "1px solid rgba(127,127,127,0.3)",
  borderRadius: "8px",
};
const filler: CSSProperties = { height: "220px", margin: "0 16px" };

export default () => (
  <div style={viewport}>
    <p style={filler}>Rows the page already delivered. Scroll inside this box; the sentinel sits under the text.</p>
    <HkInfiniteTail
      state="idle"
      lookahead={480}
      label="end of delivered rows"
      onLoadMore={() => {}}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:440px",
        InfiniteTail {
            state: InfiniteTailState::Idle,
            auto: true,
            lookahead: 480.0,
            label: Some("end of delivered rows".to_string()),
        }
    }
}
```

`label` — диагностический хук, а не доступное имя: он штампуется как `data-label` на часовом для тестов и осмотра DOM, а часовой остаётся `aria-hidden`, потому что это невидимая геометрия. Зеркало добавляет второй такой атрибут, `data-lookahead`, чтобы хост или DOM-тест мог прочитать порог, с которым он должен наблюдать — **[D]** у этого атрибута нет соответствия во Vue.

## Ручной режим, конечная заметка и испускаемый `loadMore`

`auto={false}` полностью убирает часового и вместо этого рендерит явную кнопку — аффорданс *и есть* элемент управления, и при прокрутке не срабатывает ничего. Конечная заметка рендерится в обоих режимах.

`loadMore` срабатывает во Vue из двух мест: наблюдатель и перепроверка вызывают одно и то же охранное условие, и ручная кнопка вызывает его тоже. Условие строгое — хвост должен быть `idle` и, на геометрическом пути, в поле зрения — что даёт документированную не-функцию: **автоматического повтора после сбойной страницы нет.** Сбойная страница завершает проход автомата; хвост продолжает испускать `loadMore`, когда часовой снова входит в поле зрения, и каждое испускание — пустое действие, пока хост не вызовет собственный глагол перезагрузки, а доставленные строки остаются на экране под любым устаревшим баннером, который рисует страница. Авто-повтор из хвоста пересрабатывал бы на фиксированной геометрии без backoff, один запрос за круговой обход, что блокирует общий бюджет частоты — поэтому он отклонён по замыслу, а не оставлен случайностью.

В Rust-зеркале наблюдателя и перепроверки нет (см. ниже), поэтому `on_load_more` срабатывает только от клика ручной кнопки, ровно как собственный emit у [LoadMore](./load-more.md).

```hikari tsx
import { HkCardList, HkListRow, HkInfiniteTail } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "460px" };
const rows = ref(["api-prod-01", "api-prod-02"]);
const busy = ref(false);
const exhausted = ref(false);

function more() {
  if (busy.value || exhausted.value) return;
  busy.value = true;
  window.setTimeout(() => {
    rows.value = [...rows.value, `api-prod-${String(rows.value.length + 1).padStart(2, "0")}`];
    exhausted.value = rows.value.length >= 5;
    busy.value = false;
  }, 500);
}

export default () => (
  <div style={frame}>
    <HkCardList>
      {rows.value.map((name) => (
        <HkListRow key={name} title={name} subtitle="Delivered rows stay on screen while the next window loads." />
      ))}
    </HkCardList>
    <HkInfiniteTail
      state={exhausted.value ? "end" : busy.value ? "loading" : "idle"}
      auto={false}
      shown={rows.value.length}
      total={5}
      onLoadMore={more}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:460px",
        CardList {
            has_rows: true,
            ListRow {
                title: Some("api-prod-01".to_string()),
                subtitle: Some("Delivered rows stay on screen while the next window loads.".to_string()),
            }
            ListRow {
                title: Some("api-prod-02".to_string()),
                subtitle: Some("Delivered rows stay on screen while the next window loads.".to_string()),
            }
        }
        InfiniteTail {
            state: InfiniteTailState::Idle,
            auto: false,
            shown: Some(2),
            total: Some(5),
        }
    }
}
```

## Статичный кадр и что зеркало оставляет хосту

Отрендеренный пример — один кадр конечного автомата, а вся работа этого компонента — менять кадры. В снимках выше авто-хвост показывает либо три строки-заглушки, либо полоску в 1px; ничто ничего не наблюдает, ничто не перепроверяет, и ни один `loadMore` не покидает страницу — поведение браузера приходит только когда компонент смонтирован в живом документе.

Rust-зеркало не может смонтироваться в этом документе тоже, и по более сильной причине: у vdom нет хуков жизненного цикла DOM. Поэтому нет ни `IntersectionObserver`, ни перепроверки по кадру анимации, ни измерений. Вместо этого зеркало экспортирует чистые предикаты, нужные хосту, чтобы запустить собственный наблюдатель и прийти к тому же вердикту:

- `infinite_tail_root_margin(lookahead)` — строка `rootMargin` с той же дистанцией сверху и снизу.
- `infinite_tail_sentinel_in_view(…)` — арифметика прямоугольников за перепроверкой, включая ранний выход при нулевой площади.
- `infinite_tail_should_load(state, in_view)` — охранное условие, то есть правило «без авто-повтора» как код.
- `infinite_tail_lookahead_px(lookahead)` — нормализация: отрицательная или нефинитная дистанция читается как `0`, а не инвертирует зону.

Строки не дублируются: конечная заметка и подписи кнопки зеркала приходят из зеркала `LoadMore` в том же семействе i18n `components.hk.loadMore.*`, поэтому хвост не добавляет собственного ключа.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `state` | <code>String as PropType&lt;"idle" &#124; "loading" &#124; "end"&gt;</code> | `"idle" as const` | — |
| `auto` | `Boolean` | `true` | — |
| `shown` | `Number` | `undefined` | — |
| `total` | `Number` | `undefined` | — |
| `skeletonCount` | `Number` | `3` | — |
| `skeletonItemHeight` | `String` | `"40px"` | — |
| `lookahead` | `Number` | `480` | — |
| `label` | `String` | `undefined` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `loadMore` | — |

### Rust

**Свойства** — `InfiniteTail`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `state` | `InfiniteTailState` | `InfiniteTailState::Idle` | The tail state (Vue `state`). |
| `auto` | `bool` | `true` | Auto-load on approach (default). |
| `shown` | `Option<u32>` | `None` | Delivered item count (with `total`, the progress counter). |
| `total` | `Option<u32>` | `None` | Match count behind the windowed list. |
| `skeleton_count` | `u32` | `3` | Skeleton placeholder rows while a later page is in flight. |
| `skeleton_item_height` | `String` | `"40px".to_string()` | Row height of the skeleton placeholders (match the host's row height so the tail does not jump when real rows land). |
| `lookahead` | `f64` | `480.0` | Viewport lookahead in px before the tail enters view (default 480). |
| `label` | `Option<String>` | `None` | Diagnostic hook rendered as `data-label` on the (aria-hidden) sentinel — for tests and DOM inspection, NOT an a11y name. |
| `on_load_more` | `Option<EventHandler<()>>` | `None` | The `loadMore` emit: fired by the manual affordance's click. |

<!-- api:end -->

## Доступность

- Хвост-скелетон — это регион `role="status"` с `aria-live="polite"`, оборачивающий список с `aria-hidden`, поэтому скринридеру сообщают, что список всё ещё наполняется, не обходя столбец пустых строк-заглушек. Дай региону собственный текст занятости на странице (`aria-busy` на контейнере списка), если сообщение должно быть конкретнее, чем «что-то загружается».
- Часовой — `aria-hidden` и инертен для указателя: он не несёт ни имени, ни роли, ни точки. Его `data-label` — для тестов и осмотра DOM, и он никогда не объявляется — не используй его, чтобы что-то передать пользователю.
- Конечная заметка и ручная кнопка — доступные элементы [LoadMore](./load-more.md): предложение `role="status"` для первой, подписанная кнопка с `aria-busy` для второй. Хвост меняет, какой из них существует, и оба объявляются, когда появляются.
- Переключение со строк-скелетонов на конечную заметку подменяет содержимое живого региона, а не дописывает к нему, поэтому объявление — «исчерпано», а не вторая копия списка.
- Ничто в хвосте не является точкой табуляции в режиме auto, поэтому клавиатурный путь к новым строкам — собственная прокрутка страницы; в ручном режиме кнопка — единственная точка, и это намеренный компромисс между режимами.

## Связанные компоненты

- [LoadMore](./load-more.md) — полоса, которой этот хвост делегирует в ручном режиме и в конечном состоянии, со своим счётчиком и финальным предложением.
- [SkeletonList](./skeleton-list.md) — строки-заглушки, которые рисует авто-хвост, пока страница в полёте.
- [CardList](./card-list.md) — поверхность списка, после которой монтируется хвост, и владелец пустого состояния.
- [WindowedItem](./windowed-item.md) — другая стратегия длинного списка: резервировать высоту каждого элемента и подменять содержимое, без хвоста.
- [Table](./table.md) — табличный хост, когда оконные данные — столбцы, а не строки.
