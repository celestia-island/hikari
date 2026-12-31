---
title: Виртуальная сенсорная панель
icon: mouse
component:
  layer: layer3
  group: window-desktop
  order: 170
  vue: HkVirtualMousePad
---

# VirtualMousePad

`HkVirtualMousePad` — сенсорная плоскость виртуальной мыши: перетаскивание по ней двигает указатель, которым хост уже владеет, а три кнопки мыши либо едут рядом с указателем, либо стоят в доке хоста. Она никогда не создаёт собственного состояния указателя: хост передаёт единственный экземпляр `useVirtualPointer`, которым уже управляет, а пад превращает жесты в переходы этого состояния.

- Используйте её, когда удалённый экран управляется указателем, который ДВИЖЕТСЯ вместе с пальцем, а не ЯВЛЯЕТСЯ пальцем (модель виртуальной мыши, а не прямой тач).
- Это поверхность жестов и место для кнопок, и ничего больше: ни сессии, ни транспорта, ни кадра.
- Этот компонент **только Vue** — в Rust-крейте нет поверхности удалённого ввода.

## Импорт

```tsx
import { HkVirtualMousePad, useVirtualPadGestures, useVirtualPointer, type VirtualPadGestureOptions } from "@celestia-island/hikari";
```

`HkVirtualMousePad` принимает пять prop и одно событие:

- `mode` (`"follow"` или `"planar"`, обязательно) выбирает модель взаимодействия;
- `pointer` (`UseVirtualPointer`, обязательно) — ЕДИНСТВЕННАЯ машина состояния указателя хоста;
- `viewport` (`RemoteViewport`, обязательно) — пространство удалённых пикселей, в котором живёт указатель;
- `buttonsTarget` (`HTMLElement`, необязательно) — куда рендерить место трёх кнопок planar-пада, обычно место в панели дока.
- `gestures` ("move" или "full", по умолчанию "move") выбирает грамматику жестов: "move" — описанная выше поверхность только движения, "full" добавляет нажатие, удержание, перетаскивание после удержания и перетаскивание мышью;
- `activity` выдаётся на каждый pointerdown внутри корня пада (в обоих режимах), включая встроенные лепестки-кнопки; место, телепортированное через `buttonsTarget`, находится вне корня и никогда его не выдаёт.

## Две модели

**follow** собирает `HkVirtualCursor` и включает его необязательный средний лепесток: три кнопки едут прямо рядом с указателем, там, где большой палец уже находится.

**planar** везде только двигает: вся поверхность тянет указатель, а кнопки выставлены через **слотовый** `buttons`. Хост получает `press(mask, down, pointerId?)`, `held` (живую маску) и `pressed` (биты, нажатые этим падом); `press` идёт через путь «один держатель на бит» и принимает только `MASK_LEFT` / `MASK_MIDDLE` / `MASK_RIGHT` — любой другой бит игнорируется. Передайте `buttonsTarget` — элемент места, которое хост держит в панели дока — и место телепортируется туда; без цели кнопки рендерятся встроенно. Возврат в `follow`, очистка цели или уход целевого элемента из документа отпускает биты, которые пад ещё держит: исчезнувшее место не может оставить кнопку удалённой машины зажатой. С исходным `pointerId` оконный pointerup/cancel пада отпускает и кнопку хоста, убранную посреди нажатия; без него это отпускание — забота хоста.

```tsx
import { MASK_LEFT, type HkVirtualMousePadButtonsSlot } from "@celestia-island/hikari";

// A host button styled through the seat slot:
const seatSlot = (slot: HkVirtualMousePadButtonsSlot) => (
  <button
    type="button"
    aria-pressed={(slot.pressed & MASK_LEFT) !== 0}
    onPointerdown={(event) => slot.press(MASK_LEFT, true, event.pointerId)}
    onPointerup={() => slot.press(MASK_LEFT, false)}
  >
    left
  </button>
);
```

