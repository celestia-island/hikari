---
title: Onglets
icon: panel-top
component:
  layer: layer2
  group: menus-tabs
  order: 10
  vue: HkTabs
  rust: SegmentedTabs
---

# Tabs Onglets

`HkTabs` est la seule bande de pastilles de la bibliothèque, et elle fonctionne dans deux modes. `variant="pill"` (par défaut) est une bande d'onglets : sémantique `tablist` / `tab` / `aria-selected`, un panneau facultatif sous la bande, un indicateur glissant et une navigation complète aux flèches dans une bande à choix unique. `variant="segmented"` est le même habillage utilisé comme sélecteur d'options mutuellement exclusives — `radiogroup` / `radio` / `aria-checked`, aucun panneau, et l'extra `block` qui laisse la bande remplir sa rangée.

- Recourez à `pill` quand les options sont des pairs d'une même zone de contenu et qu'exactement une zone est à l'écran ; recourez à `segmented` quand le choix est une valeur de formulaire (un filtre, une unité, une densité) et que rien n'est révélé en dessous.
- La forme Rust, `SegmentedTabs`, ne reflète **que la variante segmentée** — c'est un sous-ensemble de rendu, pas une seconde implémentation de la bande à pastilles. La différence fait l'objet de la seconde section ci-dessous.
- Le `Tabs` Rust déprécié partage le nom de cette page et est un composant tout différent : voir [Tabs (Rust)](./tabs-rust.md). Une bande qui se replie en une rangée sur les écrans étroits est [AdaptiveTabs](./adaptive-tabs.md).

## Importation

```tsx
import { HkTabs, type TabItem, type TabsEndAction, type TabsTriggerAction } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SegmentedTabs, SegmentedTabOption
use hikari_components::prelude::*; // SegmentedTabsProps, rsx!, VNode
```

La forme Rust est une fonction ordinaire, `SegmentedTabs(SegmentedTabsProps { … })` ; le tableau `tabs` de Vue y est `items` (un `Vec<SegmentedTabOption>` de `key` / `label` / `attrs` / `disabled`) et `modelValue` est `active_key`. Dans `rsx!`, chaque prop peut être omise : `active_key` vaut `""` par défaut (ce qui ne correspond à aucune option) et `aria_label` / `class` la chaîne vide.

## Options, sélection et les deux modes

