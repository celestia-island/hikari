---
title: Змеевидный разблокировщик
icon: spline
component:
  layer: layer3
  group: status-feedback
  order: 612
  vue: HkSerpentineUnlock
  parent: delete-gate-window
---

# SerpentineUnlock Змеевидный разблокировщик

- Это **не капча**: на сервере ничего не проверяется. Он существует для того, чтобы деструктивное действие стоило достаточно моторного внимания, чтобы не случиться случайно или по мышечной памяти.
- Обращайтесь к нему внутри окна удаления ([DeleteGateWindow](./delete-gate-window.md) монтирует его единственным элементом подтверждения); монтируйте напрямую, только когда окружающим подтверждением владеет сам хост.
- Подтверждение, которому нужно лишь решение, — [HkConfirmDialog](./confirm-dialog.md); цена этого элемента управления и есть суть, поэтому он принадлежит необратимым действиям.

## Импорт

```tsx
import { HkSerpentineUnlock } from "@celestia-island/hikari";
```
`HkSerpentineUnlock` есть только во Vue: `packages/components/src` не содержит ни `serpentine_unlock.rs`, ни `pub fn SerpentineUnlock`, поэтому у стороны Rust этой страницы в этой волне нет аналога. Три строковых свойства обязательны — `label`, `grabHint`, `trackingHint`; всё остальное (`seed`, `turns`, `tone`, `disabled`, `resetKey`) — необязательная настройка, а `tone` по умолчанию равен `"danger"`.

## Дорожка и ручка

Дорожка генерируется при каждом монтировании: ломаная из трёх рядов, начинающаяся у левого края на вертикальной осевой линии, делающая 3–5 засеянных поворотов на 90° со строгим чередованием горизонтальных и вертикальных отрезков и заканчивающаяся у правого края обратно на осевой линии горизонтальным финальным отрезком. `turns` — диапазон числа углов `[min, max]`; нарисованное число — засеянный выбор внутри него, приведённый к конструируемому нечётному значению, поэтому чётный запрос зажимается **вниз**, а значение по умолчанию — `[3, 5]`.

`seed` делает дорожку воспроизводимой — опустите его в проде (свежий лабиринт при каждом монтировании и есть задуманное поведение) и передайте фиксированное число для тестов и ревью дизайна. `label` называет то, что вот-вот произойдёт («this workspace»); `grabHint` — инструкция перед захватом ручки, а `trackingHint` — та, что показывается во время прохода.

```hikari tsx
import { HkSerpentineUnlock } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "520px" };

export default () => (
  <div style={column}>
    <HkSerpentineUnlock
      label="this workspace"
      grabHint="Hold the handle and follow the lane"
      trackingHint="Keep going"
      seed={7}
    />
    <HkSerpentineUnlock
      label="this account"
      grabHint="Hold the handle and trace the whole lane"
      trackingHint="Keep going — release only at the end"
      turns={[5, 7]}
      tone="danger"
      seed={11}
    />
  </div>
);
```
`tone` по умолчанию равен `"danger"` (акцент класса удаления) и `"default"` для нейтрального шлюза; класс-модификатор — `hk-serpentine--danger`. Сама дорожка — простая полилиния SVG под `aria-hidden`, с пройденным оверлеем, нарисованным `stroke-dashoffset`, — визуальный прогресс декоративен, *объявляемый* прогресс — строка подсказки.

## Слежение, отпускание и пружинный откат

Нажатие в пределах 24px от покоящейся ручки её захватывает; случайный щелчок в другом месте дорожки сначала игнорируется, поэтому неловкое движение не может убить идущий откат. Во время слежения указатель проецируется на дорожку (ближайшая точка), и прогресс — это спроецированная доля дуги: дуга дорожки длиннее её x-размаха из-за вертикальных отрезков, поэтому достижение дальнего края приземляется точно на 1. Слежение снисходительно по конструкции: в пределах 30px от дорожки ручка следует, вне её ручка остаётся там, где есть (сенсорное дрожание не должно стоить прохода), и состояния отказа нет.

Отпускание на 98% или больше подтверждает; любое более раннее отпускание порождает `cancel(progress)` и отпружинивает ручку назад. Под `prefers-reduced-motion: reduce` пружина схлопывается в мгновенный сброс. `disabled` делает шлюз инертным и выводит его из порядка Tab; `resetKey` отпружинивает ручку назад и очищает подтверждённое состояние после внешней отмены.

