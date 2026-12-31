---
title: Panneau dépliant
icon: chevrons-down-up
component:
  layer: layer2
  group: menus-tabs
  order: 100
  vue: HkExpansionPanel
  rust: ExpansionPanel
---

# ExpansionPanel Panneau dépliant

`HkExpansionPanel` est une section repliable : une rangée d'en-tête pleine largeur — titre, sous-titre facultatif, actions de queue facultatives, chevron — comme un seul bouton avec `aria-expanded`, au-dessus d'un corps qui s'ouvre en s'animant par la technique `grid-template-rows: 0fr → 1fr`. Cette technique est la raison pour laquelle le corps peut tout contenir sans être mesuré : il se replie souplement à n'importe quelle hauteur de contenu, ne se rogne jamais en pleine animation, et ne bute jamais comme le fait une estimation de `max-height`.

- Utilisez-le pour un groupe de réglages ou de détails qu'un utilisateur ouvre à la demande dans une colonne par ailleurs longue. Une section titrée avec un corps de carte est `HkSectionCard` ; une bande d'onglets qui échange des volets est `HkAdaptiveTabs`.
- Le slot d'action est là où vit « modifier ce groupe » : il se rend dans la zone de queue de l'en-tête avant le chevron et avale ses propres clics, pour qu'une action en ligne ne bascule jamais le panneau.
- Le corps reste monté quand le panneau est fermé — la feuille de style le replie en une piste de grille de hauteur nulle et le cache au test de collision et au focus — donc les captures ci-dessous montrent l'état fermé comme un vrai panneau, pas comme une coquille vide.

## Importation

```tsx
import { HkExpansionPanel } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ExpansionPanel
use hikari_components::prelude::*; // ExpansionPanelProps, rsx!, VNode, EventHandler
```

La forme Rust est une fonction ordinaire, `ExpansionPanel(ExpansionPanelProps { … })`, et la structure est dans le prelude. Chaque champ a un défaut, donc dans `rsx!` chaque prop peut être omise. Le mapping vers Vue est direct sauf trois renommages : `modelValue` devient `open`, les slots `#title` / `#subtitle` deviennent `title_slot` / `subtitle_slot` (`Some(rsx! { … })`), le slot `#action` devient `action`, et le slot par défaut devient `children`.

Le miroir est **contrôlé uniquement** — `open` plus `on_open_change` — parce que le framework Rust n'a aucun état de composant par instance, donc l'amorce non contrôlée `defaultOpen` de Vue n'a pas de pendant là-bas. Les deux émissions d'événement de la forme Vue (`update:modelValue`, puis `toggle`) se replient dans la seule fonction de rappel `on_open_change`, qui se déclenche avec la valeur que le panneau *prendrait* (`!open`), pas celle qu'il a. Le repli lui-même est **natif** (W289) : la forme Rust rend `<details class="hk-expansion-panel" [open] [data-open] [data-disabled]>` avec l'en-tête sur un `<summary class="hk-expansion-panel-header">`, donc une intégration statique de `render_to_html()` — les pages de documentation comprises — se replie sans runtime, clavier inclus. Le `onclick` propre du summary coexiste avec le basculement natif et ne l'arrête jamais : un hôte à runtime reçoit toujours `on_open_change(!open)` et re-rend son image contrôlée (ce qui re-synchronise aussi `open` / `data-open` / `aria-expanded`), tandis qu'une intégration statique jette le gestionnaire et laisse le navigateur replier.

## L'en-tête : titre, sous-titre et action

`title` est une chaîne ordinaire et l'appelant résout l'i18n ; `subtitle` est la seconde ligne facultative dessous (un compte, un état, une unité — « 9 colors »). Les deux ont des surcharges de slot (`#title` / `#subtitle` en Vue, `title_slot` / `subtitle_slot` en Rust), et un slot l'emporte sur le prop.

Le slot `#action` repose entre le texte et le chevron. Son enveloppe arrête la propagation du clic, pour qu'un bouton placé là presse sans replier le panneau — en Vue par `stopPropagation` sur l'`onClick` propre à l'enveloppe, en Rust par le même appel dans l'`onclick` de l'enveloppe. Le chevron est en `aria-hidden` et tourne de 180° tant que le panneau est ouvert ; la rotation n'est que visuelle parce que l'`aria-expanded` de l'en-tête porte déjà l'état.

