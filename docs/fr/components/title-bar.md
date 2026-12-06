---
title: Barre de titre
icon: panel-top
component:
  layer: layer3
  group: window-desktop
  order: 440
  vue: HkTitleBar
  rust: TitleBar
---

# TitleBar Barre de titre

`HkTitleBar` est la barre de légende d'une fenêtre à coquille hybride — une barre de titre personnalisée Tauri ou un cadre sans cadre Electron. Elle rend une icône d'application, un titre et un sous-titre à gauche, un espaceur, et un groupe de boutons de légende à droite (actions personnalisées facultatives, puis réduire, agrandir / restaurer et fermer), et elle **émet** les trois intentions au lieu de toucher à une API de coquille. Hikari reste sans dépendance : c'est l'hôte qui câble `minimize` / `toggle-maximize` / `close` à sa propre fenêtre.

Le glisser est du CSS pur — `app-region: drag` sur la barre — plus l'attribut `data-tauri-drag-region` sur lequel se branche le gestionnaire injecté par Tauri. La barre se marque avec la région de glisser profonde de hikari pour que toute la surface se glisse et s'agrandisse au double-clic, pendant que les enfants interactifs gardent leur propre sémantique de pointeur.

- Un groupe nu des trois boutons, sans titre, est [WindowControls](./window-controls.md) — les deux sont frères, pas un composite : ce composant dessine ses propres boutons et ne monte pas celui-là.
- Un en-tête dans une page est `AdminHeader` / `PageHeader` ; une barre de titre est de l'habillage de fenêtre et ne s'applique que là où l'hôte possède le cadre.
- La forme Rust, `TitleBar`, mire le même DOM et les mêmes trois légendes ; ses écarts documentés font l'objet de la dernière section.

## Importation

```tsx
import { HkTitleBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TitleBar, TitleBarAction
use hikari_components::prelude::*; // TitleBarProps, rsx!, VNode
```

`HkTitleBar` est l'export par défaut du barillet (l'alias hérité `HTitleBar` pointe sur le même module) ; les chaînes de légende se résolvent par le contexte i18n de la bibliothèque, pas par des props. `TitleBar` est une fonction ordinaire à la racine de la crate — `TitleBar(TitleBarProps { … })` — et `TitleBarAction` (l'enregistrement d'action personnalisée) est aussi à la racine de la crate, **pas** dans le prelude, tandis qu'`TitleBarProps` y est.

## Titre, sous-titre, icône et slots

`title` et `subtitle` sont deux spans de texte dans le bloc de gauche ; `subtitle` ne se rend que s'il est vrai. `icon` est une **URL d'`<img src>`**, pas un nœud : elle rend `.hk-titlebar-icon` avec `alt=""` — l'icône est une décoration, le nom vient du texte à côté d'elle. Une `icon` vide ne rend aucune `<img>` du tout.

Le slot `left` **remplace** tout le bloc de titre par défaut plutôt que de l'augmenter — c'est la soupape d'échappement d'un hôte qui veut un fil d'Ariane ou un feu d'état dans la légende. Le slot `actions` se rend dans `.hk-titlebar-actions` *avant* les boutons d'action personnalisée et les légendes, si bien qu'un contrôle fourni par l'hôte repose à gauche des trois boutons de fenêtre.

```hikari tsx
import { HkTitleBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "520px" };

export default () => (
  <div style={frame}>
    <HkTitleBar title="Shittim Chest" subtitle="admin" />
    <HkTitleBar title="Maximized" maximized />
    <HkTitleBar title="Only close" showMinimize={false} showMaximize={false} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:520px",
        TitleBar { title: "Shittim Chest".to_string(), subtitle: "admin".to_string() }
        TitleBar { title: "Maximized".to_string(), maximized: true }
        TitleBar { title: "Only close".to_string(), show_minimize: false, show_maximize: false }
    }
}
```

