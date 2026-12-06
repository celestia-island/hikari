---
title: خلفية جدارية
icon: wallpaper
component:
  layer: layer3
  group: window-desktop
  order: 370
  vue: HkWallpaperBackdrop
  rust: WallpaperBackdrop
---

# WallpaperBackdrop خلفية جدارية

`HkWallpaperBackdrop` هو **السطح المغطّي للصفحة** في كومة الخلفيات الجدارية: طبقة مثبَّتة بمقاس منفذ العرض بـ `z-index: -1` وداخلها طبقة رسم واحدة — `<img>` أو `<video>` أو `<canvas>` — تختارها حالة الخلفية. وهو مصمَّم ليُسجَّل على فتحة `backdrop` في `HkThemeDecor`، وهكذا يحصل المضيف على خلفية جدارية بسمة دون توصيل المكوّن في كل تخطيط.

- و**الجذر هو الأرضية الصلبة**: فهو يرسم `rgb(var(--color-background))`، وهو ما تعنيه "الصلبة" دائماً — خلفية الصفحة الظاهرة، لا لون خلفية جدارية. وأنماط الصورة والفيديو والخط الأنبوبي تركّب طبقتها فوقها.
- وكل ما هو عام للصفحة يبقى للمضيف: فـ `body { background-image }`، وصبغة تعتيم الصفحة، و`html[data-wallpaper-art]` لا يكتبها هذا المكوّن. وهو يكشف `data-hk-wallpaper-art="true"` على جذره بدلاً منها، ويبوّب المضيف صبغته على ذلك.
- وأداة سمة زخرفية بمهمة مختلفة هي [ThemeDecor](./theme-decor.md)؛ وحالة صفحات كاملة بالعلامة هي [Splash](./splash.md).

## الاستيراد

```tsx
import {
  HkWallpaperBackdrop,
  HkThemeDecor,
  registerThemeDecor,
  type HkWallpaperBackdropMode,
} from "@celestia-island/hikari";
```

```rust
use hikari_components::*;
use hikari_components::prelude::*; // WallpaperBackdropProps, rsx!, VNode
use hikari_components::theme::{WallpaperBackdrop, WallpaperSourceKind};
```

`WallpaperBackdrop` في Rust يعيش في **`theme::`**، فالاسم العاري ليس في glob الـ crate. وقد تُرجمت أربع كتابات على هذه الشجرة:

| الكتابة | النتيجة |
| --- | --- |
| `rsx! { WallpaperBackdrop { … } }` بglob الـ crate والـ prelude وحدهما | **يفشل** — `E0425: cannot find function, tuple struct or tuple variant \`WallpaperBackdrop\` in this scope` (و`E0433` لـ `WallpaperSourceKind`) |
| `rsx! { theme::WallpaperBackdrop { … } }` | **يفشل** — `error: unexpected token` |
| `use hikari_components::theme::WallpaperBackdrop;` ثم الوسم العاري | **يترجم** |
| `use hikari_components::theme::wallpaper_backdrop::{WallpaperBackdrop, WallpaperSourceKind};` ثم الوسم العاري | **يترجم** |

وبنى `*Props` لنظائر السمة في الـ prelude، فالاستيراد المسمّى يحتاج تغطية الدالة والتعدادات التي تأخذها فقط.

## سلّم الأنماط وكيف ينحطّ

يشتقّ شكل Vue كل شيء من `useWallpaper()`؛ وشكل Rust **متحكَّم به** — فالقرارات نفسها تصل كخصائص، فيكون السلّم خالصاً قابلاً للاختبار بلا DOM. النمط المطلوب، بالترتيب:

1. `isSolid` ← **solid**.
2. خط أنبوبي **و** معرّف إعداد مسبق ← **pipeline**.
3. فيديو **و** عنوان وسائط غير فارغ ← **video**.
4. أي عنوان وسائط غير فارغ ← **image**.
5. وإلا ← **solid**.

### التوقّف الوحيد

