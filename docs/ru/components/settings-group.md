---
title: Группа настроек
icon: square-library
component:
  layer: layer3
  group: onboarding-system
  order: 682
  parent: settings-dialog
  vue: HkSettingsGroup
  rust: SettingsGroup
---

# SettingsGroup Группа настроек

`HkSettingsGroup` — карточка, в которой живёт один набор элементов управления внутри панели настроек: элемент `section`, несущий необязательный заголовок `h3` и затем всё, что положит в него вызывающий. Это один из трёх примитивов содержимого поверхности настроек — другие это `SettingsSub` для озаглавленного блока внутри карточки и `SettingsHint` для приглушённой строки под элементом управления, — и его используют [SettingsDialog](./settings-dialog.md) и любая страница, монтирующая тело настроек напрямую.

- Озаглавленная карточка в панели конфигурации, панели предпочтений или теле страницы раздела. Одна карточка на тему («Сеть», «Внешний вид», «Уведомления»), с элементами управления под ней.
- Для подписанного подблока внутри карточки — «Прокси» под «Сетью» — обратитесь к `SettingsSub`; для предложения, объясняющего элемент управления, — `SettingsHint`. Эти две страницы по slug не входят в этот выпуск, используйте короткие имена.
- Группа презентационна: она ничего не хранит, не читает контекст, не регистрирует собственных стилей и может быть вложена во что угодно, что принимает блок уровня `div`.

## Импорт

```tsx
import { HkSettingsGroup } from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*;   // SettingsGroupProps, VNode, VText
use tairitsu_vdom::VElement;          // wrappers around the component call
```
`HkSettingsGroup` экспортируется из barrel Vue под полным именем и псевдонимом `HSettingsGroup`. На стороне Rust `SettingsGroup` — **член `theme::`**: prelude публикует `SettingsGroupProps`, но никогда сам компонент. Собранные на этом дереве, очевидные написания как раз и не собираются:

- `use hikari_components::theme::SettingsGroup;` + `rsx! { SettingsGroup { … } }` → `error: could not find SettingsGroup in this scope` — блок разрешается через prelude, в котором есть только тип свойств.
- `rsx! { theme::SettingsGroup { … } }` (или алиас `theme as th` и затем `th::SettingsGroup`) → `error: unexpected token` на `::`; блок принимает голый идентификатор, а не путь.

Форма, которая собирается, — путь вызова: `hikari_components::theme::SettingsGroup(hikari_components::theme::SettingsGroupProps { … })`, вызываемый в помощнике, возвращающем `VNode`, и этот помощник вставлен как дочерний `{expr}` настоящего элемента. Заметьте, что всеохватный `use hikari_components::*;` в начале каждого примера нельзя обогнать более поздним `use`, поэтому ничто не починит два не собирающихся написания.

## Озаглавленная карточка

`title` необязателен. Когда он задан **непустой** строкой, карточка рендерит `h3.hk-settings-group-title` и затем дочерние элементы; когда он не задан или пуст, узла заголовка нет вовсе — блок всё равно рендерится, он просто начинается с первого дочернего элемента. Это вся поверхность свойств, и это намеренно: компонент даёт вам карточку и уровень заголовка, а не вёрстку того, что внутри неё.

Поскольку заголовок — это `h3`, панель настроек, сложенная из групп, имеет настоящее оглавление третьего уровня, что и позволяет пользователю скринридера прыгать между темами вместо перебора Tab'ом каждого элемента управления. `SettingsSub` продолжает это оглавление на `h4`.

```hikari tsx
import { HkSettingsGroup } from "@celestia-island/hikari";

export default () => (
  <HkSettingsGroup title="Network">
    <p>Requests go through the proxy configured below.</p>
  </HkSettingsGroup>
);
```

```hikari rust
fn group() -> VNode {
    let card = hikari_components::theme::SettingsGroup(hikari_components::theme::SettingsGroupProps {
        title: Some("Network".to_string()),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Requests go through the proxy configured below."
        )),
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {group()} } }
```
Обе карточки — одна и та же `section` с тем же `h3` и одним абзацем внутри. Сторона Rust пишет дочерний элемент как `children:`, потому что слот в tairitsu — это `Element`, а не список детей.

## Карточка без заголовка

Опущенный `title` (или пустая строка) убирает заголовок и сохраняет рамку. Это форма для случая, когда окружающая панель уже несла заголовок раздела, — диалог, чей активный раздел «Сеть», не нуждается в том, чтобы каждая карточка под ним повторяла это слово, — или когда карточка — устройство группировки для набора строк, а не озаглавленная тема.

Случаи пустой строки и отсутствия дают один результат в обеих реализациях: Vue проверяет заголовок на истинность, решая, рендерить ли `h3`, а зеркало фильтрует по `!text.is_empty()`. Поэтому хост, передающий `Some("")` из переменной, получает отсутствие заголовка, а не пустой, что и есть более предсказуемый из двух возможных контрактов.

```hikari tsx
import { HkSettingsGroup, HkSettingsSub } from "@celestia-island/hikari";

export default () => (
  <HkSettingsGroup>
    <p>Untitled: the pane's own heading already names this section.</p>
    <HkSettingsSub title="Proxy">
      <p>A titled block still gets its h4 inside an untitled card.</p>
    </HkSettingsSub>
  </HkSettingsGroup>
);
```

