---
title: 菜单身份项
icon: id-card
component:
  layer: layer2
  group: menus-tabs
  order: 70
  vue: HkMenuIdentityItem
  rust: MenuIdentityItem
---

# MenuIdentityItem 菜单身份项

`HkMenuIdentityItem` 是用户菜单顶部的身份行：一个圆形头像挨着姓名和可选副标题，两者下方还可以有一排徽标。给一个 URL 时头像是图片，不给时是一块字母片；而加载失败的 URL 也会退回到同一块字母片，而不是浏览器那条破图字形。

- 它是一行*呈现*，不是控件：两侧都没有点击处理器、没有焦点目标、没有悬停状态，所以它旁边的账户动作由单独的行搭建，例如 [MenuActionItem](./menu-action-item.md)。
- 它的内边距就是菜单面板自己的行内边距，外加一圈预留的透明边框，所以它能与同一列表中的动作行和上方导航行对齐。
- 说明文字下的一组行是 [MenuSection](./menu-section.md)；带自己状态的导航行是 [NavItem](./nav-item.md)。

## 导入

```tsx
import { HkMenuIdentityItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MenuIdentityItem
use hikari_components::prelude::*; // MenuIdentityItemProps, rsx!, VNode
```

Rust 形态是普通函数 `MenuIdentityItem(MenuIdentityItemProps { … })`，该结构体在 prelude 里。在 `rsx!` 里每个 prop 都可以省略——五个字段都有默认值——所以空块会渲染出「?」字母片和一个空的文字列。Vue 的 `#badges` 插槽对应 `badges` 字段，它是 `Option<Element>`：写成 `badges: Some(rsx! { … })`。

镜像是对 Vue 渲染的逐行移植：两者由同一份样式表产出相同的类名（以 `no_hash` 内置进 crate，所以 `.hk-menu-identity-item*` 两侧都是字面量）。有两处行为差异记录在下面，而不是留给你去发现。

## 头像、字母回退与替代文本

头像格宽 36px，带 `aria-hidden="true"`——头像是装饰，它旁边的姓名才是身份。格子里填什么取决于 `avatarUrl`：

- 一个真值 URL 渲染 `<img>`，带 `object-fit: cover`；替代文本是 `avatarAlt`，而 `avatarAlt` 为空时用 `name`（Vue 渲染 `avatarAlt || name`；Rust 的 `menu_identity_img_alt` 是同一个函数）；
- 空 URL，或浏览器加载失败的 URL，渲染字母片：`name` 的首字符（大写），没有名字时是 `?`。加载失败的闩锁与 `HkAvatar`、`HkAvatarButton` 共用（`useAvatarImage`），且按 URL 区分，所以换一个新的 `avatarUrl` 会得到一次全新尝试，而不是在这一行的整个生命周期里一直坏着。

`name` 与 `subtitle` 都只在非空时渲染，所以空字符串意味着「没有这一行」，而不是一行空行。比列宽的姓名会被省略；两行都是 `white-space: nowrap` 配 `text-overflow: ellipsis`。

```hikari tsx
import { HkMenuIdentityItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const panel: CSSProperties = { display: "grid", gap: "12px", width: "260px" };

export default {
  setup() {
    return () => (
      <div style={panel}>
        <HkMenuIdentityItem
          avatarUrl="https://example.com/ada.png"
          name="Ada Lovelace"
          subtitle="ada@celestia.world"
          avatarAlt="Portrait"
        />
        <HkMenuIdentityItem
          avatarUrl="https://example.com/missing.png"
          name="Grace Hopper"
          subtitle="grace@celestia.world"
        />
        <HkMenuIdentityItem name="ada lovelace" subtitle="Fallback letter, unnamed alt" />
      </div>
    );
  },
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:260px",
        MenuIdentityItem {
            avatar_url: "https://example.com/ada.png".to_string(),
            name: "Ada Lovelace".to_string(),
            subtitle: "ada@celestia.world".to_string(),
            avatar_alt: "Portrait".to_string(),
        }
        // A 404 in the browser flips Vue's row to the letter chip; the
        // snapshot has no such event, so the mirror renders the image branch.
        MenuIdentityItem {
            avatar_url: "https://example.com/missing.png".to_string(),
            name: "Grace Hopper".to_string(),
            subtitle: "grace@celestia.world".to_string(),
        }
        MenuIdentityItem {
            name: "ada lovelace".to_string(),
            subtitle: "Fallback letter, unnamed alt".to_string(),
        }
    }
}
```

加载失败的闩锁仅限 Vue，因为那是能在多次渲染之间存活的状态：Rust 镜像没有逐实例状态，只要 `avatar_url` 非空就渲染 `img` 分支，所以 Rust 形态里一个过期的 URL 会一直保留浏览器的破图字形，直到宿主传入另一个 URL。

## 徽标，以及空插槽的那条带

`#badges` 插槽渲染在 `div.hk-menu-identity-item__badges` 里，那是副标题下 2px 处的一行可换行 flex。放进去的芯片保持自己的尺寸与墨色；这一行只负责对齐与换行。

只要插槽被*提供*过，包装层就存在，哪怕它是空的——这正是一个提供过但为空的 Vue 插槽的行为，它保留一条有内边距的带。在 Vue 里插槽按存在性检测（`slots.badges && …`），所以传一个空函数仍会渲染包装层；在 Rust 里提供了 `badges: Some(…)` 也一样会渲染，包括 `Some(empty_vnode())`。想要完全没有包装层，就省略该插槽或传 `None`。

