---
title: Tag Étiquette
icon: tag
component:
  layer: layer1
  group: data-display
  order: 40
  vue: HkTag
---

# Tag Étiquette

`HkTag` est la puce Vue : un libellé compact codé par teinte pour un jeton, un filtre ou une sélection, avec un glyphe de tête facultatif et un bouton de fermeture facultatif dont le × le retire. Le bouton de fermeture est le bouton à icône standard de la bibliothèque à son échelon de 16 px, si bien que la puce et le reste de l'habillage partagent une seule grammaire de bouton. Recourez-y quand l'utilisateur peut voir — ou écarter — une entité attachée à quelque chose.

- Vue seulement : la racine de la crate n'a pas de miroir de cette page. Un composant Rust du même nom, `Tag`, est la surface de migration plus ancienne, au balisage différent ; il est documenté sur [Tag (ancien)](./tag-legacy.md), et les deux ne sont **pas** des miroirs l'un de l'autre.
- Un statut statique qui ne peut pas être écarté est une [Badge](./badge.md).
- Un champ qui collecte plusieurs étiquettes dans une valeur tableau est [HkTagInput](./tag-input.md) ; il compose des puces comme celle-ci à l'intérieur du champ.

## Importation

```tsx
import { HkTag } from "@celestia-island/hikari";
```

Le nom Vue est exporté à la fois comme `HkTag` et comme l'alias court `HTag` ; les exemples utilisent `HkTag`. L'élément est un `<span>`, si bien qu'une étiquette qui serait aussi un bouton ou un lien est une composition construite par l'hôte, pas un prop.

## Variantes

Six teintes : `default`, `primary`, `success`, `warning`, `danger` et `info`. Chacune règle la teinte, l'encre et la bordure de la puce depuis la palette du thème.

```hikari tsx
import { HkTag } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkTag>Default</HkTag>
    <HkTag variant="primary">Primary</HkTag>
    <HkTag variant="success">Success</HkTag>
    <HkTag variant="warning">Warning</HkTag>
    <HkTag variant="danger">Danger</HkTag>
    <HkTag variant="info">Info</HkTag>
  </div>
);
```

## Tailles et glyphe de tête

`size` a deux paliers, `sm` et `md` (par défaut). Le slot `#icon` se rend dans un `span.hk-tag-icon` avant le texte, à opacité réduite, et il est dimensionné par le glyphe que vous y placez — la puce elle-même n'a aucun prop d'icône.

```hikari tsx
import { HkTag } from "@celestia-island/hikari";
import { HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkTag size="sm">Small</HkTag>
    <HkTag>Medium</HkTag>
    <HkTag variant="primary" v-slots={{ icon: () => <HkIcon name="Star" size={16} /> }}>
      Starred
    </HkTag>
    <HkTag variant="info" v-slots={{ icon: () => <HkIcon name="Info" size={16} /> }}>
      Info
    </HkTag>
  </div>
);
```

## Fermeture

`closable` ajoute le bouton de fermeture, qui émet `close` sur une pression et ne fait rien d'autre de lui-même — la puce ne se retire pas de la page, donc c'est l'hôte qui possède la liste et retire l'entrée. `closeLabel` devient l'`aria-label` de ce bouton ; le laisser absent garde le balisage antérieur au prop octet par octet, ce qui compte parce que le bouton est sinon sans nom.

L'exemple ci-dessous garde sa propre liste pour que le retrait soit visible : presser un × retire l'étiquette, et les étiquettes reviennent en rechargeant l'exemple.

```hikari tsx
import { ref } from "vue";
import { HkTag } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => {
  const topics = ref(["design", "widgets", "release"]);
  return (
    <div style={row}>
      {topics.value.map((topic) => (
        <HkTag
          key={topic}
          variant="primary"
          closable
          closeLabel={`Remove ${topic}`}
          onClose={() => {
            topics.value = topics.value.filter((entry) => entry !== topic);
          }}
        >
          {topic}
        </HkTag>
      ))}
      <HkTag closable={false}>{topics.value.length} left</HkTag>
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
| `variant` | `String as PropType<TagVariant>` | `"default"` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |
| `closable` | `Boolean` | `false` | — |
| `closeLabel` | `String` | `undefined` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `close` | — |

<!-- api:end -->

## Accessibilité

- La puce est un `<span>` sans rôle : elle n'est pas focalisable et n'ajoute rien à l'ordre de tabulation. Seul le bouton de fermeture est atteignable, et il est le bouton à icône, donc il prend le focus comme le reste de l'habillage.
- Le bouton de fermeture n'a pas de texte visible, donc son nom doit venir de `closeLabel`. Sans lui, le bouton est annoncé comme un bouton sans nom ; un utilisateur de lecteur d'écran ne peut pas distinguer « Remove release » de « Remove widgets ».
- Ne mettez pas de contenu interactif autre que le bouton de fermeture dans une étiquette : un lien ou un bouton imbriqué dans une puce non interactive se lit comme un contrôle égaré.
- Le texte est le libellé ; la teinte n'est jamais le message, donc gardez le sens dans les mots.

## Composants associés

- [Tag (ancien)](./tag-legacy.md) — la surface de migration Rust du même nom, qui n'est pas un miroir de cette puce.
- [Badge](./badge.md) — un libellé statique codé par teinte, sans bouton de fermeture.
- [HkTagInput](./tag-input.md) — le champ qui transforme une liste d'étiquettes en valeur tableau.
- [HkCornerBadge](./corner-badge.md) — une marque ancrée au coin d'un autre élément.