ثم يطبّق النمط الفعّال توقّفاً واحداً: فتوقّف طلب **pipeline** إلى **solid** تحت الحركة المخفَّفة أو بعد فشل التوصيل — لا إلى "لوحة فارغة" أبداً. وعلى جانب Vue الحركة المخفَّفة اشتراك `useMediaQuery` الخاص بالمكوّن (وإيقاف التوصيل هو ما يوقف حلقة `onFrame` فعلاً)؛ وعلى جانب Rust البوابتان خصائص (`reduce_motion`، و`pipeline_stood_down`).

وبمجرد أن يستقرّ النمط يرسم الجذر ما زال الأرضية الصلبة، وتكون سمة البوابة `data-hk-wallpaper-art` هي `"true"` لكل شيء غير solid، وهو ما تعتمد عليه صبغة صفحة المضيف.

```hikari tsx
import { HkWallpaperBackdrop } from "@celestia-island/hikari";

const filler = { width: "320px", height: "180px" } as const;

export default () => (
  <div style={{ display: "grid", gap: "16px", width: "320px" }}>
    <div style={{ position: "relative", ...filler }}>
      <p style={{ margin: 0, fontSize: "12px" }}>Backdrop is a fixed layer, so this box only holds the label.</p>
    </div>
  </div>
);
```

```hikari rust
use hikari_components::theme::wallpaper_backdrop::{
    WallpaperBackdrop, WallpaperDisplaySettings, WallpaperEffect, WallpaperPosition,
    WallpaperPowerPreference, WallpaperScale, WallpaperSourceKind,
};

let display = WallpaperDisplaySettings {
    position: WallpaperPosition::Center,
    scale: WallpaperScale::Cover,
    effect: WallpaperEffect::Frosted,
    brightness: -8,
};
rsx! {
    div { style: "display:grid;gap:16px;width:480px",
        // Image: the renderer takes the img branch.
        WallpaperBackdrop {
            kind: WallpaperSourceKind::Image,
            media_url: Some("/wallpapers/island.webp".to_string()),
            display,
        }
        // Pipeline requested but stood down by the host: the solid floor
        // paints, and no canvas is left behind pretending to draw.
        WallpaperBackdrop {
            kind: WallpaperSourceKind::Pipeline,
            media_url: None,
            pipeline_preset: Some("aurora".to_string()),
            reduce_motion: false,
            pipeline_stood_down: true,
            display: WallpaperDisplaySettings::default(),
            power_preference: WallpaperPowerPreference::HighPerformance,
        }
        // Solid: the root is the whole surface.
        WallpaperBackdrop {
            kind: WallpaperSourceKind::Solid,
            media_url: None,
            pipeline_preset: None,
            reduce_motion: false,
            pipeline_stood_down: false,
            display: WallpaperDisplaySettings::default(),
            power_preference: WallpaperPowerPreference::HighPerformance,
        }
    }
}
```

معاينة بطاقة TSX أعلاه فارغة بالقصد: فجذر Vue `position: fixed; inset: 0; z-index: -1`، فداخل مثال في مستند يجلس خلف الصفحة بدل صندوق. وذلك عقد لا خلل عرض — انظر "التركيب" أدناه.

## إعدادات العرض والسطوع ولوحة الخط الأنبوبي

`display` هي `{ position, scale, effect, brightness }`. و`position` هي `left` / `center` / `right` (`left center` وما إليها في النمط المصدر)، و`scale` هي `cover` / `stretch` / `contain` (و`stretch` تصير `object-fit: fill`)، و`effect` هي `none` / `frosted` / `acrylic`، و`brightness` عدد صحيح مقيَّد في `[-50, 50]`. وكل من طبقة الوسائط واللوحة يقرأ بانية المرشّح الواحدة، فيتطابق المظهر عبر الفروع.

وتحصل لوحة الخط الأنبوبي على تحويل وعلى المرشّح معاً، والسلسلتان نقلان خالصان — بما في ذلك صيغة `toFixed` في JS — فتُنتجان في Vue وRust سلاسل نمط متطابقة بايتاً.

