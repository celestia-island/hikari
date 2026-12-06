---
title: Frontière d'erreur
icon: shield-alert
component:
  layer: layer3
  group: status-feedback
  order: 80
  vue: HkErrorBoundary
  rust: ErrorBoundary
---

# ErrorBoundary Frontière d'erreur

`HkErrorBoundary` est le garde-fou de plantage en ligne : il enveloppe un sous-arbre, capture ce qu'un descendant lève pendant le rendu ou un hook de cycle de vie, empêche l'erreur de se propager plus loin, et échange le sous-arbre contre la carte d'erreur partagée — la même carte qu'utilisent les prises en main pleine page, dans sa variante `inline` — avec une icône de teinte, le nom de l'erreur en puce, le message, le nom / message / pile bruts dans un volet de détails de hauteur fixe et un bouton de nouvelle tentative.

`ErrorBoundary` est le miroir Rust. Ce n'est **pas** un capteur : la forme Rust est un slot d'erreur contrôlé, parce que le framework n'a aucun hook de capture d'erreur.

- Recourez-y autour de tout sous-arbre qui peut échouer indépendamment — un volet de réglages, un panneau de données, un widget tiers — pour qu'un plantage coûte une région au lieu de la page.
- Pour la page entière, le frère au niveau de la page est [ErrorLanding](./error-landing.md) dans sa variante `page` ; pour les erreurs que rien n'a capturées du tout, montez `createErrorReporting` et laissez [ErrorReportingOverlay](./error-reporting-overlay.md) prendre le relais.
- La frontière rend la carte, elle ne rend pas de repli sur mesure : l'aspect de la famille est un seul dessin, et un hôte qui veut une autre carte passe `fallback`.

## Importation

```tsx
import { HkErrorBoundary } from "@celestia-island/hikari";
```

```rust
// The mirror lives in the crate's `theme` module, not at its root.
use hikari_components::theme::ErrorBoundary;
use hikari_components::theme::{BoundaryError, error_boundary_capture};
```

L'importation Rust est délibérément longue. `ErrorBoundary` est déclaré dans `theme/error_boundary.rs` et le réexport `pub use theme::{ … }` propre à la racine de la crate liste l'**API** du thème (`ThemeProvider`, les palettes, le registre) et non ce composant, si bien que ni `use hikari_components::*` ni un `ErrorBoundary { … }` nu ne l'amènent. Deux graphies ont été essayées contre la barrière et échouent :

- un `ErrorBoundary { … }` nu par-dessus les globs de l'enveloppe d'exemple — `error[E0425]: cannot find function, tuple struct or tuple variant `ErrorBoundary` in this scope` ;
- `rsx! { hikari_components::theme::ErrorBoundary { … } }` — `error: unexpected token` sous le nom du composant (un bloc de composant `rsx!` accepte un identifiant, pas un chemin).

Un `use hikari_components::theme::ErrorBoundary;` au niveau du bloc avant le `rsx!` est ce qui fonctionne, et c'est ce que fait chaque barrière de cette page. La fonction prend sa structure de props, donc une barrière nomme aussi `ErrorBoundaryProps` — elle est dans le prelude, et les exemples l'importent à côté de la fonction pour que la barrière se lise pareil quels que soient les globs de l'enveloppe.

Contrairement à une balise de composant, le miroir prend une structure de props comme argument, si bien que chaque barrière Rust de cette page le rend comme expression enfant — `{ErrorBoundary(ErrorBoundaryProps { … })}` — plutôt que comme bloc `ErrorBoundary { … }`. La forme d'expression entre accolades compile et peint la carte (vérifié contre la barrière ; la même forme qu'utilisent `status_bar.rs` et `admin_table_page.rs` dans l'arbre).

## Le modèle de capture : Vue capture, Rust reçoit

