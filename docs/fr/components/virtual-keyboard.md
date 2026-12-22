---
title: Clavier virtuel
icon: keyboard
component:
  layer: layer3
  group: window-desktop
  order: 160
  vue: HkVirtualKeyboard
---

# VirtualKeyboard

`HkVirtualKeyboard` est le clavier à l'écran d'une session distante : trois dispositions pour un seul contrat de touches, et aucun transport à lui. L'hôte le rend sous la surface de session et transmet les événements `key` à ce qui les porte jusqu'à la machine — le composant ne possède ni connexion, ni session, ni le sens d'un modificateur.

- Utilisez-le quand l'appareil de l'opérateur ne peut pas taper dans la machine autrement : téléphone, tablette, borne.
- C'est une **source** de touches, pas un émulateur de clavier : chaque touche rapporte une paire appui/relâchement de `KeyboardEvent.code` du DOM, et ce que le distant en fait revient à l'hôte.
- Ce composant est **Vue uniquement** — la crate Rust n'a pas de surface de saisie distante.

## Importation

```tsx
import { HkVirtualKeyboard, type VirtualKeyboardLayout } from "@celestia-island/hikari";
```

`HkVirtualKeyboard` prend deux props et un événement :

- `layout` (`"native"`, `"ergonomic"` ou `"gaming"`, par défaut `"native"`) choisit la forme du clavier ;
- `disabled` (par défaut `false`) coupe toutes les touches ;
- `key` rapporte `(code: string, down: boolean)` avec les noms de `code` du DOM — `KeyW`, `ShiftLeft`, `Digit1`, `Numpad7`, …
- La disposition native ajoute un troisieme argument, le KeyboardEvent.key rapporte par l entree cachee : le Shift/Caps du clavier logiciel du systeme et toute disposition non americaine vivent dans key, jamais dans code ; un hote qui traduit du texte imprimable (une voie keysym X11, un champ de texte) doit le preferer et se rabattre sur code pour les dispositions a boutons, qui emettent deux arguments.

## Les trois dispositions

**native** tient sur une ligne : un bouton qui donne le focus à un `<input>` masqué — ce que tout navigateur mobile exige avant d'afficher le clavier du système — et appelle `navigator.virtualKeyboard.show()` là où l'API Virtual Keyboard existe. Les frappes saisies dans cet input sont rapportées par `key` comme n'importe quel appui, si bien que l'hôte ne consomme qu'un flux, quelle que soit la disposition.

**ergonomic** est le clavier physique 104 touches réparti en cinq zones : rangée de fonction, bloc de la main gauche, bloc de la main droite, groupe de navigation et pavé numérique. Chaque zone se replie seule, et le groupe de navigation comme le pavé numérique sont repliés par défaut — les trois groupes principaux suffisent déjà à remplir le popover d'un téléphone. Shift, ctrl, alt et meta sont des modificateurs à verrouillage, dont le verrou est visible (`aria-pressed`) : le premier appui émet `down` une fois, le second émet `up`. L'étude rend 98 des 104 touches du clavier ; six d'entre elles (ContextMenu, MetaRight, NumpadEnter, Pause, PrintScreen, ScrollLock) n'ont pas de touche dédiée, et comme le groupe de navigation et le pavé numérique sont repliés par défaut, 72 touches sont rendues au départ.

**gaming** est le pavé qu'un jeu réclame : WASD sous la main gauche, une Space large sous le pouce, Shift et Ctrl à côté, et les chiffres 1–6 au-dessus. Ses modificateurs sont **maintenus** pendant l'appui au lieu d'être verrouillés, parce qu'un jeu consomme un shift maintenu — relâcher la touche relâche le modificateur.

