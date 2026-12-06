---
title: Page d'erreur
icon: octagon-x
component:
  layer: layer3
  group: status-feedback
  order: 90
  vue: HkErrorLanding
  rust: ErrorLanding
---

# ErrorLanding Page d'erreur

`HkErrorLanding` est l'unique carte d'erreur de la famille. Elle dessine une icône de teinte, le code d'erreur de fil ou le statut HTTP (ou les deux) en puces, un titre, une description, un volet de détails bruts toujours ouvert et une rangée d'actions — soit comme page sur toute la fenêtre (`variant="page"`, par défaut), soit comme carte dans le flux qui remplit la région qui l'a capturée (`variant="inline"`).

- Recourez à `page` pour une page d'erreur autonome ou une prise en main au niveau d'une route ; recourez à `inline` quand la carte vit dans un volet — [ErrorBoundary](./error-boundary.md) en est le client intégré.
- La carte n'est que de la présentation et ne connaît pas le routage : elle ne touche jamais un routeur, donc une surcouche SPA, un dialogue modal et une page d'erreur rendue côté serveur peuvent tous la monter.
- Tout ce qu'un hôte traduirait arrive déjà traduit (`title`, `description`), et les actions intégrées tiennent aussi leurs mots de l'hôte ; le composant ne traduit que ses propres libellés.

`ErrorLanding` est le miroir Rust, dans le module `theme` de la crate.

## Importation

```tsx
import { HkErrorLanding, type HErrorTone, type HErrorLandingVariant } from "@celestia-island/hikari";
```

```rust
// The mirror lives in the crate's `theme` module, not at its root.
use hikari_components::theme::{ErrorLanding, ErrorLandingProps, ErrorLandingTone, ErrorLandingVariant};
```

L'importation Rust doit être nommée : le `pub use theme::{ … }` de la racine de la crate liste l'API du thème, pas cette carte, donc `use hikari_components::*` seul laisse `ErrorLanding` non résolu, et `rsx! { theme::ErrorLanding { … } }` ne s'analyse pas (un bloc de composant `rsx!` prend un identifiant, pas un chemin). Les deux ont été vérifiés contre la barrière. Comme son frère, le miroir prend une structure de props, donc une barrière le rend comme `{ErrorLanding(ErrorLandingProps { … })}`.

## Page et en ligne, et le cadre de détails permanent

`variant` vaut `"page"` (un arrière-plan sur toute la fenêtre — pour les pages d'erreur autonomes et les surcouches) ou `"inline"` (aucun arrière-plan ; la carte remplit la hauteur de sa région hôte au lieu de la fenêtre, si bien que la même carte se centre dans le volet qui l'a capturée).

`fill` n'a de sens que sur `inline`, et le composant l'impose : la classe `is-fill` est ajoutée quand `fill` est vrai **et** que la variante est en ligne, ce qui mire le test composé de Vue. Le remplissage réinstalle la carte comme région rétrécissante d'un volet flex de hauteur définie : elle grandit dans l'espace restant et comprime son cadre de détails jusqu'à un plancher, pour qu'une carte plus haute que son volet ne pousse jamais la page au défilement. L'hôte doit tenir sa part du marché en disposant la carte comme enfant flex de hauteur définie.

Le volet de détails ne respire jamais avec son contenu : c'est un **cadre permanent fixe** (le plus grand de 9 rem et d'environ 20 vh), et replier ou déplier un nœud JSON ne change que ce qui se rend dedans. Une longue pile défile dans le cadre au lieu d'étirer la carte. C'est un retour en arrière délibéré — un cadre épousant le contenu faisait sauter toute la carte d'erreur entre les états de repli sur mobile.

```hikari tsx
import { HkErrorLanding } from "@celestia-island/hikari";

export default () => (
  <div style={{ height: "420px", overflow: "hidden", border: "1px solid #ccc", borderRadius: "8px" }}>
    <HkErrorLanding
      variant="inline"
      title="This page could not be loaded"
      description="The route answered with a malformed payload. Nothing was changed on your side."
      code="invalid_payload"
      status={422}
      copyText={"invalid_payload\n\nThe route answered with a malformed payload."}
    />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ErrorLanding, ErrorLandingProps, ErrorLandingVariant};
rsx! {
    div { style: "height:420px;overflow:hidden;border:1px solid #ccc;border-radius:8px",
        {ErrorLanding(ErrorLandingProps {
            variant: ErrorLandingVariant::Inline,
            title: "This page could not be loaded".to_string(),
            description: "The route answered with a malformed payload. Nothing was changed on your side.".to_string(),
            code: "invalid_payload".to_string(),
            status: Some(422),
            copy_text: "invalid_payload\n\nThe route answered with a malformed payload.".to_string(),
            ..Default::default()
        })}
    }
}
```

La variante `page` est encadrée ici à dessein : elle possède toute la fenêtre, et une instance non encadrée dans une scène de document peindrait par-dessus toute la page.

## Teintes, puces et l'action de copie

