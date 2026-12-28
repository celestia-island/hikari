---
title: Тело настроек
icon: settings-2
component:
  layer: layer3
  group: onboarding-system
  order: 681
  parent: settings-dialog
  vue: HkSettingsBody
  rust: SettingsBody
---

# SettingsBody Тело настроек

`HkSettingsBody` — секционированная оболочка настроек без окна: левая рейка с записями разделов и правая панель, показывающая активный раздел, которую хост может смонтировать внутри собственной страницы, маршрута или выдвижной панели. Это тот кусок, который `HkSettingsDialog` оборачивает в [Modal](./modal.md), поэтому встроенная в страницу поверхность и диалог делят одну реализацию — формы, которые команды хостов лепили вручную на каждое приложение («классическая анатомия окна настроек»), теперь один компонент.

- Обращайтесь к нему, когда настройки заслуживают собственной страницы или маршрута — экран настроек телефона, страница предпочтений рабочего пространства, — и диалог был бы неверным контейнером. В окне монтируйте вместо него диалог; не оборачивайте это тело в собственное модальное окно.
- Анатомия телефона — своя вещь: ниже точки перелома семейства рейка переезжает наверх горизонтально прокручиваемой полосой, и панель следует за ней, поэтому тело, встроенное в страницу, получает ту же адаптивную оболочку, что и диалог.
- Оно презентационно по отношению к содержимому — одна панель, без хранения по разделам. Словарь того, что идёт в панель, — `SettingsGroup` / `SettingsSub` / `SettingsHint`.

## Импорт

```tsx
import { HkSettingsBody, type HkSettingsSection } from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // SettingsBodyProps, SettingsSection, VNode, VText
use tairitsu_vdom::VElement;        // wrappers around the component call
```
`HkSettingsBody` поставляется из barrel Vue под этим именем и как `HSettingsBody`, вместе с формой `HkSettingsSection`. Зеркало Rust — **член `theme::`**: `SettingsBodyProps` и `SettingsSection` публикуются prelude, а `SettingsBody` — нет. Написания, которые не собираются, проверены на этом дереве:

- `use hikari_components::theme::SettingsBody;` + `rsx! { SettingsBody { … } }` → `error: could not find SettingsBody in this scope`, потому что блок компонента разрешается против набора свойств prelude.
- `rsx! { theme::SettingsBody { … } }` и алиасированный модуль (`use hikari_components::theme as th;` + `th::SettingsBody`) → `error: unexpected token` на `::`; блокам нужен голый идентификатор.

Форма, которая собирается, — та, что используется в каждом блоке на этой странице, — вызов функции: `hikari_components::theme::SettingsBody(hikari_components::theme::SettingsBodyProps { … })` внутри помощника, возвращающего `VNode`, вставленный как дочерний `{expr}` элемента, собранного вручную. Всеохватный `use hikari_components::*;`, открывающий каждый пример, нельзя обогнать более поздним `use`, поэтому никакой алиас не починит ни одно из не собирающихся написаний.

## Рейка, разделы и выбор

`sections` обязателен и упорядочен: каждая запись — `{ key, label, icon?, disabled? }`. `icon` во Vue — компонент, рендеримый в 16px на рейке; `icon` у зеркала — `Option<Element>` — vnode, который хост строит, — потому что слот в tairitsu есть элемент, а не render-функция. Отключённая запись рендерится, но активирована быть не может.

Выбор — контролируемый канал. Во Vue `section` — это `v-model:section`: свяжите его, и хост услышит `update:section` при каждом нажатии; оставьте несвязанным, и компонент держит состояние внутри. Посадочное значение по умолчанию — **первый пригодный** раздел, никогда не отключённый, — а наблюдатель Vue немедленный, поэтому открывающий, смонтировавшийся уже с диплинком на `section="network"`, побеждает это значение по умолчанию. Отключённый или неизвестный ключ никогда не активируется: диплинк на такой попадает на первый пригодный раздел вместо запертой панели.

```hikari tsx
import { HkSettingsBody, type HkSettingsSection } from "@celestia-island/hikari";
import { ref } from "vue";

const sections: HkSettingsSection[] = [
  { key: "general", label: "General" },
  { key: "network", label: "Network" },
  { key: "tokens", label: "Access tokens", disabled: true },
];
const section = ref("network");

export default () => (
  <HkSettingsBody
    sections={sections}
    section={section.value}
    navLabel="Settings sections"
    onUpdate:section={(key: string) => { section.value = key; }}
  >
    {{
      general: () => <p>Language, theme and density.</p>,
      network: () => <p>Proxy host and port.</p>,
      tokens: () => <p>Locked until the workspace is verified.</p>,
    }}
  </HkSettingsBody>
);
```