```hikari tsx
import { HkMenuIdentityItem, HkTag } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const panel: CSSProperties = { display: "grid", gap: "12px", width: "260px" };
const chips: CSSProperties = { display: "flex", gap: "4px", flexWrap: "wrap" };

export default {
  setup() {
    return () => (
      <div style={panel}>
        <HkMenuIdentityItem
          name="Ada Lovelace"
          subtitle="Owner"
          v-slots={{
            badges: () => (
              <div style={chips}>
                <HkTag variant="primary">PRO</HkTag>
                <HkTag>2FA</HkTag>
              </div>
            ),
          }}
        />
        <HkMenuIdentityItem name="Ada Lovelace" subtitle="No badges slot at all" />
      </div>
    );
  },
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:260px",
        MenuIdentityItem {
            name: "Ada Lovelace".to_string(),
            subtitle: "Owner".to_string(),
            badges: Some(rsx! {
                div { style: "display:flex;gap:4px;flex-wrap:wrap",
                    span { class: "hk-badge", "PRO" }
                    span { class: "hk-badge", "2FA" }
                }
            }),
        }
        MenuIdentityItem {
            name: "Ada Lovelace".to_string(),
            subtitle: "No badges slot at all".to_string(),
        }
    }
}
```

Vue 例子里的芯片是 [Tag](./tag.md) 芯片。Rust crate 没有那个组件的镜像（它的 `Tag` 是一个 Rust crate 原生组件，镜像之前的原件），所以 Rust 例子用 `span.hk-badge` 保留芯片外观，那是本库徽标已经在用的类。

## 回退字母，逐字节

Vue 读 `(name || "?").charAt(0).toUpperCase()`；Rust 的 `menu_identity_fallback_initial` 读名字的第一个 `char` 并转成大写。对 ASCII 与 BMP 字母两者一致，包括两个引擎都有的展开情形（`"ß".toUpperCase()` 两侧都是 `"SS"`）。

它们在星平面字符上不一致。JavaScript 的 `charAt(0)` 取的是一个 UTF-16 码元，所以以 emoji 开头的名字只得到半个代理对，而 `toUpperCase` 不对它做任何改动；Rust 的 `char` 是一个 Unicode 标量值，所以镜像显示的是 emoji 本身。以组合符号或变体选择符开头的名字表现同样：Vue 取一个码元，Rust 取一个标量值。当回退字母片重要时，请让首字符是一个普通字母。

```hikari tsx
import { HkMenuIdentityItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const panel: CSSProperties = { display: "grid", gap: "12px", width: "260px" };

export default {
  setup() {
    return () => (
      <div style={panel}>
        <HkMenuIdentityItem name="ada lovelace" />
        <HkMenuIdentityItem name="ß-traße" />
        <HkMenuIdentityItem name="🦦 otter" subtitle="astral first character" />
        <HkMenuIdentityItem />
      </div>
    );
  },
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:260px",
        MenuIdentityItem { name: "ada lovelace".to_string() }
        // Both engines expand the sharp s: "ß".to_uppercase() is "SS".
        MenuIdentityItem { name: "ß-traße".to_string() }
        // Vue takes one UTF-16 code unit here (half the pair); Rust takes
        // the whole scalar, so the glyph below is the emoji.
        MenuIdentityItem {
            name: "🦦 otter".to_string(),
            subtitle: "astral first character".to_string(),
        }
        MenuIdentityItem {}
    }
}
```

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `avatarUrl` | `String` | `""` | — |
| `name` | `String` | `""` | — |
| `subtitle` | `String` | `""` | — |
| `avatarAlt` | `String` | `""` | — |

### Rust

**属性** — `MenuIdentityItem`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `avatar_url` | `String` | `""` | Avatar image URL; empty renders the letter fallback (Vue: `avatarUrl`). |
| `name` | `String` | `""` | Primary line (Vue: `name`, default `""`). |
| `subtitle` | `String` | `""` | Secondary line under the name — login email, department… (Vue: `subtitle`, default `""`). |
| `avatar_alt` | `String` | `""` | Accessible label for the avatar image; empty falls back to `name` (Vue: `avatarAlt`, default `""`). |
| `badges` | `Option<Element>` | `None` | The badges run (Vue: the `#badges` slot). |

<!-- api:end -->

## 无障碍

- 行本身是 `role="presentation"`，不绑定任何处理器，所以其中没有任何东西可聚焦，也没有任何状态被播报。需要「打开账户设置」的菜单应当在这行旁边放一个真正的控件，而不是把这一行做成可点击的。
- 头像格是 `aria-hidden="true"`，这意味着 `<img>` 上的 `alt` 永远不会被播报：屏幕阅读器读的是姓名行。图像在那个隐藏格子之外被触达时（复制粘贴的 URL、右键菜单的「打开图片」），`avatarAlt` 仍然值得设置，而它为空时会回退到 `name`。
- 字母片是隐藏格子里的一枚 `span`，所以它也不会被播报——回退头像永远不会被读成姓名后面一个离群的字母。
- 姓名与副标题是纵向排列的两个普通 `span`，所以它们按顺序被读出（"Ada Lovelace, Owner"），除了布局没有分隔符；请让副标题是一句澄清，而不是第二个名字。
- 徽标渲染在文字列之内，且*不*被隐藏，所以它们的文字（例子里的芯片，或手写的字符串）会在副标题之后被读出。两枚短芯片读起来不错；一长串就不行。

## 相关组件

- [MenuActionItem](./menu-action-item.md)——这块身份区块下方的交互行。
- [MenuSection](./menu-section.md)——把那些行在身份区块下方归组的带标题的一组。
- [NavItem](./nav-item.md)——导航行，用于该行是一个目的地而不是一个身份的时候。
- [NavSidebar](./nav-sidebar.md)——现成的导航带，它的行与这一行共用同一条起始边缘。
