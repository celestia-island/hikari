---
title: PillToggleGroup Groupe de bascules en pastilles
icon: pill
component:
  layer: layer1
  group: choice-controls
  order: 70
  vue: HkPillToggleGroup
---

# PillToggleGroup Groupe de bascules en pastilles

`HkPillToggleGroup` est la piste segmentée de puces : une rangée de petits boutons basculants partageant un même habillage, où chaque puce peut être active en même temps. C'est le pendant multisélection d'une bande d'onglets — l'indicateur glissant d'un onglet dit « l'un d'entre eux », tandis que la teinte propre d'une puce dit « celle-ci est active, et ses voisines aussi peut-être ». Recourez-y quand une poignée de facettes indépendantes se basculent ensemble : une barre de filtres, un jeu de colonnes d'affichage, les surcouches d'une vue.

- Un choix dans une courte liste est un groupe [HkRadio](./radio.md), ou un contrôle segmenté ; cinq options ou plus qui doivent ouvrir une liste appartiennent à [HkSelect](./select.md).
- Un actif / inactif indépendant qui a besoin d'une légende appartient à [HkCheckbox](./checkbox.md) ; un simple commutateur dans une ligne de formulaire est un [HkSwitch](./switch.md).
- Une valeur unique le long d'une piste est un [HkSlider](./slider.md).

## Importation

```tsx
import { HkPillToggleGroup, type HkPillToggleGroupOption, type HkPillTone } from "@celestia-island/hikari";
```

Le groupe est délibérément mince : `selected` est la seule source de vérité et le composant ne la mute jamais — une pression rapporte `toggle(value)`, et c'est votre état qui réécrit le nouvel ensemble. La puce de tête facultative rapporte `all()` et c'est l'hôte qui décide ce que cela signifie : vider le filtre, ou tout choisir.

## Sélection et la puce « tout »

`options` est la liste, chaque entrée ayant une `value`, un `label` et facultativement un `icon` (un composant ou un vnode déjà bâti) et une `tone`. `selected` est un `Set` des valeurs choisies ; une puce est active quand sa valeur en fait partie, et la puce `allLabel` est active exactement quand rien n'est choisi — ce dont a besoin une facette qui signifie « aucune restriction ». Omettez `allLabel` et la puce de tête n'est pas rendue du tout.

```hikari tsx
import { defineComponent, ref } from "vue";
import { HkPillToggleGroup, type HkPillToggleGroupOption } from "@celestia-island/hikari";
import { Box, Circle, Triangle } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

const facets: HkPillToggleGroupOption[] = [
  { value: "solid", label: "Solid", icon: Box },
  { value: "outline", label: "Outline", icon: Circle },
  { value: "hidden", label: "Hidden", icon: Triangle },
];

export default defineComponent({
  setup() {
    const picked = ref(new Set<string>(["solid"]));

    return () => (
      <div style={column}>
        <HkPillToggleGroup
          label="Layers"
          options={facets}
          selected={picked.value}
          allLabel="All"
          onToggle={(value: string) => {
            const next = new Set(picked.value);
            if (next.has(value)) {
              next.delete(value);
            } else {
              next.add(value);
            }
            picked.value = next;
          }}
          onAll={() => {
            picked.value = new Set<string>();
          }}
        />
        <HkPillToggleGroup label="Layers" options={facets} selected={picked.value} />
      </div>
    );
  },
});
```

## Teintes

`tone` décide de la teinte qu'une puce porte tant qu'elle est active. Omettez-la — ou dites `primary` — pour le lavis primaire par défaut ; `success`, `secondary`, `warning`, `error` et `muted` reteintent la seule puce active, si bien qu'une barre de filtres peut garder l'identité de couleur de chaque facette pendant que toutes les puces partagent le même habillage. Une puce inactive reste atténuée quelle que soit sa teinte, ce qui garde la piste lisible quand la moitié est active.

```hikari tsx
import { HkPillToggleGroup, type HkPillTone, type HkPillToggleGroupOption } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

const lanes: HkPillToggleGroupOption[] = [
  { value: "ok", label: "Healthy", tone: "success" },
  { value: "slow", label: "Slow", tone: "warning" },
  { value: "down", label: "Down", tone: "error" },
  { value: "idle", label: "Idle", tone: "muted" },
];

export default () => (
  <div style={column}>
    <HkPillToggleGroup label="Lane status" options={lanes} selected={new Set(["ok", "slow"])} />
    <HkPillToggleGroup
      label="Lane status"
      options={lanes}
      selected={new Set(["down"])}
      disabled
    />
  </div>
);
```

