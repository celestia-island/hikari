---
title: Élément d'action de menu
icon: square-mouse-pointer
component:
  layer: layer2
  group: menus-tabs
  order: 60
  vue: HkMenuActionItem
---

# MenuActionItem Élément d'action de menu

`HkMenuActionItem` est une ligne sélectionnable de menu : un `<button type="button" role="menuitem">` contenant une cellule d'icône de tête facultative, un libellé et un suffixe de queue facultatif. Il se rend comme un bouton nu sans enveloppe de liste propre, si bien qu'il fonctionne dans n'importe quel hôte de menu — un popover, un pied de tiroir, une liste de menu bâtie à la main — et tout attribut que vous y posez (une `class`, une `ref`, un `aria-*`) passe à l'élément bouton.

- Ses métriques ne sont pas les siennes : la ligne est un adoptant de la grammaire unifiée d'élément de menu de la bibliothèque (hauteur de ligne, cellule d'icône, voile au survol, face active, teinte danger, atténuation désactivée, anneau de focus en retrait), si bien qu'un menu bâti avec ces lignes s'aligne sur les options du sélecteur et les autres familles de lignes autour.
- Une suite de lignes sous une petite légende est une [MenuSection](./menu-section.md) ; la ligne avatar/nom au-dessus d'un menu d'utilisateur est un [MenuIdentityItem](./menu-identity-item.md). Les trois partagent une même marge intérieure pour qu'un menu se lise comme une seule liste.
- Une ligne de navigation qui peut être un `<a>` ou un groupe accordéon est un [NavItem](./nav-item.md), et une bande de navigation entière est une [NavSidebar](./nav-sidebar.md). Cette ligne est toujours un bouton, ne mène jamais nulle part elle-même et ne construit pas de menu — elle rapporte la pression et laisse le reste à son hôte.

## Importation

```tsx
import { HkMenuActionItem } from "@celestia-island/hikari";
```

Le composant est exporté comme `HkMenuActionItem` et comme l'alias court `HMenuActionItem`. Il n'y a pas de miroir Rust de cette ligne : le code de menu de la crate est `Menu`, `MenuPanel` et `MenuItem`, dont aucun n'est ce composant, donc cette page n'existe qu'en Vue.

`role="menuitem"` est posé sur chaque ligne sans condition, mais le composant ne construit aucun menu autour : pas de conteneur `role="menu"`, pas de `tabindex` mobile, pas de gestion des flèches. Cela appartient à l'hôte — le contrat clavier et lecteur d'écran d'un menu vient du conteneur, pas d'une seule ligne.

## Icônes, libellé et slot de suffixe

`icon` est un *nœud* de tête, pas un nom de registre : passez un élément de glyphe (par exemple `iconByName("Camera")`, ou un composant lucide que vous importez vous-même) et la ligne l'enveloppe dans la cellule d'icône fixe de 16 px de la grammaire. Toute taille de glyphe se centre donc dans une seule colonne, et les états de la ligne le teintent de l'encre propre à la ligne — en rouge sur une ligne danger. Le prop est typé lâchement (`Object`) à dessein, pour qu'un hôte bâti sur une autre copie de Vue que celle de hikari n'atteigne jamais d'erreurs d'identité de type VNode.

`label` est obligatoire et constitue le texte de la ligne ; la feuille de style le tronque avec des points de suspension plutôt que d'élargir la ligne. `suffix` est un slot rendu après le libellé — un compte, une indication de touche, une coche — et c'est votre contenu : le composant ne lui ajoute aucun style, donc donnez-lui une encre atténuée s'il doit se lire comme secondaire.

```hikari tsx
import { HkMenuActionItem, iconByName } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", width: "240px" };
const hint: CSSProperties = { color: "#8a929e", font: "inherit" };

export default {
  setup() {
    return () => (
      <div style={list}>
        <HkMenuActionItem label="Take a screenshot" icon={iconByName("Camera")} />
        <HkMenuActionItem label="Copy link" icon={iconByName("Copy")} />
        <HkMenuActionItem
          label="Rename"
          v-slots={{
            suffix: () => <span style={hint}>⇧R</span>,
          }}
        />
      </div>
    );
  },
};
```

## États : actif, danger, désactivé

La ligne possède trois props d'état, tous visuels :

- `active` marque la ligne courante — la face active de la grammaire : un voile primaire atténué, une bordure forte, un texte primaire et un libellé plus gras. C'est une face « vous êtes ici » pour une liste qui choisit une ligne ; ce n'est pas une bascule et la ligne ne peut pas se represser pour se désactiver.
- `danger` teinte la ligne pour les actions destructrices (déconnexion, suppression). Il écrit à la fois `data-danger` (l'accroche d'état de la grammaire — celle que les feuilles de style peignent réellement) et la classe héritée `hk-menu-action-item--danger` — le tsx l'émet encore, gardée seulement pour compatibilité, et aucune feuille de style ne la cible (déclaré dans l'en-tête de `HkMenuActionItem.scss`) —, et le voile au survol passe au rouge avec elle.
- `disabled` écrit l'attribut natif `disabled`, si bien que la ligne s'atténue à 45 %, ignore la pression et quitte l'ordre de tabulation.

