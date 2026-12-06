---
title: Подсказка настроек
icon: lightbulb
component:
  layer: layer3
  group: onboarding-system
  order: 684
  parent: settings-dialog
  vue: HkSettingsHint
  rust: SettingsHint
---

# SettingsHint Подсказка настроек

`HkSettingsHint` — небольшая приглушённая пояснительная строка под элементом управления в панели настроек: один элемент `p`, предложение, которое хост иначе впихнул бы в подсказку подписи или в плейсхолдер. Это самый маленький член словаря настроек — `SettingsGroup` для карточки, `SettingsSub` для озаглавленного блока, — и он существует для того, чтобы «зачем этот элемент управления существует» и «что произойдёт, когда вы его измените» читались простой прозой внутри панели, а не прятались за значком.

- Используйте его для следствия или оговорки, которым не место в подписи элемента управления и которые слишком длинны для атрибута подсказки: «Применяется к каждому исходящему запросу», «Требуется перезапуск рабочего пространства».
- Не используйте его как канал ошибок: подсказка — статичный текст без live region и без роли состояния, поэтому сообщение валидации принадлежит собственной поверхности ошибки поля, а не здесь.
- Он намеренно не подсказка и не поповер — ничто не открывается, ничто не наводится, ничто не фокусируется.

## Импорт

```tsx
import { HkSettingsHint } from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // SettingsHintProps, VNode, VText
use tairitsu_vdom::VElement;        // wrappers around the component call
```
`HkSettingsHint` экспортируется из barrel Vue сам собой и как `HSettingsHint`. На стороне Rust `SettingsHint` — **член `theme::`**, и в prelude входит только `SettingsHintProps`, поэтому прямые написания не собираются:

- `use hikari_components::theme::SettingsHint;` + `rsx! { SettingsHint { … } }` → `error: could not find SettingsHint in this scope` — `rsx!` разрешает блоки компонентов против набора свойств prelude, в котором есть только тип свойств.
- `rsx! { theme::SettingsHint { … } }` и алиасная форма `use hikari_components::theme as th;` + `th::SettingsHint` → `error: unexpected token` на `::`; блок компонента принимает голый идентификатор, а не путь.

Собираемое написание на этой странице — вызов: `hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps { … })` внутри помощника, возвращающего `VNode`, вставленного как дочерние `{expr}` настоящего элемента. Всеохватный `use hikari_components::*;`, открывающий каждый пример, и есть то, что затеняет любой более поздний повторный импорт, поэтому никакой алиас не починит два не собирающихся написания.

## Одно предложение под элементом управления

Компонент принимает одно свойство, и только его: `children`. Он рендерит `<p class="hk-settings-hint">` с этим содержимым внутри и больше ничего — ни обёртки-`div`, ни значка, ни скрытого узла live region. Это вся поверхность API, и это намеренно: подсказка — текст, а все решения о том, *какой* текст, — за хостом.

Класс задаёт строке приглушённое, уменьшенное начертание таблицы стилей. Всё богаче предложения — ссылка, образец кода, пара значений — всё равно работает как дочерние элементы (абзац — обычное потоковое содержимое), но хост, обнаруживающий, что кладёт в подсказку блоки, обычно тянется к `SettingsSub` взамен.

```hikari tsx
import { HkSettingsHint } from "@celestia-island/hikari";

export default () => <HkSettingsHint>Applies to every outgoing request.</HkSettingsHint>;
```

```hikari rust
fn hint() -> VNode {
    let line = hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Applies to every outgoing request.",
        )),
    });
    tairitsu_vdom::VNode::Fragment(vec![line])
}
rsx! { div { {hint()} } }
```
Обе карточки — тот же единственный абзац. Во Vue текст — слот по умолчанию; в зеркале — `children`, поэтому карточка Rust пишет его именованным полем.

## Размещение: под полем или под блоком

Подсказка принадлежит непосредственно после элемента управления, который объясняет, внутри того же блока, поэтому порядок чтения — элемент управления → следствие. Когда под одним набором полей накапливается несколько подсказок, набору обычно нужен заголовок `SettingsSub`, чтобы у группы объяснений было имя; панель с пятью безымянными приглушёнными строками сканировать труднее, чем с двумя озаглавленными наборами.

Размещение подсказки *перед* элементом управления — другое заявление: она становится вводным предложением для блока, а не сноской для поля. Оба годятся; не годится только подсказка, становящаяся единственным местом, где заявлено обязательное поведение, потому что приглушённый текст легко пропустить.