```hikari tsx
import { HkButton, HkExpansionPanel } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", width: "320px" };

export default {
  setup() {
    const expanded = ref(false);

    return () => (
      <div style={column}>
        <HkExpansionPanel
          title="Display"
          subtitle="9 colors"
          modelValue={expanded.value}
          onUpdate:modelValue={(open: boolean) => {
            expanded.value = open;
          }}
          v-slots={{
            action: () => (
              <span onClick={(event: Event) => event.stopPropagation()}>
                <HkButton variant="ghost" size="sm">
                  Reset
                </HkButton>
              </span>
            ),
          }}
        >
          <p style={{ margin: "0" }}>Brightness, contrast and the accent color live here.</p>
        </HkExpansionPanel>
      </div>
    );
  },
};
```

```hikari rust
let on_open_change = EventHandler::new(|_next: bool| {});

rsx! {
    div { style: "display:grid;gap:12px;width:320px",
        ExpansionPanel {
            title: "Display".to_string(),
            subtitle: Some("9 colors".to_string()),
            open: false,
            on_open_change: Some(on_open_change.clone()),
            action: Some(rsx! {
                button { "Reset" }
            }),
            p { style: "margin:0", "Brightness, contrast and the accent color live here." }
        }
    }
}
```

La capture Rust s'arrête à l'état fermé : l'en-tête se rend, le chevron repose dans sa rotation au repos, et le corps est dans le DOM sur une piste de hauteur nulle. La capture n'exécute jamais de *gestionnaire*, mais comme le repli est un `<details>` natif, presser le summary dans le navigateur l'ouvre bel et bien (le corps suit la même piste `0fr → 1fr` via la règle `details[open]` de la feuille). L'état ouvert est toujours rendu comme son propre exemple (la section suivante) pour qu'un lecteur statique voie les deux images.

## Ouverture contrôlée : les deux états

En Vue, l'état ouvert a deux sources. Passez `modelValue` et le panneau l'observe : chaque changement de valeur le recopie dans le drapeau d'ouverture interne du panneau, qui est ce que rend l'en-tête. Omettez `modelValue` et le panneau devient non contrôlé — `defaultOpen` amorce le drapeau d'ouverture interne une fois, et l'en-tête le bascule ensuite.

Ce que fait une pression est le même dans les deux modes, avec un pas qu'il vaut la peine de connaître : l'en-tête bascule d'abord le drapeau d'ouverture interne puis émet `update:modelValue` et `toggle` avec la nouvelle valeur. Un hôte qui lie `v-model` (ou les deux props ici) remet le drapeau en accord à mesure que la liaison écrit `modelValue` ; un hôte qui écoute les événements mais n'écrit jamais `modelValue` obtient quand même un panneau qui s'ouvre visiblement, parce que rien dans le composant n'empêche le drapeau d'ouverture interne de bouger. Un hôte qui passe un `modelValue` *constant* ne le réécrit jamais, donc le drapeau interne bouge pendant que le prop reste immobile. L'observateur ne s'exécute que sur un changement de valeur, ce qui veut dire que l'état visible peut dériver loin du prop que vous croyez contrôler. Liez la valeur, pas un littéral, dès que le panneau doit suivre l'hôte.

En Rust il y a une seule source — `open` — et aucun drapeau interne du tout. Un hôte qui ignore `on_open_change` obtient un panneau qui ne bouge jamais, et c'est pourquoi le miroir est la forme honnête pour « l'état vit chez l'hôte ».

```hikari tsx
import { HkExpansionPanel } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", width: "320px" };

export default {
  setup() {
    const controlled = ref(true);

    return () => (
      <div style={column}>
        <HkExpansionPanel
          title="Controlled, open"
          modelValue={controlled.value}
          onUpdate:modelValue={(open: boolean) => {
            controlled.value = open;
          }}
        >
          <p style={{ margin: "0" }}>The host owns this flag.</p>
        </HkExpansionPanel>
        <HkExpansionPanel title="Uncontrolled, starts open" defaultOpen>
          <p style={{ margin: "0" }}>The panel owns this flag.</p>
        </HkExpansionPanel>
        <HkExpansionPanel title="Uncontrolled, starts closed">
          <p style={{ margin: "0" }}>Pressing the header folds it open.</p>
        </HkExpansionPanel>
      </div>
    );
  },
};
```

