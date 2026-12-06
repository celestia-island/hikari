---
title: Dialogue CAPTCHA
icon: shield-check
component:
  layer: layer3
  group: auth-identity
  order: 60
  vue: HkCaptchaModal
  rust: CaptchaModal
---

# CaptchaModal Dialogue CAPTCHA

`HkCaptchaModal` est l'hôte modal de [CaptchaWidget](./captcha-widget.md) : un cadre [Modal](./modal.md) qui s'ouvre à la demande — en général au moment de la soumission — rend le widget du fournisseur avec une ligne d'invite, transmet le jeton de vérification, et se ferme de lui-même quand le fournisseur rapporte une erreur pour que l'appelant puisse afficher son propre message.

`CaptchaModal` est le miroir Rust : le même cadre et la même invite, avec le défi fourni par l'hôte.

- Utilisez le dialogue modal quand la vérification doit interrompre un flux à un moment donné (une soumission, un « continuer » sur un formulaire déjà rempli) au lieu d'occuper de la place dans le formulaire.
- Utilisez le widget en ligne quand le captcha fait partie de la mise en page du formulaire et que le visiteur doit le voir tôt.
- La largeur par défaut est `30rem` — un cran plus étroite que le défaut `32rem` du cadre, pour que le défi repose dans une carte plus serrée.

## Importation

```tsx
import { HkCaptchaModal } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CaptchaModal, CaptchaChallenge, CaptchaProvider, CaptchaState
use hikari_components::prelude::*; // CaptchaModalProps, rsx!, VNode
```

`CaptchaModal` est une fonction ordinaire, `CaptchaModal(CaptchaModalProps { … })` ; dans `rsx!`, la forme élément est `CaptchaModal { … }`. Le cadre qu'il dessine est le `feedback::Modal` déjà miré, si bien que son balisage et celui du cadre Vue partagent les classes `hk-modal*`.

## Ouvrir, fermer et l'invite

`modelValue` (Vue) / `open` (Rust) est le seul état, et il est contrôlé : le dialogue modal ne s'ouvre jamais tout seul. Vue ne rend le widget intérieur que tant que `modelValue` est vrai ; le cadre Rust renvoie entièrement un vnode vide quand `open` est faux. Une fermeture est demandée d'une seule façon — le ✕, une pression sur la surcouche ou Échap — et le composant s'arrête là.

Vue réémet cette demande comme `update:modelValue(false)` et se ferme **de lui-même** quand le widget rapporte une erreur, pour qu'un défi échoué ne laisse pas un dialogue modal avec un widget mort à l'écran. `[D]` La forme Rust rapporte chaque demande de fermeture par `on_open_change(false)` et ne se ferme jamais d'elle-même : sans fournisseur dans le widget, il n'y a aucun canal d'erreur auquel réagir, donc c'est l'hôte qui décide qu'une tentative a échoué et ferme le cadre lui-même.

La ligne d'invite est du texte fixe — « Complete the verification below to continue » — et n'est pas un prop. Le titre est un prop, mais un titre non posé n'est pas la chaîne vide : il retombe sur « Security check », et la lecture de Vue est sur la nullité, donc un titre explicitement vide reste vide.

```hikari tsx
import { HkCaptchaModal } from "@celestia-island/hikari";

export default () => (
  <HkCaptchaModal
    modelValue
    siteKey=""
    title="Security check"
    onUpdate:modelValue={() => {}}
  />
);
```

```hikari rust
rsx! {
    CaptchaModal {
        open: true,
        site_key: String::new(),
    }
}
```

Avec une clé de site vide, les deux cartes peignent l'avis de substitution du widget dans le cadre : le dialogue modal est le cadre, le widget est ce que le cadre héberge, et le mode sans configuration propre au widget transparaît inchangé. La capture courte et d'apparence fausse de la carte Rust est un **défaut du miroir, pas le contrat** : un `connect(props, (…).map(…))` dans le bloc `Modal` laisse tomber la fonction de transmission des props et la remplace par sa valeur de retour, si bien que le slot enfant arrive comme un `Option<Void>` et se rend comme le texte `undefined` là où le contenu du cadre devrait être.

