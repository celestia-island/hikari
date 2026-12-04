---
title: AdaptiveTabs Onglets adaptatifs
icon: unfold-vertical
component:
  layer: layer2
  group: menus-tabs
  order: 90
  vue: HkAdaptiveTabs
---

# AdaptiveTabs Onglets adaptatifs

`HkAdaptiveTabs` est une seule liste d'onglets à deux rendus. Sur une fenêtre large, c'est *bien* une bande d'onglets : le groupe de pastilles canonique avec un indicateur glissant, la navigation aux flèches et les slots d'icône par clé. Sous 768 px, la même liste se replie en un déclencheur façon sélecteur montrant l'icône, le libellé et un caret de l'onglet actif, dont le panneau liste les options en lignes — et sur un téléphone, ce panneau monte comme une feuille basse.

- Le contrat de valeur ne change jamais de forme : `modelValue` plus `update:modelValue` pilotent les deux formes, si bien qu'un lien profond `?tab=` ou une valeur liée à un magasin continue de fonctionner à travers le point de rupture.
- Recourez-y pour le groupe de boutons qu'un habillage de page ancre au slot central de l'en-tête ou du pied, là où une bande de dix onglets comprimée sur un téléphone gaspillerait mal l'espace. Une bande qui doit rester une bande, avec son comportement de défilement et ses actions de fin, c'est `HkTabs` lui-même ; un champ déroulant ordinaire est `HkSelect`.
- Il compose, il ne réimplémente pas : la branche large est `HkTabs`, la branche étroite est `HkButton` plus `HkSelectPanel`, et ce composant ne possède que la branche et les lignes d'options.

## Importation

```tsx
import { HkAdaptiveTabs } from "@celestia-island/hikari";
```

Le composant est exporté comme `HkAdaptiveTabs` et comme l'alias court `HAdaptiveTabs`. Cette page n'existe qu'en Vue : il n'y a pas de miroir Rust, et la surface d'onglets de la crate est `SegmentedTabs`, qui ne mire que la bande `HkTabs` de bureau — elle n'a ni point de rupture, ni déclencheur, ni feuille.

`tabs` est un tableau de `TabItem` (`{ key, label, icon?, badge?, disabled? }`, le même type que prend `HkTabs`). Les clés dupliquées sont écartées (la première gagne) au lieu de rendre des lignes dupliquées, et `ariaLabel` comme une pastille sans `label` accessible déclenchent un avertissement en console réservé au développement — les lignes de feuille et la bande partagent ces règles.

Les exemples sont écrits comme exports par défaut de bloc (`export default { setup() { return () => … } }`) parce qu'ils détiennent une `ref` ; un exemple sans état s'écrit comme fonction fléchée. L'une ou l'autre forme satisfait le contrat de module de la coquille de documentation.

## Une liste, deux branches

La branche est `useBreakpoint().isMobile`, c'est-à-dire la largeur de fenêtre sous 768 px — le même seuil que la famille de feuilles de la bibliothèque, si bien que la forme étroite arrive exactement quand les feuilles le feraient. Rien de la valeur, des icônes ni des pastilles ne diffère entre les branches :

- la branche large rend `<HkTabs>` avec `variant`, `block`, `renderPanels` et `ariaLabel` transmis, et chaque slot qui lui est passé — y compris les slots d'icône par clé `icon-<key>` ;
- la branche étroite rend un `HkButton` (ghost, petit) portant l'icône de l'onglet actif, son libellé, et un caret `ChevronDown` qui tourne quand le sélecteur est ouvert ; le bouton est `aria-haspopup="dialog"` avec un `aria-expanded` suivant l'état ouvert ;
- les lignes de la branche étroite sont des boutons avec `data-checked` sur l'option courante et `disabled` sur un onglet désactivé ; presser l'une ferme le sélecteur et émet `update:modelValue` sauf si l'onglet est désactivé ou déjà courant.

`variant` est le mode de travail de la branche large — `pill` (par défaut, sémantique `tablist` / `tab` / `aria-selected`) ou `segmented` (`radiogroup` / `radio` / `aria-checked`). La branche étroite l'ignore : une bande repliée est un sélecteur dans les deux cas.

