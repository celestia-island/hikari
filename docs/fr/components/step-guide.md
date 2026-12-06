---
title: Guide par étapes
icon: book-open
component:
  layer: layer3
  group: onboarding-system
  order: 340
  vue: HStepGuide
  rust: StepGuide
---

# StepGuide Guide par étapes

`HStepGuide` est la liste d'étapes illustrées à grande illustration — la surface « que dois-je faire physiquement maintenant ? » pour les flux proches du matériel. Chaque étape est une carte arrondie : sa propre illustration en grand sur la face, un court titre à l'impératif et une description d'une ligne dessous, avec l'ordinal épinglé au coin extérieur de la carte. Passez l'id d'une étape dans `doneIds` et son ordinal est remplacé par une coche et la carte prend un bord de succès, si bien que le guide fait aussi office de liste de contrôle à mesure que le flux avance.

- Recourez-y quand une étape a besoin d'une *image* : brancher un câble, maintenir un bouton, pointer un port. Pour un flux sans illustration, `HkSteps` et `HkStepper` sont les surfaces plus petites.
- L'orientation suit la **largeur disponible**, pas la fenêtre : le guide est sa propre racine de requête de conteneur, si bien qu'un hôte large dispose les cartes côte à côte avec un chevron qui relie les étapes consécutives, et ne les empile qu'une fois la largeur épuisée. `layout="grid"` les emballe en grille auto-remplie à la place.
- Les étapes documentées sont des données, pas un assistant : rien n'avance tout seul et rien ne piège le focus.

## Importation

```tsx
import { HStepGuide, type StepGuideItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StepGuide, StepGuideItem, StepGuideLayout
use hikari_components::prelude::*; // StepGuideProps, rsx!, VNode
```

La forme Rust est une fonction ordinaire, `StepGuide(StepGuideProps { … })`. Notez l'orthographe côté Vue : le barillet exporte ce composant comme **`HStepGuide`**, pas `HkStepGuide` — `import { HkStepGuide }` est aujourd'hui un `TS2724`, tandis que le fichier derrière est `HStepGuide.tsx`. Les deux côtés ne rendent **rien du tout** pour une liste `items` vide — Vue renvoie `null`, le miroir un vnode vide — donc un guide non prêt ne laisse aucun trou dans la page. Dans `rsx!`, chaque prop peut être omise et prend les défauts de Vue.

## Étapes, illustration et ordinal

Une étape est `{ id, title, description?, icon?, image?, alt? }`. `id` est la clé stable ; `title` est la ligne à l'impératif ; `description` est facultative et une **chaîne vide ne rend aucune ligne du tout** des deux côtés (véracité JS, mirée à dessein). `icon` l'emporte sur `image` quand les deux sont donnés.

La voie d'illustration est délibérément permissive : `icon` est un composant (un glyphe lucide ou votre propre composant SVG), `image` est une URL de bitmap ou de capture d'écran, et sans ni l'un ni l'autre la boîte d'illustration est en `aria-hidden`. Un guide d'étapes en texte simple est valide — il se lit simplement comme une liste numérotée de cartes.

```hikari tsx
import { HStepGuide, type StepGuideItem } from "@celestia-island/hikari";

const items: StepGuideItem[] = [
  { id: "cable", title: "Unplug the board", description: "Leave the SD card in place." },
  { id: "button", title: "Hold the button", description: "Keep it pressed while you reconnect the cable." },
  { id: "write", title: "Write the image", description: "Release once the progress bar starts." },
];

export default () => (
  <div style={{ width: "760px" }}>
    <HStepGuide items={items} title="Flashing a board" />
  </div>
);
```

```hikari rust
let items = vec![
    StepGuideItem {
        id: "cable".to_string(),
        title: "Unplug the board".to_string(),
        description: Some("Leave the SD card in place.".to_string()),
        ..Default::default()
    },
    StepGuideItem {
        id: "button".to_string(),
        title: "Hold the button".to_string(),
        description: Some("Keep it pressed while you reconnect the cable.".to_string()),
        ..Default::default()
    },
    StepGuideItem {
        id: "write".to_string(),
        title: "Write the image".to_string(),
        description: Some("Release once the progress bar starts.".to_string()),
        ..Default::default()
    },
];
rsx! {
    div { style: "width:760px",
        StepGuide { items, title: Some("Flashing a board".to_string()) }
    }
}
```

