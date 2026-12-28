# Vue d'ensemble

Le runtime hikari embarque un petit ensemble de contextes partagés : des singletons à
portée de module, des stores provide/inject, des hooks d'installation au niveau du
document et les registres qui les contiennent. Ce sont les états qu'une surface partage
avec d'autres surfaces au lieu de les faire descendre de prop en prop ou d'abonner une
copie privée. Cette section est la carte de ces contextes ; chaque autre page en possède
un de bout en bout.

## Les quatre formes

Un contexte prend l'une de quatre formes, et la forme décide qui peut le posséder :

- **Contextes provide/inject** — une `InjectionKey` fournie par un composant dans son
  setup et lue par les descendants via un hook `use*`. La portée de défilement, la
  fenêtre de défilement, le registrar de progression de défilement, la barre d'actions,
  l'état des groupes de menu, le menu contextuel et les deux sondes de connexion vivent
  ici. Deux coquilles indépendantes sur une même page ne partagent jamais l'un d'eux.
- **Hooks d'installation** — une entrée ponctuelle au niveau du document ou de
  l'application qui renvoie un désactivateur : les ponts d'infobulle et d'indice tactile,
  le repli d'image, le surlignage tactile, les filets de sécurité d'historique et de
  navigation, la navigation douce, le rapport d'erreurs et le verrou reduced-motion. Ils
  corrigent ou observent la page une fois, et installer deux fois est sans effet.
- **Singletons réactifs à portée de module** — un store à l'échelle de la page que chaque
  consommateur atteint via une fonction exportée, sans provider : i18n, thème, polices, le
  hub du presse-papiers, le coordinateur des hyperliens, la famille des notifications, les
  planificateurs et le cycle de vie de la page.
- **Registres et tables partagées par l'hôte** — les Maps à portée de module et le registre
  du runtime qui liste les contextes eux-mêmes : groupes de jetons du thème, décors et
  préréglages de shader, sources de surface du fond d'écran, packs d'icônes, transports de
  messagerie, et le contexte des contextes (`reportHkRuntime` et ses lecteurs).

## Le registre du runtime : le contexte des contextes

Chaque contexte à portée de module se signale à un même registre la première fois qu'il est
installé, utilisé ou importé : un id, un kind (`context`, `hook`, `bus` ou `plugin`),
une description, des horodatages d'enregistrement et d'impulsion, un instantané vivant
`read()` et une facette facultative `write()`. Les API d'enregistrement des sous-systèmes
n'ont pas changé — le signalement est un effet de bord interne — et le registre répond donc
depuis un seul endroit aux questions : quels contextes sont vivants et que contiennent-ils ?