`tone` vaut `"error"` (par défaut), `"warning"` ou `"info"`. Il pilote l'icône (`TriangleAlert` pour error et warning, `Info` pour info), la classe de racine `is-{tone}` et — la partie facile à manquer — la **variante de pastille de la puce de code**, pour que la puce, l'icône et le voile de la carte disent toujours la même gravité.

`code` se rend comme pastille monospace `sm` portant la classe `__code` propre à la carte ; `status` se rend comme pastille monospace atténuée lisant `HTTP {status}`. L'une ou l'autre peut être absente ; quand les deux le sont, il n'y a aucune rangée de métadonnées du tout. Une chaîne `code` vide compte comme absente — la puce est omise, jamais rendue vide.

L'action de copie intégrée est le standard du design : passez `copyText` (toute l'information d'erreur que l'hôte veut dans le presse-papiers) et la carte place un bouton « Copy error details » comme **première** action, à gauche de ce que rend le slot `actions`. Un `copyText` vide le désactive. Vue exécute le chemin partagé presse-papiers-avec-notification, et le texte du bouton ne bascule jamais sur « Copied » — la notification est le seul retour. `copyLabel` remplace la formulation.

`[D]` Le miroir Rust n'a pas de presse-papiers : le bouton émet `on_copy`, l'hôte fait l'écriture et possède tout le retour, et le libellé comme le glyphe restent constants parce qu'il n'y a aucun état copié à mirer.

```hikari tsx
import { HkErrorLanding } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={stack}>
    <div style={{ height: "260px", overflow: "hidden" }}>
      <HkErrorLanding variant="inline" tone="info" title="Signed out" description="Your session ended in another tab." code="session_ended" />
    </div>
    <div style={{ height: "260px", overflow: "hidden" }}>
      <HkErrorLanding variant="inline" tone="warning" title="Quota almost spent" description="This workspace has used 92% of its monthly quota." status={429} copyText="HTTP 429 quota" />
    </div>
  </div>
);
```

```hikari rust
use hikari_components::theme::{ErrorLanding, ErrorLandingProps, ErrorLandingTone, ErrorLandingVariant};
rsx! {
    div { style: "display:grid;gap:16px",
        div { style: "height:260px;overflow:hidden",
            {ErrorLanding(ErrorLandingProps {
                variant: ErrorLandingVariant::Inline,
                tone: ErrorLandingTone::Info,
                title: "Signed out".to_string(),
                description: "Your session ended in another tab.".to_string(),
                code: "session_ended".to_string(),
                ..Default::default()
            })}
        }
        div { style: "height:260px;overflow:hidden",
            {ErrorLanding(ErrorLandingProps {
                variant: ErrorLandingVariant::Inline,
                tone: ErrorLandingTone::Warning,
                title: "Quota almost spent".to_string(),
                description: "This workspace has used 92% of its monthly quota.".to_string(),
                status: Some(429),
                copy_text: "HTTP 429 quota".to_string(),
                ..Default::default()
            })}
        }
    }
}
```

## Détails, actions et le contrat de libellé

Le slot par défaut **est** le volet de détails bruts : quand un hôte le fournit, la carte rend le cadre permanent avec un libellé « Raw error details » au-dessus du contenu du slot. Sans le slot, il n'y a aucun bloc de détails du tout. Les hôtes y rendent typiquement un [JsonTree](./json-tree.md).

Le slot `actions` se rend après le bouton de copie intégré, dans une rangée qui est `aria-live="polite"`. La rangée apparaît quand le slot existe **ou** que `copyText` n'est pas vide, si bien qu'une carte à copie seule obtient quand même sa rangée. Le slot `brand` se rend tout en haut de la carte, au-dessus de l'icône, sans enveloppe propre.

Trois libellés sont ceux du composant et sont traduits depuis le paquet : le titre par défaut (« Something went wrong » quand `title` est vide — un test de véracité, donc `title: ""` retombe), le libellé de détails et le libellé du bouton de copie. Tout le reste — y compris `description` — est pris tel quel.

`[D]` Deux différences du miroir valent d'être connues avant de styler : le jeu d'icônes empaqueté n'a pas de glyphe lucide `Braces` ni `Copy`, donc le libellé de détails repose sur `MdiIcon::Code` et le bouton de copie sur `MdiIcon::ContentCopy` ; et la barre de défilement en surcouche que la carte Vue attache au volet de détails sur les deux axes n'a pas de pendant Rust — le volet défile encore (`overflow: auto` depuis la feuille), seul le pouce peint est absent.