Une option est `{ key, label }` plus une décoration facultative : `icon` (un vnode avant le libellé), `badge` (une marque de compte, décrite plus bas), `disabled`, `span` (bandes en blocs seulement), `actions` (boutons révélés au survol attachés à l'option) et `contextMenu` (une liaison clic droit / appui long).

Les clés doivent être uniques et ne doivent pas valoir `$indicator` ni `$merged`. `HkTabs` garde la première occurrence d'une clé dupliquée et écarte les autres, ce qui garde chaque fonctionnalité dérivée d'un index — indicateur, parcours clavier, suites fusionnées — cohérente avec une seule liste d'options.

La sélection est contrôlée par `modelValue` : une pression émet `update:modelValue` avec la clé pressée, et le composant ne change jamais la sélection lui-même, donc c'est l'hôte qui réécrit la valeur. Presser de nouveau l'option déjà active n'émet rien (sauf si cette option porte `actions` — voir « Actions attachées »). `variant="pill"` rend les panneaux, `variant="segmented"` ne le fait jamais, quoi que dise `renderPanels`.

```hikari tsx
import { HkTabs } from "@celestia-island/hikari";
import { Layers, Code2 } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px", width: "420px" };
const mode = ref("pill");
const picking = ref("comfortable");
const views = [
  { key: "preview", label: "Preview", icon: <Layers size={16} /> },
  { key: "source", label: "Source", icon: <Code2 size={16} /> },
];
const densities = [
  { key: "compact", label: "Compact" },
  { key: "comfortable", label: "Comfortable" },
  { key: "spacious", label: "Spacious" },
];

export default () => {
  return (
    <div style={frame}>
      <HkTabs
        tabs={views}
        modelValue={mode.value}
        onUpdate:modelValue={(value: string) => { mode.value = value; }}
      >
        {{
          preview: () => <p>The preview panel.</p>,
          source: () => <pre>The source panel.</pre>,
        }}
      </HkTabs>
      <HkTabs
        variant="segmented"
        block
        ariaLabel="Row density"
        tabs={densities}
        modelValue={picking.value}
        onUpdate:modelValue={(value: string) => { picking.value = value; }}
      />
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:420px",
        SegmentedTabs {
            items: vec![
                SegmentedTabOption { key: "preview".to_string(), label: "Preview".to_string(), ..Default::default() },
                SegmentedTabOption { key: "source".to_string(), label: "Source".to_string(), ..Default::default() },
            ],
            active_key: "preview".to_string(),
        }
        SegmentedTabs {
            items: vec![
                SegmentedTabOption { key: "compact".to_string(), label: "Compact".to_string(), ..Default::default() },
                SegmentedTabOption { key: "comfortable".to_string(), label: "Comfortable".to_string(), ..Default::default() },
                SegmentedTabOption { key: "spacious".to_string(), label: "Spacious".to_string(), ..Default::default() },
            ],
            active_key: "comfortable".to_string(),
            aria_label: "Row density".to_string(),
        }
    }
}
```

Les deux formes ci-dessus ne sont **pas** deux rendus de la même chose. Le côté Vue dessine la zone de panneau (`renderPanels` est actif par défaut) et le côté Rust ne dessine que la bande, donc l'aperçu Rust de la première carte montre une bande segmentée là où l'aperçu TSX montre une bande plus son panneau.

## Le sous-ensemble Rust, et ce qu'il laisse à l'hôte

`SegmentedTabs` émet exactement le DOM que `HkTabs` rend en mode segmenté **avant sa passe de mesure** : racine `.hk-tabs[data-variant="segmented"]` (plus le littéral `data-tauri-drag-region="false"` que le rendu Vue appose), une piste `.hk-tabs-list[role="radiogroup"]`, son nœud d'indicateur glissant (sans `data-ready`, donc la feuille le garde transparent jusqu'à ce qu'un moteur d'exécution le mesure), et des déclencheurs `role="radio"` portant `aria-checked`, `data-active`, `data-key` et le tabindex mobile.

Ce qu'il ne porte **pas**, à dessein :

- **aucune variante pastille.** Il n'y a pas de forme Rust de la sémantique `tablist` / `tabpanel`, de `renderPanels`, des slots de panneau ni de la cellule `mergeKeys` / `#merged`. Une page Rust qui a besoin d'une bande d'onglets avec panneaux construit la révélation elle-même, ou utilise le composant Vue.
- **aucun contrôle au niveau de la bande.** `disabled` (le drapeau de bande entière), `block` (répartition `data-block` / unité de slot), `startAction` / `endAction`, `scrollable`, `scrollbar` et, par option, `icon` / `badge` / `span` / `actions` / `contextMenu` n'ont pas de pendant. Une option désactivée s'exprime par option (`SegmentedTabOption::disabled`), ce que le miroir honore.
- **aucun clavier.** La bande Vue possède les flèches, Début et Fin parce que les boutons `role="radio"` n'ont aucun comportement natif ; le nœud statique ne livre rien de tout cela. Le **contrat de tabindex** est miré, en revanche : l'option active ne porte pas de `tabindex` (elle rejoint la séquence de tabulation de la page) et tout autre déclencheur vaut `-1`, si bien que le groupe est une seule étape de tabulation dont les flèches sont à implémenter par l'hôte.

**La sélection contrôlée EST transportée.** Chaque déclencheur lie `on_change` — le siège du `update:modelValue` de Vue. Activer une option navigable (non désactivée) publie sa `key`, et `active_key` appartient à l'hôte : réécrivez-la pour déplacer la sélection. Re-presser l'option active ne publie rien (Vue supprime inconditionnellement l'émission d'une nouvelle pression ; ce miroir fait de même : une réécriture contrôlée de la même valeur est inoffensive mais inutile). Les options désactivées ne publient rien, et sans gestionnaire lié le nœud se rend exactement comme avant.