```hikari tsx
import { HkVirtualKeyboard, type VirtualKeyboardLayout } from "@celestia-island/hikari";
import { ref } from "vue";

const layouts: VirtualKeyboardLayout[] = ["native", "ergonomic", "gaming"];
const current = ref<VirtualKeyboardLayout>("gaming");
const log = ref<string[]>([]);

export default () => (
  <div>
    <div style={{ display: "flex", gap: "8px", marginBottom: "8px" }}>
      {layouts.map((layout) => (
        <button type="button" key={layout} onClick={() => { current.value = layout; }}>
          {layout}
        </button>
      ))}
    </div>
    <HkVirtualKeyboard
      layout={current.value}
      onKey={(code: string, down: boolean) => {
        log.value = [...log.value, `${code} ${down ? "down" : "up"}`].slice(-8);
      }}
    />
    <p>{log.value.join(" · ") || "no keys yet"}</p>
  </div>
);
```

## Le contrat des touches

Chaque touche est un vrai `<button>` : focusable, annoncé avec le nom de la touche, activable au clavier. Une touche momentanée (lettres, chiffres, espace, flèches) appuie sur `pointerdown` et relâche sur `pointerup`, `pointerleave` et `pointercancel`, donc glisser hors d'une touche la relâche au lieu de la laisser coincée. Des appuis répétés de la même touche pendant qu'elle est maintenue ne rapportent rien — la paire appui/relâchement est équilibrée.

Un modificateur verrouillé est l'exception : il n'a aucune voie de maintien. Un appui émet `down` une fois et verrouille visiblement ; un second appui émet `up`. `aria-pressed` porte le verrou, donc l'assistance technique le lit comme un interrupteur.

`disabled` coupe le clavier : chaque touche est refusée, aucun événement `key` ne sort, et les en-têtes de zone restent repliables (replier n'émet rien). Activer `disabled`, changer la `layout`, ou démonter le composant libère ce qui était maintenu ou verrouillé — y compris les touches tenues dans l'input natif, suivies au travers d'un changement de focus — parce qu'un clavier retiré ne doit jamais laisser le modificateur du distant enfoncé.


Les hôtes traduisent ces événements. Un hôte de type RDP associe `code` directement à un code d'analyse et ignore le glyphe. Un hôte de voie console (keysyms X11) préfère le glyphe que la disposition NATIVE joint — le caractère déjà majuscule et correct pour la disposition — et n'associe lui-même les `code` imprimables que dans les dispositions À BOUTONS, qui ne portent aucun glyphe (un bouton est une position physique). Ne traitez le glyphe comme du texte que s'il est exactement un caractère imprimable : l'entrée native rapporte aussi `Dead`, `Unidentified`, `Process` et des valeurs à plusieurs caractères comme `Enter`, et un hôte ne doit pas les traduire. La disposition native relaie tout ce que rapporte le clavier du système, y compris des codes hors de l'étude fixe ; un hôte ignore les codes qu'il ne connaît pas.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `layout` | `String as PropType<VirtualKeyboardLayout>` | `"native"` | — |
| `disabled` | `Boolean` | `false` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `key` | `string, boolean, string` |

<!-- api:end -->

## Accessibilité

- Le clavier entier est un `group` nommé (« Virtual keyboard ») ; chaque zone est un `group` nommé à l'intérieur, et chaque en-tête de zone est un `<button>` avec `aria-expanded`.
- Les touches sont des boutons avec un nom accessible : les touches à un caractère utilisent leur légende, les touches nommées leur nom localisé (`Escape`, `Page Up`, `Num Lock`, …).
- Un modificateur verrouillé expose `aria-pressed` ; une touche maintenue ne l'expose pas, car un maintien n'est pas un interrupteur.
- L'input masqué de la disposition native est la seule cible qui ouvre le clavier du système ; il est masqué visuellement et hors de l'ordre de tabulation (`tabindex="-1"`, toujours focusable par programme depuis le bouton d'appel). Les lecteurs d'écran et les utilisateurs de clavier reçoivent le bouton nommé, pas l'input.
- Limites honnêtes : pas de touches mortes, pas de séquences de composition ni de dispositions internationales dans l'étude ergonomic et gaming — le clavier envoie des codes DOM bruts et la disposition du distant décide de ce qu'ils impriment.

## Composants associés

- [RemoteInputDock](./remote-input-dock.md) — la barre de dock qui héberge généralement ce clavier dans un popover.
- [VirtualMousePad](./virtual-mouse-pad.md) — la moitié pointeur de la même surface de contrôle distant.