```hikari tsx
import { HkAdaptiveTabs, iconByName, type TabItem } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const tabs: TabItem[] = [
  { key: "overview", label: "Overview", icon: iconByName("LayoutDashboard") },
  { key: "members", label: "Members", icon: iconByName("User") },
  { key: "billing", label: "Billing", icon: iconByName("CreditCard") },
];

const frame: CSSProperties = { width: "420px" };

export default {
  setup() {
    const tab = ref("members");

    return () => (
      <div style={frame}>
        <HkAdaptiveTabs
          modelValue={tab.value}
          onUpdate:modelValue={(value: string) => {
            tab.value = value;
          }}
          tabs={tabs}
          ariaLabel="Account section"
        />
      </div>
    );
  },
};
```

## Icônes et pastilles sur les deux formes

Le glyphe d'un onglet vient du slot `icon-<key>` quand vous en fournissez un, et de `TabItem.icon` sinon — la même préséance dans les deux branches, si bien qu'un onglet ne perd jamais son icône quand la liste se replie. Le slot nommé l'emporte sur le vnode de l'entrée, ce qui permet à un hôte d'échanger un glyphe sans reconstruire le tableau.

Un `TabItem.badge` repose sur [CornerBadge](./corner-badge.md) dans les deux branches : à côté du libellé sur la bande large, à côté du libellé de ligne dans le sélecteur. Le composant applique les règles propres à la bande aux lignes pour que les deux formes ne puissent pas diverger — un compte de zéro se rend encore (`showZero` : un compte d'onglet est une information de présence, pas du bruit de notification), le décalage par défaut suit le placement (les marques latérales affleurent, les marques d'angle gardent un dégagement de 4 px), et un onglet sans libellé n'obtient pas de pastille, parce qu'une pastille s'ancre à un libellé. Passez toujours `badge.label` (un nom accessible comme « 3 active »), sinon la marque est une décoration `aria-hidden` et le compte n'est annoncé nulle part.

```hikari tsx
import { HkAdaptiveTabs, iconByName, type TabItem } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const tabs: TabItem[] = [
  {
    key: "inbox",
    label: "Inbox",
    icon: iconByName("MessageSquare"),
    badge: { count: 12, label: "12 unread" },
  },
  {
    key: "drafts",
    label: "Drafts",
    icon: iconByName("FileCode"),
    badge: { count: 0, label: "No drafts" },
  },
  { key: "sent", label: "Sent", icon: iconByName("Send") },
  { key: "archive", label: "Archive", icon: iconByName("FileArchive"), disabled: true },
];

const frame: CSSProperties = { width: "420px" };

export default {
  setup() {
    const tab = ref("inbox");

    return () => (
      <div style={frame}>
        <HkAdaptiveTabs
          modelValue={tab.value}
          onUpdate:modelValue={(value: string) => {
            tab.value = value;
          }}
          tabs={tabs}
          ariaLabel="Mailbox"
        />
      </div>
    );
  },
};
```

## Choisir une variante, et les props délibérément absents

`block` fait remplir sa rangée à la bande large (la disposition de ligne de formulaire), `placement` décide où s'ouvre le panneau étroit par rapport au déclencheur — `bottom-start` par défaut (ouverture vers le bas), `bottom-center`, `bottom-end`, ou le miroir `top-*` pour un déclencheur épinglé au bas de la fenêtre d'affichage, comme un groupe en pied de page. Le panneau se retourne automatiquement quand le côté choisi ne peut pas l'accueillir.

`renderPanels` vaut `false` ici par défaut, et non le `true` de `HkTabs` : ce composant rend des déclencheurs, et les slots de panneau ne sont pas gérés ici — passez `true` seulement quand l'hôte fournit les slots de panneau pour la branche large. Les contrôles de surface propres à `HkTabs` ne sont pas transmis du tout : `disabled` (la bande entière), `scrollable`, `scrollbar`, `startAction` / `endAction` et `mergeKeys`. Un groupe d'habillage de page ne se désactive pas en bloc et ne porte pas de décorations de bande ; si vous avez besoin de celles-ci, c'est `HkTabs` directement que vous voulez.