```hikari rust
fn untitled_group() -> VNode {
    let inner = hikari_components::theme::SettingsSub(
        hikari_components::theme::SettingsSubProps {
            title: Some("Proxy".to_string()),
            children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                "A titled block still gets its h4 inside an untitled card.",
            )),
        },
    );
    let card = hikari_components::theme::SettingsGroup(hikari_components::theme::SettingsGroupProps {
        title: None,
        children: tairitsu_vdom::VNode::Fragment(vec![
            tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                "Untitled: the pane's own heading already names this section.",
            )),
            inner,
        ]),
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {untitled_group()} } }
```
Вложенность показывает задуманную иерархию: карточка без заголовка, держащая текст тела плюс озаглавленный подблок. Обёртка-фрагмент — способ, которым зеркало складывает два соседа, поскольку `children` — один `Element`.

## Композиция в панели и дельты зеркала

Из группы сделана панель настроек. Практичная панель выглядит так: одна карточка на тему, каждая с коротким вводным предложением, элементами управления и строками `SettingsHint` под теми элементами, которым нужно объяснение; подблоки внутри карточки, когда у одной темы две аудитории (скажем, настройки прокси и настройки сертификатов). Диалог ничего этого не навязывает — его слот панели рендерит что угодно, что породит хост, — но именно этот словарь удерживает хост от переизобретения тех же блоков встроенными стилями.

**[D]** Зеркало отличается от Vue в трёх небольших, документированных отношениях. Есть чистый рендерер `settings_group_node(title, children)`, экспортируемый рядом с компонентом, чтобы хост мог построить идентичную карточку вне дерева (скажем, для виртуализированного списка), а не только через монтирование. Шлюз заголовка — явная проверка на пустую строку, а не проверка на истинность, поэтому хост, интерполирующий пустую строку в свойство, не получает заголовка ни на одном языке. И компонент не несёт собственной таблицы стилей ни на одном языке; правила `.hk-settings-group*` приходят из таблицы стилей настроек, вложенной в диалог, что значит, что страница, монтирующая группу **без** монтирования `SettingsBody` или `SettingsDialog`, получает разметку, но не убор.

```hikari tsx
import { HkSettingsGroup, HkSettingsSub, HkSettingsHint } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkSettingsGroup title="Network">
      <p>Requests go through the proxy below.</p>
      <HkSettingsSub title="Proxy">
        <p>Host and port of the HTTP proxy.</p>
      </HkSettingsSub>
      <HkSettingsHint>Applies to every outgoing request.</HkSettingsHint>
    </HkSettingsGroup>
    <HkSettingsGroup title="Appearance">
      <p>Theme and density follow the workspace defaults.</p>
    </HkSettingsGroup>
  </div>
);
```

```hikari rust
fn pane() -> VNode {
    let network = hikari_components::theme::SettingsGroup(
        hikari_components::theme::SettingsGroupProps {
            title: Some("Network".to_string()),
            children: tairitsu_vdom::VNode::Fragment(vec![
                tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                    "Requests go through the proxy below.",
                )),
                hikari_components::theme::SettingsSub(
                    hikari_components::theme::SettingsSubProps {
                        title: Some("Proxy".to_string()),
                        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                            "Host and port of the HTTP proxy.",
                        )),
                    },
                ),
                hikari_components::theme::SettingsHint(
                    hikari_components::theme::SettingsHintProps {
                        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                            "Applies to every outgoing request.",
                        )),
                    },
                ),
            ]),
        },
    );
    let appearance = hikari_components::theme::SettingsGroup(
        hikari_components::theme::SettingsGroupProps {
            title: Some("Appearance".to_string()),
            children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                "Theme and density follow the workspace defaults.",
            )),
        },
    );
    tairitsu_vdom::VNode::Fragment(vec![network, appearance])
}
rsx! { div { {pane()} } }
```
Две карточки в порядке, в котором их подала бы рейка, первая несёт подблок и подсказку. Уберите вызовы `SettingsSub` и `SettingsHint`, и у вас всё равно две годные карточки — словарь складывается, но не обязателен.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `title` | `String` | `undefined` | — |

### Rust

**Свойства** — `SettingsGroup`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `title` | `Option<String>` | `None` | — |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->
## Доступность

- Карточка — настоящая `<section>` с заголовком `<h3>`, поэтому панель настроек, сложенная из групп, имеет навигируемую структуру, а не стену строк. У карточки без заголовка заголовка нет, а значит, она ничего не вносит в оглавление, — это задуманное использование только когда окружающий заголовок уже называет тему.
- Текст заголовка приходит дословно из `title`, и никакого другого доступного имени у секции нет, поэтому именно заголовок скринридер объявляет для региона. Переводить его — работа хоста; ничто в компоненте не локализует строки.
- Компонент не добавляет ни роли, ни ориентира, ни остановки Tab: это простой блок, и всё достижимое внутри приходит от дочерних элементов (`SettingsSub` продолжает оглавление на `h4`, подсказка — это `p`).
- Поскольку карточка не несёт интерактивной поверхности, фокусировать нечего и объявлять о занятости, раскрытии или отключении нечего — хост, которому нужны эти состояния, размещает элемент управления, а не карточку.
- Стилизация `.hk-settings-group*` приходит с таблицей стилей настроек, поэтому группа, смонтированная вне поверхности настроек, выглядит как нестилизованная `section` — стоит знать, прежде чем судить о виде примера, а не о его разметке.

## Связанные компоненты

- [SettingsDialog](./settings-dialog.md) — окно и рейка, которые держат эти карточки, и компонент, поставляющий таблицу стилей настроек, от которой зависят классы карточки.
