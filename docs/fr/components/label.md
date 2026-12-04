---
title: Label Étiquette
icon: type-outline
component:
  layer: layer1
  group: typography
  order: 50
  vue: HkLabel
  rust: Label
---

# Label Étiquette

`HkLabel` est l'enveloppe unifiée de libellé / texte : un `span.hk-label.hk-label-{size}` dans lequel chaque contrôle qui affiche un libellé dessine ses mots — lignes de cases à cocher, lignes de boutons radio, lignes d'interrupteurs, et la ligne d'accord sous un formulaire de connexion. Le texte simple passe par `text` ; tout ce qui est plus riche (un lien dans un accord, une icône, des emphases mêlées) passe par le slot par défaut. Les deux atterrissent dans la même enveloppe, si bien qu'un simple « Se souvenir de la connexion » et un accord contenant un lien cliquable se lisent avec la même police, la même taille et la même couleur.

- Une légende *au-dessus d'un champ* est le prop `label` du champ lui-même — voir [HkInput](./input.md) ; `HkLabel` est le texte d'un contrôle qui possède déjà sa boîte.
- Un libellé qui nomme le contenu d'un panneau entier est un titre de section, pas cette enveloppe.
- Une puce de fermeture est un [Tag](./tag.md) ; l'enveloppe ne porte aucune possibilité de fermeture.

## Importation

```tsx
import { HkLabel } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Label, LabelSize
use hikari_components::prelude::*; // rsx!, VNode, empty_vnode
```

La forme Rust est une fonction ordinaire, `Label(LabelProps { … })`. Comme la forme Vue, elle ne rend rien du tout quand elle n'a ni `text` ni contenu de slot, et le slot l'emporte sur `text` quand les deux sont présents.

Les deux formes se trouvent à la racine de la crate et dans le prelude, si bien que les exemples compilent avec les importations globales de la bibliothèque, sans ligne d'importation supplémentaire.

## Tailles

Trois paliers, portés par `hk-label-sm` / `hk-label-md` / `hk-label-lg` : `sm` est l'échelon extra-petit de la feuille, `md` (par défaut) l'échelon de base et `lg` l'échelon moyen. La taille ne change que la taille de police — la hauteur de ligne et l'encre restent celles de la règle de base, si bien qu'une ligne de tailles mêlées garde une ligne de base commune.

```hikari tsx
import { HkLabel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "8px" };

export default () => (
  <div style={column}>
    <HkLabel text="Small label" size="sm" />
    <HkLabel text="Medium label" />
    <HkLabel text="Large label" size="lg" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px",
        Label { text: Some("Small label".to_string()),
            size: LabelSize::Sm
        }
        Label { text: Some("Medium label".to_string()) }
        Label { text: Some("Large label".to_string()),
            size: LabelSize::Lg
        }
    }
}
```

## Texte ou slot

`text` est la voie du texte simple : il est échappé et écrit dans l'enveloppe, si bien qu'une chaîne de traduction ou un nom d'utilisateur peut y entrer sans analyse de balisage. Le slot par défaut est la voie riche : liens, icônes, plusieurs suites d'emphases différentes — l'enveloppe garde sa typographie dans les deux cas, ce qui est tout l'intérêt d'avoir un seul composant de libellé.

```hikari tsx
import { HkLabel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "8px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkLabel text="Remember login" />
    <HkLabel>
      I have read and agree to the <a href="#terms">User Agreement</a>
    </HkLabel>
    <HkLabel size="md">
      Prices include tax. <strong>Final amount</strong> is shown at checkout.
    </HkLabel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:420px",
        Label { text: Some("Remember login".to_string()) }
        Label {
            "I have read and agree to the "
            a { href: "#terms", "User Agreement" }
        }
        Label { size: LabelSize::Sm,
            "Prices include tax. "
            strong { "Final amount" }
            " is shown at checkout."
        }
    }
}
```

Le lien du second bloc est le seul élément riche cautionné : la feuille colore les ancres avec l'accent primaire et les souligne au survol et au focus, si bien qu'un lien d'accord est visiblement interactif sans CSS de l'hôte. En Rust, un bloc avec un slot seul et sans `text` transmet la vacuité façon `empty_vnode()` par le même contrôle « ni l'un ni l'autre présent » — l'enveloppe ne se rend que s'il y a du contenu.

## État vide

Sans `text` ni contenu de slot, le composant ne rend **rien** : Vue renvoie `null` depuis sa fonction de rendu et le miroir Rust renvoie un vnode vide. C'est délibéré — un slot de libellé rempli conditionnellement par un parent (à la `v-if`) ne laisse derrière lui aucune boîte vide, aucune marge parasite et aucun `<span>` anonyme qu'une mise en page aurait à compter.

```hikari tsx
import { HkLabel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkLabel text="Visible" />
    <HkLabel />
    <HkLabel text="" />
    <HkLabel size="sm" />
    <span>kept on one line</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center",
        Label { text: Some("Visible".to_string()) }
        Label {}
        Label { text: Some(String::new()) }
        Label { size: LabelSize::Sm }
        span { "kept on one line" }
    }
}
```

Une chaîne vide compte comme absente des deux côtés (Vue teste `!!props.text`, le miroir teste `!text.is_empty()`), si bien que `text=""` et l'absence de `text` se comportent pareil.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `text` | `String` | `undefined` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |

### Rust

**Propriétés** — `Label`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `text` | `Option<String>` | `None` | Plain-text label; rendered as-is (escaped) inside the shell. |
| `size` | `LabelSize` | `LabelSize::Md` | — |
| `children` | `Element` | `(empty)` | Rich content (links/icons/emphasis) — wins over `text` when present (Vue: `hasSlot ? slots.default!() : props.text`). |

<!-- api:end -->

## Accessibilité

- L'enveloppe est un `<span>` : ce n'est pas un élément label et elle n'est pas focalisable. Elle ne rend pas une case à cocher ou un interrupteur cliquable, et elle n'est **pas** associée au contrôle voisin. Un contrôle qui doit être libellé par son texte a besoin d'un vrai `<label>` (ou de votre propre `aria-labelledby` pointant vers l'enveloppe) autour d'elle ou à côté — les contrôles du système de design prennent ce câblage dans leur propre composant.
- Gardez le texte visible comme nom du contrôle : les lecteurs d'écran lisent le texte de l'enveloppe dans l'ordre du document, si bien qu'un lien dans un accord est atteignable et annoncé comme lien tandis que le reste de la phrase se lit comme du texte.
- N'utilisez pas l'enveloppe pour un titre de section ou une légende de repère : elle ne porte aucun rôle de titre, si bien qu'une page bâtie uniquement sur des libellés n'a pas de plan. Utilisez un vrai titre et laissez la typographie suivre la page.
- La taille n'est que visuelle ; les trois paliers se lisent chacun à leur taille, donc un libellé `sm` reste un nom complet — mais une ligne `sm` sur une surface tactile donne une cible plus petite pour le contrôle qu'elle nomme. Associez `sm` à une hauteur de ligne généreuse plutôt qu'à un contrôle petit.

## Composants associés

- [HkInput](./input.md) — le champ dont la légende est un vrai `<label>`, et le contrepoint de ce que cette enveloppe ne fait pas.
- [HkIcon](./icon.md) — un glyphe qui chevauche le slot d'un libellé.
- [HkKbd](./kbd.md) — l'indication de raccourci qui se place à la fin des mêmes lignes.
- [Tag](./tag.md) — une puce, pour des jetons plutôt que pour du texte de libellé.
