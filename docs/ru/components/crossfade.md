---
title: Crossfade Кроссфейд
icon: blend
component:
  layer: layer2
  group: motion
  order: 140
  vue: HkCrossfade
  rust: Crossfade
---

# Crossfade Кроссфейд

`HkCrossfade` — это растворение на месте: старый контент гаснет, пока новый проявляется, на том же самом месте. Он отрисовывает сетку из одной ячейки, и каждое поколение занимает эту же ячейку, поэтому оба складываются с одной геометрией на всё время обмена — без пустого такта между ними, без перестроения рядом бок о бок, и хост, размеренный по контенту, остаётся высотой с более высокое из двух, пока не завершится уход.

- Прибегайте к нему всегда, когда ключ называет «что на сцене», а изменение должно читаться как растворение: переключение вида или режима, карточка авторизации, переходящая между экранами, панель настроек. Меняете `swapKey` — и обмен выполняется; отрисовываете то же значение — и ничего не происходит.
- Обмен — это **чистая непрозрачность, никогда не transform**. Это контракт, на который полагаются его потребители, поэтому именно поэтому [DirectionalSwap](./directional-swap.md) существует как отдельный компонент, а не как prop здесь, и поэтому обмен с изменением высоты требует [TransitionContainer](./transition-container.md), который оборачивает этот компонент и упорядочивает морфинг блока вокруг него.
- Если панель должна оставаться **смонтированной**, пока другая на экране (хранилище черновика, canvas, сокет), растворение — не тот инструмент: используйте вместо него [PaneHolder](./pane-holder.md).

## Импорт

```tsx
import { HkCrossfade } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Crossfade, CrossfadePhase
use hikari_components::prelude::*; // CrossfadeProps, rsx!, VNode
```

`Crossfade` — обычная функция `Crossfade(CrossfadeProps { … })`; внутри `rsx!` элементная форма — `Crossfade { … }`, и любой prop можно опустить. Слот по умолчанию формы Vue — это обязательное поле `children` в Rust, и есть одно поле, которое нужно зеркалу, но которого нет в Vue, — `previous`, замороженное уходящее поколение, — потому что снимок не может захватить поддерево так, как это делает `<Transition>` в Vue, удерживая собственного потомка.

## Растворение и что снимок может о нём показать

Обмен — это одна идентичность элемента (`swapKey`), заменённая другой внутри `<Transition>` в режиме по умолчанию с **отсутствующим `mode`** — это упущение и есть весь компонент: `out-in` вернул бы пустой уход между поколениями, а `in-out` сложил бы две копии полной непрозрачности. Обёртка элемента — простой `div.hk-crossfade-item` с `data-crossfade-key`, обе стороны работают с `--duration-normal` и кривой ease-out, а уходящая копия на время обмена также сбрасывает события указателя и помечается `inert` / `aria-hidden`.

`appear` растворяет элемент, присутствующий при монтировании; по умолчанию он выключен, потому что первая отрисовка — оболочка, восстановленное представление — не должна анимироваться никогда. `tag` выбирает элемент-хост (по умолчанию `div`) и применяется в Vue как есть; зеркало откатывается с пустой строки на `div`, так что сломанное имя элемента не может отрисоваться никогда.

```hikari tsx
import { HkCrossfade } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "360px" };
const view = ref("summary");

export default () => (
  <div style={frame}>
    <button type="button" onClick={() => { view.value = view.value === "summary" ? "details" : "summary"; }}>
      Swap view
    </button>
    <HkCrossfade swapKey={view.value}>
      {view.value === "summary"
        ? <p>Summary: three open tasks.</p>
        : <p>Details: the tasks, their owners and their due dates.</p>}
    </HkCrossfade>
    <HkCrossfade swapKey="settings" disabled>
      <p>A synchronous swap: same DOM, no dissolve.</p>
    </HkCrossfade>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;width:360px",
        button { "data-action": "swap-view", "Swap view" }
        Crossfade {
            swap_key: "summary".to_string(),
            phase: CrossfadePhase::Entering,
            previous_key: Some("details".to_string()),
            previous: Some(rsx! { p { "Details: the tasks, their owners and their due dates." } }),
            children: rsx! { p { "Summary: three open tasks." } },
        }
        Crossfade {
            swap_key: "settings".to_string(),
            disabled: true,
            children: rsx! { p { "A synchronous swap: same DOM, no dissolve." } },
        }
    }
}
```

**Снимок — это статичный кадр, и самого растворения в нём нет.** Rust-фенс выше рисует один момент обмена — оба поколения в ячейке, замороженное под входящим — а анимация, которая провела бы эти два статичных кадра из непрозрачности 1 в 0 и из 0 в 1, управляется средой выполнения хоста, а не снимком: снимок отрисовывает разметку, он не проигрывает переходы. То же относится и к растворению при монтировании в `appear`, и к описанной ниже последовательности входа; колонка Rust может зафиксировать ровно то, что наблюдаемо в DOM в одной фазе. В карточке выше второе поколение первого кроссфейда выставлено в `enter-from` (непрозрачность 0), а удержанное стоит в `leave-from`, и второй кроссфейд — это путь `disabled`: один голый элемент, без призрака.

