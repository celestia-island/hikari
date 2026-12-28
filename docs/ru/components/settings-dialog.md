---
title: Диалог настроек
icon: settings
component:
  layer: layer3
  group: onboarding-system
  order: 680
  vue: HkSettingsDialog
  rust: SettingsDialog
---

# SettingsDialog Диалог настроек

`HkSettingsDialog` — классическое окно настроек: [Modal](./modal.md), чьё тело — левый рельс записей разделов и правая панель, показывающая содержимое активного раздела, со стабильной высотой рамки, чтобы собственная полоса прокрутки модального окна никогда не соперничала с полосой панели. Это тонкая обёртка над `SettingsBody` — тело можно смонтировать на странице, диалог — то же тело внутри окна — а два контентных примитива, которые кладут в панель, — `SettingsGroup` и `SettingsSub`, с `SettingsHint` для приглушённой строки пояснения под элементом управления.

- Прибегай к нему, когда у конфигурации больше одного раздела и пользователю нужно переходить между ними, не теряя страницу под окном. Одна форма — это простое модальное окно; *поверхность* настроек — это оно.
- Ниже 768px та же оболочка переворачивается в верхнюю полосу вкладок разделов над панелью; хост, которому нужна на телефонах **страница** настроек, рендерит `SettingsBody` в собственном маршруте и этот диалог там не монтирует вовсе.
- Rust-зеркало — компонент `theme::`: `SettingsDialog`, `SettingsBody`, `SettingsGroup`, `SettingsSub` и `SettingsHint` все являются членами `hikari_components::theme`, и раздел об импорте разбирает, во что это обходится во фрагменте.

## Импорт

```tsx
import {
  HkSettingsDialog,
  HkSettingsBody,
  HkSettingsGroup,
  HkSettingsSub,
  HkSettingsHint,
  type HkSettingsSection,
} from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // SettingsDialogProps, SettingsSection, SettingsBodyProps, SettingsGroupProps
use tairitsu_vdom::{VElement, VNode, VText}; // wrappers, fragments and text nodes
```

Barrel-модуль Vue экспортирует всё семейство и форму `HkSettingsSection`. Сторона Rust — та, где написание имеет значение: имена из prelude — это типы **свойств** (`SettingsDialogProps`, `SettingsBodyProps`, `SettingsGroupProps`, …), тогда как сами компоненты живут в `theme::` и достижимы только по полностью квалифицированному пути. Компиляция альтернатив против этого дерева:

- `rsx! { SettingsDialog { … } }` после `use hikari_components::theme::SettingsDialog;` → `error: could not find SettingsDialog in this scope`; макрос разрешает блоки компонентов через prelude, который публикует `SettingsDialogProps` и ничего с именем `SettingsDialog`.
- `rsx! { theme::SettingsDialog { … } }` и `use hikari_components::theme as th;` + `th::SettingsDialog` → `error: unexpected token` на `::`; блоки принимают простые идентификаторы.
- Более поздний `use` не может победить сквозной `use hikari_components::*;`, с которого начинается каждый пример, поэтому ни алиас, ни повторный импорт этого не исправляют.

Компилируемая форма — вызов: `hikari_components::theme::SettingsDialog(hikari_components::theme::SettingsDialogProps { … })`, вызываемый внутри помощника, возвращающего `VNode`, с помощником, встроенным как дочерний элемент `{expr}`. `SettingsSection` — простая структура данных в реэкспорте корня крейта и пути не требует.

## Окно, рельс и высота рамки

`open` управляемое со значением по умолчанию `false` и рендерит пустой vnode, пока закрыто; ✕ и нажатие по оверлею возвращаются через `on_open_change(false)`. `width` по умолчанию равно стандарту настроек `58rem`, а `height` описывает **стабильную оболочку**, внутри которой прокручивается панель: его значение по умолчанию `calc(70vh - 6.5rem)` учитывает панель заголовка плюс отступы, и диалог записывает его как пользовательское свойство `--hk-settings-height` на корне тела. Поскольку высота рамки стабильна, скроллер тела модального окна остаётся праздным, и панель — единственная полоса прокрутки.

