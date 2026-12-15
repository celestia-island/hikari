---
title: Onglets (Rust)
icon: panel-top-bottom-dashed
component:
  layer: layer2
  group: menus-tabs
  order: 20
  rust: Tabs
  rust_parts: [TabPane]
---

# Tabs (Rust) Onglets (Rust)

`Tabs` est l'ancien conteneur d'onglets de la crate Rust : une boîte `.hk-tabs` dont `.hk-tabs-nav` tient les déclencheurs et une barre d'encre, et dont `.hk-tabs-content` tient les panneaux. `TabPane` est l'enfant qui fournit un déclencheur et un panneau. Cette page documente un **composant natif de la crate Rust (l'original d'avant le miroir)** — elle garde les pages Rust existantes compilables ; les nouvelles surfaces devraient utiliser la bande Vue, [HkTabs](./tabs.md).

`TabPane` n'a pas de page propre : il est documenté ici, avec le conteneur qui le pilote.

- Le nom partagé est le piège. [HkTabs](./tabs.md) et son miroir Rust `SegmentedTabs` sont la paire actuelle (sémantique `tablist` / `tabpanel`, indicateur de pastille glissant, navigation aux flèches). Ce `Tabs` est un composant Rust plus ancien et sans rapport, et **rien en Vue ne le mire** : il n'y a aucune variante de `HkTabs` qui rende cette forme.
- Les variantes de `TabPosition` déclarées mais vides (`Right` / `Bottom` / `Left`) ne changent qu'un nom de classe, et `on_change` n'est jamais appelé — la surface est un conteneur statique, pas un commutateur qui fonctionne. Lisez les deuxième et troisième sections avant de compter sur l'un ou l'autre.
- Recourez-y pendant la migration d'une page Rust qui rend déjà cette forme ; la nouvelle paire est [HkTabs](./tabs.md) côté Vue, dont le miroir Rust `SegmentedTabs` ne couvre que la variante segmentée.

## Importation

```rust
use hikari_components::*;          // Tabs, TabPane, TabPosition
use hikari_components::prelude::*; // TabsProps, TabPaneProps, rsx!, VNode
```

Les deux sont des fonctions ordinaires, `Tabs(TabsProps { … })` et `TabPane(TabPaneProps { … })`. `TabsProps` et `TabPaneProps` sont dans le prelude ; `TabPosition` ne l'est pas. Dans `rsx!`, chaque prop peut être omise : `default_active` vaut `""` par défaut, `tab_position` `TabPosition::Top`, `animated` `true`, et `class` / `children` la chaîne vide / le vnode vide. Les deux slots d'élément sont obligatoires en pratique — `Tabs` n'a pas de `#[default]` sur `children`, donc donnez-lui un bloc enfant `rsx!`, écrit **nu** (`children: rsx! { … }`), non enveloppé dans `Some(…)`.

**Les exemples Rust de ce composant ne peuvent pas passer la barrière de documentation.** `Tabs` rend `props.children` **deux fois** (une fois dans `.hk-tabs-nav-list`, une fois dans `.hk-tabs-content`), et chaque `TabPane` lit son drapeau actif dans un contexte que `Tabs` fournit. Une barrière est enveloppée dans un seul corps de composant suivi d'un seul `render_to_html()`, et le `TabPane` que la barrière construit est construit avant que `Tabs` ne fournisse le contexte — `#[component]` exécute son corps quand le VNode est construit — d'où la panique :

```
thread 'main' panicked at packages/components/src/navigation/tabs.rs:134:54:
TabsContext not found
```
Le `:134:54` de ce rapport est la sortie propre à rustc : la colonne pointe sur le début de l'appel `expect(`, pas sur la chaîne de message.


