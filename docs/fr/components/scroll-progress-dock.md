---
title: Ancrage de progression de défilement
icon: gauge
component:
  layer: layer2
  group: scroll-layout
  order: 30
  vue: HkScrollProgressDock
---

# ScrollProgressDock Ancrage de progression de défilement

`HkScrollProgressDock` fait flotter une petite pastille au-dessus d'une liste défilante, nommant les lignes que le lecteur voit — « Rows 11 → 20 of 340 » — et transforme cette pastille en contrôle de saut. Il est actif par défaut et autonome : il se place entre la région de défilement et la liste, détecte la région et décrit la liste enregistrée qui est à l'écran sans que cette liste ait à savoir que l'ancrage existe.

- Pour la région de défilement sous la liste, utilisez [HkScrollContainer](./scroll-container.md) ; une liste qui veut la pastille se rend simplement dans le sous-arbre de l'ancrage.
- Pour épingler une barre d'outils contre la même fenêtre, utilisez [HkScrollPin](./scroll-pin.md) — c'est une autre affordance, pas une seconde version de la pastille.
- Pour dire que du contenu se cache au-delà d'un bord, c'est [HkEdgeGlow](./edge-glow.md).

## Importation

```tsx
import { HkScrollProgressDock } from "@celestia-island/hikari";
```

Cette page ne documente que l'implémentation Vue : `packages/components/src` ne livre aucun ancrage de progression de défilement Rust, donc chaque exemple ci-dessous est du TSX.

## Où vit la pastille

`HkScrollContainer` fournit sa fenêtre et son élément hôte sans condition, si bien qu'un ancrage dans un conteneur détecte cette fenêtre et téléporte sa pastille sur l'hôte — en absolu, en bas au centre, sans jamais s'éloigner avec le contenu. Autonome, hors de tout conteneur, l'ancrage n'a rien à détecter et reste paresseux jusqu'à ce qu'on lui passe un `viewport` : un élément non nul l'emporte sur celui fourni, et un `null` omis ou explicite défère à n'importe quel conteneur au-dessus. Le périmètre propre à l'ancrage n'a aucune boîte du tout, donc un consommateur autonome positionne la pastille lui-même — les exemples ci-dessous placent donc un ancrage dans un conteneur, où le téléport arrive sur un hôte relatif.

La pastille n'apparaît que quand trois préconditions tiennent : quelque chose s'est enregistré auprès de l'ancrage, la fenêtre déborde réellement verticalement, et la liste active a au moins une ligne. La bande est l'intervalle des lignes visibles, lignes partielles comprises ; le dénominateur est le total enregistré, ou le compte de lignes du DOM vivant chaque fois que le total déclaré manque, n'est pas fini, vaut moins de un, ou est inférieur aux lignes réellement présentes — si bien qu'une liste qui a chargé plus de lignes qu'elle n'en a déclaré ne peut jamais afficher une bande au-delà de sa propre fin.

```hikari tsx
import { HkScrollContainer } from "@celestia-island/hikari";
import { HkScrollProgressDock } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const box: CSSProperties = { maxHeight: "200px", maxWidth: "360px", border: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { height: "480px", padding: "8px" };

export default () => (
  <HkScrollContainer style={box}>
    <HkScrollProgressDock>
      <div style={body}>
        <p>Row one.</p>
        <p>Row two.</p>
        <p>Row three.</p>
        <p>Row four.</p>
        <p>Row five.</p>
        <p>Row six.</p>
        <p>Row seven.</p>
        <p>Row eight.</p>
      </div>
    </HkScrollProgressDock>
  </HkScrollContainer>
);
```

La pastille de cet exemple reste cachée au premier rendu : une pastille a besoin d'une liste enregistrée, et un slot nu n'enregistre rien. Elle démarre aussi cachée même quand une liste est enregistrée, et ne s'allume que pendant que le décalage de défilement change, puis s'estompe sur la fenêtre d'inactivité — elle reste survolable au repos, si bien que la surface de saut est atteignable sans défilement préalable.

L'exemple ci-dessous décrit donc ses lignes par le `selector` de l'ancrage à la place : n'importe quel composant de liste livre un câblage plus riche — il injecte le registraire que fournit l'ancrage et remet un descripteur avec son élément racine et un total faisant autorité — ce que fait exactement `HkTable`. Un slot nu n'a pas une telle infrastructure, mais la grammaire de sélecteur suffit pour un registre bâti à la main.

## Lignes, totaux et le sélecteur

Deux réglages décident de ce qu'est une ligne. `selector` (`tbody tr` par défaut) choisit les descendants qui comptent pour la bande et pour le total de repli ; le défaut ne correspond volontairement qu'aux lignes de corps, parce qu'un simple `tr` compterait la ligne d'en-tête comme ligne un et fausserait chaque index. Une liste qui possède sa grammaire de ligne remet à l'ancrage un descripteur avec `getRows()` à la place, qui l'emporte sur le sélecteur et accepte `undefined` pour y retomber — c'est ainsi qu'un tableau dont les bandes de section sont des `<tr>` de corps, mais pas des lignes de données, reste honnête. L'enregistrement et le retrait prennent effet immédiatement, si bien qu'une liste montée dans une fenêtre débordante devient descriptible sans attendre un défilement.

```hikari tsx
import { ref } from "vue";
import { HkScrollContainer } from "@celestia-island/hikari";
import { HkScrollProgressDock } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const box: CSSProperties = { maxHeight: "200px", maxWidth: "360px", border: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { display: "grid", gap: "4px", padding: "8px" };
const row: CSSProperties = { padding: "8px", border: "1px solid var(--hi-color-border)" };

const list = ref<HTMLElement | null>(null);
const total = 340;

export default () => (
  <HkScrollContainer style={box}>
    <HkScrollProgressDock selector=".roster-row" idle={1200}>
      <div ref={list} style={body}>
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index} class="roster-row" style={row}>
            Card {index + 1} of {total}
          </div>
        ))}
      </div>
    </HkScrollProgressDock>
  </HkScrollContainer>
);
```

