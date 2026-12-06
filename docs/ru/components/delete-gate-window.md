---
title: Окно подтверждения удаления
icon: trash
component:
  layer: layer3
  group: status-feedback
  order: 610
  vue: HkDeleteGateWindow
---

# DeleteGateWindow Окно подтверждения удаления

- поверхность подтверждения — обычное окно ([HkModal](./modal.md) под ним) — заголовок, тело, закрытие; гейт не изобретает новый оверлей;
- элемент управления подтверждением — [HkSerpentineUnlock](./serpentine-unlock.md), смонтированный в тоне `danger`, который владеет дорожкой, ручкой, путём с клавиатуры и откатом;
- слот сообщения предназначен для заполнения чипами [HkDeleteFact](./delete-fact.md), по одному на каждый ключевой факт, чтобы действие на виду называло свою цель, а не махало в сторону анонимной массы.

- Обращаться к нему стоит для любого действия класса удаления, цена которого измеряется в чужих данных: рабочее пространство, набор репозиториев, учётная запись с вложениями.
- ПРАВИЛО ДОМА для слота входит в контракт, а не является стилевой рекомендацией: текст обязан нести имя объекта (и псевдоним для каждой локали, если он есть), его владельца, его размер или счётчики и имена всего, что к нему привязано, — каждый в обёртке чипа факта.
- Подтверждению, которому нужна просто кнопка, соответствует [HkConfirmDialog](./confirm-dialog.md); это окно стоит пользователю настоящего моторного внимания, и именно поэтому оно зарезервировано для необратимых действий.

## Импорт

```tsx
import { HkDeleteGateWindow } from "@celestia-island/hikari";
```

`HkDeleteGateWindow` есть только в Vue: в `packages/components/src` нет ни `delete_gate_window.rs`, ни `pub fn DeleteGateWindow`, поэтому у стороны Rust этой страницы нет аналога в этой волне. Компонент — тонкая композиция: он рендерит `HkModal` вокруг `HkSerpentineUnlock` и пробрасывает слот сообщения, — поэтому хост на Rust, которому нужен такой же гейт, собирает зеркалированный диалог со своим элементом управления подтверждением.

## Окно и его сообщение

`open` — видимость окна (`v-model:open`), `title` — заголовок окна, а слот по умолчанию — область сообщения: окно само рендерит обёртку вокруг него, поэтому чипы кладутся туда, не зная никаких имён классов. Закрытие окна отменяет действие: `update:open` становится false, и больше ничего не происходит. `confirm` срабатывает ровно один раз, после полностью пройденной дорожки, отпущенной на цели; само удаление выполняет родитель.

```hikari tsx
import { HkDeleteGateWindow, HkDeleteFact } from "@celestia-island/hikari";

export default () => (
  <HkDeleteGateWindow
    open
    title="Delete workspace"
    label="this workspace"
    grabHint="Hold the handle and follow the lane"
    trackingHint="Keep going"
    seed={7}
  >
    <HkDeleteFact label="Name" value="ml-lab" />
    <HkDeleteFact label="Owner" value="demiurge" />
    <HkDeleteFact label="Repositories" value="7" />
    <HkDeleteFact label="Attached" value="ci-cache, datasets, checkpoints" />
  </HkDeleteGateWindow>
);
```

`label` — то, что подтверждающий пользователь собирается удалить ("this workspace"): оно именует проход в собственной строке подсказки гейта и в его доступном имени, поэтому держите его именной группой, помещающейся в предложение. `grabHint` — инструкция до захвата ручки, а `trackingHint` — та, что действует, пока ручку ведут.

## Проход, его тон и его цена

`turns` — это диапазон числа поворотов `[min, max]`, включительно; фактическое число — это детерминированный (seeded) выбор внутри него, привязанный к конструируемому нечётному значению: последний отрезок дорожки структурный, поэтому чётное требование урезается вниз, а опущенный диапазон сохраняет значение по умолчанию `[3, 5]`. Более рискованные удаления требуют больше поворотов — это единственная ручка, настраивающая цену жеста.

`seed` делает дорожку воспроизводимой. В продакшене он опускается, и при каждом монтировании генерируется новый случайный лабиринт; тесты и проектный обзор передают фиксированный seed. `disabled` выключает гейт, пока идёт RPC удаления. Дорожка генерируется один раз за монтирование, поэтому повторное открытие того же окна не рисует новый лабиринт — вызывающей стороне, которой нужна свежая дорожка для второй цели, нужно перемонтировать окно (меняющийся `key`), потому что собственный `resetKey` компонента гейта этой обёрткой не пробрасывается.