Les deux moitiés se rendent séparément — `Tabs` avec un enfant vide, et un `TabPane` avec un `provide_context(Signal::new(…))` amorcé à la main — mais une barrière ne peut les imbriquer qu'en amorçant à la main le signal avant de construire l'enfant — une forme que le flux propre du composant ne produit jamais. Cette page ne porte donc **aucune barrière** pour le composant natif de la crate : la forme d'appel et le balisage produit sont décrits en prose et en code en ligne ci-dessous.

## Ce que le conteneur rend

`Tabs` écrit une seule liste de classes sur la racine — `hk-tabs`, la classe de position (`hk-tabs-top` / `hk-tabs-right` / `hk-tabs-bottom` / `hk-tabs-left`), `hk-tabs-animated` quand `animated` est vrai, puis `class` — et rien d'autre ne dérive des props.

À l'intérieur se trouvent deux enfants dans un ordre fixe :

- `.hk-tabs-nav` tient `.hk-tabs-nav-list[role="tablist"]`, dont les enfants sont **de nouveau** `props.children`, et `.hk-tabs-ink-bar`. La barre d'encre porte un `transform: translateX(...)` littéral — la chaîne substitut passe telle quelle, donc elle ne place rien ; il n'y a aucune passe de mesure en Rust.
- `.hk-tabs-content` porte `role="tabpanel"` et `props.children` une fois de plus.

Parce que la région de contenu est la même liste d'enfants que la navigation, un `Tabs` dont les panneaux sont des `TabPane` a la paire de déclencheurs de chaque panneau et le corps de chaque panneau dans **les deux régions**. Il n'y a aucune règle de visibilité par panneau dans le conteneur : la seule chose qui décide de l'état ouvert d'un panneau est l'`aria-hidden` / la classe active propre à `TabPane`, et la région de contenu rend ce que `children` a produit. Disposez vous-même les deux régions si vous avez besoin qu'exactement un panneau soit visible.

## `TabPane`, et le contexte dont il a besoin

`TabPane` ne se suffit pas à lui-même. Il appelle `use_context::<Signal<String>>()` et **panique** quand rien ne le fournit :

```
thread 'main' panicked at packages/components/src/navigation/tabs.rs:134:54:
TabsContext not found
```

Seul `Tabs` fournit ce contexte, et seulement pendant que `Tabs` lui-même rend — donc la forme d'appel voulue est un `TabPane` comme enfant direct d'un `Tabs` en cours de rendu, jamais un `TabPane` seul et jamais un `TabPane` évalué avant le rendu propre du conteneur. `Tabs` amorce le signal depuis `default_active` et ne le réécrit plus jamais, si bien que le panneau actif est une **constante de montage** : aucun moyen de changer l'onglet visible de l'extérieur, et aucun événement ne rapporte un changement.

Un panneau rend deux nœuds dans un fragment :

- un `div.hk-tabs-tab[role="tab"]` avec `data-key` = `item_key`, `aria-selected` = actif, `aria-disabled` = `disabled`, les classes `hk-tab-active` / `hk-tab-disabled` selon le cas, un `span.hk-tabs-tab-icon` facultatif autour d'`icon`, et un `span.hk-tabs-tab-label` tenant `tab` ;
- un `div.hk-tabs-tabpane[role="tabpanel"]` avec `data-key`, `aria-hidden` = `"true"` quand il n'est pas actif, la classe `hk-tabpane-active` / `hk-tabpane-inactive`, et ses `children` rendus **seulement tant qu'il est actif** (le corps d'un panneau inactif est le vnode vide dans l'élément).

`item_key` se compare au `default_active` du conteneur comme une simple chaîne — c'est aussi la seule identité du panneau : deux panneaux partageant une clé sont tous deux actifs à la fois.

La forme d'appel voulue est le conteneur avec ses props (`default_active`, `tab_position`, `animated`, `class`, `on_change`) et un bloc `children` **nu** tenant les panneaux, chaque panneau portant `item_key`, `tab`, `disabled`, `icon`, un bloc `children` nu et `class`.

