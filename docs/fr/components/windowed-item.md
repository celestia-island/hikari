---
title: WindowedItem Élément en fenêtre
icon: frame
component:
  layer: layer2
  group: tables-lists
  order: 100
  vue: HkWindowedItem
  rust: WindowedItem
---

# WindowedItem Élément en fenêtre

`HkWindowedItem` est un élément d'une liste virtualisée : une enveloppe qui soit rend son contenu (quand l'élément est dans la fenêtre de défilement), soit retient l'**espace** de l'élément sans son contenu (quand il est dehors). Cette boîte réservée est toute l'astuce — la longueur de défilement ne s'effondre jamais quand le contenu quitte la fenêtre, si bien que la barre de défilement ne tressaille pas et que la page ne se remet pas en page pendant que l'utilisateur glisse — et l'enveloppe est invisible dans les deux cas, donc elle s'emploie avec n'importe quel balisage d'élément dedans.

- L'enveloppe rend **one** élément. La liste, sa racine de défilement et quels éléments existent appartiennent à l'hôte ; ce composant ne répond qu'à « cet élément doit-il dessiner ses enfants maintenant ».
- En Vue, la réponse vient du contexte de fenêtre de défilement et de la géométrie propre à l'élément. En Rust, la réponse est le prop `in_window` que vous passez, la même arithmétique étant exportée comme fonctions pures. Cette asymétrie fait l'objet de la troisième section.
- Une liste qui **grandit** à mesure que l'utilisateur atteint le bas est [InfiniteTail](./infinite-tail.md), pas ceci : la queue ajoute de vraies lignes et n'échange jamais de contenus. Une liste fenêtrée a une longueur fixe sur laquelle la barre de défilement peut être crue.
- Le conteneur qui publie le contexte de fenêtre de défilement en Vue est [ScrollContainer](./scroll-container.md) dans son mode `windowed`.

## Importation

```tsx
import { HkWindowedItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // WindowedItem, windowed_item_in_buffer
use hikari_components::prelude::*; // WindowedItemProps, rsx!, VNode
```

La forme Rust est une fonction ordinaire, `WindowedItem(WindowedItemProps { … })` ; dans `rsx!`, la forme élément est `WindowedItem { … }` et chaque prop peut être omise sauf `children`, dont le `Default` propre est l'élément vide. L'`as` de Vue s'écrit `tag` en Rust — `as` est un mot-clé Rust, le même renommage que d'autres miroirs appliquent — et `itemKey`, `estimatedHeight`, `overscanScreens` deviennent `item_key`, `estimated_height`, `overscan_screens`.

## Les deux branches : contenu réel et boîte réservée

L'élément racine porte toujours deux attributs de données : `data-state` (`"real"` ou `"placeholder"`) et `data-windowed-key` (l'identité de l'élément, absent quand l'hôte n'en a pas donné). La branche réelle rend le slot par défaut et ne porte **aucun** style en ligne. La branche substitut rend l'*absence* du slot : aucun enfant du tout, `aria-hidden="true"`, et une déclaration en ligne qui réserve la hauteur — `measuredHeight` quand l'hôte a mesuré l'élément, `estimatedHeight` (96 par défaut) en attendant.

La feuille rend cette boîte inerte et transparente : `pointer-events: none` et un fond transparent, pour qu'elle ne reçoive ni pression ni peinture par-dessus la surface. Elle reste une vraie boîte dans la mise en page, et c'est ce qui rend la longueur de défilement stable.

`as` (le `tag` de Rust) choisit l'élément — `div` par défaut, `li` dans un `ul`, `article` pour une liste d'articles. L'enveloppe n'ajoute aucun habillage au-delà de `display: block` et `break-inside: avoid`, si bien que le balisage propre à l'élément possède toute la structure visuelle.

```hikari tsx
import { HkWindowedItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "8px", width: "440px" };
const card: CSSProperties = { padding: "12px 16px", border: "1px solid rgba(127,127,127,0.3)", borderRadius: "8px" };
const note: CSSProperties = { margin: "0", color: "#8a929e", fontSize: "12px" };

export default () => (
  <div style={stack}>
    <HkWindowedItem itemKey="row-7">
      <div style={card}>row-7 — inside the window, so its content is drawn.</div>
    </HkWindowedItem>
    <p style={note}>
      A placeholder arm carries the same height and no content at all.
    </p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;width:440px",
        WindowedItem {
            item_key: Some("row-7".to_string()),
            span { class: "row-body", "row-7 — inside the window, so its content is drawn." }
        }
        p { style: "margin:0;color:#8a929e;font-size:12px", "A placeholder arm carries the same height and no content at all." }
    }
}
```

