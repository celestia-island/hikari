---
title: MasterDetail 主从视图
icon: columns-2
component:
  layer: layer3
  order: 400
  vue: HkMasterDetail
---

# MasterDetail 主从视图

`HkMasterDetail` 是本家族标准的两栏「名册 + 详情」控制台——一个收件箱、一个回放浏览器、一份审计日志、一份模组名册：任何「选中一行就把它在列表旁边显示出来」的列表。它是一条由**宿主定界**的整高 flex 行（根上 `height: 100%`）：名册列是一条固定贴边的侧栏，详情区占剩下的宽度、内部自行滚动，并且**不带任何卡片外壳**——没有圆角、没有阴影、没有外边距。页面本身从不滚动。

- 当一行与它的内容必须同时可见、而又名册足够长需要自己的滚动时，用它。
- 详情是一个**布局区域**，不是一张浮动卡片。这是已记录的产品决定，所以不要把这块面裹进卡片里。
- 选择归宿主：组件收到 `detailOpen`、交回 `close`。它从不拥有哪一行被选中。
- 在名册与详情之间切换、而不是同时显示两者的页面是 [AdaptiveDialog](./adaptive-dialog.md)；一组记录的网格是 [AdminTablePage](./admin-table-page.md)。

## 导入

```tsx
import { HkMasterDetail, type HkMasterDetailSlots } from "@celestia-island/hikari";
```

`HkMasterDetail` **没有 Rust 对应物**——crate 不带 `MasterDetail`——所以下面三节只有 TSX 围栏。

## 两块面、头部色带与关闭可供性

名册列宽为 `listWidth`（默认 `"20rem"`），带一条 1px 分隔线；详情取剩下的宽度。`listWidth` 收的是普通的 CSS **宽度**，不是网格轨道：看起来像轨道的值（`minmax(…)`、`1fr`、`repeat(…)`）会被拒绝并替换成 `20rem`，每个不同的坏值有一条仅开发期的警告。退役的那套语法接受的就是轨道，而轨道作为宽度是非法值——浏览器丢掉那条声明，整列随之塌掉。

详情面的头部色带（`.hk-master-detail-detail-head`）只在里面有东西时才渲染：宿主的 `actions` 插槽、关闭可供性，或者两者。关闭可供性本身只在详情**打开**且绑定了 `close` 监听器时渲染——宿主无法取消选择的面上没有按钮可按，而已经关闭的面上没有东西可关掉。动作排在关闭按钮之前。

`detailTitle` 是必填的：它为详情区域命名，并且在窄屏窗口形态里成为窗口的可见标题。

```hikari tsx
import { HkMasterDetail } from "@celestia-island/hikari";
import { ref } from "vue";

const messages = [
  { id: "m-1", from: "ada", subject: "Edge rollout", body: "Can we stage the rollout on edge-eu first?" },
  { id: "m-2", from: "grace", subject: "Budget", body: "The October budget is 12% over the plan." },
  { id: "m-3", from: "linus", subject: "Incident 41", body: "Postmortem draft is in the wiki under IR-41." },
];

const selected = ref<string | null>("m-1");

export default () => (
  <div style={{ height: "320px", border: "1px solid rgb(var(--color-text) / 12%)" }}>
    <HkMasterDetail
      detailOpen={selected.value != null}
      detailTitle="Message"
      emptyTitle="Pick a message"
      emptyDescription="The roster on the left lists every message in this mailbox."
      listWidth="16rem"
      onClose={() => { selected.value = null; }}
      v-slots={{
        list: () => (
          <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {messages.map((message) => (
              <li key={message.id}>
                <button
                  type="button"
                  aria-current={selected.value === message.id ? "true" : undefined}
                  onClick={() => { selected.value = message.id; }}
                  style={{ display: "block", width: "100%", textAlign: "left", padding: "8px" }}
                >
                  {message.subject}
                </button>
              </li>
            ))}
          </ul>
        ),
        detail: () => {
          const message = messages.find((entry) => entry.id === selected.value);
          return message ? (
            <article>
              <h2>{message.subject}</h2>
              <p>{message.from}</p>
              <p>{message.body}</p>
            </article>
          ) : null;
        },
      }}
    />
  </div>
);
```

## 窄视口：两种形态

低于 `splitAt`（默认 `768`，本家族的手机断点）时有两种窄屏形态，用哪一种取决于**能否取消**，而不是宽度：

- 绑定了 `close` 的宿主可以取消选择，所以详情搭上 `HkModal`（它在手机上停靠为底部抽屉）。模态保持**挂载**、由 `detailOpen` 驱动，所以关闭会走窗口自己的退场动效并归还焦点——在关闭途中把它卸载，会把键盘焦点遗弃在 `<body>` 上。
- **没有**绑定 `close` 的宿主无法取消选择。模态会把用户困在它的遮罩、焦点陷阱与 body 滚动锁背后，所以详情改而占据整列——交给宿主自己导航，完全没有浮层。

### 为什么每次渲染都重新决定形态

这个决定在每次渲染时重新读取，刻意如此：`instance.vnode.props.onClose` 是一次非追踪读取，所以一个 computed 会把第一个答案记住，而一个在挂载之后才绑定 `close` 的宿主会被卡在错误的形态里。

