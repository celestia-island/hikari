---
title: Carte thermique calendaire
icon: calendar-range
component:
  layer: layer3
  group: canvas-visualization
  order: 290
  vue: HkCalendarHeatmap
  rust: CalendarHeatmap
---

# CalendarHeatmap Carte thermique calendaire

`HkCalendarHeatmap` est une carte de chaleur calendaire à la GitHub : un carré par jour, un rail de jours de la semaine commençant le lundi, des marqueurs de mois et deux genres de cellules grisées qui ne prétendent jamais être des données. L'intensité se dérive de la valeur, elle n'est pas choisie par l'appelant : le niveau d'un jour est `ceil(value / max * 4)`, borné à `1…4`, et un jour nul ou négatif est au niveau `0` — le lavis vide, qui est délibérément d'une autre couleur que l'échelle des jetons primaires.

- Recourez-y quand la question est « à quoi cela ressemblait-il jour après jour sur des semaines ou des mois » — usage, dépenses, incidents, arrivées. On demande à la série d'être dense (du plus ancien au plus récent, remplie de zéros, aujourd'hui compris) ; c'est l'appelant qui possède la récupération, ce composant possède la grille.
- Il ne dessine **que des spans, aucun `<svg>` et aucun canevas**, donc chaque cellule est un vrai élément qu'un hôte peut interroger ou styler.
- Un seul nombre comme part d'un total est un [GaugeRing](./gauge-ring.md) ; une série sur une fenêtre glissante de minutes est un [TrendChart](./trend-chart.md).

## Importation

```tsx
import { HkCalendarHeatmap, type HkCalendarHeatmapDay } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CalendarHeatmap, HeatmapDay
use hikari_components::prelude::*; // CalendarHeatmapProps, rsx!, VNode
```

Les deux formes prennent des données simples et rendent du DOM : un jour est `{ date, value }` de chaque côté, avec `date` une chaîne ISO `YYYY-MM-DD`. Dans `rsx!`, chaque prop peut être omise — un `days` vide rend la grille vide plutôt que de lever.

## La série dense, les trous et l'échelle d'intensité

`days` est la série, `first` est la date de première activité du compte (ou `null` pour jamais), et *aujourd'hui* ferme la fenêtre — fourni implicitement par la forme Vue et par le prop `today` par la forme Rust. La grille est complétée en arrière jusqu'à son premier lundi et en avant jusqu'à un dimanche, pour qu'une fenêtre qui commence en milieu de mois atterrisse quand même sur une grille calendaire complète. Les cellules se rangent en trois genres :

- **jour** — une vraie valeur, peinte sur l'échelle de niveaux.
- **trou avant** — une date antérieure à `first` : le compte n'existait pas encore.
- **trou après** — une date postérieure à `today` : la fenêtre ne l'a pas atteinte.

### Comment les trois genres sont dessinés

Un trou est une cellule atténuée avec `data-gap` et `aria-hidden="true"` ; côté Vue, c'est aussi une cible de survol quand le slot `tooltip` existe, parce que « il n'y a pas de données pour cette date » est une réponse. Une date que le serveur a réellement livrée n'est **jamais** atténuée, même au-delà de `today` — une série qui tourne sur une horloge décalée garde ses données.

`max` épingle l'échelle d'intensité entre les fenêtres. Omettez-le et le maximum se dérive de `days`, ce qui veut dire qu'un mois calme et un mois chargé sont peints sur des échelles différentes ; un hôte qui change de plage passe le pic pour que les couleurs restent comparables.

```hikari tsx
import { HkCalendarHeatmap, type HkCalendarHeatmapDay } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const START = Date.UTC(2026, 0, 5); // Mon 2026-01-05
const frame: CSSProperties = { width: "780px" };

const days: HkCalendarHeatmapDay[] = [];
for (let i = 0; i < 12 * 7; i += 1) {
  const date = new Date(START + i * 86_400_000).toISOString().slice(0, 10);
  const weekday = new Date(START + i * 86_400_000).getUTCDay();
  const value = weekday === 0 || weekday === 6 ? 0 : ((i * 37) % 11) * 12;
  days.push({ date, value });
}

export default () => (
  <div style={frame}>
    <HkCalendarHeatmap days={days} first="2026-01-05" max={480} unit="calls" />
  </div>
);
```

```hikari rust
// Mon 2026-01-05 forward, one dense row per day (weekends zero-filled).
// Seven rows per Monday, weekends zero-filled. `heatmap_week` is the one
// helper both Rust examples share; it is plain date arithmetic on the ISO
// string, so a sample never needs a clock.
fn heatmap_week(monday: &str, week: usize) -> Vec<HeatmapDay> {
    let day_of_month = monday[8..10].parse::<usize>().unwrap_or(1);
    (0..7)
        .map(|offset| {
            let value = match offset {
                5 | 6 => 0.0,
                _ => (((week * 7 + offset) * 37) % 11) as f64 * 12.0,
            };
            HeatmapDay {
                date: format!("{}{:02}", &monday[..8], day_of_month + offset),
                value,
            }
        })
        .collect()
}

let starts = [
    "2026-01-05", "2026-01-12", "2026-01-19", "2026-01-26", "2026-02-02", "2026-02-09",
    "2026-02-16", "2026-02-23", "2026-03-02", "2026-03-09", "2026-03-16", "2026-03-23",
];
let days: Vec<HeatmapDay> = starts
    .iter()
    .enumerate()
    .flat_map(|(week, monday)| heatmap_week(monday, week))
    .collect();
rsx! {
    div { style: "width:780px",
        CalendarHeatmap {
            days,
            first: Some("2026-01-05".to_string()),
            max: Some(480.0),
            today: Some("2026-03-29".to_string()),
            unit: "calls".to_string(),
        }
    }
}
```

