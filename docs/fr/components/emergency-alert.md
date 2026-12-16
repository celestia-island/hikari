---
title: Alerte d'urgence
icon: siren
component:
  layer: layer3
  group: status-feedback
  order: 120
  vue: HkEmergencyAlert
---

# EmergencyAlert Alerte d'urgence

`HkEmergencyAlert` est la prise en main plein écran de la famille des notifications : quand une condition invalide le travail normal jusqu'à sa résolution — un quota épuisé, tous les liens de plateforme à terre — une couche assombrissante plus une bande à bandes de signal prennent l'écran avec une icône de teinte, un micro-sur-titre, un titre, une description facultative, la puce de code de la gravité, les actions de l'hôte et un report intégré « Hide for now ».

C'est le **moteur de rendu et l'hôte** du contexte d'alerte d'urgence, pas un composant à état propre : les alertes sont levées, reportées et effacées par `useEmergencyAlert` (ou les fonctions au niveau du module), et ce composant peint ce que le contexte détient actuellement. Montez-le **une fois** au niveau de la coquille, à côté des notifications.

- Recourez au contexte quand une condition bloque le travail lui-même ; un avis écartable est une [Toast](./toast.md) ou une [Alert](./alert.md), et une défaillance régionale est un [ErrorBoundary](./error-boundary.md).
- La bande ne bloque jamais : la couche est en `pointer-events: none` et seule la bande elle-même est interactive, si bien que le travail dessous continue pendant que l'alerte tient (une direction de l'utilisateur assumée — une alerte au travers de laquelle on ne peut pas travailler est un dialogue modal, pas ceci).
- Ce composant est **Vue uniquement** — la crate Rust n'a pas de bande d'urgence.

## Importation

```tsx
import {
  HEmergencyAlert,
  raiseEmergencyAlert,
  clearEmergencyAlert,
  snoozeEmergencyAlert,
  useEmergencyAlert,
  type EmergencyAction,
  type EmergencyAlertOptions,
  type EmergencySeverity,
} from "@celestia-island/hikari";
```

`HEmergencyAlert` ne prend **aucun prop** et n'émet rien. Toute l'API est le contexte qu'il lit : `raiseEmergencyAlert(opts)`, `clearEmergencyAlert(id)`, `snoozeEmergencyAlert(id)` et `unsnoozeEmergencyAlert(id)`, ou la vue réactive `useEmergencyAlert()` (`alerts`, `raise`, `clear`, `snooze`).

## Lever une alerte

Une alerte s'identifie par un **id choisi par l'appelant et espacé de noms**. Relancer le même id met à jour l'élément existant sur place — gravité, titre, description, code, sur-titre, actions, écartabilité — et un re-report n'est pas réanimé par une mise à jour : une alerte que l'utilisateur a masquée reste masquée jusqu'à ce que son épisode soit effacé.

`EmergencyAlertOptions` est toute l'entrée : `id`, `severity` (`"danger"` ou `"warning"`), `title`, et les facultatifs `description`, `code`, `kicker`, `actions`, `dismissible` (`true` par défaut) et le hook `onSnooze`. Les titres et descriptions sont attendus déjà traduits — le composant ne traduit que ses propres libellés et le sur-titre par défaut.

Le sur-titre par défaut est le mot de gravité (« CRITICAL ALERT » / « WARNING ») quand `kicker` est vide. Les champs facultatifs sont réellement facultatifs : une alerte levée sans `code` ne montre aucune puce, et une alerte sans `description` ne montre aucune ligne de description.

```hikari tsx
import { HNotificationBell, HEmergencyAlert, raiseEmergencyAlert } from "@celestia-island/hikari";

raiseEmergencyAlert({
  id: "demo:links-down",
  severity: "danger",
  title: "Every platform link is down",
  description: "Sessions cannot be relayed until at least one link returns.",
  code: "ALL_PLATFORMS_DOWN",
  dismissible: false,
});

export default () => (
  <div style={{ display: "flex", justifyContent: "flex-end", padding: "12px" }}>
    <HNotificationBell />
    <HEmergencyAlert />
  </div>
);
```