Les attributs transmis sont la soupape d'échappement pour ce dernier point : `SegmentedTabOption::attrs` écrit des couples `("name", "value")` sur ce déclencheur tel quel, **après** les attributs du miroir, pour qu'une accroche `data-pane`, `aria-controls` ou `hx-*` de l'hôte ne puisse jamais être écrasée en silence.

**[D]** Un écart de comportement dans le contrat de tabindex : quand `active_key` ne correspond à aucune option **navigable** (aucune correspondance, ou la correspondante est désactivée), Vue marque le premier déclencheur navigable comme étape de tabulation, et le miroir aussi — le radiogroup ne devient jamais inatteignable au clavier simplement parce que la sélection est périmée.

```hikari tsx
import { HkTabs } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "320px" };
const base = [
  { key: "day", label: "Day" },
  { key: "week", label: "Week" },
  { key: "month", label: "Month", disabled: true },
];

export default () => (
  <div style={frame}>
    <HkTabs variant="segmented" block tabs={base} modelValue="week" ariaLabel="Range" />
    <HkTabs variant="segmented" block tabs={base} modelValue="stale-key" ariaLabel="Range, stale value" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:320px",
        SegmentedTabs {
            items: vec![
                SegmentedTabOption { key: "day".to_string(), label: "Day".to_string(), ..Default::default() },
                SegmentedTabOption { key: "week".to_string(), label: "Week".to_string(), ..Default::default() },
                SegmentedTabOption { key: "month".to_string(), label: "Month".to_string(), disabled: true, ..Default::default() },
            ],
            active_key: "week".to_string(),
            aria_label: "Range".to_string(),
        }
        SegmentedTabs {
            items: vec![
                SegmentedTabOption { key: "day".to_string(), label: "Day".to_string(), ..Default::default() },
                SegmentedTabOption { key: "week".to_string(), label: "Week".to_string(), ..Default::default() },
                SegmentedTabOption { key: "month".to_string(), label: "Month".to_string(), disabled: true, ..Default::default() },
            ],
            active_key: "stale-key".to_string(),
            aria_label: "Range, stale value".to_string(),
        }
    }
}
```

`block` n'existe qu'en Vue : la bande TSX remplit le cadre de 320 px, tandis que la bande Rust se dimensionne sur le contenu dans le même cadre. La seconde bande à valeur périmée est identique dans les deux formes — l'étape de tabulation de repli est le seul morceau d'*état* clavier du miroir, et il est écrit dans la capture comme attribut.

## Pastilles, actions attachées et actions de fin

`badge` accroche un `HkCornerBadge` au libellé du déclencheur : `{ count, max?, placement?, variant?, offset?, label? }`. Zéro reste visible — un compte d'onglet est une information de présence, pas du bruit de notification — et `placement` vaut `right` par défaut (à côté du libellé, centré verticalement) plutôt qu'une superposition d'angle, parce qu'un onglet est un membre de groupe de boutons. Donnez à la marque un `label` (« 3 changes ») ; sans lui, la marque est une décoration `aria-hidden` et le compte n'est annoncé nulle part.

`actions` place des boutons à côté d'un déclencheur : ils sont rendus comme **frères** du déclencheur dans une enveloppe `.hk-tabs-cell` (un bouton ne peut pas en contenir un autre), révélés au survol ou au focus interne, et n'affectent jamais la sélection. Chaque action a besoin d'une `key` et d'un `label` ; une pression appelle son `onSelect`. Sur tactile, il n'y a pas de survol, donc associez-les à la liaison `contextMenu` de l'option — presser de nouveau l'option active bascule son supplément ouvert ou fermé, ce qui est le chemin d'appui. Les actions sont ignorées tant que leur option est fusionnée dans la cellule `#merged`.

`startAction` / `endAction` sont des boutons à icône saillants à l'une ou l'autre extrémité en ligne, hors de la fenêtre défilante, révélés au survol ou à l'appui ; une pression émet `action` avec `"start"` ou `"end"`. Leur glyphe par défaut est un plus, leur libellé retombe sur « Add tab ».

