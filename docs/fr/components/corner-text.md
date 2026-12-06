---
title: Texte d'angle
icon: pilcrow-left
component:
  layer: layer3
  group: window-desktop
  order: 40
  vue: HkCornerText
---

# CornerText Texte d'angle

`HkCornerText` est une voie de texte pour un coin d'une bande d'en-tête ou de pied : un flux en ligne d'entrées qui s'aligne sur le coin, se coupe entre les entrées au lieu de l'intérieur, et se lit comme une encre discrète par défaut. Il existe parce que les voies de texte de la bande avaient dérivé en enveloppes flex par application qui comprimaient des lignes de conformité entières sur une seule rangée `nowrap` ou rognaient une seconde rangée hors d'une bande de hauteur fixe.

- Recourez-y chaque fois qu'un habillage porte du texte qui doit survivre à une fenêtre étroite : numéros d'enregistrement, une chaîne de version, un nom de système, une puce d'état sur la même voie.
- Une instance, c'est **une voie pour un coin**. Empiler deux instances en colonne donne à un coin deux rangées (identité au-dessus des enregistrements), chacune gardant l'alignement du coin.
- La voie n'est que du contenu : elle ne dessine ni fond, ni bordure, ni marge intérieure propre, donc ce n'est pas une pastille (voir [Badge](./badge.md)) et pas une pastille d'état.

Ce composant est **Vue uniquement** — la crate Rust n'a pas de miroir `CornerText`.

## Importation

```tsx
import { HkCornerText, type HkCornerTextEntry } from "@celestia-island/hikari";
```

Chaque prop est facultatif : `align` vaut `"start"`, `items` `[]`, `as` `"div"`, `muted` `true`, et `ariaLabel` est absent. La même voie se bâtit de deux façons — une liste `items` structurée, ou le slot par défaut avec des enfants en ligne arbitraires — et les deux se combinent, `items` d'abord.

## Alignement et retour à la ligne

`align` vaut `"start" | "center" | "end"` et couvre les six coins d'un en-tête ou d'un pied (gauche, centre et droite sur l'une ou l'autre bande). Il pilote **à la fois** la justification flex et l'alignement de texte des rangées coupées, si bien qu'une voie de coin droit dont les entrées débordent sur une seconde rangée colle encore au bord droit — le symptôme que le composant a été écrit pour corriger.

Chaque entrée est un atome `white-space: nowrap`. La voie se coupe **entre** les atomes et jamais à l'intérieur d'un, si bien qu'un numéro d'enregistrement ne peut jamais se rompre en milieu de séquence ; le nombre d'entrées et la largeur disponible décident du nombre de rangées que la voie prend. L'écart de rangée et l'écart de colonne sont distincts (`2px` et `var(--space-8, 0.5rem)`), et la voie est en `max-width: 100%` avec `min-width: 0`, pour qu'elle tienne dans son coin au lieu d'élargir la bande.

```hikari tsx
import { HkCornerText, type HkCornerTextEntry } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const filings: HkCornerTextEntry[] = [
  { key: "icp", text: "Example ICP 12345-1", href: "https://example.com/registry" },
  { key: "psb", text: "Example public-security 67890" },
  { key: "system", text: "Celestia console" },
];
const band: CSSProperties = { display: "grid", gap: "8px", width: "280px", padding: "8px", border: "1px dashed #ccc" };

export default () => (
  <div style={band}>
    <HkCornerText align="start" items={filings} />
    <HkCornerText align="center" items={filings.slice(0, 2)} />
    <HkCornerText align="end" items={filings.slice(2)} />
  </div>
);
```

Les trois instances partagent une bande délibérément étroite de `280px` : c'est tout l'intérêt du composant — la première voie coule sur deux ou trois rangées, chacune partant encore du bord gauche, tandis que les rangées de la voie `end` restent collées à droite.

## Entrées, liens et le cas vide

Une entrée est `{ key, text, href? }`. Avec `href`, elle se rend comme `a.hk-corner-text-entry[data-link="true"]`, s'ouvrant dans un nouvel onglet avec `rel="noopener noreferrer"` — le même contrat que suivent les enregistrements de conformité ailleurs dans la bibliothèque. Sans `href`, c'est un simple `span`.

`key` est la clé de liste et n'est pas rendue. Deux entrées peuvent partager un `text` tant que leurs clés diffèrent.

La voie **ne peint rien quand elle n'a rien à peindre**. Le test porte sur les nœuds rendus, pas sur l'existence du slot : une liste `items` de zéro entrée plus un slot qui renvoie `[]`, `null`, `false`, `""` ou une chaîne faite d'espaces ne produit aucun élément du tout, pour qu'un coin ne garde pas de boîte invisible avec des marges flex. Les nombres comptent toujours comme du contenu (`0` est réel), et tout élément ou composant compte même quand il ne rend rien de visible.

