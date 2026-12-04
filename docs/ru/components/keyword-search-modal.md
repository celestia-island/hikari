---
title: KeywordSearchModal Модальное окно поиска по ключевым словам
icon: file-search
component:
  layer: layer2
  group: dialogs
  order: 90
  vue: HkKeywordSearchModal
  rust: KeywordSearchModal
---

# KeywordSearchModal Модальное окно поиска по ключевым словам

`HkKeywordSearchModal` — модальное средство поиска: окно шириной 40rem с одним полем поиска и списком результатов, где выбор возвращает запись и закрывает окно. Он несёт собственный нечёткий движок — одна и та же математика оценки на обеих сторонах — плюс необязательное второе плечо, отрисовывающее то, что вернул движок семантического поиска.

- Прибегай к нему, когда палитре команд или средству поиска «перейти к…» нужно место: список результатов — суть, а страница уходит с дороги, пока он открыт.
- Прибегай к [SearchInput](./search-input.md), когда поиск встроенный и страница не меняется; прибегай к [SearchTrigger](./search-trigger.md), когда средство поиска должна открывать кнопка в заголовке.
- Форма Rust — это управляемое зеркало той же поверхности: запрос, граница дребезга (debounce) и семантический движок живут у хоста, потому что компонент в этом выпуске не держит состояния на экземпляр.

## Импорт

```tsx
import { HkKeywordSearchModal } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // KeywordSearchModal, KeywordSearchRecord, KeywordSearchField,
                                   // KeywordSearchPick, SemanticSearchItem, keyword_search_fuzzy
use hikari_components::prelude::*; // KeywordSearchModalProps, rsx!, VNode, EventHandler
```

Форма Rust — это обычная функция, `KeywordSearchModal(KeywordSearchModalProps { … })`. Внутри `rsx!` можно опустить всё; `open: false` (по умолчанию) не отрисовывает ничего.

## Нечёткий движок: сначала подстрока, затем подпоследовательность

Пустой запрос совпадает с каждой записью с оценкой 0 в порядке хоста — список при открытии никогда не пуст, если только записей нет вовсе. Запрос с термами разбивается по пробелам, приводится к нижнему регистру, и затем **каждый терм обязан совпасть** (AND); оценка записи — сумма лучшего взвешенного совпадения поля для каждого терма.

Один терм против одного поля оценивается в два плеча. Попадание в подстроку побеждает безусловно: `1000 + query.length * 10` плюс `50`, когда попадание начинается с индекса 0 или следует за граничным символом (`whitespace _ - / . :`). Иначе проход по подпоследовательности оценивает серии — `10 + run * 4` за каждый совпавший символ, `+15`, когда совпадение следует за граничным символом, на сей раз более широкого класса `whitespace _ - / . : , ( )`. Поля берут своё лучшее совпадение, умноженное на `weight` (по умолчанию 1), при равенстве — первое поле. Попадания сортируются по оценке по убыванию, и сортировка обоих движков устойчивая, поэтому равные оценки сохраняют порядок записей.

Поэтому `my-set` обгоняет `offset` для `set` (1080 против 1030): бонус за границу стоит дороже, чем член длины. И поэтому список ощущается правильным без какой-либо настройки — префикс или начало слова всегда побеждает попадание в середину слова.

```hikari tsx
import { HkKeywordSearchModal } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const spaces = [
  { key: "workspace", title: "Temporary workspace", path: "~/spaces/tmp" },
  { key: "settings", title: "Workspace settings", path: "~/settings" },
  { key: "network", title: "Network panel", path: "~/net" },
];

export default () => (
  <HkKeywordSearchModal
    modelValue={open.value}
    title="Find a space"
    placeholder="Type a name…"
    records={spaces}
    keyOf={(record: unknown) => (record as { key: string }).key}
    fieldsOf={(record: unknown) => {
      const space = record as { title: string; path: string };
      return [
        { text: space.title, weight: 2 },
        { text: space.path },
      ];
    }}
    v-slots={{
      result: ({ record }: { record: unknown }) => <span>{(record as { title: string }).title}</span>,
    }}
    onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    onSelect={() => {}}
  />
);
```