**[D]** Le `title` de Rust est un `Option<String>` et le miroir refuse aussi un titre vide, donc `title: Some("")` et `None` peignent la même chose — la garde `props.title &&` de Vue, fidèlement. `alt` suit la même règle : `None` retombe sur le titre de l'étape, tandis que `Some("")` reste un alt vide.

## Achèvement et la lecture en liste de contrôle

`doneIds` est une liste d'ids, pas un drapeau par étape : une étape est faite quand son id y figure, et le glyphe de coche est un `<svg>` identique octet pour octet des deux côtés. La carte terminée garde sa description et son illustration — seul l'ordinal change et la feuille ajoute le bord de succès — si bien qu'un flux fini se lit encore comme le relevé de ce qui a été fait.

Il n'y a ni compteur de progression ni état de « étape courante » : le guide est une présentation d'une liste plus un ensemble d'ids terminés. Un flux qui a besoin d'un style « vous êtes ici » le fait chez l'hôte en donnant au `description` de l'étape courante un texte différent ou en mettant le `title` du guide à contribution.

```hikari tsx
import { HStepGuide, type StepGuideItem } from "@celestia-island/hikari";
import { ref } from "vue";

const items: StepGuideItem[] = [
  { id: "pick", title: "Pick a board", description: "Choose the device you want to flash." },
  { id: "write", title: "Write the image", description: "Hold the button while plugging the cable in." },
  { id: "verify", title: "Verify" },
];

const done = ref<string[]>(["pick"]);

export default () => (
  <div style={{ display: "grid", gap: "12px", width: "560px" }}>
    <HStepGuide items={items} doneIds={done.value} title="Install" />
    <button
      type="button"
      onClick={() => {
        const pending = items.filter((item) => !(done.value ?? []).includes(item.id));
        const next = pending[0];
        done.value = next ? [...(done.value ?? []), next.id] : [];
      }}
    >
      Mark next step done
    </button>
  </div>
);
```

```hikari rust
let items = vec![
    StepGuideItem {
        id: "pick".to_string(),
        title: "Pick a board".to_string(),
        description: Some("Choose the device you want to flash.".to_string()),
        ..Default::default()
    },
    StepGuideItem {
        id: "write".to_string(),
        title: "Write the image".to_string(),
        description: Some("Hold the button while plugging the cable in.".to_string()),
        ..Default::default()
    },
    StepGuideItem {
        id: "verify".to_string(),
        title: "Verify".to_string(),
        description: None,
        ..Default::default()
    },
];
rsx! {
    div { style: "width:560px",
        StepGuide {
            items,
            done_ids: vec!["pick".to_string()],
            title: Some("Install".to_string()),
        }
    }
}
```

## Mise en page, et ce que le miroir laisse à l'hôte

`layout` vaut `list` (le défaut : des cartes sensibles à la largeur avec un chevron entre les étapes consécutives) ou `grid` (une grille auto-remplie, pour une feuille de référence plutôt qu'une séquence). Le choix est écrit comme `data-layout` et tout ce qui est visuel relève du CSS, donc les deux formes portent le même attribut et les feuilles font le reste.

La seule différence structurelle est le slot d'illustration. Vue appelle `h(item.icon, { class: "hk-step-guide-art-svg" })`, donc tout composant passé comme `icon` reçoit gratuitement la classe de dimensionnement à 68 % de la feuille. Rust prend un **vnode déjà bâti** dans `item.icon: Option<Element>`, et un vnode ne peut pas recevoir de classe injectée — un hôte Rust qui veut ce dimensionnement bâtit son glyphe avec la classe lui-même (`Icon` ou un hôte d'inner-html sont les formes prévues). L'accroche `.hk-step-guide-art-svg` reste du CSS pur ; le miroir n'ajoute aucune boîte d'enveloppe que Vue ne livre pas.

