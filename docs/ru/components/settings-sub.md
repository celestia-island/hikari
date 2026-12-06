---
title: Подраздел настроек
icon: folder-dot
component:
  layer: layer3
  group: onboarding-system
  order: 683
  parent: settings-dialog
  vue: HkSettingsSub
  rust: SettingsSub
---

# SettingsSub Подраздел настроек

`HkSettingsSub` — озаглавленный подблок внутри карточки настроек: `div` с необязательным заголовком `h4`, за которым следуют элементы управления, принадлежащие этой подтеме. Он сидит на уровень ниже `HkSettingsGroup` — карточка несёт тему раздела, подблок несёт одну её грань (прокси под сетью, звуковые сигналы под уведомлениями) — и принадлежит тому же словарю, что `SettingsHint` для приглушённой строки под элементом управления.

- Используйте его, когда одна карточка действительно держит две группы элементов управления с разными подписями. Если два набора ничем не различаются, обычных абзацев внутри карточки достаточно, и лишний заголовок лишь удлиняет оглавление.
- Это не карточка: в таблице стилей настроек он не рисует собственной рамки, поэтому подблок внутри карточки читается как блок этой карточки, а не как второй блок.
- Замыкающие части — `SettingsGroup` для карточки и `SettingsHint` для пояснительной строки; страницы по их slug не входят в этот выпуск, используйте короткие имена.

## Импорт

```tsx
import { HkSettingsSub } from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // SettingsSubProps, VNode, VText
use tairitsu_vdom::VElement;        // wrappers around the component call
```
`HkSettingsSub` есть в barrel Vue сам собой и как `HSettingsSub`. На стороне Rust `SettingsSub` — **член `theme::`**: в prelude только `SettingsSubProps`. Собранные на этом дереве, естественные написания не собираются:

- `use hikari_components::theme::SettingsSub;` + `rsx! { SettingsSub { … } }` → `error: could not find SettingsSub in this scope`; блок компонента разрешается против набора свойств prelude.
- `rsx! { theme::SettingsSub { … } }` или алиас модуля плюс `th::SettingsSub` → `error: unexpected token` на `::`; блоки принимают только голый идентификатор.

Рабочая форма — вызов с полным путём: `hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps { … })` в помощнике, возвращающем `VNode`, вставленный как дочерние `{expr}` элемента. И поскольку каждый пример открывается всеохватным `use hikari_components::*;`, более поздний `use` имени затеняется, поэтому ни одно из не собирающихся написаний нельзя починить повторным импортом.

## Озаглавленный подблок

`title` необязателен, и блок рендерится всегда. С непустым заголовком компонент выдаёт `h4.hk-settings-sub-title` и затем дочерние элементы; с незаданным или пустым заголовком заголовка нет, и блок начинается со своего первого дочернего элемента. Проверка во Vue — на истинность, в зеркале — на непустоту: тот же результат для любого входа, который хост реалистично может передать.

Уровень заголовка и есть суть компонента. Панель настроек, сложенная как `SettingsGroup` (`h3`) → `SettingsSub` (`h4`), даёт вспомогательным технологиям двухуровневое оглавление под собственным заголовком диалога, что и делает длинную панель навигируемой по заголовкам, а не по Tab.

```hikari tsx
import { HkSettingsSub } from "@celestia-island/hikari";

export default () => (
  <HkSettingsSub title="Proxy">
    <p>Host and port of the HTTP proxy.</p>
    <p>Credentials are stored with the workspace, not in this form.</p>
  </HkSettingsSub>
);
```

```hikari rust
fn sub_block() -> VNode {
    let block = hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
        title: Some("Proxy".to_string()),
        children: tairitsu_vdom::VNode::Fragment(vec![
            tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                "Host and port of the HTTP proxy.",
            )),
            tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                "Credentials are stored with the workspace, not in this form.",
            )),
        ]),
    });
    tairitsu_vdom::VNode::Fragment(vec![block])
}
rsx! { div { {sub_block()} } }
```
Карточка Rust складывает два своих абзаца в `VNode::Fragment`, потому что `children` — один `Element`, а не список. Карточка Vue передаёт их обычными дочерними элементами.

## Вложенность в карточку

Обычное использование — подблок внутри группы, и это сочетание и есть то, как выглядит настоящая карточка настроек: вводное предложение, общие элементы управления, затем один озаглавленный набор на грань, каждый со своими строками подсказок. Ничто не навязывает вложенность — подблок это простой `div`, — но пребывание внутри карточки держит промежутки панели регулярными, потому что правила таблицы стилей написаны для этой вложенности.

Подблок можно использовать и сам по себе на поверхности, не являющейся настройками, потому что это только `div` плюс необязательный `h4`. Так панель предпочтений, встроенная в другую страницу, всё равно получает озаглавленное подразделение, не втягивая весь диалог.

