---
title: En-tête de section
icon: heading
component:
  layer: layer2
  group: scroll-layout
  order: 70
  vue: HkSectionHeader
---

# SectionHeader En-tête de section

`HkSectionHeader` est l'en-tête standard d'une section : un petit titre en demi-gras, une description d'une ligne facultative en dessous, un groupe d'actions de queue et, facultativement, une icône de tête et un compte à côté du titre. Il existe parce que la même anatomie a été improvisée des dizaines de fois chez les consommateurs, avec des tailles et des espacements légèrement différents ; un composant remplace cette famille, et c'est pourquoi il livre une forme Vue et aucun miroir Rust.

- Un en-tête qui possède aussi un corps — un panneau avec marge intérieure, sa propre bordure et son pied — est un [HkSectionCard](./section-card.md) ; ce composant est la seule rangée de légende, pour les panneaux dont l'hôte dessine déjà l'habillage.
- Un bloc de contenu entier avec son propre titre, sa description et son corps est `Section` côté Rust.
- Le niveau du titre est `level` ; quand la légende ne doit pas du tout rejoindre le plan du document, passez `level="div"`.

## Importation

```tsx
import { HkSectionHeader } from "@celestia-island/hikari";
```

Il n'y a pas de pendant Rust : `packages/components/src` ne porte aucun `SectionHeader`, donc un hôte Rust assemble la même rangée avec son propre `h3` et une rangée flex.

## Variantes

