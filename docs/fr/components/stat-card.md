---
title: Carte de statistique
icon: chart-column
component:
  layer: layer3
  group: page-scaffold
  order: 420
  vue: HkStatCard
  rust: StatCard
---

# StatCard Carte de statistique

`HkStatCard` est une cellule d'indicateur pour une grille de statistiques d'administration : un libellé, un chiffre de tête et une ligne de détail facultative, dans la surface de carte que partage toute la famille. C'est la plus petite unité d'une rangée de tableau de bord, donc elle reste discrète — une carte `plain` énonce sa santé par un point coloré à côté du libellé et ne recolore jamais le texte.

Quatre formes partagent cette surface et ne diffèrent que par la présentation du nombre : `plain` (le défaut, tourné vers le texte), `chip` (une puce d'icône teintée à côté de la valeur et du libellé), `ring` (un anneau d'utilisation unique avec la valeur dedans) et `bar` (une barre de progression teintée sous une rangée libellé + valeur). Recourez à `plain` pour un compte, à `ring` ou `bar` quand le nombre est une part d'un maximum connu, et à `chip` quand une rangée d'icônes doit se lire d'un coup d'œil.

- Une série temporelle est un diagramme, pas une cellule de statistique : `BarChart` / `TrendChart` dessinent la forme des données là où une carte de statistique n'énonce qu'un chiffre.
- Un feu d'état sans nombre est `StatusPill` ; une carte avec titre, corps et pied est `SectionCard`.
- La forme Rust, `StatCard`, est le même composant : mêmes classes, même feuille, même palette de teintes. Ses écarts documentés sont listés sous « Écarts entre les deux formes ».

## Importation

```tsx
import { HkStatCard, type StatTone, type StatVariant } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StatCard, StatTone, StatVariant
use hikari_components::prelude::*; // StatCardProps, MdiIcon, rsx!, VNode
```

`HkStatCard` est un `defineComponent` dont le module exporte aussi l'aide `statToneColor` et les alias `StatTone` / `StatVariant` ; le barillet réexporte le composant sous `HkStatCard` et sous l'alias hérité `HStatCard`, et les deux alias de type comme `StatTone` / `StatVariant`. La forme Rust est une fonction ordinaire, `StatCard(StatCardProps { … })` ; `StatTone` et `StatVariant` vivent à la racine de la crate et ne sont **pas** dans le prelude, donc un hôte qui les nomme les importe par `hikari_components::*` (ce que fait le bloc ci-dessus).

## Les quatre formes

`variant` choisit la forme ; rien d'autre de la carte ne change. `plain` rend une rangée `.hk-stat-card-head` (libellé + point), puis la valeur, puis l'indication. `chip` rend un `.hk-stat-card-chip-body` tenant une puce d'icône facultative, une pile valeur + libellé et un slot `aside` facultatif. `ring` rend un `HkGaugeRing` fixé à 104 px avec un trait de 7 px et la valeur (plus l'`unit`) centrée dedans, suivi d'une rangée de libellé qui peut porter l'icône à 13 px. `bar` rend une rangée de tête libellé + valeur au-dessus d'un `HkProgressBar` de taille `xs`, à un seul segment.

`tone` est partagée par les quatre et vaut `muted` par défaut. La palette est exportée comme `statToneColor(tone)` pour que l'habillage frère puisse correspondre exactement à une carte au lieu de redéclarer la correspondance ; l'équivalent Rust est `StatTone::color()`, et les six valeurs sont identiques.

