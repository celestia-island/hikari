---
title: Décor de thème
icon: shapes
component:
  layer: layer3
  group: window-desktop
  order: 360
  vue: HkThemeDecor
  rust: ThemeDecor
---

# ThemeDecor Décor de thème

`HkThemeDecor` résout un **slot** de décor contre le thème ambiant et rend ce que ce thème — ou le repli `"*"`, ou le plancher intégré de hikari — a enregistré pour lui, et rien de plus. Tout son contrat est *du contenu, jamais du placement* : il ne rend **aucun élément enveloppe** (la racine du composant résolu est le nœud que voit votre mise en page) et ne pose jamais de `position` propre.

- Recourez-y quand une page a un trou dont le contenu est une décision de thème — un bandeau d'état dans un pied de page, un emplacement de section, un arrière-plan — pour que le thème puisse le remplir sans que l'hôte importe les widgets de chaque thème.
- `size` n'est transmis **qu'**à un décor qui déclare un prop `size` ; l'échelle est celle du contrat (`xs` / `sm` / `md` / `lg`), et le bandeau du thème par défaut n'implémente que `sm` / `md` / `lg`.
- Un slot non enregistré ne rend rien du tout — pas de substitut, pas de levée. « Ce thème n'a pas de bandeau » est un état légitime, et silencieux. Le plancher intégré de hikari enregistre quant à lui `placeholder.screen`, `placeholder.section`, `empty`, `divider` et `emergency.icon` (le glyphe de la bande d’urgence — voir [EmergencyAlert](./emergency-alert.md)). La bande peint aussi ce glyphe comme repli, donc il est là même sans `initTheme()`.
- Un fond d'écran couvrant la page est [WallpaperBackdrop](./wallpaper-backdrop.md), qui est lui-même le composant que les hôtes enregistrent sur le slot `backdrop`.

## Importation

```tsx
import { HkThemeDecor, type HkThemeDecorSize } from "@celestia-island/hikari";
import { registerThemeDecor, registerStandardThemeDecor } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;
use hikari_components::prelude::*; // ThemeDecorProps, rsx!, VNode, Callback
use hikari_components::theme::{ThemeDecor, ThemeDecorRecord};
```

Le `ThemeDecor` de Rust vit dans **`theme::`**, pas à la racine de la crate, donc le nom nu n'est pas dans la portée du prelude — `rsx! { ThemeDecor { … } }` seul échoue avec ``cannot find function `ThemeDecor` in this scope`` (E0425). Quatre graphies ont été compilées contre cet arbre :

| Graphie | Résultat |
| --- | --- |
| `rsx! { ThemeDecor { … } }` avec seulement les globs de crate / prelude | **échoue** — `E0425: cannot find function, tuple struct or tuple variant \`ThemeDecor\` in this scope` |
| `rsx! { theme::ThemeDecor { … } }` | **échoue** — `error: unexpected token` (une balise `rsx!` est un identifiant, jamais un chemin) |
| `use hikari_components::theme::ThemeDecor;` puis `rsx! { ThemeDecor { … } }` | **compile** |
| `use hikari_components::theme::theme_decor::{ThemeDecor, ThemeDecorRecord};` puis la balise nue | **compile** |

Les deux formes qui marchent sont des importations nommées placées **avant** l'expression `rsx!`, dans le même bloc. La forme par sous-arbre (`theme::theme_decor::…`) est ce qu'utilisent les exemples ci-dessous parce que c'est le module où vivent réellement les deux éléments et qu'elle amène aussi `ThemeDecorRecord`.

## L'enregistrement, l'ordre de résolution et ce que reçoit `render`

Côté Rust, un enregistrement est un `ThemeDecorRecord` — c'est l'hôte qui possède le registre et le passe comme prop, si bien que le composant lui-même est pur :

```text
ThemeDecorRecord { theme_id, slot, builtin, declares_size, render }
```

La résolution est une échelle à trois niveaux et les niveaux restent distincts : d'abord l'id de thème **exact**, puis le joker `"*"`, puis le plancher `builtin`. Rien du tout dans le slot se résout en rien. `render` est un `Callback<Option<String>, Element>` : il reçoit la **taille effective transmise**, et l'assemblage des props (défauts enregistrés fusionnés avec les surcharges de l'hôte) se fait dedans — ce qui garde la règle de préséance de Vue, « une `size` explicite n'atterrit que quand la cible en déclare une ».

