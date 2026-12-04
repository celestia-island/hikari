---
title: PhaseTransition Переход фаз
icon: iteration-ccw
component:
  layer: layer2
  group: motion
  order: 180
  vue: HkPhaseTransition
  rust: PhaseTransition
---

# PhaseTransition Переход фаз

`HkPhaseTransition` — подмена по конечному автомату: дайте ему объект `state` с полем `type`, и он отрендерит слот, названный по этому типу, внутри перехода с `mode="out-in"`, ключеванного типом плюс остальной частью состояния. Это небольшой, более старый примитив для «у этой поверхности есть именованные фазы, и у каждой фазы своя разметка» — загрузка, пустота, ошибка, готово.

- Обращайтесь к нему, когда фазы уже являются закрытым набором слотов и разметка каждой фазы написана независимо. Смена — короткое затухание со сдвигом (`out-in`: старая фаза уходит раньше, чем приходит новая), по одной фазе за раз.
- Это **не** тот же инструмент, что [Crossfade](./crossfade.md). Тот держит оба поколения в одной ячейке и растворяет их чистой прозрачностью; этот ключует слоты и прогоняет затухание плюс `translateY` с тактом выхода между ними. Если ничего не нужно обрезать и вы не хотите пустого такта, Crossfade — современный выбор.
- Собственной хореографии размеров у него нет — блок следует содержимому фазы. Подмена, чей блок должен морфиться, — это [TransitionContainer](./transition-container.md).

## Импорт

```tsx
import { HkPhaseTransition, type PhaseState } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PhaseTransition, phase_transition_key
use hikari_components::prelude::*; // PhaseTransitionProps, rsx!, VNode
```
`PhaseTransition` — обычная функция, `PhaseTransition(PhaseTransitionProps { … })`; внутри `rsx!` любое свойство можно опустить — имя фазы и дайджест по умолчанию равны пустой строке, и `content` тоже, что тогда рендерит обёртку вокруг ничего. `phase_transition_key` — публичный помощник, строящий ключ перехода, поэтому хост может закрепить то же выведение ключа вне компонента.

## Фазы, слоты и ключ

`state` — это `{ type, ... }`. Компонент ищет слот с именем `state.type` и рендерит его со всем состоянием как аргументом; если слота нет, он рендерит `null` — без обёртки, без ошибки. Отрендеренное содержимое обёрнуто в `div.hk-phase-content`, а ключ обёртки — это `state.type` плюс JSON-дайджест остальных полей, поэтому смена фазы заново ключует узел, как и несвязанная смена поля внутри той же фазы.

Поскольку дерево — `<Transition name="hk-phase" mode="out-in" appear>`, первая фаза появляется с затуханием при монтировании (`appear` здесь безусловен), смена прогоняет уход уходящей фазы до входа входящей, а кривые таблицы стилей намеренно асимметричны: быстро (0.15s) в обе стороны, `hk-phase-enter-from` на `translateY(8px)`, `hk-phase-leave-to` на `translateY(-8px)`.

```hikari tsx
import { HkPhaseTransition } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "380px" };
const buttons: CSSProperties = { display: "flex", gap: "8px" };
const phase = ref("loading");

export default () => (
  <div style={frame}>
    <div style={buttons}>
      <button type="button" onClick={() => { phase.value = "loading"; }}>Loading</button>
      <button type="button" onClick={() => { phase.value = "ready"; }}>Ready</button>
      <button type="button" onClick={() => { phase.value = "empty"; }}>Empty</button>
    </div>
    <HkPhaseTransition state={{ type: phase.value, id: "inbox" }}>
      {{
        loading: () => <p>Loading the inbox…</p>,
        ready: () => <p>Twelve messages, two unread.</p>,
        empty: () => <p>Nothing here yet.</p>,
      }}
    </HkPhaseTransition>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:380px",
        button { "data-phase": "loading", "Loading" }
        button { "data-phase": "ready", "Ready" }
        PhaseTransition {
            phase: "ready".to_string(),
            detail: "id:inbox".to_string(),
            content: rsx! { p { "Twelve messages, two unread." } },
        }
    }
}
```
**Снимок — застывший кадр: ни затухания, ни сдвига в нём нет.** Карточка Rust рисует входящую фазу такой, какой она выглядит между двумя тактами, — обёртка `hk-phase-content` существует, держит `key` и несёт собственное содержимое фазы; классы `hk-phase-*` и `translateY` между ними принадлежат рантайму, исполняющему переход, чего снимок не делает. По той же причине ряд кнопок в снимке — инертная декорация: снимок никогда не выполняет щелчок.

## Что зеркало Rust несёт и не несёт

Зеркало — **адаптация**, и его шапка файла так и говорит. Три вещи различаются по конструкции:

