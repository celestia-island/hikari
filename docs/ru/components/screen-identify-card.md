---
title: Карточка идентификации экрана
icon: monitor-smartphone
component:
  layer: layer3
  group: window-desktop
  order: 691
  parent: screen-identify
  vue: HkScreenIdentifyCard
  rust: ScreenIdentifyCard
---

# ScreenIdentifyCard Карточка идентификации экрана

`HkScreenIdentifyCard` — большая пронумерованная карточка, отвечающая на вопрос «какой это экран?»: один крупный квадрат с чёрным номером, необязательным именем экрана под ним и прокручивающимся бейджем обратного отсчёта в углу. Она принадлежит семейству идентификации экрана, чей хост ([ScreenIdentifyHost](./screen-identify.md)) монтирует её на фоновом слое HUD; сама карточка презентационна и рисует только то, что ей дали.

- Монтируйте её напрямую, только когда вызывающий уже владеет обеими половинами, которые обычно поставляет хост: состоянием полезной нагрузки и обратного отсчёта и слоем, на котором она паркуется. Иначе монтируйте хост один раз и запускайте вспышки через контекст идентификации экрана.
- Карточка намеренно неподвластна теме: фиксированная светлая поверхность и чёрная цифра, чтобы номер, приклеенный к стене дисплеев, читался одинаково в любой теме и был узнаваем через комнату.
- Небольшая пилюля состояния, заявляющая соединение, а не идентичность экрана, — это `StatusPill`: другое семейство и другая работа.

## Импорт

```tsx
import { HkScreenIdentifyCard, type ScreenIdentifyPlacement } from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // ScreenIdentifyCardProps, ScreenIdentifyPlacement, VNode
use tairitsu_vdom::VElement;        // wrappers around the component call
```
`HkScreenIdentifyCard` — экспорт по умолчанию карточки из barrel Vue (рядом с типом `ScreenIdentifyPlacement`); хост реэкспортирует тот же модуль. На стороне Rust и `ScreenIdentifyCard`, и `ScreenIdentifyCardProps` — в **корне крейта**: никакого пути `theme::`, никакого лишнего импорта, потому что свойства карточки в prelude. Написание блоком `rsx!` для неё работает, в отличие от зеркал `theme::` в других местах этого выпуска:

```rust
rsx! { ScreenIdentifyCard { number: "3".to_string() } }
```
Примеры здесь используют явную форму вызова (`ScreenIdentifyCard(ScreenIdentifyCardProps { … })`), потому что они оборачивают карточку в контейнер заданного размера, а форма вызова оставляет тип возврата помощника очевидным.

## Номер, имя и подпись

`number` обязателен и есть то, что карточка выкрикивает: по конвенции общефлотовый номер экрана с единицы, хотя годится любая короткая подпись. Зеркало Rust принимает его как `String`, потому что карточка только печатает его — Vue принимает число или строку и печатает одно и то же одинаково. `name` — стабильное имя экрана, печатаемое под номером (подпись окна, имя комнаты, титул пользователя); пустое или отсутствующее — и строка не рендерится.

`label` переопределяет составленное доступное имя. Оставленное незаданным, карточка составляет имя из номера и, когда есть, имени: локализованное предложение «Screen {number}» или «Screen {number}, {name}». Хост, которому нужна иная формулировка — локаль с другим порядком слов, — должен передать `label`, а не перестилизовывать предложение.

```hikari tsx
import { HkScreenIdentifyCard } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkScreenIdentifyCard number={7} />
    <HkScreenIdentifyCard number={7} name="Studio left" />
    <HkScreenIdentifyCard number="Lobby B" name="Reception" label="Reception display, lobby B" />
  </div>
);
```

```hikari rust
fn cards() -> VNode {
    let bare = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "7".to_string(),
        ..Default::default()
    });
    let named = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "7".to_string(),
        name: Some("Studio left".to_string()),
        ..Default::default()
    });
    let overridden = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "Lobby B".to_string(),
        name: Some("Reception".to_string()),
        label: Some("Reception display, lobby B".to_string()),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![bare, named, overridden])
}
rsx! { div { {cards()} } }
```
Три формы одной карточки: только номер, номер плюс имя и явная подпись для случая, когда составленное предложение назвало бы экран неловко. Строка имени средней карточки — то, что делает номер читаемым для стоящего у машины; номер — то, что делает его читаемым через комнату.

## Бейдж обратного отсчёта и углы

`secondsLeft` (Vue) / `seconds_left` (зеркало) — весь контракт обратного отсчёта: больше нуля монтирует бейдж прокручивающейся цифры в углу, ноль или отсутствие скрывает его вовсе. Свойства для самой выдержки нет — карточка не владеет таймером, она рендерит число, вычисленное половиной состояния. Это держит карточку пригодной в статическом снимке и делает тайминг тестируемым без браузера.

`placement` размещает карточку: `bottom-left` (по умолчанию), `bottom-right`, `top-left`, `top-right`. Значение логическое, а не физическое, поэтому локаль справа налево зеркалит пару лево/право, а края верх/низ остаются на месте; таблица стилей ключует `inset-inline-*` для горизонтальной пары и `top` / `bottom` для вертикальной. На стороне Rust `countdown_key` — свойство только зеркала: это идентичность, по которой ключуется общий реестр переворотов, поэтому повторная вспышка того же номера начинает цифру с покоящегося слота, а не анимирует вниз от предыдущей вспышки. Пустое значение откатывается к одному номеру.