```hikari tsx
import { HkThemeDecor } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "flex", gap: "16px", alignItems: "center", minHeight: "48px" }}>
    <HkThemeDecor slot="status.tray" size="sm" />
    <HkThemeDecor slot="status.tray" size="md" />
    <HkThemeDecor slot="placeholder.section" />
  </div>
);
```

```hikari rust
use hikari_components::theme::theme_decor::{ThemeDecor, ThemeDecorRecord};

// One registry, host-owned: an exact-theme tray and a wildcard placeholder.
let registry = vec![
    ThemeDecorRecord {
        theme_id: "night".to_string(),
        slot: "status.tray".to_string(),
        builtin: false,
        declares_size: true,
        render: Callback::new(|size: Option<String>| {
            let size = size.unwrap_or_else(|| "md".to_string());
            rsx! { div { class: "host-tray", {format!("status tray ({size})")} } }
        }),
    },
    ThemeDecorRecord {
        theme_id: "*".to_string(),
        slot: "placeholder.section".to_string(),
        builtin: false,
        declares_size: false,
        render: Callback::new(|_size: Option<String>| {
            rsx! { div { class: "host-placeholder", "Nothing here yet" } }
        }),
    },
];
rsx! {
    div { style: "display:flex;gap:16px;align-items:center;min-height:48px",
        ThemeDecor {
            slot: "status.tray".to_string(),
            theme_id: "night".to_string(),
            registry: registry.clone(),
            size: Some("sm".to_string()),
        }
        ThemeDecor {
            slot: "placeholder.section".to_string(),
            theme_id: "day".to_string(),
            registry,
            size: None,
        }
    }
}
```

Le second décor est le niveau joker qui fait son travail : `theme_id: "day"` ne correspond à aucun enregistrement exact, donc c'est le substitut `"*"` qui est résolu. Son `declares_size` vaut `false`, et c'est pourquoi la `size` abandonnée par l'hôte ne fuit jamais sur le nœud DOM.

## Taille, surcharges et les deux axes réactifs

Les `decorProps` de Vue sont des surcharges d'hôte qui battent les défauts enregistrés. Leur interaction avec `size` dépend de la cible : quand le décor **déclare** un prop `size`, la `size` explicite l'emporte et `decorProps.size` est ignoré ; quand il ne le déclare **pas**, la `size` explicite est abandonnée et `decorProps` est transmis tel quel — donc une clé `size` dans `decorProps` atterrit sur le nœud DOM de la cible par le passthrough d'attributs de Vue, contrairement au prop. Le miroir Rust garde la même préséance, avec `declares_size` sur l'enregistrement qui tient lieu d'introspection de Vue (`declaresSize`).

La résolution est réactive sur les deux axes en Vue : changer `useTheme().currentTheme` re-résout sur place, et un enregistrement qui arrive après la première peinture re-résout aussi (`themeDecorVersion`). L'élément n'est remonté que quand le nouveau thème se résout en un composant différent, ce qui est la règle du type de vnode propre à Vue et non quelque chose que ce composant ajoute.

**[D]** Le miroir Rust n'a aucune réactivité : un changement de thème ou un enregistrement tardif re-résout parce que **l'hôte re-rend avec de nouveaux props**. C'est l'écart documenté, et c'est pourquoi le registre y est un prop explicite.

```hikari tsx
import { HkThemeDecor } from "@celestia-island/hikari";
import { ref } from "vue";

const slots = ["status.tray", "status.tray", "placeholder.section"] as const;
const sizes = ["sm", "lg", undefined] as const;
const showTray = ref(true);

export default () => (
  <div style={{ display: "grid", gap: "12px", width: "360px" }}>
    {slots.map((slot, index) => (
      <div key={`${slot}-${index}`} style={{ minHeight: "40px", borderTop: "1px solid rgb(var(--color-text) / 10%)" }}>
        <HkThemeDecor slot={slot} size={sizes[index]} decorProps={{ "data-host": "demo" }} />
      </div>
    ))}
    <button type="button" onClick={() => { showTray.value = !showTray.value; }}>
      {showTray.value ? "Unmount the tray" : "Mount the tray"}
    </button>
    {showTray.value ? <HkThemeDecor slot="status.tray" size="md" /> : null}
  </div>
);
```