- **Нет именованных слотов.** В rsx tairitsu нет реестра слотов, поэтому вызывающий передаёт содержимое активной фазы как `content` (элемент), а не как один из нескольких слотов. Имя самой фазы всё равно получает свойство `phase`, потому что оно часть ключа.
- **Дайджест ключа — за вызывающим.** Vue вычисляет `type + JSON.stringify(entries)` внутри. У зеркала нет рефлексии JSON во время выполнения, поэтому хост передаёт `detail` — собственный дайджест тех же полей, кроме `type`, — а зеркало ключует по `phase + ":" + detail`, или по одному `phase`, когда `detail` пуст. Это и делает `phase_transition_key`, и поэтому две формы **не побайтово идентичны** в своих ключах, даже когда идентичны в DOM.
- **Нет драйвера перехода.** У `tairitsu` нет машинерии `<Transition>`, поэтому классы `.hk-phase-enter-active` / `-leave-active` из таблицы стилей не имеют в Rust автоматического драйвера: при смене ключа обёртка просто **перемонтируется**, а хост, которому нужно затухание, должен применить эти классы сам. CSS всё равно компилируется и поставляется в обеих формах, поэтому таблицы стилей совпадают, хотя поведение — нет.

Компонент к тому же никогда не перекрывает своё содержимое ни в одной форме: фазы исключительны по конструкции, поэтому нет ни наложения, ни мёртвой копии. Это единственное место, где этот старый примитив *проще* семейства растворения — ценой такта выхода.

```hikari tsx
import { HkPhaseTransition } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "380px" };
const failures = ref(0);

export default () => (
  <div style={frame}>
    <button type="button" onClick={() => { failures.value += 1; }}>Fail once more</button>
    <HkPhaseTransition state={{ type: failures.value === 0 ? "ready" : "error", attempt: failures.value }}>
      {{
        ready: () => <p>Synced.</p>,
        error: () => <p>Could not reach the server. Attempt {failures.value}.</p>,
      }}
    </HkPhaseTransition>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:380px",
        PhaseTransition {
            phase: "error".to_string(),
            detail: "attempt:2".to_string(),
            content: rsx! { p { "Could not reach the server. Attempt 2." } },
        }
        PhaseTransition {
            phase: "error".to_string(),
            detail: "attempt:3".to_string(),
            content: rsx! { p { "Could not reach the server. Attempt 3." } },
        }
    }
}
```
Две карточки выше и есть суть дайджеста ключа: тот же `type`, другие поля, следовательно **два разных ключа** и два отдельных обмена вместо одной молча изменённой фазы. Пример Vue показывает то же с другой стороны — поле `attempt` часть состояния, поэтому каждый провал заново входит в фазу ошибки и повторяет своё затухание. В застывшем кадре две карточки Rust неразличимы; различие несут ключи внутри `div.hk-phase-content`, а не пиксели.

## Уменьшенное движение и таблица стилей

Таблица стилей сохраняет кросс-фейд прозрачности под `prefers-reduced-motion: reduce` и убирает сдвиг `translateY` с обеих сторон, сокращая обе дорожки до `--duration-fast`. Глобальный выключатель хоста `html[data-css-animations="0"]` обрабатывается собственной таблицей стилей темы хоста, которая закрепляет эти переходы как любые другие, — медиаблок существует для хостов, не подключивших выключатель. В форме Rust ничего из этого не запускается, если хост не применит классы, поэтому Rust-хост с уменьшенным движением просто перемонтирует без движения.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `state` | `Object as PropType<PhaseState>` | — | ✓ |

### Rust

**Свойства** — `PhaseTransition`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `phase` | `String` | `""` | Vue `state.type` — also the key prefix. |
| `detail` | `String` | `""` | Digest of the state's remaining fields (Vue: JSON of the `k:v` pairs that are not `type`). |
| `content` | `Element` | `(empty)` | The active phase's rendered content (Vue: the slot named `phase`). |

<!-- api:end -->
## Доступность

- Фазы исключительны, а обмен — `out-in`, поэтому в дереве и достижимой в любой момент находится только одна фаза: нечего читать в устаревшей копии, нет ловушки фокуса в призраке. Цена — такт между уходом и входом, в течение которого регион ненадолго пуст.
- Ничто не объявляется. У `div.hk-phase-content` нет ни роли, ни поведения live region, поэтому смена фазы с `loading` на `error` невидима для скринридера, если только разметка самой фазы ошибки не несёт сообщение и хост не ставит рядом live region.
- Фокус не управляется: элемент управления в фокусе внутри уходящей фазы размонтируется вместе с ней, и фокус падает на `body`. Переведите фокус во входящую фазу, если читатель работал внутри старой.
- **Отсутствующий слот рендерит ничего** — без обёртки, без отката. Во Vue это молчаливый пустой регион, поэтому держите слот для каждого `type`, который может породить ваш автомат, или убедитесь, что неизвестная фаза — намеренная пустота. В Rust слотов, по которым можно промахнуться, нет: `content` — то, что передал хост, а опущенный даёт ту же пустоту.
- Под уменьшенным движением обмен — сокращённое затухание без трансляции; содержимое всё равно меняет состояние, а форма Rust, работающая только перемонтированием, меняет его мгновенно.

## Связанные компоненты

- [Crossfade](./crossfade.md) — растворение в той же позиции чистой прозрачностью без такта выхода; современная замена большинству применений этого компонента.
- [TransitionContainer](./transition-container.md) — подмена содержимого, чей блок измеряется и морфится.
- [ListTransition](./list-transition.md) — строки с ключами, когда «фазы» на самом деле список, чьи члены меняются.
- [PaneHolder](./pane-holder.md) — когда фазы должны оставаться смонтированными вместо подмены.
