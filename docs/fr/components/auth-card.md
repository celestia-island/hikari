---
title: Carte d'authentification
icon: id-card-lanyard
component:
  layer: layer3
  group: auth-identity
  order: 10
  vue: HkAuthCard
  rust: AuthCard
---

# AuthCard Carte d'authentification

`HkAuthCard` est la coquille dans laquelle se dessine chaque surface de connexion Celestia : un en-tête centré (un logo facultatif, le titre, un sous-titre facultatif) au-dessus d'un corps de formulaire en colonne, et une bande de pied facultative pour les lignes qui se placent sous un formulaire — mémoriser la connexion, un consentement de protocole, un lien « créer un compte ». Elle possède le cadre de la carte et la transition de hauteur fluide, jamais un champ.

`AuthCard` est le miroir Rust de cette coquille, dans `hikari_components::auth` (atteignable depuis la racine de la crate, contrairement aux miroirs `theme::`).

- Recourez-y quand la surface *est* un formulaire : connexion, inscription, configuration initiale. Un écran sans formulaire — un splash de relais, un échange de rappel, une page de succès terminale — est [AuthHandoff](./auth-handoff.md), qui peint la même grammaire `.s-auth-card` dans [AuthScreen](./auth-screen.md).
- La carte est un cadre, pas un système de formulaire : les champs, les bannières de validation et le bouton de soumission sont le balisage de l'hôte, et la disposition des slots de la carte est tout le contrat (en-tête / corps / pied, décrit ci-dessous).
- La carte ne livre **aucune feuille de style propre**. Sa géométrie est le vocabulaire `s-*` d'authentification dans `packages/vue/src/styles/admin-tokens.scss` ; un hôte qui rend la forme Rust doit charger la couche d'habillage `vue-admin-tokens` pour que la carte se peigne du tout.

## Importation

```tsx
import { HkAuthCard } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AuthCard
use hikari_components::prelude::*; // AuthCardProps, rsx!, VNode
```