Les deux cartes sont les mêmes trois barres, et la capture montre exactement ce que promet le contrat de balisage : la deuxième barre porte `data-maximized="true"` et son deuxième bouton se lit `aria-label="Restore"` avec le glyphe de rectangles empilés ; la troisième ne porte que réduire et fermer. Notez que le **libellé du bouton d'agrandissement suit `maximized`** dans les deux formes — l'état est un prop contrôlé de chaque côté, donc c'est l'hôte qui le bascule quand la coquille signale un redimensionnement.

## Boutons de légende et actions personnalisées

`showMinimize` / `showMaximize` / `showClose` sont trois booléens indépendants, tous `true` par défaut ; l'ordre de rendu est actions personnalisées, réduire, agrandir / restaurer, fermer, et il ne change jamais — le rayon de coin `:last-child` de la feuille dépend de ce que fermer soit en dernier. Seul le bouton de fermeture porte la classe supplémentaire `hk-titlebar-btn-close` (le coin de fenêtre carré).

`customActions` est un tableau de `{ id, label, icon? }` : chacun rend un `button.hk-titlebar-btn` à la **gauche de réduire**, avec `label` utilisé à la fois comme `title` et comme `aria-label`, et une pression émet `action` avec cet `id`. L'icône est rendue comme un nœud, si bien que l'hôte passe le glyphe qu'il veut. Chaque bouton appelle `stopPropagation` avant d'émettre, pour qu'une pression sur une légende n'atteigne jamais les gestes propres de la barre.

```hikari tsx
import { HkTitleBar } from "@celestia-island/hikari";
import { Copy } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };

export default () => (
  <div style={frame}>
    <HkTitleBar
      title="Console"
      customActions={[
        { id: "copy-link", label: "Copy session link", icon: <Copy size={14} /> },
      ]}
      onAction={(id: string) => { void id; }}
    />
  </div>
);
```

```hikari rust
let custom = vec![TitleBarAction {
    id: "copy-link".to_string(),
    label: "Copy session link".to_string(),
    icon: None,
}];

rsx! {
    div { style: "width:520px",
        TitleBar { title: "Console".to_string(), custom_actions: custom }
    }
}
```

C'est sur l'action personnalisée que les deux formes diffèrent visiblement : Vue rend `a.icon` comme un nœud dans le bouton, le miroir prend un `Option<Element>` et passe ici `None`, si bien que le bouton Rust est vide hormis son `aria-label`. Aucune des deux implémentations ne livre de glyphe par défaut pour une action personnalisée — fournissez-en un, sinon le bouton est un rectangle d'apparence non libellée avec une infobulle.

**[D] deux écarts délibérés.** D'abord, les infobulles de légende : Vue lit les clés `hikari::titleBar.*` de son paquet de préréglages ; le miroir lit `components.hk.titleBar.{minimize,maximize,restore,close}` par `hikari_i18n::t` avec les mots anglais de Vue en repli. Tant qu'un paquet de locale ne porte pas ces quatre clés, chaque locale rend les légendes anglaises, qui sont les mots que montre Vue — si bien que le DOM anglais est identique et qu'un paquet qui ajoute les clés localise le miroir. Ensuite, une `class` d'hôte est ajoutée après `hk-titlebar` par le miroir, là où Vue fusionne lui-même la classe de fallthrough ; la liste de classes rendue finit identique.

