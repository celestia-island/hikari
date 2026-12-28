# Bus d'images et bus de minutage : les planificateurs partagés

hikari fait tourner son mouvement et son travail périodique sur des contextes partagés à
portée de module, pas sur des boucles `requestAnimationFrame` privées et des minuteurs
`setInterval` : le bus d'images d'animation planifie chaque surface pilotée par image, son
registrar d'animations CSS actionne à côté le commutateur des animations purement CSS, le bus
cron porte les minuteurs ponctuels et répétés, et le bus d'intervalle sensible à la visibilité
met en pause la scrutation des données pendant que la page est cachée. Le contexte de cycle
de vie de la page est l'unique source de `visible` et `online` que lui et chaque autre
observateur lisent. Cette page possède les formes d'exécution de ces planificateurs ; la
bibliothèque d'animations et ses préréglages vivent dans
[Système d'animation](../guides/01-animation-system.md) et
[Système d'animation](../system/animation.md).

## Le bus d'images

`onFrame(callback, priority?)` enregistre un callback qui reçoit un `FrameContext` (`delta`,
`elapsed`, `now`) à chaque image et renvoie un `AnimationHandle` dont `disconnect()` l'enlève.
Trois paliers partagent une même boucle rAF : `sync` tourne à chaque image d'animation et
c'est le défaut ; `normal` tourne dans un budget d'environ 30 images/s ; `idle` tourne dans un
budget d'environ 0,5 image/s pour un échantillonnage de fond bon marché. Le delta de chaque
palier mesure le temps écoulé propre du callback, borné sur `normal`/`idle` pour qu'un hoquet
fige le mouvement au lieu de le téléporter ; `origin` et `prev` n'avancent que pendant que le
bus a du travail, si bien qu'un trou d'inactivité ne devient jamais un seul delta géant.

`onceFrame(callback)` s'exécute une fois à l'image suivante. `scheduleFrame(callback)` renvoie
un handle pour le même tir unique avec un `disconnect` ; `scheduleEvery(callback, intervalMs)`
et `scheduleAfter(callback, delayMs)` tournent sur la même horloge rAF (ils s'arrêtent donc
pendant que l'onglet est caché et sont garés par le reduced motion), et
`reportTransition(durationMs)` garde le bus éveillé pendant la durée d'une transition qu'aucun
callback ne possède. `setReducedMotion(flag)` gare chaque callback d'image et réaffirme le
commutateur d'animations CSS en un seul appel ; `isAnimationParked()` répond si des images
peuvent arriver du tout ; `notifyScrollStart()` retient les callbacks `normal` pendant le
règlement du défilement. `onFrame` n'est pas une boucle privée : un composant qui a besoin d'un
callback par image rejoint ce bus ou garde son état sur un composable d'animation à l'échelle
du composant.

## Les minuteurs, le cycle de vie de la page et le commutateur d'animations CSS

Le bus cron est la surface de minuteur nue : `scheduleCron(cb, intervalMs)` et
`scheduleCronAfter(cb, delayMs)` renvoient un handle avec `disconnect()` et enveloppent
`setInterval`/`setTimeout` sans horloge d'image ni pause de visibilité. Il existe pour les
appelants de qualité cron tels que l'extinction automatique des notifications et ne fournit
aucun état inspectable au-delà de la vivacité. Le bus d'intervalle est la surface de scrutation
des données : `scheduleInterval(cb, intervalMs)` (plancher 16 ms) et
`scheduleIntervalAfter(cb, delayMs)` mettent leurs slots en pause tant que `document.hidden`
est vrai, tirent une fois immédiatement quand un rendez-vous dû survit à une période cachée
(rattrapage), et poursuivent la cadence — et comme ce sont des données, pas de l'animation, le
reduced motion ne les gare pas. Un callback d'intervalle qui lève est signalé et abandonne son
propre slot plutôt que de faire tomber la machinerie partagée.

Le contexte de cycle de vie de la page est l'unique source d'abonnement sous cette machinerie :
`usePageLifecycle()` renvoie des refs `visible` et `online` en lecture seule,
`onPageLifecycle(listener)` renvoie une fonction de désabonnement pour un callback sans
framework, et `pageLifecycleState()` est une sonde d'instantané impérative. Un ensemble de
listeners paresseux pour `visibilitychange`, `online` et `offline` se diffuse à chaque
consommateur ; le SSR lit les valeurs par défaut et n'installe jamais les listeners.

Le registrar d'animations CSS complète le bus d'images pour les animations par keyframes :
`listCssAnimations()` renvoie les entrées enregistrées `name`/`infinite` triées par nom,
`isCssAnimationsEnabled()` lit `html[data-css-animations]`, et `setCssAnimationsEnabled(enabled)`
le bascule. `setReducedMotion(true)` appelle le même commutateur, si bien que le planificateur
d'images et les animations purement CSS se garent ensemble ; le verrou au démarrage
`useReducedMotion(getUserPref?)` est le helper à tir unique qui câble la préférence système dans
les deux et bascule la classe `reduce-motion` sur `<html>`. Un composant qui conditionne son
propre mouvement à la préférence utilise plutôt un abonnement `useMediaQuery` par requête.
`composables/useAnimationLoop` est une boucle rAF plus ancienne réservée au sous-chemin
(`onAnimationFrame`/`useAnimationLoop`) sans appelant dans la bibliothèque ; ce n'est pas un
second planificateur public — les nouveaux callbacks rejoignent ce bus.

## Un exemple en marche : compter les images

La carte s'abonne au bus d'images sur son palier `normal`, planifie un `onceFrame` et un
`scheduleFrame`, et débranche chaque handle au démontage ; `elapsed` est l'horloge propre du
bus, pas un minuteur local. Le palier par défaut est `sync` ; `normal` garde la carte légère
tout en maintenant le compteur d'images vivant.

```hikari tsx
import { onMounted, onUnmounted, ref } from "vue";
import { onceFrame, onFrame, scheduleFrame, type AnimationHandle } from "@celestia-island/hikari";

export default {
  setup() {
    const frames = ref(0);
    const elapsed = ref(0);
    const onceTicks = ref(0);
    const scheduledTicks = ref(0);
    let frameHandle: AnimationHandle | null = null;
    let scheduledHandle: AnimationHandle | null = null;

    onMounted(() => {
      frameHandle = onFrame((ctx) => {
        frames.value += 1;
        elapsed.value = ctx.elapsed;
      }, "normal");
      onceFrame(() => {
        onceTicks.value += 1;
      });
      scheduledHandle = scheduleFrame(() => {
        scheduledTicks.value += 1;
      });
    });
    onUnmounted(() => {
      frameHandle?.disconnect();
      scheduledHandle?.disconnect();
    });

    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <p>{`frames=${frames.value} elapsed=${elapsed.value.toFixed(2)}s`}</p>
        <p>{`onceFrame=${onceTicks.value} scheduleFrame=${scheduledTicks.value}`}</p>
      </div>
    );
  },
};
```

La carte coche environ trente fois par seconde tant qu'elle est montée et s'arrête dès que la
section se démonte : il n'y a aucun minuteur à effacer et aucun callback restant sur le bus.
Quand le reduced motion est actif, le compteur se fige avec chaque autre callback d'images de
la page.

## Un exemple en marche : scrutation, minuteurs et cycle de vie

La seconde carte combine le bus d'intervalle sensible à la visibilité, un tir unique cron et
les refs partagées du cycle de vie. Le compteur de tics se met en pause pendant que l'onglet
est caché et rattrape au retour, tandis que le compte à rebours `scheduleCronAfter` tourne sur
un minuteur nu ; la ligne de statut lit le drapeau garé, le commutateur d'animations CSS et le
nombre d'animations enregistrées sans changer aucun d'eux.

```hikari tsx
import { onMounted, onUnmounted, ref } from "vue";
import {
  isAnimationParked,
  isCssAnimationsEnabled,
  listCssAnimations,
  scheduleCronAfter,
  scheduleInterval,
  usePageLifecycle,
  type CronHandle,
  type IntervalHandle,
} from "@celestia-island/hikari";

export default {
  setup() {
    const { visible, online } = usePageLifecycle();
    const ticks = ref(0);
    const delayed = ref(0);
    let timer: IntervalHandle | null = null;
    let late: CronHandle | null = null;

    onMounted(() => {
      timer = scheduleInterval(() => {
        ticks.value += 1;
      }, 1000);
      late = scheduleCronAfter(() => {
        delayed.value += 1;
      }, 1500);
    });
    onUnmounted(() => {
      timer?.disconnect();
      late?.disconnect();
    });

    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <p>{`visible=${String(visible.value)} online=${String(online.value)}`}</p>
        <p>{`interval ticks=${ticks.value} cron after=${delayed.value}`}</p>
        <p>
          {`parked=${String(isAnimationParked())} css=${String(isCssAnimationsEnabled())} registered=${listCssAnimations().length}`}
        </p>
      </div>
    );
  },
};
```

`visible` et `online` réaffichent la carte dès que le navigateur émet l'événement de cycle de
vie, et `disconnect()` au démontage retire les deux slots de leurs bus. La ligne n'appelle
jamais `setReducedMotion` ni `setCssAnimationsEnabled` ; ces commutateurs globaux appartiennent
au démarrage de l'hôte.

## Qui le consomme

- **Composants et composables pilotés par image** — `HkMediaVisualizer`, `HkSerpentineUnlock`,
  `HkPasswordSurface`, `HkSettingsDialog`, `HkScrollContainer`, `HkWindowedItem`, `HkTable`,
  `HkPopover`, `HkModal`, `HkWaterfall` et `HkStepFlow`, plus `useApproachEnd`,
  `useOverlayScrollbar`, `useSizeMorph` et `useReportedTransition`, lisent le bus d'images
  (`onFrame`, `onceFrame`, `scheduleFrame`, `reportTransition`).
- **Consommateurs du bus d'images dans la famille thème** — `useBackgroundLuminance`
  échantillonne sur le palier `idle` et `wallpaperShaderRenderer` rend sur le palier `normal` ;
  le contrat d'hôte `Minimap3DEngine` câble `addPostRender` à `onFrame`.
- **Consommateurs de minuteurs** — l'extinction automatique du store de notifications utilise
  `scheduleCronAfter` ; la barre de défilement en surcouche, les transitions rapportées et
  l'horloge du thème utilisent `scheduleCronAfter` et `scheduleInterval` ; `useAutoRefresh`,
  `useWallpaper` et `HkPasswordSurface` scrutent via `scheduleInterval`, si bien que chaque
  surface connectée cesse de scruter pendant que l'onglet est caché.
- **Consommateurs du cycle de vie** — `intervalBus` s'abonne via `onPageLifecycle` ; chest
  réexporte le contexte, et les surfaces d'hôte lisent `usePageLifecycle`, `onPageLifecycle`
  et `pageLifecycleState`.
- **Le registre du runtime** — le bus d'images, le bus cron, le bus d'intervalle et le cycle de
  vie de la page se déclarent comme `animationBus`, `cronBus`, `intervalBus` et
  `pageLifecycle` (`readHkRuntime`) ; le bus d'images expose des compteurs de paliers vivants et
  une opération `writeHkRuntime("animationBus", { type: "setReducedMotion", value })`.

## Ce qui n'a pas sa place ici

Une nouvelle boucle `requestAnimationFrame` privée ou un nouveau `setInterval` est une
bifurcation de ces contextes : il réapprend le bridage par palier, le garage reduced-motion, la
pause d'onglet caché et la discipline de nettoyage qui existent déjà. La scrutation de données
appartient à `scheduleInterval`, jamais à `scheduleEvery` (que le reduced motion gare) ni à un
minuteur cron nu (qui continue à tirer dans un onglet caché). L'API d'animation et les
préréglages appartiennent à [Système d'animation](../guides/01-animation-system.md) et à
[Système d'animation](../system/animation.md) ; cette page n'énonce que les formes des
planificateurs partagés. Il n'y a pas de miroir Rust de ces bus : l'`AnimationProvider` de
`hikari-animation` est une API différente et l'espace de travail des barrières n'en dépend pas,
donc aucune barrière Rust n'apparaît ici.

## Pages associées

- [Système d'animation](../guides/01-animation-system.md) — le guide d'animation et les
  préréglages.
- [Système d'animation](../system/animation.md) — le système d'animation Rust.
- [TransitionContainer](../components/transition-container.md) — le budget de transition et le
  commutateur d'animations CSS dans une surface de composant.
- [WallpaperBackdrop](../components/wallpaper-backdrop.md) — la couche de fond d'écran qui
  échantillonne sur le palier `idle`.
- [Toast](../components/toast.md) — la pile de notifications dont l'extinction automatique
  chevauche `cronBus`.
- [Défilement : une portée, un arbitre](./scroll.md) — le contexte de défilement qui utilise
  `notifyScrollStart`.