## Ce que le cadre transmet

Vue transmet quatre props au widget — `siteKey`, `provider`, `scriptUrl` et `attempt` — et réémet son événement `verify` tel quel. Il n'y a aucun passthrough de `disabled` : le dialogue modal n'a aucun moyen de désactiver le widget, donc un déploiement sans clé passe par le mode de substitution.

La forme Rust transmet le vocabulaire de défi côté hôte à la place : `challenges`, `attempt`, `state` et `challenge_content` atteignent tous le widget, et `site_key` / `provider` voyagent comme données. `[D]` `scriptUrl` ne fait pas partie de la surface Rust, et `verify` / `error` n'y sont pas des événements — le chemin de réponse appartient à l'hôte.

`[D]` La forme Rust ajoute un **slot d'enfants** que Vue n'a pas : du contenu rendu dans `.s-captcha-modal` après l'invite et le widget. C'est là que vont le champ de réponse et le bouton de soumission, parce que l'interface de réponse de Vue vit dans l'iframe du fournisseur et n'a besoin d'aucun canal. Le cadre publie aussi l'état visuel du widget comme `data-state` sur `.s-captcha-modal`, ce que Vue ne fait pas.

```hikari tsx
import { HkCaptchaModal } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const attempt = ref(0);
const last = ref("no token yet");

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <button type="button" onClick={() => { attempt.value += 1; last.value = `attempt ${attempt.value}`; }}>
      Force a fresh challenge
    </button>
    <span>{last.value}</span>
    <HkCaptchaModal
      modelValue={open.value}
      siteKey=""
      attempt={attempt.value}
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
      onVerify={(token: string) => { last.value = `token ${token}`; }}
      onError={(message: string) => { last.value = `error ${message}`; }}
    />
  </div>
);
```

```hikari rust
let close = use_signal(|| true);
rsx! {
    CaptchaModal {
        open: true,
        site_key: "host-issued".to_string(),
        challenges: vec![CaptchaChallenge::new("H7Q2", 21)],
        attempt: 0,
        state: CaptchaState::Idle,
        width: "30rem".to_string(),
        on_open_change: Some(event_handler(move |_value: bool| close.set(false))),
    }
}
```

## Largeur, titre et le cadre dessous

`width` prend les préréglages propres au cadre (`xs` 20 rem, `sm` 32 rem, `md` 40 rem, `lg` 56 rem, `xl` 72 rem) ou n'importe quelle valeur `max-width` CSS ; le défaut est `30rem`, ce qui explique qu'une carte de captcha soit un peu plus étroite qu'un dialogue modal ordinaire. La valeur est plafonnée à `min(<value>, calc(100% - 2 * var(--viewport-gutter, 16px)))` par le cadre, et sur téléphone le cadre s'amarre en feuille basse.

`[D]` Tout ce que le cadre laisse à l'hôte en Rust, le dialogue modal en hérite : pas de `<Teleport>`, donc la surface se rend sur place avec `position: fixed` et ne doit pas se trouver dans un ancêtre transformé ou `contain`é ; aucune bande z au-delà du contexte d'empilement de l'hôte ; aucun piège de focus ; aucune transition de sortie, donc aucun `afterLeave`.

```hikari tsx
import { HkCaptchaModal } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(false);
const trail: string[] = [];

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <button type="button" onClick={() => { open.value = true; }}>Verify to continue</button>
    <HkCaptchaModal
      modelValue={open.value}
      siteKey=""
      title="One more check"
      width="sm"
      onUpdate:modelValue={(value: boolean) => { open.value = value; trail.push(String(value)); }}
      onError={(message: string) => { trail.push(message); }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        CaptchaModal {
            open: true,
            title: Some("One more check".to_string()),
            site_key: String::new(),
            width: "sm".to_string(),
        }
        CaptchaModal { open: false, site_key: String::new() }
    }
}
```