`sections` — это рельс, по порядку: каждая запись имеет `key` (он же идентичность, по которой отслеживается активный раздел), `label`, необязательный `icon` и флаг `disabled`. Стартовый по умолчанию раздел — **первый пригодный**, никогда не отключённый, а отключённый или неизвестный ключ никогда не активируется — глубокая ссылка на запертую панель попадает на первый пригодный раздел, вместо того чтобы открыть мёртвую. Содержимое панели — один слот: Vue рендерит `slots[activeKey]`, поэтому хост поставляет по рендереру на каждый ключ раздела; Rust-зеркало принимает один элемент `children`, и его переключает хост, потому что активный ключ там — управляемое свойство.

```hikari rust
fn settings_window() -> VNode {
    let sections = vec![
        hikari_components::theme::SettingsSection {
            key: "appearance".to_string(),
            label: "Appearance".to_string(),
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
    let dialog = hikari_components::theme::SettingsDialog(hikari_components::theme::SettingsDialogProps {
        open: true,
        title: "Settings".to_string(),
        sections,
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new("Appearance controls")),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![dialog])
}
rsx! { div { {settings_window()} } }
```

```hikari tsx
import { HkSettingsDialog, type HkSettingsSection } from "@celestia-island/hikari";
import { ref } from "vue";

const sections: HkSettingsSection[] = [
  { key: "appearance", label: "Appearance" },
  { key: "network", label: "Network" },
  { key: "tokens", label: "Access tokens", disabled: true },
];
const section = ref("network");

export default () => (
  <HkSettingsDialog
    modelValue
    title="Settings"
    width="58rem"
    sections={sections}
    section={section.value}
    navLabel="Settings sections"
    onUpdate:modelValue={() => {}}
    onUpdate:section={(key: string) => { section.value = key; }}
    v-slots={{
      appearance: () => <p>Language, theme and density.</p>,
      network: () => <p>Proxy host and port.</p>,
      tokens: () => <p>Locked until the workspace is verified.</p>,
    }}
  />
);
```

Без привязанного `section` зеркало разрешает активный ключ на каждом рендере: здесь `appearance`, потому что `tokens` отключён, а `network` только второй. Отключённая запись всё равно рендерится в рельсе, неся `disabled` и `aria-disabled`, а её нажатие — пустая операция.

## Состояние раздела, телефонная полоса и отличия

Выбор управляется через `section` + `on_section_change` в зеркале и `v-model:section` во Vue. Нажатие в рельсе испускает ключ, и хост записывает его назад; защита применяется на обеих сторонах, поэтому отключённую запись нельзя выбрать даже нажатием, проскользнувшим мимо кнопки. Отвязка ключа во Vue — это режим «внутреннего состояния»; в зеркале непривязанный `section` просто каждый рендер заново разрешается в первый пригодный ключ.

`phone` — ветвь макета оболочки. Vue выводит её из `useBreakpoint` (`window.innerWidth < 768`) и переключает вживую при изменении размера; у зеркала нет хука точки перелома, и оно берёт ответ у хоста — чистое правило, которое нужно вызвать, — `settings_phone_layout(viewport_width)`. На телефоне настольный рельс становится верхней полосой, а корень получает атрибут `data-phone`, на который опирается столбцовый макет таблицы стилей; на настольном атрибут отсутствует вовсе.

**[D]** Отличия зеркала, все — следствие «никакого по-экземплярного состояния, никаких таймеров» в этом выпуске: зеркала `HkScrollContainer` нет, поэтому рельс и панель несут ритм вьюпорта таблицы стилей инлайн и прокручиваются нативной полосой; подмена панели режется жёстко, а не морфится (нет `HkTransitionContainer`), и панель не сбрасывает собственную прокрутку при переключении; телефонная полоса — простая центрированная полоса кнопок, потому что у `HTabs` нет зеркала; и один элемент `children` заменяет по-раздельный канал слотов Vue. Сам диалог сохраняет ту же делегацию: заголовок, `width` и `contentClass="hk-settings-host"` передаются зеркалированному `Modal`.