La bande se téléporte dans `<body>`, donc la boîte de l'exemple n'est que l'endroit où l'hôte est monté — la carte que voit le lecteur est en haut de la page, par-dessus le voile assombrissant.

`dismissible: false` est la forme pour une condition au travers de laquelle un utilisateur ne peut pas travailler en sûreté : pas de bouton de report, et Échap ne fait rien. L'échappatoire toujours disponible est `clearEmergencyAlert`.

## La bande : préséance, teinte et la ligne « +N »

Une seule alerte prend la bande. `danger` l'emporte sur `warning`, et la levée plus ancienne (`seq`) tranche les ex æquo dans une gravité. Les alertes reportées ne prennent jamais la bande.

Tout le reste d'actif et non reporté ne disparaît pas en silence : la bande affiche une ligne « +N · more alert(s) pending », elle-même une région live polie, pour que le lecteur sache que la bande montre la pire de plusieurs conditions plutôt que la seule.

La teinte est la gravité : `is-danger` ou `is-warning` sur la couche, `danger` ou `primary` sur la première action, et une pastille d'erreur ou d'avertissement pour le code. La racine est `role="alert"` avec `aria-live="assertive"`, qui est la seule surface assertive de la famille.

`[D]` La couche `.hk-emergency` lit sa bande z dans `--hk-z-emergency` (96000 par défaut) : au-dessus de la carte d'erreur (95000), strictement sous la barre de titre de fenêtre (100001). Son bord haut est en retrait de `--hk-chrome-band-inset`, le même contrat à deux pattes qu'utilise le dialogue modal, pour que dans une coquille native la barre de titre reste visible et déplaçable — l'alerte ne la couvre jamais. Le voile est un noir fixe à 55 %, délibérément indépendant du thème : un voile qui lisait le jeton d'arrière-plan du thème devenait un voile blanc dans les thèmes clairs et cessait de se lire comme une prise en main.

```hikari tsx
import { HEmergencyAlert, clearEmergencyAlert, raiseEmergencyAlert } from "@celestia-island/hikari";

raiseEmergencyAlert({
  id: "demo:links-down",
  severity: "danger",
  title: "Every platform link is down",
  code: "ALL_PLATFORMS_DOWN",
  dismissible: false,
});
raiseEmergencyAlert({
  id: "demo:quota",
  severity: "warning",
  title: "Export quota exhausted",
  description: "Exports resume next cycle.",
  code: "QUOTA_EXHAUSTED",
});
clearEmergencyAlert("demo:links-down");

export default () => <HEmergencyAlert />;
```

La puce est la bande ; la ligne « +1 · more alert(s) pending » est l'avertissement de quota qui attend derrière elle, et l'appel d'effacement au niveau du module est ce qui laisse une seule bande de danger dans la capture.

## Thématiser la bande

La bande est l'une des surfaces qu'un paquet de thème est censé repeindre **en entier** — fond, icône d'avertissement, mouvement — et elle offre deux sortes de crochets pour qu'un thème n'ait jamais à surpasser les règles du composant en spécificité de sélecteur. Les variables de matière et de mouvement ci-dessous sont lues à leur point d'emploi comme `var(--…, fallback)` et ne sont déclarées nulle part : un thème les pose une fois sur `:root[data-theme="…"]` et elles héritent jusqu'à la couche montée sur body :