```hikari rust
rsx! {
    KeywordSearchModal {
        open: true,
        title: Some("Find a space".to_string()),
        placeholder: Some("Type a name…".to_string()),
        query: "work".to_string(),
        debounced_query: "work".to_string(),
        records: vec![
            KeywordSearchRecord {
                key: "workspace".to_string(),
                fields: vec![
                    KeywordSearchField { text: "Temporary workspace".to_string(), weight: Some(2.0) },
                    KeywordSearchField { text: "~/spaces/tmp".to_string(), weight: None },
                ],
            },
            KeywordSearchRecord {
                key: "network".to_string(),
                fields: vec![
                    KeywordSearchField { text: "Network panel".to_string(), weight: Some(2.0) },
                    KeywordSearchField { text: "~/net".to_string(), weight: None },
                ],
            },
        ],
        result_row: Some(std::rc::Rc::new(|record: &KeywordSearchRecord| rsx! {
            span { {record.key.clone()} }
        })),
    }
}
```

Карточка TSX начинается с пустого запроса, который перечисляет каждую запись в порядке хоста; набирай, чтобы фильтровать, и нажми ✕ в поле, чтобы вернуться к полному списку. Карточка Rust не может запускать движок, поэтому она объявляет обе половины состояния: `query` — собственный текст поля, а `debounced_query` — текст, который на самом деле ищет список; здесь это `work`, которое совпадает с `Temporary workspace` как подстрока в начале слова и также совпадает с `Network panel`, потому что `work` — подстрока и в `network`. Обе строки выживают — это движок, работающий как задумано, а не баг.

## Строка `#result` и что возвращает выбор

Нечёткое плечо отрисовывает один настоящий `<button class="hk-kw-search-result">` на каждое попадание. Его содержимое — ограниченный слот `#result`, вызываемый с записью — компонент никогда не угадывает макет элемента. Хост, не передавший слот, получает пустую (с отступами от таблицы стилей) кнопку, что даёт работающий, но молчаливый список; всегда передавай строку.

`records` в Vue — нетипизированный массив плюс функции `fieldsOf` / `keyOf`. Форма Rust объединяет эти три в `KeywordSearchRecord { key, fields }`: хост один раз предвычисляет ключ и взвешенные поля, а обход рендера читает их напрямую. Выбор возвращает всю запись на обеих сторонах (Vue: саму запись; Rust: `KeywordSearchPick::Record`), **и затем просит закрыть** — компонент испускает `select` и `update:modelValue(false)` в этом порядке, так что хост, переоткрывающий средство поиска из обработчика выбора, не вступает в гонку с закрытием.

`[D]` Список результатов не владеет собственной областью прокрутки: модальное окно — единственная полоса прокрутки (одна полоса прокрутки на окно). Vue дополнительно сбрасывает этот скроллер вверх всякий раз, когда приходят новые результаты; у зеркала Rust нет дескриптора элемента, поэтому хост прокручивает своё собственное окно.

```hikari tsx
import { HkKeywordSearchModal } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const docs = [
  { key: "release", title: "Release checklist", tag: "guide" },
  { key: "rollback", title: "Rollback a deploy", tag: "guide" },
  { key: "flags", title: "Feature flags", tag: "reference" },
];

export default () => (
  <HkKeywordSearchModal
    modelValue={open.value}
    title="Search docs"
    emptyText="Nothing matches that yet"
    records={docs}
    keyOf={(record: unknown) => (record as { key: string }).key}
    fieldsOf={(record: unknown) => {
      const doc = record as { title: string; tag: string };
      return [{ text: doc.title }, { text: doc.tag }];
    }}
    v-slots={{
      result: ({ record }: { record: unknown }) => {
        const doc = record as { title: string; tag: string };
        return (
          <span>
            <strong>{doc.title}</strong> <em>{doc.tag}</em>
          </span>
        );
      },
    }}
    onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    onSelect={() => {}}
  />
);
```

```hikari rust
rsx! {
    KeywordSearchModal {
        open: true,
        title: Some("Search docs".to_string()),
        empty_text: Some("Nothing matches that yet".to_string()),
        debounced_query: "zzz".to_string(),
        records: vec![
            KeywordSearchRecord {
                key: "release".to_string(),
                fields: vec![
                    KeywordSearchField { text: "Release checklist".to_string(), weight: None },
                    KeywordSearchField { text: "guide".to_string(), weight: None },
                ],
            },
        ],
        result_row: Some(std::rc::Rc::new(|record: &KeywordSearchRecord| rsx! {
            strong { {record.key.clone()} }
        })),
    }
}
```

Карточка TSX отрисовывает строку из двух частей (жирный заголовок и тег em) из слота `#result` и подключает `emptyText`; набери что-нибудь, что ни с чем не совпадает, чтобы увидеть подсказку. Карточка Rust рисует ровно это состояние: `debounced_query` из `zzz` не совпадает ни с одной записью, поэтому `div.hk-kw-search-empty`, несущий строку `empty_text`, отрисовывается внутри `hk-kw-search-results` там, где стояли бы кнопки. Сам элемент полосы присутствует в любом случае — Vue оставляет его и вокруг подсказки.