Hors d'un contexte de fenêtre de défilement, l'enveloppe prend toujours la branche réelle — Vue traite un contexte manquant comme « rien contre quoi juger » et le `in_window: None` du miroir Rust signifie la même chose — donc un `HkWindowedItem` nu est une enveloppe ordinaire. C'est pourquoi le premier exemple se rend exactement comme un élément non enveloppé.

## Qui décide de la fenêtre

En Vue, l'enveloppe décide seule — mais seulement dans un contexte de fenêtre de défilement, que la page publie en plaçant la liste dans un conteneur de défilement `windowed`. Au montage, elle lit ce contexte (la racine de défilement et l'overscan par défaut), juge si l'élément est à moins d'un écran d'overscan de la racine en comparant le rectangle dessiné à `clientHeight` — en mettant le tampon à l'échelle du facteur de dessin de la racine, parce qu'une racine zoomée ou mise à l'échelle rend les rects plus grands que la hauteur disposée — puis garde la réponse vivante avec un `IntersectionObserver` dont le `root` est la racine de défilement et dont le `rootMargin` est l'overscan — en pourcentage de la boîte propre à la racine au-dessus et en dessous, `Math.round(overscan * 100)%`, pour qu'il s'échelle avec le conteneur au lieu de supposer une hauteur d'écran. Quand l'élément rentre, il remesure la hauteur pour que la boîte réservée suive la vraie.

L'overscan se résout comme `overscanScreens` sur l'élément, puis la valeur du contexte, puis un écran. L'arithmétique de mise à l'échelle et la chaîne de marge sont exportées par le miroir Rust comme `windowed_item_overscan_scale` / `windowed_item_in_buffer` et `windowed_item_root_margin`, pour qu'un hôte qui fait tourner son propre observateur reproduise le verdict exactement.

Le miroir Rust ne peut exécuter aucune des deux moitiés — le vdom n'a pas de cycle de vie DOM — donc l'appartenance est un **prop contrôlé** : `in_window: Some(true)` rend la branche réelle, `Some(false)` la boîte réservée, et `None` la branche réelle sans condition (le cas « pas de contexte » de Vue). `measured_height` est de même un prop tenant la dernière lecture positive de l'hôte ; le miroir ne le borne pas, parce que le borner divergerait silencieusement de la hauteur que réserve la boîte.

```hikari tsx
import { HkWindowedItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "8px", width: "440px" };

export default () => (
  <div style={stack}>
    <HkWindowedItem itemKey="row-6" as="li" estimatedHeight={120}>
      <div>row-6 — the estimate reserves 120px until the item is measured.</div>
    </HkWindowedItem>
    <HkWindowedItem itemKey="row-8" as="li" estimatedHeight={120} overscanScreens={2}>
      <div>row-8 — a wider overscan keeps it mounted two screens away.</div>
    </HkWindowedItem>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;width:440px",
        WindowedItem {
            item_key: Some("row-6".to_string()),
            tag: "li".to_string(),
            estimated_height: 120.0,
            div { "row-6 — the estimate reserves 120px until the item is measured." }
        }
        WindowedItem {
            item_key: Some("row-8".to_string()),
            tag: "li".to_string(),
            estimated_height: 120.0,
            overscan_screens: Some(2.0),
            div { "row-8 — a wider overscan keeps it mounted two screens away." }
        }
    }
}
```

`overscanScreens` est le seul prop du miroir qui n'atteint jamais le DOM : c'est le nombre que consomment l'observateur propre à l'hôte — et `windowed_item_in_buffer`. En Vue, il atteint la marge de l'observateur à la place. Les deux exemples ci-dessus se résolvent sur la branche réelle (le `in_window: None` par défaut du miroir), parce que c'est la branche qu'un rendu statique peut montrer.

## L'image fixe

Une liste fenêtrée se définit par le mouvement : les lignes quittent la fenêtre à mesure que l'utilisateur fait défiler et leurs boîtes restent derrière. Une capture n'a ni défilement, ni fenêtre d'affichage relative à la queue, ni observateur, donc **chaque exemple de cette page rend sa branche réelle** — la branche substitut est la seule chose qu'un rendu statique ne peut pas démontrer. Pour lire la boîte réservée dans une capture, pilotez `in_window: Some(false)` explicitement en Rust (ou montez le composant Vue sans conteneur de défilement `windowed` et acceptez la branche réelle) ; les attributs sont `data-state="placeholder"`, `aria-hidden="true"` et une seule déclaration `height:`.

