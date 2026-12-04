---
title: MessageBox Окно сообщения
icon: message-square-warning
component:
  layer: layer2
  group: dialogs
  order: 60
  vue: HkMessageBox
  rust: MessageBox
---

# MessageBox Окно сообщения

`HkMessageBox` — окно сообщения в стиле Windows: небольшое модальное окно в 26rem, показывающее уведомление, задающее вопрос «да/нет» или собирающее **одно** значение. На стороне Vue это не компонент — это объект-служба с тремя командными методами, каждый из которых монтирует свой недолговечный хост и возвращает обещание решения пользователя.

- Обращайтесь к нему из кода, у которого нет собственного дерева рендера, чтобы разместить диалог: обработчик щелчка, обработчик сочетания клавиш, подтверждение удаления внутри обратного вызова строки таблицы. Место вызова ожидает обещание и действует по нему.
- Окно намеренно минимально — не более одного поля ввода, без слотов для произвольного содержимого. Как только нужны два поля, флажок или список, стройте настоящий [Modal](./modal.md) с формой внутри и монтируйте его как компонент.
- Сторона Rust — противоположной формы: `MessageBox` — обычный `#[component]`, который рендерит то же окно при `open` и сообщает через `on_resolve`, — зеркало компонента, а не служба. Последний раздел ниже об этом различии.
- Для решения, которое страница *действительно* рендерит, [ConfirmDialog](./confirm-dialog.md) — декларативный близнец с тем же порядком кнопок.

## Импорт

```tsx
import { HkMessageBox, type HkMessageBoxOptions, type HkMessageBoxPrompt } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MessageBox, MessageBoxKind, MessageBoxTone, MessageBoxOutcome,
                                   // MessageBoxPromptSpec
use hikari_components::prelude::*; // MessageBoxProps, rsx!, VNode, EventHandler
```
`HkMessageBox` — объектный литерал, а не компонент: `HkMessageBox.alert(options)` / `HkMessageBox.confirm(options)` / `HkMessageBox.prompt(options)` — больше на нём ничего нет. Rust-форма — обычная функция, `MessageBox(MessageBoxProps { … })`; внутри `rsx!` любое свойство можно опустить, кроме `message`, а состояние открытия живёт в собственном реестре компонента, а не в свойстве.

## Три команды, три типа обещаний

`alert` разрешается в `void` при закрытии. `confirm` разрешается в `true` на глаголе подтверждения и в `false` на отмене, Escape или нажатии на подложку. `prompt` разрешается строкой поля при подтверждении и `null` при любом закрытии. В каждом случае каналы закрытия рассчитываются с обещанием один раз — гонка отмены с подтверждением не может разрешить его дважды, потому что каждый вызов разрешает своё обещание за одноразовым флагом.

Окно открывается на макрозадаче (`setTimeout(…, 0)`), никогда синхронно внутри диспетчеризации щелчка вызывающего: окно, смонтированное посреди диспетчеризации, увидело бы, как тот же щелчок доходит до его только что зарегистрированных слушателей уровня документа, и немедленно закрылось бы. Хост освобождается по окончании перехода ухода или не позже чем через 360ms, со страховкой в пять минут для окна, на которое так и не ответили, — потерянный `afterLeave` (смена маршрута, сносящая DOM) не должен протекать приложением.

`tone` делает две работы сразу: выбирает «чернила» значка и голос кнопки подтверждения (`danger` → danger, всё остальное → primary). Кнопка отмены скрыта для `alert` — у уведомления отмены нет по определению — и для любого окна с `hideCancel`.

```hikari tsx
import { HkMessageBox } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
    <button type="button" onClick={() => { void HkMessageBox.alert({ message: "The report was queued." }); }}>
      Alert
    </button>
    <button type="button" onClick={() => { void HkMessageBox.confirm({
      title: "Delete rule",
      message: "The rule stops running immediately.",
      tone: "danger",
      confirmText: "Delete",
      cancelText: "Keep",
    }); }}>
      Confirm
    </button>
    <button type="button" onClick={() => { void HkMessageBox.prompt({
      title: "Rename space",
      message: "Names are shown in every list and export.",
      prompt: { label: "Name", placeholder: "Workspace name", value: "" },
    }); }}>
      Prompt
    </button>
  </div>
);
```

