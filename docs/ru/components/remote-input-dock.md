---
title: Док удалённого ввода
icon: gamepad-2
component:
  layer: layer3
  group: window-desktop
  order: 140
  vue: HkRemoteInputDock
---

# RemoteInputDock Док удалённого ввода

`HkRemoteInputDock` — пульт дистанционного управления: плавающая кнопка, прикреплённая к углу над поверхностью удалённой сессии и раскрывающаяся в карточку управления удалённым вводом — переключатель режима указателя (прямое касание или виртуальная мышь), планшет кнопок удержания «левая / средняя / правая», нажатия «колесо вверх» и «колесо вниз» и слот для собственных элементов управления видом хоста.

Это ответ «телефон и десктоп» на одно взаимодействие: удерживать кнопку планшета одним пальцем, пока другой работает с холстом. Док не владеет ни состоянием указателя, ни транспортом — он сообщает биты кнопок и щелчки колеса в объект `actions`, поставляемый хостом, а что они значат, решает хост.

- Обращайтесь к нему всякий раз, когда поверхность под доком — удалённый экран, управляемый сессией: удалённый рабочий стол, консоль узла, медиапанель с указателем.
- Док — поверхность управления, а не сама сессия: ничто здесь не открывает соединение и не рендерит кадр.
- Этот компонент **только для Vue** — в крейте Rust нет поверхности удалённого ввода.

## Импорт

```tsx
import {
  HkRemoteInputDock,
  MASK_LEFT,
  MASK_MIDDLE,
  MASK_RIGHT,
  type RemoteButtonActions,
} from "@celestia-island/hikari";
```
`HkRemoteInputDock` принимает три свойства и один v-model:

- `mode` (`"direct"` или `"virtual"`, по умолчанию `"direct"`) — это `v-model:mode`: компонент порождает `update:mode` и никогда не меняет его сам;
- `actions` (`RemoteButtonActions | null`, по умолчанию `null`) — замыкание транспорта хоста. Когда его нет, планшет рендерится **отключённым**;
- `hidden` (по умолчанию `false`) скрывает весь пульт, например когда живой сессии нет.

Слот по умолчанию — собственные элементы управления видом хоста (вписать/заполнить, блокировка альбомной ориентации), рендеримые рядом внутри карточки под планшетом.

## Контракт транспорта

У `RemoteButtonActions` ровно два метода, и оба намеренно наивны:

- `setButtons(padHeldMask)` получает **собственные удерживаемые биты планшета** — абсолютную маску того, что планшет держит прямо сейчас, — на каждый переход. Это *не* глобальный набор нажатого. Хост обязан объединить её с каждым другим держателем (собственное удерживаемое состояние виртуального указателя, удержание другой поверхности), прежде чем отправлять кадр в провод; передача её дословно отпускает бит совместно живущего держателя.
- `wheel(units)` получает вертикальные щелчки в текущей позиции указателя хоста; положительное значение прокручивает вверх, от оператора.

Конвенция маски — это UI-маска, на которой уже говорит холст консоли узла: бит 0 — левая, бит 1 — **средняя**, бит 2 — правая, — экспортируемые как `MASK_LEFT` / `MASK_MIDDLE` / `MASK_RIGHT`. Она намеренно *не* маска VNC (где бит 1 — правая); хост, едущий на транспорте формы VNC, переназначает на своей границе.

```hikari tsx
import { HkRemoteInputDock, MASK_LEFT, MASK_MIDDLE, MASK_RIGHT, type RemoteButtonActions } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const wire = ref("idle");
const actions: RemoteButtonActions = {
  setButtons: (mask: number) => {
    const held = [MASK_LEFT, MASK_MIDDLE, MASK_RIGHT].filter((bit) => (mask & bit) !== 0).length;
    wire.value = `${held} button(s) held (mask ${mask})`;
  },
  wheel: (units: number) => { wire.value = `wheel ${units > 0 ? "up" : "down"}`; },
};

const surface: CSSProperties = { position: "relative", height: "280px", border: "1px solid #ccc", borderRadius: "8px", background: "#0d1117" };

export default () => (
  <div style={surface}>
    <p style={{ color: "#e6edf3", margin: "12px" }}>{wire.value}</p>
    <HkRemoteInputDock actions={actions} />
  </div>
);
```
Пример рисует тёмную, намеренно безразмерную «поверхность сессии», потому что док позиционирует себя `absolute` относительно своего содержащего блока: блок с `position: relative` — то, к чему он привязывается, и без него он улетел бы к ближайшему позиционированному предку.

## Семантика удержания: планшет, колесо и закрытие

Три кнопки планшета только для указателя: `pointerdown` нажимает, а `pointerup`, `pointerleave` и `pointercancel` все отпускают. Каждый переход отправляет текущую удерживаемую маску планшета через `setButtons`, поэтому перетаскивание с кнопки её отпускает — удалённый никогда не держит кнопку защёлкнутой из-за ухода указателя с элемента.

Удержание планшета держит карточку открытой: закрытие по внешнему `pointerdown` **отступает**, пока удерживается любой бит планшета. Это и есть флагманский телефонный поток — один палец держит, другой работает с холстом, — и поэтому закрытие не является простым `click`-вне обработчиком.

Каждый путь сноса принудительно отпускает: Escape, переключение `hidden` в true при открытой карточке и размонтирование — все обнуляют удерживаемые биты и отправляют `setButtons(0)`. Поэтому убранная кнопка никогда не оставит удалённый в защёлкнутом состоянии. Исчезновение объекта `actions` посреди жеста (упавшая сессия) тоже отпускает, потому что отключённый планшет иначе проглотил бы `pointerup`, завершающий удержание.