En Vue, la frontière possède la capture. `onErrorCaptured` intercepte l'erreur de rendu d'un descendant, la journalise sous `[ErrorBoundary:<name>]`, la garde dans une ref locale et renvoie `false` pour arrêter la propagation. Tant que la ref n'est pas nulle, le composant rend le repli (ou la carte intégrée) au lieu du slot ; `retry()` efface la ref et le slot se rend de nouveau.

`[D]` La forme Rust transforme la frontière en **slot d'erreur contrôlé** : c'est l'hôte qui capture, sérialise et injecte l'erreur par `error`, et `error: None` rend les enfants tels quels — l'équivalent exact de la branche « aucune erreur capturée » de Vue. `on_retry` est le verbe de nouvelle tentative : le `retry()` de Vue effaçait la ref locale, ici l'hôte remet `error` à `None` quand la fonction de rappel se déclenche. Le fil d'Ariane `console.error` est aussi côté hôte ; le miroir rend, il ne journalise pas.

`BoundaryError { name, message, stack }` est la forme capturée, et `error_boundary_capture(name, message, stack)` est la normalisation de Vue : un `name` vide devient `"Error"`, ce avec quoi arrive un lancer qui n'est pas une `Error`.

```hikari tsx
import { HkErrorBoundary } from "@celestia-island/hikari";

const Boom = () => {
  throw new Error("The settings pane could not load its schema.");
};

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <HkErrorBoundary name="settings" errorTitle="Settings unavailable">
      <Boom />
    </HkErrorBoundary>
  </div>
);
```

```hikari rust
use hikari_components::theme::ErrorBoundary;
use hikari_components::theme::{error_boundary_capture, ErrorBoundaryProps};
let err = error_boundary_capture("Error", "The settings pane could not load its schema.", "");
rsx! {
    div { style: "display:grid;gap:12px",
        {ErrorBoundary(ErrorBoundaryProps {
            name: "settings".to_string(),
            error: Some(err),
            error_title: "Settings unavailable".to_string(),
            ..Default::default()
        })}
    }
}
```

La carte TSX lève pendant le rendu, est capturée par la frontière et montre la carte en ligne ; la carte Rust montre la même carte depuis une erreur fournie par l'hôte. C'est toute la différence entre les deux côtés en une image.

## Ce que contient le repli

Sans prop `fallback`, la carte intégrée est [ErrorLanding](./error-landing.md) en mode `inline`, nourrie comme suit :

- `title` — `errorTitle`, ou le défaut traduit « Something went wrong » ;
- `description` — le `message` de l'erreur ;
- `code` — le `name` de l'erreur, rendu comme puce assortie à la teinte ;
- `copyText` — l'erreur formatée, `Name: message` plus une ligne vide et la pile quand il y en a une, remise à l'action de copie intégrée de la carte (dont `copyErrorLabel` peut remplacer le libellé) ;
- le slot de détails — un [JsonTree](./json-tree.md) de `{ name, message, stack?, boundary? }`, où `boundary` n'apparaît que quand la frontière porte un nom autre que `"unknown"` ;
- la rangée d'actions — un unique bouton `Retry` dont `retryLabel` peut remplacer le libellé.

`[D]` Le glyphe du bouton de nouvelle tentative est `MdiIcon::Loading`, la marque de flèche circulaire MDI empaquetée — le jeu d'icônes n'a pas de `RefreshCw` lucide. Et l'action de copie de la carte n'a pas de presse-papiers dans ce moteur d'exécution : elle émet `on_copy`, et c'est un hôte Rust qui fait l'écriture et possède le retour.

`fallback` remplace toute la carte. En Vue, c'est une fonction de `(formattedError, retry)` — la fermeture de nouvelle tentative est remise, pour que la carte de l'hôte puisse retenter sans toucher la frontière. `[D]` En Rust, elle ne prend que l'erreur formatée : `Option<Rc<dyn Fn(&str) -> Element>>`, le verbe de nouvelle tentative appartenant à l'hôte comme la capture elle-même.