```hikari rust
rsx! {
    MessageBox {
        kind: MessageBoxKind::Confirm,
        tone: MessageBoxTone::Danger,
        title: Some("Delete rule".to_string()),
        message: "The rule stops running immediately.".to_string(),
        confirm_text: Some("Delete".to_string()),
        cancel_text: Some("Keep".to_string()),
        request_id: Some("delete-rule-1".to_string()),
    }
}
```
Карточка TSX — весь API: три кнопки, каждая запускает одну команду. Нажмите одну, и окно появится над страницей. Карточка Rust — форма подтверждения: компонент со своим тоном, двумя глаголами и идентичностью запроса, — потому что снимок никогда не запускает команду; у вариантов `alert` и `prompt` на этой странице ниже есть собственные карточки Rust.

Заметьте порядок двух глаголов: кнопка подтверждения первая, отмена вторая — конвенция десктопа «OK слева / отмена справа», общая с [ConfirmDialog](./confirm-dialog.md). Этот порядок не переворачивается от RTL; ряд уложен во встроенном направлении.

## Поле ввода и что его валидирует

`prompt` — не более одного поля, описанного `HkMessageBoxPrompt`: начальное `value`, `label`, `placeholder`, `type` из `"text" | "password" | "number"`, render-функции `prefix` / `suffix` для аффиксов (чип кода страны, единица) и хук `validate(value)` времени подтверждения. На стороне Rust та же форма — `MessageBoxPromptSpec` (`value` / `label` / `placeholder` / `input_type` / `prefix` / `suffix` / `validate`); его аффиксы — слоты `Option<Element>`, а не render-функции, поэтому хост передаёт `Some(rsx! { … })`. `validate` возвращает строку ошибки, чтобы **заблокировать** подтверждение; строка показывается под полем, и окно остаётся открытым. Новое нажатие клавиши очищает проваленную валидацию, поэтому пользователь никогда не заперт устаревшим сообщением. Enter подтверждает (Vue проверяет `isComposing`, поэтому список кандидатов IME не отправляется как подтверждение).

Пустое значение по умолчанию не является провалом валидации: `validate` — единственное правило, поэтому окно без валидатора принимает пустую строку. Пишите `validate: (value) => (value.trim() ? undefined : "Enter a name")`, когда значение обязательно.

**[D]** Зеркало Rust рендерит `Input` крейта, пока не появится зеркало `HkInput`, а его строки подписи и валидации используют `.hk-message-box-prompt-label` / `.hk-message-box-prompt-error` — классы, которые таблица стилей Vue не стилизует, поэтому они рисуются простыми строками после поля, тогда как Vue кладёт ошибку в собственный слот ошибки поля ввода. Enter подтверждает с обеих сторон. Сам валидатор — это `Rc<dyn Fn(String) -> Option<String>>` (`MessageBoxPromptSpec::validate`); карточка ниже оставляет его `None`, потому что снимок не может набирать текст в поле, чтобы показать провальный случай.

```hikari tsx
import { HkMessageBox } from "@celestia-island/hikari";

export default () => (
  <button type="button" onClick={() => { void HkMessageBox.prompt({
    title: "New API key",
    message: "Give the key a recognisable name.",
    tone: "info",
    confirmText: "Create",
    prompt: {
      label: "Key name",
      placeholder: "ci-runner",
      type: "text",
      validate: (value: string) => (value.trim().length >= 3 ? undefined : "Use at least 3 characters"),
    },
  }); }}>
    Create a key
  </button>
);
```

```hikari rust
rsx! {
    MessageBox {
        kind: MessageBoxKind::Prompt,
        title: Some("New API key".to_string()),
        message: "Give the key a recognisable name.".to_string(),
        confirm_text: Some("Create".to_string()),
        request_id: Some("new-key-1".to_string()),
        prompt: Some(MessageBoxPromptSpec {
            value: "ci-runner".to_string(),
            label: Some("Key name".to_string()),
            placeholder: Some("ci-runner".to_string()),
            ..Default::default()
        }),
    }
}
```
Карточка TSX запускает валидатор по-настоящему — нажмите «Create a key», введите один символ, нажмите Enter и смотрите, как ошибка блокирует подтверждение до следующего нажатия клавиши. Карточка Rust объявляет то же поле ввода, предзаполненное `ci-runner`; у снимка нет клавиатуры, поэтому он рисует поле и глаголы и больше ничего.

