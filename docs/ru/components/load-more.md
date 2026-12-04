---
title: LoadMore Загрузить ещё
icon: chevrons-down
component:
  layer: layer2
  group: tables-lists
  order: 60
  vue: HkLoadMore
  rust: LoadMore
---

# LoadMore Загрузить ещё

`HkLoadMore` — единый нижний индикатор динамически загружаемого списка: полоса с линиями по краям и одним элементом управления посередине, и три состояния, делящие одну высоту. `idle` — это ghost-кнопка «Загрузить ещё»; `loading` — та же кнопка в собственном спиннере; `end` заменяет её приглушённым предложением (фиксированная строка, без счёта внутри) и оставляет рядом счётчик. Он существует для того, чтобы кают-панели, таблицы и ленты перестали изобретать собственную строку «есть ещё», и чтобы аффорданс не прыгал, когда состояние меняется под пальцем пользователя.

- Это **индикатор**, а не загрузчик. Он рендерит элемент управления и порождает `loadMore`; состояние страницы, запрос и список элементов — ваши.
- Компонент, который превращает индикатор в целый хвост бесконечного списка — строки-скелетоны, пока страница в полёте, невидимый страж, когда решает прокрутка вместо кнопки, — это [InfiniteTail](./infinite-tail.md). Этот хвост сложен из данного компонента в его ручном режиме и в его состоянии `end`, поэтому две страницы описывают одну и ту же полосу с двух сторон.
- Для ожидания, которое не является «ещё из того же списка» — первая загрузка, когда строк ещё нет, — используйте вместо него [SkeletonList](./skeleton-list.md); хвост уже выбирает между ними за вас.
- Счётчик рядом с кнопкой читается как `shown / total`. Когда авторитетного общего числа нет, опустите его: моноширинный счётчик с угаданным знаменателем хуже, чем отсутствие счётчика.

## Импорт

```tsx
import { HkLoadMore } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // LoadMore, LoadMoreState, load_more_label
use hikari_components::prelude::*; // LoadMoreProps, rsx!, VNode, EventHandler
```
Rust-форма — обычная функция, `LoadMore(LoadMoreProps { … })`; внутри `rsx!` элементная форма — `LoadMore { … }`, и любое свойство можно опустить. Событие `loadMore` во Vue там — `on_load_more`, а строка `state` — перечисление `LoadMoreState` — `Idle` (по умолчанию), `Loading`, `End`.

## Три состояния

Состояние — это свойство, а не внутреннее: компонент никогда не решает покинуть `idle`. `idle` рендерит ghost-кнопку размера `sm` с глифом шеврона вниз и порождает `loadMore` при нажатии. `loading` рендерит **ту же** кнопку со своим встроенным спиннером — второй спиннер не подставляется, аффорданс меняется на месте, и полоса сохраняет стабильную высоту. `end` не рендерит кнопки вовсе, только завершающую заметку, и заметка — это область `role="status"`, поэтому изменение объявляется, не отбирая фокус.

`shown` и `total` — доставленное и полное число элементов. Оба должны присутствовать, чтобы счётчик отрисовался, — один в одиночку игнорируется, а не печатается как `3 / undefined`. В состоянии `end` счётчик остаётся: завершающее предложение зеркала — фиксированная строка, поэтому `19 / 19` рисуется рядом с ним. Vue вместо этого вбирает общее число в само предложение (`[D]` — см. последний раздел).

```hikari tsx
import { HkLoadMore } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "20px", width: "440px" };
const note: CSSProperties = { margin: "0", color: "#8a929e", fontSize: "12px" };

export default () => (
  <div style={stack}>
    <HkLoadMore state="idle" shown={3} total={19} onLoadMore={() => {}} />
    <HkLoadMore state="loading" shown={3} total={19} onLoadMore={() => {}} />
    <HkLoadMore state="end" shown={19} total={19} />
    <p style={note}>Idle, in flight, and exhausted — the strip keeps one height through all three.</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:20px;width:440px",
        LoadMore { state: LoadMoreState::Idle, shown: Some(3), total: Some(19) }
        LoadMore { state: LoadMoreState::Loading, shown: Some(3), total: Some(19) }
        LoadMore { state: LoadMoreState::End, shown: Some(19), total: Some(19) }
        p { style: "margin:0;color:#8a929e;font-size:12px", "Idle, in flight, and exhausted — the strip keeps one height through all three." }
    }
}
```
`Button` из крейта внутри зеркала принудительно получает `disabled`, пока задан `loading` (`disabled || loading` во Vue), поэтому состояние загрузки нельзя нажать дважды: запрос уже в полёте, и второе нажатие попросило бы то же окно.

## Завершающая заметка и счётчик

Текст завершающей заметки зависит от того, что знает вызывающий. При количестве больше нуля это локализованное предложение «All {n} items listed»; при полном отсутствии количества оно вырождается в простое «All items listed». Vue откатывается к `shown`, когда `total` отсутствует, так что список, который считает только доставленное, всё равно получает число, — и передаёт `0` как «нет количества», потому что «All 0 items listed» читается как ошибка, а не как финиш.

Счётчик намеренно не близнец завершающей заметки: он рендерится только в `idle` и `loading`, где он прогресс («3 / 19»), и это обычный текст, а не вторая область состояния, поэтому его читают вместо имени кнопки, а не после него.