La seconde instance Rust est fermée et ne peint donc rien du tout — c'est la branche vnode vide du cadre, pas un trou stylé. Rien dans la carte ci-dessus n'est fermable dans une capture : une capture n'exécute jamais de gestionnaire, donc le ✕ et la surcouche peignent le chemin de demande auquel un hôte vivant répond.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `false` | — |
| `siteKey` | `String` | — | ✓ |
| `provider` | `String as PropType<HkCaptchaProvider>` | `"turnstile"` | — |
| `scriptUrl` | `String` | `undefined` | — |
| `attempt` | `Number` | `0` | — |
| `title` | `String` | `undefined` | — |
| `width` | `String as PropType<ModalWidth>` | `"30rem"` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:modelValue` | `boolean` |
| `verify` | `string` |
| `error` | `string` |

### Rust

**Propriétés** — `CaptchaModal`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `title` | `Option<String>` | `None` | Header title; unset falls back to the catalog's "Security check" (Vue: `title ?? t(...)`). |
| `width` | `String` | `"30rem".to_string()` | Named preset (`xs`…`xl`) or any CSS max-width (Vue's `HkCaptchaModal` default is `30rem`). |
| `site_key` | `String` | `""` | Forwarded to the widget (Vue: `siteKey`). |
| `provider` | `CaptchaProvider` | `CaptchaProvider::Turnstile` | Forwarded to the widget (Vue: `provider`). |
| `attempt` | `u32` | `0` | Forwarded to the widget: bumping it rotates the challenge (&#91;D3&#93; of the widget mirror). |
| `challenges` | `Vec<CaptchaChallenge>` | `[]` | Forwarded to the widget: the host's challenge list. |
| `state` | `CaptchaState` | `CaptchaState::Idle` | Forwarded to the widget: the controlled visual state. |
| `challenge_content` | `Option<Element>` | `None` | Forwarded to the widget: a host-painted challenge that wins over `challenges`. |
| `children` | `Element` | `(empty)` | Host content rendered inside `.s-captcha-modal` after the widget (&#91;D4&#93;): the answer field / submit button the provider iframe used to own. |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the requested open state (Vue: `update:modelValue`); the modal only ever requests `false` (✕, overlay click or Esc), and the host owns `open`. |

<!-- api:end -->

## Accessibilité

- Le cadre est `role="dialog"` avec `aria-modal="true"` et prend son nom accessible du titre. Un dialogue modal de captcha avec un titre vide et sans repli serait sans nom — le repli sur la nullité vers « Security check » est ce qui empêche que cela arrive par accident.
- Vue fait tourner le piège de focus du dialogue modal : la tabulation reste dans le cadre, le focus entre à l'ouverture et revient au déclencheur à la fermeture. Le cadre Rust livre les attributs ARIA et `tabindex="-1"` mais aucun piège et aucune gestion du focus, donc un hôte Rust place et restaure le focus lui-même.
- Échap n'atteint le cadre que tant que `closable` (le défaut) est vrai. En Vue la touche est lue à la racine et cède à un contrôle imbriqué qui a déjà appelé `preventDefault` ; en Rust, sans piège, elle n'est vue que tant que le focus est dans le dialogue.
- Parce que les fournisseurs rendent dans leur propre iframe, le chemin clavier interne du défi appartient à Cloudflare ou à Google. Ni le dialogue modal ni le widget n'ajoutent de repère ou de libellé autour.
- La fermeture automatique sur erreur est silencieuse : rien n'annonce que le dialogue modal s'en est allé. Un hôte qui a besoin d'un message d'échec audible rend sa propre région live après la fermeture.
- Le slot d'enfants Rust est là où vit le champ de réponse, et ce champ est la seule saisie de captcha atteignable au clavier dans la forme Rust — donnez-lui un vrai `<label>`, pas un substitut.

## Composants associés

- [CaptchaWidget](./captcha-widget.md) — le widget que ce dialogue héberge, et son alternative en ligne.
- [Modal](./modal.md) — le cadre dessous, avec sa propre largeur, sa marge et son contrat de fermeture.
- [AuthSubmitButton](./auth-submit-button.md) — le contrôle de soumission qui ouvre ce dialogue au moment de la soumission.