```hikari rust
fn settings_body() -> VNode {
    let sections = vec![
        hikari_components::theme::SettingsSection {
            key: "general".to_string(),
            label: "General".to_string(),
            ..Default::default()
        },
        hikari_components::theme::SettingsSection {
            key: "network".to_string(),
            label: "Network".to_string(),
            ..Default::default()
        },
        hikari_components::theme::SettingsSection {
            key: "tokens".to_string(),
            label: "Access tokens".to_string(),
            disabled: true,
            ..Default::default()
        },
    ];
    let session_body = hikari_components::theme::SettingsBody(hikari_components::theme::SettingsBodyProps {
        sections,
        section: Some("network".to_string()),
        nav_label: Some("Settings sections".to_string()),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new("Proxy host and port.")),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![session_body])
}
rsx! { div { {settings_body()} } }
```
Обе карточки идут одной дверью: связанный ключ называет панель. Vue поставляет по одному рендереру на ключ раздела, и тело выбирает `slots[active]`; зеркало принимает один элемент `children`, поэтому Rust-хост переключает содержимое панели сам — ключом он и так владеет, потому что там ключ — контролируемое свойство.

## Панель и контракт прокрутки

Панель — единственный прокрутчик тела, а десктопная рейка прокручивается независимо. Vue реализует оба как `HkScrollContainer`-ы: хром полос прокрутки оверлея заменяет нативные полосы, рейка включается в подсказку выбора (активная запись, выехавшая за полосу рейки, зажигает размытый основной край), а смена раздела сбрасывает панель наверх — приземление на наполовину прокрученной панели читается как сломанная страница. Внутри диалога собственный прокрутчик тела модального окна математически простаивает благодаря правилу высоты, которое передаёт хост, поэтому полоса прокрутки ровно одна.

Ветвь телефона управляется точкой перелома семейства: ниже неё рейка становится верхней полосой вкладок, прокручиваемой горизонтально с краевыми затуханиями, держащей активную вкладку в поле зрения и рендерящей те же состояния отключения, а панель сидит под ней с небольшим промежутком. Корень несёт `data-phone` только на этой ветви, и колоночная вёрстка таблицы стилей ключуется по присутствию атрибута.

**[D]** В зеркале рейка и панель несут встроенный ритм вьюпорта таблицы стилей вместо `HkScrollContainer` (в этой волне такого зеркала нет) и прокручиваются нативной полосой; подмена панели режет жёстко, а не морфит, и панель не сбрасывает свою прокрутку при переключении; ветвь телефона решается хостом через свойство `phone` (`settings_phone_layout(viewport_width)` — чистое правило), а не измеряется вживую; а телефонная полоса — простой центрированный ряд кнопок, потому что у `HTabs` нет зеркала. Это те четыре дельты, с которыми Rust-хост обязан считаться; всё остальное — разрешение активного раздела, классы рейки, атрибуты `aria-current` / `aria-disabled` — зеркалировано один к одному.

```hikari rust
fn settings_body_phone() -> VNode {
    let sections = vec![
        hikari_components::theme::SettingsSection {
            key: "general".to_string(),
            label: "General".to_string(),
            ..Default::default()
        },
        hikari_components::theme::SettingsSection {
            key: "network".to_string(),
            label: "Network".to_string(),
            ..Default::default()
        },
    ];
    let session_body = hikari_components::theme::SettingsBody(hikari_components::theme::SettingsBodyProps {
        sections,
        nav_label: Some("Settings sections".to_string()),
        phone: hikari_components::theme::settings_phone_layout(390),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new("Language, theme and density.")),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![session_body])
}
rsx! { div { {settings_body_phone()} } }
```
Карточка спрашивает чистый помощник, является ли 390px-вьюпорт телефоном, поэтому в примере видно то же решение, которое хост принял бы при открытии или изменении размера; несвязанный `section` затем разрешается в `general`, первый пригодный ключ.

## Встраивание отдельно против диалога

Тело намеренно пригодно без окна. На странице оно не владеет ничем вне себя — ни оверлеем, ни контрактом высоты, — поэтому собственная вёрстка хоста решает, какой высоты ему позволено вырасти; `style` в зеркале — свободная строка на корне (а во Vue — сквозная передача атрибута, и именно так диалог передаёт `--hk-settings-height`). Вклад диалога — ровно эта высота: стабильная рамка, чьё значение по умолчанию `calc(70vh - 6.5rem)` оставляет место для полосы заголовка и отступов, поэтому тело модального окна никогда не прокручивается, а панель — всегда.