## Les props qui ne bougent pas

`TabPosition::Right` / `Bottom` / `Left` ne changent que la classe de position de la racine. La navigation est ce que la feuille de style fait de la classe de position, la barre d'encre est toujours vide, et la région de contenu suit toujours la navigation — donc les trois variantes diffèrent par le nom de classe, pas par la mise en page.

`animated` de même ne fait qu'ajouter ou retirer `hk-tabs-animated` ; aucun code Rust ici ne lit la barre d'encre ni ne mesure un panneau. `on_change` est déclaré et jamais invoqué : aucun des deux composants ne le câble à quoi que ce soit, et la sélection ne peut de toute façon pas changer (voir ci-dessus).

`TabPane::icon` est un `Element` libre, enveloppé tel quel dans la cellule d'icône d'environ 16 px ; rendez le glyphe à la taille voulue. `disabled` atteint `aria-disabled` et une classe, mais pas un vrai attribut `disabled` — le déclencheur est un `div`, donc il reste focalisable et d'apparence cliquable, et rien ne supprime une pression.

<!-- api:start -->
## API

### Rust

**Propriétés** — `Tabs`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `default_active` | `String` | `""` | — |
| `tab_position` | `TabPosition` | `TabPosition::Top` | — |
| `animated` | `bool` | `true` | — |
| `class` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |
| `on_change` | `Option<EventHandler<String>>` | `None` | — |


**Propriétés** — `TabPane`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `item_key` | `String` | `""` | — |
| `tab` | `String` | `""` | — |
| `disabled` | `bool` | `false` | — |
| `icon` | `Option<Element>` | `None` | — |
| `children` | `Element` | `(empty)` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## Accessibilité

- Les deux rôles sont la bonne partie de cette surface : la navigation porte `role="tablist"`, chaque `TabPane` apporte un `role="tab"` avec `data-key` et `aria-selected`, et son corps est un `role="tabpanel"` avec `aria-hidden` tant qu'il est inactif. Un lecteur d'écran obtient donc le patron même si l'état visuel n'est pas piloté par le conteneur.
- **Les noms manquent.** La tablist n'a pas d'`aria-label` et chaque onglet n'a ni `id` ni `aria-controls` ; le panneau n'a pas d'`aria-labelledby`. Aucun des deux côtés ne lie un onglet à son panneau, si bien que les technologies d'assistance ne peuvent pas relier les deux moitiés du patron, et une page à plusieurs bandes donne plusieurs `tablist` sans nom.
- **Désactivé n'est pas désactivé.** `disabled` écrit `aria-disabled` sur un `div[role="tab"]` ; il n'y a ni `disabled` natif, ni gestion de `tabindex`, ni gestionnaire, donc l'état est annoncé mais pas imposé.
- **Rien n'est opérable au clavier.** Des `div` portant un rôle n'ont aucune activation native ; il n'y a ni marche aux flèches, ni `tabindex` mobile, ni gestion du focus. La bande est inerte sauf si l'hôte ajoute du comportement, et un hôte ne peut pas l'ajouter sans un modèle de sélection qui fonctionne — ce que ce composant n'a pas.
- **Contenu dupliqué.** Parce que les mêmes enfants sont dessinés dans les deux régions, les panneaux sont présents deux fois dans le document quand le conteneur est utilisé comme prévu. Comptez les onglets et les panneaux dans le DOM avant de livrer une page bâtie dessus.

## Composants associés

- [HkTabs](./tabs.md) — la bande actuelle, côté Vue, et son miroir Rust `SegmentedTabs` pour la variante segmentée.
- [Menu (Rust)](./menu-rust.md) — le conteneur natif frère de la même famille : même époque, même dérive par rapport à son surnom Vue.
- [AdaptiveTabs](./adaptive-tabs.md) — la réponse actuelle pour une barre d'onglets qui doit garder ses options atteignables sur un écran étroit.