**[D]** يرسم فرع الخط الأنبوبي في Rust **لوحة خاملة**: فلا مصافحة `createSurface`، لأن توصيل مُشغِّل يحتاج مرجع لوحة حيّاً وسياق WebGL2 لا تكشفه طبقة الرسم في Rust. والمضيف يوصل مُشغِّله خارج النطاق ويُبلِّغ بالنتيجة عبر `pipeline_stood_down`. و`power_preference` تركب لإنشاء سياق المضيف. وعلى جانب Vue تكون `createSurface` الخاصية التي تؤدي ذلك، وغياب البانية توقّف بحد ذاته.

```hikari tsx
import { HkWallpaperBackdrop, HkThemeDecor, registerThemeDecor } from "@celestia-island/hikari";

// Registering on the wildcard theme is what a host does to get the shared
// wallpaper stack; hikari does NOT put this component on the built-in floor
// (the floor cannot be configured away, and a page-covering layer must be
// the host's own decision).
registerThemeDecor({ themeId: "*", slot: "backdrop", component: HkWallpaperBackdrop });

export default () => (
  <div style={{ display: "grid", gap: "12px", width: "360px" }}>
    <p style={{ margin: 0, fontSize: "12px" }}>
      Registered on the backdrop slot. The resolved layer is fixed to the viewport.
    </p>
    <div style={{ minHeight: "40px", borderTop: "1px solid rgb(var(--color-text) / 10%)" }}>
      <HkThemeDecor slot="backdrop" />
    </div>
  </div>
);
```

```hikari rust
use hikari_components::theme::wallpaper_backdrop::{
    WallpaperBackdrop, WallpaperDisplaySettings, WallpaperPowerPreference, WallpaperSourceKind,
};
use hikari_components::theme::theme_decor::{ThemeDecor, ThemeDecorRecord};

// The registry is the host's, on the Rust side: the same "*" / "backdrop"
// registration, as a record whose render builds the surface.
let registry = vec![ThemeDecorRecord {
    theme_id: "*".to_string(),
    slot: "backdrop".to_string(),
    builtin: false,
    declares_size: false,
    render: Callback::new(|_size: Option<String>| {
        rsx! {
            WallpaperBackdrop {
                kind: WallpaperSourceKind::Video,
                media_url: Some("/wallpapers/aurora.mp4".to_string()),
                pipeline_preset: None,
                reduce_motion: false,
                pipeline_stood_down: false,
                display: WallpaperDisplaySettings::default(),
                power_preference: WallpaperPowerPreference::LowPower,
            }
        }
    }),
}];
rsx! {
    div { style: "display:grid;gap:12px;width:360px",
        ThemeDecor {
            slot: "backdrop".to_string(),
            theme_id: "night".to_string(),
            registry,
            size: None,
        }
    }
}
```

## التركيب، والنسختان اللتان قد يملكهما المضيف

يرسم مكوّن Vue كل طبقة داخل **جذره الخاص** — فلا كتابة في `document.body`، ولا معرّفات عامة مثبَّتة، ولا تفكيك على مستوى الوحدة — فنسختان سطحان مستقلان. وذلك إصلاح مقصود لتنفيذ المستهلك الذي استبدله، حيث ركّبت هيئتان المُصيِّر نفسه وتشاركتا مجموعة معرّفات عامة واحدة وتفكيك خط أنبوبي مفرد.

وكلفة عدم الإلحاق بـ `body` أن على المضيف وضعه حيث **لا سلف ينشئ كتلة احتواء لـ `position: fixed`**: فأي `transform` أو `filter` أو `will-change` فوقه يعيد رسو الطبقة بصمت. فضعه في أعلى شجرة التطبيق.

```hikari tsx
import { HkWallpaperBackdrop } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "grid", gap: "8px", width: "360px" }}>
    <p style={{ margin: 0, fontSize: "12px" }}>
      Two surfaces side by side: each instance owns its own root. Because the
      root is fixed with z-index -1, both render behind this example rather
      than in it.
    </p>
    <HkWallpaperBackdrop />
    <HkWallpaperBackdrop />
  </div>
);
```

