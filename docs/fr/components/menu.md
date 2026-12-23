---
title: Menu
icon: menu
component:
  layer: layer2
  group: menus-tabs
  order: 30
  vue: HkMenu
---

# Menu Menu

`HkMenu` est le menu en cascade de la bibliothèque : donnez-lui une entrée par action (et `children` sur celles qui se ramifient) et il rend un menu — un panneau ancré sur le bureau, une pile de feuilles basses sur mobile — un niveau à la fois, les niveaux profonds étant ancrés à la ligne qui les a ouverts. La présentation n'est pas propre à ce composant : chaque niveau se rend par `HkSelectPanel`, la même surface déroulante que les sélecteurs de la bibliothèque, si bien que la fermeture au clic extérieur, Échap, la pile z des popups et l'entrée de garde de retour par niveau sont partagées plutôt que réimplémentées.

- Son autre variante, `variant="sidebar"`, n'est pas du tout un popup : c'est une liste de navigation verticale en ligne avec des groupes repliables, pour un tiroir ou un rail de réglages qui n'a rien à ouvrir.
- Les lignes sont dessinées par ce composant ; la grammaire d'une ligne unique appartient à [MenuActionItem](./menu-action-item.md) (une ligne d'action), [MenuIdentityItem](./menu-identity-item.md) (une ligne d'en-tête de personne / d'espace de travail) et [MenuSection](./menu-section.md) (une suite légendée), et le conteneur simple dans lequel ces lignes vivent est [MenuPanel](./menu-panel.md).
- Le `Menu` de la crate Rust partage le nom de cette page et est un composant différent : voir [Menu (Rust)](./menu-rust.md).

## Importation

```tsx
import { HkMenu, type HkMenuItem } from "@celestia-island/hikari";
```

`HkMenu` n'existe qu'en Vue — la crate Rust n'en a pas de miroir (son `Menu` est un composant natif de la crate Rust, l'original d'avant le miroir). Le type public `HkMenuItem` est exporté à côté du composant.

## Éléments, cascade et ligne active

Un élément est `{ key, label, icon?, iconNoScale?, flag?, checked?, disabled?, danger?, badge?, children? }`. `icon` est un **composant**, pas un nom (passez le glyphe importé, par exemple `Settings`), dessiné à 16 px dans la cellule d'icône de la ligne ; `iconNoScale` marque un glyphe dont la taille porte du sens (un point d'état) pour que la bascule rail de la barre latérale le transporte sans l'interpoler. `badge` est une pastille de compte alignée à droite et seule la variante barre latérale la rend. Un élément à `children` non vide est une branche, pas une action.

`open` est obligatoire et contrôlé : le menu rend l'arbre de panneaux tant qu'il est vrai et reste monté pendant une fenêtre de sortie (320 ms) après son passage à faux, pour que les panneaux puissent animer leur fermeture. Une fermeture — un clic extérieur, Échap, la sélection d'une feuille — émet `update:open` avec `false` ; c'est l'hôte qui réécrit la valeur. Une pression sur une feuille émet aussi `select` avec la clé de l'élément et l'élément lui-même.

`checked` fait entrer un niveau dans la colonne de coche de tête : `checked: true` dessine la marque, un élément `false` dessine un substitut vide pour que les libellés restent alignés, et `"auto"` ne réserve la colonne que si un élément de ce niveau pose `checked` du tout. Un menu d'actions ordinaire n'affiche donc aucune colonne de coche.

`activeKey` (variante barre latérale) marque la ligne courante ; les groupes qui la contiennent s'ouvrent d'eux-mêmes au montage, pour qu'une barre latérale fraîche montre où vous êtes.