```hikari tsx
import { HkTabs } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px" };
const tabs = [
  { key: "inbox", label: "Inbox", badge: { count: 12, max: 9, label: "12 unread" } },
  { key: "starred", label: "Starred", badge: { count: 3, label: "3 starred" } },
  { key: "archive", label: "Archive" },
];

export default () => (
  <div style={frame}>
    <HkTabs
      tabs={tabs}
      modelValue="inbox"
      ariaLabel="Mailbox"
      endAction={{ label: "New mailbox" }}
      onAction={(side: "start" | "end") => { void side; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:480px",
        SegmentedTabs {
            items: vec![
                SegmentedTabOption { key: "inbox".to_string(), label: "Inbox".to_string(), ..Default::default() },
                SegmentedTabOption { key: "starred".to_string(), label: "Starred".to_string(), ..Default::default() },
                SegmentedTabOption { key: "archive".to_string(), label: "Archive".to_string(), ..Default::default() },
            ],
            active_key: "inbox".to_string(),
            aria_label: "Mailbox".to_string(),
        }
    }
}
```

La pastille sur les deux déclencheurs libellés et l'action de fin sont de l'état réservé à Vue (`HkCornerBadge`, `HkHoverRevealAction`) ; le miroir Rust n'a ni l'un ni l'autre, donc la même bande s'y rend comme trois libellés nus.

## Panneaux, défilement et la surface d'interaction

`pill` rend le panneau de l'onglet actif dans une zone `.hk-tabs-panels` indexée sur la clé active : le panneau sortant s'enchaîne en fondu dans une même cellule de grille tandis que la hauteur du conteneur suit la taille naturelle du panneau entrant. Le panneau d'une option est son **slot nommé par la clé** (`slots[tab.key]`), donc `v-slots={{ preview: () => … }}` est la forme qui se type. Une bande `segmented` ne rend aucun panneau, et toute la zone de panneau disparaît quand la clé active est fusionnée.

La bande est enveloppée dans un défileur horizontal par défaut (`scrollable`) : tant que les options tiennent, elles restent centrées (ou remplissent la rangée sous `block`), et dès que la largeur manque, la bande porte le comportement de débordement des barres de la page — des fondus de bord signalent des options cachées, un balayage ou la molette les atteint, et l'option active est amenée dans la vue quand la sélection change. `scrollbar` opte pour la barre de défilement en surcouche pour les hôtes qui veulent une affordance de glisser.

