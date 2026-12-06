---
title: Факт удаления
icon: highlighter
component:
  layer: layer3
  group: status-feedback
  order: 611
  vue: HkDeleteFact
  parent: delete-gate-window
---

# DeleteFact Факт удаления

- По одному чипу на каждый факт, по которому читатель узнал бы свой целевой объект: имя (и псевдоним, если он есть), владелец, размер или счётчики и имена привязанных ресурсов.
- Чип намеренно крошечный и не имеет состояния: это пара `<span>` — часть с подписью и часть со значением, фокусировать нечего, закрывать нечего.
- Гейт, который его размещает, — [DeleteGateWindow](./delete-gate-window.md); элемент управления, который действительно подтверждает удаление, — [SerpentineUnlock](./serpentine-unlock.md).

## Импорт

```tsx
import { HkDeleteFact } from "@celestia-island/hikari";
```

`HkDeleteFact` есть только в Vue: в `packages/components/src` нет ни `delete_fact.rs`, ни `pub fn DeleteFact`, поэтому у стороны Rust этой страницы нет аналога в этой волне. Оба свойства — обязательные строки: `label` — имя факта ("Name", "Owner", "Repositories"), а `value` — что этот факт представляет ("ml-lab", "demiurge", "7").

## Подпись и значение

Компонент рендерит ровно два span внутри собственной обёртки: `.hk-delete-fact-label` для имени факта и `.hk-delete-fact-value` для значения. Нет ни разделителя, ни значка, ни слота — визуальное разделение между ними — дело таблицы стилей, поэтому чип остаётся фразой из двух слов посреди сообщения, а не отдельной карточкой.

```hikari tsx
import { HkDeleteFact } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", flexWrap: "wrap", gap: "8px" };

export default () => (
  <div style={row}>
    <HkDeleteFact label="Name" value="ml-lab" />
    <HkDeleteFact label="Alias" value="机器学习实验室" />
    <HkDeleteFact label="Owner" value="demiurge" />
    <HkDeleteFact label="Repositories" value="7" />
  </div>
);
```

Оба приведённых значения — простые строки, и это вся поверхность свойств: чип не может отрендерить разметку, вложенный тег или ссылку. Факт, значение которого само является списком ("ci-cache, datasets, checkpoints"), записывается одной строкой, а остальное делает формулировка самого сообщения.

## Внутри сообщения гейта

Настоящий дом чипа — слот по умолчанию окна удаления. Это окно само рендерит обёртку сообщения, поэтому чипы кладутся прямо в него — без имени класса, без заботы о макете, — и каждый из них становится частью фразы, которую пользователь читает, прежде чем взяться за ручку.

```hikari tsx
import { HkDeleteGateWindow, HkDeleteFact } from "@celestia-island/hikari";

export default () => (
  <HkDeleteGateWindow
    open
    title="Delete workspace"
    label="this workspace"
    grabHint="Hold the handle and follow the lane"
    trackingHint="Keep going"
    seed={5}
  >
    <HkDeleteFact label="Name" value="ml-lab" />
    <HkDeleteFact label="Owner" value="demiurge" />
    <HkDeleteFact label="Attached" value="ci-cache, datasets, checkpoints" />
  </HkDeleteGateWindow>
);
```

## Один чип на факт

Правило, ради которого этот тег заслуживает быть компонентом: гейт удаления не должен оставлять ничего анонимного. Псевдоним, по которому пользователь узнаёт цель, владелец, который это заметит, счётчики, которые можно проверить с одного взгляда, и имена того, что уходит вместе с ней, — каждый факт получает собственный чип, потому что чип — это то, за что глаз может зацепиться, а абзац прозы — то, что глаз пропускает по пути к кнопке.

```hikari tsx
import { HkDeleteGateWindow, HkDeleteFact } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const wrap: CSSProperties = { display: "grid", gap: "12px", fontSize: "14px" };

export default () => (
  <div style={wrap}>
    <p style={{ margin: 0 }}>You are about to delete</p>
    <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
      <HkDeleteFact label="Name" value="ml-lab" />
      <HkDeleteFact label="Owner" value="demiurge" />
    </div>
    <p style={{ margin: 0 }}>
      <HkDeleteFact label="Repositories" value="7" /> and{" "}
      <HkDeleteFact label="Snapshots" value="12" /> will be removed with it.
    </p>
  </div>
);
```

Второй абзац показывает, как тег делает ту работу, ради которой создан: чипы находятся *внутри* фразы, поэтому порядок чтения — порядок фразы, а не таблицы. **Только Vue.** Rust-двойника у этого компонента нет, поэтому каждый пример на этой странице — только TSX; Rust-гейт удаления рендерит те же факты как простые span рядом с собственным элементом подтверждения.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `label` | `String` | — | ✓ |
| `value` | `String` | — | ✓ |

<!-- api:end -->

## Доступность

- Чип — это два простых `<span>` внутри обёртки-`<span>`: нет ни роли, ни `aria-label`, ни фокусируемой части, поэтому он читается как тот текст, которым является — "Name ml-lab" — внутри окружающей фразы.
- Поскольку подпись и значение разделены визуально, но не объявляются как пара, подпись должна быть коротким существительным ("Name", "Owner"), а не целым предложением; читатель слышит два слова подряд, а обёртка ничего ему не сообщает.
- Ничто внутри чипа не интерактивно, поэтому он никогда не становится точкой остановки Tab и не может перехватить нажатие у ручки гейта, которая находится под ним.
- Чип не несёт сигнала, передаваемого только цветом: акцент типографический, и различие между подписью и значением сохраняется в режиме принудительных цветов, потому что оба остаются текстом.
- Чип не является заголовком или ориентиром (landmark) — у гейта с несколькими фактами по-прежнему одна доступная структура: заголовок окна и слот сообщения.

## Связанные компоненты

- [DeleteGateWindow](./delete-gate-window.md) — окно подтверждения, которое этот чип предназначен заполнять; его слот сообщения — единственный предусмотренный дом чипа.
