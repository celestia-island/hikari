---
title: Flux d'usage
icon: chart-network
component:
  layer: layer3
  group: canvas-visualization
  order: 310
  vue: HkUsageFlow
---

# UsageFlow Flux d'usage

`HkUsageFlow` est un Sankey à trois étages — appelant → amont → modèle — dessiné sur une fenêtre d'usage, avec sous lui une table de légende de chaque modèle enregistré. Il répond à « où est allé le trafic » : quelle clé a poussé quel backend vers quel modèle, et quels modèles sont enregistrés mais inactifs. Le composant est **muet par dessein** : c'est l'hôte qui agrège les lignes, choisit la métrique (jetons, requêtes, coût) et fournit les chaînes de locale ; ce composant dispose les nombres déjà stabilisés.

- Recourez-y sur une surface d'administration ou de console qui doit montrer une répartition sur trois dimensions connues à la fois. La mise en page ne dépend pas de la métrique — les mêmes lignes se rendent pour n'importe quelle magnitude.
- Les rubans sont remplis de la couleur du nœud **cible**, pour qu'un flux se lise toujours comme « vers cette barre ».
- Une ventilation à deux niveaux est un [DonutChart](./donut-chart.md) plus une légende ; une valeur dans le temps est un [TrendChart](./trend-chart.md). Ce composant possède la troisième dimension.

## Importation

```tsx
import {
  HkUsageFlow,
  type HkUsageFlowRow,
  type HkUsageFlowRosterEntry,
} from "@celestia-island/hikari";
```

`HkUsageFlow` n'a **aucun pendant Rust** dans cette version : la crate ne livre aucun `UsageFlow`, donc une page Rust rend les nombres en tableau ou héberge l'île Vue. Tout ce qui suit est le contrat Vue, et les trois sections sont pour cette raison entièrement en barrières TSX.

## Lignes, registre et cadre de mise en page

`rows` est une entrée par triplet `{ source, middle, target }` distinct, avec la métrique comme `value`. Le composant n'agrège pas : si vous lui donnez deux fois le même triplet, les deux lignes sont dessinées. Une ligne dont la valeur n'est pas un nombre positif ne contribue rien, et un jeu **sans** ligne positive rend la face vide plutôt qu'un axe sans barres.

`models` est le registre complet des modèles enregistrés. L'ordre du registre fixe l'emplacement de couleur de chaque modèle, si bien qu'un modèle sans trafic garde sa pastille et apparaît comme une ligne de légende grisée `--idle` au lieu de disparaître. Les modèles qui ont servi du trafic sans entrée de registre sont ajoutés après le registre — le diagramme montre ce qui s'est passé, la légende montre ce qui existe.

`width` / `height` sont le `viewBox` du SVG, en unités de mise en page, pas en pixels CSS : le diagramme se met à l'échelle de son conteneur avec `preserveAspectRatio="xMidYMid meet"`, et le texte des libellés est dimensionné dans ces mêmes unités, si bien qu'un hôte choisit une largeur qui correspond à sa colonne au lieu de courir après des points de rupture.

```hikari tsx
import { HkUsageFlow, type HkUsageFlowRow, type HkUsageFlowRosterEntry } from "@celestia-island/hikari";

const rows: HkUsageFlowRow[] = [
  { source: "key:ada", middle: "edge-eu", target: "sonnet", value: 420_000 },
  { source: "key:ada", middle: "edge-eu", target: "opus", value: 120_000 },
  { source: "key:grace", middle: "edge-us", target: "sonnet", value: 310_000 },
  { source: "key:grace", middle: "edge-us", target: "haiku", value: 260_000 },
  { source: "key:linus", middle: "edge-us", target: "haiku", value: 180_000 },
];

const models: HkUsageFlowRosterEntry[] = [
  { label: "opus" },
  { label: "sonnet" },
  { label: "haiku" },
  { label: "embed" },
];

export default () => (
  <div style={{ width: "720px" }}>
    <HkUsageFlow rows={rows} models={models} width={720} height={340} ariaLabel="Token usage by key, edge and model" />
  </div>
);
```

Le libellé dans une barre est abandonné quand la barre est trop courte pour porter du texte lisible (`labelVisible`), pour que les chaînes ne s'empilent jamais l'une sur l'autre dans une queue dense ; la charge `data-hint` et la ligne de légende nomment encore ce nœud.

## Replier une longue queue

`maxNodes` plafonne les nœuds par colonne et replie la queue dans un seau étiqueté par `othersLabel` — passez une chaîne localisée (« Others », « Autres »). Le plafond est borné à au moins `2` et à ce que le cadre peut réellement empiler, si bien qu'un hôte ne peut pas demander une mise en page qui ne tient pas. Le seau garde la forme de nœud ordinaire, donc il s'indique au survol et se liste en légende comme n'importe quel autre.

`labelMaxChars` est le budget de troncature d'un libellé de nœud en unités de caractères, le CJK comptant deux — un identifiant de clé en écriture mêlée n'obtient pas deux fois la place d'un identifiant latin. Le survol donne encore la chaîne entière par `data-hint`.

