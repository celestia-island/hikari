---
title: Écran d'authentification
icon: monitor
component:
  layer: layer3
  group: auth-identity
  order: 20
  vue: HkAuthScreen
---

# AuthScreen Écran d'authentification

`HkAuthScreen` est la coquille au niveau de la page de chaque page d'authentification Celestia — connexion, inscription, autorisation OAuth. Ce sont trois rangées flex empilées : une bande d'en-tête, une scène qui tient la carte d'authentification, et un pied qui porte les lignes de conformité. La scène est la seule rangée souple, si bien que le centrage vertical est structurel : quelle que soit la croissance de l'en-tête et du pied, la carte repose au milieu de ce qui reste.

- Recourez-y quand la surface est une page entière plutôt qu'un panneau : elle réclame `min-height: 100dvh` et possède la géométrie en-tête / pied qu'une carte de formulaire ne doit pas posséder.
- Le contrat de centrage est la raison d'être de la coquille. Les hôtes avaient dérivé (une application épinglait la carte en haut avec une marge `2rem auto 0`, une autre dérivait une formule `calc(100dvh - footer - strip)` depuis son propre habillage) ; la géométrie à l'échelle de la famille vit ici à la place.
- La scène ne plafonne jamais la largeur de ses enfants — la carte porte son propre plafond (`--hk-auth-card-max-width`, voir [AuthCard](./auth-card.md)). Une coquille dont la scène rétrécirait son enfant forkerait ce contrat.
- Ce composant est **Vue uniquement**. La crate Rust n'a pas de miroir `AuthScreen`, donc une page de connexion rendue en Rust bâtit elle-même les trois rangées.

## Importation

```tsx
import { HkAuthScreen, type HkAuthScreenComplianceEntry } from "@celestia-island/hikari";
```

`HkAuthScreen` a deux props et trois slots, et chacun d'eux est facultatif — un `<HkAuthScreen />` vide est une scène centrée valide sans en-tête ni pied.

## Les trois rangées, et quand une rangée se rend

Les rangées se décident indépendamment :

- `div.hk-auth-screen-header` ne se rend **que** quand un slot `header` a été fourni. C'est une bande pleine largeur ordinaire : la rangée de marque, un sélecteur de locale, ce que l'hôte y met.
- `main.hk-auth-screen-stage` se rend toujours. C'est la rangée médiane souple (`flex: 1 1 auto`) avec `align-items: center` et `justify-content: center`, plus une marge `var(--space-24, 1.5rem)`, et elle tient le slot par défaut.
- `div.hk-auth-screen-footer` se rend quand **soit** un slot `footer` a été fourni **soit** `compliance` a des entrées. Le contenu du slot de pied vient d'abord, puis le bloc de conformité.

Cette dernière condition est celle qui vaut d'être connue : les lignes de conformité seules suffisent à produire un pied, et un slot de pied seul en produit un aussi. Sans ni l'un ni l'autre, il n'y a aucun élément de pied — pas une bande margée vide en bas de la fenêtre.

```hikari tsx
import { HkAuthCard, HkAuthScreen } from "@celestia-island/hikari";

export default () => (
  <div style={{ height: "420px", overflow: "hidden", border: "1px solid var(--border-faint, #e5e5e5)", borderRadius: "8px" }}>
    <HkAuthScreen
      v-slots={{
        header: () => <div style={{ padding: "12px 16px", fontWeight: "700" }}>Celestia</div>,
        default: () => (
          <HkAuthCard title="Sign in" subtitle="Continue to your workspace">
            <p>The stage centres whatever the card is.</p>
          </HkAuthCard>
        ),
      }}
    />
  </div>
);
```

L'exemple encadre la coquille, parce que la feuille réclame `min-height: 100dvh` sur la racine : dans une scène de document, la coquille prendrait toute la zone d'aperçu au lieu de s'y tenir. Le seul consommateur de l'arbre, [AuthHandoff](./auth-handoff.md), l'utilise dans l'autre sens — non encadré, comme la page entière — ce qui est l'usage voulu. Le `min-height` est la raison pour laquelle une instance encadrée fonctionne encore : la racine grandit jusqu'au conteneur au lieu de s'en échapper, si bien qu'un hôte qui monte la coquille dans un volet borné obtient une coquille exactement aussi haute que le volet, pas une surcouche de la taille d'une page.

## Le pied de conformité

`compliance` est une liste d'entrées `{ title, url? }` — un numéro d'enregistrement ICP, un enregistrement de sécurité publique, un nom de système. Chaque entrée se rend comme une ligne de texte atténué à `0.75rem`, centrée, dans sa propre colonne, pour qu'un numéro d'enregistrement ne se coupe jamais en milieu de séquence.

