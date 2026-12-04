---
title: ProtocolModal Модальное окно протокола
icon: scroll-text
component:
  layer: layer2
  group: dialogs
  order: 80
  vue: HkProtocolModal
  rust: ProtocolModal
---

# ProtocolModal Модальное окно протокола

`HkProtocolModal` — модальное окно условий / EULA / политики конфиденциальности: markdown-тело, которое нужно прочитать, с глаголами Decline и Accept внизу. Это тонкая композиция над [Modal](./modal.md) — рамка, подложка и пути закрытия принадлежат модальному окну — и собственный контракт этого компонента о том, что значит «принять» для поверхности, чьё тело — документ.

- Прибегай к нему, когда пользователь должен с чем-то согласиться, прежде чем продолжить: лицензия первого запуска, уведомление об обработке данных, повторное согласие после изменения политики.
- Прибегай к [ConfirmDialog](./confirm-dialog.md), когда вопрос — одно предложение и чтения не требуется; протокол, текст которого — абзац, место там, а не здесь.
- Тело всегда markdown (`content`), никогда не слот: две реализации отрисовывают его разными рендерерами, и это различие задокументировано ниже, а не скрыто.

## Импорт

```tsx
import { HkProtocolModal } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ProtocolModal, ProtocolModalAction, ProtocolModalVerb
use hikari_components::prelude::*; // ProtocolModalProps, rsx!, VNode, EventHandler
```

Форма Rust — это обычная функция, `ProtocolModal(ProtocolModalProps { … })`. Внутри `rsx!` любое свойство можно опустить; при `open: false` (по умолчанию) она не отрисовывает ничего вовсе.

## Управляемое открытие и три глагола подвала

`modelValue` (Rust: `open`) — состояние вызывающего. Закрытие рамки — ✕, нажатие на подложку, Escape — лишь испускает `update:modelValue` со значением `false`; считается ли это отказом, решает вызывающий, и в этом ровно суть протокола: закрытие — не отказ.

Accept и decline — отдельные испускания (`accept` / `decline`, в Rust `on_accept` / `on_decline`), и **компонент не закрывает себя ни после одного из них** — вызывающий решает, что значит принятие (зафиксировать согласие, затем закрыть; зафиксировать отказ, затем закрыть с другим исходом). Заметные помощники Rust — чистые функции над тем же правилом: `protocol_modal_actions(content, accept_label, decline_label)` возвращает три глагола в порядке Vue и с флагами доступности Vue, а `protocol_modal_can_accept(content)` — это шлюз.

Порядок подвала — Copy, Decline, Accept, с голосами secondary, secondary, primary. Порядок и флаги отключения не косметика: Copy и Accept оба заперты на непустом `content`, поэтому модальное окно, чей документ не загрузился, нельзя принять — и пустая строка — единственное значение, которое запирает, пробелы считаются содержимым.

```hikari tsx
import { HkProtocolModal } from "@celestia-island/hikari";

const terms = `## Data processing

We process the workspace name and the e-mail address of each member.

- **Storage** — in the region you picked at sign-up.
- **Retention** — deleted projects are purged after 30 days.

You can revoke this consent at any time in the workspace settings.`;

export default () => (
  <HkProtocolModal
    modelValue
    title="Data processing agreement"
    content={terms}
    acceptLabel="Accept"
    declineLabel="Decline"
    onUpdate:modelValue={() => {}}
    onAccept={() => {}}
    onDecline={() => {}}
  />
);
```

```hikari rust
rsx! {
    ProtocolModal {
        open: true,
        title: Some("Data processing agreement".to_string()),
        content: "## Data processing\n\nWe process the workspace name and the e-mail address of each member.\n\n- **Storage** — in the region you picked at sign-up.\n- **Retention** — deleted projects are purged after 30 days.".to_string(),
        accept_label: Some("Accept".to_string()),
        decline_label: Some("Decline".to_string()),
    }
}
```

Обе карточки рисуют открытый документ: рамку 48rem, строку заголовка с её ✕, отрисованный markdown и три глагола. Глаголы карточки TSX испускают и не закрывают; глаголы карточки Rust подключены так же, но снимок не запускает обработчик.

## Ширина, правило одной полосы прокрутки и узкие экраны

`width` принимает пресет (`xs` … `xl`) или любое значение CSS `max-width` и по умолчанию равно `48rem` — шире диалога формы, потому что тело — это проза в читаемой мере. `[D]` Форма Vue типизирует свойство как `ModalWidth` (именованные пресеты); любая другая длина CSS работает в рантайме, но форма Rust принимает простой `String`, и различие — в строгости проверки типов, а не в поведении.