```hikari tsx
import { HkStatCard } from "@celestia-island/hikari";
import { Cpu, Server } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "460px" };

export default () => (
  <div style={frame}>
    <HkStatCard label="Hub health" value="2/2" tone="success" hint="entelecheia / arona" />
    <HkStatCard variant="chip" icon={Server} tone="info" label="Running" value={3} />
    <HkStatCard variant="ring" tone="success" pct={37.5} value="38%" unit="cores" icon={Cpu} label="Cores" hint="12 / 32 · monthly" />
    <HkStatCard variant="bar" tone="warning" pct={72} label="Storage" value="72%" hint="47 / 65 GB" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:460px",
        StatCard { label: "Hub health".to_string(), value: "2/2".to_string(), tone: StatTone::Success, hint: Some("entelecheia / arona".to_string()) }
        StatCard { variant: StatVariant::Chip, icon: Some(MdiIcon::Check), tone: StatTone::Info, label: "Running".to_string(), value: "3".to_string() }
        StatCard { variant: StatVariant::Ring, tone: StatTone::Success, pct: Some(37.5), value: "38%".to_string(), unit: Some("cores".to_string()), icon: Some(MdiIcon::Check), label: "Cores".to_string(), hint: Some("12 / 32 · monthly".to_string()) }
        StatCard { variant: StatVariant::Bar, tone: StatTone::Warning, pct: Some(72.0), label: "Storage".to_string(), value: "72%".to_string(), hint: Some("47 / 65 GB".to_string()) }
    }
}
```

Les deux cartes sont les mêmes quatre formes, mais c'est **sur l'icône que les deux moteurs d'exécution se séparent** : Vue prend une référence de composant (`icon={Server}`, rendue à 16 px sur `chip` et à 13 px sur `ring`), le miroir prend un `Option<MdiIcon>` typé. Les deux jeux d'icônes ne se recouvrent pas beaucoup — le jeu lucide embarqué n'a ni glyphe `server` ni `hard-drive`, donc les cartes Rust ci-dessus portent une coche là où les cartes TSX portent un serveur et un CPU. Choisissez l'icône Rust dans la liste de noms `MdiIcon` (chaque nom est une chaîne Display qui dessine un glyphe lucide), plutôt qu'en recopiant le nom lucide utilisé côté Vue.

## Valeurs, pourcentages et la ligne d'indication

`value` est `String | Number` côté Vue et une simple `String` dans le miroir ; la carte ne la met jamais en forme, donc un hôte qui veut des séparateurs de milliers ou une unité les écrit dans la chaîne. `pct` ne nourrit que `ring` et `bar` et est **borné dans 0–100** par `clampPct` (`stat_clamp_pct` dans le miroir) — `null` / `undefined` se borne à 0, donc une barre sans `pct` rend une piste vide au lieu de disparaître.