```hikari tsx
import { HkInput, HkSettingsHint, HkSettingsSub } from "@celestia-island/hikari";

export default () => (
  <HkSettingsSub title="Proxy">
    <HkInput label="Proxy host" modelValue="proxy.internal.example" />
    <HkSettingsHint>Leave blank to use the system proxy.</HkSettingsHint>
    <HkInput label="Bypass list" modelValue="localhost, 127.0.0.1" />
    <HkSettingsHint>Comma-separated hosts; wildcards are not supported.</HkSettingsHint>
  </HkSettingsSub>
);
```

```hikari rust
fn proxy_block() -> VNode {
    let first = hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Leave blank to use the system proxy.",
        )),
    });
    let second = hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Comma-separated hosts; wildcards are not supported.",
        )),
    });
    let proxy = hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
        title: Some("Proxy".to_string()),
        children: tairitsu_vdom::VNode::Fragment(vec![
            rsx! {
                Input {
                    label: Some("Proxy host".to_string()),
                    model_value: "proxy.internal.example".to_string(),
                }
            },
            first,
            rsx! {
                Input {
                    label: Some("Bypass list".to_string()),
                    model_value: "localhost, 127.0.0.1".to_string(),
                }
            },
            second,
        ]),
    });
    tairitsu_vdom::VNode::Fragment(vec![proxy])
}
rsx! { div { {proxy_block()} } }
```
Пара сидит в одном озаглавленном наборе, каждая подсказка непосредственно под своей подписью — порядок чтения и есть суть. Карточка Rust пишет подписи текстовыми узлами, потому что зеркало складывает содержимое из элементов и текста, а не из свойств виджетов формы.

## Текст, тон и дельты зеркала

Подсказка намеренно монохромна. Здесь нет свойства тона, серьёзности и значка: приглушённый цвет таблицы стилей — единственный сигнал, и смысл должно нести предложение. Хост, которому нужно предупреждение в панели, должен сказать это словами («Изменение перезапускает рабочее пространство»), а не ожидать, что компонент его раскрасит, — и если предупреждение требует действия, оно принадлежит рядом с действием, а не в приглушённый текст.

**[D]** Два документированных отличия от стороны Vue. Зеркало поставляет чистый рендерер `settings_hint_node(children)` рядом с компонентом, чтобы хост мог построить идентичную строку вне дерева, и передаёт дочерний vnode нетронутым, а не переоборачивая текст. Как и с остальным словарём, стилизация `.hk-settings-hint` приходит с таблицей стилей настроек, которую регистрирует диалог или тело, — подсказка, отрендеренная на странице, которая не монтирует ни того ни другого, — простой абзац.

```hikari tsx
import { HkSettingsHint } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkSettingsHint>Changing the transport restarts the workspace.</HkSettingsHint>
    <HkSettingsHint>
      Two sentences still fit: the first states the consequence, the second states the exception.
    </HkSettingsHint>
  </div>
);
```

```hikari rust
fn hints() -> VNode {
    let restart = hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Changing the transport restarts the workspace.",
        )),
    });
    let longer = hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Two sentences still fit: the first states the consequence, the second states the exception.",
        )),
    });
    tairitsu_vdom::VNode::Fragment(vec![restart, longer])
}
rsx! { div { {hints()} } }
```
Обе карточки показывают две реалистичные длины: одну оговорку и одну пару предложений. Всё длиннее читается как проза в панели и, вероятно, принадлежит документации, на которую панель ссылается.

<!-- api:start -->
## API

### Vue

### Rust

**Свойства** — `SettingsHint`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->
## Доступность

- Подсказка — `<p>` без роли, без `aria-live` и без фокусируемости. Она читается в порядке документа после элемента управления, за которым следует, — именно поэтому размещение важно: подсказка, прочитанная до своего элемента управления, объясняет не то.
- Она не подключена к элементу управления как описание — нет ни связи `aria-describedby`, ни конвенции id. Хост, которому нужно, чтобы скринридер объявил объяснение вместе с полем, должен сам поставить `aria-describedby` и дать обёртке подсказки id через обёртку, потому что компонент никакого id не рендерит.
- Поскольку текст приглушён только стилем, предложение остаётся в дереве доступности в полную силу; приглушение — визуальная обработка, а не решение о выставлении.
- Не используйте его как канал ошибок или состояний: live region у него нет, поэтому подменённое в нём сообщение не объявляется. Обратная связь валидации принадлежит собственной поверхности ошибки поля.
- Контракт одного содержимого значит, что хост не может случайно положить `<button>` и ждать, что её объявят действием, — это была бы кнопка внутри абзаца. Тянитесь к `SettingsSub`, когда блоку нужны элементы управления.

## Связанные компоненты

- [SettingsDialog](./settings-dialog.md) — окно настроек, чью панель эти строки аннотируют, и компонент, регистрирующий таблицу стилей настроек, дающую подсказке её приглушённое начертание.