```hikari rust
use hikari_components::theme::wallpaper_backdrop::{
    WallpaperBackdrop, WallpaperDisplaySettings, WallpaperPowerPreference, WallpaperSourceKind,
};

rsx! {
    div { style: "display:grid;gap:8px;width:360px",
        WallpaperBackdrop {
            kind: WallpaperSourceKind::Solid,
            media_url: None,
            pipeline_preset: None,
            reduce_motion: false,
            pipeline_stood_down: false,
            display: WallpaperDisplaySettings::default(),
            power_preference: WallpaperPowerPreference::HighPerformance,
        }
        WallpaperBackdrop {
            kind: WallpaperSourceKind::Image,
            media_url: Some("/wallpapers/paper.webp".to_string()),
            pipeline_preset: None,
            reduce_motion: false,
            pipeline_stood_down: false,
            display: WallpaperDisplaySettings::default(),
            power_preference: WallpaperPowerPreference::HighPerformance,
        }
    }
}
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `powerPreference` | `String as PropType<WebGLPowerPreference>` | `"high-performance"` | — |
| `createSurface` | <code>Function as PropType&lt;HkWallpaperSurfaceFactory &#124; undefined&gt;</code> | `undefined` | — |

### Rust

**الخصائص** — `WallpaperBackdrop`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `kind` | `WallpaperSourceKind` | `WallpaperSourceKind::Solid` | What the wallpaper state's source is (Vue: `isSolid` / `isPipeline` / `isVideo` from `useWallpaper()`). |
| `media_url` | `Option<String>` | `None` | The active media url (Vue: `mediaUrl`); empty = no media. |
| `pipeline_preset` | `Option<String>` | `None` | The resolved pipeline preset id (Vue: `pipelinePreset`). |
| `reduce_motion` | `bool` | `false` | The reduced-motion verdict (Vue: its own `useMediaQuery` subscription — see the header delta). |
| `pipeline_stood_down` | `bool` | `false` | The pipeline branch could not start (no WebGL2 / no driver / driver declined — the host reports the failed attach). |
| `display` | `WallpaperDisplaySettings` | `Default::default()` | The active wallpaper's display settings (Vue: `displaySettings`). |
| `power_preference` | `WallpaperPowerPreference` | `WallpaperPowerPreference::HighPerformance` | WebGL context attribute for the pipeline canvas (Vue default `"high-performance"`; consumed by the host's driver attach). |

<!-- api:end -->

## إمكانية الوصول

- يحمل الجذر `aria-hidden="true"` في كل نمط، على الجانبين، وطبقة `<img>` تشحن `alt=""` أيضاً: فالخلفية زخرفة ولا تُعلَن أبداً.
- ولا شيء في الخلفية قابل للتركيز أو التشغيل، فلا يضيف محطات تبويب ولا أهداف مؤشر. وطبقة الفيديو `muted` و`autoplay` و`playsinline` و`disablepictureinpicture`، وهو ما يتيح للمتصفح تشغيلها تلقائياً إطلاقاً.
- وبوابة الحركة المخفَّفة حقيقية وعلى المضيف احترامها عندما يكتب الخصائص: فمضيف Rust يترك `reduce_motion` على افتراضيها `false` مع مستخدم يطلب `prefers-reduced-motion` ينشئ الطبقة المتحركة التي يقول العقد إنها يجب ألا توجد أبداً.
- ولأن الطبقة خلف الصفحة، فمصدر وسائط تالف أو فاشل غير مرئي بدل أن يبدو مكسوراً: فالأرضية الصلبة موجودة دائماً للرجوع إليها.

## المكوّنات ذات الصلة

- [ThemeDecor](./theme-decor.md) — محلِّل الفتحة الذي يُقصد تسجيل هذا المكوّن عليه، والمكان الوحيد الذي تقرّر فيه سمة ما هي الخلفية.