**[D]** Deux props réservés au miroir existent exactement pour cela : `offset_top` appose `top:{V}px` à côté de la hauteur réservée, pour un hôte qui positionne les lignes fenêtrées en absolu — Vue laisse entièrement le positionnement au flux de l'hôte et ce fichier ne peut pas en inventer un. Avec `offset_top: None`, l'attribut style est celui de Vue octet pour octet. Et `class` est la graphie du miroir pour la classe que Vue fusionne automatiquement dans la racine, ajoutée après `hk-windowed-item`.

Les éléments d'une liste fenêtrée sont une préoccupation de l'hôte : ce composant rend un élément, et la boucle, les clés et la longueur totale appartiennent à la page. Le fournisseur de fenêtre de défilement du côté Vue, que publie le mode `windowed` de [ScrollContainer](./scroll-container.md), n'a pas de pendant Rust : là, la racine de défilement appartient à l'hôte et l'overscan arrive comme prop sur chaque élément.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `itemKey` | `String` | `undefined` | — |
| `estimatedHeight` | `Number` | `96` | — |
| `overscanScreens` | <code>Number as PropType&lt;number &#124; null&gt;</code> | `null` | — |
| `as` | `String` | `"div"` | — |

### Rust

**Propriétés** — `WindowedItem`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `item_key` | `Option<String>` | `None` | The item's identity, stamped as `data-windowed-key` (Vue: `itemKey`; absent when the host has no key). |
| `estimated_height` | `f64` | `96.0` | Height reserved by the placeholder before the item is measured, in px (Vue: `estimatedHeight`, default 96). |
| `overscan_screens` | `Option<f64>` | `None` | The window buffer in screens (Vue: `overscanScreens`, default `null`). |
| `tag` | `String` | `"div".to_string()` | Host element tag (Vue `as`, default `div`). |
| `in_window` | `Option<bool>` | `None` | CONTROLLED window membership (Vue: `inWindow` + the presence of the scroll-window context). |
| `measured_height` | `Option<f64>` | `None` | The host's last measured height, in px (Vue: `measuredHeight`). |
| `offset_top` | `Option<f64>` | `None` | &#91;D&#93; Mirror-only: the item's `top` offset in px for an absolutely positioned windowed row (Vue leaves positioning to the host's flow). |
| `class` | `String` | `""` | Extra class appended to the root (Vue merges the fallthrough class). |
| `children` | `Element` | `(empty)` | The item's content (Vue: the default slot). |

<!-- api:end -->

## Accessibilité

- La branche réelle est du contenu ordinaire sans rôle propre, donc la sémantique de l'élément vient de l'élément que nomme `as` et de ce que l'hôte met dedans. Un `ul` d'enveloppes `as="li"` est une vraie liste ; une pile de `div` de ces enveloppes ne l'est pas.
- La branche substitut est `aria-hidden="true"` et inerte au pointeur : un lecteur d'écran ne rencontre jamais une boîte vide, et un pointeur n'en presse jamais une. La hauteur réservée n'est que de la mise en page — les technologies d'assistance n'apprennent rien sur le point où l'utilisateur en est dans la liste, ce qui est correct, puisque rien là n'est du contenu.
- Rien ici ne gère le focus. Faire défiler un élément hors de la fenêtre retire son contenu du DOM, donc un élément qui détient l'élément focalisé ne doit pas être autorisé à sortir — gardez l'élément focalisé dans l'overscan, ou déplacez le focus vers un contrôle stable avant que la fenêtre ne le dépasse.
- Le substitut n'a ni nom accessible ni rôle de région live ; une liste qui veut annoncer « affichage des lignes 21 à 40 » le dit avec son propre texte de statut, pas par ces enveloppes.
- Parce que le substitut réserve la hauteur mesurée plutôt qu'estimée partout où c'est possible, la barre de défilement qu'un utilisateur au clavier ou de lecteur d'écran déplace reste stable — une estimation très fausse transforme le défilement en saut, ce qui est un problème d'utilisabilité avant d'être un problème visuel.

## Composants associés

- [InfiniteTail](./infinite-tail.md) — la liste qui grandit de vraies lignes, avec des lignes substituts squelettes et une note de fin.
- [ScrollContainer](./scroll-container.md) — le conteneur qui publie le contexte de fenêtre de défilement en Vue ; son `mode="windowed"` et son `overscanScreens` sont ce que lit cette enveloppe.
- [CardList](./card-list.md) — la surface de liste non virtualisée, pour les listes assez courtes pour être livrées entières.
- [Skeleton](./skeleton.md) — l'atome de substitut, quand la réservation doit ressembler à un chargement plutôt qu'à de l'espace vide.
- [Table](./table.md) — le frère tabulaire, quand les données fenêtrées sont des colonnes plutôt qu'une colonne d'éléments.
