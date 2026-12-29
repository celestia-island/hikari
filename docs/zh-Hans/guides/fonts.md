# 字体栈

Hikari 只维护一套字体词汇。应用做出的每一处字体决策都应落到三个 token 之一——绝不是手写的字面量字体栈。

## token

| token | 常量（运行时） | 用途 |
|---|---|---|
| `--font-sans` | `HIKARI_FONT_SANS` | UI 界面框架、标签与所有本地化文案 |
| `--font-reading` | `HIKARI_FONT_READING` | 长文阅读界面 |
| `--font-mono` | `HIKARI_FONT_MONO` | 仅机器数据（见下方规则） |

这些 token 按设计声明两次，两份副本必须保持逐字节一致（由 `src/theme/fontStacks.contract.test.ts` 固定）：

- **静态样式表**——`packages/vue/src/scale.scss`（npm 安装时随包内置到 `src/styles/theme/scale.scss`）：负责启动前绘制，以及任何不挂载运行时上下文的界面。
- **运行时上下文**——`packages/vue/src/theme/fontContext.ts`：每个 webui 都会在启动时调用 `initFontContext()`，它会在 `<html>` 上把 token 重新声明为内联 CSS 变量（并沿用已保存的用户覆盖值）。

每个拉丁等宽字体之后都跟着 CJK **UI 无衬线**字体（`PingFang SC`、`Microsoft YaHei`、`Noto Sans CJK SC`），最后才是通用的 `monospace` 捕获字体：拉丁字形用等宽渲染，CJK 字形用 UI 无衬线渲染。这个顺序本身就是 CJK 安全契约——通用捕获字体正是平台 fontconfig 掷骰子的地方，而一个漏掉它、却又配置了 CJK 字体的等宽字体栈会落到随机的系统等宽字体上。Kai/衬线字体在所有字体栈中均被禁用。

## 规则：等宽字体只用于机器数据

`--font-mono` 用于**机器数据**：标识符、实例编号、模型名称、代码、时间戳、线路字面量——用户当作数据来读的 ASCII。

它**绝不**用于本地化或人工撰写的文本。`t()` 的结果、报告标题、状态名称——任何可能包含 CJK（或其他非拉丁文字）的内容——都用 `--font-sans` 渲染。等宽字体栈不包含 CJK 字形；把本地化文案放进等宽字体会让每个非拉丁字形落到依赖平台的回退字体上，与界面其余部分明显不一致（2026-11-07 主题图事故：「创建中」在 Linux 上以随机系统等宽字体渲染）。

一个胶囊（pill）可以同时承载两种字体——用等宽渲染标识，用无衬线渲染本地化状态（条件 class／两个 span）。绝不对混合内容整体套用等宽字体。

## 工具层必须别名到 token

如果宿主应用提供工具类（UnoCSS / Tailwind 主题），它们的 `font-mono` / `font-sans` 条目必须别名到这些 token：

```ts
fontFamily: {
  sans: "var(--font-sans)",
  mono: "var(--font-mono)",
}
```

在工具类中直接写字面量字体栈会绕过上面两份副本——它看不到运行时上下文，收不到 CJK 安全修复，还会产生漂移（下游某个 `JetBrains Mono, Fira Code, …, mono` 工具类正是这样发布的，CJK 覆盖为零）。规范的字面量字体栈只存在于两个地方：`fontContext.ts` 与 `scale.scss`。一份 Sass 变量回退副本（`src/components/_hikari-vars.scss`）为组件样式表使用的 `var(--font-*, …)` 回退镜像了这两个字体栈——全部四份副本都由 `fontStacks.contract.test.ts` 相互固定，因此在其他任何地方新增字体都意味着要更新每一份副本，否则测试套件就会失败。