```hikari tsx
import { HkSettingsGroup, HkSettingsSub, HkSettingsHint } from "@celestia-island/hikari";

export default () => (
  <HkSettingsGroup title="Network">
    <p>Requests leave this workspace through one transport.</p>
    <HkSettingsSub title="Proxy">
      <p>Host and port of the HTTP proxy.</p>
      <HkSettingsHint>Applies to every outgoing request.</HkSettingsHint>
    </HkSettingsSub>
    <HkSettingsSub title="Certificates">
      <p>A pinned certificate replaces the system trust store.</p>
    </HkSettingsSub>
  </HkSettingsGroup>
);
```

```hikari rust
fn network_card() -> VNode {
    let hint = hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Applies to every outgoing request.",
        )),
    });
    let proxy = hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
        title: Some("Proxy".to_string()),
        children: tairitsu_vdom::VNode::Fragment(vec![
            tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new("Host and port of the HTTP proxy.")),
            hint,
        ]),
    });
    let certs = hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
        title: Some("Certificates".to_string()),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "A pinned certificate replaces the system trust store.",
        )),
    });
    let card = hikari_components::theme::SettingsGroup(hikari_components::theme::SettingsGroupProps {
        title: Some("Network".to_string()),
        children: tairitsu_vdom::VNode::Fragment(vec![
            tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                "Requests leave this workspace through one transport.",
            )),
            proxy,
            certs,
        ]),
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {network_card()} } }
```
Две грани под одной темой, у одной из них есть подсказка — пара h3/h4 в оглавлении и есть то, между чем прыгает читатель. Сторона Rust строит снизу вверх ради читаемости; отрендеренное дерево — та же вложенность.

## Блоки без заголовка и дельты зеркала

Без заголовка подблок всё равно выдаёт свою обёртку `div.hk-settings-sub`, что и стоит использовать хосту, когда нужны промежутки подблока из таблицы стилей без видимой подписи: набор полей, которые принадлежат друг другу, но не имеют имени, достойного печати. Vue пропускает в этом случае только `h4`, никогда не обёртку, и зеркало делает то же, поэтому блочная модель стабильна и у хостов, озаглавливающих свои наборы, и у тех, кто нет.

**[D]** Зеркало выставляет `settings_sub_node(title, children)` чистым рендерером рядом с компонентом, чтобы хост мог построить идентичный блок вне дерева. Оно ещё и не несёт таблицы стилей: правила `.hk-settings-sub*` приходят с таблицей стилей настроек, которую регистрируют диалог и тело, поэтому подблок, отрендеренный на странице, где ни то ни другое не смонтировано, выглядит как нестилизованный `div` с `h4`. Это факт упаковки семейства, а не дефект этого компонента, но именно он удивляет хостов, встраивающих кусок словаря отдельно.

```hikari tsx
import { HkSettingsSub } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkSettingsSub>
      <p>Untitled: the wrapper and its spacing survive, the heading does not.</p>
    </HkSettingsSub>
    <HkSettingsSub title="">
      <p>An empty title is treated the same way — no heading node.</p>
    </HkSettingsSub>
  </div>
);
```

```hikari rust
fn bare_blocks() -> VNode {
    let plain = hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
        title: None,
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Untitled: the wrapper and its spacing survive, the heading does not.",
        )),
    });
    let empty = hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
        title: Some(String::new()),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "An empty title is treated the same way — no heading node.",
        )),
    });
    tairitsu_vdom::VNode::Fragment(vec![plain, empty])
}
rsx! { div { {bare_blocks()} } }
```
Обе карточки показывают, что «не задано» и «пустая строка» схлопываются в один и тот же рендеринг, что важно для хоста, интерполирующего заголовок из переменной: ему никогда не нужно особо обрабатывать `""`.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `title` | `String` | `undefined` | — |

### Rust

**Свойства** — `SettingsSub`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `title` | `Option<String>` | `None` | — |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->
## Доступность

- С заголовком блок рендерит настоящий `h4`, на уровень ниже `h3` карточки, поэтому у панели есть подлинное двухуровневое оглавление. Без заголовка заголовка нет вовсе — тогда блок ничего не вносит в оглавление и достижим только как содержимое, что и есть задуманное использование для безымянного набора.
- Текст заголовка — строка `title` дословно; ничто её не локализует, поэтому переведённый интерфейс должен переводить в хосте.
- Компонент не добавляет ни роли, ни ориентира, ни остановки Tab. Всё фокусируемое внутри приходит от дочерних элементов, а сам блок никогда не берёт фокус, не объявляет состояние занятости и не мешает окружающей семантике формы.
- Поскольку обёртка — `div`, подблок не является ориентиром: скринридер не может прыгнуть к нему как к региону. Заголовок — единственная ручка навигации, и именно поэтому его стоит задавать, когда у набора есть имя.
- Стилизация `.hk-settings-sub*` поставляется с таблицей стилей настроек, а не с этим компонентом, поэтому подблок вне поверхности настроек рендерится как простая разметка — сначала структура, убор только в панели настроек.

## Связанные компоненты

- [SettingsDialog](./settings-dialog.md) — окно, чью панель заполняют эти блоки, и компонент, приносящий таблицу стилей настроек, на которую опираются классы блока.