```hikari tsx
import { HkScreenIdentifyCard, type ScreenIdentifyPlacement } from "@celestia-island/hikari";

const corners: ScreenIdentifyPlacement[] = ["top-left", "top-right", "bottom-left", "bottom-right"];

export default () => (
  <div>
    {corners.map((placement) => (
      <HkScreenIdentifyCard key={placement} number={4} name="Wall 4" secondsLeft={2} placement={placement} />
    ))}
  </div>
);
```

```hikari rust
fn corners() -> VNode {
    let top_left = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "4".to_string(),
        name: Some("Wall 4".to_string()),
        seconds_left: 2,
        placement: ScreenIdentifyPlacement::TopLeft,
        ..Default::default()
    });
    let bottom_right = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "4".to_string(),
        name: Some("Wall 4".to_string()),
        seconds_left: 2,
        placement: ScreenIdentifyPlacement::BottomRight,
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![top_left, bottom_right])
}
rsx! { div { {corners()} } }
```
Два из четырёх углов, каждый с двумя оставшимися секундами. Атрибут `data-placement`, который несёт каждая карточка, — то, по чему таблица стилей ключует геометрию угла, поэтому значение и видимое положение не могут разойтись.

## Презентационна по контракту, а работа — хоста

Карточка не владеет ничем: она рисует номер, имя и секунды, которые ей дали, и возвращает. Всё, что заставляет идентификацию *ощущаться* идентификацией, — выдержка, тик, автозакрытие, перезапуск по второму запросу, слой, держащий карточку над окнами, — принадлежит половине состояния и хосту. Именно из-за этого разделения одна и та же карточка может использоваться в статическом предпросмотре документации, в тесте и в живом приложении без поведенческой ветви.

**[D]** Зеркало передаёт обратный отсчёт через собственный компонент цифры крейта и потому называет сгенерированный DOM так же; чего оно не может воспроизвести — перемонтирования, которое Vue получает даром, — и именно поэтому существует `countdown_key`. Доступная подпись составляется из ключей `hikari-i18n` (`components.hk.screenIdentify.label` / `labelNamed`) с той же подстановкой `{number}` / `{name}`, что выполняет Vue, и непустой `label` побеждает в обеих реализациях.

```hikari tsx
import { HkScreenIdentifyCard } from "@celestia-island/hikari";

export default () => (
  <HkScreenIdentifyCard number={12} name="Board room" secondsLeft={0} placement="bottom-left" />
);
```

```hikari rust
fn held_card() -> VNode {
    let card = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "12".to_string(),
        name: Some("Board room".to_string()),
        seconds_left: 0,
        placement: ScreenIdentifyPlacement::BottomLeft,
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {held_card()} } }
```
Карточка с нулевыми секундами — состояние «придержана открытой» (`duration_ms: 0` в запросе), где бейджа нет, потому что отсчитывать выдержку нечего; карточка остаётся, пока хост её не закроет. Обе реализации рендерят ровно это.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `number` | <code>[Number, String] as PropType&lt;number &#124; string&gt;</code> | — | ✓ |
| `name` | `String` | `undefined` | — |
| `secondsLeft` | `Number` | `0` | — |
| `placement` | `String as PropType<ScreenIdentifyPlacement>` | `"bottom-left"` | — |
| `label` | `String` | `undefined` | — |

### Rust

**Свойства** — `ScreenIdentifyCard`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `number` | `String` | `""` | Fleet-wide screen number (or any short label). |
| `name` | `Option<String>` | `None` | Stable screen name printed under the number (optional). |
| `seconds_left` | `u32` | `0` | Whole seconds left; 0 hides the countdown badge (Vue: `secondsLeft`). |
| `placement` | `ScreenIdentifyPlacement` | `ScreenIdentifyPlacement::BottomLeft` | Screen corner (Vue: `placement`, default `bottom-left`). |
| `label` | `Option<String>` | `None` | Accessible label override. |
| `countdown_key` | `String` | `""` | Mirror-only: identity for the shared `CountdownDigit` flip registry (the same seam `CountdownDigitProps::instance_key` documents). |

<!-- api:end -->
## Доступность

- Карточка — `role="status"` с именем из составленного предложения — «Screen 7» или «Screen 7, Studio left» — или из явного `label`. `role="status"` — вежливая live region, поэтому номер объявляется, когда карточка появляется, а не только когда что-то сфокусировано.
- Бейдж обратного отсчёта внутри `aria-hidden`-span: он меняется каждый тик, и объявление тикающего числа похоронило бы единственное важное объявление. Выдержка должна чувствоваться, а не читаться.
- Карточка не выставляет ни фокусируемого элемента, ни цели щелчка. Пользователь, которому нужно, чтобы она исчезла, полагается на конец выдержки или на `dismissScreenIdentify` хоста; кнопки закрытия для Tab здесь намеренно нет.
- Строка имени — простой текст внутри подписанного региона, а не второе имя, поэтому скринридер слышит одно предложение, а не номер и затем безымянный фрагмент.
- Размещение логическое (учитывает встроенное начало), поэтому положение объявления не меняется, пока визуальный угол зеркалится; хосты, размещающие соседний хром в том же углу, должны использовать то же логическое значение.

## Связанные компоненты

- [ScreenIdentifyHost](./screen-identify.md) — компонент, который монтирует эту карточку на фоновом слое HUD и владеет выдержкой, обратным отсчётом и каналом запуска.
