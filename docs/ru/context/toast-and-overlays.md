# Тосты и оверлеи: контексты обратной связи

Семейство обратной связи — четыре контекста уровня модуля, делящие один журнал и один
реестр наложения: хранилище тостов, шлюз блокирующего тоста, полоса экстренного
предупреждения и журнал центра уведомлений записывают показанное, тогда как менеджер
всплывающих окон и реестр оверлеев решают, как каждое всплывающее окно накладывается и
закрывается. Хост монтирует каждую визуальную половину один раз и управляет всеми ими
через экспортируемые функции; ни одна поверхность не держит частную копию стопки,
z-порядка или журнала.

## Семейство тостов

`useToast()` возвращает реактивный список слотов `toasts` плюс `show`, `error`,
`success`, `warning`, `info`, `loading` и `remove`. Пуши агрегируются по типу (или по
явному `key`) в один слот, ограничиваются пятью сложенными сообщениями, схлопывают
идентичное подряд сообщение и перезапускают часы авто-закрытия (`TOAST_DURATION`: error
и warning 30 с, success и info 3 с, loading никогда; таймеры идут на `cronBus`). Слоты
error и warning журналируются по умолчанию; `copyable`, `action` и `journal` — свойства
на слот. `useBlockingToast()` возвращает `queue` и `show`;
`showBlockingToast(message, options)` разрешается в `true` при подтверждении и в `false` при
отмене или таймауте, а `resolveBlockingToast(id, value)` / `clearBlockingToasts()` завершают
ожидающие запросы.
`useEmergencyAlert()` возвращает `alerts`, `raise`, `clear` и `snooze`;
`raiseEmergencyAlert({ id, severity, title, ... })` поднимает заново на месте, не оживляя
snooze, а отложенные id сохраняются в sessionStorage. `useNotificationCenter()`
возвращает журнал (`entries`, `record`, `setState`, `forget`, `markAllRead`, `reset`); он
держит 100 записей в sessionStorage, а открытие колокольчика — это квитанция о
прочтении. Визуальные половины — `HToast`, `HBlockingToast` и `HEmergencyAlert`;
монтируй каждую один раз на уровне оболочки. Дизайн уведомлений (что журналируется,
хранение, повтор и размещение) живёт в
[Центр уведомлений: грамматика исчезновения](../design/notification-center.md); эта
страница задаёт только форму API.

## Контексты оверлеев и всплывающих окон

- **Менеджер всплывающих окон** — `usePopupManager()` возвращает `registry` (readonly-карта),
  `register(kind, locksScroll?, title?, blocking?, requestClose?)`, возвращающий
  `{ id, zIndex }`, `setTitle`, `setBlocking`, `unregister`, `isOpen` и `closeAbove`. Полосы
  берутся из `POPUP_Z_BANDS` и шагают на `POPUP_Z_STEP`; производные ref `hasLiveWindow` и
  `topWindowZ` — то, что читает хром диалоговых окон, а менеджер публикует `data-hk-window-open`
  на `<html>`, пока окно живо.
- **Реестр оверлеев** — `useOverlay({ name, group?, onCloseRequested? })` возвращает
  `{ isOpen, open, close, toggle, onUpdate }` и регистрируется, пока открыт; `closeAll()`
  закрывает каждую зарегистрированную поверхность, а `isOverlayOpen(name)` опрашивает их.
  Записи ключуются по экземпляру, поэтому два одноимённых селекта не могут перезаписать
  друг друга.
- **Корни оверлеев и границы всплывающих окон** — Teleport'ы целятся в `ensureOverlayRoot()`
  (`OVERLAY_ROOT_SELECTOR`, `OVERLAY_Z`); слои HUD едут через `#hk-hud-root`.
  `configurePopupInsets({ top, right, bottom, left } | null)` из `/runtime` сжимает регион,
  который могут занимать всплывающие окна, позиционируемые JS, зеркалирует
  `--hk-popup-inset-*` и питает `popupViewportRect()`.
- **Глобальный слот всплывающего окна** — `HkPopupSelect` — один активный экземпляр уровня
  модуля; `isAnyPopupOpen()` и `closeAllPopups()` его инспектируют и закрывают.
- **Обмен сообщениями** — `useMessaging()`, `registerTransport(transport)` и
  `registerNativeBridge()` направляют обратную связь во встроенные транспорты `toast` и
  `browser` плюс зарегистрированные хостом; транспорт toast пушит через хранилище тостов.
- **Идентификация экрана и диалог прогресса** —
  `showScreenIdentify({ number, name?, durationMs? })` и `useScreenIdentify()` управляют
  `HkScreenIdentifyHost`; `showProgressDialog({ title })` из `/runtime` возвращает
  дескриптор для `HkProgressDialog`. Оба сообщают о себе в рантайм-реестр.

## Работающий пример: тост, журнал и колокольчик

Карточка пушит один тост error (журналируется по умолчанию), один тост success (без
журнала) и одну запись, журналируемую хостом, затем монтирует стопку тостов и
колокольчик. Тост error и запись хоста попадают в колокольчик; тост success — никогда.

