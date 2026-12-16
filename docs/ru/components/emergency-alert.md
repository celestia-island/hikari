---
title: Экстренное предупреждение
icon: siren
component:
  layer: layer3
  group: status-feedback
  order: 120
  vue: HkEmergencyAlert
---

# EmergencyAlert Экстренное предупреждение

`HkEmergencyAlert` — полный захват экрана из семейства тостов: когда условие делает нормальную работу невозможной, пока оно не устранено (исчерпана квота, все каналы связи с платформой. недоступны), затемняющий слой плюс одна полоса с сигнальной штриховкой занимает экран вместе с тональным значком, микро-надзаголовком, заголовком, необязательным описанием, чипом кода серьёзности, действиями хоста и встроенным откладыванием "Hide for now".

Это **средство отрисовки/хост** для контекста экстренных предупреждений, а не самостоятельный компонент с состоянием: предупреждения поднимаются, откладываются и снимаются через `useEmergencyAlert` (или функции уровня модуля), а этот компонент рисует то, что в этом контексте сейчас лежит. Монтируй его **один раз** на уровне оболочки, рядом с тостом.

- Обращайся к контексту, когда условие блокирует саму работу; закрываемое уведомление — это [Toast](./toast.md) или [Alert](./alert.md), а региональный сбой — это [ErrorBoundary](./error-boundary.md).
- Полоса никогда не блокирует: слой имеет `pointer-events: none`, и интерактивна только сама полоса, поэтому работа под ней продолжается, пока предупреждение стоит (это намеренное указание пользователя — предупреждение, через которое нельзя работать, это модальное окно, а не этот компонент).
- Этот компонент **только для Vue** — в Rust-крейте экстренной полосы нет.

## Импорт

```tsx
import {
  HEmergencyAlert,
  raiseEmergencyAlert,
  clearEmergencyAlert,
  snoozeEmergencyAlert,
  useEmergencyAlert,
  type EmergencyAction,
  type EmergencyAlertOptions,
  type EmergencySeverity,
} from "@celestia-island/hikari";
```

`HEmergencyAlert` не принимает **никаких свойств** и ничего не эмитит. Весь его API — это контекст, который он читает: `raiseEmergencyAlert(opts)`, `clearEmergencyAlert(id)`, `snoozeEmergencyAlert(id)` и `unsnoozeEmergencyAlert(id)`, либо реактивное представление `useEmergencyAlert()` (`alerts`, `raise`, `clear`, `snooze`).

## Подъём предупреждения

Предупреждение идентифицируется **выбранным вызывающим кодом id с пространством имён**. Повторный подъём того же id обновляет существующий элемент на месте — серьёзность, заголовок, описание, код, надзаголовок, действия, закрываемость — а повторное откладывание обновлением не отменяется: предупреждение, которое пользователь скрыл, остаётся скрытым, пока не будет очищен его эпизод.

`EmergencyAlertOptions` — это весь вход: `id`, `severity` (`"danger"` или `"warning"`), `title`, а также необязательные `description`, `code`, `kicker`, `actions`, `dismissible` (по умолчанию `true`) и хук `onSnooze`. Заголовки и описания предполагаются уже переведёнными — компонент переводит только свои собственные подписи и надзаголовок по умолчанию.

Надзаголовок по умолчанию — слово серьёзности ("CRITICAL ALERT" / "WARNING"), когда `kicker` пуст. Необязательные поля действительно необязательны: поднятое предупреждение без `code` не показывает чип, а без `description` не показывает строку описания.

```hikari tsx
import { HNotificationBell, HEmergencyAlert, raiseEmergencyAlert } from "@celestia-island/hikari";

raiseEmergencyAlert({
  id: "demo:links-down",
  severity: "danger",
  title: "Every platform link is down",
  description: "Sessions cannot be relayed until at least one link returns.",
  code: "ALL_PLATFORMS_DOWN",
  dismissible: false,
});

export default () => (
  <div style={{ display: "flex", justifyContent: "flex-end", padding: "12px" }}>
    <HNotificationBell />
    <HEmergencyAlert />
  </div>
);
```

Полоса телепортируется в `<body>`, поэтому пример-бокс — это лишь место, где смонтирован хост: карточка, которую видит читатель, находится вверху страницы поверх затемняющего занавеса.

`dismissible: false` — это форма для условия, через которое пользователь не может безопасно работать: нет кнопки откладывания, а Escape ничего не делает. Всегда доступный выход — `clearEmergencyAlert`.

## Полоса: приоритет, тон и строка «+N»

Полосу занимает только одно предупреждение. `danger` важнее `warning`, а более ранний подъём (`seq`) разрешает ничьи внутри одной серьёзности. Отложенные предупреждения полосу никогда не занимают.

Всё остальное, что активно и не отложено, не исчезает молча: полоса печатает строку "+N · more alert(s) pending", которая сама является вежливым live-регионом, чтобы читатель знал, что полоса показывает худшее из нескольких условий, а не единственное.