На окно приходится ровно одна полоса прокрутки: тело растёт вместе с содержимым, и скроллер тела [Modal](./modal.md) — единственный скроллер. Старое свойство `bodyHeight` — область прокрутки с ограниченной высотой, вложенная в собственный скроллер модального окна, то есть та самая двойная прокрутка, ради устранения которой эта библиотека и существует, — выведено из употребления как мёртвый API; ни один потребитель в семействе никогда его не передавал. Обёртка `.s-protocol-modal` — класс-крючок оболочки, а не рисуемая поверхность: всё визуальное приходит из собственной таблицы стилей модального окна.

На телефонах модальное окно пристёгивается как нижний лист, и тот же единственный скроллер следует за ним; проза перетекает на ширину листа, а полоса подвала остаётся закреплённой под телом.

```hikari tsx
import { HkProtocolModal } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);

export default () => (
  <div>
    <button type="button" onClick={() => { open.value = true; }}>Read the notice</button>
    <HkProtocolModal
      modelValue={open.value}
      title="Privacy notice"
      width="36rem"
      content={"# Privacy\n\nWe keep the smallest set of records that lets the product work."}
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
      onAccept={() => {}}
      onDecline={() => {}}
    />
  </div>
);
```

```hikari rust
rsx! {
    ProtocolModal {
        open: true,
        title: Some("Privacy notice".to_string()),
        width: "36rem".to_string(),
        content: "# Privacy\n\nWe keep the smallest set of records that lets the product work.".to_string(),
    }
}
```

Карточка TSX открывает настоящее, более узкое окно с протоколом в один абзац; карточка Rust объявляет ту же рамку 36rem в своём открытом состоянии. С одним абзацем полосы прокрутки, можно сказать, нет — правило одной полосы прокрутки становится видимым только когда документ длинный, чем и занят следующий раздел.

## Markdown, глагол Copy и два рендерера

**Рендереры различаются.** Vue отрисовывает через `HMarkdownRenderer` (конвейер `marked`, санируемый DOMPurify в браузере). Зеркало Rust отрисовывает через собственный `MarkdownRenderer`, один детерминированный рендерер, который экранирует исходник и никогда не внедряет сырой HTML хоста. Класс обёртки байт в байт идентичен, поэтому для обычных заголовков, списков, выделений и цитат две карточки выглядят одинаково — но это не один и тот же движок, и протокол, который полагается на сырой HTML, отрисуется по-разному.

**Глагол Copy на стороне Rust принадлежит хосту.** Copy в Vue запускает сервис буфера обмена с тостом; у wasip2 нет буфера обмена, и в этом выпуске нет хоста тостов, поэтому зеркало Rust сообщает о нажатии через `on_copy`, а копию (и любое подтверждение) выполняет хост. Кнопка всё ещё заперта на содержимом, поэтому она никогда не активна, когда копировать нечего.

**[D]** Форма Rust отрисовывает свои глаголы через слот `footer` модального окна, а не через его список `footer_actions`. `ModalAction` зеркала действительно несёт `on_click`, но это `EventHandler<()>` — юнит-полезная нагрузка — тогда как этим трём глаголам нужны шлюз по содержимому и идентичность глагола внутри обработчика; слот позволяет собрать каждую кнопку с обоими, поэтому DOM — та же полоса `.hk-modal-footer` с теми же тремя небольшими кнопками в том же порядке, и каждый обработчик живой.

```hikari tsx
import { HkProtocolModal } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);

export default () => (
  <div>
    <button type="button" onClick={() => { open.value = true; }}>Open agreement</button>
    <HkProtocolModal
      modelValue={open.value}
      content={""}
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
      onAccept={() => {}}
      onDecline={() => {}}
    />
  </div>
);
```

```hikari rust
rsx! {
    ProtocolModal {
        open: true,
        title: Some("Agreement".to_string()),
        content: String::new(),
    }
}
```

Обе карточки показывают **пустой** протокол: `content` равен `""` на обеих сторонах, поэтому Copy и Accept несут нативный атрибут `disabled` и живым остаётся только Decline. Заголовки — два отката: карточка TSX опускает `title` и получает локализованное "Agreement", карточка Rust передаёт его явно. Это состояние, в которое страница попадает, когда её загрузка документа не удалась, — и именно поэтому шлюз важен: пользователь всегда может отказаться от пустого протокола и никогда не может его принять.