Sans aucun des trois, la ligne est la face au repos. Au survol du pointeur, elle prend le voile primaire discret de la grammaire et une bordure moyenne — sauf si elle est active, ce qui l'emporte sur le survol, ou désactivée, ce qui la dispense entièrement du voile. Dans une feuille basse ou un corps de dialogue modal mobile, la même classe est enregistrée dans la grammaire de contexte de feuille, si bien que la ligne s'élargit à la géométrie tactile (hauteur minimale de 44 px, cellule d'icône de 20 px) sans requête média propre.

```hikari tsx
import { HkMenuActionItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", width: "240px" };

export default {
  setup() {
    return () => (
      <div style={list} role="menu" aria-label="Workspace">
        <HkMenuActionItem label="Overview" active />
        <HkMenuActionItem label="Connections" />
        <HkMenuActionItem label="Log out" danger />
        <HkMenuActionItem label="Delete workspace" danger disabled />
      </div>
    );
  },
};
```

## Interaction

Une pression émet un seul événement `click` portant le `MouseEvent` d'origine. Le composant ne garde aucun état et ne navigue nulle part, et une ligne désactivée n'émet jamais parce que le bouton natif avale la pression avant que le gestionnaire ne s'exécute.

Le comportement clavier est celui du bouton : la tabulation atteint la ligne (sauf si elle est désactivée), Entrée ou Espace la presse, et `:focus-visible` dessine l'anneau de focus de 2 px de la grammaire en retrait de 2 px pour qu'il reste dans la boîte de la ligne. Les touches de déplacement de menu — flèches, Début/Fin, saisie assistée — ne sont pas implémentées ici ; un hôte de menu qui en a besoin doit déplacer le focus entre les lignes lui-même.

```hikari tsx
import { HkMenuActionItem } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", width: "240px" };
const column: CSSProperties = { display: "grid", gap: "12px" };
const note: CSSProperties = { margin: "0", font: "inherit", color: "#5b6472" };

export default {
  setup() {
    const picked = ref("Copy link");

    return () => (
      <div style={column}>
        <div style={list} role="menu" aria-label="Row actions">
          {["Copy link", "Move to folder", "Archive"].map((label) => (
            <HkMenuActionItem
              key={label}
              label={label}
              active={picked.value === label}
              onClick={() => {
                picked.value = label;
              }}
            />
          ))}
        </div>
        <p style={note}>Last pressed: {picked.value}</p>
      </div>
    );
  },
};
```

La ligne ne se marque active que parce que l'hôte compare le libellé pressé au courant : presser ne bascule rien sur la ligne.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `icon` | `Object` | `undefined` | — |
| `label` | `String` | — | ✓ |
| `danger` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `active` | `Boolean` | `false` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `click` | `MouseEvent` |

<!-- api:end -->

## Accessibilité

- La ligne est un vrai `<button type="button">`, donc elle est focalisable, se presse avec Entrée ou Espace, et est annoncée comme bouton. Son nom accessible est le texte du libellé plus ce que contient le slot de suffixe — un compte lu après le libellé (« Share shift S ») est normal, un glyphe `aria-hidden` n'apporte rien.
- `role="menuitem"` promet un menu que le composant ne crée pas. Dans un conteneur `role="menu"`, un menuitem est censé s'atteindre aux flèches, le conteneur gérant le focus ; cette ligne laisse cela à l'hôte. Hors d'un tel conteneur, le rôle est quand même annoncé, si bien que la ligne se lit comme un élément de menu dans un groupe sans sémantique de menu — c'est pourquoi chaque exemple ici place les lignes dans une liste `role="menu"` nommée.
- `active` n'est que visuel. La ligne n'écrit ni `aria-current`, ni `aria-selected`, ni `aria-pressed`, si bien que les technologies d'assistance ne peuvent pas distinguer la ligne courante des autres ; quand cela compte, nommez l'état dans le libellé ou marquez la ligne côté hôte.
- `danger` est une couleur, pas un mot. L'intention destructrice n'atteint les technologies d'assistance que par le libellé, donc le libellé doit dire ce qui se passe (« Delete workspace », pas « Delete »).
- `disabled` utilise l'attribut natif, donc la ligne quitte l'ordre de tabulation et est annoncée comme indisponible. Une ligne désactivée est inatteignable plutôt qu'une erreur qu'on peut tenter.
- L'anneau de focus est dessiné à l'intérieur de la ligne (`outline-offset: -2px`), pour rester visible quand la ligne affleure un bord de panneau.

## Composants associés

- [MenuIdentityItem](./menu-identity-item.md) — la ligne avatar/nom au-dessus de ces lignes d'action, avec la même marge intérieure et aucune interaction propre.
- [MenuSection](./menu-section.md) — la suite légendée `role="group"` de lignes dans laquelle cette ligne vit habituellement.
- [NavItem](./nav-item.md) — la ligne de navigation, avec ses formes ancre et accordéon, quand une ligne doit mener quelque part ou déplier une sous-liste.
- [NavSidebar](./nav-sidebar.md) — une bande de lignes de navigation prête à l'emploi, quand la liste est une barre latérale d'application plutôt qu'un menu en popup.
