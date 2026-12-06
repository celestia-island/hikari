---
title: Список и детали
icon: columns-2
component:
  layer: layer3
  group: page-scaffold
  order: 400
  vue: HkMasterDetail
---

# MasterDetail Список и детали

`HkMasterDetail` — стандартная двухпанельная консоль семейства для списка и деталей (roster-plus-detail): входящие, браузер повторов, журнал аудита, список модов — любой список, где выбор одной строки показывает её рядом со списком. Одна flex-строка во всю высоту, **границы которой задаёт хост** (`height: 100%` на корне): столбец списка — фиксированная прижатая боковая колонка, региону деталей достаётся остальное, он прокручивается изнутри и **не несёт карточной обвязки** — ни радиуса, ни тени, ни желоба. Сама страница не прокручивается никогда.

- Прибегай к нему, когда строка и её содержимое должны быть видны одновременно, а списки достаточно длинны, чтобы им требовалась собственная прокрутка.
- Детали — это **регион макета**, а не плавающая карточка. Это записанное продуктовое решение, поэтому не оборачивай панель в карточку.
- Выбор принадлежит хосту: компонент получает `detailOpen` и отдаёт назад `close`. Он никогда не владеет тем, какая строка выбрана.
- Страница, которая переключается между списком и деталями, а не показывает оба, — это [AdaptiveDialog](./adaptive-dialog.md); сетка записей — [AdminTablePage](./admin-table-page.md).

## Импорт

```tsx
import { HkMasterDetail, type HkMasterDetailSlots } from "@celestia-island/hikari";
```

У `HkMasterDetail` **нет аналога в Rust** — крейт не поставляет `MasterDetail` — поэтому все три раздела ниже — фрагменты TSX.

## Две панели, полоса заголовка и элемент закрытия

Столбец списка шириной `listWidth` (по умолчанию `"20rem"`) с разделителем в 1px; детали занимают оставшуюся ширину. `listWidth` принимает простую CSS **ширину**, а не дорожку сетки: значение, похожее на дорожку (`minmax(…)`, `1fr`, `repeat(…)`), отклоняется и заменяется на `20rem`, с одним предупреждением в dev-режиме на каждое отдельное неверное значение. Выведенная из употребления грамматика была дорожкой, а это недопустимо как ширина — браузер отбрасывал объявление, и столбец схлопывался.

Полоса заголовка панели деталей (`.hk-master-detail-detail-head`) рендерится только когда в ней что-то есть: слот `actions` хоста, элемент закрытия или оба. Сам элемент закрытия рендерится только пока детали **открыты** и привязан слушатель `close` — у панели, которую хост не может снять с выбора, нет кнопки, которую можно нажать, а у закрытой панели нечего закрывать. Действия идут перед кнопкой закрытия.

`detailTitle` обязателен: он называет регион деталей и в узкой оконной форме становится видимым заголовком окна.

```hikari tsx
import { HkMasterDetail } from "@celestia-island/hikari";
import { ref } from "vue";

const messages = [
  { id: "m-1", from: "ada", subject: "Edge rollout", body: "Can we stage the rollout on edge-eu first?" },
  { id: "m-2", from: "grace", subject: "Budget", body: "The October budget is 12% over the plan." },
  { id: "m-3", from: "linus", subject: "Incident 41", body: "Postmortem draft is in the wiki under IR-41." },
];

const selected = ref<string | null>("m-1");

export default () => (
  <div style={{ height: "320px", border: "1px solid rgb(var(--color-text) / 12%)" }}>
    <HkMasterDetail
      detailOpen={selected.value != null}
      detailTitle="Message"
      emptyTitle="Pick a message"
      emptyDescription="The roster on the left lists every message in this mailbox."
      listWidth="16rem"
      onClose={() => { selected.value = null; }}
      v-slots={{
        list: () => (
          <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {messages.map((message) => (
              <li key={message.id}>
                <button
                  type="button"
                  aria-current={selected.value === message.id ? "true" : undefined}
                  onClick={() => { selected.value = message.id; }}
                  style={{ display: "block", width: "100%", textAlign: "left", padding: "8px" }}
                >
                  {message.subject}
                </button>
              </li>
            ))}
          </ul>
        ),
        detail: () => {
          const message = messages.find((entry) => entry.id === selected.value);
          return message ? (
            <article>
              <h2>{message.subject}</h2>
              <p>{message.from}</p>
              <p>{message.body}</p>
            </article>
          ) : null;
        },
      }}
    />
  </div>
);
```

## Узкие вьюпорты: две формы

Ниже `splitAt` (по умолчанию `768`, телефонная точка перелома семейства) есть две узкие формы, и какая применяется — вопрос **способа закрытия**, а не ширины:

- Хост, привязавший `close`, может снять выделение, поэтому детали едут на `HkModal` (которое стыкуется как нижний лист на телефонах). Модальное окно остаётся **смонтированным** и управляется через `detailOpen`, поэтому закрытие проигрывает собственную анимацию выхода окна и возвращает фокус — размонтирование посреди закрытия оставило бы фокус клавиатуры на `<body>`.
- Хост, который **не** привязал `close`, снять выделение не может. Модальное окно заперло бы пользователя за своим скримом, ловушкой фокуса и блокировкой прокрутки body, поэтому детали становятся всем столбцом — навигация принадлежит хосту, оверлея нет вовсе.

### Почему форма перерешается на каждом рендере

