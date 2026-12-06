---
title: Carte de modèle
icon: bot
component:
  layer: layer3
  group: onboarding-system
  order: 330
  vue: HkModelCard
---

# ModelCard Carte de modèle

`HkModelCard` est la carte de modèle dense d'une grille de modèles groupée par palier. C'est une coquille de présentation à quatre voies : une voie d'identité de tête (slot `title`), une voie d'actions facultative (`actions`), une légende facultative (`caption`, typiquement de quel fournisseur vient une carte fusionnée) et un pied facultatif (`footer`, indications d'usage et de capacité). Le palier de capacité repose sur la carte comme une bande de tête en retrait, dans l'une de trois couleurs ; c'est la seule chose que la carte interprète.

- Recourez-y quand un registre de modèles est montré en grille et que chaque entrée porte ses propres contrôles — un interrupteur de service étant le cas canonique. La carte reste en retrait : elle possède le cadre, l'accent et le survol, pas le contenu.
- `disabled` atténue la carte et retire l'accent mais **garde délibérément les contrôles opérables**, parce que l'interrupteur de service dedans est exactement ce qui la désactive. Ce n'est pas `pointer-events: none`.
- Un modèle avec son propre détail pleine page est un [PageHeader](./page-header.md) plus le corps que possède cette page ; la part d'usage d'un seul modèle est un [GaugeRing](./gauge-ring.md).

## Importation

```tsx
import { HkModelCard, type ModelCardTier } from "@celestia-island/hikari";
```

`HkModelCard` n'a **aucun pendant Rust** — cherchez une fonction `ModelCard` dans la crate, il n'y en a pas — donc les trois sections ci-dessous ne sont que des barrières TSX.

## La bande de palier et les quatre voies

`tier` vaut `deep`, `normal` ou `basic` et ne pilote que `--hk-model-card-accent`, la bande de 2 px en retrait sur le bord de tête : primaire, succès, et un voile atténué à 45 %. Laissez-le absent et aucune bande n'est peinte du tout — une carte sans palier est un état légitime, pas une valeur manquante. Le critère d'acceptation côté registre appartient à l'hôte (le registre de `HkUsageFlow`, par exemple, est d'une forme entièrement différente).

Les voies sont toutes des slots, et chacune disparaît quand elle ne rend rien : `actions` à droite du titre, `caption` sous la rangée haute, `footer` en bas. Une carte qui n'a qu'un titre est une carte qui n'a qu'un titre — il n'y a pas de bande vide.

```hikari tsx
import { HkModelCard, HkTag, type ModelCardTier } from "@celestia-island/hikari";

const tiers: { tier: ModelCardTier; name: string; caption: string; footer: string }[] = [
  { tier: "deep", name: "opus", caption: "edge-eu · merged", footer: "200k context · vision" },
  { tier: "normal", name: "sonnet", caption: "edge-us", footer: "200k context" },
  { tier: "basic", name: "haiku", caption: "edge-apac", footer: "32k context" },
];

export default () => (
  <div style={{ display: "grid", gap: "8px", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", width: "640px" }}>
    {tiers.map((entry) => (
      <HkModelCard
        key={entry.name}
        tier={entry.tier}
        v-slots={{
          title: () => <strong style={{ fontFamily: "var(--font-mono, monospace)" }}>{entry.name}</strong>,
          actions: () => <HkTag size="sm">{entry.tier}</HkTag>,
          caption: () => <span style={{ fontSize: "12px" }}>{entry.caption}</span>,
          footer: () => <span style={{ fontSize: "12px" }}>{entry.footer}</span>,
        }}
      />
    ))}
  </div>
);
```

## Désactivé, survolable et interactif

Trois drapeaux changent l'*aspect* de la carte et un change ce qu'elle *revendique* :

- `hoverable` (`true` par défaut) n'est que couleur de bordure au survol. La carte ne se transforme jamais, donc un survol ne déplace jamais un voisin et ne remet pas la grille en page — c'est une décision de produit consignée, pas un oubli.
- `disabled` atténue la carte (`opacity: 0.5`), retire l'accent et efface à la fois `data-hoverable` et `data-interactive` — mais laisse les pointeurs tranquilles.
- `interactive` ajoute la présentation cliquable : `cursor: pointer`, `user-select: none` et un contour `:focus-visible`. Il n'ajoute **pas** de rôle, de tabindex ni de gestion de touches — la carte reste un `div`, si bien qu'une carte interactive n'est atteignable et opérable que si l'hôte la câble.

