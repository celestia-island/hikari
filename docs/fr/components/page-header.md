---
title: En-tête de page
icon: heading-1
component:
  layer: layer3
  group: page-scaffold
  order: 410
  vue: HkPageHeader
  rust: PageHeader
---

# PageHeader En-tête de page

`HkPageHeader` est l'en-tête de coquille partagé dans la page pour les pages d'administration et d'arrière-guichet : un grand titre `h1` avec une icône facultative, un sous-titre, un élément de tête et un supplément de titre à gauche, et une rangée d'outils alignée à droite dans le slot `actions`. **Les pages possèdent leurs actions** — la barre d'application supérieure ne porte que l'identité et la navigation, et cette bande porte les outils propres à la page.

- Recourez-y en haut de chaque sous-page d'administration pour que l'anatomie reste la même dans toute la console : un titre, un sous-titre facultatif, un groupe d'outils.
- La variante `dense` est la forme compacte pour les pages qui ont déjà beaucoup d'habillage au-dessus du contenu.
- Une page de registre qui compose déjà un en-tête est [AdminTablePage](./admin-table-page.md) ; la barre de titre d'un dialogue est celle du dialogue.

## Importation

```tsx
import { HkPageHeader } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PageHeader
use hikari_components::prelude::*; // PageHeaderProps, rsx!, VNode
```

La forme Rust est une fonction ordinaire, `PageHeader(PageHeaderProps { … })`. `title` est un prop obligatoire en Vue et une simple `String` (défaut `""`) en Rust, parce que la macro de props rend chaque champ total ; dans `rsx!`, chaque autre prop peut être omise.

## Titre, icône, sous-titre et la variante `dense`

Le titre est un vrai `h1.hk-page-header-title` contenant le texte du titre dans un `span.hk-page-header-title-text`, avec deux décorations facultatives autour : `icon` (un composant en Vue, un nœud préconstruit en Rust) atterrit dans `span.hk-page-header-icon`, une boîte nue de 1,75 rem (délibérément sans pastille teintée : la couleur primaire du glyphe est tout l'accent) dans laquelle repose le glyphe, et un slot `lead` chevauche **avant** l'icône (une affordance de retour, typiquement) tout en restant dans le titre pour que la sémantique de titre survive.

`subtitle` est un `p` sous le titre, rendu seulement quand il n'est pas vide. `dense` ajoute `hk-page-header-dense` — un titre plus petit avec un espacement plus serré — et c'est l'unique variante.

```hikari tsx
import { HkPageHeader } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "grid", gap: "24px", width: "640px" }}>
    <HkPageHeader title="Members" subtitle="Everyone with access to this workspace" />
    <HkPageHeader title="Members" subtitle="Everyone with access to this workspace" dense />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:640px",
        PageHeader {
            title: "Members".to_string(),
            subtitle: Some("Everyone with access to this workspace".to_string()),
            icon: None,
            dense: false,
            class: String::new(),
            lead: None,
            title_extra: None,
            actions: None,
        }
        PageHeader {
            title: "Members".to_string(),
            subtitle: Some("Everyone with access to this workspace".to_string()),
            icon: None,
            dense: true,
            class: String::new(),
            lead: None,
            title_extra: None,
            actions: None,
        }
    }
}
```

### Le seul écart de DOM

**[D]** Le span de titre Rust porte `title="{title}"`, pour qu'un titre que la feuille rogne (`text-overflow: ellipsis; white-space: nowrap`) reste atteignable au survol. Vue livre la même ellipse **sans** infobulle. Cette infobulle est le seul écart de DOM du composant, et il est délibéré — l'en-tête du miroir le consigne comme `[D]`.

## La rangée d'actions, la tête et le supplément de titre

`actions` est le groupe d'outils aligné à droite : boutons, déclencheur de débordement, la lecture de compte propre à la page. Il n'est rendu que quand le slot porte du contenu, pour qu'un groupe désactivé par `v-if` ne laisse aucune bande vide. En Vue, le test est `slots.actions` (l'enveloppe apparaît pour un slot fourni mais vide) ; en Rust, un nœud vide — le défaut `Element`, un fragment vide ou du texte blanc — compte comme **absent**, parce qu'un vnode ne peut pas distinguer « slot fourni mais vide » de « pas de slot ».

`titleExtra` se place après le texte du titre dans le `h1` : puces en ligne, une pastille d'état, un identifiant monospace. `lead` est le contrôle de tête décrit plus haut. Les deux sont `Option<Element>` côté Rust pour la même raison qu'`actions`.