`useHkRegistry()` renvoie une liste réactive `entries` à côté des aides de plus bas
niveau : `listHkRuntime()` (clones d'état simples), `getHkRuntimeEntry(id)`,
`readHkRuntime(id)` (l'état vivant d'un autre sous-système sans l'importer),
`writeHkRuntime(id, op)` (le piloter à la manière d'un plugin), `hkRuntimeSnapshot()` (un
vidage complet JSON-safe) et `reportHkRuntime(id, report)` pour le contexte lui-même.
L'exemple ci-dessous appelle `useToast()` pour que l'enregistrement paresseux de la
notification existe avant la lecture, puis liste ce que le registre contient dans cette page
en cours d'exécution.

```hikari tsx
import { computed } from "vue";
import { useHkRegistry, useToast } from "@celestia-island/hikari";

export default {
  setup() {
    // The registry reports lazily: this call registers the toast context.
    useToast();
    const { entries } = useHkRegistry();
    const rows = computed(() =>
      entries.value.map((entry) => ({
        id: entry.id,
        kind: entry.kind,
        status: entry.status,
        pulses: entry.pulses,
      })),
    );
    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <p>{`Registered contexts: ${rows.value.length}`}</p>
        <table>
          <thead>
            <tr>
              <th>id</th>
              <th>kind</th>
              <th>status</th>
              <th>pulses</th>
            </tr>
          </thead>
          <tbody>
            {rows.value.map((row) => (
              <tr key={row.id}>
                <td>{row.id}</td>
                <td>{row.kind}</td>
                <td>{row.status}</td>
                <td>{row.pulses}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  },
};
```

Le tableau est le registre vivant, pas un jeu figé : les contextes que la coquille de
documentation a déjà installés apparaissent avec leurs vrais ids et leurs compteurs
d'impulsions, et toute autre démo de cette section qui enregistre un sous-système y ajoute
une ligne.

## Un exemple provide/inject : l'état des groupes de menu

Le repli des groupes de la barre latérale est le plus petit contexte provide/inject.
`HkFaceShell` appelle `provideMenuGroupState()` sans condition ; `HkSidebar` l'injecte
et en fournit un lui-même quand il se trouve hors d'une coquille ; `HkMenu` le lit et
conserve le repli d'un groupe à travers les remontages du fondu enchaîné du rail. Un hôte
qui possède le slot de la barre latérale et y écrit son propre contenu commence la chaîne à
son propre niveau de setup, car le parent du contenu d'un slot est l'hôte et non la
coquille. `useMenuGroupState()` renvoie `null` quand aucun store n'est au-dessus.

L'exemple fournit le store depuis le setup d'un composant et le lit depuis un enfant ; les
boutons enregistrent la volonté de l'utilisateur dans ce store partagé, le même repli que
`HkMenu` conserve à travers un basculement du rail de la barre latérale.

```hikari tsx
import { defineComponent } from "vue";
import { provideMenuGroupState, useMenuGroupState } from "@celestia-island/hikari";

const GroupReader = defineComponent({
  name: "GroupReader",
  setup() {
    const store = useMenuGroupState();
    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <p>{`members = ${String(store ? store.get("members") : "no store above")}`}</p>
        <button type="button" onClick={() => { store?.set("members", true); }}>Open the group</button>
        <button type="button" onClick={() => { store?.set("members", false); }}>Close the group</button>
      </div>
    );
  },
});

export default defineComponent({
  name: "MenuGroupDemo",
  setup() {
    provideMenuGroupState();
    return () => <GroupReader />;
  },
});
```

Le lecteur commence à `members = undefined`, ce qui signifie intact : le repli est absent
tant qu'un bouton ne l'a pas écrit, et le store est un seul objet pour chaque génération que
fait monter un basculement du rail.

## L'index

Chaque contexte a exactement une page propriétaire. Le tableau associe le contexte à cette
page ; les lignes qui pointent hors de cette section sont les contextes dont la grammaire a
déjà un foyer ailleurs et n'est pas recopiée ici.

| Contexte | Page propriétaire |
| --- | --- |
| Portée de défilement, arbitre et fenêtres de défilement | [Défilement : une portée, un arbitre](./scroll.md) |
| Hub du presse-papiers et contrats de copie | [Le presse-papiers : un seul contexte pour la famille](./clipboard.md) |
| Navigation douce pour les hôtes MPA | [Navigation douce : un seul contexte de routeur pour la famille](./soft-navigation.md) |
| Singleton i18n et catalogue de locales | [i18n : le contexte de locale](./i18n.md) |
| Thème, polices, fond d'écran et les registres du thème | [Thème : le contexte du document et ses polices](./theme.md) |
| Famille des notifications, surcouches, gestionnaire de popups et messagerie | [Notifications et surcouches : les contextes de retour](./toast-and-overlays.md) |
| Bus d'images, bus cron et bus d'intervalle plus cycle de vie de la page | [Bus d'images et bus de minutage : les planificateurs partagés](./frame-bus.md) |
| Coordinateur des hyperliens | [Hyperliens : un coordinateur pour la famille](./hyperlink.md) |
| Barre d'actions (provide/inject) | [Chrome de page : la grammaire de la barre d'actions](../design/page-chrome.md) et `useActionBar.ts` |
| Conception du journal de notifications | [Centre de notifications : la grammaire du rejet](../design/notification-center.md) |
| `ThemeProvider` et `ThemeContext` Rust | [Système de Thèmes](../system/theme.md) |
| Règles des jetons de police | [Font Stacks](../guides/fonts.md) |
| i18n Rust et le guide `use_i18n()` | [i18n](../guides/i18n.md) |
| Bibliothèque d'animation et préréglages | [Système d'animation](../guides/01-animation-system.md) et [Système d'animation](../system/animation.md) |
| Contrats par composant | Les pages de composants liées depuis la liste des consommateurs de chaque page de contexte |

## Ordre de démarrage et liste de contrôle de l'hôte

Un hôte allume les contextes partagés dans un ordre fixe ; les détails vivent sur chaque
page, et voici la liste de contrôle récapitulative :

- `initTheme()` et `initFontContext()` avant le premier rendu ; `initWallpaper(...)`
  quand l'hôte veut le fond d'écran.
- `setLocale(...)` et `mergeMessages(...)` pour la langue de l'hôte et ses propres
  espaces de noms.
- Les ponts du document — `installHkTooltipBridge`, `installHkTouchHintBridge`,
  `installHkImageFallback`, `installHkTapHighlight` — une fois par document, avant le
  premier rendu susceptible d'afficher un titre ou une image.
- `useReducedMotion()` une fois au démarrage ; c'est un verrou, pas un hook par composant.
- `installSoftNavigation(host, options)` une fois par page MPA, avec les filets de
  sécurité d'historique et de navigation et `createAuthGuard` là où un routeur existe.
- Monter les hôtes de retour une fois au niveau de la coquille : `<HToast />`,
  `<HBlockingToast />`, `<HEmergencyAlert />`, `<HkScreenIdentifyHost />`,
  `<HkProgressDialog />` et `<HkNotificationBell />`.
- Fournir les stores de l'hôte : `provideActionBar()` sur la coquille qui possède
  l'en-tête, `provideMenuGroupState()` au-dessus d'un slot de barre latérale possédé par
  l'hôte, `HK_CONNECTION_PROBE` et `HK_ENGINE_HEALTH` pour le widget de connexion,
  `<HkContextMenuProvider>` à la racine, et `provideHyperlinkCoordinator(...)` plus
  `configurePopupInsets(...)` pour le chrome applicatif.

## Ce qui n'a pas sa place ici

Cette section indexe des contextes ; elle ne répète pas les contrats des composants, la
grammaire de la barre d'actions ni les tutoriels des crates Rust. L'ordre des slots de la
barre d'actions vit dans [Chrome de page : la grammaire de la barre d'actions](../design/page-chrome.md),
avec sa table de classement à l'exécution `SLOT_RANK` dans `useActionBar.ts` ; la grammaire du journal de
notifications vit dans [Centre de notifications : la grammaire du rejet](../design/notification-center.md) ;
le provider de thème Rust vit dans [Système de Thèmes](../system/theme.md) ; les règles des
jetons de police vivent dans [Font Stacks](../guides/fonts.md) ; le guide i18n Rust vit dans
[i18n](../guides/i18n.md) ; l'API d'animation et les préréglages vivent dans les pages
d'animation. Quand un contexte livre une surface de composant, cette page de composant
possède les props et les slots, et la page de contexte la lie au lieu de la recopier.

## Pages associées

- [Chrome de page : la grammaire de la barre d'actions](../design/page-chrome.md) — la
  grammaire du contexte de la barre d'actions et le propriétaire des slots.
- [Centre de notifications : la grammaire du rejet](../design/notification-center.md) — le
  propriétaire de la conception du journal de notifications.
- [Système de Thèmes](../system/theme.md) — le provider de la crate de thème Rust et ses
  jetons.
- [Font Stacks](../guides/fonts.md) — les trois rôles de jetons de police.
- [i18n](../guides/i18n.md) — le guide i18n Rust.
- [Système d'animation](../guides/01-animation-system.md) et [Système d'animation](../system/animation.md) —
  la bibliothèque d'animation et ses préréglages.
- [FaceShell](../components/face-shell.md) et [AdminShell](../components/admin-shell.md) —
  les coquilles qui fournissent la portée de défilement, l'état des groupes de menu et la
  barre d'actions.