## Зеркало Rust: компонент, а не служба

Это то единственное, что нужно понять правильно перед сравнением двух сторон. `HkMessageBox` во Vue *является* службой: `HkMessageBox.confirm({…})` создаёт приложение, обещание и снос, и единственное, что когда-либо держит вызывающий, — это обещание. В Rust обещания нет, поэтому `MessageBox` — компонент с жизненным циклом в духе `open`, зашитым в небольшой реестр модуля:

- Окно рендерится, только пока его запись в реестре открыта. Запись ключевана `instance_key` (по умолчанию `"message-box"`; два окна на одной странице должны передавать разные ключи) и помечена `request_id`. **Хост, заново показывающий разрешившееся окно, обязан передать новый `request_id`** — реестр хранит флаг разрешённости, и тот же запрос после разрешения не отрендерил бы ничего. Vue этого не нужно, потому что каждый `show()` монтирует свежий хост.
- Исход приходит в `on_resolve` как `MessageBoxOutcome`: `AlertDismissed`, `Confirmed`, `Cancelled`, `PromptValue(String)` или `PromptCancelled`. Это полезная нагрузка обещания, сплющенная в перечисление, а одноразовый шлюз живёт в реестре, поэтому подтверждение и закрытие, гоняющиеся в одном тике, всё равно разрешаются один раз.
- Путь восстановления — не `.then()` на месте вызова, а флаг, принадлежащий хосту: хост держит «какое окно открыто» — `Signal<String>` из идентификаторов запросов или `Signal<Option<Request>>` — и записывает обратно `false`/`None` из `on_resolve`. Это тот же контракт, принадлежащий вызывающему, что и у любого другого диалога библиотеки.
- `hide_cancel` зеркалирует `hideCancel` во Vue, а `kind` решает, какие глаголы существуют: у `Alert` отмены нет, у `Confirm` и `Prompt` она показывается, если не задан `hide_cancel`.
- Путь ошибки поля ввода в зеркале живой, как и ребро «Enter подтверждает» над `Input` крейта. У этого поля ввода в этом выпуске нет варианта пароля (оно откатывается к простому полю `type="password"`, а не к точечной поверхности на холсте, как во Vue), поэтому поле ввода с `"password"` маскируется, но не рисуется точками. Сам путь ошибки: `MessageBoxPromptSpec::validate` — это `Rc<dyn Fn(String) -> Option<String>>`, запускаемый перед разрешением подтверждения, и любая возвращённая строка хранится в реестре и рисуется под полем; нажатие клавиши её очищает. Enter подтверждает с обеих сторон, но Vue ещё и пропускает клавишу, пришедшую посреди композиции (`isComposing`), тогда как `KeyboardEvent` этого стека такого флага не несёт (та же оговорка встречает собственную защиту Enter у `Input`), поэтому Enter, подтверждающий список кандидатов IME, ещё и отправил бы окно.

`on_resolve` срабатывает ровно один раз на запрос: Vue разрешает своё обещание при расчёте, а зеркало вызывает обработчик в той же точке, по одному разу на `request_id`. Второй расчёт для того же id — пустая операция.

```hikari rust
rsx! {
    MessageBox {
        kind: MessageBoxKind::Alert,
        tone: MessageBoxTone::Success,
        title: Some("Invitation sent".to_string()),
        message: "Ana will receive the invite in a moment.".to_string(),
        confirm_text: Some("OK".to_string()),
        request_id: Some("invite-sent".to_string()),
    }
}
```
Окно уведомления: один глагол, без отмены, галочка тона успеха. Больше на экране ничего — уведомлению нечего решать, поэтому его кнопка отмены не существует, а не скрыта через CSS.

## Взаимодействие

`HkMessageBox` вызывается из обработчика и ожидается; состояния времени рендера здесь управлять нечем. Пример ниже — реалистичное место вызова: деструктивное действие, которое сначала спрашивает, и только потом делает свою работу, — а во втором вызове поле ввода, которое переспрашивает, пока валидатор жалуется. Сторона Rust этой карточки — декларативная форма выше; у снимка нет обработчика, который можно запустить.

