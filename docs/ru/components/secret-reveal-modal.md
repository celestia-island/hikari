---
title: SecretRevealModal Диалог показа секрета
icon: eye-off
component:
  layer: layer2
  group: dialogs
  order: 100
  vue: HkSecretRevealModal
  rust: SecretRevealModal
---

# SecretRevealModal Диалог показа секрета

`HkSecretRevealModal` — панель секрета, показываемого один раз: API-ключ, токен или сгенерированный пароль отображаются ровно один раз, с пометкой «показано только один раз» и действием копирования, потому что сервис больше его не покажет. Значение — свойство; вызывающий код решает, откуда оно взялось и когда его отбросить (обычно при закрытии).

- Прибегай к нему в конце потока создания, когда созданные учётные данные нужно скопировать, прежде чем они исчезнут: новый API-ключ, секрет подписи, ссылка-приглашение.
- Прибегай к [MessageBox](./message-box.md), когда значение — ввод, который пользователь *набирает*; эта панель всегда показывает значение, которым пользователь ещё не владеет.
- Rust-зеркало добавляет шлюз «удерживай, чтобы показать», которого нет у формы Vue (см. второй раздел), — прочти это отличие, прежде чем обещать «значение на экране» в потоке, который идёт на обеих сторонах.

## Импорт

```tsx
import { HkSecretRevealModal } from "@celestia-island/hikari";
```

```rust
use hikari_components::theme::SecretRevealModal; // the mirror lives in `theme::`, not the crate root
use hikari_components::prelude::*;               // SecretRevealModalProps, rsx!, VNode, EventHandler
```

На стороне Rust важны два факта об импорте. Во-первых, **зеркало живёт в модуле `theme`**, рядом с диалогами настроек и темы, а `pub use theme::*` в корне крейта затенён его явным списком `pub use theme::{…}` (который называет провайдера, палитры и хуки, но не диалоги) — поэтому глоб-импорт корня крейта не приносит `SecretRevealModal`, и именованный путь обязателен. Во-вторых, блоки компонентов `rsx!` принимают простой идентификатор: именно `use hikari_components::theme::SecretRevealModal;` на уровне блока заставляет `SecretRevealModal { … }` разрешаться внутри макроса. Были опробованы три формы против шлюза фрагментов, и все три исхода ниже реальны:

- `use hikari_components::theme::SecretRevealModal;` (на уровне блока) + `SecretRevealModal { … }` — **компилируется**, и именно это используют фрагменты здесь (с `SecretRevealModalProps` из prelude).
- `rsx! { theme::SecretRevealModal { … } }` — **терпит неудачу**: ``error: unexpected token`` с кареткой под `::` тега. Блок компонента принимает простой идентификатор.
- `theme::SecretRevealModal(theme::SecretRevealModalProps { … })` как обычный вызов функции с рендером его vnode как `{node}` — **компилируется**: полностью квалифицированный путь в Rust нормален, просто не внутри блока компонента. `use hikari_components::theme::*;` тоже работает, ценой втягивания всех имён модуля темы во фрагмент.

`SecretRevealModalProps` *есть* в prelude (он реэкспортируется вместе с остальными свойствами темы), поэтому второй строки достаточно для типа — именованный `use` в первой строке нужен только ради самой функции компонента.

## Панель: пометка, рамка значения и действие копирования

Рамка — [Modal](./modal.md) шириной 34rem, чей заголовок собран как `"{label} — {title}"`, где `title` по умолчанию локализованное «Secret», а `label` — имя секрета от вызывающего кода («API Key», «Webhook signing secret»). Явный `title` побеждает композицию целиком — включая пустую строку, что во Vue nullish-`??`, а в зеркале `Some("")`.

Тело состоит из трёх частей. Строка пометки (предупреждающий глиф плюс `notice`, по умолчанию «Shown only once») — то единственное предложение, которое не даёт пользователю закрыть диалог слишком рано. Рамка `code.s-secret-modal-value`, держащая секрет, с `data-revealed` как крючком состояния. И строка действий с действием копирования, которое является сырым `button` с собственным классом таблицы стилей, а не библиотечной `Button`, и которое гейтится непустым `value` точно так же, как его гейтит Vue — пробелы считаются секретом.

Подвал — единственное вторичное действие «Close», испускающее `update:modelValue(false)`. Копирование **не** закрывает панель: неверно вставленному значению всё ещё нужно копирование второе.

