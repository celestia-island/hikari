---
title: Kbd Touche clavier
icon: keyboard
component:
  layer: layer1
  group: typography
  order: 40
  vue: HkKbd
  rust: Kbd
---

# Kbd Touche clavier

`HkKbd` rend un raccourci clavier : la chaîne `Ctrl+K` devient un `<kbd>` contenant un `<span>` par touche avec un séparateur `+` entre elles, si bien qu'un hôte peut styler chaque touche et le séparateur indépendamment. C'est le seul composant de la bibliothèque qui ne livre **aucune feuille de style** — `.hk-kbd`, `.hk-kbd-{size}`, `.hk-kbd-sep` et `.hk-kbd-key` sont des accroches sémantiques, et l'habillage (bordure, rayon, arrière-plan, l'ombre de la touche) revient à l'hôte.

- Une indication de raccourci à la fin d'une ligne de commande, c'est ce composant ; la ligne elle-même est de l'habillage de navigation, pas un composant typographique.
- Un glyphe unique qui tient lieu de touche est un [HkIcon](./icon.md) avec `aria-hidden`, le même modèle de visibilité que ce composant.
- Une puce façon étiquette qui nomme un jeton plutôt qu'une touche est un [Tag](./tag.md).

## Importation

```tsx
import { HkKbd } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Kbd, KbdSize
use hikari_components::prelude::*; // rsx!, VNode
```

La forme Rust est une fonction ordinaire, `Kbd(KbdProps { … })`, et elle rend le même arbre : `kbd.hk-kbd.hk-kbd-{size}` avec `aria-hidden="true"`, un span par touche, un `span.hk-kbd-sep` avant chaque touche sauf la première, et un `span.hk-kbd-key` par touche. Comme la forme Vue, elle livre une feuille de style vide, si bien que les deux ont besoin du CSS de l'hôte pour l'aspect de la touche.

Les deux formes se trouvent à la racine de la crate et dans le prelude, si bien que les exemples compilent avec les importations globales de la bibliothèque, sans ligne d'importation supplémentaire.

## Tailles

Deux paliers : `sm` et `md` (par défaut). Ce ne sont qu'une classe et rien d'autre — `HkKbd` n'a pas de feuille de style à laquelle rattacher une taille, donc `hk-kbd-sm` et `hk-kbd-md` sont les deux accroches sur lesquelles un hôte branche ses propres règles de taille.

```hikari tsx
import { HkKbd } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkKbd keys="Ctrl+K" size="sm" />
    <HkKbd keys="Ctrl+K" />
    <HkKbd keys="Ctrl+Shift+K" size="sm" />
    <HkKbd keys="Ctrl+Shift+K" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center;flex-wrap:wrap",
        Kbd { keys: "Ctrl+K".to_string(),
            size: KbdSize::Sm
        }
        Kbd { keys: "Ctrl+K".to_string() }
        Kbd { keys: "Ctrl+Shift+K".to_string(),
            size: KbdSize::Sm
        }
        Kbd { keys: "Ctrl+Shift+K".to_string() }
    }
}
```

## Découpage et séparateur

`keys` est découpé sur `+` et chaque morceau est rogné, si bien que `"Ctrl+K"` et `"Ctrl + K"` rendent à l'identique (deux touches), tandis que `"Ctrl+Shift+K"` en rend trois. Un morceau vide est conservé : `"A++B"` rend une touche vide entre `A` et `B` — un double `+` égaré dans une chaîne de raccourci est visible plutôt qu'absorbé en silence. Le séparateur est dessiné par le composant (`+`, dans `span.hk-kbd-sep`), jamais saisi dans `keys`.

```hikari tsx
import { HkKbd } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", justifyItems: "start" };

export default () => (
  <div style={column}>
    <HkKbd keys="Ctrl+K" />
    <HkKbd keys="Ctrl + K" />
    <HkKbd keys="Ctrl+Shift+K" />
    <HkKbd keys="Esc" />
    <HkKbd keys="Cmd+Space" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;justify-items:start",
        Kbd { keys: "Ctrl+K".to_string() }
        Kbd { keys: "Ctrl + K".to_string() }
        Kbd { keys: "Ctrl+Shift+K".to_string() }
        Kbd { keys: "Esc".to_string() }
        Kbd { keys: "Cmd+Space".to_string() }
    }
}
```

Les deux premiers blocs diffèrent octet par octet et rendent le même arbre — c'est le rognage qui rend une chaîne de raccourci issue d'un fichier de configuration ou d'un catalogue de traduction sûre à transmettre telle quelle.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `keys` | `String` | — | ✓ |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |

### Rust

**Propriétés** — `Kbd`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `keys` | `String` | `""` | The shortcut, `+`-separated (Vue: `keys`, required). |
| `size` | `KbdSize` | `KbdSize::Md` | — |

<!-- api:end -->

## Accessibilité

- Le `<kbd>` entier est `aria-hidden="true"`. Le raccourci est traité comme un repère **visuel** qui répète quelque chose que l'interface environnante dit déjà : une ligne de menu dont le nom accessible est la commande, une infobulle dont le texte nomme le geste. Ne comptez pas sur un `HkKbd` pour annoncer quoi que ce soit.
- Parce qu'il est caché aux technologies d'assistance, le composant est le mauvais endroit pour placer la *seule* copie d'une frappe obligatoire. Si un chemin réservé au clavier est le seul moyen de faire quelque chose, dites-le en texte (ou dans la description accessible du contrôle), pas seulement en touches.
- Rien de focalisable à l'intérieur : les touches sont des spans, et le composant ne prend aucun gestionnaire. Un repère « appuyez sur cette touche » qui doit être opérable est un bouton, et son libellé peut mentionner le raccourci.
- Le rognage est une commodité de rendu, pas un normaliseur : gardez `keys` dans un ordre canonique (`Ctrl+Shift+K`, modificateurs d'abord) pour que deux graphies du même geste n'apparaissent pas différemment sur deux écrans.

## Composants associés

- [HkIcon](./icon.md) — un glyphe unique, lui aussi compatible avec `aria-hidden` et lui aussi non stylé par défaut.
- [Label](./label.md) — l'enveloppe de texte partagée de la ligne à la fin de laquelle un raccourci se place.
- [Tag](./tag.md) — une puce pour un jeton, un filtre ou un mot-clé de thème plutôt qu'une frappe.