```hikari tsx
import { HkCornerText, type HkCornerTextEntry } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const links: HkCornerTextEntry[] = [
  { key: "icp", text: "Example ICP 12345-1", href: "https://example.com/registry" },
  { key: "plain", text: "Example filing 67890" },
];
const cell: CSSProperties = { display: "grid", gap: "8px", padding: "8px", border: "1px dashed #ccc" };

export default () => (
  <div style={{ display: "grid", gap: "8px" }}>
    <div style={cell}>
      <HkCornerText align="start" items={links} />
    </div>
    <div style={cell}>
      <HkCornerText align="start" items={[]} v-slots={{ default: () => "" }} />
    </div>
    <div style={cell}>
      <HkCornerText align="start" items={[]}>
        <span>Slot content keeps the lane alive</span>
      </HkCornerText>
    </div>
  </div>
);
```

La cellule du milieu est vide à dessein : la voie a reçu un slot, et le slot n'a rien peint, donc aucune boîte n'existe. La cellule du bas montre l'autre côté du même test.

## Encre, repères et la balise `nav`

Par défaut la voie est atténuée — `data-muted="true"` et `opacity: 0.6` — pour que le texte d'habillage reste plus discret que le texte de page. `muted={false}` retire l'attribut et rétablit l'encre pleine pour un coin qui doit porter une emphase.

`as="nav"` rend la voie comme `<nav>` au lieu de `<div>`, ce qui est la forme pour un groupe de liens de conformité. Le nom accessible vient d'`ariaLabel` — mais **seulement quand `as` vaut `"nav"`** : sur un `div` le prop est ignoré, et sur un `nav` sans lui le repère est sans libellé. `as` n'accepte que `"div"` et `"nav"`.

```hikari tsx
import { HkCornerText, type HkCornerTextEntry } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const filings: HkCornerTextEntry[] = [
  { key: "icp", text: "Example ICP 12345-1", href: "https://example.com/registry" },
];
const corner: CSSProperties = { display: "grid", gap: "4px", justifyItems: "end", width: "260px", padding: "8px", border: "1px dashed #ccc" };

export default () => (
  <div style={corner}>
    <HkCornerText align="end" items={[{ key: "build", text: "build 2026.12.04" }]} />
    <HkCornerText align="end" as="nav" ariaLabel="Filings" items={filings} />
    <HkCornerText align="end" muted={false} items={[{ key: "warn", text: "Read-only mode" }]} />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `align` | <code>String as PropType&lt;"start" &#124; "center" &#124; "end"&gt;</code> | `"start"` | — |
| `items` | `Array as PropType<HkCornerTextEntry[]>` | `() => []` | — |
| `as` | <code>String as PropType&lt;"div" &#124; "nav"&gt;</code> | `"div"` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `muted` | `Boolean` | `true` | — |

<!-- api:end -->

## Accessibilité

- Les entrées de la voie sont du texte en ligne et des ancres. La règle d'atome `nowrap` fait qu'une entrée est annoncée comme une chaîne ininterrompue, ce que veut exactement un numéro d'enregistrement.
- `ariaLabel` n'atteint le DOM que quand `as="nav"`. Une voie `div` n'a ni nom ni rôle — c'est correct pour du texte d'habillage décoratif, et c'est aussi pourquoi une voie de liens devrait être un `nav` libellé pour qu'on puisse la sauter ou y sauter.
- Les entrées de lien sont des ancres ordinaires : atteignables au clavier dans l'ordre, stylées en focus-visible par la feuille (`underline`), et elles ouvrent un nouvel onglet sans l'annoncer. Mettez l'indication « nouvel onglet » dans le texte de l'entrée si cela compte.
- `muted` est un `opacity: 0.6` sur la voie, pas une couleur : sur un fond clair, cela divise par deux le contraste effectif. Vérifiez-le avant d'utiliser le défaut atténué pour tout ce qu'un visiteur doit lire.
- Le test de voie vide fait disparaître la voie entièrement de l'arbre d'accessibilité quand elle n'a rien à peindre, pour qu'un coin ne laisse jamais une boîte anonyme et sans nom dans l'ordre de lecture.
- Les voies empilées sont des éléments distincts dans l'ordre de lecture (identité d'abord, puis enregistrements) — l'ordre est celui du DOM, et aucun rôle de groupe ne les lie.

## Composants associés

- [Badge](./badge.md) — un compte ou une marque d'état, quand le texte d'angle a besoin d'une boîte.
- [CopyBadge](./copy-badge.md) — une valeur que l'utilisateur est censé copier plutôt que simplement lire.
- [AuthScreen](./auth-screen.md) — la coquille de page dont le pied porte sa propre ligne de conformité.
