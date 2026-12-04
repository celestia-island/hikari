---
title: MenuPanel Panneau de menu
icon: panel-right-open
component:
  layer: layer2
  group: menus-tabs
  order: 50
  vue: HkMenuPanel
  rust: MenuPanel
---

# MenuPanel Panneau de menu

`HkMenuPanel` est le conteneur de menu détachable : un `div` qui dispose ses lignes en colonne et possède la seule contrainte de mise en page qu'une liste de menu ne cesse de rater. Un tiroir d'administration imbrique trois marges intérieures (corps du tiroir, panneau de barre latérale, ligne de navigation), si bien qu'un menu de pied bâti à la main avait autrefois besoin de CSS par application pour aligner son bord gauche sur les éléments de navigation au-dessus. Le panneau possède cela à la place : il pose la même marge en retrait en ligne que les lignes de navigation, et ses lignes portent la marge intérieure propre à la ligne de navigation, pour que les lignes de menu atterrissent sur le bord du texte de navigation partout où le panneau est placé.

- La forme Vue est une pure enveloppe : aucune dépendance à un tiroir ou à un popover, aucun état, aucune émission. Insérez-la dans un pied de tiroir, un corps de popup, un menu déroulant, ou tout autre hôte comme liste verticale de lignes.
- Les lignes sont d'autres composants : [MenuActionItem](./menu-action-item.md) pour une action, [MenuIdentityItem](./menu-identity-item.md) pour un en-tête de personne ou d'espace de travail, [MenuSection](./menu-section.md) pour une suite légendée.
- Pour un menu qui s'ouvre depuis un déclencheur et se déploie en cascade, utilisez [HkMenu](./menu.md) — il dessine ses propres lignes et n'utilise pas ce panneau. Le menu en ligne plus ancien de la crate Rust est [Menu (ancien)](./menu-legacy.md).

## Importation

```tsx
import { HkMenuPanel } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MenuPanel
use hikari_components::prelude::*; // MenuPanelProps, rsx!, VNode
```

