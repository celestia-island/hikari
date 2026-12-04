---
title: RowActions Действия строки
icon: ellipsis
component:
  layer: layer2
  group: tables-lists
  order: 50
  vue: HkRowActions
---

# RowActions Действия строки

`HkRowActions` — стандартное `⋯` библиотеки на замыкающем краю строки данных. Это одна ghost-кнопка-значок на ступени размера списка с локализованным доступным именем, и у неё два режима: **триггер**, который только сообщает о нажатии (`open`, неся саму кнопку, чтобы окно могло вернуть ей фокус при закрытии), и **меню**, которое размещает поповер `HkMenu` над переданными вами элементами и сообщает о выборе. Компонент существует потому, что одну и ту же `HkIconButton` плюс `MoreHorizontal` лепили вручную представление за представлением; что он стандартизует — это глиф, ступень размера, подпись и изоляцию щелчка.

- Обращайтесь к нему, когда меню опций строки должно открываться рядом со своей строкой: строки таблиц, строки панелей, любой список, который не является списком карточек.
- Он владеет аффордансом, но никогда целью. В режиме триггера потребитель решает, что откроется; в режиме меню поповер принадлежит библиотеке, поэтому строке, которой нужно окно, а не меню, нужен режим триггера.
- Нажатие останавливается и не доходит до предков, поэтому триггер внутри кликабельной ячейки или строки открывает только себя. Это тот же контракт, которому следует [CopyBadge](./copy-badge.md), и причина, по которой переход на уровне строки никогда не срабатывает дважды.
- **Только Vue.** Формы Rust нет: `packages/components/src` не поставляет `RowActions`, а строки списка карточек в зеркале выражают свои элементы управления по строке через собственный массив `actions` у [ListRow](./list-row.md). Страница Rust рендерит собственную кнопку `⋯` и меню.

## Импорт

```tsx
import { HkRowActions } from "@celestia-island/hikari";
import type { HkMenuItem } from "@celestia-island/hikari";
```
Компонент — единственный экспорт по умолчанию из barrel, поэтому один путь импорта покрывает и компонент, и тип элемента, который принимает его свойство `items`.

## Два режима

`label` — доступное имя триггера и, в режиме меню, заголовок поповера. Опущенный, он откатывается к локализованному «Row actions» библиотеки (`hikari::table.rowActions`), поэтому безымянный кебаб никогда не доходит до страницы.

`size` выбирает ступень из лестницы `HkIconButton` — `16 | 24 | 28 | 32 | 36 | 40`, по умолчанию `28`, ступень списка, на которой стандартизовался паттерн управления строками. Глиф следует за блоком: 14 единиц до `28`, 16 начиная с `32`, поэтому большой триггер не является маленьким кебабом в большом кольце. `disabled` приглушает триггер, проглатывает нажатие и не даёт ему открыть меню.

```hikari tsx
import { HkRowActions } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const page: CSSProperties = { display: "grid", gap: "12px", width: "380px" };
const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px" };
const step: CSSProperties = { display: "flex", alignItems: "center", gap: "12px" };
const name: CSSProperties = { flex: "1 1 auto" };
const opened: string[] = [];

export default () => (
  <div style={page}>
    <div style={row}>
      <span style={name}>api-prod-01</span>
      <HkRowActions
        label="Actions for api-prod-01"
        onOpen={(opener: HTMLElement) => { opened.push(opener.tagName); }}
      />
    </div>
    <div style={step}>
      <HkRowActions size={24} label="Small" />
      <HkRowActions size={28} label="Default" />
      <HkRowActions size={32} label="Medium" />
      <HkRowActions size={40} label="Large" />
      <HkRowActions disabled label="Unavailable" />
    </div>
  </div>
);
```
`opened` в этом примере и есть суть режима триггера: полезная нагрузка `open` — собственный элемент `<button>` триггера, поэтому вызывающий может передать его окну управления как элемент, которому вернуть фокус при закрытии окна. Оно никогда не `null` — компонент откатывается к нажатому элементу, если его собственный ref ещё не приземлился.

## Режим меню

Передайте `items`, и та же кнопка становится якорем меню: на триггере появляются `aria-haspopup="menu"` и `aria-expanded`, нажатие переключает поповер, а выбранная строка порождает `select` с целым `HkMenuItem` (после того как поповер закрылся сам). Доступно каждое поле `HkMenuItem` — `key`, `label`, `icon`, `danger`, `disabled`, `checked`, `badge`, вложенные `children` — потому что поповер — настоящий `HkMenu`, а не его урезанная копия.