```hikari tsx
import { HkSecretRevealModal } from "@celestia-island/hikari";

export default () => (
  <HkSecretRevealModal
    modelValue
    label="API Key"
    value="sk-live-5f2c9a7e41b8"
    notice="Copy it now — it will not be shown again."
    copyLabel="Copy key"
    onUpdate:modelValue={() => {}}
    onCopied={() => {}}
  />
);
```

```hikari rust
use hikari_components::theme::SecretRevealModal;
rsx! {
    SecretRevealModal {
        open: true,
        label: "API Key".to_string(),
        value: "sk-live-5f2c9a7e41b8".to_string(),
        notice: Some("Copy it now — it will not be shown again.".to_string()),
        copy_label: Some("Copy key".to_string()),
        revealed: true,
    }
}
```

Обе карточки рисуют панель. Карточка TSX показывает секрет открытым, потому что Vue рендерит его открытым; карточка Rust явно передаёт `revealed: true`, чтобы нарисовать то же состояние, поскольку снимок никогда не выполняет удержание. Убери это одно поле — и карточка Rust замаскирует значение; следующий раздел объясняет почему.

## Шлюз в Rust: удерживай, чтобы показать, и фиксированная маска

**[D]** Форма Rust запирает значение за управляемым показом, которого нет во Vue. `revealed` (по умолчанию `false`) решает, что содержит рамка `code`: когда true — секрет; когда false — **фиксированная маска из восьми точек**, которая не несёт ни секрета, ни его длины. Пока значение замаскировано, рамка также несёт `aria-label` «Hold to show» и `data-revealed="false"` для стилизации хостом.

Жест мышиный: `mousedown` (только основная кнопка, и он вызывает `preventDefault`, чтобы удержание никогда не выделяло текст) публикует `true` через `on_reveal_request`; `mouseup` и `mouseleave` публикуют `false`. В этом стеке нет pointer-up уровня документа, поэтому `mousemove`, сообщающий `buttons == 0`, действует как запасной вариант — это отпускание, случившееся где-то, о чём элемент так и не узнал. Удержание с движением (любая кнопка нажата) — пустая операция. Пустой секрет не публикует ничего, поэтому удержание на пустой рамке не может показать то, чего нет.

Два следствия, которые хост обязан учесть. Сенсорное нажатие само по себе не приводит в действие показ — привязки `touch*` нет, есть только те события совместимости мыши, которые платформа хоста синтезирует для касания. И состояние — это свойство, поэтому ничего не покажется, пока хост не запишет `revealed: true`; поэтому же фрагменты на этой странице передают флаг явно — у снимка нет указателя, которым можно удержать.

```hikari rust
use hikari_components::theme::SecretRevealModal;
rsx! {
    SecretRevealModal {
        open: true,
        label: "Webhook signing secret".to_string(),
        value: "whsec_2f9c1b7d4a".to_string(),
    }
}
```

Состояние по умолчанию: рамка показывает `••••••••` независимо от реальной длины секрета, действие копирования живо (значение непустое), а доступное имя говорит пользователю, что значение скрыто намеренно. Это честное поведение по умолчанию для Rust-хоста, который ещё не подключил `on_reveal_request` — панель деградирует до «здесь есть секрет, нажми, чтобы увидеть», вместо того чтобы протечь на скриншоте.

## Копирование и кто его выполняет

Действие копирования во Vue запускает сервис буфера обмена и подтверждает локализованным тостом; `copied` испускается только когда запись удалась, поэтому отказанное разрешение буфера обмена проходит молча, а не ложным успехом. Шлюз одинаков на обеих сторонах: пустой `value` отключает кнопку, а обработчик перепроверяет его, поэтому отключённую кнопку нельзя запустить случайным синтетическим кликом.

`[D]` В wasip2 нет буфера обмена, а в этом выпуске нет хоста тостов, поэтому Rust-зеркало сообщает нажатие через `on_copied`, и запись (**и любое подтверждение**) выполняет **хост**. Кнопка по-прежнему гейтится содержимым — панель никогда не предлагает копирование, которое не может сработать, — но Rust-хост, который ничего не делает по `on_copied`, поставляет кнопку, которая наглядно ничего не делает.

```hikari rust
use hikari_components::theme::SecretRevealModal;
rsx! {
    SecretRevealModal {
        open: true,
        label: "Recovery code".to_string(),
        value: String::new(),
        revealed: true,
        notice: Some("Generate a key first.".to_string()),
        copy_label: Some("Copy code".to_string()),
    }
}
```