```hikari tsx
import { HkVirtualMousePad, useVirtualPointer } from "@celestia-island/hikari";
import { defineComponent, ref } from "vue";
import type { CSSProperties } from "vue";

export default defineComponent({
  name: "VirtualMousePadDemo",
  setup() {
    const viewport = ref({ width: 1280, height: 720 });
    const readout = ref("no frames yet");
    const pointer = useVirtualPointer(viewport, {
      pointer: (x: number, y: number, buttons: number) => {
        readout.value = `${x}, ${y} · buttons ${buttons}`;
      },
      wheel: () => {},
    });
    const surface: CSSProperties = { position: "relative", height: "280px", border: "1px solid #ccc", borderRadius: "8px", background: "#0d1117" };
    return () => (
      <div>
        <div style={surface}>
          <HkVirtualMousePad mode="follow" pointer={pointer} viewport={viewport.value} />
        </div>
        <p>{readout.value}</p>
      </div>
    );
  },
});
```

Пример рисует «поверхность сессии» без размеров с `position: relative`, потому что пад — абсолютный оверлей: он покрывает свой содержащий блок, и именно от этого блока масштабируется каждое перетаскивание.

## Жесты указателя

`gestures="full"` добавляет полную грамматику указателя, общую для падов удалённого рабочего стола; пад реализует её экспортированным composable `useVirtualPadGestures`, который управляет тем же состоянием `useVirtualPointer`:

- касательное НАЖАТИЕ — отпущено в пределах `TAP_MAX_MS` и со смещением меньше `TAP_MAX_TRAVEL_PX` — отправляет одну переходную пару ЛЕВОГО клика через `pointer.click`;
- касательное ДВИЖЕНИЕ, перешедшее порог смещения раньше конца удержания, — это движение тачпада: оно двигает указатель без бита кнопки;
- неподвижное удержание длительностью `LONG_PRESS_MIN_MS` с последующим отпусканием отправляет одну переходную пару ПРАВОГО клика;
- удержание, которое начинает двигаться после `LONG_PRESS_MIN_MS`, становится перетаскиванием ЛЕВОЙ кнопкой: пад один раз нажимает ЛЕВУЮ, движет с зажатым битом и отпускает его на pointerup или pointercancel;
- нажатие основной кнопки физической мыши сразу начинает перетаскивание ЛЕВОЙ кнопкой, а отпускание вторичной кнопки его не завершает.

Владение и идентичность следуют правилу «один держатель на бит»: распознаватель нажимает бит только если никакая другая поверхность его уже не держит, отпускает только нажатые им биты и привязывает жест к своему `pointerId`, поэтому второй палец никогда не присоединяется к первому перетаскиванию и не завершает его. Потеря фокуса окном, скрытый документ, `lostpointercapture`, `pointercancel` и смена режима жестов отпускают только собственные биты распознавателя и сбрасывают жест; нажатие на кнопку остаётся этой кнопке. Событие `activity` срабатывает на каждый pointerdown внутри корня пада в обоих режимах — включая встроенные лепестки и исключая место, телепортированное через `buttonsTarget` — чтобы хост мог вернуть фокус клавиатуры своему холсту.

Сигнатура composable: `useVirtualPadGestures(host, pointer, enabled, opts?)`: `host` — ref элемента пада, `pointer` — `UseVirtualPointer` хоста или геттер, возвращающий его (вычисляется в начале каждого жеста, поэтому подменённый prop pointer отслеживается), `enabled` включает грамматику, а необязательные пороги `{ longPressMs, tapMaxMs, travelPx }` по умолчанию равны общим константам `LONG_PRESS_MIN_MS`, `TAP_MAX_MS` и `TAP_MAX_TRAVEL_PX`. Он возвращает `{ reset() }`, который сбрасывает идущий жест и отпускает его биты.

## Одно состояние указателя, один держатель на бит