```hikari tsx
import { HkSerpentineUnlock } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";
import { ref } from "vue";

const wrap: CSSProperties = { display: "grid", gap: "12px", width: "520px" };
const busy = ref(false);
const resetKey = ref(0);
const status = ref("Idle");

export default () => (
  <div style={wrap}>
    <HkSerpentineUnlock
      label="this workspace"
      grabHint="Hold the handle and follow the lane"
      trackingHint="Keep going"
      disabled={busy.value}
      resetKey={resetKey.value}
      seed={3}
      onConfirm={() => { busy.value = true; status.value = "Confirmed — deleting…"; }}
      onCancel={(progress: number) => { status.value = `Released at ${Math.round(progress * 100)}%`; }}
    />
    <button type="button" onClick={() => { busy.value = false; resetKey.value += 1; status.value = "Idle"; }}>
      Re-arm
    </button>
    <p style={{ margin: 0, fontSize: "13px" }}>{status.value}</p>
  </div>
);
```
Кнопка повторного взвода принадлежит хосту: она снимает `disabled` и увеличивает `resetKey`, что и есть путь внешней отмены, для которого это свойство и существует. Шлюз читает `disabled` в каждой точке входа указателя и клавиатуры, поэтому родитель, переключающий его во время удаления, замораживает шлюз, а не гонится с ним.

## Клавиатурный путь

Шлюз фокусируется, и вся его работа достижима без указателя: сфокусируйте его, удерживайте `Space`, чтобы захватить ручку, управляйте стрелками — каждое нажатие продвигает один из двадцати шагов вдоль дорожки, — отпустите и нажмите `Enter` у цели. `Escape` отменяет на текущем прогрессе.

```hikari tsx
import { HkSerpentineUnlock } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", width: "520px" };

export default () => (
  <div style={column}>
    <HkSerpentineUnlock
      label="this workspace"
      grabHint="Press Space to grab, then steer with the arrow keys"
      trackingHint="Keep going, then press Enter at the end"
      tone="default"
      seed={2}
    />
    <p style={{ margin: 0, fontSize: "13px" }}>
      Keyboard: Space grabs, the arrow keys walk, Enter confirms at the goal, Escape cancels.
    </p>
  </div>
);
```
Шлюз с `tone="default"` выше — нейтральный вариант: тот же проход без акцента опасности, что и есть верная форма для действия в духе «передать владение», чьи последствия обратимы.

**Только Vue.** У этого компонента нет Rust-близнеца, поэтому каждый пример на этой странице — только TSX; у окна удаления, которое его размещает, тоже нет Rust-композиции, и Rust-хост, которому нужен осмысленный шлюз, собирает его рядом с зеркалированным модальным окном.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `label` | `String` | — | ✓ |
| `grabHint` | `String` | — | ✓ |
| `trackingHint` | `String` | — | ✓ |
| `seed` | `Number` | `null` | — |
| `turns` | `asPropType<[number, number]>(Array)` | `null` | — |
| `tone` | <code>String as PropType&lt;"default" &#124; "danger"&gt;</code> | `"danger"` | — |
| `disabled` | `Boolean` | `false` | — |
| `resetKey` | `Number` | `0` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `confirm` | — |
| `cancel` | `number` |

<!-- api:end -->
## Доступность

- Корень шлюза — `role="group"` с именем из `label`, поэтому группа объявляет, что она вот-вот сделает («this workspace, group»), и содержит проход.
- Это остановка Tab (`tabindex="0"`, пока включён, и `-1`, пока `disabled`) с полным клавиатурным путём — `Space` для захвата, стрелки для управления, `Enter` для подтверждения у цели, `Escape` для отмены, — поэтому жест никогда не является «только указателем».
- Строка подсказки — `aria-live="polite"` и сообщает прогресс двадцатипроцентными полосами (0, 20, 40, 60, 80, 100), пересчитываемыми в обе стороны: проход даёт пользователю скринридера те же путевые точки, что визуальная полоса прогресса даёт всем остальным.
- Полилиния SVG и ручка — декорация `aria-hidden`: ничто о ломаной не выставлено, поэтому геометрия может меняться при каждом монтировании, а скринридер никогда не встретит бессмысленную фигуру.
- После завершённого прохода, пока родитель действует по нему, шлюз `aria-busy`, а строка подсказки показывает спиннер, а не знак успеха: шлюз не знает, удалось ли действие родителя, и галочка заявила бы о завершении, которым он не владеет. **Дефект в исходниках:** корень шлюза рендерит `aria-busy="true"` только пока попытка подтверждена — состояние до прохода и во время него не несёт ничего, и атрибут никогда не сочетается с фазой занятости, которой на самом деле владеет родитель (спиннер в строке подсказки). Поэтому скринридер слышит движущийся текст подсказки без индикации занятости на группе, пока идёт удаление.
- `prefers-reduced-motion: reduce` заменяет пружину отката мгновенным сбросом; поведение шлюза не меняется, отбрасывается только движение.

## Связанные компоненты

- [DeleteGateWindow](./delete-gate-window.md) — окно подтверждения, которое монтирует этот шлюз единственным элементом подтверждения, в тоне `danger`.