```hikari tsx
import { HkMenu } from "@celestia-island/hikari";
import { Check, Globe, Settings, Trash2 } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "260px" };
const open = ref(true);
const items = [
  { key: "theme", label: "Theme", icon: Settings },
  {
    key: "language",
    label: "Language",
    icon: Globe,
    children: [
      { key: "en", label: "English", checked: true },
      { key: "zh", label: "简体中文", checked: false },
    ],
  },
  { key: "delete", label: "Delete workspace", icon: Trash2, danger: true },
];

export default () => (
  <div style={frame}>
    <HkMenu
      variant="sidebar"
      open={open.value}
      onUpdate:open={(value: boolean) => { open.value = value; }}
      title="Workspace"
      activeKey="theme"
      items={items}
    />
  </div>
);
```

La variante barre latérale est la partie de `HkMenu` qui se rend sans surface ancrée, et c'est donc elle que montre l'aperçu. Un élément avec `checked` posé rend la cellule de coche (le glyphe `Check` ci-dessus est la même marque) ; les deux valeurs de `checked` dessinent la colonne.

## Ancrage, placement et plafond du panneau

La variante popup n'est jamais rendue en ligne : `HkMenu` rend des `HkSelectPanel`, et chacun se téléporte dans le corps du document. Cela a trois conséquences :

- **l'hôte doit fournir une ancre.** `anchorRef` est un objet `{ getBoundingClientRect(), contains() }` — de vrais éléments conviennent, et une ancre synthétique aussi. Avec `null`, le panneau n'a aucun côté placé auquel s'accrocher et n'est que borné à la fenêtre, donc passez une ancre chaque fois que le menu pend à un déclencheur.
- `placement` choisit le côté de base (`bottom-start` par défaut, plus les autres côtés `*-start`) et `offset` l'écart (6 px par défaut) ; `autoFlip` (`true` par défaut) déplace un panneau dont le côté placé ne peut pas l'accueillir vers le côté vertical opposé, et `matchAnchorWidth` fait prendre au panneau la largeur de l'ancre.
- `maxHeight` plafonne **les panneaux de bureau de chaque niveau** (une longueur CSS comme `min(18rem, 45dvh)`) ; les feuilles mobiles l'ignorent parce qu'une feuille épouse son contenu jusqu'au plafond de 80 % de la fenêtre de la famille. `aboveChrome` téléporte les panneaux à la racine haute pour qu'un menu dont le déclencheur vit sur une bande de légende de fenêtre se peigne au-dessus de la bande au lieu d'en dessous.

Parce que le panneau est téléporté, un exemple de la variante popup ne montre **rien dans sa propre boîte** : la carte capture son propre sous-arbre, et les panneaux n'y sont pas — sur le site de documentation, ils se peignent par-dessus la page. Les exemples de cette page restent sur la variante barre latérale, qui rend en ligne, et exercent le même modèle d'éléments.

```hikari tsx
import { HkMenu } from "@celestia-island/hikari";
import { Cog, Palette, User } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "240px" };

export default () => {
  const open = ref(false);
  return (
    <div style={frame}>
      <HkMenu
        variant="sidebar"
        open={open.value}
        defaultExpandGroups
        collapsed={false}
        items={[
          { key: "account", label: "Account", icon: User },
          {
            key: "prefs",
            label: "Preferences",
            icon: Palette,
            children: [
              { key: "appearance", label: "Appearance", icon: Cog },
              { key: "shortcuts", label: "Keyboard shortcuts", badge: "12" },
            ],
          },
          { key: "disabled", label: "Not available yet", disabled: true },
        ]}
        activeKey="account"
        onSelect={(key: string) => { void key; }}
      />
    </div>
  );
};
```

`defaultExpandGroups` transforme l'accordéon en table des matières — chaque groupe démarre ouvert et seule une action de repli par l'utilisateur en ferme un. `collapsed` bascule la barre latérale en mode rail d'icônes : les lignes deviennent des boutons à icône centrés dont le libellé vit dans une infobulle, les pastilles dégénèrent en point d'angle, et l'en-tête d'un groupe devient une ligne à caret qui ouvre encore ses enfants récursivement. Une feuille sans icône retombe sur le premier caractère de son libellé, pour qu'aucune destination ne disparaisse derrière un glyphe manquant.

## Slots : en-tête, en-tête épinglé et avant-élément