Кнопки колеса — обычные щелчки: `↑` отправляет `wheel(1)`, а `↓` отправляет `wheel(-1)`.

```hikari tsx
import { HkRemoteInputDock, type RemoteButtonActions } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const live = ref(true);
const log = ref<string[]>([]);
const actions = ref<RemoteButtonActions | null>({
  setButtons: (mask: number) => { log.value = [...log.value, `buttons ${mask}`]; },
  wheel: (units: number) => { log.value = [...log.value, `wheel ${units}`]; },
});

const surface: CSSProperties = { position: "relative", height: "300px", border: "1px solid #ccc", borderRadius: "8px", background: "#0d1117" };

export default () => (
  <div style={surface}>
    <button type="button" style={{ margin: "12px" }} onClick={() => { live.value = !live.value; actions.value = live.value ? actions.value : null; }}>
      {live.value ? "drop the session" : "restore the session"}
    </button>
    <p style={{ color: "#e6edf3", margin: "12px" }}>{log.value.join(" · ") || "nothing wired yet"}</p>
    <HkRemoteInputDock actions={actions.value} />
  </div>
);
```
Потеря сессии обнуляет `actions`; планшет становится отключённым, а любое удержание отпускается финальным `buttons 0` в журнале. Это путь отказа живой сессии, сделанный видимым.

## Режимы, скрытый пульт и слот хоста

Переключатель режима — настоящая `radiogroup`: две кнопки с `role="radio"`, `aria-checked`, скользящим tabindex (остановкой Tab служит только активная) и обработкой стрелок — влево и вправо переключают два режима и вызывают `update:mode`. Компонент никогда не хранит выбор, поэтому `v-model` хоста — истина.

`hidden` не рендерит ничего вовсе (компонент возвращает `null`), а переключение в true при открытой карточке сначала закрывает карточку — отпуская каждый удерживаемый бит и снимая слушателей документа, — чтобы невидимый док не мог продолжать проглатывать Escape за всё приложение.

Слушатели `Escape` и внешнего `pointerdown` стоят на `document` в фазе **захвата**, что и позволяет доку закрыться раньше, чем среагирует модальное окно-предок; Escape вызывает `preventDefault` и `stopPropagation`, пока док открыт и не скрыт.

Слот по умолчанию рендерится внутри собственного ряда карточки, под планшетом, — место для «вписать/заполнить», блокировки альбомной ориентации или любого другого элемента управления видом, добавляемого владеющей поверхностью.

```hikari tsx
import { HkRemoteInputDock, type RemoteButtonActions } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const mode = ref<"direct" | "virtual">("direct");
const actions: RemoteButtonActions = { setButtons: () => {}, wheel: () => {} };
const surface: CSSProperties = { position: "relative", height: "300px", border: "1px solid #ccc", borderRadius: "8px", background: "#0d1117" };

export default () => (
  <div style={surface}>
    <p style={{ color: "#e6edf3", margin: "12px" }}>mode: {mode.value}</p>
    <HkRemoteInputDock
      actions={actions}
      mode={mode.value}
      onUpdate:mode={(next: "direct" | "virtual") => { mode.value = next; }}
    >
      <button type="button" style={{ fontSize: "12px" }}>Fit</button>
    </HkRemoteInputDock>
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `mode` | <code>String as PropType&lt;"direct" &#124; "virtual"&gt;</code> | `"direct"` | — |
| `actions` | <code>Object as PropType&lt;RemoteButtonActions &#124; null&gt;</code> | `null` | — |
| `hidden` | `Boolean` | `false` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:mode` | <code>"direct" &#124; "virtual"</code> |

<!-- api:end -->
## Доступность

- Пульт — `<button>` с `aria-expanded` и доступным именем «Remote input». Кнопки режима несут только `aria-checked` (контракт `role="radio"`), поэтому имя выбранного режима доходит до вспомогательных технологий через radiogroup («Pointer mode»), а не через отдельную строку состояния.
- Radiogroup режима заявляет поведение стрелок влево/вправо, но не реализует ни Home / End, ни обработки клавиш за пределами переключения; обе клавиши просто переворачивают текущий режим.
- Кнопки планшета **только для указателя**: они отвечают на `pointerdown` / `pointerup`, а не на `click` или клавиатурное нажатие. Пользователь клавиатуры может их сфокусировать (это настоящие кнопки), но активация ничего не делает, что и есть честное ограничение жеста удержания, а не упущение. Кнопки колеса, напротив, обычные обработчики `onClick` и работают с клавиатуры.
- Планшет и группа режимов — две подписанные `group` внутри карточки, поэтому карточка объявляет «Remote input controls» и два своих кластера с собственными именами.
- Когда `actions` отсутствует, кнопки планшета `disabled`, что убирает их из порядка Tab и объявляет недоступными — док не просто выглядит инертным.
- Escape закрывает карточку и вызывает `preventDefault` + `stopPropagation`, пока слушатель подложки взведён; скрытый док ничего не проглатывает. Путь фокуса — браузерный по умолчанию: ничто не удерживается и ничто не восстанавливается.
- Док — `position: absolute` с z-index 3, выше поверхности сессии и выше виртуального курсора: это хром над поверхностью, поэтому он берёт события указателя, которые иначе управляли бы сессией под своей областью.

## Связанные компоненты

- [DockBar](./dock-bar.md) — общая плавающая панель инструментов для поверхности сессии, когда элементы управления не являются планшетом удалённого ввода.
- [Fab](./fab.md) — грамматика плавающей кнопки действия, которой следует пульт этого дока.