Un écart de plus à énoncer clairement, parce qu'il ressemble à un bug dans une capture : **une légende dont la fonction de rappel est absente se rend active et ne fait rien** dans les deux formes. C'est l'`emit` de Vue sans écouteur, et le miroir le copie délibérément — c'est aux props `show_*` de cacher. (Son frère [WindowControls](./window-controls.md) prend la décision inverse et désactive ce qu'il ne peut pas câbler.)

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `title` | `String` | `""` | — |
| `subtitle` | `String` | `""` | — |
| `icon` | `String` | `""` | — |
| `maximized` | `Boolean` | `false` | — |
| `showMinimize` | `Boolean` | `true` | — |
| `showMaximize` | `Boolean` | `true` | — |
| `showClose` | `Boolean` | `true` | — |
| `customActions` | `Array as () => { id: string; label: string; icon?: unknown }[]` | `() => []` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `minimize` | — |
| `toggle-maximize` | — |
| `close` | — |
| `action` | `string` |

### Rust

**Propriétés** — `TitleBar`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `title` | `String` | `""` | Caption text (Vue default `""`). |
| `subtitle` | `String` | `""` | Secondary caption text (Vue default `""`; empty omits the span). |
| `icon` | `String` | `""` | App icon URL rendered left of the title (Vue: `icon` is the `<img>` `src`, NOT a node). |
| `maximized` | `bool` | `false` | Controlled maximized state (Vue: the `maximized` prop). |
| `show_minimize` | `bool` | `true` | Render the minimize caption (Vue default true). |
| `show_maximize` | `bool` | `true` | Render the maximize/restore caption (Vue default true). |
| `show_close` | `bool` | `true` | Render the close caption (Vue default true). |
| `custom_actions` | `Vec<TitleBarAction>` | `[]` | Extra icon buttons rendered left of minimize; each reports its id through `on_action` (Vue: `customActions`). |
| `class` | `String` | `""` | Extra class appended to the root. |
| `left` | `Option<Element>` | `None` | Replaces the default title block entirely (Vue: the `left` slot). |
| `actions` | `Option<Element>` | `None` | Content rendered BEFORE the custom actions (Vue: the `actions` slot). |
| `on_minimize` | `Option<EventHandler<MouseEvent>>` | `None` | Minimize request (Vue: the `minimize` emit). |
| `on_toggle_maximize` | `Option<EventHandler<MouseEvent>>` | `None` | Maximize/restore request (Vue: the `toggle-maximize` emit). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Close request (Vue: the `close` emit). |
| `on_action` | `Option<EventHandler<String>>` | `None` | A custom action button was clicked; carries its id (Vue: the `action` emit). |

<!-- api:end -->

## Accessibilité

- Chaque légende est un vrai `<button type="button">` portant à la fois un `title` et un `aria-label` avec la même chaîne, si bien que l'infobulle et le nom accessible ne se contredisent jamais : « Minimize », « Maximize » ou « Restore », « Close ». Le libellé suit le prop contrôlé `maximized`, si bien que le bouton du milieu d'une fenêtre agrandie annonce « Restore ».
- Les glyphes sont de la décoration : ils sont injectés comme balisage statique de confiance sur un hôte en `style="display:contents"` avec `aria-hidden="true"` sur le `<svg>`, si bien qu'ils n'ajoutent rien au nom et ne prennent aucune boîte dans la mise en page.
- L'icône d'application est une `<img alt="">` — explicitement décorative. Une fenêtre dont la seule identité est l'icône a besoin du prop `title`, ou d'un slot `left` avec du vrai texte.
- Le nom d'une action personnalisée est son `label`, utilisé à la fois pour `title` et `aria-label`. Un `label` vide laisse le bouton sans nom, et le cas `icon: None` du miroir le laisse aussi sans contenu visible.
- La racine de la barre est un `<div>` sans rôle : ce n'est pas une barre d'outils et elle ne gère pas le focus. L'ordre de tabulation passe par les boutons dans l'ordre de rendu (actions personnalisées, réduire, agrandir, fermer), et le bouton de fermeture est la dernière étape avant la région suivante de la page — ce qu'un utilisateur attend au coin supérieur droit.
- Le commentaire de source de la barre dit que la sélection de texte est coupée sur toute la surface (les légendes sont de l'habillage, pas du contenu), donc ne comptez pas sur la sélection du texte de légende ; le miroir copie la même règle par la feuille partagée.
- Le glisser est un geste de pointeur sans équivalent clavier ; ce sont les raccourcis de coquille propres à l'hôte (et les trois boutons) qui forment le chemin clavier. Le miroir rend le même marqueur `data-drag-region` mais n'ajoute aucune logique de glisser JS — la région de glisser CSS de la plateforme est tout le mécanisme des deux côtés.

## Composants associés

- [WindowControls](./window-controls.md) — le groupe autonome réduire / agrandir / fermer pour les hôtes qui ont déjà leur propre rangée de légende.