```hikari tsx
import { HkDeleteGateWindow, HkDeleteFact } from "@celestia-island/hikari";

export default () => (
  <HkDeleteGateWindow
    open
    title="Delete account"
    label="this account"
    grabHint="Hold the handle and trace the whole lane"
    trackingHint="Keep going — release only at the end"
    turns={[5, 7]}
    seed={11}
  >
    <HkDeleteFact label="Name" value="ada" />
    <HkDeleteFact label="Owner" value="ada" />
    <HkDeleteFact label="Workspaces" value="2" />
  </HkDeleteGateWindow>
);
```

## События и задача родителя

Окно сообщает о трёх вещах: `update:open` (окно попросило закрыться), `confirm` (проход завершён) и `cancel(progress)` (ранний отпуск, несущий, как далеко по дорожке продвинулась ручка, `0..1`; родитель может это логировать или игнорировать). Задача родителя при `confirm` — само удаление, и гейт остаётся занятым, пока оно идёт; для этого и нужен `disabled`.

```hikari tsx
import { HkDeleteGateWindow, HkDeleteFact } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const deleting = ref(false);
const log = ref("");

function confirm(): void {
  deleting.value = true;
  log.value = "Deleting…";
}

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <HkDeleteGateWindow
      open={open.value}
      onUpdate:open={(value: boolean) => { open.value = value; }}
      title="Delete workspace"
      label="this workspace"
      grabHint="Hold the handle and follow the lane"
      trackingHint="Keep going"
      disabled={deleting.value}
      seed={3}
      onConfirm={confirm}
      onCancel={(progress: number) => { log.value = `Released at ${Math.round(progress * 100)}%`; }}
    >
      <HkDeleteFact label="Name" value="ml-lab" />
      <HkDeleteFact label="Owner" value="demiurge" />
    </HkDeleteGateWindow>
    <p style={{ margin: 0, fontSize: "13px" }}>{log.value}</p>
  </div>
);
```

`onConfirm` выше переключает `disabled`, что замораживает гейт — дорожка не взводится заново вторым нажатием, пока выполняется удаление. Родитель, который снова открывает окно с новой целью, должен также сменить идентичность цели, потому что сама дорожка засевается заново только через `seed` или через перемонтирование.

**Только Vue.** Каждый пример на этой странице — только TSX по причине, указанной в разделе «Импорт»: у этой композиции нет Rust-двойника. Страница Rust достигает той же формы, монтируя зеркалированное модальное окно с собственной поверхностью подтверждения, и ссылается на [SerpentineUnlock](./serpentine-unlock.md) ради собственного контракта дорожки.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `open` | `Boolean` | `false` | — |
| `title` | `String` | — | ✓ |
| `label` | `String` | — | ✓ |
| `grabHint` | `String` | — | ✓ |
| `trackingHint` | `String` | — | ✓ |
| `turns` | `asPropType<[number, number]>(Array)` | `null` | — |
| `seed` | `Number` | `null` | — |
| `disabled` | `Boolean` | `false` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:open` | `boolean` |
| `confirm` | — |
| `cancel` | `number` |

<!-- api:end -->

## Доступность

- Окно — это обычная поверхность модального окна: заголовок `h1`, слот сообщения и путь закрытия. Escape и оверлей следуют собственным правилам закрываемости модального окна, поэтому гейт наследует контракт закрытия семейства, а не изобретает свой.
- Сам гейт — это `role="group"`, имя которому даёт `label`: пользователь скринридера слышит "this workspace, group", а затем строку подсказки, которая имеет `aria-live="polite"` и меняется по мере продвижения попытки.
- Гейт фокусируем (`tabindex="0"`, пока включён, и `-1`, пока `disabled`) и имеет полный путь с клавиатуры: удерживайте `Space`, чтобы захватить, ведите стрелками, нажмите `Enter` на цели, `Escape` отменяет. Поэтому гейт не является элементом управления только для указателя.
- Пока родитель обрабатывает завершённый проход, гейт имеет `aria-busy`, а его строка подсказки показывает спиннер, а не метку успеха: гейт не может знать, удалось ли удаление, и галочка там заявляла бы о завершении, которым он не владеет.
- Чипы фактов — простые span с подписью и значением; они читаются как текст внутри сообщения, поэтому структуру фразы вокруг них пишет родитель ("Deleting … created by …").

## Связанные компоненты

- [SerpentineUnlock](./serpentine-unlock.md) — элемент управления осознанным действием, который это окно монтирует как единственный путь подтверждения.