```hikari tsx
import { HkMasterDetail } from "@celestia-island/hikari";
import { ref } from "vue";

const items = ["Alpha", "Bravo", "Charlie"];
const picked = ref<string | null>(null);

// A dismissable host: on a narrow viewport this pane becomes the window.
export default () => (
  <div style={{ height: "300px" }}>
    <HkMasterDetail
      detailOpen={picked.value != null}
      detailTitle="Item"
      closeLabel="Close item"
      onClose={() => { picked.value = null; }}
      v-slots={{
        list: () => (
          <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {items.map((item) => (
              <li key={item}>
                <button type="button" onClick={() => { picked.value = item; }}>{item}</button>
              </li>
            ))}
          </ul>
        ),
        detail: () => <p>{picked.value}</p>,
        actions: () => <button type="button">Copy</button>,
      }}
    />
  </div>
);
```

把预览缩到 768px 以下，同一份标记就变成一个底部抽屉；删掉 `onClose` 绑定，它就变成一个在流内的列。关于这个组件的其他任何东西都不变。

## 空状态、滚动轨与插槽

在宽布局下 `detailOpen` 为 false 时，详情面渲染 `HkEmptyState`（`boxed`，带 `emptyTitle` / `emptyDescription` / `emptyIcon`）而不是详情——空着的右半边读起来会像布局坏了。`emptyTitle` 回落到本地化的「Nothing selected」。

两种流内形态各自拥有一条**覆盖式滚动条轨**，挂在面上、绝不挂在滚动盒上，因为滚动盒里的轨道会跟着内容一起走。窄屏**窗口**形态没有自己的轨：`HkModal` 的主体在滚动，它的轨是模态的。

三个插槽都是普通渲染，面**不发放任何状态**：`list` 是名册列，`detail` 是选中的主体，`actions` 是尾部头部动作（渲染在关闭可供性之前）。

```hikari tsx
import { HkMasterDetail } from "@celestia-island/hikari";
import { ref } from "vue";

const entries = Array.from({ length: 24 }, (_, i) => ({ id: `row-${i}`, label: `Replay ${i + 1}` }));
const open = ref(false);

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <div style={{ height: "260px" }}>
      <HkMasterDetail
        detailOpen={open.value}
        detailTitle="Replay"
        emptyTitle="No replay selected"
        emptyDescription="Pick a replay from the roster."
        splitAt={4000}
        v-slots={{
          list: () => (
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "8px", fontSize: "12px" }}>
                <span>Replays</span>
                <span>{entries.length}</span>
              </div>
              <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
                {entries.map((entry) => (
                  <li key={entry.id}>
                    <button type="button" onClick={() => { open.value = true; }} style={{ width: "100%", textAlign: "left", padding: "6px 8px" }}>
                      {entry.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ),
          detail: () => {
            const last = entries[entries.length - 1];
            return (
              <div>
                <p>Frame timeline for {last?.label}.</p>
                {Array.from({ length: 20 }, (_, i) => (
                  <p key={i} style={{ margin: 0 }}>t = {i * 0.5}s</p>
                ))}
              </div>
            );
          },
        }}
      />
    </div>
    <button type="button" onClick={() => { open.value = !open.value; }}>Toggle detail</button>
  </div>
);
```

`splitAt={4000}` 会在任何真实视口下强制走窄屏流内形态，这是看清「没有名册在旁边时，面的轨与滚动仍然能用」最省事的办法。

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `detailOpen` | `Boolean` | `false` | — |
| `detailTitle` | `String` | — | ✓ |
| `emptyTitle` | `String` | `""` | — |
| `emptyDescription` | `String` | `undefined` | — |
| `emptyIcon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `listWidth` | `String` | `"20rem"` | — |
| `splitAt` | `Number` | `768` | — |
| `closeLabel` | `String` | `undefined` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `close` | — |

<!-- api:end -->

## 无障碍

- 详情区域是一个 `section`，带 `role="region"`，由 `detailTitle` 命名，所以它是一个屏幕阅读器用户可以跳过去的地标——这正是 `detailTitle` 必填而非可选的原因。
- 关闭可供性是一个只有图标的 `HkIconButton`，它的 `aria-label` 是 `closeLabel`（默认本地化为「关闭」），而且只在存在 `close` 监听器且详情打开时渲染——一个做不了任何事的控件永远不会进 Tab 顺序。
- 在窄屏窗口形态里，同一个 `closeLabel` 被转发给模态自己的关闭按钮，所以宿主自定义的标签在两种形态里读起来一致。
- 名册列**没有**内建的角色或名字：`list` 插槽的内容拥有自己的语义（一个 `ul`、一张表、一个 `HkScrollContainer`）。组件不给它命名。
- 空状态是 `HkEmptyState`，它从 `emptyTitle` 给自己命名；如果两块面对屏幕阅读器来说分不清，宿主的 `list` 插槽应当说明哪块是哪块。
- 面的滚动轨是装饰性的外壳；滚动本身是原生的，所以键盘用户靠正常的焦点在面里移动，而不是靠这根轨。

## 相关组件

- [AdminTablePage](./admin-table-page.md)——名册页：当详情不需要一直留在屏上时，用这一整页带页头与各种状态的列表。