La forme Rust est une fonction ordinaire, `MenuPanel(MenuPanelProps { … })`. Dans `rsx!`, chaque prop peut être omise : `label` vaut `None` par défaut (aucun attribut `aria-label` du tout, ce qui correspond à l'`undefined` de Vue) et `children` le vnode vide. Les deux formes livrent la même feuille de style, donc les noms de classes sont littéraux et identiques : `.hk-menu-list` des deux côtés.

## L'enveloppe, et ce que possède la feuille de style

Les deux formes rendent les mêmes trois choses et rien d'autre : un `div` avec la classe `hk-menu-list`, `role="menu"`, et l'`aria-label` — écrit seulement quand `label` n'est pas nul — autour des lignes que l'hôte passe.

Tout ce qui est visible vient de la feuille :

- le panneau est une colonne flex avec un écart de 4 px, pour que les lignes s'empilent serré sans que l'hôte ajoute d'espacement ;
- sa marge intérieure en ligne est `--hk-menu-panel-inset` (12 px par défaut, 8 px verticalement), qui est la marge propre au corps de la barre latérale de navigation — surchargez le jeton pour réancrer le panneau contre un autre conteneur ;
- le panneau republie `--hk-menu-section-gap` à son propre rythme de ligne de 4 px, pour qu'une [MenuSection](./menu-section.md) déplacée dans le panneau corresponde aux lignes autour d'elle au lieu d'utiliser le défaut plus petit de la grammaire de section.

Un `label` vide est **gardé**, pas écarté : Vue écrit `aria-label=""` pour `""`, et la forme Rust fait de même pour `Some("")` — seul `None` omet l'attribut.

```hikari tsx
import { HkMenuActionItem, HkMenuIdentityItem, HkMenuPanel, HkMenuSection } from "@celestia-island/hikari";
import { HelpCircle, LogOut, Settings, Shield } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "272px", background: "#ffffff" };

export default () => (
  <div style={frame}>
    <HkMenuPanel label="Account menu">
      <HkMenuIdentityItem name="Ada Lovelace" subtitle="ada@example.com" />
      <HkMenuSection label="Workspace">
        <HkMenuActionItem label="Settings" icon={<Settings size={14} />} />
        <HkMenuActionItem label="Permissions" icon={<Shield size={14} />} />
      </HkMenuSection>
      <HkMenuSection label="Support">
        <HkMenuActionItem label="Help" icon={<HelpCircle size={14} />} />
        <HkMenuActionItem label="Log out" icon={<LogOut size={14} />} danger />
      </HkMenuSection>
    </HkMenuPanel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:272px;background:#ffffff",
        MenuPanel {
            label: Some("Account menu".to_string()),
            MenuIdentityItem {
                name: "Ada Lovelace".to_string(),
                subtitle: "ada@example.com".to_string(),
            }
            MenuSection {
                label: "Workspace".to_string(),
                children: rsx! {
                    button { class: "hk-menu-action-item", role: "menuitem",
                        span { class: "hk-menu-action-item__label", "Settings" }
                    }
                    button { class: "hk-menu-action-item", role: "menuitem",
                        span { class: "hk-menu-action-item__label", "Permissions" }
                    }
                },
            }
            MenuSection {
                label: "Support".to_string(),
                children: rsx! {
                    button { class: "hk-menu-action-item", role: "menuitem",
                        span { class: "hk-menu-action-item__label", "Help" }
                    }
                    button { class: "hk-menu-action-item hk-menu-action-item--danger", role: "menuitem",
                        span { class: "hk-menu-action-item__label", "Log out" }
                    }
                },
            }
        }
    }
}
```

## Lignes : qui offre un miroir, et qui n'en offre pas

La surface propre au panneau est identique des deux côtés ; les lignes ne le sont pas.

- `MenuIdentityItem` et `MenuSection` ont des miroirs Rust dans cette crate, partageant ces feuilles, donc l'exemple Rust ci-dessus les utilise directement et les deux aperçus dessinent la même ligne d'en-tête et les mêmes bandes légendées.
- `MenuActionItem` n'a **aucun** miroir Rust. Dans un panneau Rust, une ligne d'action est du balisage d'hôte : un `button` portant les classes de la ligne d'action, ce qu'écrit la barrière ci-dessus. Ce n'est pas un manque que le panneau peut combler — le panneau ne fait que disposer les lignes, il ne les dessine jamais.
- La ligne Vue émet son `click` et gère son propre `disabled` ; la ligne Rust est l'élément que l'hôte y a mis, donc une ligne d'action désactivée y signifie un attribut `disabled` (ou un gestionnaire omis) sur le bouton propre à l'hôte.

```hikari tsx
import { HkMenuActionItem, HkMenuPanel } from "@celestia-island/hikari";
import { Archive, Copy, Star, Trash2 } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "240px", background: "#ffffff" };

export default () => (
  <div style={frame}>
    <HkMenuPanel label="Row actions">
      <HkMenuActionItem label="Star" icon={<Star size={14} />} />
      <HkMenuActionItem label="Duplicate" icon={<Copy size={14} />} />
      <HkMenuActionItem label="Archive" icon={<Archive size={14} />} active />
      <HkMenuActionItem label="Delete" icon={<Trash2 size={14} />} danger />
      <HkMenuActionItem label="Restore" icon={<Archive size={14} />} disabled />
    </HkMenuPanel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:240px;background:#ffffff",
        MenuPanel {
            label: Some("Row actions".to_string()),
            button { class: "hk-menu-action-item", role: "menuitem",
                span { class: "hk-menu-action-item__label", "Star" }
            }
            button { class: "hk-menu-action-item", role: "menuitem",
                span { class: "hk-menu-action-item__label", "Duplicate" }
            }
            button { class: "hk-menu-action-item", role: "menuitem", "data-active": "true",
                span { class: "hk-menu-action-item__label", "Archive" }
            }
            button { class: "hk-menu-action-item hk-menu-action-item--danger", role: "menuitem", "data-danger": "true",
                span { class: "hk-menu-action-item__label", "Delete" }
            }
            button { class: "hk-menu-action-item", role: "menuitem", disabled: true,
                span { class: "hk-menu-action-item__label", "Restore" }
            }
        }
    }
}
```

Les faces `active` / `danger` / `disabled` sont les attributs `[data-active]` / `[data-danger]` / `disabled` natif de la grammaire partagée des éléments de menu — en Rust, c'est à l'hôte de les apposer, et c'est pourquoi la barrière les écrit à la main.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `label` | `String` | `undefined` | — |

### Rust

**Propriétés** — `MenuPanel`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `label` | `Option<String>` | `None` | Accessible label for the menu list (Vue: `label`, default undefined). |
| `children` | `Element` | `(empty)` | The menu rows (Vue: the default slot — `HkMenuActionItem`, `HkMenuIdentityItem`, `HkMenuSection`…, in host order). |

<!-- api:end -->

## Accessibilité

- Le panneau est la surface de menu : `role="menu"`, nommée par `label` quand il est fourni. Un panneau sans nom est un menu sans nom — passez un libellé (« Account menu », « Row actions ») pour qu'un lecteur d'écran puisse distinguer plusieurs listes sur une même page.
- Le rôle vient avec un contrat clavier que l'enveloppe n'implémente pas : pas de navigation aux flèches, pas de gestion de `tabindex`, pas d'`aria-activedescendant`. Les lignes de l'hôte fournissent le comportement clavier qui existe, et c'est pourquoi une ligne d'action devrait être un vrai `button` plutôt qu'un `div`.
- Un `label` vide écrit quand même `aria-label=""`, ce qui nomme le menu avec la chaîne vide plutôt que de le laisser sans nom — omettez le prop au lieu de passer `""` quand il n'y a rien à dire.
- Côté Rust, l'enveloppe rend exactement les mêmes attributs, si bien que les trois mêmes points s'appliquent ; les lignes y sont du balisage d'hôte et portent leurs propres rôles.

## Composants associés

- [MenuActionItem](./menu-action-item.md) — la ligne d'action dont le panneau est habituellement rempli.
- [MenuIdentityItem](./menu-identity-item.md) — la ligne d'en-tête d'identité, mirée en Rust.
- [MenuSection](./menu-section.md) — la suite légendée de lignes, qui reprend le `--hk-menu-section-gap` du panneau.
- [HkMenu](./menu.md) — le menu en cascade piloté par un déclencheur ; non bâti sur ce panneau.