## Взаимодействие

Интерактивный пример держит флаг открытия в `ref` и трактует Accept как решение, которым владеет страница: принятие фиксирует согласие и затем закрывает, отказ фиксирует отказ и затем закрывает. Сам компонент никогда не пишет `modelValue` после глагола. Сторона Rust этой карточки — декларативная форма выше; у снимка нет обработчика, который можно запустить.

```hikari tsx
import { HkProtocolModal } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const open = ref(false);
const decision = ref("No answer yet.");
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <button type="button" onClick={() => { open.value = true; }}>Review terms</button>
    <span>{decision.value}</span>
    <HkProtocolModal
      modelValue={open.value}
      title="Terms of service"
      content={"## Short version\n\nUse the service kindly, and keep your key to yourself."}
      onUpdate:modelValue={(value: boolean) => { open.value = value; decision.value = value ? decision.value : "Closed without a decision."; }}
      onAccept={() => { open.value = false; decision.value = "Accepted."; }}
      onDecline={() => { open.value = false; decision.value = "Declined."; }}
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
| `title` | `String` | `undefined` | — |
| `content` | `String` | `""` | — |
| `acceptLabel` | `String` | `undefined` | — |
| `declineLabel` | `String` | `undefined` | — |
| `closable` | `Boolean` | `true` | — |
| `width` | `String as PropType<ModalWidth>` | `"48rem"` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:modelValue` | `boolean` |
| `accept` | — |
| `decline` | — |

### Rust

**Свойства** — `ProtocolModal`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`, default false). |
| `title` | `Option<String>` | `None` | Modal title (Vue: `title`, defaulting to the bundle's "Agreement"). |
| `content` | `String` | `""` | The protocol body as markdown (Vue: `content`, default empty). |
| `accept_label` | `Option<String>` | `None` | Accept button label override (Vue: `acceptLabel`). |
| `decline_label` | `Option<String>` | `None` | Decline button label override (Vue: `declineLabel`). |
| `closable` | `bool` | `true` | Allow dismissing without a decision (✕ / overlay / Esc); Vue default true. |
| `width` | `String` | `"48rem".to_string()` | Modal width — a preset or any CSS max-width (Vue default `"48rem"`). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the requested open state (Vue: `update:modelValue`); the shell only ever requests `false`, and the caller decides whether close means decline. |
| `on_accept` | `Option<EventHandler<()>>` | `None` | The Accept verb (gated on content, like Vue's disabled button). |
| `on_decline` | `Option<EventHandler<()>>` | `None` | The Decline verb (always live). |
| `on_copy` | `Option<EventHandler<()>>` | `None` | The Copy verb — the mirror's stand-in for Vue's clipboard + toast service; the host copies `content` (see the header delta). |

<!-- api:end -->

## Доступность

- Рамка — это диалог [Modal](./modal.md): `role="dialog"`, `aria-modal="true"`, `aria-label` из заголовка (локализованное "Agreement", когда ничего не передано, а явно пустой заголовок остаётся пустым — `??` в Vue нуллишный).
- Тело — обычный вывод markdown — заголовки, списки и выделения сохраняют нативную семантику, поэтому пользователь скринридера может просматривать документ по заголовкам. Держи в протоколе настоящие заголовки (`##`), а не жирные абзацы.
- Глаголы — настоящие кнопки в полосе подвала, в порядке чтения. Отказ идёт перед принятием и визуально, и в порядке Tab; главный глагол — последний.
- Отключённый Accept — нативная кнопка с `disabled`: о ней объявляется как о недоступной, и она не фокусируема. Поскольку обычная причина — неудачная загрузка документа, окружающая страница должна сказать, что документ не загрузился, а не оставлять пользователя гадать над мёртвым глаголом.
- ✕ закрывает без ответа. Это намеренно, и именно поэтому компонент не трактует закрытие как отказ.
- Rust следует тем же атрибутам; ловушка фокуса, дедупликация Escape и восстановление фокуса происходят только из `role` / `tabindex` зеркала модального окна — хост Rust сам ставит и восстанавливает фокус.

## Связанные компоненты

- [Modal](./modal.md) — рамка, скроллер и контракт закрытия, на которых строится эта страница.
- [ConfirmDialog](./confirm-dialog.md) — решение в одно предложение, когда документ читать не нужно.
- [MessageBox](./message-box.md) — императивный близнец, для согласия, поднимаемого из места вызова.
- [Drawer](./drawer.md) — боковая панель, когда документ — спутник страницы, а не шлюз.