```hikari rust
fn settings_window_phone() -> VNode {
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
    let dialog = hikari_components::theme::SettingsDialog(hikari_components::theme::SettingsDialogProps {
        open: true,
        title: "Settings".to_string(),
        sections,
        section: Some("network".to_string()),
        nav_label: Some("Settings sections".to_string()),
        phone: true,
        height: "calc(100vh - 4rem)".to_string(),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new("Network controls")),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![dialog])
}
rsx! { div { {settings_window_phone()} } }
```

```hikari tsx
import { HkSettingsDialog, HkSettingsGroup, HkSettingsSub, HkSettingsHint, type HkSettingsSection } from "@celestia-island/hikari";

const sections: HkSettingsSection[] = [
  { key: "network", label: "Network" },
  { key: "appearance", label: "Appearance" },
];

export default () => (
  <HkSettingsDialog
    modelValue
    title="Settings"
    height="calc(70vh - 6.5rem)"
    sections={sections}
    section="network"
    navLabel="Settings sections"
    onUpdate:modelValue={() => {}}
    onUpdate:section={() => {}}
    v-slots={{
      network: () => (
        <HkSettingsGroup title="Network">
          <p>Requests leave this workspace through one transport.</p>
          <HkSettingsSub title="Proxy">
            <HkSettingsHint>Applies to every outgoing request.</HkSettingsHint>
          </HkSettingsSub>
        </HkSettingsGroup>
      ),
      appearance: () => <p>Language, theme and density.</p>,
    }}
  />
);
```

Телефонная карточка прибивает раздел к `network` (привязанный и пригодный ключ, поэтому он побеждает стартовый по умолчанию), называет навигацию для вспомогательных технологий и просит оболочку повыше. Больше в диалоге ничего не меняется — ветвь решает хост, а не медиазапрос.

## Контентные примитивы: Group, Sub и Hint

Три компонента словаря намеренно глупы: `SettingsGroup` — это `section` с необязательным заголовком `h3`, карточка, в которой живёт набор элементов управления; `SettingsSub` — `div` с необязательным заголовком `h4` для заголовочного блока внутри этой карточки; `SettingsHint` — `p` для единственного приглушённого предложения под элементом управления. Их заголовки необязательны по тексту: Vue пропускает узел заголовка, когда он ложный, а зеркало пропускает его, когда строка пуста, — пустая строка не рендерит заголовок *ни в одном из них*.

Ни один из них ничего не хранит и не читает контекст, поэтому их можно использовать в любой панели, на простой странице или вкладывать друг в друга в любом порядке, нужном копии. Диалог их не требует — он рендерит то, что производит слот панели, — но именно их использование сохраняет поверхности настроек вид поверхности настроек, а не свалки форм.

```hikari rust
fn pane_content() -> VNode {
    let group = hikari_components::theme::SettingsGroup(hikari_components::theme::SettingsGroupProps {
        title: Some("Network".to_string()),
        children: tairitsu_vdom::VNode::Fragment(vec![
            hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
                title: Some("Proxy".to_string()),
                children: tairitsu_vdom::VNode::Fragment(vec![
                    hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
                        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                            "Applies to every outgoing request.",
                        )),
                    }),
                ]),
            }),
        ]),
    });
    tairitsu_vdom::VNode::Fragment(vec![group])
}
rsx! { div { {pane_content()} } }
```