```hikari rust
use hikari_components::theme::theme_decor::{ThemeDecor, ThemeDecorRecord};

// A decor that does NOT declare `size`: the forwarded size is dropped, so
// no stray `size` attribute reaches its DOM node.
let plain = ThemeDecorRecord {
    theme_id: "*".to_string(),
    slot: "placeholder.section".to_string(),
    builtin: false,
    declares_size: false,
    render: Callback::new(|size: Option<String>| {
        let marker = size.unwrap_or_else(|| "none".to_string());
        rsx! { div { class: "host-placeholder", {format!("forwarded size: {marker}")} } }
    }),
};
let registry = vec![plain];
rsx! {
    div { style: "display:grid;gap:12px;width:360px",
        // Asks for lg, but `declares_size` is false — nothing is forwarded.
        ThemeDecor {
            slot: "placeholder.section".to_string(),
            theme_id: "day".to_string(),
            registry: registry.clone(),
            size: Some("lg".to_string()),
        }
        // An unregistered slot renders nothing at all: no wrapper, no gap.
        ThemeDecor {
            slot: "status.tray".to_string(),
            theme_id: "day".to_string(),
            registry,
            size: None,
        }
    }
}
```

La seconde carte est le contrat de slot vide en une ligne : le slot se résout en rien et le composant renvoie un vnode vide, donc la rangée de grille se replie au lieu de laisser un trou.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `slot` | `String as PropType<ThemeDecorSlot>` | — | ✓ |
| `size` | <code>String as PropType&lt;HkThemeDecorSize &#124; undefined&gt;</code> | `undefined` | — |
| `decorProps` | <code>Object as PropType&lt;Record&lt;string, unknown&gt; &#124; undefined&gt;</code> | `undefined` | — |
| `fallback` | <code>Object as PropType&lt;Component &#124; undefined&gt;</code> | `undefined` | — |

### Rust

**Propriétés** — `ThemeDecor`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `slot` | `String` | `""` | The decor slot to resolve (Vue: required, e.g. `status.tray`). |
| `theme_id` | `String` | `""` | The ambient theme id (Vue: `useTheme().currentTheme`). |
| `registry` | `Vec<ThemeDecorRecord>` | `Vec::new()` | The registry snapshot (Vue: the module-level reactive table; the host re-renders on registration or theme change). |
| `size` | `Option<String>` | `None` | Forwarded to the decor when its record declares a `size` prop (Vue: string-only ladder <code>xs&#124;sm&#124;md&#124;lg</code>, default undefined). |

<!-- api:end -->

## Accessibilité

- Le composant ne rend aucun élément propre, donc il n'apporte ni rôle, ni nom, ni repère — quel que soit le décor résolu, c'est lui que voient les technologies d'assistance. Un décor qui a besoin d'un nom accessible doit le porter lui-même.
- Un slot non enregistré ne rend rien : il n'y a aucun substitut de « bandeau vide » à annoncer, et aucune erreur à attraper. Un hôte qui doit montrer autre chose passe un composant `fallback` à HkThemeDecor, rendu dans le slot quand rien n'est enregistré (la bande d'urgence fait ainsi avec son glyphe plancher).
- `size` n'est transmis qu'à un décor qui déclare le prop, si bien qu'un décor dimensionné par erreur n'obtient pas d'attribut `size="md"` égaré sur un nœud DOM — la seule chose proche de l'accessibilité que la règle de transmission achète.
- Le slot `backdrop` est celui où s'enregistre [WallpaperBackdrop](./wallpaper-backdrop.md), et ce composant marque sa racine `aria-hidden="true"` ; un décor enregistré sur tout autre slot relève de l'hôte pour le cacher ou le nommer.
- Un décor enregistré sur le slot `backdrop` ne doit pas être monté dans un ancêtre transformé ou filtré, parce que c'est une couche fixée à la fenêtre.

## Composants associés

- [WallpaperBackdrop](./wallpaper-backdrop.md) — l'installateur livré sur le slot `backdrop`, et le seul décor que hikari attend qu'un hôte enregistre explicitement.