Le niveau racine prend trois slots.

- `header` est une bande défilante **au-dessus** des lignes, dans la région de défilement du panneau — la place d'un libellé de section ou d'une carte d'identité.
- `pinnedHeader` est de l'habillage qui ne doit pas défiler : transmettez-y un champ de recherche à filtrage en direct et la liste défile dessous au lieu de l'emmener avec elle.
- `before-item` est à portée (`{ key }`) et est appelé juste avant **chaque ligne racine** ; ses nœuds sont insérés comme prédécesseurs immédiats de cette ligne, sans enveloppe ni séparateur, donc c'est l'hôte qui fournit le balisage de la ligne. Il existe pour la ligne isolée qui doit se placer directement au-dessus d'une autre — une action de compte au-dessus de « Log out ». Il est inerte dans les niveaux de cascade, dans les sous-feuilles mobiles et quand un slot par défaut remplace le modèle d'éléments.

Les niveaux de cascade et les sous-feuilles mobiles ne portent ni `header` ni `pinnedHeader`.

```hikari tsx
import { HkMenu } from "@celestia-island/hikari";
import { LogOut, Settings, Wallet } from "lucide-vue-next";
import { h, ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "260px" };

export default () => {
  const open = ref(false);
  return (
    <div style={frame}>
      <HkMenu
        variant="sidebar"
        open={open.value}
        title="Account"
        activeKey="billing"
        items={[
          { key: "settings", label: "Settings", icon: Settings },
          { key: "billing", label: "Billing", icon: Wallet },
          { key: "logout", label: "Log out", icon: LogOut, danger: true },
        ]}
      >
        {{
          header: () => h("p", { style: { margin: "0", fontSize: "12px" } }, "Rendered above the rows."),
        }}
      </HkMenu>
    </div>
  );
};
```

La variante barre latérale lit le même slot `header` — sa propre bande au-dessus des lignes, avec la même classe d'enveloppe — pour qu'un menu de compte garde une seule grammaire, qu'il surgisse sur le bureau ou repose dans un tiroir. **`pinnedHeader` et `before-item` appartiennent au niveau racine de la variante popup uniquement** ; la barre latérale les ignore.

## Comportements que la machinerie de panneau vous offre

Plusieurs comportements découlent du rendu par `HkSelectPanel` plutôt que de quoi que fasse `HkMenu` lui-même :

- **Cascade de bureau.** Une pression sur une branche ouvre (ou bascule vers) un panneau imbriqué ancré à cette ligne — à sa droite, en se retournant à gauche quand la fenêtre manque. Survoler une branche sœur bascule le sous-menu ouvert vers elle ; survoler une ligne d'un niveau replie tout ce qui est plus profond. Les pressions sur une feuille émettent `select` et ferment le menu.
- **Feuilles mobiles.** Sous le point de rupture de 768 px à l'échelle de la bibliothèque, chaque niveau, racine comprise, s'amarre en sa propre feuille basse avec un voile, une poignée et le titre du panneau. Chaque niveau possède une entrée de garde de retour, si bien que le geste retour du système ferme exactement un niveau.
- **Les clics extérieurs sont attribués par profondeur.** Un écouteur en phase de capture enregistre le niveau de menu le plus profond où un clic a atterri, et la demande de fermeture d'un panneau est ignorée tant que le clic appartient clairement à un panneau plus profond — les panneaux sont des frères téléportés, pas du DOM imbriqué, donc les moins profonds se démonteraient sinon sous le plus profond.
- **Une pression sur une feuille annule le retour en arrière de la garde** avant de fermer, parce qu'une navigation asynchrone ne doit pas être renvoyée en arrière par le `history.go(-n)` différé.