```hikari tsx
import { HkErrorBoundary } from "@celestia-island/hikari";

const Boom = () => {
  throw new TypeError("rows.filter is not a function");
};

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <HkErrorBoundary
      name="member-list"
      retryLabel="Reload the list"
      copyErrorLabel="Copy the report"
      fallback={(formatted: string, retry: () => void) => (
        <div style={{ display: "grid", gap: "8px", padding: "12px", border: "1px solid #ccc", borderRadius: "8px" }}>
          <strong>The member list crashed.</strong>
          <code style={{ whiteSpace: "pre-wrap" }}>{formatted}</code>
          <button type="button" onClick={retry}>Try the list again</button>
        </div>
      )}
    >
      <Boom />
    </HkErrorBoundary>
  </div>
);
```

```hikari rust
use std::rc::Rc;
use hikari_components::theme::ErrorBoundary;
use hikari_components::theme::{
    error_boundary_capture, ErrorBoundaryProps, ErrorLanding, ErrorLandingProps, ErrorLandingVariant,
};
let err = error_boundary_capture("TypeError", "rows.filter is not a function", "");
rsx! {
    div { style: "display:grid;gap:12px",
        {ErrorBoundary(ErrorBoundaryProps {
            name: "member-list".to_string(),
            error: Some(err),
            fallback: Some(Rc::new(|_formatted: &str| {
                ErrorLanding(ErrorLandingProps {
                    variant: ErrorLandingVariant::Inline,
                    title: "The member list crashed.".to_string(),
                    ..Default::default()
                })
            })),
            ..Default::default()
        })}
    }
}
```

Les deux replis sont délibérément de formes différentes : celui de Vue reçoit le texte formaté et la fermeture de nouvelle tentative, celui de Rust reçoit le texte et bâtit la carte lui-même. Aucun n'est un défaut de miroir — le type de fermeture est différent à dessein.

## Santé, reprise et l'enregistrement de détails

Tant que la frontière est saine, elle rend le slot par défaut tel quel — sans enveloppe, sans substitut, sans `div` supplémentaire. Cela compte pour le CSS : une frontière insérée entre un parent flex et ses enfants ne change rien à la mise en page tant qu'elle n'échoue pas.

La reprise est possédée par l'appelant dans les deux langages, mais le mécanisme diffère. En Vue, `retry()` est interne, et le bouton intégré l'appelle directement ; un `fallback` d'hôte la reçoit comme second argument. En Rust, rien dans le composant ne connaît l'erreur, donc le bouton Réessayer intégré n'appelle que `on_retry`, et l'hôte doit réinitialiser son propre signal. La réactivité est celle de l'hôte : une frontière qui continue de rendre `error: Some(…)` continue de rendre la carte.

L'enregistrement de détails est pur et testable — `name` et `message` toujours, `stack` seulement s'il est présent, `boundary` seulement quand le nom n'est pas `"unknown"`. C'est cette dernière règle qui fait que le nom par défaut laisse la clé entièrement absente au lieu d'écrire `"boundary": "unknown"`.

```hikari tsx
import { HkErrorBoundary } from "@celestia-island/hikari";
import { ref } from "vue";

const failing = ref(true);

const Flaky = () => {
  if (failing.value) throw new Error("Transient failure");
  return <p>The pane rendered after a retry.</p>;
};

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <button type="button" onClick={() => { failing.value = !failing.value; }}>
      {failing.value ? "Break it again" : "Retry state"}
    </button>
    <HkErrorBoundary name="flaky-pane">
      <Flaky />
    </HkErrorBoundary>
  </div>
);
```

