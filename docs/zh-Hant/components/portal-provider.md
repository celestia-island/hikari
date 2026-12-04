---
title: PortalProvider 傳送門宿主
icon: door-open
component:
  layer: layer2
  group: popovers
  order: 230
  rust: PortalProvider
  rust_parts: [PortalRender]
---

# PortalProvider 傳送門宿主

`PortalProvider` 是 Rust 的傳送門層：它擁有把浮動條目（下拉、輕提示、提示）堆在頁面之上的過程，並經由 `PortalRender`——每個條目畫一層的那個成員——渲染它們。它是早於鏡像彈出元件的 API 表面的提供者那一半，也是 `use_portal()` 所讀的那一塊——少數較舊的小工具（搜尋建議下拉是其中之一）經由它到達覆蓋根。

`PortalRender` 沒有自己的頁面：它是 `PortalProvider` 在自己的輸出末尾所掛載的渲染器，而宿主直接建它的唯一方式是帶明確的 `Signal<Vec<PortalEntry>>`（見下方「渲染條目」）。

- 只從自己的彈出程式碼已經呼叫 `use_portal()` 的**舊版** Rust 表面用它。新的彈出程式碼應該用鏡像元件（[Popover](./popover.md)、[Menu](./menu.md)、[Tooltip](./tooltip.md)），它們自帶分層。
- 提供者是該層的**宿主**：它發布 context、開啟固定根並渲染被推入它的東西。它自己不定位下拉、不放置提示、也不為卡片設定樣式——那些由 `PortalRender` 的條目渲染器做。
- 模態形狀的表面再也不是傳送門條目：舊版的 `PortalEntry::Modal` / `Popover` 變體隨鏡像 `Modal` / `Popover` 家族退役。剩下三種條目種類：`Dropdown`、`Toast`、`Tooltip`。

## 匯入

```rust
use hikari_components::*;          // PortalProvider, PortalEntry, PortalMaskMode, PortalRender,
                                   // PortalPositionStrategy, TriggerPlacement, ToastPosition,
                                   // use_portal, generate_portal_id, PORTAL_ID_COUNTER
use hikari_components::prelude::*; // rsx!, VNode, Callback, Signal
```

這一側**沒有 Vue 元件**：`packages/vue/src` 不附 `HkPortalProvider`。在 Vue 裡傳送門是執行期自己的事（每個氣泡、輕提示或提示把自己 teleport 進覆蓋根——`ensureOverlayRoot()`——並以 `usePopupManager()` 註冊它的帶）；沒有提供者元件可掛載，所以這是僅限 Rust 的頁面。

`PortalRender` 可經由 `hikari_components::portal::render::PortalRender` 以及根 barrel 的 `use hikari_components::*` 到達（它住在 `pub mod render` 裡），而 prelude **不**帶它；`PortalContext` 從 `hikari_components::portal` 明確再匯出。

## 提供者做什麼

它建立一個條目清單（`Signal<Vec<PortalEntry>>`），把它發布為 `PortalContext`——`entries`、`add_entry`、`remove_entry`、`clear_all`——並渲染它的子節點，接著渲染綁到同一份清單的 `PortalRender`。`use_portal()` 讀那個 context 並複製手柄，所以小工具可以推入條目（`portal.add_entry.call(entry)`——呼叫 `Callback` 欄位，不是呼叫結構）、丟掉一個（`portal.remove_entry.call(id)`），或清空該層（`portal.clear_all.call(())`）。

條目順序就是渲染順序，也是層疊順序：`PortalRender` 在 `z-index: 9999` 的固定根裡把條目編號為 `10000 + index`。`remove_entry` 保留 id 與給定 id 不同的所有東西；`clear_all` 清空清單。

> **原始碼缺陷——兩個提供者符號都無法從 `rsx!` 到達。** `PortalProvider` 宣告為 `pub fn PortalProvider(children: Element) -> Element`——一個**沒有** `#[define_props]` props 結構的元件——而 `PortalRender` 取行內 `#[props(default)]` 參數而不是具名 props 型別。在 `rsx!` 區塊裡兩者都失敗，各有同樣的巨集錯誤：

```text
rsx! { PortalProvider { div { "…" } } }
  error[E0422]: cannot find struct, variant or union type `PortalProviderProps` in this scope

rsx! { PortalRender {} }
  error[E0422]: cannot find struct, variant or union type `PortalRenderProps` in this scope
```

兩者都在這份文件工作區的活範例裡試過，兩個都在編譯期失敗（沒有產出二進位）：`rsx!` 找的是巨集會生成的 `<Name>Props` 結構，而兩個函式都沒有宣告它。`PortalProvider` 也無法直接呼叫——它的參數是裸 `Element`，而巨集把可呼叫形狀改寫成不存在的 props 結構，所以 `PortalProvider(children_element)` 以型別不符失敗，而 `PortalProvider(PortalProviderProps { … })` 以缺結構錯誤失敗。`PortalRender` 才是確實有直接形狀的那個：`PortalRender(Some(signal))` 在 `rsx!` 區塊之外編譯得過。兩者都無法當圍欄的內容體，所以本頁不帶活的 Rust 範例；請把下方片段當成呼叫點形狀。

## 渲染條目