## Управляемая фаза (Rust) против хуков Transition (Vue)

Vue управляет этим компонентом из своего движка `<Transition>` с привратником rAF: `beforeEnter` / `beforeLeave` взводят окно сообщаемого перехода и сторож зависшего обмена, `afterLeave` их завершает, а уходящая копия на выходе помечается как inert. У tairitsu нет хуков перехода, поэтому зеркало превращает этот жизненный цикл в **управляемый prop `phase`** и позволяет хосту быть часами:

- `enter` — только что взведённый обмен: оба поколения выставлены в своё состояние `*-from`.
- `entering` — идёт параллельное растворение: входящее в `*-enter-to`, удерживаемое уходящее в `*-leave-to`.
- `leaving` — хвост обмена: анимируется только уходящее поколение.
- `idle` — ничего не выполняется; классов перехода нет вовсе.

Таблица классов зеркала для этих состояний — тот же набор классов `hk-crossfade-*`, которые пишет Transition в Vue, так что таблице стилей не нужен второй диалект. Ещё два prop воспроизводят пути, по которым Vue идёт сам: `suppressed` — это вердикт сторожа хоста (`suppress` внутри Vue), а `disabled` / `suppressed` оба отрисовывают входящее поколение **голым** — без классов перехода, без призрака, — что и есть деградированный путь отрисовки в Vue.

**Хост управляет `previous`, и это самое большое отличие в компоненте.** `<Transition>` в Vue держит старое отрисованное поддерево смонтированным до `afterLeave`; зеркало не может снять снимок поддерева, поэтому хост передаёт замороженное поколение как `previous` плюс `previous_key` и очищает оба, когда уход завершается. Призрак существует только пока фаза не `idle` и два ключа различаются (возврат к тому же ключу или пустой/отсутствующий ключ previous не оставляют после себя ничего) — и поскольку отсутствующий элемент `previous` всё равно отрисовывает **пустой блок**, геометрия растворения выживает и у хоста, который сохранил только ключ.

```hikari tsx
import { HkCrossfade } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

export default () => (
  <div style={frame}>
    <HkCrossfade swapKey="billing" appear enter-delay={0}>
      <p>Billing address</p>
    </HkCrossfade>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        Crossfade {
            swap_key: "billing".to_string(),
            phase: CrossfadePhase::Idle,
            children: rsx! { p { "Billing address" } },
        }
        Crossfade {
            swap_key: "billing".to_string(),
            previous_key: Some("shipping".to_string()),
            previous: Some(rsx! { p { "Shipping address" } }),
            phase: CrossfadePhase::Enter,
            children: rsx! { p { "Billing address" } },
        }
    }
}
```

Обе карточки — статичные кадры одного компонента с разницей в одно состояние: первая — устоявшееся поколение, вторая — предкадр обмена. `appear` на стороне Vue и `phase: Idle` при монтировании на стороне Rust — одно и то же утверждение: «контент, который здесь сейчас, не появился анимацией входа». У зеркала нет `appear` вовсе: управляемый хост выражает растворение при монтировании, начиная с `Enter` вместо `Idle`, — поэтому этот prop отсутствует в его таблице, а не игнорируется.

## Последовательность входа и сторож зависания

`enterDelay` (мс, по умолчанию `0`) держит сторону **входа** с непрозрачностью 0 один такт, прежде чем начнётся её затухание, чтобы обмен с изменением высоты мог сначала погасить старый контент и проявить новый только когда блок готов. Применяемая задержка — не стиль времени выполнения: она едет как пользовательское свойство `--hk-crossfade-enter-delay` на хосте, которое правило входа из таблицы стилей читает после своей сокращённой записи `transition`. Сам prop лишь **расширяет собственные бюджеты компонента** — сторож и окно сообщаемого перехода — чтобы покрыть худший случай удержания. [TransitionContainer](./transition-container.md) — это компонент, который фактически его применяет.

Вторая половина истории безопасности — сторож зависшего обмена: бюджет — это `450ms` (`CROSSFADE_WATCHDOG_MS`) плюс неотрицательный `enterDelay`, что выше любого здорового завершения растворения. Если движок завис (rAF заморожен, так что уходящий элемент никогда не размонтируется), обход снимает замороженные классы, удаляет устаревший элемент и переключается на синхронную отрисовку, пока следующий `swapKey` снова не взведёт Transition.

Две асимметрии, о которых стоит знать перед портированием хоста:

- **Свойство задержки задаётся по-разному.** Vue задаёт `--hk-crossfade-enter-delay` на **предке** извне и должен сбрасывать его в `0ms` после каждого обмена, иначе вложенный кроссфейд внутри слота унаследует целый устаревший такт. Зеркало объявляет свойство на **собственном корне, из `enter_delay`** — вложенный кроссфейд тогда ограничивает своё собственное удержание, а внешнее значение хоста доходит до него только по наследованию.
- **Сторож — это данные, а не таймер.** В Rust `crossfade_watchdog_budget_ms`, `crossfade_watchdog_should_remove` (замороженный класс ухода **и** ключ элемента, который уже не активен) и `crossfade_retains_previous` — это бюджет, предикат обхода и правило удержания; часами, которые их запускают, владеет хост.