## Семантическое плечо и кому принадлежит тайминг

Когда `semanticSearch` — функция (Vue), компонент ещё и спрашивает этот движок при каждом изменении запроса с учётом дребезга (debounce), с защитой по токену, чтобы устаревшее разрешение не могло перезаписать более новое. Его строки отрисовываются через слот `#semanticResult` или через дерево по умолчанию из заголовка, чипа оценки, фрагмента и источника. Семантический выбор испускает полезную нагрузку `raw` элемента, а не сам элемент, так что хост получает обратно то, что вложил.

У полосы один слот подсказки с четырьмя состояниями: идёт поиск (загрузка, ещё ничего не разрешено), совпадений нет (непустой запрос), текст заглушки (пустой запрос) и никакой подсказки, когда строки есть.

`[D]` **Rust не владеет ничем из этого тайминга.** Рендер здесь не может запустить асинхронную задачу, поэтому движок принадлежит хосту: `semantic` объявляет плечо, `semantic_results` и `semantic_loading` несут его вывод, а `on_select` возвращает весь `SemanticSearchItem` (Vue возвращает `raw`, который элемент Rust несёт в собственном поле `raw`, так что ничего не теряется). Дребезг (debounce) в 120 мс тоже принадлежит хосту: Vue планирует его через свою шину cron, поле Rust сообщает о каждом нажатии клавиши в `on_query_change`, а хост записывает `debounced_query`, когда срабатывает его собственный таймер. Сброс запроса и семантического состояния на границе открытия тоже принадлежит хосту — очищай их сам, когда открываешь окно.

```hikari rust
rsx! {
    KeywordSearchModal {
        open: true,
        title: Some("Ask your drive".to_string()),
        semantic: true,
        semantic_loading: true,
        searching_text: Some("Asking the index…".to_string()),
        debounced_query: "quarterly revenue".to_string(),
    }
}
```

Состояние «сначала загрузка»: ещё ничего не разрешено, а движок всё ещё работает, поэтому полоса показывает подсказку поиска (`searching_text` или локализованное "Searching…") и ни одной строки. Переключи `semantic_loading` в `false` с пустым `semantic_results`, и тот же непустой запрос отрисует вместо неё подсказку "No matches"; заполни `semantic_results`, и каждый элемент станет кнопкой `hk-kw-search-result hk-kw-search-result-semantic`, чьё дерево по умолчанию — `hk-kw-search-semantic-head` (заголовок плюс чип оценки, например `87`%), фрагмент и источник. Передай `semantic_result_row`, чтобы заменить это дерево, и `None` для нечётких строк, чтобы получить пустую кнопку Vue без слота.

## Взаимодействие

Интерактивный пример держит флаг открытия и запрос у хоста — это та форма, которую использует сам Vue и которую хост Rust должен использовать для всего. Сторона Rust этой карточки — декларативная форма выше: снимок не запускает никаких обработчиков.

```hikari tsx
import { HkKeywordSearchModal } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const open = ref(false);
const picked = ref("Nothing picked yet.");
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };
const commands = [
  { key: "deploy", title: "Deploy the current branch" },
  { key: "rollback", title: "Roll back the last deploy" },
  { key: "rotate", title: "Rotate the signing key" },
];

export default () => (
  <div style={row}>
    <button type="button" onClick={() => { open.value = true; }}>Open finder</button>
    <span>{picked.value}</span>
    <HkKeywordSearchModal
      modelValue={open.value}
      title="Commands"
      records={commands}
      keyOf={(record: unknown) => (record as { key: string }).key}
      fieldsOf={(record: unknown) => [{ text: (record as { title: string }).title }]}
      v-slots={{
        result: ({ record }: { record: unknown }) => <span>{(record as { title: string }).title}</span>,
      }}
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
      onSelect={(record: unknown) => { picked.value = `Picked ${(record as { key: string }).key}.`; }}
    />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | — | ✓ |
| `title` | `String` | `undefined` | — |
| `placeholder` | `String` | `undefined` | — |
| `records` | `Array as PropType<unknown[]>` | `() => []` | — |
| `fieldsOf` | `Function as PropType<(rec: unknown) => { text: string; weight?: number }[]>` | `() => []` | — |
| `keyOf` | `Function as PropType<(rec: unknown) => string>` | `() => "0"` | — |
| `emptyText` | `String` | `undefined` | — |
| `semanticSearch` | <code>asPropType&lt; ((query: string) =&gt; Promise&lt;SemanticSearchItem[]&gt;) &#124; undefined &gt;([Function, null])</code> | `undefined` | — |
| `searchingText` | `String` | `undefined` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:modelValue` | `boolean` |
| `select` | `unknown` |