Тон — это серьёзность: `is-danger` или `is-warning` на слое, `danger` или `primary` на первом действии и значок ошибки или предупреждения для кода. Корень — `role="alert"` с `aria-live="assertive"`, и это единственная assertive-поверхность в семействе.

`[D]` Слой `.hk-emergency` берёт свой z-диапазон из `--hk-z-emergency` (по умолчанию 96000): выше ошибки-приземления (95000), строго ниже заголовка окна (100001). Его верхняя кромка сдвинута внутрь на `--hk-chrome-band-inset` — тот же двухопорный контракт, что использует модальное окно, — поэтому в нативной оболочке заголовок остаётся видимым и перетаскиваемым: предупреждение никогда его не накрывает. Занавес — фиксированный чёрный на 55%, намеренно независимый от темы: занавес, читающий токен фона темы, становился белой пеленой в светлых темах и переставал читаться как захват.

```hikari tsx
import { HEmergencyAlert, clearEmergencyAlert, raiseEmergencyAlert } from "@celestia-island/hikari";

raiseEmergencyAlert({
  id: "demo:links-down",
  severity: "danger",
  title: "Every platform link is down",
  code: "ALL_PLATFORMS_DOWN",
  dismissible: false,
});
raiseEmergencyAlert({
  id: "demo:quota",
  severity: "warning",
  title: "Export quota exhausted",
  description: "Exports resume next cycle.",
  code: "QUOTA_EXHAUSTED",
});
clearEmergencyAlert("demo:links-down");

export default () => <HEmergencyAlert />;
```

Пункт — это полоса; строка "+1 · more alert(s) pending" — предупреждение о квоте, ждущее за ней, а вызов очистки на уровне модуля — то, что оставляет в снимке одну полосу danger.

## Тематизация полосы

Полоса — одна из поверхностей, которую пакет темы должен перекрасить **целиком** — фон, значок предупреждения, движение — и для неё есть два рода крючков, чтобы теме никогда не приходилось перебивать правила компонента специфичностью селектора. Переменные материала и движения ниже читаются в месте применения как `var(--…, fallback)` и нигде не объявляются: тема задаёт их один раз на `:root[data-theme="…"]`, и они наследуются вниз до слоя, смонтированного в body:

| Крючок | Что рисует | По умолчанию |
| --- | --- | --- |
| `emergency.icon` (слот декора) | глиф внутри значка | `HkEmergencyIcon` — треугольник lucide; полоса передаёт декору активную `severity` |
| `--hk-emergency-icon-radius` / `-icon-bg` / `-icon-border` / `-icon-shadow` | диск значка под глифом | круг с тональным градиентом, тонким кольцом и ореолом |
| `--hk-emergency-band-texture` (+ `-texture-size` / `-position` / `-repeat`) | дополнительные слои краски поверх тональной дымки и цвета полосы | нет |
| `--hk-emergency-band-border-top` / `-border-bottom`, `--hk-emergency-band-shadow` | сигнальные кромки и подъём | тональные линии 2px, глубокая мягкая тень |
| `--hk-emergency-hairline` / `-hairline-glow` | двойная линия FUI внутри каждой кромки (`transparent` убирает её) | мягкая линия и её свечение |
| `--hk-emergency-action-*` (bg / border / color / hover-bg / hover-shadow / hover-filter) | кнопка действия полосы предупреждения | заливка дымкой, линейная рамка, цвет текста темы |
| `--hk-emergency-title-*` / `-kicker-*` (font / tracking; `weight` — только заголовок) | типографика заголовка и микрометки | страничный sans, mono-кикер |
| `--hk-emergency-scrim`, `--hk-emergency-scrim-filter` | завеса за полосой | чёрные чернила 55 %, размытие 2px |
| `--hk-emergency-enter-transform` / `-enter-filter` / `-enter-opacity` / `-enter-origin`, `--hk-emergency-band-transition`, `--hk-emergency-fade-duration` / `-fade-ease` | хореография входа / выхода | подъём `scaleY(0.72)` за 320ms, послойный фейд 240ms |
| `--hk-emergency-icon-idle`, `--hk-emergency-edge-idle` | циклы установившегося режима (сокращение `animation`; `none` останавливает) | дыхание значка и пульс сигнала кромки, 2.8s |

Семейство серьёзности (`--hk-emergency-tone` / `line` / `line-soft` / `edge-glow` / `wash` / `band-bg` / `scrim`) сохраняет прежнюю форму: оно объявлено на `.hk-emergency` и перенаправляется по состоянию полосы (`.hk-emergency.is-warning`), тема перенаправляет его **там**. Геометрия (полоса во всю ширину, коробка значка 72px, inset, z-диапазон), прозрачность указателя и оба выключателя уменьшенного движения остаются за компонентом: правила отключения ставят свойства в `none` после каждого крючка, поэтому перенаправленный цикл не переживёт ни `prefers-reduced-motion`, ни `.reduce-motion`.

