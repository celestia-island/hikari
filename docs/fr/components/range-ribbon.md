---
title: Ruban d'intervalle
icon: waves
component:
  layer: layer3
  group: canvas-visualization
  order: 320
  vue: HkRangeRibbon
---

# RangeRibbon Ruban d'intervalle

`HkRangeRibbon` est une cascade en ruban de séquence sur deux couches projetées depuis une seule séquence fournie par l'hôte. La couche supérieure (`data-layer="minimap"`) est une bande compacte qui peint les segments de chaque voie rognés au **domaine** et ne suit jamais la fenêtre, si bien que l'endroit que vous regardez reste localisable ; elle possède la surface de brossage, le cadre de fenêtre, les deux voiles extérieurs, les deux poignées de bord et le bouton de réinitialisation. La couche inférieure (`data-layer="detail"`) est la liste de voies plus haute, centrée sur la fenêtre sélectionnée, avec la piste normalisée sur cette fenêtre.

- Recourez-y quand une longue séquence a une structure qu'il faut pouvoir désigner — les images d'un replay, les créneaux d'un planning, le décaissement d'un budget — et que le lecteur doit en choisir une sous-plage sans perdre le tout.
- Le ruban ne possède **aucun vocabulaire de contenu** : `lanes` est votre structure de lignes, `segments` en sont les parties, et `domain` est l'axe sur lequel on les mesure (`[0, 1]` par défaut, le familier 0 %…100 %).
- Le mode `minimal` est la barre de plage à deux poignées nue, sans lignes de voie ni couche de détail, pour une valeur de formulaire plutôt qu'un diagramme. Un simple montant d'avancement est un `HkProgressBar` ; un diagramme de série temporelle est un [TrendChart](./trend-chart.md).

## Importation

```tsx
import {
  HkRangeRibbon,
  type RibbonLane,
  type RibbonSegment,
  type RibbonTone,
} from "@celestia-island/hikari";
```

`HkRangeRibbon` n'a **aucun pendant Rust** : la crate ne livre aucun `RangeRibbon`, donc une page Rust n'obtient la barre qu'en hébergeant l'île Vue. Les trois sections ci-dessous sont pour cette raison entièrement en barrières TSX.

## Voies, segments et l'axe du domaine

Une voie est `{ key, label }` et un segment est `{ id, lane, start, end, label }` plus un `tone` facultatif (`success` / `secondary` / `warning` / `error` / `muted`), un `status` (`pending` / `error`), un `kind` libre transmis comme `data-kind` pour les accroches de style, et une carte `tip` (`{ title, lines? }`) montrée au survol ou au focus.

`start` et `end` sont des **coordonnées absolues sur l'axe du domaine de l'appelant**, jamais des fractions de la vue zoomée. Une fenêtre de `[0.35, 0.67]` commence le détail à 0 et le termine à 100 % quelle que soit la place du domaine ; avec l'axe par défaut, ces coordonnées sont le familier 35 %…67 %. Le contenu hors du domaine est rogné, et l'espace dedans que le contenu ne remplit pas reste blanc — une amorce de 10 % est simplement une amorce blanche.

```hikari tsx
import { HkRangeRibbon, type RibbonLane, type RibbonSegment } from "@celestia-island/hikari";
import { ref } from "vue";

const lanes: RibbonLane[] = [
  { key: "edge-eu", label: "edge-eu" },
  { key: "edge-us", label: "edge-us" },
  { key: "edge-apac", label: "edge-apac" },
];

const segments: RibbonSegment[] = [
  { id: "eu-1", lane: "edge-eu", start: 0, end: 0.22, label: "deploy", tone: "success" },
  { id: "eu-2", lane: "edge-eu", start: 0.22, end: 0.35, label: "drain", tone: "warning" },
  { id: "eu-3", lane: "edge-eu", start: 0.35, end: 0.72, label: "steady", tone: "success" },
  { id: "us-1", lane: "edge-us", start: 0.05, end: 0.28, label: "deploy", tone: "success" },
  { id: "us-2", lane: "edge-us", start: 0.4, end: 0.48, label: "incident", tone: "error", status: "error" },
  { id: "us-3", lane: "edge-us", start: 0.48, end: 0.9, label: "steady", tone: "success" },
  { id: "apac-1", lane: "edge-apac", start: 0.12, end: 0.6, label: "ramp", tone: "secondary" },
  { id: "apac-2", lane: "edge-apac", start: 0.6, end: 1, label: "steady", tone: "success" },
];

const window = ref<number[] | null>([0.3, 0.55]);

export default () => (
  <div style={{ width: "720px" }}>
    <HkRangeRibbon
      lanes={lanes}
      segments={segments}
      window={window.value}
      onWindowChange={(next: [number, number] | null) => { window.value = next; }}
    />
  </div>
);
```