`today` est un prop côté Rust (pour qu'un hôte et ses tests puissent épingler l'horloge) et **pas un prop du tout en Vue**, qui lit la date UTC à chaque recalcul — l'en-tête du miroir consigne cela comme l'écart documenté. C'est pourquoi les cartes TSX ci-dessus ne passent rien et que la carte Rust épingle un jour explicite. `unit` ne décore que le titre de cellule (« March 4, 2026 · 120 calls ») ; il n'est peint nulle part ailleurs.

## Légende, barre d'outils et défilement

La rangée de tête est une légende — « Less », les cinq pastilles et « More » — plus ce que l'hôte met dans le slot `toolbar` à sa droite. C'est là que vont les onglets de plage : le composant lui-même n'a aucun concept de plage, il dessine exactement la série dense qu'on lui a remise.

La bande défile horizontalement par la barre en surcouche propre à la bibliothèque, jamais une native, et elle **s'ouvre sur le jour le plus récent** par défaut (`anchor="end"` est le défaut de Vue que ce miroir inscrit), parce qu'une grille large d'un an commencerait sinon au bord le plus ancien tout fané. La forme Vue expose `anchor` pour revenir à `start`, et se regare à la fin chaque fois que `days` change.

```hikari tsx
import { HkCalendarHeatmap, type HkCalendarHeatmapDay } from "@celestia-island/hikari";
import { ref } from "vue";

const START = Date.UTC(2026, 1, 2); // Mon 2026-02-02

function build(weeks: number): HkCalendarHeatmapDay[] {
  const out: HkCalendarHeatmapDay[] = [];
  for (let i = 0; i < weeks * 7; i += 1) {
    const date = new Date(START + i * 86_400_000).toISOString().slice(0, 10);
    out.push({ date, value: ((i * 13) % 9) * 4 });
  }
  return out;
}

const weeks = ref(26);
const series = build(26);

const tabs = [
  { label: "26 weeks", weeks: 26 },
  { label: "52 weeks", weeks: 52 },
];

export default () => (
  <div style={{ width: "700px" }}>
    <HkCalendarHeatmap
      days={series}
      first="2026-02-02"
      unit="requests"
      v-slots={{
        toolbar: () => (
          <div style={{ display: "flex", gap: "6px" }}>
            {tabs.map((tab) => (
              <button
                key={tab.label}
                type="button"
                onClick={() => { weeks.value = tab.weeks; }}
                aria-pressed={weeks.value === tab.weeks}
              >
                {tab.label}
              </button>
            ))}
          </div>
        ),
      }}
    />
  </div>
);
```

```hikari rust
fn heatmap_week(monday: &str, week: usize) -> Vec<HeatmapDay> {
    let day_of_month = monday[8..10].parse::<usize>().unwrap_or(1);
    (0..7)
        .map(|offset| HeatmapDay {
            date: format!("{}{:02}", &monday[..8], day_of_month + offset),
            value: (((week * 7 + offset) * 13) % 9) as f64 * 4.0,
        })
        .collect()
}

let days: Vec<HeatmapDay> = ["2026-02-02", "2026-02-09", "2026-02-16", "2026-02-23"]
    .iter()
    .enumerate()
    .flat_map(|(week, monday)| heatmap_week(monday, week))
    .collect();
rsx! {
    div { style: "width:700px",
        CalendarHeatmap {
            days,
            first: Some("2026-02-02".to_string()),
            today: Some("2026-08-01".to_string()),
            unit: "requests".to_string(),
            toolbar: Some(rsx! {
                div { style: "display:flex;gap:6px",
                    Button { size: ButtonSize::Sm, "26 weeks" }
                    Button { size: ButtonSize::Sm, "52 weeks" }
                }
            }),
        }
    }
}
```

La barre d'outils est un slot ordinaire des deux côtés : Rust prend un `Element` déjà bâti, Vue prend une fonction de rendu. Aucune forme ne donne d'état au slot — un commutateur de plage est la `ref` propre à l'hôte.

## Infobulles de survol, et ce que le miroir laisse de côté

Le slot `tooltip` de Vue décide du contenu d'**un seul popup de survol partagé et téléporté** pour toute la grille (charge `{ cell }`, le même `CalendarCell` que la grille rend). Cela compte à l'échelle d'une année : un popover naïf par cellule monterait environ 370 instances, donc le composant en possède un seul et le réancre à chaque image tant qu'il est visible. Sans le slot, le comportement plus ancien reste : les cellules de jour gardent leur `title` natif, les cellules de trou ne disent rien.