`PortalRender` 取 `entries: Option<Signal<Vec<PortalEntry>>>`（預設 `None`，什麼都不渲染——沒有根，沒有 `div`），並把每個條目對映到三個渲染器之一：

- **`Dropdown`** —— 覆蓋視窗區的 `position: fixed` 覆蓋層，`pointer-events: auto`，帶樣式表的變暗或透明覆蓋面容（`mask_mode`），然後是依條目 `strategy` 放置的下拉表面：`Fixed(x, y)` 放在那些座標，`TriggerBased { placement }` 從 `trigger_rect` 計算，`MouseBased` 也落在 `TriggerBased` 路徑上。按覆蓋層關閉條目；`close_on_select` 時，按裡面的一個 `.hk-menu-item` 也會關閉。
- **`Toast` 條目** —— 由 `position`（`TopLeft` … `BottomRight`，預設 `BottomRight`）釘在六個位置之一的 `position: fixed` 盒（`hk-toast`），離視窗區邊緣 16 px。
- **`Tooltip` 條目** —— 從 `trigger_rect` 與 `placement`（全部 12 個方向）放置的氣泡，夾限在視窗區內 8 px，帶選填的箭頭元素。

條目分兩相位動畫——`Appearing` → `Visible` 經由 request-animation-frame，然後 `Disappearing` → 200 ms 後移除——所以帶動作開合的表面上不會被突然移除。在非 wasm 宿主上動畫分支被編掉，條目以它的目標狀態渲染；`use_animated_portal_entry` 也會記錄每個相位，那就是別處的鏡像不用這一層的原因。

```rust
// Inside a component that sits under a mounted provider:
let portal = use_portal();
let id = generate_portal_id();
portal.add_entry.call(PortalEntry::Toast {
    id,
    position: ToastPosition::TopRight,
    children: my_toast_element,
});

// A card the caller hands to a dropdown entry, built as an element:
let card = rsx! { div { class: "hk-menu-item", "Archive" } };
let id = generate_portal_id();
portal.add_entry.call(PortalEntry::Dropdown {
    id,
    strategy: PortalPositionStrategy::TriggerBased { placement: TriggerPlacement::BottomLeft },
    mask_mode: PortalMaskMode::Transparent,
    children: card,
    trigger_rect: Some((anchor_x, anchor_y, anchor_width, anchor_height)),
    close_on_select: true,
});
```

## 條目型別

`PortalEntry` 是輸入契約；三個變體帶每個渲染器所需。

- `Dropdown { id, strategy, mask_mode, children, trigger_rect, close_on_select }` —— `trigger_rect` 是視窗區座標的 `(x, y, width, height)`，`children: Element`。
- `Toast { id, position, children }` —— `position: ToastPosition`，`children: Element`。
- `Tooltip { id, trigger_rect, placement, content, arrow }` —— `content` 是 **`String`**，所以經由這一層的提示依構造就是純文字。

`PortalContext` 只持有 `entries`、`add_entry`、`remove_entry` 與 `clear_all`——**沒有** `add_toast` / `add_dropdown` / `add_tooltip` 輔助項。每次推入都由呼叫方以三個 `PortalEntry` 變體之一建出。

`generate_portal_id()` 發放行程唯一的 id（取自 `PORTAL_ID_COUNTER`，形如 `portal-0`、`portal-1`），好讓推入的條目永不必自己協商身分。

<!-- api:start -->
## API

### Rust

**屬性** — `PortalProvider`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `children` | `Element` | — | — |


**屬性** — `PortalRender`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `entries` | `Option<Signal<Vec<PortalEntry>>>` | `None` | — |

<!-- api:end -->

## 無障礙

- 傳送門根是 `pointer-events: none`、`z-index: 9999` 的固定 `div`；它不加角色、地標或名稱，所以它裡面沒有任何東西因為在傳送門裡而被不同地播報。
- 焦點沒有被管理。推入下拉或輕提示條目不移動焦點、不鎖住它，也不在移除時還原——需要焦點循環（「從這裡開，關閉回到那裡」契約）的宿主必須繞著條目自己實作。
- `Dropdown` 的覆蓋層按壓時關閉但不是對話框：沒有 `role="dialog"`、沒有 `aria-modal`、沒有 Escape 處理。所以傳送門下拉不對輔助技術宣告自己是模態。
- 提示條目放置氣泡，但不對觸發器掛 `aria-describedby`，也不給內容 `role="tooltip"`；螢幕閱讀器使用者從它什麼都聽不到。文字承重時請經由真正的 [Tooltip](./tooltip.md) 傳同一句話。
- 輕提示條目的渲染器是私有的 `ToastPortalEntry`（它的盒子是 `div.hk-toast`）；它不是公開元件，所以沒有宿主直接組合它，而即時區域必須來自它裡面的輕提示內容。
- Escape、捲動鎖與焦點回復全都歸宿主：這一層永不讀鍵盤輸入。

## 相關元件

- [Popover](./popover.md) —— 新程式碼應該用的鏡像錨定層。
- [Tooltip](./tooltip.md) —— 帶自己分層的錨定懸停氣泡。
- [Menu](./menu.md) —— `Dropdown` 條目所早於的下拉家族。
- [HkToast](./toast.md) —— 輕提示故事元件一側的角落堆疊。
