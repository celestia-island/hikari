---
title: Quote Citation
icon: quote
component:
  layer: layer1
  group: typography
  order: 60
  vue: HkQuote
---

# Quote Citation

`HkQuote` est le bloc d'information façon citation Markdown : une barre d'accent verticale sur le bord de début en ligne, dans la couleur de la teinte, le message composé comme de la prose citée à côté, et une rangée d'actions facultative sous la prose. C'est la grammaire maison d'une surface qui a quelque chose à dire plutôt que quelque chose à montrer, et il n'a délibérément aucun habillage de carte — ni icône, ni arrière-plan, ni rayon, ni ombre. La barre *est* le visuel.

- Pour un passage de prose courante qui n'est pas un message, composez-le directement ; la citation est une déclaration avec une teinte, pas une variante typographique.
- Une touche clavier dans la prose est [HkKbd](./kbd.md), et une marque de direction en ligne est un glyphe façon [Arrow](./arrow.md) — ni l'une ni l'autre n'est une citation.
- La citation n'est pas une carte d'état vide : elle ne porte ni illustration ni remplissage. Quand le message doit remplir un corps, passez `fit="fill"` et laissez le bloc se centrer dans l'hôte plutôt que de faire croître l'habillage.

## Importation

```tsx
import { HkQuote } from "@celestia-island/hikari";
```

`HkQuote` ne détient aucun état propre : `title` est la ligne de tête, `description` est la prose de suite, le slot par défaut ajoute du corps supplémentaire et le slot `action` est la rangée discrète de boutons. C'est une région `role="note"` par défaut, et les props que vous ne déclarez pas — `role`, `class`, `aria-*` — passent à l'élément racine.

## Titre et description

`title` est l'énoncé cité lui-même — gras, encre primaire, une ligne par paragraphe. `description` est la suite atténuée et plus petite qui dit ce qu'il signifie ou où aller ensuite. Chacun ne se rend que lorsqu'il n'est pas vide, si bien qu'une citation d'une ligne est un `title` sans description et qu'aucun des deux textes ne laisse une ligne vide derrière lui.

Le slot par défaut se place sous les deux, dans la même colonne de corps, pour un lien, une courte liste ou un chiffre agrandi que les deux props ne peuvent pas exprimer.

```hikari tsx
import { HkQuote } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkQuote
      title="This panel has no content yet"
      description="Configure the data source, or let the agent generate a first draft."
    />
    <HkQuote title="Saved a moment ago" />
  </div>
);
```

## Teintes

`tone` ne sélectionne que la couleur de la barre : `primary` (par défaut), `neutral`, `danger`, `warning` et `success` correspondent chacun à un jeton de couleur maison, tandis que le texte garde les slots primaire et secondaire standard dans toutes les teintes. Une teinte est donc une affirmation sur le poids du message, pas une refonte.

Pour un message d'erreur, le rôle `note` par défaut du composant est une région passive, pas une annonce ; `role` n'est pas un prop déclaré, donc un site d'appel qui a besoin que le message soit lu à son apparition passe `role="alert"` comme attribut et le fallthrough de Vue l'emporte sur le défaut rendu. En TSX, cet attribut n'a pas de type : `vue-tsc` rejette `<HkQuote role="alert" …>` avec TS2322, donc un hôte Vue qui a besoin de l'annonce rend le composant via `h(HkQuote, { …, role: "alert" })` ou un gabarit d'enveloppe.

```hikari tsx
import { HkQuote } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkQuote tone="primary" title="A first draft is ready to review." />
    <HkQuote tone="neutral" title="Nothing changed in this run." />
    <HkQuote tone="warning" title="The export is older than the ledger." description="Re-run the export before publishing." />
    <HkQuote tone="danger" title="The import could not be read." description="Check the file header and try again." />
    <HkQuote tone="success" title="Import finished." />
  </div>
);
```

## Ajustement et actions

`fit` décide de ce que fait la boîte extérieure, jamais de l'aspect du bloc : `fill` (par défaut) fait prendre à la boîte toute la largeur et la hauteur de l'hôte et centre le bloc de citation à l'intérieur, ce qui est le cas « corps de panneau vide » ; `page` garde le bloc sur sa propre ligne, borné à une mesure confortable sur les écrans larges et centré horizontalement, pour une note autonome dans une colonne de contenu.

Le slot `action` rend une rangée enveloppante de boutons discrets sous la prose — « Edit panel » et « Retry » — et il est frère du corps, donc il garde l'espacement de la marque plutôt que l'espace plus serré à l'intérieur du corps.

```hikari tsx
import { HkButton, HkQuote } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const host: CSSProperties = { display: "grid", gap: "24px" };
const panel: CSSProperties = { height: "180px", border: "1px dashed #c8c8c8" };

export default () => (
  <div style={host}>
    <div style={panel}>
      <HkQuote
        fit="fill"
        title="No chart yet"
        description="Pick a metric and the panel draws itself."
      />
    </div>
    <HkQuote
      fit="page"
      tone="warning"
      title="The export is older than the ledger."
      v-slots={{
        action: () => (
          <>
            <HkButton size="sm" onClick={() => {}}>
              Re-run export
            </HkButton>
            <HkButton size="sm" variant="ghost" onClick={() => {}}>
              Dismiss
            </HkButton>
          </>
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
| `title` | `String` | `undefined` | — |
| `description` | `String` | `undefined` | — |
| `tone` | `String as PropType<HkQuoteTone>` | `"primary"` | — |
| `fit` | <code>String as PropType&lt;"page" &#124; "fill"&gt;</code> | `"fill"` | — |

<!-- api:end -->

## Accessibilité

- La racine est une région `role="note"`, si bien que la citation est atteignable comme aparté plutôt que comme texte de corps ; `note` n'est pas une région live, donc un message qui doit interrompre a besoin de `role="alert"` passé au site d'appel (voir Teintes — l'attribut n'a pas de type TSX).
- La barre d'accent est une décoration et chaque teinte garde les encres de texte standard, donc la couleur n'est jamais la seule chose à porter le message — dites le poids dans `title`.
- La barre se lit dans le sens d'écriture (`border-inline-start`), si bien que la citation suit le `dir` environnant au lieu de s'épingler à gauche.
- `fit` ne change que la mise en page : aucun élément focalisable n'est ajouté, et une citation sans slot `action` n'a aucune étape dans l'ordre de tabulation.
- La rangée d'actions est le balisage propre à l'appelant, donc les noms, rôles et anneau de focus de ses boutons relèvent des boutons ; `HkQuote` ne fait que les espacer.

## Composants associés

- [HkKbd](./kbd.md) — l'atome de touche clavier, pour un raccourci nommé dans un message cité.
- [Typography](./typography.md) — l'atome de texte Rust qui compose la prose qu'une citation porterait sinon.
- [Comment](./comment.md) — le bloc de commentaire, pour un message filé avec un auteur et un horodatage.