Le miroir Rust n'a **aucun slot d'infobulle et aucun moteur de popup** — ses cellules de jour portent le même `title` accessible (bâti depuis le même gabarit, avec les noms CLDR que fournit la couche de date de la crate) et ses cellules de trou restent muettes. Il n'a pas non plus de prop `anchor` : la bande s'ouvre toujours sur le jour le plus récent.

Deux autres différences à connaître avant de porter :

- **Locale.** Vue met en forme par `Intl.DateTimeFormat` avec une zone UTC explicite ; Rust met en forme par le `DateLocale` adossé à CLDR de `hikari_i18n`, choisi par le prop `language` (`None` = la langue du contexte i18n). Vue n'a pas de prop `language` — il suit son propre contexte.
- **Résumé `aria-label`.** Les deux bâtissent « Daily usage across N weeks » à partir de la même famille de clés i18n (`components.hk.calendarHeatmap.*` / `hikari::calendarHeatmap.*`), si bien que les deux grilles annoncent la même phrase.

```hikari tsx
import { HkCalendarHeatmap, type HkCalendarHeatmapDay } from "@celestia-island/hikari";

const START = Date.UTC(2026, 3, 6); // Mon 2026-04-06

const days: HkCalendarHeatmapDay[] = Array.from({ length: 35 }, (_, i) => ({
  date: new Date(START + i * 86_400_000).toISOString().slice(0, 10),
  value: i % 5 === 0 ? 0 : (i % 7) * 3,
}));

const describe = (cell: { kind: string; date: string; value?: number }): string =>
  cell.kind === "day" ? `${cell.date}: ${cell.value ?? 0} builds` : `${cell.date}: no data`;

export default () => (
  <div style={{ width: "520px" }}>
    <HkCalendarHeatmap
      days={days}
      first="2026-04-06"
      unit="builds"
      v-slots={{
        tooltip: ({ cell }: { cell: { kind: string; date: string; value?: number } }) => (
          <span>{describe(cell)}</span>
        ),
      }}
    />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `days` | `Array as PropType<HkCalendarHeatmapDay[]>` | — | ✓ |
| `first` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `unit` | `String` | `""` | — |
| `max` | <code>Number as PropType&lt;number &#124; null&gt;</code> | `null` | — |
| `cellSize` | `Number` | `14` | — |
| `cellGap` | `Number` | `3` | — |
| `anchor` | <code>String as PropType&lt;"start" &#124; "end"&gt;</code> | `"end"` | — |

### Rust

**Propriétés** — `CalendarHeatmap`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `days` | `Vec<HeatmapDay>` | `[]` | The dense daily series, oldest → newest, inclusive of today. |
| `first` | `Option<String>` | `None` | The account's first activity date (Vue: `first`, null = never). |
| `unit` | `String` | `""` | The unit the legend/tooltip names ("" = unitless values). |
| `max` | `Option<f64>` | `None` | Peak day pinned across windows; `None` derives it from `days`. |
| `cell_size` | `f64` | `14.0` | Square-cell scale (Vue: `cellSize`, default 14). |
| `cell_gap` | `f64` | `3.0` | Gap between cells (Vue: `cellGap`, default 3). |
| `today` | `Option<String>` | `None` | The UTC "today" the window is clamped against (Vue calls `todayIso()`); `None` = the host's UTC today. |
| `language` | `Option<hikari_i18n::Language>` | `None` | The label locale; `None` = the i18n context's active language. |
| `toolbar` | `Option<Element>` | `None` | The `toolbar` slot, right of the legend (range tabs / controls). |

<!-- api:end -->

## Accessibilité

- La grille est `role="img"` avec un `aria-label` nommant la plage (« Daily usage across N weeks »), et le rail de jours de la semaine est en `aria-hidden`. Un utilisateur de lecteur d'écran obtient donc une phrase de résumé et non 370 cellules — publiez les nombres ailleurs quand ils comptent.
- Les cellules de trou sont en `aria-hidden="true"` des deux côtés, donc « pas de données avant que le compte n'existe » est une distinction purement visuelle ; le même `aria-hidden` les garde entièrement hors de l'ordre de lecture.
- Les cellules de jour portent un `title`, pas un `aria-label` : le texte de l'infobulle atteint un lecteur d'écran comme description, pas comme nom de la cellule, et il n'y a aucun rôle qui rende une cellule individuelle adressable.
- Les titres de cellule localisés de la forme Rust viennent du même gabarit que ceux de la forme Vue (`{date} · {n} {unit}` / `{date} · {n}`), donc un titre lu d'un côté dit la même chose que de l'autre.
- La bande s'ouvre sur le jour le plus récent ; un utilisateur au clavier atterrit dans une région défilée horizontalement, donc gardez la plage intéressante atteignable sans glisser.

## Composants associés

- [GaugeRing](./gauge-ring.md) — la même lecture « part d'un total » pour un seul chiffre, quand une grille par jour est plus d'historique que la page n'en a besoin.