Есть ещё один механизм на стороне Vue, который стоит знать перед встраиванием: тело пересылает устоявшуюся подмену панели как событие протокола таблицы стилей семейства (`hk-stepflow-swap`), которое `HkModal` превращает в переизмерение рамки. На странице ни один предок-модальное окно не слушает, и событие никуда не всплывает — безвредно, но объясняет, почему таблица стилей диалога корректно растёт, когда короткий раздел открывает высокий, и почему хост, строящий собственную рамку вокруг этого тела, должен переизмерять себя сам.

`nav_label` — доступное имя десктопной рейки — передавайте его и для ориентира, и для параллельной полосы на телефонах, берущей ту же строку.

```hikari rust
fn embedded_body() -> VNode {
    let sections = vec![hikari_components::theme::SettingsSection {
        key: "general".to_string(),
        label: "General".to_string(),
        ..Default::default()
    }];
    let session_body = hikari_components::theme::SettingsBody(hikari_components::theme::SettingsBodyProps {
        sections,
        nav_label: Some("Workspace settings".to_string()),
        style: "height:360px".to_string(),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new("Language, theme and density.")),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![session_body])
}
rsx! { div { {embedded_body()} } }
```

```hikari tsx
import { HkSettingsBody, type HkSettingsSection } from "@celestia-island/hikari";

const sections: HkSettingsSection[] = [{ key: "general", label: "General" }];

export default () => (
  <HkSettingsBody
    sections={sections}
    section="general"
    navLabel="Workspace settings"
    style={{ height: "360px" }}
  >
    {{ general: () => <p>Language, theme and density.</p> }}
  </HkSettingsBody>
);
```

Встроенная карточка закрепляет собственную высоту через `style:` вместо `--hk-settings-height` диалога, что и есть форма, которую принимает встроенное в страницу тело: блоком владеет хост, рейкой и панелью — тело.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `sections` | `Array as PropType<HkSettingsSection[]>` | — | ✓ |
| `section` | `String` | `undefined` | — |
| `navLabel` | `String` | `undefined` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:section` | `string` |

### Rust

**Свойства** — `SettingsBody`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `sections` | `Vec<SettingsSection>` | `[]` | Rail entries, in rail order. |
| `section` | `Option<String>` | `None` | Active section key (Vue: `v-model:section`; `None` = unbound — the first usable section, re-resolved every render). |
| `nav_label` | `Option<String>` | `None` | Accessible name for the rail navigation. |
| `phone` | `bool` | `false` | Host-decided phone layout (see `settings_phone_layout` and the header deltas). |
| `style` | `String` | `""` | Host style for the root (the dialog's `--hk-settings-height` rides here; Vue's attribute fallthrough). |
| `on_section_change` | `Option<EventHandler<String>>` | `None` | Fired when a rail entry is pressed (Vue: `update:section`); the host writes the key back into `section`. |
| `children` | `Element` | `(empty)` | The ACTIVE section's pane content (Vue: the per-section slots — see the header deltas). |

<!-- api:end -->
## Доступность

- Десктопная рейка — `<nav>`, названный `nav_label`; без свойства это всё равно навигационный ориентир, но безымянный, поэтому поверхность настроек с несколькими навигациями на странице была бы неоднозначной. На телефонах полоса берёт то же имя.
- Записи — настоящие элементы `<button type="button">`: активная несёт `aria-current="true"`, отключённая — `disabled` плюс `aria-disabled="true"`, и её обработчик возвращается до порождения события. Значки рейки сидят в `aria-hidden`-span, поэтому имя даёт подпись.
- Активный раздел разрешается в первую *пригодную* запись, поэтому панель, в которую попадает пользователь клавиатуры или скринридера, никогда не заперта, а диплинк на отключённый или неизвестный ключ разрешается в ту же пригодную запись вместо показа мёртвой панели.
- Сама панель не несёт ни роли, ни имени; то, что рендерит в ней хост, должно начинаться с заголовка (`SettingsGroup` и его `h3` — задуманные), чтобы у содержимого была собственная структура.
- Vue сбрасывает прокрутку панели при переключении раздела и держит активную вкладку телефона в поле зрения; зеркало не делает ни того ни другого, поэтому хост, переключающий панели на поверхности Rust, должен сам сбрасывать своё положение прокрутки.
- Ничто в теле не объявляет смену раздела помимо переезда `aria-current` на кнопке; хост, который хочет, чтобы смена была озвучена, должен перевести фокус в заголовок новой панели.

## Связанные компоненты

- [SettingsDialog](./settings-dialog.md) — окно, которое оборачивает это тело, и где живут стабильная высота рамки и контракт закрытия модального окна.