`selector` est tout l'opt-in pour un slot nu : pointez-le sur l'élément qui est une ligne, et l'ancrage compte, bande et saute sur ces éléments — la pastille n'apparaît encore qu'une fois une liste enregistrée, donc associez cela à un composant de liste qui s'enregistre, ou à un descripteur à vous.

L'ancrage s'efface aussi plutôt que d'entrer en concurrence avec un autre : `disabled` le désactive, une coquille qui a coupé le commutateur autorisé désactive tous les ancrages de la face, et un ancrage imbriqué sous un ancrage actif rend son slot comme un fragment nu, ne fournissant rien et n'installant aucun écouteur. Dans une chaîne d'ancrages, c'est le plus externe et actif qui sert le sous-arbre, donc par défaut exactement une pastille existe — et une composition faite à la main garde un ancrage par sous-arbre pour la même raison.

`takeover` est l'unique exception sanctionnée, pour une zone de défilement INTERNE et BORNÉE. Avec `takeover: true`, un ancrage sert son propre sous-arbre même lorsqu'un ancrage extérieur est actif : l'ancrage de repli de la coquille de document continue de décrire la page, celui-ci décrit la région à hauteur fixe qu'il enveloppe, et chacun peint sa propre pastille. C'est opt-in et limité au sous-arbre — [`HkDataTable`](./data-table.md) le pose pour une fenêtre `scrollDock` — et cela ne contourne jamais le commutateur autorisé ni `disabled` de la coquille : une face qui a coupé l'ancrage n'en montre toujours aucun.

## La surface de saut

La pastille est un vrai contrôle, pas une décoration : elle porte `role="button"`, un nom accessible localisé et le câblage popover. Un pointeur capable de survol ouvre le panneau au survol sans délai ; un clic ou un appui l'ouvre épinglé, pour qu'il survive au départ du pointeur. `Esc`, un clic extérieur, une seconde pression sur la pastille ou un saut validé le referment. Sur les fenêtres mobiles, la même surface monte depuis le bord bas en feuille au lieu de s'ancrer au-dessus de la pastille.

Le panneau montre la bande courante, un curseur dont chaque graduation saute en direct, et un champ de ligne avec un bouton Go. Un saut met la ligne N en haut de la bande de fenêtre. Il est borné aux lignes chargées — un total déclaré plus grand que les lignes livrées ne peut pas être atteint tant que ses lignes n'existent pas — et il est instantané plutôt que fluide, parce que le curseur émet à chaque graduation et qu'un défilement fluide retarderait sur le geste.

```hikari tsx
import { ref } from "vue";
import { HkButton } from "@celestia-island/hikari";
import { HkScrollProgressDock } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const box: CSSProperties = { maxHeight: "200px", maxWidth: "360px", border: "1px solid var(--hi-color-border)" };
const column: CSSProperties = { display: "grid", gap: "8px", maxWidth: "360px" };
const body: CSSProperties = { display: "grid", gap: "4px", padding: "8px" };

export default () => {
  const page = ref(0);
  return (
    <div style={column}>
      <HkScrollProgressDock viewport={null} idle={600}>
        <div style={box}>
          <div style={body}>
            <p>Rows of page {page.value + 1} scroll under the pill.</p>
            <p>Row two.</p>
            <p>Row three.</p>
            <p>Row four.</p>
            <p>Row five.</p>
            <p>Row six.</p>
            <p>Row seven.</p>
            <p>Row eight.</p>
            <p>Row nine.</p>
            <p>Row ten.</p>
          </div>
        </div>
      </HkScrollProgressDock>
      <HkButton size="sm" onClick={() => { page.value += 1; }}>
        Load the next page
      </HkButton>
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
| `disabled` | `Boolean` | `false` | — |
| `takeover` | `Boolean` | `false` | — |
| `viewport` | <code>Object as PropType&lt;HTMLElement &#124; null&gt;</code> | `undefined` | — |
| `idle` | `Number` | `900` | — |
| `selector` | `String` | `"tbody tr"` | — |

<!-- api:end -->

## Accessibilité

- Les chiffres de bande sont des spans décoratifs dans la pastille : le nom accessible du déclencheur est le libellé localisé « Jump to row », pas les nombres, donc un lecteur d'écran annonce un bouton plutôt qu'une suite de chiffres.
- La pastille est un bouton focalisable : `Enter` et `Space` basculent le panneau au clavier, et `Esc` le ferme. Le panneau rapporte son propre état par `aria-haspopup` et `aria-expanded` sur le déclencheur.
- Le panneau de saut rapporte la bande courante par une région live polie, si bien qu'un défilement du curseur ou un saut énonce le nouvel intervalle au lieu de laisser l'utilisateur deviner où il a atterri.
- Le curseur porte son propre libellé accessible, et le champ numérique porte un libellé de champ, si bien que les deux contrôles du panneau sont nommés.
- Le saut de la pastille déplace le décalage de défilement sans déplacer le focus, si bien qu'un utilisateur au clavier qui saute garde le contrôle qu'il actionnait.

## Composants associés

- [HkScrollContainer](./scroll-container.md) — fournit la fenêtre et l'hôte que l'ancrage détecte et sur lesquels il se téléporte.
- [HkScrollPin](./scroll-pin.md) — du contenu collant au même bord de fenêtre, quand le contenu doit rester au lieu d'être décrit.
- `HkTable` — un grand composant de liste qui enregistre sa propre grammaire de ligne auprès de l'ancrage.