```hikari tsx
import { HStepGuide, type StepGuideItem } from "@celestia-island/hikari";
import { Cable, HardDriveDownload, ShieldCheck } from "lucide-vue-next";

const items: StepGuideItem[] = [
  { id: "connect", title: "Connect", description: "USB-C into the debug port.", icon: Cable },
  { id: "flash", title: "Flash", description: "Pick the image and press write.", icon: HardDriveDownload },
  { id: "check", title: "Check", description: "Boot once before you close the case.", icon: ShieldCheck },
];

export default () => (
  <div style={{ display: "grid", gap: "24px", width: "720px" }}>
    <HStepGuide items={items} layout="list" title="List layout" />
    <HStepGuide items={items} layout="grid" title="Grid layout" />
  </div>
);
```

```hikari rust
let items = vec![
    StepGuideItem {
        id: "connect".to_string(),
        title: "Connect".to_string(),
        description: Some("USB-C into the debug port.".to_string()),
        ..Default::default()
    },
    StepGuideItem {
        id: "flash".to_string(),
        title: "Flash".to_string(),
        description: Some("Pick the image and press write.".to_string()),
        ..Default::default()
    },
    StepGuideItem {
        id: "check".to_string(),
        title: "Check".to_string(),
        description: Some("Boot once before you close the case.".to_string()),
        ..Default::default()
    },
];
rsx! {
    div { style: "display:grid;gap:24px;width:720px",
        StepGuide { items: items.clone(), layout: StepGuideLayout::List, title: Some("List layout".to_string()) }
        StepGuide { items, layout: StepGuideLayout::Grid, title: Some("Grid layout".to_string()) }
    }
}
```

La carte Rust ne livre délibérément aucun glyphe : le jeu de `MdiIcon` n'a ni entrée de téléchargement ni entrée de câble, et un glyphe fabriqué serait une autre image que le trio lucide ci-dessus. La différence de `data-layout` se voit entièrement sans illustration — la liste revient à la ligne avec des chevrons, la grille remplit les rangées.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `items` | `Array as PropType<StepGuideItem[]>` | — | ✓ |
| `doneIds` | `Array as PropType<string[]>` | `() => []` | — |
| `layout` | <code>String as PropType&lt;"list" &#124; "grid"&gt;</code> | `"list"` | — |
| `title` | `String` | `undefined` | — |

### Rust

**Propriétés** — `StepGuide`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `items` | `Vec<StepGuideItem>` | `[]` | The steps in render order (Vue: `items`, required there; the Rust default renders NOTHING, exactly like Vue's empty-array `null`). |
| `done_ids` | `Vec<String>` | `[]` | Steps whose ids appear here render as completed (check, success edge) so the guide doubles as a checklist. |
| `layout` | `StepGuideLayout` | `StepGuideLayout::List` | Width-responsive flow cards (default) or an auto-fill card grid. |
| `title` | `Option<String>` | `None` | Section heading above the steps. |

<!-- api:end -->

## Accessibilité

- Les étapes sont une vraie `<ol>`, donc un lecteur d'écran annonce « 3 items » et la position de chaque carte. L'ordinal n'est visuel qu'en ce qu'il répète la position dans la liste ; la coche de `data-done` le remplace par un glyphe `aria-hidden`, si bien qu'une étape terminée **n'est pas** annoncée comme terminée par le seul balisage.
- Le glyphe de coche est en `aria-hidden="true"` des deux côtés. Si « terminé » doit être transmis, dites-le dans le texte de l'étape ou dans un mot d'état frère.
- La boîte d'illustration n'est en `aria-hidden="true"` que quand l'étape n'a aucune illustration ; un `<img>` porte l'`alt` (`alt ?? title` par défaut), et une icône de composant est rendue telle quelle, donc elle devrait être décorative ou nommée par elle-même.
- Le titre `title` est un `h4`, ce qui suppose que le guide repose dans une page ayant déjà un `h1`–`h3` au-dessus. Un guide en tête de page veut son propre titre avant.
- Rien dans le guide n'est interactif et rien ne prend le focus, donc une affordance « mark done » est le bouton de l'hôte (voir la seconde section) — les cartes ne le sont pas.

## Composants associés

- [UserGuide (ancien)](./user-guide.md) — la surcouche de visite guidée plus ancienne de la crate Rust ; un autre composant avec un autre travail, conservé pour les pages en migration.