La forme Rust est une fonction ordinaire, `AuthCard(AuthCardProps { … })` ; dans `rsx!`, la forme élément est `AuthCard { … }`. Les quatre slots se correspondent un à un : le slot `logo` de Vue est `logo`, le slot par défaut est `children` (qui a un défaut, donc c'est un `Element` nu — écrivez `children: rsx! { … }`, pas `Some(…)`), et `footer` est `footer`, un `Option<Element>`, donc celui-ci prend `Some(rsx! { … })`.

## Le cadre, et ce que reçoit chaque slot

La racine est une enveloppe, `div.s-auth-card-height`, autour de `div.s-auth-card` — l'enveloppe existe pour le contrat de hauteur décrit à la section suivante, et rien d'autre. Dans la carte, les rangées sont fixes : `div.s-auth-header` (logo, `h1.s-auth-title`, et `p.s-auth-subtitle` seulement quand le sous-titre n'est pas vide), `div.s-auth-form` pour le corps, et `div.s-auth-footer` quand un slot de pied a été fourni.

`footer` est une **colonne** flex dimensionnée sur sa rangée la plus large et centrée dans la carte : chaque enfant du slot est sa propre rangée et les rangées partagent un seul bord gauche. Une rangée qui doit se lire comme une ligne doit être un élément enfant unique — deux enfants de premier niveau ne partagent jamais une ligne. Le bloc `methods` retiré entre formulaire et pied a disparu (le choix de méthode vit dans le groupe de segments du flux, jamais dans des rangées empilées sous un formulaire).

Le plafond de largeur est une seule propriété personnalisée, `--hk-auth-card-max-width` (repli `28rem`) : posez-la sur n'importe quel ancêtre pour plafonner toutes les surfaces d'authentification d'un coup.

```hikari tsx
import { HkAuthCard, HkButton, HkCheckbox, HkInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const field: CSSProperties = { display: "grid", gap: "12px" };
const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center" };

export default () => (
  <HkAuthCard
    title="Sign in"
    subtitle="Continue to your workspace"
    v-slots={{
      logo: () => <span style={{ fontWeight: "700" }}>Celestia</span>,
      default: () => (
        <div style={field}>
          <HkInput label="Email" type="email" placeholder="you@example.com" />
          <HkButton variant="primary" block>Continue</HkButton>
        </div>
      ),
      footer: () => [
        <span style={row}>
          <HkCheckbox modelValue={false} label="Remember me" />
        </span>,
        <a href="#reset">Forgot your password?</a>,
      ],
    }}
  />
);
```

```hikari rust
rsx! {
    AuthCard {
        title: "Sign in".to_string(),
        subtitle: Some("Continue to your workspace".to_string()),
        logo: Some(rsx! { span { style: "font-weight:700", "Celestia" } }),
        children: rsx! {
            div { style: "display:grid;gap:12px",
                Input {
                    label: Some("Email".to_string()),
                    input_type: Some("email".to_string()),
                    placeholder: Some("you@example.com".to_string()),
                }
                Button { variant: ButtonVariant::Primary, block: true, "Continue" }
            }
        },
        footer: Some(rsx! {
            span { style: "display:flex;gap:8px;align-items:center",
                Checkbox { checked: false, label: Some("Remember me".to_string()) }
            }
            a { href: "#reset", "Forgot your password?" }
        }),
    }
}
```

## Le contrat de hauteur fluide

Le contenu de la carte est piloté par le consommateur — les onglets de canal échangent des corps, les bannières de validation apparaissent, un changement de locale remet en page les libellés — et sa hauteur sauterait sinon entre deux dispositions. L'enveloppe possède une `height` explicite et anime vers la hauteur naturelle de la carte :

- **montage** : l'enveloppe amorce sa hauteur depuis `offsetHeight` pendant que l'état d'animation est impossible, pour que la première peinture n'anime jamais ;
- un `ResizeObserver` sur la carte (pas sur l'enveloppe) se déclenche sur un changement piloté par le contenu ; les changements sous 1 px sont ignorés pour qu'un bruit d'arrondi ne puisse pas démarrer un cycle ;
- un vrai changement ajoute `s-auth-card--measuring` — le seul endroit où `overflow: hidden` est appliqué — puis réécrit la hauteur, et la transition CSS anime l'enveloppe ;
- le rognage est levé par le `transitionend` propre à l'enveloppe (`propertyName === "height"`) et, s'il n'arrive jamais, par un minuteur de secours de 450 ms. Entre deux animations, la carte ne porte aucun rognage, si bien que son ombre, ses anneaux de focus et ses popovers ne sont jamais coupés au repos ;
- `prefers-reduced-motion: reduce` désactive la transition, si bien que l'observateur écrit la hauteur directement **sans** ouvrir de fenêtre de mesure (un rognage tenu pour le secours couperait l'ombre sans animation pour le masquer).

`smoothHeight: false` y renonce entièrement : l'enveloppe se rend encore (la forme du DOM reste stable) mais aucun style de hauteur, aucun observateur et aucun écouteur ne sont installés. Le prop est lu **une fois au montage** — les bascules à l'exécution sont ignorées, donc remontez avec un `:key` changé pour appliquer une nouvelle valeur. Sans `ResizeObserver`, le composant dégénère de la même façon.

`[D]` Le `AuthCard` Rust accepte `smooth_height` et il est **inerte** : le miroir n'a pas de couplage ref-plus-observateur par élément, donc aucune hauteur n'est amorcée et les changements de hauteur sautent. L'enveloppe `.s-auth-card-height` se rend encore, si bien que les sélecteurs d'hôte qui nomment `.s-auth-card` comme enfant direct continuent de fonctionner, et la transition et le renoncement au mouvement réduit de la feuille restent inoffensifs sans elle.

```hikari tsx
import { HkAuthCard } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "grid", gap: "16px" }}>
    <HkAuthCard title="Animated" subtitle="The wrapper tracks the natural height">
      <p>Short body.</p>
    </HkAuthCard>
    <HkAuthCard smoothHeight={false} title="Static" subtitle="Height changes snap">
      <p>Short body.</p>
    </HkAuthCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        AuthCard {
            title: "Animated".to_string(),
            subtitle: Some("The wrapper tracks the natural height".to_string()),
            children: rsx! { p { "Short body." } },
        }
        AuthCard {
            title: "Static".to_string(),
            subtitle: Some("Height changes snap".to_string()),
            smooth_height: false,
            children: rsx! { p { "Short body." } },
        }
    }
}
```

## Plafonds de largeur : une propriété, trois préréglages

Vue ne publie le plafond **que** comme propriété personnalisée. La forme Rust ajoute `max_width`, qui prend `sm` (22 rem), `md` (le canonique `28rem`) ou `lg` (36 rem), ou n'importe quelle valeur CSS de `max-width` transmise telle quelle ; le miroir résout le préréglage et publie la même `--hk-auth-card-max-width` en ligne sur l'enveloppe, si bien que l'enveloppe et la carte restent sur un seul nombre par construction. Un `max_width` vide ou fait seulement d'espaces compte comme absent : aucun attribut `style` n'est émis du tout et le repli de 28 rem de la feuille fait autorité — la même forme que Vue posant la propriété à rien.

`class` est un prop Rust explicite ajouté à l'enveloppe (Vue fait passer `attrs.class` au même endroit) ; le passthrough brut `style` retiré est remplacé par `max_width`.

```hikari tsx
import { HkAuthCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const three: CSSProperties = { display: "grid", gap: "16px", gridTemplateColumns: "repeat(3, minmax(0, 1fr))" };

export default () => (
  <div style={three}>
    <HkAuthCard title="Default" subtitle="28rem">
      <p>Body.</p>
    </HkAuthCard>
    <HkAuthCard title="Capped" subtitle="The sheet's own cap">
      <p>Body.</p>
    </HkAuthCard>
    <HkAuthCard title="Footer" subtitle="Rows share one left edge" v-slots={{ footer: () => <span>Terms</span> }}>
      <p>Body.</p>
    </HkAuthCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;grid-template-columns:repeat(3,minmax(0,1fr))",
        AuthCard {
            title: "Default".to_string(),
            subtitle: Some("28rem".to_string()),
            children: rsx! { p { "Body." } },
        }
        AuthCard {
            title: "Capped".to_string(),
            subtitle: Some("18rem via the property".to_string()),
            max_width: Some("18rem".to_string()),
            children: rsx! { p { "Body." } },
        }
        AuthCard {
            title: "Footer".to_string(),
            subtitle: Some("Rows share one left edge".to_string()),
            children: rsx! { p { "Body." } },
            footer: Some(rsx! { span { "Terms" } }),
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `title` | `String` | — | ✓ |
| `subtitle` | `String` | `""` | — |
| `smoothHeight` | `Boolean` | `true` | — |

### Rust

**Propriétés** — `AuthCard`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `title` | `String` | `""` | Header title (Vue: `title`, required). |
| `subtitle` | `Option<String>` | `None` | Header subtitle; empty/absent renders no line. |
| `logo` | `Option<Element>` | `None` | Header logo slot (Vue: the `logo` slot), rendered before the title inside `.s-auth-header`. |
| `children` | `Element` | `(empty)` | Card body — Vue's default slot, rendered inside `.s-auth-form`. |
| `footer` | `Option<Element>` | `None` | The `footer` slot: one centered row per child under the card body. |
| `smooth_height` | `bool` | `true` | Vue: `smoothHeight` (default true). |
| `max_width` | `Option<String>` | `None` | Card cap: a preset name (`sm` / `md` / `lg`) or any CSS `max-width` value; unset keeps the sheet's own `28rem` fallback. |
| `class` | `String` | `""` | Host class, appended to the `.s-auth-card-height` wrapper (Vue falls `attrs.class` through to the root element). |

<!-- api:end -->

## Accessibilité

- L'en-tête est le titre de la carte : `title` devient un `h1`, donc une page à une carte d'authentification a exactement un titre de premier niveau. Une surface qui possède déjà un `h1` (une coquille avec son propre titre de page) en obtient un second — la carte n'a aucun réglage de niveau de titre.
- `subtitle` est un `<p>`, pas un titre, et il est entièrement sauté quand il est vide, si bien qu'une chaîne vide ne laisse jamais un paragraphe vide dans l'arbre accessible.
- La carte n'ajoute ni repère ni rôle ARIA propre : le nommage et le groupement viennent de ce que l'hôte y place. Enveloppez le corps dans un vrai `<form>` pour obtenir la sémantique de formulaire ; le pied est un `div` ordinaire dont les rangées sont ce que l'hôte a écrit.
- Le slot de logo se rend **avant** le `h1` dans le même en-tête, si bien qu'un logo textuel est lu avant le titre. Un logo `<img>` a besoin de son propre `alt` ; une marque décorative devrait prendre `alt=""` pour être sautée.
- `--hk-auth-card-max-width` ne change que la largeur peinte ; elle n'ajoute aucun contrat de remise en page, et la carte ne défile jamais en interne — un long pied rend la carte plus haute, pas défilante.
- L'enveloppe de hauteur fluide est un `div` ordinaire avec une transition. Son rognage de mesure dure au plus une transition (ou 450 ms), et ne s'applique jamais au repos, si bien qu'il ne peut pas cacher un élément focalisé à l'arbre d'accessibilité ni au pointeur plus longtemps que l'animation.

## Composants associés

- [AuthScreen](./auth-screen.md) — la coquille pleine page qui centre cette carte entre une bande d'en-tête et un pied de conformité.
- [AuthHandoff](./auth-handoff.md) — les écrans de connexion sans formulaire (redirection, finalisation, succès, échec, expiration).
- [AuthSubmitButton](./auth-submit-button.md) — le contrôle de soumission qui appartient au corps de la carte.
