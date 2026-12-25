---
title: 按钮补充插槽
icon: list-indent-increase
component:
  layer: layer1
  group: buttons
  order: 60
  vue: HkSupplementInset
---

# SupplementInset 按钮补充插槽

`HkSupplementInset` 是按钮表面的补充插槽：第二个控件——「⋯」菜单按钮、设置图标——在表面静止时不占空间，当用户悬停、聚焦，或宿主让它显现时，在主控件旁边滑开。

- 它本身不是按钮。它排布的是宿主提供的两个同级控件；独立的图标按钮用 [HkIconButton](./icon-button.md)。
- 要把一整簇动作藏到行被悬停之后，用 [HkHoverRevealAction](./hover-reveal-action.md)，它的扩展区是覆盖显示的，而不是把内容推开。

## 导入

```tsx
import { HkSupplementInset } from "@celestia-island/hikari";
```

这个组件只在 Vue 库里提供，没有 Rust 镜像。

## 结构

组件有两个插槽。`default` 是主控件；`supplement` 是额外的那个。它们最终是同一个表面里的两个同级控件——补充控件绝不能嵌在主按钮里，因为按钮里不能再放按钮。补充区展开到的宽度由它的内容测得，所以宿主从不用声明像素值。

## 悬停与聚焦显现

`revealOnHover` 默认开启：指针移到该区域上，或焦点进入其中，补充列就会打开——主内容被推向左侧，补充控件淡入。过渡跟随动画上下文，所以开启「减少动态效果」的用户得到的是瞬时状态。

```hikari tsx
import { HkButton, HkIconButton, HkSupplementInset } from "@celestia-island/hikari";

export default () => (
  <HkSupplementInset
    v-slots={{
      default: () => <HkButton variant="secondary">Filter</HkButton>,
      supplement: () => <HkIconButton icon="Settings" aria-label="Filter settings" />,
    }}
  />
);
```

## 点击切换

`revealed` 是受控的来源：由宿主翻转——比如按下那个已经激活的选项，这也是没有悬停的触屏路径。`closed` 是宿主的「按下后关闭」状态：即使悬停仍未离开，它也保持补充区关闭，这样触屏上的关闭是可观察到的，而不会被轻点留下的粘滞悬停撤销。

```hikari tsx
import { ref } from "vue";
import { HkButton, HkIconButton, HkSupplementInset } from "@celestia-island/hikari";

export default () => {
  const open = ref(false);
  return (
    <HkSupplementInset
      revealed={open.value}
      closed={!open.value}
      v-slots={{
        default: () => (
          <HkButton
            onClick={() => {
              open.value = !open.value;
            }}
          >
            {open.value ? "Hide details" : "Details"}
          </HkButton>
        ),
        supplement: () => <HkIconButton icon="Pencil" aria-label="Edit details" />,
      }}
    />
  );
};
```

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `revealed` | `Boolean` | `false` | — |
| `closed` | `Boolean` | `false` | — |
| `revealOnHover` | `Boolean` | `true` | — |
| `reserve` | `Boolean` | `false` | — |

<!-- api:end -->

## 无障碍

- 静止时补充区是 `visibility: hidden`：它不在无障碍树里，也无法用 Tab 到达。显现时可见性立即翻转——只有宽度和透明度有动画。
- 键盘用户通过 focus-within 到达补充区：从主控件按 Tab 会先显现这一列，然后焦点才移进去。
- 纯图标的补充控件要有自己的 `aria-label`。

## 相关组件

- [Button](./button.md)——主插槽里常见的控件。
- [HkIconButton](./icon-button.md)——补充插槽里常见的控件。
- [HkHoverRevealAction](./hover-reveal-action.md)——行内动作的覆盖式替代方案。