```hikari rust
let on_open_change = EventHandler::new(|_next: bool| {});

rsx! {
    div { style: "display:grid;gap:12px;width:320px",
        ExpansionPanel {
            title: "Controlled, open".to_string(),
            open: true,
            on_open_change: Some(on_open_change.clone()),
            p { style: "margin:0", "The host owns this flag." }
        }
        ExpansionPanel {
            title: "Controlled, open — same shape".to_string(),
            open: true,
            on_open_change: Some(on_open_change.clone()),
            p { style: "margin:0", "The mirror has no uncontrolled seed to demonstrate." }
        }
        ExpansionPanel {
            title: "Controlled, closed".to_string(),
            open: false,
            on_open_change: Some(on_open_change.clone()),
            p { style: "margin:0", "Pressing the header asks the host to open it." }
        }
    }
}
```

Le bloc Vue montre délibérément les trois formes et le bloc Rust délibérément pas : `defaultOpen` et « le panneau possède le drapeau » sont des états que le miroir n'a pas, donc le second panneau Rust répète la forme d'ouverture contrôlée avec un autre titre au lieu de prétendre être un panneau non contrôlé.

## Marge intérieure du corps, et pourquoi elle n'est pas sur le clip

Le retrait du corps vit sur une enveloppe intérieure (`hk-expansion-panel-content-inner`), pas sur l'élément que la piste de grille rogne. Ce n'est pas cosmétique : un élément de grille avec marge intérieure ne peut pas se replier à zéro, donc sa marge verticale survivrait à la piste `0fr` comme une bande résiduelle sous l'en-tête de chaque panneau fermé — la « marge bizarre sous la carte repliée » que cette structure corrige. La marge en ligne correspond à celle de l'en-tête (12 px), pour que le texte du corps s'aligne sur le titre, et le clip lui-même reste sans marge.

Le corps fermé bascule aussi en `visibility: hidden` une fois l'animation de fermeture terminée, ce qui empêche un panneau replié de laisser fuir des étapes de focus et des coups de pointeur dans du contenu que personne ne peut voir. Sous `prefers-reduced-motion: reduce`, le chevron, le corps et le contenu abandonnent entièrement leurs transitions, si bien que le panneau s'ouvre et se ferme instantanément plutôt que de s'animer.

`disabled` atténue tout le panneau à 55 %, écrit `data-disabled`, et pose `aria-disabled` plus le `disabled` natif sur l'en-tête — le corps garde l'état où il est, et la pression est ignorée avant de pouvoir émettre quoi que ce soit.

```hikari tsx
import { HkExpansionPanel } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", width: "320px" };
const hint: CSSProperties = { margin: "0", color: "#5b6472" };

export default {
  setup() {
    const open = ref(false);

    return () => (
      <div style={column}>
        <HkExpansionPanel title="Prose body" subtitle="padding belongs to the panel" modelValue={open.value} onUpdate:modelValue={(next: boolean) => { open.value = next; }}>
          <p style={hint}>Paragraphs, forms and tables all sit on the panel's own inset, so no consumer has to hand-pad a body.</p>
        </HkExpansionPanel>
        <HkExpansionPanel title="Advanced" modelValue={true} disabled>
          <p style={hint}>Disabled panels keep their state and cannot be folded.</p>
        </HkExpansionPanel>
      </div>
    );
  },
};
```

```hikari rust
let on_open_change = EventHandler::new(|_next: bool| {});

rsx! {
    div { style: "display:grid;gap:12px;width:320px",
        ExpansionPanel {
            title: "Prose body".to_string(),
            subtitle: Some("padding belongs to the panel".to_string()),
            open: true,
            on_open_change: Some(on_open_change.clone()),
            p { style: "margin:0;color:#5b6472", "Paragraphs, forms and tables all sit on the panel's own inset, so no consumer has to hand-pad a body." }
        }
        ExpansionPanel {
            title: "Advanced".to_string(),
            open: true,
            disabled: true,
            p { style: "margin:0;color:#5b6472", "Disabled panels keep their state and cannot be folded." }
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
| `modelValue` | `Boolean` | `undefined` | — |
| `defaultOpen` | `Boolean` | `false` | — |
| `title` | `String` | `""` | — |
| `subtitle` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:modelValue` | `boolean` |
| `toggle` | `boolean` |

### Rust