`placement` позиционирует десктопный всплывающий блок: по умолчанию `bottom-end`, потому что строки сидят у замыкающего края таблицы, а панель `bottom-start` свисала бы с экрана. Ниже общебиблиотечной точки перелома 768px тот же поповер причаливает как мобильная нижняя шторка на общей поверхности панели, и размещение больше не применяется.

Второе нажатие на тот же `⋯` закрывает меню. Это намеренно: лепленные вручную пары «кебаб плюс меню», которые этот компонент заменяет, переключались по повторному щелчку, а удержание попадания в якорь внутри поповера иначе проглотило бы нажатие.

```hikari tsx
import { HkCardList, HkListRow, HkRowActions } from "@celestia-island/hikari";
import type { HkMenuItem } from "@celestia-island/hikari";
import { ExternalLink, KeyRound, Trash2 } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "560px" };
const picked = ref("nothing yet");

const servers = [
  { name: "api-prod-01", address: "10.0.0.11", state: "Running" },
  { name: "api-prod-02", address: "10.0.0.12", state: "Degraded" },
];

const itemsFor = (name: string): HkMenuItem[] => [
  { key: "open", label: `Open ${name}`, icon: ExternalLink },
  { key: "rotate", label: "Rotate key", icon: KeyRound },
  { key: "delete", label: "Delete", icon: Trash2, danger: true },
];

export default () => (
  <div style={frame}>
    <HkCardList>
      {servers.map((server) => (
        <HkListRow
          key={server.name}
          title={server.name}
          subtitle={`${server.address} · ${server.state}`}
          v-slots={{
            trailing: () => (
              <HkRowActions
                label={`Actions for ${server.name}`}
                items={itemsFor(server.name)}
                onSelect={(item: HkMenuItem) => { picked.value = `${server.name}: ${item.label}`; }}
              />
            ),
          }}
        />
      ))}
    </HkCardList>
    <p>Picked: {picked.value}</p>
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `label` | `String` | `undefined` | — |
| `size` | <code>Number as PropType&lt;16 &#124; 24 &#124; 28 &#124; 32 &#124; 36 &#124; 40&gt;</code> | `28` | — |
| `disabled` | `Boolean` | `false` | — |
| `items` | `Array as PropType<HkMenuItem[]>` | `undefined` | — |
| `placement` | <code>String as PropType&lt; "bottom-start" &#124; "bottom-end" &#124; "top-start" &#124; "top-end" &#124; "right-start" &#124; "left-start" &gt;</code> | `"bottom-end"` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `open` | `HTMLElement` |
| `select` | `HkMenuItem` |

<!-- api:end -->
## Доступность

- Триггер — настоящая `<button type="button">` из `HkIconButton` с `aria-label` из `label` (или локализованным «Row actions»), поэтому `⋯` без видимого текста всё равно имеет имя. Дайте ему подпись на строку («Actions for api-prod-01»), когда на экране несколько строк: «Row actions», повторённое двадцать раз, ничего не называет.
- В режиме меню триггер несёт `aria-haspopup="menu"` и живой `aria-expanded`, поэтому открытое состояние объявляется, а поповер опознаётся до открытия. Сам поповер назван `label` (шапка шторки на мобильном, подпись всплывающего блока на десктопе), а его строки — простые кнопки, достигаемые Tab, а не структура `role="menu"` — полный контракт на странице [Menu](./menu.md).
- `disabled` ставит нативный атрибут `disabled` на `<button>` триггера (через `HkIconButton`), поэтому он объявляется недоступным и пропускает активацию вместо молчаливого проглатывания нажатия. Используйте собственный `disabled` элемента меню, когда триггер должен оставаться достижимым, а недоступны лишь некоторые записи.
- Триггер останавливает всплытие своего щелчка, что не даёт действию уровня строки ещё и запустить переход уровня строки. Он не останавливает клавиатурные события: строка, слушающая Enter в собственном обработчике keydown, всё равно увидит клавишу — дайте такой строке проверку цели, которую документирует [ListRow](./list-row.md).
- Глиф — декорация внутри подписанной кнопки; для него ничего не объявляется, и на форме глифа не едет никакое состояние.

## Связанные компоненты

- [ListRow](./list-row.md) — строка списка карточек, чей собственный массив `actions` и есть списочная версия этого аффорданса.
- [Table](./table.md) — контейнер, где триггер `RowActions` — привычная замыкающая ячейка.
- [Menu](./menu.md) — поповер, который монтирует режим меню, с его элементами, размещением и клавиатурным контрактом.
- [IconButton](./icon-button.md) — кнопка, из которой этот компонент сложен; используйте её напрямую, когда элемент управления строки — не `⋯`.
- [CopyBadge](./copy-badge.md) — другой интерактивный элемент, следующий тому же правилу «останови нажатие» внутри ячейки.