```hikari tsx
import { HkModelCard } from "@celestia-island/hikari";

const cell = { display: "grid", gap: "8px", width: "220px" } as const;

export default () => (
  <div style={{ display: "flex", gap: "12px" }}>
    <div style={cell}>
      <HkModelCard
        tier="deep"
        v-slots={{ title: () => <strong>serving</strong> }}
      />
      <span style={{ fontSize: "12px" }}>default</span>
    </div>
    <div style={cell}>
      <HkModelCard tier="deep" disabled v-slots={{ title: () => <strong>paused</strong> }} />
      <span style={{ fontSize: "12px" }}>disabled</span>
    </div>
    <div style={cell}>
      <HkModelCard
        tier="normal"
        hoverable={false}
        v-slots={{ title: () => <strong>pinned</strong> }}
      />
      <span style={{ fontSize: "12px" }}>hoverable=false</span>
    </div>
  </div>
);
```

## L'événement de clic, et pourquoi `interactive` n'est que de la présentation

`HkModelCard` déclare exactement une émission, `click`, et elle se déclenche à **chaque** pression, que `interactive` soit posé ou non — le drapeau ne change que le curseur, le comportement de sélection et l'anneau de focus. L'événement porte le `MouseEvent` brut, donc un hôte qui cycle l'état au clic garde la sémantique (et le câblage d'accessibilité) de son côté.

C'est dit dans la documentation propre au prop et cela vaut d'être pris au pied de la lettre : une carte `interactive` sans rôle n'est pas un bouton. Les formes sûres sont (a) mettre un vrai contrôle dans le slot `actions` et laisser `interactive` coupé, ou (b) donner à l'hôte environnant un vrai bouton et laisser la carte être de la décoration. N'utilisez pas `interactive` en substitut de l'une ou l'autre.

```hikari tsx
import { HkModelCard } from "@celestia-island/hikari";
import { ref } from "vue";

const order = ["serving", "draining", "paused"];
const state = ref(0);

export default () => (
  <div style={{ display: "flex", alignItems: "center", gap: "12px", width: "420px" }}>
    <div style={{ flex: "1 1 auto" }}>
      <HkModelCard
        tier="normal"
        interactive
        onClick={() => { state.value = ((state.value ?? 0) + 1) % order.length; }}
        v-slots={{
          title: () => <strong>sonnet</strong>,
          caption: () => <span style={{ fontSize: "12px" }}>{order[state.value]}</span>,
        }}
      />
    </div>
    <button
      type="button"
      onClick={() => { state.value = ((state.value ?? 0) + 1) % order.length; }}
    >
      Cycle state
    </button>
  </div>
);
```

La carte pressée et le bouton au-dessus posent la même `ref` ; seul le bouton est opérable au clavier. C'est la démonstration honnête du drapeau : `interactive` donne le curseur et l'anneau, le vrai contrôle donne l'interaction.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `tier` | `String as PropType<ModelCardTier>` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `hoverable` | `Boolean` | `true` | — |
| `interactive` | `Boolean` | `false` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `click` | `MouseEvent` |

<!-- api:end -->

## Accessibilité

- La carte rend un `div` sans rôle, sans nom et sans tabindex dans tous les modes, `interactive` compris. Rien n'est annoncé d'elle au-delà du texte de ses slots.
- `data-interactive` livre un contour `:focus-visible`, mais aucun chemin de code ne focalise jamais la carte — le contour n'apparaît que si l'hôte rend l'élément focalisable lui-même.
- `disabled` est un état visuel (`data-disabled`, opacité, pas d'accent) ; il ne pose `aria-disabled` sur rien, si bien que les technologies d'assistance ne savent pas que le modèle est coupé. La légende visible devrait le dire en mots (« paused ») pour la même raison.
- La bande de palier est la seule différence entre `deep`, `normal` et `basic` — un canal de couleur seul. Exposez le palier en texte dans un slot quand la distinction porte du sens.
- Le gestionnaire de clic de la carte se déclenche sur toute la surface, donc un hôte qui place un vrai `<button>` dans le slot `actions` obtient deux cibles qui se chevauchent ; arrêtez la propagation dans le bouton ou omettez `interactive`.

## Composants associés

- [GaugeRing](./gauge-ring.md) — le chiffre par modèle qui va à côté d'un registre de ces cartes, quand « combien du quota » est la question que le pied de la carte ébauche.