```hikari tsx
import { HkPageHeader } from "@celestia-island/hikari";

export default () => (
  <div style={{ width: "720px" }}>
    <HkPageHeader
      title="edge-proxy"
      subtitle="Deployment · edge-eu"
      v-slots={{
        lead: () => <button type="button" aria-label="Back to services">{"<"}</button>,
        titleExtra: () => <span style={{ fontSize: "12px" }}>running</span>,
        actions: () => (
          <div style={{ display: "flex", gap: "8px" }}>
            <button type="button">Logs</button>
            <button type="button">Restart</button>
          </div>
        ),
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:720px",
        PageHeader {
            title: "edge-proxy".to_string(),
            subtitle: Some("Deployment · edge-eu".to_string()),
            icon: None,
            dense: false,
            class: String::new(),
            lead: Some(rsx! { IconButton { icon: Some(MdiIcon::ChevronLeft), aria_label: Some("Back to services".to_string()) } }),
            title_extra: Some(rsx! { span { style: "font-size:12px", "running" } }),
            actions: Some(rsx! {
                div { style: "display:flex;gap:8px",
                    Button { "Logs" }
                    Button { "Restart" }
                }
            }),
        }
    }
}
```

## Le nœud d'icône et la classe de fallthrough

`icon` est le seul prop dont le type diffère vraiment : Vue prend un `Component` et appelle `h()` dessus, tandis que Rust prend un `Element` déjà construit et le dépose dans la même boîte `span.hk-page-header-icon`. La boîte — sa tuile de 1,75 rem, délibérément sans pastille teintée — appartient à la feuille, pas au glyphe, donc les deux formes se ressemblent tant que le glyphe a une taille raisonnable.

Les deux systèmes d'icônes sont aussi différents : les pages Vue utilisent des composants lucide, les pages Rust utilisent `Icon { icon: MdiIcon::… }`. Choisissez un glyphe de même sens des deux côtés (les couples de cette page utilisent les équivalents SVG d'auteur / lucide) plutôt que de mirer un nom qui n'existe pas.

`class` côté Rust est ajoutée **en dernier**, après la classe de base et le modificateur dense — Vue fusionne elle-même la classe de fallthrough. C'est la soupape d'échappement pour espacer un en-tête différemment sans forker la feuille.

```hikari tsx
import { HkPageHeader } from "@celestia-island/hikari";
import { Users } from "lucide-vue-next";

export default () => (
  <div style={{ width: "640px" }}>
    <HkPageHeader
      title="Members"
      subtitle="18 active"
      icon={Users}
      v-slots={{
        actions: () => <button type="button">Invite</button>,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:640px",
        PageHeader {
            title: "Members".to_string(),
            subtitle: Some("18 active".to_string()),
            icon: Some(rsx! { Icon { icon: MdiIcon::AccountGroup, size: 16 } }),
            dense: false,
            class: String::new(),
            lead: None,
            title_extra: None,
            actions: Some(rsx! { Button { variant: ButtonVariant::Primary, "Invite" } }),
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `title` | `String` | — | ✓ |
| `subtitle` | `String` | `undefined` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `dense` | `Boolean` | `false` | — |

### Rust

**Propriétés** — `PageHeader`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `title` | `String` | `""` | The page title (`h1.hk-page-header-title`; Vue: required). |
| `subtitle` | `Option<String>` | `None` | Secondary line under the title (`p.hk-page-header-subtitle`). |
| `icon` | `Option<Element>` | `None` | Leading glyph node rendered inside `span.hk-page-header-icon` (Vue: the `icon` Component prop). |
| `dense` | `bool` | `false` | Compact variant for dense pages (smaller title, tighter spacing). |
| `class` | `String` | `""` | Extra class appended to the root. |
| `lead` | `Option<Element>` | `None` | A back affordance (or any leading control) riding BEFORE the icon inside the `h1` box, keeping the heading semantics intact (Vue: the `lead` slot). |
| `title_extra` | `Option<Element>` | `None` | Inline chips (status badges, mono ids) after the title text (Vue: the `titleExtra` slot). |
| `actions` | `Option<Element>` | `None` | The right-aligned tool row (Vue: the `actions` slot). |

<!-- api:end -->

## Accessibilité

- Le titre est un vrai `h1`, donc chaque page qui monte cet en-tête a exactement un titre de premier niveau — c'est la principale contribution d'accessibilité du composant, et c'est pourquoi `title` est obligatoire en Vue.
- `lead` et `titleExtra` se trouvent **dans** le `h1`, donc un bouton de retour placé dans `lead` devient une partie du contenu textuel du titre. Donnez à ce contrôle un `aria-label` (comme le fait l'exemple) et gardez son texte visible hors du flux du titre.
- La tuile d'icône est une décoration : le glyphe est rendu tel quel sans `aria-hidden`, donc un composant d'icône qui rend un `svg` sans nom n'ajoute rien ; un composant qui rend du texte serait annoncé dans le titre.
- L'enveloppe `actions` n'est rendue que quand le slot a du contenu, donc une rangée d'outils vide ne crée jamais de région sans libellé ni d'étape de tabulation parasite.
- `subtitle` est un `p`, pas un second titre — une page qui a besoin d'un `h2` sous le titre l'écrit dans le corps.

## Composants associés

- [AdminTablePage](./admin-table-page.md) — la page de registre qui compose cet en-tête, sa lecture de compte et les trois états du corps en une seule unité.