```hikari tsx
import { HkErrorLanding, HkButton, HkJsonTree } from "@celestia-island/hikari";

export default () => (
  <div style={{ height: "420px", overflow: "hidden" }}>
    <HkErrorLanding
      variant="inline"
      title="The export failed"
      description="Two of nine pages could not be rendered."
      code="partial_export"
      copyText={"partial_export\n\nTwo of nine pages could not be rendered.\n\npage 3: timeout\npage 7: malformed table"}
      v-slots={{
        default: () => (
          <HkJsonTree
            ariaLabel="export error details"
            value={{ code: "partial_export", pages: [3, 7] }}
          />
        ),
        actions: () => <HkButton size="sm" variant="secondary">Retry export</HkButton>,
      }}
    />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ErrorLanding, ErrorLandingProps, ErrorLandingVariant};
rsx! {
    div { style: "height:420px;overflow:hidden",
        {ErrorLanding(ErrorLandingProps {
            variant: ErrorLandingVariant::Inline,
            title: "The export failed".to_string(),
            description: "Two of nine pages could not be rendered.".to_string(),
            code: "partial_export".to_string(),
            copy_text: "partial_export\n\nTwo of nine pages could not be rendered.".to_string(),
            children: Some(rsx! {
                JsonTree {
                    aria_label: Some("export error details".to_string()),
                }
            }),
            actions: Some(rsx! {
                Button { size: ButtonSize::Sm, variant: ButtonVariant::Secondary, "Retry export" }
            }),
            ..Default::default()
        })}
    }
}
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `title` | `String` | `""` | — |
| `description` | `String` | `""` | — |
| `code` | `String` | `""` | — |
| `status` | `Number` | `undefined` | — |
| `copyText` | `String` | `""` | — |
| `copyLabel` | `String` | `""` | — |
| `tone` | `String as PropType<HErrorTone>` | `"error"` | — |
| `variant` | `String as PropType<HErrorLandingVariant>` | `"page"` | — |
| `fill` | `Boolean` | `false` | — |

### Rust

**Propriétés** — `ErrorLanding`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `title` | `String` | `""` | Pre-translated headline; empty falls back to the bundle default. |
| `description` | `String` | `""` | Pre-translated secondary text; newlines render as line breaks (the sheet's `white-space: pre-line`). |
| `code` | `String` | `""` | Wire error code chip (e.g. `unknown_provider`); empty omits the chip. |
| `status` | `Option<i32>` | `None` | HTTP status chip (e.g. 400); `None` omits the chip. |
| `copy_text` | `String` | `""` | Full error info the built-in copy action hands to the host (empty disables the action). |
| `copy_label` | `String` | `""` | Wording override for the built-in copy button; empty uses the bundle. |
| `tone` | `ErrorLandingTone` | `ErrorLandingTone::Error` | Visual severity (Vue default `error`). |
| `variant` | `ErrorLandingVariant` | `ErrorLandingVariant::Page` | Layout variant (Vue default `page`). |
| `fill` | `bool` | `false` | Fill seating — grow into a definite-height flex pane and let the details frame compress (inline variant only, like Vue). |
| `brand` | `Option<Element>` | `None` | Brand slot content, rendered at the card's top edge. |
| `children` | `Option<Element>` | `None` | The raw-details slot (Vue: the default slot — hosts render a JSON tree there). |
| `actions` | `Option<Element>` | `None` | Host action buttons, seated AFTER the built-in copy action. |
| `on_copy` | `Option<EventHandler<()>>` | `None` | The built-in copy verb — the host performs the actual clipboard write AND owns all copy feedback (see the header deltas). |

<!-- api:end -->

## Accessibilité

- Le titre est un `h1`. La variante `inline` est celle qui finit habituellement dans une page qui a déjà un `h1`, et là elle ajoute un second titre de premier niveau — vérifiez le plan quand la carte repose dans un volet.
- L'icône de teinte est dans un `div` portant `aria-hidden="true"`, donc la gravité est portée par la classe `is-{tone}` et la couleur de la puce, pas par un libellé — un utilisateur de lecteur d'écran entend le texte du code, pas « error ».
- Les puces de code et de statut sont des pastilles, c'est-à-dire du texte ; l'attribut monospace `data-mono` n'est que présentation. Il n'y a pas d'`aria-live` dessus, donc un changement de statut sur une carte déjà montée n'est pas annoncé.
- La rangée d'actions est `aria-live="polite"`, ce qui fait annoncer une confirmation de copie ou une action nouvellement ajoutée. Notez que le libellé du bouton de copie ne change jamais ; l'annonce, s'il y en a une, est la notification de l'hôte.
- Une `description` écrite avec des sauts de ligne est rendue par la feuille avec `white-space: pre-line`, si bien qu'un diagnostic multiligne garde ses retours à l'écran ; les technologies d'assistance la lisent encore comme un seul bloc de texte.
- Le volet de détails est une région défilante de hauteur fixe sans `tabindex` : un utilisateur au clavier n'atteint son contenu que par les éléments focalisables du contenu, et un utilisateur sans souris ne peut pas faire défiler une pile qui n'en a aucun. Le libellé au-dessus est `aria-hidden`, donc le volet lui-même n'a aucun nom annoncé.
- Vue attache la barre de défilement en surcouche de la famille au volet sur les deux axes. La carte Rust défile sans pouce peint : le comportement clavier et lecteur d'écran du volet est le même, seule l'affordance visible manque.

## Composants associés

- [ErrorBoundary](./error-boundary.md) — le garde-fou de plantage en ligne qui rend cette carte dans sa variante en ligne.
- [ErrorReportingOverlay](./error-reporting-overlay.md) — la prise en main sur toute la fenêtre bâtie sur cette carte.
- [JsonTree](./json-tree.md) — le contenu habituel du volet de détails bruts.
- [Badge](./badge.md) — la pastille dans laquelle le code et le statut se rendent.