```hikari tsx
import { HkMessageBox } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const log = ref("Nothing asked yet.");
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

async function removeAll() {
  const ok = await HkMessageBox.confirm({
    title: "Delete every draft",
    message: "Four drafts will be removed. This cannot be undone.",
    tone: "danger",
    confirmText: "Delete all",
    cancelText: "Keep them",
  });
  log.value = ok ? "Deleted four drafts." : "Kept the drafts.";
}

export default () => (
  <div style={row}>
    <button type="button" onClick={() => { void removeAll(); }}>Delete all drafts</button>
    <span>{log.value}</span>
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `title` | `String` | `undefined` | — |
| `message` | `String` | — | ✓ |
| `tone` | `String as PropType<NonNullable<HkMessageBoxOptions["tone"]>>` | `"info"` | — |
| `confirmText` | `String` | `undefined` | — |
| `cancelText` | `String` | `undefined` | — |
| `hideCancel` | `Boolean` | `false` | — |
| `prompt` | `Object as PropType<HkMessageBoxPrompt>` | `undefined` | — |
| `resolve` | `Function as PropType<Resolve>` | — | ✓ |
| `kind` | <code>String as PropType&lt;"alert" &#124; "confirm" &#124; "prompt"&gt;</code> | — | ✓ |
| `onSettled` | `Function as PropType<() => void>` | — | ✓ |

### Rust

**Свойства** — `MessageBox`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `title` | `Option<String>` | `None` | — |
| `message` | `String` | `""` | Body text. |
| `tone` | `MessageBoxTone` | `MessageBoxTone::Info` | — |
| `confirm_text` | `Option<String>` | `None` | — |
| `cancel_text` | `Option<String>` | `None` | — |
| `hide_cancel` | `bool` | `false` | Hide the cancel button (pure notice; vue default false). |
| `prompt` | `Option<MessageBoxPromptSpec>` | `None` | Present for prompt boxes (exactly one field). |
| `kind` | `MessageBoxKind` | `MessageBoxKind::Alert` | — |
| `instance_key` | `String` | `"message-box".to_string()` | Registry key for the box's transient state (two boxes on one page must pass different keys; the default suits the usual singleton). |
| `request_id` | `Option<String>` | `None` | Request identity: when it changes, the box resets (open + field value + error). |
| `on_resolve` | `Option<EventHandler<MessageBoxOutcome>>` | `None` | Fires once when the box settles. |

<!-- api:end -->
## Доступность

- Окно — это `role="dialog"` с `aria-modal="true"`, названное своим заголовком (`title`, иначе локализованный откат по виду: «Notice», «Please confirm», «Input»). Escape, подложка и ✕ считаются отменой, и окно никогда не остаётся полуоткрытым после закрытия.
- Сообщение — простой текст, оно никогда не толкуется как HTML, и это единственное содержимое тела, которое окно принимает. При `tone="danger"` текстовый блок несёт `role="alert"`, поэтому скринридер объявляет срочное сообщение, как только оно появляется.
- Глиф тона — `aria-hidden`: срочность в словах и в голосе кнопки подтверждения, а не в цвете, который скринридер не может назвать.
- Фокус попадает на первый элемент управления внутри рамки (кнопку подтверждения) и возвращается к открывшему при закрытии — это ловушка [Modal](./modal.md). На стороне Rust ловушки нет; фокус размещает и восстанавливает хост.
- Ошибка поля ввода объявляется через собственный слот ошибки поля, и поле сохраняет свою подпись; кнопка подтверждения окна остаётся фокусируемой, поэтому пользователь клавиатуры может повторить, не двигаясь.
- `confirmText` / `cancelText` — строки, поставляемые вызывающим, поэтому команда, которую нужно описать точно («Delete 3 rules», а не «OK»), может это сказать. Держите их глаголами, а не существительными.

## Связанные компоненты

- [ConfirmDialog](./confirm-dialog.md) — то же бинарное решение компонентом, для страниц, которые уже рендерят свои диалоги.
- [Modal](./modal.md) — рамка за окном и верный хост, как только форма вырастает дальше одного поля.
- [ProgressDialog](./progress-dialog.md) — долгоиграющий собрат, для работы, которая переживёт один ответ.
- [Toast](./toast.md) — неблокирующее уведомление, для всего, что пользователю не обязательно подтверждать.