`window` est contrôlée quand vous la passez et non contrôlée quand vous l'omettez entièrement (`undefined`), et `window === null` est une vue complète contrôlée. Parce que la valeur émise est toujours en coordonnées de domaine, vous pouvez filtrer votre propre liste de lignes avec elle sans la modifier — aucun remise à l'échelle côté hôte.

## Brossage, clavier et réinitialisation

Glissez sur la bande pour brosser une nouvelle fenêtre, glissez une des poignées de bord pour la redimensionner, et réinitialisez avec le bouton de réinitialisation, un double-clic sur la bande, Échap n'importe où dans le ruban, ou Début tant que la surface de plage (bande, poignée ou bouton de réinitialisation) détient le focus. La bande elle-même est un `role="slider"` focalisable : les flèches font glisser la fenêtre et Maj plus flèches la redimensionnent, par pas de 5 % de l'étendue de l'axe. Chaque poignée est un curseur à elle et ne pousse que son propre bord.

`minWindow` est le plancher de largeur de fenêtre en unités de domaine (`0.02` par défaut), plafonné à l'étendue de l'axe. `windowEnabled={false}` est le coupe-circuit : le ruban devient une vue statique sur tout le domaine, une fenêtre fournie est ignorée, et chaque affordance de fenêtre — poignées, voiles, réinitialisation — disparaît.

```hikari tsx
import { HkRangeRibbon, type RibbonLane, type RibbonSegment } from "@celestia-island/hikari";
import { ref } from "vue";

const lanes: RibbonLane[] = [
  { key: "cpu", label: "cpu" },
  { key: "io", label: "io" },
];

const tones = ["success", "warning", "error", "secondary"] as const;
const segments: RibbonSegment[] = lanes.flatMap((lane, laneIndex) =>
  Array.from({ length: 14 }, (_, i) => ({
    id: `${lane.key}-${i}`,
    lane: lane.key,
    start: i / 14,
    end: (i + 1) / 14,
    label: `${lane.label} ${i + 1}`,
    tone: tones[(i + laneIndex) % tones.length],
    tip: { title: `${lane.label} slot ${i + 1}`, lines: [`${Math.round((i / 14) * 100)}% – ${Math.round(((i + 1) / 14) * 100)}%`] },
  })),
);

const window = ref<number[] | null>(null);
const selected = ref<string | null>(null);

export default () => (
  <div style={{ display: "grid", gap: "12px", width: "640px" }}>
    <HkRangeRibbon
      lanes={lanes}
      segments={segments}
      window={window.value}
      selectedId={selected.value}
      minWindow={0.08}
      onWindowChange={(next: [number, number] | null) => { window.value = next; }}
      onSelect={(id: string) => { selected.value = id; }}
    />
    <p style={{ margin: 0, fontSize: "12px" }}>
      {window.value ? `window ${window.value[0].toFixed(2)} – ${window.value[1].toFixed(2)}` : "no window (full view)"}
      {selected.value ? ` · selected ${selected.value}` : ""}
    </p>
  </div>
);
```

Un segment est un `role="button"` avec `tabindex={0}` qui émet `select` au clic et à Entrée ou Espace, si bien que les deux canaux dont un lecteur a besoin — choisir une plage, choisir un segment — existent tous deux. `selectedId` appartient à l'hôte : renvoyez l'id et le segment se peint comme sélectionné.

## L'axe, `headroom` et le mode minimal

`domain` est l'axe sur lequel tout se mesure. Il est assaini : deux nombres finis avec une étendue positive, une paire inversée est triée, et tout le reste (pas un tableau, membres non finis, largeur nulle) retombe sur l'axe unitaire. C'est ainsi qu'on exprime un budget à 200 % (`[0, 2]`), un axe centré (`[-0.5, 1.5]`) ou une fenêtre d'intérêt zoomée (`[0.2, 0.8]`).