Пад порождает три вида переходов, все через переданный хостом указатель: читается `state` (позиция и удерживаемые биты), из перетаскивания вызывается `nudge`, из лепестка кнопки — `press`. Поэтому sink-и хоста видят каждый кадр; вторая частичная машина состояния раздвоила бы истину — вот почему пад принимает `pointer` как prop, а не вызывает композабл сам.

Пад никогда не забирает бит, который уже удерживает другая поверхность: нажатие выдаётся только пока собственный набор `pressedHere` пада пуст для этого бита (его держит другая поверхность), а отпускание — только для бита, который нажал именно этот пад. Контракт `RemoteButtonActions` на стороне хоста объединяет всех держателей перед отправкой кадра — один держатель на бит.


Слот `buttons` — **слотовый**: `press` идёт через путь «один держатель на бит» пада и питает то же состояние указателя. Третий аргумент, исходный `pointerId`, позволяет оконному pointerup/cancel пада отпустить и кнопку, которую хост убрал посреди нажатия; без него это отпускание — забота хоста. Смена режима/цели или размонтирование отпускают биты пада. `press` принимает только `MASK_LEFT` / `MASK_MIDDLE` / `MASK_RIGHT` (другие биты игнорируются); тип нагрузки слота — экспортированный `HkVirtualMousePadButtonsSlot`.

```hikari tsx
import { HkVirtualMousePad, useVirtualPointer } from "@celestia-island/hikari";
import { defineComponent, ref } from "vue";
import type { CSSProperties } from "vue";

export default defineComponent({
  name: "PlanarPadDemo",
  setup() {
    const seat = ref<HTMLElement | null>(null);
    const viewport = ref({ width: 1280, height: 720 });
    const readout = ref("no frames yet");
    const pointer = useVirtualPointer(viewport, {
      pointer: (x: number, y: number, buttons: number) => {
        readout.value = `${x}, ${y} · buttons ${buttons}`;
      },
      wheel: () => {},
    });
    const surface: CSSProperties = { position: "relative", height: "260px", border: "1px solid #ccc", borderRadius: "8px", background: "#0d1117" };
    const bar: CSSProperties = { display: "flex", gap: "6px", marginTop: "8px" };
    return () => (
      <div>
        <div style={surface}>
          <HkVirtualMousePad
            mode="planar"
            pointer={pointer}
            viewport={viewport.value}
            buttonsTarget={seat.value}
          />
        </div>
        <div style={bar} ref={seat} />
        <p>{readout.value}</p>
      </div>
    );
  },
});
```

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `mode` | <code>String as PropType&lt;"follow" &#124; "planar"&gt;</code> | — | ✓ |
| `pointer` | `Object as PropType<UseVirtualPointer>` | — | ✓ |
| `viewport` | `Object as PropType<RemoteViewport>` | — | ✓ |
| `buttonsTarget` | <code>Object as PropType&lt;HTMLElement &#124; null&gt;</code> | `null` | — |
| `gestures` | <code>String as PropType&lt;"move" &#124; "full"&gt;</code> | `"move"` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `activity` | — |

<!-- api:end -->

## Доступность

- Корень пада — размеченная `group` («Virtual mouse pad»).
- Перетаскивание только для указателя, и это честно: пользователи клавиатуры двигают удалённый указатель фокусируемыми элементами управления хоста, а не сенсорной плоскостью.
- Три кнопки-места — настоящие кнопки с локализованными доступными именами, а удерживаемая кнопка выставляет `data-held`, так что нажатое состояние не держится только на цвете.
- В режиме `planar` кнопки — это место дока хоста, поэтому порядок фокуса следует за доком, а не за падом.

## Связанные компоненты

- [VirtualCursor](./virtual-cursor.md) — отрисованный указатель, который собирает режим follow.
- [RemoteInputDock](./remote-input-dock.md) — панель дока, чьё место принимает planar-кнопки.
- [VirtualKeyboard](./virtual-keyboard.md) — клавишная половина той же поверхности удалённого управления.