```hikari tsx
import { HkAdaptiveTabs, type TabItem } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const tabs: TabItem[] = [
  { key: "day", label: "Day" },
  { key: "week", label: "Week" },
  { key: "month", label: "Month" },
];

const column: CSSProperties = { display: "grid", gap: "16px", width: "420px" };
const caption: CSSProperties = { margin: "0", font: "inherit", color: "#5b6472" };
const footer: CSSProperties = {
  position: "relative",
  height: "160px",
  padding: "8px",
  border: "1px dashed #c3cad4",
  borderRadius: "8px",
};

export default {
  setup() {
    const range = ref("week");

    return () => (
      <div style={column}>
        <HkAdaptiveTabs
          modelValue={range.value}
          onUpdate:modelValue={(value: string) => {
            range.value = value;
          }}
          tabs={tabs}
          variant="segmented"
          block
          ariaLabel="Range"
        />
        <p style={caption}>Current range: {range.value}</p>
        <div style={footer}>
          <HkAdaptiveTabs
            modelValue={range.value}
            onUpdate:modelValue={(value: string) => {
              range.value = value;
            }}
            tabs={tabs}
            placement="top-center"
            ariaLabel="Range, from the footer"
          />
        </div>
      </div>
    );
  },
};
```

## Sous le point de rupture

La branche étroite est tout l'intérêt du composant, et une image fixe sur une fenêtre de bureau ne peut pas la montrer : la branche est lue depuis `window.innerWidth`, donc la forme ne change que quand la fenêtre est réellement étroite. Redimensionnez sous 768 px et la bande se replie en déclencheur ; pressez-le et la liste d'options s'ouvre en feuille.

Deux détails rendent la bascule sûre. Franchir le point de rupture dans un sens ou dans l'autre **réinitialise le drapeau d'ouverture**, parce que l'échange de branche démonte le panneau dans l'ancienne forme ; et le décalage de la marque de pastille est recalculé pour la nouvelle branche — la valeur `modelValue` reste la même à travers la bascule.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `modelValue` | `String` | — | ✓ |
| `tabs` | `Array as PropType<TabItem[]>` | — | ✓ |
| `variant` | <code>String as PropType&lt;"pill" &#124; "segmented"&gt;</code> | `"pill"` | — |
| `block` | `Boolean` | `false` | — |
| `renderPanels` | `Boolean` | `false` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `placement` | `String as PropType<SelectPanelPlacement>` | `"bottom-start"` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:modelValue` | `string` |

<!-- api:end -->

## Accessibilité

- `ariaLabel` nomme les trois surfaces de la branche étroite d'un coup — le bouton déclencheur, le titre d'en-tête de la feuille, et (par la branche large `HkTabs`) la bande elle-même. L'omettre déclenche un avertissement de développement, et le déclencheur comme la feuille seraient sans nom.
- La branche large garde la sémantique de `HkTabs` : `role="tablist"` avec `role="tab"` et `aria-selected` en mode `pill`, `role="radiogroup"` avec `role="radio"` et `aria-checked` en mode `segmented`.
- Le déclencheur étroit est un bouton avec `aria-haspopup="dialog"` et un `aria-expanded` vivant, si bien que l'état ouvert est annoncé même si la rotation du caret ne l'est pas ; le caret lui-même est un glyphe `aria-hidden`.
- Les lignes étroites sont des boutons, pas des éléments `role="option"` : la courante porte `data-checked` (une accroche de classe), pas `aria-checked`. Le sélecteur est un dialogue de boutons plutôt qu'une liste, si bien que l'option courante est annoncée par sa position et son libellé, pas par un état sélectionné — gardez des libellés assez distincts pour être discernables.
- Une pastille sans `label` est `aria-hidden`, et un avertissement de développement se déclenche : le compte existerait visuellement et nulle part dans l'arbre d'accessibilité. Passez `badge.label` avec le compte intégré (« 12 unread »).
- Les clés dupliquées sont écartées en silence en production (un avertissement de développement les nomme) ; les écarter est plus sûr que de rendre deux lignes partageant une identité.

## Composants associés

- [CornerBadge](./corner-badge.md) — la marque de compte sur laquelle repose un `TabItem.badge` dans les deux formes.
- [NavSidebar](./nav-sidebar.md) — la bande de navigation prête à l'emploi, quand le commutateur sélectionne une page plutôt qu'un onglet.
- [NavItem](./nav-item.md) — la ligne de navigation unique, quand le commutateur est une destination de barre latérale.
- `HkTabs` — la bande que ce composant enveloppe sur les fenêtres larges, avec les options de défilement et de décoration qu'il ne transmet délibérément pas.
- `HkSelect` — le champ déroulant ordinaire, quand il n'y a aucune bande d'onglets à replier.