```css
:root[data-theme="hazard-paper"] {
  --hk-emergency-icon-radius: 4px;
  --hk-emergency-icon-bg: linear-gradient(135deg, #e8e8e2, #f6f6f0);
  --hk-emergency-icon-border: 1px solid #4a4d49;
  --hk-emergency-band-texture: repeating-linear-gradient(135deg, rgb(255 245 0 / 18%) 0 8px, transparent 8px 16px);
  --hk-emergency-band-texture-size: 100% 6px;
  --hk-emergency-band-texture-position: 0 0;
  --hk-emergency-band-border-top: 0;
  --hk-emergency-enter-transform: translateY(-14px);
  --hk-emergency-icon-idle: none;
}
```

Тема, зарегистрировавшая собственный декор `emergency.icon`, рисует глиф внутри неизменной коробки 72px; глиф со своим значком убирает диск через `--hk-emergency-icon-bg: none; --hk-emergency-icon-border: 0;`. `HkEmergencyAlert.theme.contract.test.ts` закрепляет форму крючков.

## Откладывание, фокус и клавиатурный контракт

Встроенная кнопка откладывания ("Hide for now") отрисовывается, только когда элемент закрываем, а откладывание скрывает полосу до **снятия условия** — не на фиксированное время. Это контракт эпизода: откладывание запоминается по id, следующий случай того же предупреждения после снятия снова предупреждает, а `onSnooze` — это хук хоста (аналитика, счётчик на баннере), а не часть конечного автомата.

Фокус следует за полосой:

- когда полоса появляется, элемент вне полосы, бывший в фокусе, запоминается, а фокус после `nextTick` переходит на первое действие полосы;
- когда последняя полоса уходит, фокус возвращается к тому элементу **только если полоса всё ещё владеет им** — если пользователь переместил фокус в свою работу, пока предупреждение стояло, его не выдёргивают обратно;
- монтирование хоста с уже поднятым предупреждением прогоняет ту же хореографию один раз при монтировании с защитой для окружений без `document`.

Escape откладывает предупреждение, но только пока фокус внутри полосы и только когда элемент закрываем; обработчик клавиш ограничен полосой, поэтому он никогда не гоняется с собственным Escape стека модальных окон. Сам занавес — `aria-hidden` и не принимает события указателя.

```hikari tsx
import { HEmergencyAlert, raiseEmergencyAlert, snoozeEmergencyAlert } from "@celestia-island/hikari";
import { ref } from "vue";

const trail = ref("idle");

export default () => (
  <div style={{ display: "grid", gap: "8px" }}>
    <button
      type="button"
      onClick={() => {
        raiseEmergencyAlert({
          id: "demo:relay",
          severity: "warning",
          title: "Relay degraded",
          description: "Latency above the 400 ms budget.",
          code: "RELAY_DEGRADED",
          onSnooze: () => { trail.value = "snoozed"; },
        });
      }}
    >
      Raise a warning
    </button>
    <button type="button" onClick={() => { snoozeEmergencyAlert("demo:relay"); }}>
      Snooze it
    </button>
    <span>{trail.value}</span>
    <HEmergencyAlert />
  </div>
);
```

<!-- api:start -->
## API

### Vue

<!-- api:end -->

## Доступность

- Корень полосы — `role="alert"` с `aria-live="assertive"`: подъём прерывает всё, что сейчас говорит скринридер. В этом смысл экстренной поверхности и именно поэтому её нужно беречь для условий, которые делают работу невозможной — предупреждение, которое может подождать, относится к тосту.
- Надзаголовок — `aria-hidden`, и блок значка — `aria-hidden`; заголовок — это `h1`, а описание — абзац, поэтому озвучиваемое содержимое — это заголовок с тоном серьёзности и его объяснение, а не декоративная микро-подпись.
- Чип кода и строка "+N more" — это текст. Строка "+N" — собственный регион `aria-live="polite"`, поэтому она объявляется при изменении счётчика, отдельно от assertive-текста полосы.
- Фокус действительно перемещается: первое действие полосы получает фокус при подъёме, а при снятии фокус возвращается — но только если полоса всё ещё его держит. Занавес не запирает фокус, и страница под ним по замыслу остаётся доступной для фокуса.
- Escape откладывает только изнутри полосы и только для закрываемого предупреждения; поэтому у незакрываемой полосы вообще нет сочетания клавиш, и выход — собственное действие хоста.
- Текст кнопки откладывания — "Hide for now", а не "Dismiss", что соответствует поведению: предупреждение свёрнуто, а не отброшено — оно появляется в панели [NotificationBell](./notification-bell.md) и в [EmergencySnoozeTray](./emergency-snooze-tray.md). Пользователь скринридера, который отложил предупреждение, а потом ищет его в панели колокольчика, найдёт там действие "Show again".

## Связанные компоненты

- [EmergencySnoozeTray](./emergency-snooze-tray.md) — лоток на панели оформления, который сохраняет отложенные эпизоды доступными.
- [NotificationBell](./notification-bell.md) — панель журнала, которая также перечисляет отложенные эпизоды с путём восстановления.
- [Alert](./alert.md) — внутрипоточное закрываемое сообщение для условий, которые не блокируют работу.