```hikari tsx
import { HkCrossfade } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

export default () => (
  <div style={frame}>
    <HkCrossfade swapKey={1}>
      <p>A one-line answer, taller box arriving next.</p>
    </HkCrossfade>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        Crossfade {
            swap_key: "detail".to_string(),
            previous_key: Some("summary".to_string()),
            previous: Some(rsx! { p { "The summary that is on its way out." } }),
            phase: CrossfadePhase::Enter,
            enter_delay: 300.0,
            children: rsx! { p { "A longer detail pane, held at opacity 0 until the box has grown." } },
        }
    }
}
```

`enter_delay: 300.0` пишет `--hk-crossfade-enter-delay:300ms` на собственный корень зеркала и расширяет его бюджеты до `750ms` — статичный кадр здесь **предкадр**: входящий контент уже в ячейке, отрисован прозрачным через `-enter-from` и ждёт истечения удержания. Ограничение нечисловых значений намеренное: `NaN` / бесконечности читаются как отсутствие удержания, так что сломанное число не может никогда остановить контент за пределами экрана.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `swapKey` | <code>[String, Number] as PropType&lt;string &#124; number&gt;</code> | — | ✓ |
| `tag` | `String` | `"div"` | — |
| `appear` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `enterDelay` | `Number` | `0` | — |

### Rust

**Свойства** — `Crossfade`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `swap_key` | `String` | `""` | Identity of the content on stage (Vue: `swapKey`, <code>String &#124; number</code>; the mirror keeps the string form and stamps it as `data-crossfade-key`). |
| `previous_key` | `Option<String>` | `None` | Key of the generation the host is still holding for the dissolve. |
| `previous` | `Option<Element>` | `None` | The frozen outgoing generation (Vue: the leaving vnode it manages). |
| `phase` | `CrossfadePhase` | `CrossfadePhase::Idle` | The controlled swap phase (see the header delta). |
| `enter_delay` | `f64` | `0.0` | Enter-side hold in ms (`--hk-crossfade-enter-delay`). |
| `disabled` | `bool` | `false` | No dissolve at all: the swap applies synchronously (Vue `disabled`). |
| `suppressed` | `bool` | `false` | The host's watchdog verdict (Vue's internal `suppress`): render the active generation bare until the next swap re-arms. |
| `tag` | `String` | `"div".to_string()` | Host element tag (Vue `tag`, default `div`). |
| `class` | `String` | `""` | Extra class appended after `hk-crossfade`. |
| `children` | `Element` | `(empty)` | The incoming generation's content (Vue: the default slot). |

<!-- api:end -->

## Доступность

- Уходящее поколение — мёртвый контент, и его убирают **и** из порядка обхода по Tab, и из дерева доступности: `inert` плюс `aria-hidden="true"`, пока оно растворяется. Без этого скринридер на всё время обмена проходит по устаревшему дубликату панели, а нажатие Tab может попасть внутрь копии, которая вот-вот исчезнет.
- **Плата за это — фокус.** Элемент управления в фокусе внутри уходящего элемента теряет фокус в браузере в тот момент, когда налагается `inert`, — на один `--duration` раньше, чем это сделало бы размонтирование. Хост, который меняет регион, в котором пользователь работает, должен переместить фокус **сначала**, а затем изменить `swapKey`.
- **Уменьшенное движение сохраняет растворение, но сокращает его**: при `prefers-reduced-motion: reduce` оба правила перехода откатываются к `--duration-fast` (0.15 с). Затухание не несёт движения — поэтому обмен сохраняется, а не убирается. Хосты, которые задействуют глобальный переключатель `html[data-css-animations="0"]`, фиксируют каждый переход в своей теме; этот компонент не добавляет для него варианта.
- Элемент-хост по умолчанию — простой `<div>`, он не несёт ни роли, ни имени, ни live-семантики — объявляйте «вид изменился» сами, если читатель зависит от того, чтобы это услышать. Ничто в компоненте не фокусируемо: остановки Tab целиком принадлежат контенту слота.
- `disabled` и путь `suppressed` сторожа отрисовывают голый элемент без классов перехода, так что нет состояния, в котором контент невидим, ожидая анимации.

## Связанные компоненты

- [DirectionalSwap](./directional-swap.md) — та же геометрия одной ячейки плюс перемещение с учётом направления; только Vue.
- [TransitionContainer](./transition-container.md) — это растворение, обёрнутое в измеряемый морфинг ширины/высоты, для обменов, у которых меняется блок.
- [ListTransition](./list-transition.md) — собрат для списков с ключами: строки входят, уходят и схлопывают зазор.
- [PhaseTransition](./phase-transition.md) — более старый обмен со слотом на каждое состояние, с тактом `out-in` и фиксированным затуханием.
- [PaneHolder](./pane-holder.md) — альтернатива, когда панели должны оставаться смонтированными, а не меняться местами.
- [Glow](./glow.md) и [Background](./background.md) — атмосферные эффекты только для Rust: движение, живущее вне любого обмена контентом.