### Rust

**Свойства** — `KeywordSearchModal`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`, required). |
| `title` | `Option<String>` | `None` | Modal heading (Vue: `title ?? t("hikari::keywordSearch.title")` — `??` is nullish, `Some("")` stays an empty heading). |
| `placeholder` | `Option<String>` | `None` | Search-field placeholder (Vue: `placeholder ?? t(…placeholder)`). |
| `records` | `Vec<KeywordSearchRecord>` | `Vec::new()` | The searchable records (Vue: `records` + `keyOf` + `fieldsOf`). |
| `empty_text` | `Option<String>` | `None` | Empty-state text (Vue: `emptyText ?? t(…noMatches)`). |
| `searching_text` | `Option<String>` | `None` | Semantic loading text (Vue: `searchingText ?? t(…searching)`). |
| `semantic` | `bool` | `false` | The semantic arm is live (Vue derives it from `typeof semanticSearch === "function"`; the host owns the engine). |
| `semantic_results` | `Vec<SemanticSearchItem>` | `Vec::new()` | The resolved semantic hits (the host's async engine writes them). |
| `semantic_loading` | `bool` | `false` | The semantic engine's loading flag. |
| `query` | `String` | `String::new()` | The LIVE field text (Vue's local `query` ref, CONTROLLED per L48). |
| `debounced_query` | `String` | `String::new()` | The debounced text the list searches on (Vue's local `debouncedQuery` ref — the host's timer writes it). |
| `result_row` | `Option<Rc<dyn Fn(&KeywordSearchRecord) -> Element>>` | `None` | Per-row content for a fuzzy hit (Vue: the scoped `#result` slot). |
| `semantic_result_row` | `Option<Rc<dyn Fn(&SemanticSearchItem) -> Element>>` | `None` | Per-row content for a semantic hit (Vue: the scoped `#semanticResult` slot). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: `update:modelValue`). |
| `on_query_change` | `Option<EventHandler<String>>` | `None` | Fires with the field's new text (Vue: the `query` ref writer). |
| `on_debounced_query_change` | `Option<EventHandler<String>>` | `None` | Fires when the debounce window should commit (the host's timer edge). |
| `on_select` | `Option<EventHandler<KeywordSearchPick>>` | `None` | Fires with the picked record/item, then the modal asks to close (Vue: `select` + `update:modelValue(false)`). |

<!-- api:end -->

## Доступность

- Окно — это диалог [Modal](./modal.md): `role="dialog"`, `aria-modal="true"`, названный заголовком (по умолчанию локализованным "Search"). Поле и список живут в его теле.
- Поле поиска — простой `input type="text"` с заглушкой — заглушка не является подписью, поэтому назови средство поиска его `title` ("Find a space") и оставь заглушку подсказкой о формате ввода.
- Результаты — элементы `button`, а не пункты списка: Tab обходит их, а Enter выбирает. Навигации стрелками с перемещающимся фокусом нет, поэтому длинный список стоит одного Tab на строку — хост, которому нужны клавиши-стрелки, оборачивает список сам или использует другую поверхность.
- ✕ очистки — это [IconButton](./icon-button.md) с `aria-label` "Clear" (локализованным); он отрисовывается только пока запрос существует, поэтому никогда не выглядит мёртвым элементом управления.
- Подсказки пустого списка, поиска и заглушки — простой текст внутри `.hk-kw-search-empty`; задавай `emptyText` и `searchingText` формулировкой, которая говорит пользователю, что делать дальше, а не только что ничего не найдено.
- Чип оценки — декоративный текст внутри строки; доступное содержимое — собственный текст строки. Не полагайся на проценты, чтобы сообщить о ранжировании.
- На стороне Rust ✕, строки и рамка несут те же имена и роли; ловушка фокуса и восстановление фокуса — лишь декларативные атрибуты зеркала модального окна, поэтому фокус при открытии окна ставит хост.

## Связанные компоненты

- [Modal](./modal.md) — рамка, скроллер и контракт закрытия.
- [SearchInput](./search-input.md) — встроенное поле, когда результаты должны оставаться на странице.
- [SearchTrigger](./search-trigger.md) — кнопка в заголовке, открывающая поверхность поиска.
- [AutoComplete](./auto-complete.md) — привязанный список подсказок, для значения, выбираемого в поле формы.