## La piste déplaçable

La piste est une ligne qui épouse ses puces et se déplace quand elles débordent : la molette la déplace latéralement (un cran vertical est traduit sur l'axe horizontal), un glisser à la souris la déplace, un balayage tactile la fait défiler nativement. Quand la piste déborde, elle lève un marqueur `data-h-overflow` que l'hôte peut styler — le composant lui-même ne livre aucun fondu de bord. Une pression ne devient un déplacement qu'une fois le pointeur égaré de 5 px, si bien qu'un clic ordinaire bascule encore — et le clic qu'un déplacement laisse derrière lui est avalé exactement une fois, pour qu'un glisser ne bascule jamais une facette par accident. Sur téléphone, la piste se détend en un groupe qui revient à la ligne, où le déplacement n'est plus nécessaire.

La piste épouse ses puces plutôt que de remplir la voie, si bien qu'un groupe à deux options dans une cellule de tableau étroite cadre sa propre largeur au lieu d'une boîte bordée vide. `disabled` rend chaque puce inerte, puce « tout » comprise — un éditeur désactivé ne devrait pas offrir un commutateur que son hôte refuserait.

`renderTrailing` ajoute un nœud à vous après le libellé d'une puce — un appel par puce rendue, avec `null` pour la puce « tout » et la `value` de l'option pour les autres. Il est réévalué à chaque rendu, si bien que le nœud suit l'état que tient l'hôte : une flèche de sens de tri, un compte, une petite pastille.

```hikari tsx
import { HkPillToggleGroup, type HkPillToggleGroupOption } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const lane: CSSProperties = { maxWidth: "240px" };

const regions: HkPillToggleGroupOption[] = [
  { value: "north", label: "North" },
  { value: "south", label: "South" },
  { value: "east", label: "East" },
  { value: "west", label: "West" },
  { value: "central", label: "Central" },
  { value: "remote", label: "Remote" },
];

export default () => (
  <div style={lane}>
    <HkPillToggleGroup label="Regions" options={regions} selected={new Set(["east", "west"])} />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `label` | `String` | — | ✓ |
| `options` | `Array as PropType<HkPillToggleGroupOption[]>` | `() => []` | — |
| `selected` | `Object as PropType<Set<string>>` | `() => new Set<string>()` | — |
| `allLabel` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `renderTrailing` | <code>Function as PropType&lt;(value: string &#124; null) =&gt; VNode &#124; undefined&gt;</code> | `undefined` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `toggle` | `string` |
| `all` | — |

<!-- api:end -->

## Accessibilité

- La piste est un `role="group"` dont le nom accessible est `label` — obligatoire, parce qu'un groupe de puces sans libellé ne dit rien de ce qu'il bascule.
- Chaque puce est un `<button type="button">` natif et publie `aria-pressed`, si bien que son état actif / inactif est annoncé au lieu d'être déduit de la teinte ; la puce « tout » est un basculeur au même sens, pressé quand rien n'est choisi.
- Chaque puce est atteignable à la tabulation et s'active à Entrée ou Espace ; la piste ne prend aucun focus, et le déplacement est un geste de pointeur qui ne retire jamais une puce de l'ordre de tabulation.
- Les icônes sont des ajouts décoratifs au libellé : le nom d'une puce est toujours son texte, si bien qu'une option à icône seule n'est pas exprimable — donnez un `label` à chaque option.
- `disabled` pose l'attribut natif `disabled` sur toutes les puces, ce qui les retire de l'ordre de tabulation et dit aux technologies d'assistance qu'elles sont indisponibles.

## Composants associés

- [HkCheckbox](./checkbox.md) — des choix indépendants avec une légende chacun.
- [HkRadio](./radio.md) — un choix dans une courte liste.
- [HkSwitch](./switch.md) — un seul actif / inactif dans une ligne de formulaire.
- [HkSlider](./slider.md) — une valeur le long d'une piste continue.
- [HkSelect](./select.md) — une liste plus longue qui ouvre une surface.
- [HkButton](./button.md) — une action plutôt qu'un état.