Это решение перечитывается на каждом рендере намеренно: `instance.vnode.props.onClose` — неподконтрольное чтение, поэтому computed зафиксировал бы первый ответ, и хост, привязавший `close` после монтирования, застрял бы в неверной форме.

```hikari tsx
import { HkMasterDetail } from "@celestia-island/hikari";
import { ref } from "vue";

const items = ["Alpha", "Bravo", "Charlie"];
const picked = ref<string | null>(null);

// A dismissable host: on a narrow viewport this pane becomes the window.
export default () => (
  <div style={{ height: "300px" }}>
    <HkMasterDetail
      detailOpen={picked.value != null}
      detailTitle="Item"
      closeLabel="Close item"
      onClose={() => { picked.value = null; }}
      v-slots={{
        list: () => (
          <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {items.map((item) => (
              <li key={item}>
                <button type="button" onClick={() => { picked.value = item; }}>{item}</button>
              </li>
            ))}
          </ul>
        ),
        detail: () => <p>{picked.value}</p>,
        actions: () => <button type="button">Copy</button>,
      }}
    />
  </div>
);
```

Сожми предпросмотр ниже 768px — и та же разметка станет нижним листом; удали привязку `onClose` — и она станет столбцом в потоке. Больше в компоненте ничего не меняется.

## Пустое состояние, рельс прокрутки и слоты

Когда `detailOpen` равно false в широком макете, панель деталей рендерит `HkEmptyState` (`boxed`, с `emptyTitle` / `emptyDescription` / `emptyIcon`) вместо деталей — пустая правая половина читалась бы как сломанный макет. `emptyTitle` откатывается к локализованному «Nothing selected».

Обе формы в потоке владеют **рельсом оверлейной прокрутки**, прикреплённым к панели, а никогда к прокручиваемой рамке, потому что дорожка внутри прокручиваемой рамки двигалась бы вместе с содержимым. У узкой **оконной** формы своего рельса нет: прокручивается тело `HkModal`, и её рельс — модального окна.

Все три слота — обычные рендеры, и панель **не раздаёт никакого состояния**: `list` — столбец списка, `detail` — выбранное тело, `actions` — завершающие действия заголовка (рендерятся перед элементом закрытия).

```hikari tsx
import { HkMasterDetail } from "@celestia-island/hikari";
import { ref } from "vue";

const entries = Array.from({ length: 24 }, (_, i) => ({ id: `row-${i}`, label: `Replay ${i + 1}` }));
const open = ref(false);

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <div style={{ height: "260px" }}>
      <HkMasterDetail
        detailOpen={open.value}
        detailTitle="Replay"
        emptyTitle="No replay selected"
        emptyDescription="Pick a replay from the roster."
        splitAt={4000}
        v-slots={{
          list: () => (
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "8px", fontSize: "12px" }}>
                <span>Replays</span>
                <span>{entries.length}</span>
              </div>
              <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
                {entries.map((entry) => (
                  <li key={entry.id}>
                    <button type="button" onClick={() => { open.value = true; }} style={{ width: "100%", textAlign: "left", padding: "6px 8px" }}>
                      {entry.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ),
          detail: () => {
            const last = entries[entries.length - 1];
            return (
              <div>
                <p>Frame timeline for {last?.label}.</p>
                {Array.from({ length: 20 }, (_, i) => (
                  <p key={i} style={{ margin: 0 }}>t = {i * 0.5}s</p>
                ))}
              </div>
            );
          },
        }}
      />
    </div>
    <button type="button" onClick={() => { open.value = !open.value; }}>Toggle detail</button>
  </div>
);
```

`splitAt={4000}` принудительно включает узкую форму в потоке в любом реальном вьюпорте — это самый простой способ увидеть, что рельс панели и прокрутка работают и без списка рядом.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `detailOpen` | `Boolean` | `false` | — |
| `detailTitle` | `String` | — | ✓ |
| `emptyTitle` | `String` | `""` | — |
| `emptyDescription` | `String` | `undefined` | — |
| `emptyIcon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `listWidth` | `String` | `"20rem"` | — |
| `splitAt` | `Number` | `768` | — |
| `closeLabel` | `String` | `undefined` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `close` | — |

<!-- api:end -->

## Доступность

- Регион деталей — `section` с `role="region"`, названный через `detailTitle`, поэтому это ориентир (landmark), к которому пользователь скринридера может перейти — вот почему `detailTitle` обязателен, а не опционален.
- Элемент закрытия — `HkIconButton` только со значком, чей `aria-label` — `closeLabel` (по умолчанию локализованное «Close»), и он рендерится только когда есть слушатель `close` и детали открыты — элемент управления, который ничего не может сделать, никогда не попадает в порядок табуляции.
- В узкой оконной форме тот же `closeLabel` передаётся собственной кнопке закрытия модального окна, поэтому пользовательская подпись хоста читается одинаково в обеих формах.
- У столбца списка **нет** встроенной роли или имени: семантику определяет содержимое слота `list` (`ul`, таблица, `HkScrollContainer`). Компонент его не подписывает.
- Пустое состояние — `HkEmptyState`, который называет себя из `emptyTitle`; слот `list` хоста должен говорить, какая панель какая, если для скринридера эти две неоднозначны.
- Рельс прокрутки панели — декоративная обвязка; прокрутка сама нативная, поэтому клавиатурный пользователь перемещается по панели обычным фокусом, а не рельсом.

## Связанные компоненты

- [AdminTablePage](./admin-table-page.md) — страница списка: список на всю страницу с заголовком и состояниями, когда детали не должны оставаться на экране.