```hikari rust
use hikari_components::theme::ErrorBoundary;
use hikari_components::theme::{error_boundary_capture, ErrorBoundaryProps};
let healthy = use_signal(|| false);
let retry = healthy.clone();
let err = error_boundary_capture("Error", "Transient failure", "at Flaky (pane.tsx:12:9)");
rsx! {
    div { style: "display:grid;gap:12px",
        {ErrorBoundary(ErrorBoundaryProps {
            name: "flaky-pane".to_string(),
            error: if healthy.read() { None } else { Some(err) },
            on_retry: Some(event_handler(move |()| retry.set(true))),
            children: rsx! { p { "The pane rendered after a retry." } },
            ..Default::default()
        })}
    }
}
```

La carte Rust rend la branche saine (la capture est générée avec `healthy` faux), ce qui est la même branche « slot tel quel » que prend Vue une fois que `retry()` a effacé sa ref.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `name` | `String` | `"unknown"` | — |
| `fallback` | `Function as PropType<(err: string, retry: () => void) => VNode>` | `undefined` | — |
| `errorTitle` | `String` | `""` | — |
| `copyErrorLabel` | `String` | `""` | — |
| `retryLabel` | `String` | `""` | — |

### Rust

**Propriétés** — `ErrorBoundary`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `name` | `String` | `"unknown".to_string()` | Boundary identity, reported as `boundary` in the details record (Vue default `"unknown"`, which omits the key). |
| `error` | `Option<BoundaryError>` | `None` | The host-captured error (see the header). |
| `error_title` | `String` | `String::new()` | Headline override for the built-in landing (Vue: `errorTitle`; empty falls back to the landing's own default title). |
| `copy_error_label` | `String` | `String::new()` | Wording override for the landing's built-in copy action (Vue: `copyErrorLabel`). |
| `retry_label` | `String` | `String::new()` | Retry button label override (Vue: `retryLabel`). |
| `fallback` | `Option<Rc<dyn Fn(&str) -> Element>>` | `None` | Host fallback renderer, fed the formatted error (Vue: `fallback(err, retry)` — the retry closure is host-owned here, see the header). |
| `children` | `Element` | `VNode::default()` | The guarded subtree (Vue: the default slot). |
| `on_retry` | `Option<EventHandler<()>>` | `None` | The retry verb — the host clears `error` when it fires. |

<!-- api:end -->

## Accessibilité

- Le repli est du contenu, pas un dialogue : la variante `inline` de la carte n'a ni surcouche, ni piège de focus, ni `role="alert"`. Rien n'annonce le plantage — un utilisateur de lecteur d'écran le découvre en relisant la région. Un hôte qui doit l'annoncer devrait envelopper la frontière dans une région live polie.
- L'icône de teinte est décorative (`aria-hidden`), et la puce du nom d'erreur se rend en texte, si bien que le nom technique est lu une fois.
- Le libellé du volet de détails (« Raw error details ») est lui-même `aria-hidden` ; l'arbre qu'il contient fournit la structure. Le volet est de hauteur fixe et défile, si bien qu'une longue pile est atteignable mais demande un défilement dans la carte plutôt que dans la page.
- Le bouton Réessayer est un bouton ordinaire avec un vrai libellé, atteignable dans l'ordre de lecture après le message. Rien n'est focalisé à l'échec — le plantage ne déplace le focus nulle part, donc un utilisateur au clavier reste où il était, ce qui peut être un contrôle qui n'existe plus.
- En Rust, tout le sous-arbre est simplement absent tant que `error` est `Some` : les enfants ne sont ni rendus ni cachés, donc rien de l'arbre planté ne reste dans l'arbre d'accessibilité.
- La clé `boundary` de l'enregistrement de détails est la seule façon dont un rapport dit où le plantage a eu lieu ; une frontière laissée à son nom par défaut produit un enregistrement sans aucun emplacement.

## Composants associés

- [ErrorLanding](./error-landing.md) — la carte que rend la frontière, dans sa variante en ligne.
- [ErrorReportingOverlay](./error-reporting-overlay.md) — la même carte en prise en main sur toute la fenêtre, pour les erreurs que rien n'a capturées.
- [JsonTree](./json-tree.md) — la visionneuse dans le volet de détails bruts.
