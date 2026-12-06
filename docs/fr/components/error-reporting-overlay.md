---
title: Surcouche de rapport d'erreur
icon: bug
component:
  layer: layer3
  group: status-feedback
  order: 100
  vue: HkErrorReportingOverlay
---

# ErrorReportingOverlay Surcouche de rapport d'erreur

`HkErrorReportingOverlay` est la prise en main sur toute la fenêtre pour les erreurs que rien d'autre n'a capturées : une couche assombrie plein écran tenant une carte [ErrorLanding](./error-landing.md) pour un plantage dans l'application Vue, une erreur `window` non capturée, un rejet de promesse non traité, ou un verdict que le **serveur** a injecté dans le document avant le démarrage de l'application.

Il est rare de le monter à la main. Le chemin normal tient en une ligne à l'installation — `app.use(createErrorReporting())` — qui câble les canaux de capture et monte cette surcouche sur sa propre petite instance d'application sur `document.body`, pour qu'elle s'affiche encore quand c'est l'arbre hôte lui-même qui a planté.

- Recourez-y quand l'exigence est « aucune erreur nue n'atteint jamais un visiteur » : ce qui plante après le démarrage, et ce que le serveur a dit avant.
- Une région qui peut échouer seule devrait être enveloppée dans [ErrorBoundary](./error-boundary.md) à la place — une frontière coûte un volet, la prise en main coûte la page.
- La surcouche est la moitié d'exécution de la famille erreur ; la carte est [ErrorLanding](./error-landing.md), et le troisième membre de la famille est [ErrorBoundary](./error-boundary.md).

Ce composant est **Vue uniquement** — la crate Rust n'a aucun miroir du greffon de rapport ni de la surcouche.

## Importation

```tsx
import {
  HkErrorReportingOverlay,
  createErrorReporting,
  reportGlobalError,
  clearGlobalError,
  type HkErrorReportingOptions,
  type HkReportedError,
} from "@celestia-island/hikari";
```

`HkErrorReportingOverlay` lui-même ne prend **aucun prop** : il rend depuis l'état de rapport au niveau du module et les options de l'installation la plus récente. Sa surface publique, ce sont les fonctions autour de lui.

## Installer le greffon

`createErrorReporting(options)` renvoie un greffon Vue ordinaire, si bien que toute la pile de capture tient en un `app.use(...)` :

- `app.config.errorHandler` capture ce que lèvent les arbres de rendu, les observateurs, les hooks de cycle de vie et les chargements de composants asynchrones. Un gestionnaire préexistant est **chaîné**, pas écarté : il s'exécute d'abord, et s'il lève, le rapport se déclenche quand même.
- Les événements `error` de `window` capturent les erreurs de script hors de Vue. Un cas est délibérément écarté : une erreur que le navigateur a masquée en `"Script error."` avec un objet `error` nul est journalisée comme avertissement et ignorée, parce qu'un script d'origine différente (un userscript, une extension de navigateur) n'est pas le plantage de cette page et que l'enregistrement ne porterait rien d'actionnable.
- `unhandledrejection` capture les promesses que rien n'a attendues.
- L'installation **arbitre aussi le verdict du serveur sur ce document** : quand la navigation a été répondue avec une erreur, le serveur le remet par une île JSON ; l'installation le lit une fois, le consomme, et lève la carte pour lui immédiatement — avant que l'arbre hôte ne puisse dessiner ou rediriger quoi que ce soit.

Deux options rétrécissent les canaux : `captureWindow` et `captureRejection` (tous deux `true` par défaut), plus `shouldReport(err, source)` pour écarter entièrement une erreur — ni surcouche, ni `onError` — et `onError(err, source)` comme accroche de télémétrie, qui se déclenche pour chaque erreur acceptée, y compris celles qui arrivent pendant que la carte est déjà levée.

Le montage lui-même est gardé : un échec pendant le montage de la surcouche journalise et nettoie au lieu de récurser dans un autre rapport, et les écouteurs de fenêtre sont installés une fois par document, définitivement.

```tsx
// Entry point — once, before the app mounts:
const app = createApp(Root);
app.use(createErrorReporting({ onError: (err, source) => report(err, source) }));
app.mount("#app");
```

L'exemple est délibérément inerte : installer le greffon depuis un aperçu de documentation attacherait des écouteurs globaux et monterait une application au niveau du corps, dont l'aperçu ne peut nettoyer ni l'un ni l'autre en sûreté. Les sections ci-dessous montrent les appels qu'un hôte fait.

## Lever, effacer et rapporter à la main

Trois fonctions forment le bord impératif :

- `reportGlobalError(err, source = "manual")` lève la carte depuis n'importe où — une surface de repli fatal qui décide après que la SPA est déjà debout peut router ici au lieu de fabriquer une prise en main à la main.
- `clearGlobalError()` écarte la carte et démonte l'application de surcouche.
- `resetErrorReportingForTests()` (tests seulement) réinitialise le singleton, les écouteurs et l'application de surcouche. Ne l'appelez pas depuis du code de produit.

Le rapport est **première erreur gagnante** : pendant que la carte est levée, les erreurs suivantes journalisent encore et atteignent encore `onError`, mais ne remplacent jamais la carte. C'est ce qui empêche une cascade d'erreurs en chaîne de faire clignoter une carte de plantage par erreur.