```hikari tsx
import { ref } from "vue";
import { HNotificationBell, HToast, recordNotification, useToast } from "@celestia-island/hikari";

export default {
  setup() {
    const toast = useToast();
    const uploads = ref(0);

    function pushError() {
      uploads.value += 1;
      toast.error(`Upload failed: 504 from storage (${uploads.value})`);
    }

    function pushSuccess() {
      toast.success("Config saved");
    }

    function recordEntry() {
      recordNotification({
        id: "docs-demo:quota",
        kind: "custom",
        tone: "warning",
        title: "Quota almost spent",
        code: "QUOTA_80",
        detail: "82% of the monthly quota is used.",
      });
    }

    return () => (
      <div style={{ display: "grid", gap: "8px", justifyContent: "start" }}>
        <button type="button" onClick={pushError}>Push an error toast</button>
        <button type="button" onClick={pushSuccess}>Push a success toast</button>
        <button type="button" onClick={recordEntry}>Record a journal entry</button>
        <HToast />
        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <HNotificationBell />
        </div>
      </div>
    );
  },
};
```

Ошибка и запись попадают в колокольчик; тост success живёт только в угловой стопке три
секунды. Нажатие кнопки копирования на ошибке пишет через хаб буфера обмена, а открытие
колокольчика помечает каждую запись прочитанной, ничего не переигрывая.

## Работающий пример: модальное окно в менеджере всплывающих окон

Модальное окно регистрируется в менеджере всплывающих окон, пока открыто, и
производные ref ниже читают живую стопку: `hasLiveWindow` переключается в true, а
`topWindowZ` называет слот полосы, который занимает окно. Карточка никогда сама не
вызывает `usePopupManager().register` — регистрацией владеет `HModal`.

```hikari tsx
import { ref } from "vue";
import { HModal, hasLiveWindow, topWindowZ } from "@celestia-island/hikari";

export default {
  setup() {
    const open = ref(false);
    return () => (
      <div style={{ display: "grid", gap: "8px", justifyContent: "start" }}>
        <button type="button" onClick={() => { open.value = true; }}>Open the modal</button>
        <p>{`hasLiveWindow=${String(hasLiveWindow.value)} topWindowZ=${String(topWindowZ.value)}`}</p>
        <HModal
          modelValue={open.value}
          title="Demo modal"
          onUpdate:modelValue={(value: boolean) => { open.value = value; }}
        >
          <p>This window is registered in the popup manager while it is open.</p>
        </HModal>
      </div>
    );
  },
};
```

Открытие модального окна регистрирует запись окна; строка переключается на
`hasLiveWindow=true`, а `topWindowZ` сообщает свой слот. Закрытие по ✕, маске или Escape
удаляет запись, и строка возвращается к `false` и `null`.

## Сторона Rust: use_toast и Toast

Rust-зеркало — потоколокальное (thread-local) хранилище тостов: `use_toast()`
возвращает копируемый дескриптор `ToastStore` с `success`, `error`, `warning`, `info`,
`loading`, `show`, `push`, `remove`, `slots`, `displayed_message` и `clear`;
`Toast { on_copy }` рисует стопку, а `ToastItemView` рисует один слот. Фенс ниже пушит
два сообщения и рисует стопку на месте — один слот error и один слот success.

```hikari rust
let toast = use_toast();
toast.error("Upload failed: 504 from storage");
toast.success("Config saved");
rsx! {
    Toast {}
}
```

> **Дельты Rust, объявленные в исходнике.** Rust-`Toast` рисует на месте
> (`.hk-toast-container` имеет `position: fixed`, поэтому вырывается из макета) и
> теряет ограду наложения корня оверлея; крейт не предоставляет операции буфера обмена,
> поэтому `on_copy` — это `Callback<String>` хоста, а не встроенная кнопка копирования.
> У журнала уведомлений, экстренных предупреждений, контекстов оверлея и всплывающих
> окон, границ всплывающих окон и мессенджинга нет Rust-зеркала в крейте компонентов.

## Что сюда не принадлежит

Эта страница владеет формой API контекстов обратной связи и оверлеев; грамматика дизайна
уведомлений, правила хранения и размещения живут в
[Центр уведомлений: грамматика исчезновения](../design/notification-center.md), а
свойства и слоты каждой поверхности живут на её странице компонента. Хост не вызывает
`usePopupManager().register` для компонента, который уже регистрируется сам, не
монтирует второй `<HToast />` и не вызывает `closeAll()`, когда имеет в виду закрыть
собственное всплывающее окно, — `closeAll()` — глобальный аварийный выход.

## Связанные страницы

- [Центр уведомлений: грамматика исчезновения](../design/notification-center.md) — владелец
  дизайна журнала уведомлений.
- [Toast](../components/toast.md) — преходящая стопка, рядом с которой сидят эти карточки.
- [BlockingToast](../components/blocking-toast.md) — шлюз, блокирующий поток.
- [EmergencyAlert](../components/emergency-alert.md) — полноэкранный захват.
- [Modal](../components/modal.md) — одна из поверхностей окна, которые накладывает
  менеджер всплывающих окон.
- [FloatingLayer](../components/floating-layer.md) — компонент, который читает реестр и
  рисует всплывающие окна на верной глубине.