**Propriétés** — `ExpansionPanel`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`; the uncontrolled seed is the host's job — see the header delta). |
| `title` | `String` | `""` | Header title (plain string; callers resolve i18n themselves, like Vue). |
| `subtitle` | `Option<String>` | `None` | Optional secondary header line. |
| `disabled` | `bool` | `false` | Disable the toggle (body stays in its current state). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the NEXT open state on a header press (Vue emits `update:modelValue` then `toggle`; the mirror folds both into one). |
| `title_slot` | `Option<Element>` | `None` | Title slot (wins over the `title` string, like Vue's slot precedence). |
| `subtitle_slot` | `Option<Element>` | `None` | Subtitle slot (wins over the `subtitle` string). |
| `action` | `Option<Element>` | `None` | Trailing action row; its clicks never toggle the panel. |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## Accessibilité

- Toute la rangée d'en-tête est un seul `<button type="button">`, donc le titre, le sous-titre et tout slot d'action sont pressés comme un tout : Entrée ou Espace sur la rangée bascule le panneau, et le nom accessible de la rangée est son contenu textuel — le titre d'abord, le sous-titre ensuite.
- `aria-expanded` est sur l'en-tête et suit l'état dans les deux formes (`"true"` / `"false"`) ; le chevron est en `aria-hidden`, donc la rotation est de la décoration et l'état est annoncé une seule fois, par l'attribut. En Rust l'en-tête est un `<summary>` natif, donc le navigateur annonce *en plus* l'état ouvert depuis la sémantique propre de l'élément `<details>` ; une intégration statique ne re-synchronise pas l'attribut `aria-expanded` quand l'utilisateur replie (l'annonce native du disclosure fait autorité), tandis qu'un hôte à runtime re-rend et re-synchronise.
- Le corps reste dans le DOM quand c'est fermé et n'est caché que par le CSS (`grid-template-rows: 0fr` et `visibility: hidden`, sur le clip et sur une enveloppe intérieure). Ce n'est pas `display: none` et il n'est pas retiré, donc le contenu peut se trouver entre « sauté » et « annoncé » selon la façon dont le mode de lecture parcourt les boîtes cachées mais présentes. Traitez un panneau fermé comme visuellement caché, pas comme absent : ne comptez pas sur le repli pour garder un corps hors de l'arbre d'accessibilité.
- `disabled` écrit à la fois `aria-disabled="true"` et le `disabled` natif sur le bouton d'en-tête, ce qui retire aussi l'en-tête de l'ordre de tabulation — un panneau désactivé est inatteignable plutôt qu'une erreur que l'utilisateur pourrait essayer de déclencher. En Rust il n'y a pas d'attribut `disabled` pour `<summary>` : le miroir écrit `aria-disabled="true"`, pose `data-disabled` sur l'enveloppe, retire l'en-tête de l'ordre de tabulation avec `tabindex="-1"` (un summary qui ne peut pas recevoir le focus ne se replie pas avec Entrée / Espace — `pointer-events: none` seul n'a jamais arrêté le clavier) et la feuille bloque aussi les pressions de pointeur.
- L'enveloppe du slot d'action arrête la propagation du clic mais n'ajoute aucun rôle : un contrôle interactif dedans doit être son propre vrai bouton (comme dans `HkButton`), sinon il sera sans nom pour les technologies d'assistance et inatteignable au clavier.
- Le miroir Rust émet les mêmes marqueurs de peinture — `data-open` / `data-disabled` sur l'enveloppe, `aria-expanded` et les attributs désactivés sur l'en-tête — parce que les deux rendent la même feuille de style ; la différence est que le drapeau vient de l'hôte et que l'élément est un `<details>/<summary>` natif et non un `<div>/<button>`.

## Composants associés

- [MenuSection](./menu-section.md) — une suite de lignes légendée, pour grouper dans un menu plutôt que pour déplier un corps.
- [MenuActionItem](./menu-action-item.md) — les lignes de menu qu'un corps de panneau contient souvent.
- [AdaptiveTabs](./adaptive-tabs.md) — la bande d'onglets qui échange des volets au lieu d'empiler des panneaux repliables.
- `HkSectionCard` — une section titrée avec un corps de carte, quand rien ne se replie.
- `HkTabs` — la bande que `HkAdaptiveTabs` replie sur les fenêtres étroites.