| Crochet | Ce qu'il peint | Par défaut |
| --- | --- | --- |
| `emergency.icon` (slot décor) | le glyphe dans le badge | `HkEmergencyIcon` — le triangle lucide ; la bande transmet la `severity` active au décor |
| `--hk-emergency-icon-radius` / `-icon-bg` / `-icon-border` / `-icon-shadow` | le disque du badge sous le glyphe | un cercle au dégradé de ton, anneau fin et halo |
| `--hk-emergency-band-texture` (+ `-texture-size` / `-position` / `-repeat`) | couche(s) de peinture au-dessus du voile de ton et de la couleur de bande | aucune |
| `--hk-emergency-band-border-top` / `-border-bottom`, `--hk-emergency-band-shadow` | les bords signal et l'élévation | lignes de ton 2px, ombre portée profonde et douce |
| `--hk-emergency-hairline` / `-hairline-glow` | la double ligne FUI à l'intérieur de chaque bord (`transparent` la retire) | la ligne douce et son halo |
| `--hk-emergency-action-*` (bg / border / color / hover-bg / hover-shadow / hover-filter) | la puce d'action de la bande d'avertissement | remplissage voile, bord ligne, encre de texte du thème |
| `--hk-emergency-title-*` / `-kicker-*` (font / tracking ; `weight` ne vaut que pour le titre) | la typographie du titre et du micro-libellé | le sans de la page, le kicker mono |
| `--hk-emergency-scrim`, `--hk-emergency-scrim-filter` | le voile derrière la bande | encre noire à 55 %, flou de 2px |
| `--hk-emergency-enter-transform` / `-enter-filter` / `-enter-opacity` / `-enter-origin`, `--hk-emergency-band-transition`, `--hk-emergency-fade-duration` / `-fade-ease` | la chorégraphie d'entrée / sortie | un `scaleY(0.72)` sur 320ms, un fondu de couche de 240ms |
| `--hk-emergency-icon-idle`, `--hk-emergency-edge-idle` | les boucles en régime établi (raccourci `animation` ; `none` les repose) | la respiration du badge et la pulsation du signal, 2.8s |

La famille de sévérité (`--hk-emergency-tone` / `line` / `line-soft` / `edge-glow` / `wash` / `band-bg` / `scrim`) garde sa forme d'origine : déclarée sur `.hk-emergency` et re-pointée par état de bande (`.hk-emergency.is-warning`), un thème la re-pointe **là**. La géométrie (la bande pleine largeur, la boîte de badge 72px, l'inset, la bande z), la transparence du pointeur et les deux interrupteurs de mouvement réduit restent au composant : les règles d'arrêt posent les propriétés à `none` après chaque crochet, donc une boucle re-pointée ne survit ni à `prefers-reduced-motion` ni à `.reduce-motion`.

```css
:root[data-theme="hazard-paper"] {
  --hk-emergency-icon-radius: 4px;
  --hk-emergency-icon-bg: linear-gradient(135deg, #e8e8e2, #f6f6f0);
  --hk-emergency-icon-border: 1px solid #4a4d49;
  --hk-emergency-band-texture: repeating-linear-gradient(135deg, rgb(255 245 0 / 18%) 0 8px, transparent 8px 16px);
  --hk-emergency-band-texture-size: 100% 6px;
  --hk-emergency-band-texture-position: 0 0;
  --hk-emergency-band-border-top: 0;
  --hk-emergency-enter-transform: translateY(-14px);
  --hk-emergency-icon-idle: none;
}
```

Un thème qui enregistre son propre décor `emergency.icon` dessine le glyphe dans la boîte 72px inchangée ; un glyphe qui porte son propre badge retire le disque avec `--hk-emergency-icon-bg: none; --hk-emergency-icon-border: 0;`. `HkEmergencyAlert.theme.contract.test.ts` épingle la forme de ces crochets.

## Report, focus et contrat clavier

Le bouton de report intégré (« Hide for now ») ne se rend que quand l'élément est écartable, et reporter masque la bande jusqu'à ce que **la condition soit effacée** — pas pour une durée fixe. C'est le contrat d'épisode : le report est mémorisé par id, l'occurrence suivante de l'alerte après un effacement alerte de nouveau, et `onSnooze` est le hook de l'hôte (télémétrie, compteur de bandeau) plutôt qu'une partie de la machine à états.