Trois variantes, `default` (l'idiome dominant), `micro` (un minuscule surtitre en capitales pour les panneaux denses) et `mono` (l'idiome de légende monospace qu'utilisent les registres et les rails de détail). Chaque variante est une classe sur la racine, `hk-section-header-{variant}`, et elle ne restyle que la ligne de titre — la rangée, la description et les actions gardent leurs positions dans les trois.

```hikari tsx
import { HkSectionHeader } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkSectionHeader title="Token usage" description="Per model, this billing range." />
    <HkSectionHeader title="Environment" variant="micro" description="Read-only facts." />
    <HkSectionHeader title="request_id / 8f21" variant="mono" description="Copied from the gateway log." />
  </div>
);
```

## Description, compte et actions

`description` se rend comme son propre paragraphe sous la ligne de titre, et le slot `description` fait le même travail avec des nœuds plutôt qu'une chaîne — le prop l'emporte quand les deux sont fournis. `count` est un nombre de queue rendu à côté du titre (l'idiome « 12 total ») qui adopte la police monospace dans la variante `mono`. Le slot `actions` est poussé au bord de queue de la rangée de titre et c'est là que va un petit bouton ou une bascule ; il ne se rend que si le slot est utilisé. `dense` resserre l'espace entre la ligne de titre et la description pour les panneaux compacts.

Le prop `icon` prend un composant et se rend dans un span atténué à 15 px, pour que l'en-tête puisse porter une petite marque de tête sans que l'hôte dessine sa propre rangée. Le prop est un composant plutôt qu'un nom d'icône : l'exemple passe une petite fonction de rendu, et un export lucide fonctionne de la même façon.

```hikari tsx
import { HkSectionHeader, HkButton } from "@celestia-island/hikari";
import { Layers } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkSectionHeader
      title="Members"
      count="12 total"
      description="Everyone with access to this workspace."
      v-slots={{ actions: () => <HkButton size="sm" variant="secondary">Invite</HkButton> }}
    />
    <HkSectionHeader
      title="Deployments"
      dense
      icon={Layers}
      v-slots={{ actions: () => <HkButton size="sm">Redeploy</HkButton> }}
    />
  </div>
);
```

## Niveau du titre

`level` choisit l'élément avec lequel le titre est dessiné : `h2`, `h3` (par défaut) ou `div`. Les deux premiers gardent la légende dans le plan du document — choisissez le niveau qui convient sous les titres propres à la page — et `div` garde le style visuel en retirant la légende du plan, ce qui est le bon choix quand la région environnante porte déjà le nom accessible.

```hikari tsx
import { HkSectionHeader } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkSectionHeader level="h2" title="Account" description="Outline level two." />
    <HkSectionHeader level="h3" title="Sessions" description="Outline level three, the default." />
    <HkSectionHeader level="div" title="Metadata" description="Styled as a heading, not one in the outline." />
  </div>
);
```

## Interaction

L'en-tête ne possède aucun état, et son seul événement propre est le verbe d'ajout local : `add` émet `add` quand le bouton plus standard est pressé. Tout ce qui est dans le slot `actions` reste le contrôle propre à l'hôte, câblé par lui. La scène ci-dessous y place un `HkButton` ordinaire et compte ses pressions au site d'appel, ce qui est tout le contrat d'interaction du slot.

```hikari tsx
import { ref } from "vue";
import { HkSectionHeader, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "420px" };

export default () => {
  const exportsRun = ref(0);
  return (
    <div style={column}>
      <HkSectionHeader
        title="Exports"
        count={exportsRun.value === 0 ? undefined : `${exportsRun.value} run`}
        dense
        v-slots={{
          actions: () => (
            <HkButton size="sm" onClick={() => { exportsRun.value += 1; }}>
              Export
            </HkButton>
          ),
        }}
      />
    </div>
  );
};
```

## Verbe d'ajout local

`add` rend le verbe d'ajout local standardisé : un bouton icône plus fantôme de 24 px au bord initial du groupe d'actions, qui émet `add`. Un bouton d'icône seule doit annoncer sur quoi il agit, donc son nom accessible prend par défaut le `title` de la section (`addLabel` le remplace) et `addDisabled` le désactive. Les `actions` personnalisées se rendent après lui. C'est la grammaire du « ajouter un de plus » d'une liste dans les éditeurs, dialogues, assistants et cartes : le bouton d'ajout étiqueté sous la liste est la forme retirée. Une création au niveau page appartient toujours à la barre d'actions de la page, jamais ici.

```hikari tsx
import { ref } from "vue";
import { HkSectionHeader } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "420px" };

export default () => {
  const templates = ref(["https://example.com/a.css"]);
  return (
    <div style={column}>
      <HkSectionHeader
        title="Mirror URL templates"
        variant="micro"
        add
        addDisabled={templates.value.length >= 8}
        onAdd={() => { templates.value.push("https://example.com/new.css"); }}
      />
    </div>
  );
};
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `title` | `String` | — | ✓ |
| `level` | <code>String as PropType&lt;"h2" &#124; "h3" &#124; "div"&gt;</code> | `"h3"` | — |
| `description` | `String` | `undefined` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `count` | `String` | `undefined` | — |
| `variant` | `String as PropType<SectionHeaderVariant>` | `"default"` | — |
| `dense` | `Boolean` | `false` | — |
| `add` | `Boolean` | `false` | — |
| `addDisabled` | `Boolean` | `false` | — |
| `addLabel` | `String` | `undefined` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `add` | `MouseEvent` |

<!-- api:end -->

**Émet** — `add` : le verbe d'ajout standard a été pressé (rendu seulement quand `add` est présent).

## Accessibilité

- Le titre est un vrai `h2` / `h3` par défaut, donc c'est ce entre quoi un utilisateur de lecteur d'écran saute ; gardez les niveaux cohérents avec le plan propre à la page, et ne recourez à `level="div"` que quand la région est déjà nommée par autre chose.
- `count` est un `span` dans l'élément de titre, si bien qu'un compte est lu comme partie du nom du titre (« Members 12 total »). Gardez-le assez court pour qu'il n'enterre pas le titre.
- `description` est un `<p>` à côté du titre plutôt qu'une partie de lui, donc un long texte d'aide n'allonge pas le nom du titre ; le slot `description` se comporte de la même façon.
- L'icône de tête est du balisage décoratif sans texte ni rôle, donc elle n'est jamais le seul indice de ce qu'est la section : c'est le titre qui porte le sens.
- Le verbe d'ajout est un bouton d'icône seule dont le nom accessible prend par défaut le titre de la section, donc il annonce la section sur laquelle il agit ; `addLabel` le remplace quand le nom du verbe doit différer du titre.

## Composants associés

- [SectionCard](./section-card.md) — la même anatomie de légende enveloppée autour d'un corps avec marge, avec l'habillage d'en-tête et de pied.
- [Card](./card.md) — la surface simple ; donnez-lui un `title` quand la légende appartient à l'en-tête propre de la carte.
- `Section` — le pendant Rust pour un bloc titré entier, avec les props `title` et `description`.