`headroom` est le raccourci **déprécié** pour le cas de queue d'axe : une valeur positive signifie que l'axe est `[0, 1 + headroom]`, donc la lecture « 110 % » s'écrit `headroom={0.1}`, et un `domain` valide l'emporte sur lui. Il est compatible à la source avec l'ancien prop mais délibérément **pas compatible en comportement** : il n'y a aucun bornage de queue spécial, tout le ruban lit `[0, 1 + headroom]` comme système de coordonnées, si bien que l'ancienne queue réservée devient de l'axe sélectionnable et que c'est la fin de l'axe — et non le contenu à 100 % — qui est l'état de réinitialisation. Le nouveau code devrait passer `domain`.

`minimal` supprime les lignes de voie de la mini-carte et toute la couche de détail tout en gardant la barre nue dans le conteneur d'ensemble. `segments` et `selectedId` sont ignorés dans ce mode — il n'y a aucun DOM de segment dans lequel choisir — et les poignées ne se peignent que pour une fenêtre non nulle, donc une lecture contrôlée « tout est sélectionné » veut `window={[0, 1]}` sur le domaine par défaut.

```hikari tsx
import { HkRangeRibbon } from "@celestia-island/hikari";
import { ref } from "vue";

const low = ref(0);
const high = ref(1);

export default () => (
  <div style={{ display: "grid", gap: "16px", width: "420px" }}>
    <HkRangeRibbon
      minimal
      lanes={[]}
      segments={[]}
      domain={[0, 1]}
      window={[low.value, high.value]}
      onWindowChange={(next: [number, number] | null) => {
        if (!next) { low.value = 0; high.value = 1; return; }
        low.value = next[0];
        high.value = next[1];
      }}
    />
    <p style={{ margin: 0, fontSize: "12px" }}>
      budget window {Math.round(low.value * 100)}% – {Math.round(high.value * 100)}%
    </p>
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `lanes` | `Array as PropType<RibbonLane[]>` | — | ✓ |
| `segments` | `Array as PropType<RibbonSegment[]>` | — | ✓ |
| `selectedId` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `window` | <code>Array as PropType&lt;number[] &#124; null&gt;</code> | `undefined` | — |
| `windowEnabled` | `Boolean` | `true` | — |
| `minWindow` | `Number` | `MIN_WINDOW_FALLBACK` | — |
| `domain` | <code>Array as PropType&lt;number[] &#124; null&gt;</code> | `undefined` | — |
| `headroom` | `Number` | `0` | — |
| `minimal` | `Boolean` | `false` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `select` | `string` |
| `windowChange` | <code>WindowRange &#124; null</code> |

<!-- api:end -->

## Accessibilité

- La bande est `role="slider"` avec `aria-orientation="horizontal"`, `aria-valuemin` / `aria-valuemax` / `aria-valuenow` et un `aria-valuetext` nommant les deux extrémités de la fenêtre (« 35% – 67% »), nommée par `aria-label` (« Observation range ») et décrite par un élément d'indication qui porte l'instruction de glisser. Avec `windowEnabled={false}`, elle devient `aria-disabled="true"` et son tabindex tombe à `-1`.
- Les deux poignées de bord sont des `role="slider"` à elles, nommées « Window start » et « Window end », chacune avec ses propres min / max / now pour que la paire ne puisse pas se dépasser en silence.
- Les segments sont `role="button"` et prennent le focus : Entrée et Espace émettent `select`, et survoler ou focaliser un segment fait flotter sa carte d'indice comme `role="tooltip"`. L'indice est de la décoration — c'est le libellé propre au segment qui est le nom accessible.
- Échap est remis à l'hôte quand le ruban n'a aucune fenêtre et aucun glisser vivant, pour qu'un dialogue au-dessus du ruban se ferme toujours au premier Échap. Début ne réinitialise que tant que la surface de plage détient elle-même le focus, ce qui garde intact le comportement natif de Début dans un segment focalisé.
- La colonne de libellés est mesurée en JS et publiée comme variable CSS de racine, si bien que les deux couches commencent au même x en ligne ; un hôte qui remplace le style des libellés garde l'alignement tant qu'il ne les cache pas.

## Composants associés

- [TrendChart](./trend-chart.md) — la même idée de fenêtre sous forme de diagramme, quand le lecteur a besoin de la forme des valeurs plutôt que de la structure de la séquence.