```hikari tsx
import { HkSettingsGroup, HkSettingsSub, HkSettingsHint } from "@celestia-island/hikari";

export default () => (
  <div style={{ width: "360px" }}>
    <HkSettingsGroup title="Network">
      <HkSettingsSub title="Proxy">
        <HkSettingsHint>Applies to every outgoing request.</HkSettingsHint>
      </HkSettingsSub>
    </HkSettingsGroup>
  </div>
);
```

Карточка — ровно то содержимое, которое `children` внёс бы в окно выше: группа с заголовком «Network», подблок с заголовком «Proxy» и подсказка под ним. Вложенность — через `VNode::Fragment`, потому что каждый из трёх принимает `children: Element`, а у зеркала нет синтаксиса слотов для стопки соседей.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `false` | — |
| `title` | `String` | `""` | — |
| `width` | `String` | `"58rem"` | — |
| `sections` | `Array as PropType<HkSettingsSection[]>` | — | ✓ |
| `section` | `String` | `undefined` | — |
| `navLabel` | `String` | `undefined` | — |
| `height` | `String` | `"calc(70vh - 6.5rem)"` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:modelValue` | `boolean` |
| `update:section` | `string` |

### Rust

**Свойства** — `SettingsDialog`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `title` | `String` | `""` | Modal title (Vue default `""`). |
| `width` | `String` | `"58rem".to_string()` | Modal max-width (CSS value or HkModal preset; Vue default `"58rem"`). |
| `sections` | `Vec<SettingsSection>` | `[]` | Rail entries — passed through to the body. |
| `section` | `Option<String>` | `None` | Active section key (Vue: `v-model:section`). |
| `nav_label` | `Option<String>` | `None` | Accessible name for the rail navigation. |
| `height` | `String` | `"calc(70vh - 6.5rem)".to_string()` | Shell height — the stable frame the pane scrolls inside (Vue default `"calc(70vh - 6.5rem)"`). |
| `phone` | `bool` | `false` | Host-decided phone layout (forwarded to the body). |
| `children` | `Element` | `(empty)` | The ACTIVE section's pane content. |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired when the user asks to close (Vue: `update:modelValue`). |
| `on_section_change` | `Option<EventHandler<String>>` | `None` | Fired when a rail entry is pressed (Vue: `update:section`); the host writes the key back into `section`. |

<!-- api:end -->

## Доступность

- Окно — зеркалированный `Modal`: `role="dialog"`, `aria-modal="true"` и `aria-label` из заголовка. `title` здесь по умолчанию — пустая строка, поэтому передай его: у окна настроек без заголовка нет доступного имени.
- Настольный рельс — это `<nav>`, и он берёт доступное имя из `nav_label` (свойство, а не жёстко заданная строка), поэтому скринридер объявляет его как «Settings sections», а не как анонимный навигационный регион. Без подписи он всё равно остаётся ориентиром, но безымянным.
- Записи рельса — настоящие элементы `<button type="button">`. Активная несёт `aria-current="true"`; отключённая несёт `disabled`, `aria-disabled="true"` и обработчик нажатия, который возвращается сразу, поэтому она объявляется, присутствует и не может активироваться. Подпись — текст кнопки, а значок сидит в span `aria-hidden`.
- Стартовый по умолчанию раздел — первый *пригодный*, поэтому панель, в которую попадает клавиатурный пользователь, никогда не мёртвая; глубокая ссылка на отключённый или неизвестный ключ разрешается в тот же первый пригодный раздел, вместо того чтобы показать запертую панель.
- На телефонах навигация становится полосой тех же кнопок над панелью; ветвь объявляется размещением и панелью, следующей за ней, а атрибут `data-phone` только презентационный.
- Три контентных примитива рендерят `section > h3`, `div > h4` и `p`. Они дают панели контур заголовков, и именно это делает длинную панель настроек навигируемой — сохраняй заголовки, не сплющивай их в стилизованный текст.

## Связанные компоненты

- [Modal](./modal.md) — рамка окна, которой этот диалог делегирует ширину, ✕, нажатие по оверлею, Escape и машинерию фокуса.