La navigation clavier appartient à la piste : Flèche droite / Flèche bas et Flèche gauche / Flèche haut déplacent la sélection en bouclant, Début et Fin sautent à la première et à la dernière option navigable, les options désactivées et fusionnées sont sautées, et **la sélection suit le focus**. Les touches pressées dans du contenu interactif propre à une cellule `#merged` sont laissées tranquilles. `ariaLabel` nomme la piste (l'`aria-label` de la tablist ou du radiogroup).

L'exemple ci-dessous est l'interactif : il garde la sélection dans une `ref` et montre les deux panneaux, si bien que changer d'onglet dans l'aperçu change l'indicateur et la zone de panneau. La forme Rust n'en a pas de capture — un exemple Rust est déclaratif, et cette bande est pilotée par la pression.

```hikari tsx
import { HkTabs } from "@celestia-island/hikari";
import { Plus } from "lucide-vue-next";
import { ref, shallowRef, type ComponentPublicInstance } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "440px" };
const active = ref("inbox");
const tabRef = shallowRef<ComponentPublicInstance | null>(null);

const tabs = [
  {
    key: "inbox",
    label: "Inbox",
    badge: { count: 4, label: "4 unread" },
    actions: [
      {
        key: "mark",
        icon: <Plus size={14} />,
        label: "Mark as read",
        onSelect: () => { active.value = "archive"; },
      },
    ],
  },
  { key: "archive", label: "Archive" },
];

export default () => (
  <div style={frame}>
    <HkTabs
      ref={tabRef}
      tabs={tabs}
      modelValue={active.value}
      onUpdate:modelValue={(value: string) => { active.value = value; }}
      ariaLabel="Mailbox"
    >
      {{
        inbox: () => <p>Four unread messages.</p>,
        archive: () => <p>Archived this month: 128.</p>,
      }}
    </HkTabs>
  </div>
);
```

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
| `actionLane` | <code>String as PropType&lt;"collapse" &#124; "reserve"&gt;</code> | `"collapse"` | — |
| `disabled` | `Boolean` | `false` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `renderPanels` | `Boolean` | `true` | — |
| `scrollable` | `Boolean` | `true` | — |
| `scrollbar` | `Boolean` | `false` | — |
| `startAction` | <code>Object as PropType&lt;TabsEndAction &#124; null&gt;</code> | `null` | — |
| `endAction` | <code>Object as PropType&lt;TabsEndAction &#124; null&gt;</code> | `null` | — |
| `mergeKeys` | `Array as PropType<string[]>` | `undefined` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:modelValue` | `string` |
| `action` | <code>"start" &#124; "end"</code> |

### Rust

**Propriétés** — `SegmentedTabs`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `items` | `Vec<SegmentedTabOption>` | `[]` | The options, in display order. |
| `active_key` | `String` | `""` | The `key` of the active option. |
| `aria_label` | `String` | `"".to_string()` | Accessible name for the radiogroup (mirrors HkTabs `ariaLabel`). |
| `on_change` | `Option<EventHandler<String>>` | `None` | Fired when the user activates a navigable (non-disabled) option (Vue: `update:modelValue`, payload = the option's `key`). |
| `class` | `String` | `""` | — |

<!-- api:end -->

## Accessibilité

- Les deux modes annoncent des choses différentes à dessein. `pill` est une `tablist` dont les déclencheurs sont des `tab` avec `aria-selected`, et le panneau en dessous est un `tabpanel` ; `segmented` est un `radiogroup` dont les déclencheurs sont des `radio` avec `aria-checked`. Les deux pistes tiennent leur nom accessible de `ariaLabel` — un radiogroup sans nom dans un popover nommé est exactement ce que le libellé existe pour empêcher, donc passez-en un chaque fois que la bande est seule.
- La piste porte un tabindex mobile : l'option active est l'unique étape de tabulation du groupe et les autres valent `-1`, atteignables aux flèches. Quand la sélection ne correspond à aucune option navigable, la première navigable prend l'étape à sa place, pour que le groupe ne soit jamais inatteignable au clavier. Une option désactivée est `aria-disabled` et `disabled` (sautée par l'ordre de tabulation et par la navigation aux flèches), et un `disabled` de bande entière met chaque déclencheur dans cet état.
- L'indicateur glissant est une décoration : la sélection est déjà énoncée par `aria-selected` / `aria-checked`, donc rien ne dépend de voir la pastille bouger. Le fondu `data-ready` ne fait qu'empêcher une apparition brutale au montage.
- Un `badge` sans `label` rend `aria-hidden`, donc le compte n'est annoncé nulle part. Passez `label` (« 4 unread ») pour garder le compte dans le nom accessible ; un slot de déclencheur (`trigger-<key>`) remplace entièrement l'icône et la pastille, donc il doit porter son propre nom accessible.
- Les `actions` attachées sont de vrais boutons avec `aria-label` et un `title` natif, mais ils ne sont révélés qu'au survol ou au focus interne ; sur tactile, le chemin atteignable est la liaison `contextMenu` de l'option ou une nouvelle pression sur l'option active.
- `SegmentedTabs` livre les mêmes rôles, noms et contrat de tabindex mais aucun comportement : le focus ne bouge qu'avec la touche Tab de la page, et les flèches qu'il annonce par la sémantique `role="radio"` sont à implémenter par l'hôte.

## Composants associés

- [Tabs (Rust)](./tabs-rust.md) — le `Tabs` / `TabPane` Rust déprécié : même nom, un composant différent, aucun pendant Vue.
- [AdaptiveTabs](./adaptive-tabs.md) — une barre d'onglets qui replie les options débordantes dans une rangée de menu au lieu de les faire défiler.
- [PillToggleGroup](./pill-toggle-group.md) — le même habillage de pastille pour une bascule à choix multiple plutôt qu'une sélection unique.
- [MenuPanel](./menu-panel.md) — le conteneur de liste de menu, quand les options de la bande ouvrent des menus plutôt que des panneaux.