Une entrée avec `url` se rend comme `<a>` qui s'ouvre dans un nouvel onglet avec `rel="noopener noreferrer"` ; une entrée sans `url` se rend comme `<span>`. Toute la liste est un `nav.hk-auth-screen-compliance`, et son nom accessible vient de `complianceAriaLabel` — le repère reste sans libellé quand le prop est absent, ce qui est délibéré (un nav de liens d'enregistrement se décrit tout seul) et est la seule chose qu'un hôte de lecteur d'écran ayant sa propre formulation localisée doive passer.

Les déploiements tirent les valeurs de leur propre configuration ; hikari rend ce qu'on lui donne et ne valide rien.

```hikari tsx
import { HkAuthScreen, type HkAuthScreenComplianceEntry } from "@celestia-island/hikari";

const filings: HkAuthScreenComplianceEntry[] = [
  { title: "Example ICP filing 12345-1", url: "https://example.com/registry" },
  { title: "Example public-security filing 67890" },
];

export default () => (
  <div style={{ height: "300px", overflow: "hidden", border: "1px solid var(--border-faint, #e5e5e5)", borderRadius: "8px" }}>
    <HkAuthScreen complianceAriaLabel="Filings" compliance={filings}>
      <p>Stage content sits between the two strips.</p>
    </HkAuthScreen>
  </div>
);
```

## Composer une page de connexion

Une page d'authentification complète, c'est la coquille plus [AuthCard](./auth-card.md) dans la scène plus l'habillage que l'hôte veut dans les bandes. Le slot de pied est là où va un lien « need an account? » ou un sélecteur de locale, au-dessus des enregistrements.

Deux conséquences du modèle flex :

- la hauteur de la scène est « le reste », si bien qu'une carte très haute fait défiler la page au lieu de comprimer la carte — il n'y a aucun conteneur de défilement propre à la coquille ;
- `100dvh` (et non `100vh`) empêche l'habillage du navigateur mobile de rogner le pied, pour que la coquille suive la fenêtre visuelle quand la barre d'adresse se replie.

```hikari tsx
import { HkAuthCard, HkAuthScreen, HkButton, HkInput } from "@celestia-island/hikari";

export default () => (
  <div style={{ height: "420px", overflow: "hidden", border: "1px solid var(--border-faint, #e5e5e5)", borderRadius: "8px" }}>
    <HkAuthScreen
      v-slots={{
        header: () => <div style={{ padding: "12px 16px", fontWeight: "700" }}>Celestia</div>,
        default: () => (
          <HkAuthCard
            title="Sign in"
            subtitle="Continue to your workspace"
            v-slots={{ footer: () => <a href="#register">Need an account?</a> }}
          >
            <div style={{ display: "grid", gap: "12px" }}>
              <HkInput label="Email" type="email" placeholder="you@example.com" />
              <HkButton variant="primary" block>Continue</HkButton>
            </div>
          </HkAuthCard>
        ),
        footer: () => <span style={{ opacity: "0.7" }}>Example deployment</span>,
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
| `compliance` | `Array as PropType<HkAuthScreenComplianceEntry[]>` | `() => []` | — |
| `complianceAriaLabel` | `String` | `undefined` | — |

<!-- api:end -->

## Accessibilité

- La scène est un vrai élément `<main>`, si bien qu'une page dont la coquille est la racine obtient un repère `main` gratuitement. Monter deux coquilles sur une page produit deux repères `main`, ce qu'aucune page ne devrait avoir — une coquille par document.
- La bande d'en-tête est un `<header>` et le pied un `<footer>` : au premier niveau du document, ils correspondent aux repères `banner` et `contentinfo`. Nicher la coquille dans un article ou une section les délimite à la place, donc gardez la coquille hors de toute autre région de repère.
- Le bloc de conformité est un `nav` sans nom sauf si `complianceAriaLabel` est passé. Une page à plusieurs repères `nav` (les enregistrements plus un menu d'en-tête) devrait nommer celui-ci pour qu'un saut de repère puisse les distinguer.
- Les liens d'enregistrement sont des ancres ordinaires qui ouvrent un nouvel onglet. Rien n'annonce le nouvel onglet dans le texte du lien — le `rel="noopener noreferrer"` est un contrat de sécurité, pas une indication. Si la formulation compte, mettez-la dans `title` (« opens the registry in a new tab »).
- Tout le pied est peint par `color-mix(in srgb, rgb(var(--color-text)) 55%, transparent)` — une encre atténuée, pas un jeton d'encre faible dédié. Sur une page dont le fond est lui-même un voile teinté, c'est le texte le plus discret de l'écran — vérifiez le contraste si les enregistrements sont quelque chose qu'un visiteur doit lire.
- La coquille n'ajoute aucune gestion du focus ni du clavier : l'ordre de focus est simplement l'ordre de lecture des trois rangées, qui est aussi l'ordre visuel.

## Composants associés

- [AuthCard](./auth-card.md) — la carte qui appartient à la scène.
- [AuthHandoff](./auth-handoff.md) — les écrans de connexion sans formulaire, qui composent déjà cette coquille.
- [CornerText](./corner-text.md) — la même voie de texte discrète pour un coin d'en-tête ou de pied d'une page intégrée.