Effacer ne désinstalle rien : les écouteurs restent attachés, si bien que la prochaine erreur acceptée lève de nouveau la carte.

```hikari tsx
import { clearGlobalError, reportGlobalError } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const trail = ref("nothing yet");
const stack: CSSProperties = { display: "grid", gap: "8px", justifyItems: "start" };

export default () => (
  <div style={stack}>
    <button type="button" onClick={() => { trail.value = "raised"; reportGlobalError(new TypeError("boom"), "manual"); }}>
      Raise the landing
    </button>
    <button type="button" onClick={() => { trail.value = "cleared"; clearGlobalError(); }}>
      Clear it
    </button>
    <span>{trail.value}</span>
  </div>
);
```
Le premier bouton enregistre seulement, le second lève la vraie carte, et le troisième l'efface ; la liste locale rend la différence visible dans une seule carte.

## Ce que montre la carte, et la carte propre à l'hôte

La carte intégrée est la carte d'erreur en mode `page`, nourrie de l'enregistrement normalisé :

- `code` est le nom de l'erreur, et `status` n'est présent que pour une passation **serveur** — une puce `HTTP {n}` qu'une erreur d'exécution n'obtient jamais, même quand l'objet lancé se trouve porter un champ `status` ;
- `title` est `options.title` ou « Something went wrong » ; `description` est `options.describe(err)` ou le message propre à l'erreur, avec « An unhandled error occurred » en repli ;
- `copyText` est un enregistrement en texte ordinaire : un titre (préfixé `HTTP {status}` pour une passation serveur) plus la pile, la source et la chaîne `info` de Vue, ou le corps de réponse imprimé proprement pour une passation serveur ;
- le volet de détails tient un [JsonTree](./json-tree.md) de `{ name, message, source, stack?, info? }`, ou de `{ status, code, message, response? }` pour une passation serveur ;
- les actions sont « Back to home » et « Retry ». L'accueil vaut par défaut `window.location.assign("/")` et est caché quand `homeHref: false` ; la nouvelle tentative vaut par défaut un `window.location.reload()` complet. `onHome` / `onRetry` remplacent l'un et l'autre.

La teinte suit le statut : un 4xx est le problème de la requête plutôt qu'un plantage, donc la carte se lève en `warning` ; 5xx et toute erreur d'exécution sans statut restent en `error`.

`options.landing(err)` échange toute la carte contre celle de l'hôte. La coquille de prise en main, les canaux de capture et le montage survivant au plantage restent tous ; la carte intégrée et ses actions s'effacent entièrement, et `title`, `describe`, `homeHref`, `onHome` et `onRetry` sont tous ignorés.

`[D]` La surcouche rend son propre `<HToast teleport={false} />` dans la prise en main, parce que la prise en main repose au-dessus de la racine de surcouche de la famille et qu'une notification téléportée se peindrait sous l'arrière-plan opaque. Un `landing` composé par l'hôte doit monter sa propre notification sur place si sa carte en pousse une.

```tsx
// Opting into a host card: the shell, the channels and the takeover stay hikari's.
app.use(
  createErrorReporting({
    landing: (err) => <ConsoleErrorCard report={err} />,
    onError: (err, source) => report(err, source),
  }),
);
```

<!-- api:start -->
## API

### Vue

<!-- api:end -->

## Accessibilité

- La racine de la prise en main est `div.hk-error-reporting-overlay` avec `role="alertdialog"`, `aria-live="assertive"` et `aria-modal="true"`. Elle ne porte ni `aria-label` ni `aria-labelledby`, si bien que la coquille n'annonce aucun nom propre ; son contenu commence par le titre `h1` de la carte.
- `aria-modal="true"` déclare la page derrière inerte, et en pratique la prise en main la couvre effectivement. Rien ici ne s'écarte par Échap ni par une pression sur l'arrière-plan : l'issue est l'action propre à la carte, qui appartient à l'hôte (ou les défauts : accueil et nouvelle tentative).
- La surcouche ne gère aucun focus : elle ne déplace pas le focus dedans et ne le piège pas. Un utilisateur au clavier dont le focus était dans l'arbre planté se retrouve sur un élément qui peut ne plus exister, et la tabulation suivante repart du document. Un vrai contrat de dialogue, si on le veut, est l'affaire de l'hôte.
- La rangée d'actions de la carte est `aria-live="polite"` et vit dans une coquille dont la région propre est assertive ; un message qui atterrit dans la rangée d'actions est donc annoncé par la rangée polie pendant que la coquille autour revendique déjà l'attention.
- L'erreur de script masquée par origine différente est ignorée à dessein ; rien n'est annoncé pour elle, et la console reçoit une ligne d'avertissement.
- Les rapports sont première erreur gagnante, donc une cascade d'erreurs en chaîne ne se déverse pas dans la région assertive : la carte est levée une fois par épisode.

## Composants associés

- [ErrorLanding](./error-landing.md) — la carte dans la prise en main.
- [ErrorBoundary](./error-boundary.md) — le garde-fou par sous-arbre, pour les erreurs qui ne doivent pas coûter la page entière.
- [JsonTree](./json-tree.md) — la visionneuse du volet de détails bruts.