Пустое состояние: `value` равно `""`, поэтому действие копирования рендерится с нативным атрибутом `disabled` и actionable только Close. Это состояние, в которое страница попадает, когда вызов создания упал после открытия панели, — и поэтому флаг отключения — настоящий атрибут, а не визуальный стиль.

## Взаимодействие

Интерактивный пример держит в хосте и флаг открытия, и подтверждение копирования, что является той же формой, которую Rust-хост использует для `revealed`. Rust-сторона этой карточки — декларативная форма выше: снимок не исполняет ни обработчика, ни удержания.

```hikari tsx
import { HkSecretRevealModal } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const open = ref(false);
const copied = ref("Not copied yet.");
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <button type="button" onClick={() => { open.value = true; }}>Create a key</button>
    <span>{copied.value}</span>
    <HkSecretRevealModal
      modelValue={open.value}
      label="Deploy key"
      value="dk_71c0a4e9b3"
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
      onCopied={() => { copied.value = "Copied to the clipboard."; }}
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
| `modelValue` | `Boolean` | `false` | — |
| `label` | `String` | — | ✓ |
| `value` | `String` | — | ✓ |
| `copyLabel` | `String` | `undefined` | — |
| `notice` | `String` | `undefined` | — |
| `title` | `String` | `undefined` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:modelValue` | `boolean` |
| `copied` | — |

### Rust

**Свойства** — `SecretRevealModal`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `label` | `String` | `""` | Secret label (e.g. "API Key"). |
| `value` | `String` | `""` | The secret value to reveal. |
| `copy_label` | `Option<String>` | `None` | Copy button label override. |
| `notice` | `Option<String>` | `None` | "Shown once" notice override. |
| `title` | `Option<String>` | `None` | Modal title override (Vue: `title`). |
| `revealed` | `bool` | `false` | Controlled reveal state (the wave-brief hold channel — see the header deltas). |
| `on_reveal_request` | `Option<EventHandler<bool>>` | `None` | Fired with the requested reveal state: `true` on press (hold wants the secret), `false` on release / leave / buttonless move. |
| `on_copied` | `Option<EventHandler<()>>` | `None` | The copy verb — the host performs the clipboard write + toast. |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired when the user asks to close (Vue: `update:modelValue`); the shell only ever requests `false`. |

<!-- api:end -->

## Доступность

- Рамка — диалог [Modal](./modal.md): `role="dialog"`, `aria-modal="true"`, названный собранным заголовком `"<label> — <title>"`. Передай конкретный `label` — «API key» читается как имя диалога лучше, чем «Secret».
- Пометка — первое в порядке чтения, потому что это важная инструкция: пользователь скринридера должен услышать «показано только один раз» прежде чем достигнет значения.
- Рамка значения — элемент `code`, несущий простой текст, поэтому по требованию он читается посимвольно и может быть выделен. Ни на одной стороне нет маски, выведенной из длины, которая выдала бы размер секрета.
- Действие копирования — настоящая кнопка, гейтимая содержимым. Когда она отключена, её объявляют недоступной и пропускают Tab; свяжи это состояние с видимым объяснением, если пользователь может до него добраться (строка пометки — правильное место).
- На стороне Rust, пока значение замаскировано, рамка значения несёт `aria-label` «Hold to show» и `data-revealed="false"`. Канал показа — удержание указателя, привязанное к рамке `code` (`mousedown` / `mouseup` / `mouseleave` / `mousemove`), а это не клавиатурная операция — поверхность Rust, которая должна быть полностью управляема с клавиатуры, дополняет панель собственным явным элементом показа, записывающим `revealed`.
- Подтверждение копирования визуально (тост) во Vue и является обязанностью хоста в Rust. Какое бы подтверждение ты ни рендерил, рендери текстом где-то, куда дотянется скринридер: смена цвета только на кнопке оставляет этих пользователей без подтверждения, которое тост даёт зрячим.

## Связанные компоненты

- [Modal](./modal.md) — рамка и контракт закрытия, на которых едет панель.
- [MessageBox](./message-box.md) — императивный запрос, для значения, которое предоставляет пользователь.
- [CopyBadge](./copy-badge.md) — инлайновый элемент копирования, когда значение может жить на странице.
- [ConfirmDialog](./confirm-dialog.md) — подтверждение перед сменой или отзывом секрета.