Le focus suit la bande :

- quand une bande apparaît, l'élément focalisé hors de la bande est mémorisé et le focus passe sur la première action de la bande, après un `nextTick` ;
- quand la dernière bande s'en va, le focus revient à cet élément **seulement si la bande le détient encore** — si l'utilisateur a déplacé le focus dans son travail pendant que l'alerte tenait, il n'est pas ramené de force ;
- monter l'hôte avec une alerte déjà levée exécute la même chorégraphie une fois au montage, gardée pour les environnements sans `document`.

Échap reporte, mais seulement tant que le focus est dans la bande et seulement quand l'élément est écartable ; le gestionnaire de touche est limité à la bande pour qu'il ne coure jamais contre l'Échap propre à une pile de dialogues. Le voile lui-même est `aria-hidden` et ne prend aucun événement de pointeur.

```hikari tsx
import { HEmergencyAlert, raiseEmergencyAlert, snoozeEmergencyAlert } from "@celestia-island/hikari";
import { ref } from "vue";

const trail = ref("idle");

export default () => (
  <div style={{ display: "grid", gap: "8px" }}>
    <button
      type="button"
      onClick={() => {
        raiseEmergencyAlert({
          id: "demo:relay",
          severity: "warning",
          title: "Relay degraded",
          description: "Latency above the 400 ms budget.",
          code: "RELAY_DEGRADED",
          onSnooze: () => { trail.value = "snoozed"; },
        });
      }}
    >
      Raise a warning
    </button>
    <button type="button" onClick={() => { snoozeEmergencyAlert("demo:relay"); }}>
      Snooze it
    </button>
    <span>{trail.value}</span>
    <HEmergencyAlert />
  </div>
);
```

<!-- api:start -->
## API

### Vue

<!-- api:end -->

## Accessibilité

- La racine de la bande est `role="alert"` avec `aria-live="assertive"` : une levée interrompt ce que disait le lecteur d'écran. C'est tout l'intérêt d'une surface d'urgence et aussi pourquoi elle doit être réservée aux conditions qui invalident le travail — un avertissement qui peut attendre appartient à une notification.
- Le sur-titre est `aria-hidden` et le bloc d'icône aussi ; le titre est un `h1` et la description un paragraphe, si bien que le contenu parlé est le titre teinté par la gravité et son explication, pas le micro-libellé décoratif.
- La puce de code et la ligne « +N more » sont du texte. La ligne « +N » est sa propre région `aria-live="polite"`, si bien qu'elle est annoncée quand le compte change, séparément du texte assertif de la bande.
- Le focus bouge bien : la première action de la bande reçoit le focus à la levée et le focus est rendu à l'effacement — mais seulement quand la bande le détient encore. Le voile ne piège pas le focus, et la page dessous reste focalisable à dessein.
- Échap ne reporte que depuis l'intérieur de la bande et seulement pour une alerte écartable ; une bande non écartable n'a donc aucun raccourci clavier du tout, et l'action propre à l'hôte est l'issue.
- Le texte du bouton de report est « Hide for now » plutôt que « Dismiss », ce qui correspond au comportement : l'alerte est réduite, pas jetée — elle resurgit dans le panneau de [NotificationBell](./notification-bell.md) et dans [EmergencySnoozeTray](./emergency-snooze-tray.md). Un utilisateur de lecteur d'écran qui reporte puis cherche l'alerte dans le panneau de la cloche y trouve une action « Show again ».

## Composants associés

- [EmergencySnoozeTray](./emergency-snooze-tray.md) — la barrette d'habillage qui garde les épisodes reportés atteignables.
- [NotificationBell](./notification-bell.md) — le panneau du journal qui liste aussi les épisodes reportés avec un chemin de restauration.
- [Alert](./alert.md) — le message dans le flux et écartable, pour les conditions qui ne bloquent pas le travail.