`hint` est la ligne de détail sous la valeur. Elle se rend comme `.hk-stat-card-hint` et devient le `title` de l'élément, avec une exception que les deux côtés honorent : sur `chip`, l'indication ne porte **aucun** attribut `title` (pour que l'infobulle du navigateur ne répète pas la ligne visible), tandis que `ring` et `bar` ajoutent leur propre classe modificatrice de détail (`hk-stat-card-ring-detail`, `hk-stat-card-bar-detail`). Une `hint` absente ne rend aucun nœud d'indication.

```hikari tsx
import { HkStatCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "340px" };

export default () => (
  <div style={frame}>
    <HkStatCard variant="bar" label="Memory" value="84%" pct={84} tone="error" hint="13.4 / 16 GB" />
    <HkStatCard variant="bar" label="Queue" value="0" pct={0} tone="muted" hint="idle" />
    <HkStatCard variant="bar" label="Disk" value="over" pct={140} tone="warning" hint="clamped to 100%" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:340px",
        StatCard { variant: StatVariant::Bar, label: "Memory".to_string(), value: "84%".to_string(), pct: Some(84.0), tone: StatTone::Error, hint: Some("13.4 / 16 GB".to_string()) }
        StatCard { variant: StatVariant::Bar, label: "Queue".to_string(), value: "0".to_string(), pct: Some(0.0), tone: StatTone::Muted, hint: Some("idle".to_string()) }
        StatCard { variant: StatVariant::Bar, label: "Disk".to_string(), value: "over".to_string(), pct: Some(140.0), tone: StatTone::Warning, hint: Some("clamped to 100%".to_string()) }
    }
}
```

La troisième barre est le bornage rendu visible : `pct: 140` peint une piste pleine, exactement comme `-5` en peindrait une vide. Notez qu'ici `hint` est du *texte libre* — elle ne se dérive pas de `pct`, donc une carte dont l'indication dit « 72% » et dont `pct` vaut 40 dessine une barre à 40 %. Gardez les deux en phase côté hôte ; la carte ne le fera pas.

## Slots, approfondissement et la carte cliquable

Trois slots Vue décorent une carte et le miroir prend les mêmes trois comme props `Option<Element>` : `aside` (chip seulement — un élément de queue à côté de la pile de valeur, utilisé pour une pastille de palier ou un delta), `footer` (une rangée libre sous l'indication, pour chaque variante) et `action` (une affordance de coin épinglée au bord de queue de la ligne d'indication — le coin bas droit de la carte, typiquement un bouton à icône). Le slot `action` est enveloppé dans `.hk-stat-card-action` dont le gestionnaire de clic appelle `stopPropagation`, pour qu'un bouton d'action ne double jamais le clic d'une carte `clickable`.

`clickable` transforme toute la carte en bouton : la racine gagne `role="button"` et `tabindex="0"`, un clic émet `click`, et Entrée / Espace sur la carte elle-même émet le même événement après `preventDefault`. Les événements de touche qui remontent d'un élément focalisable **dans** la carte sont ignorés (`e.target !== e.currentTarget`), si bien qu'un bouton `aside` peut être activé sans approfondir aussi.

```hikari tsx
import { HkStatCard, HkIconButton } from "@celestia-island/hikari";
import { MoreHorizontal } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "300px" };

export default () => (
  <div style={frame}>
    <HkStatCard
      label="Deploys today"
      value={17}
      tone="info"
      hint="last 12:04"
      clickable
      onClick={() => { void 0; }}
    >
      {{
        action: () => (
          <HkIconButton size={24} variant="ghost" aria-label="Customize card">
            {{ icon: () => <MoreHorizontal size={14} /> }}
          </HkIconButton>
        ),
        footer: () => <span>+3 vs. yesterday</span>,
      }}
    </HkStatCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:300px",
        StatCard {
            label: "Deploys today".to_string(),
            value: "17".to_string(),
            tone: StatTone::Info,
            hint: Some("last 12:04".to_string()),
            clickable: true,
            action: Some(rsx! {
                button { "⋯" }
            }),
            footer: Some(rsx! {
                span { "+3 vs. yesterday" }
            }),
        }
    }
}
```

La carte Rust est **rendue avec `role="button"`, `tabindex="0"` et aucun `aria-label`**, ce qui est un défaut plutôt qu'un choix de conception : le nom accessible de ce bouton est le texte qui finit dans la carte, donc un lecteur d'écran annonce libellé, valeur et indication à la suite et n'énonce rien sur *ce que fait* la carte. Vue a le même manque — il ne pose ni `aria-label` ni `aria-labelledby` non plus — donc traitez « carte cliquable » comme un contrôle qui a besoin que l'hôte fournisse un nom, et voyez la section Accessibilité.

Deux écarts plus petits sur cette page :

- `padding` écrit une propriété personnalisée `--hk-pad` sur la carte pour que le retrait partagé soit surchargeable par carte (Vue : `none` / `xs` / `sm` / `md` / `lg` ; non posé garde le retrait historique). Le miroir a le même prop, mais son type est `HkPad` — l'énumération de `hikari_components::utils`, qui n'est **pas** réexportée par la racine de la crate ni par le prelude, donc le `padding` du miroir n'est atteignable que depuis un hôte qui écrit des importations au niveau `let` ou qui s'appuie sur sa propre copie du type.
- **[D]** le slot `action` de Vue n'existe que quand l'hôte le passe ; sans `action`, l'indication se rend nue. Le miroir n'enveloppe l'indication dans `.hk-stat-card-foot[data-has-action]` que quand `action` vaut `Some`, et — contrairement à Vue — émet encore cette enveloppe de pied quand `action` est présent mais `hint` absent. Les deux DOM s'accordent donc quand les deux slots sont peuplés ou quand les deux sont vides, et diffèrent sur ce cas limite.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `variant` | `String as PropType<StatVariant>` | `"plain"` | — |
| `padding` | `String as PropType<HkPad>` | `undefined` | — |
| `label` | `String` | — | ✓ |
| `value` | `[String, Number]` | — | ✓ |
| `tone` | `String as PropType<StatTone>` | `"muted"` | — |
| `hint` | `String` | `undefined` | — |
| `clickable` | `Boolean` | `false` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `pct` | `Number` | `undefined` | — |
| `unit` | `String` | `undefined` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `click` | <code>MouseEvent &#124; KeyboardEvent</code> |

### Rust

**Propriétés** — `StatCard`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `variant` | `StatVariant` | `StatVariant::Plain` | — |
| `padding` | `Option<HkPad>` | `None` | Shared container-padding override (`--hk-pad`). |
| `label` | `String` | `""` | — |
| `value` | `String` | `""` | The headline value (Vue: <code>string &#124; number</code>). |
| `tone` | `StatTone` | `StatTone::Muted` | — |
| `hint` | `Option<String>` | `None` | — |
| `clickable` | `bool` | `false` | Whole-card click (drill-through). |
| `icon` | `Option<MdiIcon>` | `None` | chip/ring: the leading glyph (Vue passes a component). |
| `pct` | `Option<f64>` | `None` | ring/bar: gauge percentage (clamped to 0–100). |
| `unit` | `Option<String>` | `None` | ring: the unit rendered inside the ring under the value. |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | Fired on a clickable card (click or Enter/Space). |
| `action` | `Option<Element>` | `None` | The `action` slot: a corner affordance in the hint row. |
| `footer` | `Option<Element>` | `None` | The `footer` slot: free-form row under the hint. |
| `aside` | `Option<Element>` | `None` | The `aside` slot (chip variant only). |

<!-- api:end -->

## Accessibilité

- Chaque carte est un **groupe de texte**, pas un repère : le libellé est un `<span>`, la valeur un `<div>`, et il n'y a de niveau de titre nulle part. Une grille de dix cartes n'ajoute donc aucune entrée au plan ; si la grille doit être navigable comme région, l'hôte l'enveloppe dans une `section` nommée.
- Le signal de santé est un point de couleur en `aria-hidden="true"` — la teinte (`success` / `warning` / `error` …) n'est **annoncée nulle part**. Une carte dont la teinte porte du sens a besoin de ce sens dans le libellé ou l'indication (« Hub health — degraded »), sinon un utilisateur de lecteur d'écran lit un neutre « 2/2 ».
- Les icônes de chip et d'anneau sont décoratives des deux côtés (`aria-hidden="true"` sur le span enveloppant), donc l'icône n'est jamais le nom accessible de quoi que ce soit.
- `clickable` fait de la racine un `role="button"` avec `tabindex="0"`. Entrée et Espace l'activent, et les touches pressées dans un élément focalisable imbriqué sont laissées à cet élément. **Aucune des deux implémentations ne nomme le bouton** : il n'y a ni `aria-label`, ni `aria-labelledby`, ni `aria-describedby` sur la racine, donc le nom calculé est tout le texte de la carte concaténé. Si le libellé et la valeur de la carte ne se lisent pas comme une action (« Deploys today 17 last 12:04 »), passez un `footer` ou une `hint` qui complète la phrase — la bibliothèque ne peut pas corriger cela de l'intérieur.
- L'enveloppe du slot `action` arrête la propagation du clic mais n'est pas elle-même une cible de focus ; le bouton que l'hôte y met apporte son propre nom, et ce bouton est la seule partie d'une carte cliquable qui n'est pas aussi l'activation de la carte.
- La `hint` sert aussi de `title`, donc elle est atteignable au survol pointeur mais pas au focus clavier — sur `plain` / `ring` / `bar`, le même texte est aussi visible, ce qui le garde disponible pour tous. Sur `chip`, l'indication ne porte aucun `title` ; c'est délibéré et sans coût, puisque le texte est à l'écran.

## Composants associés

- [Tabs](./tabs.md) — la bande par laquelle une grille de statistiques est habituellement filtrée ; l'habillage de pastilles qui s'associe à ces cellules dans un en-tête de tableau de bord.