`mobileBreakpoint` est conservé pour la compatibilité de l'API et ne décide plus de rien — la surface de panneau partagée possède cette décision. `title` nomme l'en-tête de la feuille et le nom accessible du panneau ; `collapsed`, `defaultExpandGroups` et `activeKey` ne concernent que la barre latérale.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `variant` | <code>String as PropType&lt;"popup" &#124; "sidebar"&gt;</code> | `"popup"` | — |
| `activeKey` | `String` | `undefined` | — |
| `title` | `String` | `""` | — |
| `items` | `Array as PropType<HkMenuItem[]>` | — | ✓ |
| `open` | `Boolean` | — | ✓ |
| `anchorRef` | <code>Object as PropType&lt;PanelAnchor &#124; null&gt;</code> | `null` | — |
| `placement` | <code>String as PropType&lt; "bottom-start" &#124; "bottom-end" &#124; "top-start" &#124; "top-end" &#124; "right-start" &#124; "left-start" &gt;</code> | `"bottom-start"` | — |
| `mobileBreakpoint` | `Number` | `768` | — |
| `branchMode` | <code>String as PropType&lt;"fold" &#124; "cascade"&gt;</code> | `"fold"` | — |
| `offset` | `Number` | `6` | — |
| `selectMode` | <code>[String, Boolean] as PropType&lt;"auto" &#124; boolean&gt;</code> | `"auto"` | — |
| `matchAnchorWidth` | `Boolean` | `false` | — |
| `maxHeight` | `String` | `undefined` | — |
| `autoFlip` | `Boolean` | `true` | — |
| `defaultExpandGroups` | `Boolean` | `false` | — |
| `collapsed` | `Boolean` | `false` | — |
| `aboveChrome` | `Boolean` | `false` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:open` | — |
| `select` | — |

<!-- api:end -->

## Accessibilité

- Les niveaux de la variante popup sont des `HkSelectPanel` : la racine prend `title` comme nom accessible, un niveau de cascade prend le nom de la ligne de branche qui l'a ouvert, et une feuille mobile prend le libellé de la ligne comme en-tête. Sans `title`, le panneau de bureau est sans nom.
- `HkMenu` rend ses lignes comme de simples boutons (`button.hk-menu-row`) dans ce panneau — pas comme une structure `role="menu"` / `role="menuitem"`. Le panneau fournit la sémantique du conteneur (un dialogue sur les feuilles mobiles, avec le titre comme nom) mais aucune navigation au clavier de menu, donc ne promettez pas un comportement de touche Menu : les lignes s'atteignent à la tabulation.
- La variante barre latérale est un `<nav>` nommé par `title` (avec le littéral « menu » en repli). Ses lignes sont des boutons, et ses bascules de groupe sont des boutons portant `aria-expanded` et `aria-haspopup="true"` — l'état ouvert/fermé est annoncé, et le repli est une transition de hauteur qui respecte le mouvement réduit et le commutateur global d'animation.
- En mode rail, chaque ligne prend son libellé (plus le compte de la pastille) comme `aria-label` par une infobulle, et la ligne active porte aussi `aria-current="page"`, pour qu'une colonne d'icônes seules reste lisible.
- `checked` sur une ligne de barre latérale dessine une cellule de coche `aria-hidden` ; l'état n'est pas énoncé dans le nom accessible de la ligne, donc associez une coche visuelle à une formulation dans le libellé quand l'état compte.
- Une ligne `disabled` est un bouton nativement désactivé ; `danger` n'est que de la couleur, donc une ligne destructrice a besoin d'une formulation qui le dit.

## Composants associés

- [Menu (Rust)](./menu-rust.md) — le `Menu` / `MenuItem` / `SubMenu` Rust : même nom, un composant différent, non miré.
- [MenuPanel](./menu-panel.md) — le conteneur de menu simple que les deux langages livrent, pour un menu toujours ouvert.
- [MenuActionItem](./menu-action-item.md), [MenuIdentityItem](./menu-identity-item.md), [MenuSection](./menu-section.md) — les lignes et la suite légendée dont la grammaire de ce menu est faite.
- [NavSidebar](./nav-sidebar.md) et [NavItem](./nav-item.md) — la bande et la ligne de navigation, quand la liste est faite de routes plutôt que d'actions.