```hikari tsx
import { HkLoadMore } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "20px", width: "440px" };

export default () => (
  <div style={stack}>
    <HkLoadMore state="idle" onLoadMore={() => {}} />
    <HkLoadMore state="end" shown={0} total={0} />
    <HkLoadMore state="end" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:20px;width:440px",
        LoadMore { state: LoadMoreState::Idle }
        LoadMore { state: LoadMoreState::End, shown: Some(0), total: Some(0) }
        LoadMore { state: LoadMoreState::End }
    }
}
```
**[D]** У зеркала Rust нет цепочки откатов `useI18n`: `load_more_label` читает те же ключи `components.hk.loadMore.*` с теми же английскими откатами, что поставляет Vue, но у него нет подстановки `{n}` для завершающей заметки — подпись `end` в зеркале фиксирована, поэтому состояние `end` в Rust объявляет предложение о достижении конца и текст своего счётчика (`19 / 19`) отдельно, а не вбирая общее число в предложение. Rust-хост, которому нужно предложение как во Vue, собирает его через `load_more_count_text` и рендерит в своём узле.

## Подключение к странице

В ручном режиме кнопка *и есть* триггер: у страницы нет стража прокрутки, и пользователь явно просит следующее окно. Это верная форма, когда список короток, когда запрос дорог или когда у окружающей страницы уже есть владелец прокрутки, которого нельзя перехватывать.

Два механизма — альтернативы, а не слои: монтируйте под списком `HkLoadMore` **или** автоматический хвост, а не оба, иначе страница, прокрученная до низа, и породит событие стража, и покажет кнопку для одной и той же следующей страницы. Здесь достаточно одной пары флагов: пример ниже читает `end`, когда всё пришло, `loading`, пока таймер стоит вместо запроса, и `idle` в остальных случаях — тот же вывод, что документирует [InfiniteTail](./infinite-tail.md), причём `exhausted` побеждает `busy`, а один флаг занятости покрывает и первую страницу, и каждую следующую.

```hikari tsx
import { HkCardList, HkListRow, HkLoadMore } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "460px" };
const servers = [
  "api-prod-01",
  "api-prod-02",
  "api-prod-03",
  "api-prod-04",
  "api-prod-05",
];
const delivered = ref(2);
const busy = ref(false);
const exhausted = () => delivered.value >= servers.length;

function more() {
  if (busy.value || exhausted()) return;
  busy.value = true;
  window.setTimeout(() => {
    delivered.value = Math.min(delivered.value + 2, servers.length);
    busy.value = false;
  }, 500);
}

export default () => (
  <div style={frame}>
    <HkCardList>
      {servers.slice(0, delivered.value).map((name) => (
        <HkListRow key={name} title={name} subtitle="Delivered rows stay on screen while the next window loads." />
      ))}
    </HkCardList>
    <HkLoadMore
      state={exhausted() ? "end" : busy.value ? "loading" : "idle"}
      shown={delivered.value}
      total={servers.length}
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
        LoadMore {
            state: LoadMoreState::Idle,
            shown: Some(2),
            total: Some(5),
        }
    }
}
```
Пример на Rust несёт те же две доставленные строки и полосу, читающуюся как `2 / 5`; нажатие кнопки — за хоста, поэтому снимок показывает состояние, с которого начинает пример Vue.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `state` | <code>String as PropType&lt;"idle" &#124; "loading" &#124; "end"&gt;</code> | `"idle"` | — |
| `shown` | `Number` | `undefined` | — |
| `total` | `Number` | `undefined` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `loadMore` | — |

### Rust

**Свойства** — `LoadMore`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `state` | `LoadMoreState` | `LoadMoreState::Idle` | The indicator state (Vue default `idle`). |
| `shown` | `Option<u32>` | `None` | Delivered item count — with `total`, renders the progress counter. |
| `total` | `Option<u32>` | `None` | Full item count behind the windowed list. |
| `on_load_more` | `Option<EventHandler<()>>` | `None` | Vue's `loadMore` emit. |

<!-- api:end -->
## Доступность

- Элемент управления в состояниях idle и loading — это одна настоящая `<button>` с `aria-label`, следующим за её состоянием, — «Load more» или «Loading…», — поэтому спиннер, заменивший подпись, всё равно описан. Во время загрузки кнопка также `disabled` и `aria-busy`, поэтому её нельзя нажать дважды, а состояние занятости объявляется.
- Завершающая заметка — элемент `role="status"`: она объявляется, когда появляется, не двигая фокус, что ровно верно для «список закончился». В остальном это простой приглушённый текст — без кнопки, без остановки Tab.
- Две линии, обрамляющие полосу, — `aria-hidden`, поэтому доступное содержимое полосы — это элемент управления и счётчик, и больше ничего.
- Счётчик — обычный текст («3 / 19»); скринридеры читают его после кнопки. Не кладите туда единственное число — пользователю, который не видит полосу, нужно, чтобы общее число несла завершающая заметка, что она и делает.
- В состоянии idle компонент не добавляет собственной live region, поэтому страница, добавляющая строки после `loadMore`, должна объявлять их приход на регионе списка (`aria-busy` на контейнере, который им владеет), а не здесь.

## Связанные компоненты

- [InfiniteTail](./infinite-tail.md) — хвост бесконечного списка, который рендерит этот компонент в ручном режиме и в своём конечном состоянии.
- [SkeletonList](./skeleton-list.md) — строки-плейсхолдеры, которые хвост рисует, пока страница в полёте.
- [CardList](./card-list.md) — поверхность списка, под которой обычно сидят эти полосы.
- [Table](./table.md) — другой частый хост: таблица с данными по окнам ставит эту полосу под своей последней строкой.
- [Spinner](./spinner.md) — голый индикатор занятости, для ожиданий, которые не «ещё строки».