```hikari tsx
import { HkUsageFlow, type HkUsageFlowRow, type HkUsageFlowRosterEntry } from "@celestia-island/hikari";

const models: HkUsageFlowRosterEntry[] = [
  { label: "opus" },
  { label: "sonnet" },
  { label: "haiku" },
  { label: "embed" },
];

const rows: HkUsageFlowRow[] = [
  { source: "key:ada", middle: "edge-eu", target: "sonnet", value: 420_000 },
  { source: "key:ada", middle: "edge-eu", target: "opus", value: 120_000 },
  { source: "key:grace", middle: "edge-us", target: "sonnet", value: 310_000 },
  { source: "key:grace", middle: "edge-us", target: "haiku", value: 260_000 },
  { source: "key:linus", middle: "edge-us", target: "embed", value: 90_000 },
  { source: "key:ops-nightly", middle: "edge-apac", target: "haiku", value: 60_000 },
];

export default () => (
  <div style={{ width: "720px" }}>
    <HkUsageFlow
      rows={rows}
      models={models}
      maxNodes={2}
      othersLabel="Others"
      labelMaxChars={14}
      width={720}
      height={340}
    />
  </div>
);
```

Avec `maxNodes={2}`, la colonne amont garde ses deux plus grandes barres et replie `edge-apac` dans « Others » ; la colonne des modèles fait de même, et la légende liste encore les quatre modèles enregistrés avec le trafic que chacun a réellement porté.

## Nombres, couleurs et la face vide

`formatValue` met en forme chaque nombre de la légende et chaque indice ; omettez-le et le `toLocaleString()` de la locale d'exécution est utilisé, et c'est pourquoi un hôte qui épingle une locale passe son propre formateur. La colonne de pourcentage de la légende vient de `formatFlowPercent` appliqué à la part **non arrondie**, pour que les lignes puissent être re-sommées sans dérive.

`colors` supplante l'échelle sémantique intégrée (des expressions de jetons de thème). La pastille de légende, le remplissage des barres et le remplissage des rubans lisent tous la même couleur résolue, si bien qu'une surcharge unique suffit. `showLegend={false}` abandonne la table mais garde le nom accessible du diagramme — qui retombe alors sur la chaîne de résumé des parts de la légende elle-même.

```hikari tsx
import { HkUsageFlow, type HkUsageFlowRow, type HkUsageFlowRosterEntry } from "@celestia-island/hikari";

const models: HkUsageFlowRosterEntry[] = [{ label: "sonnet" }, { label: "embed" }];

// "embed" is registered but carried no traffic in this window: it renders
// an idle legend row at 0 while the chart draws only what happened.
const rows: HkUsageFlowRow[] = [
  { source: "key:ada", middle: "edge-eu", target: "sonnet", value: 12_480 },
  { source: "key:grace", middle: "edge-us", target: "sonnet", value: 8_120 },
];

const money = (value: number): string => `$${(value / 1_000).toFixed(2)}`;

export default () => (
  <div style={{ width: "640px" }}>
    <HkUsageFlow rows={rows} models={models} width={640} height={300} formatValue={money} emptyText="No usage in this window" />
  </div>
);
```

Passez-lui `rows={[]}` et le composant bascule sur `hk-usage-flow--empty` : la ligne `emptyText`, plus la table du registre quand il en a été fourni pour que « tous les modèles enregistrés » ait encore une réponse. Cette branche lit chaque ligne comme `0%` et `--idle`, ce qui est l'état honnête, pas une erreur. La face vide réserve l'empreinte du graphique selon ses proportions (la même surface qu'occuperait le graphique à la largeur du conteneur) et la légende du registre passe à la ligne en dessous.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `rows` | `asPropType<readonly HkUsageFlowRow[]>(Array)` | — | ✓ |
| `models` | <code>asPropType&lt;readonly HkUsageFlowRosterEntry[] &#124; null&gt;(Array)</code> | `null` | — |
| `formatValue` | `Function as PropType<(value: number) => string>` | `null` | — |
| `width` | `Number` | `960` | — |
| `height` | `Number` | `420` | — |
| `maxNodes` | `Number` | `10` | — |
| `othersLabel` | `String` | `"Others"` | — |
| `labelMaxChars` | `Number` | `28` | — |
| `colors` | <code>asPropType&lt;readonly string[] &#124; null&gt;(Array)</code> | `null` | — |
| `showLegend` | `Boolean` | `true` | — |
| `emptyText` | `String` | `"No data"` | — |
| `ariaLabel` | `String` | `null` | — |

<!-- api:end -->

## Accessibilité

- Quand il y a des données, le `<svg>` de style camembert est `role="img"` et possède le nom accessible : `ariaLabel` quand il est donné, sinon un résumé des parts construit depuis la légende (« sonnet 71%, embed 0% »). Les `aria-label` par barre sont délibérément absents — un sous-arbre de rôle `img` est présentatif, donc ils seraient du balisage mort.
- La table de légende sous le diagramme est du vrai texte (des lignes `ul` / `li` avec un libellé, une valeur et un pourcentage) et **est** la ventilation accessible. Gardez `showLegend` actif sauf si l'hôte rend les mêmes nombres ailleurs.
- Dans la face vide, la racine est un `role="group"` avec `ariaLabel` (ou sans aucun nom) et l'`emptyText` dedans ; les lignes de légende listent encore chaque modèle à `0`.
- Les indices de survol passent par `data-hint`, la convention de la famille — il n'y a ni bulle `title` native ni bibliothèque de diagrammes, donc rien ne s'ouvre de lui-même et rien ne piège le focus.
- Rien n'est focalisable : ni une barre ni une ligne de légende ne prend le focus, si bien qu'un utilisateur au clavier lit la table, pas le diagramme.

## Composants associés

- [DonutChart](./donut-chart.md) — la ventilation de part à deux niveaux, quand une troisième dimension serait plus de diagramme que la page n'en peut lire.
