# Tech plan : l'ennemi sinusoïdal à spread shot

## Objectif

Ajouter un second type d'ennemi, visuellement différent de l'ovni rouge, qui :
- descend en **sinusoïde** (mouvement latéral qui oscille autour de sa ligne d'apparition) ;
- tire en **spread shot** : plusieurs balles à la fois, réparties en éventail ;
- a son **spawn rate**, son **mouvement** et son **spread shot** pilotés par un JSON, sans toucher au code
  (par exemple 3 balles dans un angle de 30°, ou 60 balles sur 360°).

Hors périmètre : l'ovni rouge existant, les sprites et la couleur des balles (constantes nommées dans l'entité),
les vagues, les boss.

## Approche

On suit les patterns du cours (Entity/Component, pooling avec reset, JSON typé, UI découplée) et on réutilise l'existant.

| Besoin | Solution |
|---|---|
| Un ennemi de plus | Nouvelle entité `SineEnemy` (hérite de `Entity`), dans son propre groupe poolé, comme `Enemy` |
| Mouvement sinusoïdal | Nouveau composant `SineMovement` : descente à vitesse constante + oscillation horizontale |
| Spread shot | `Weapon.shoot` est découpé pour tirer dans n'importe quelle direction (`shootAtAngle`) ; le nouveau composant `SpreadWeapon` hérite de `Weapon` et tire `count` balles réparties sur `angle` degrés |
| Configuration | `public/assets/Data/enemies.json` chargé dans `HomeScene.preload`, typé dans `src/gameData/` (comme `playerShips.json`) |
| Spawn rate | Timer de spawn créé par `EntityManager` avec le `delay` et le `maxActive` du JSON |
| Visuel différent | Nouveau sprite `ufoGreen` (Kenney Space Shooter Redux, CC0), ajouté via `npm run atlas` |

Choix de conception :
- **`Enemy` n'est pas modifié** : ses valeurs (vie, vitesse, tir) sont en dur et l'évaluation ne demande pas de le toucher.
  Le prix à payer est une petite duplication du clignotement blanc au coup ; une extraction dans une classe de base
  pourra se faire plus tard.
- **Un tir en éventail de 360° n'a pas de balle en double** : l'éventail se referme sur lui-même, donc il y a autant
  d'intervalles que de balles (et non une balle de moins).
- **Les collisions réutilisent les callbacks existants** : Phaser accepte un tableau de groupes, on y met les deux
  groupes d'ennemis.
- **Aucune dépendance logique → UI** : rien dans `MainUIScene` n'est touché.

## Données (`enemies.json`)

Une entrée `sineEnemy` :
- `texture` : frame de l'atlas ;
- `health` : points de vie ;
- `spawn` : `delay` (ms entre deux apparitions), `maxActive` (nombre maximum d'ennemis à l'écran) ;
- `movement` : `speed` (descente, en px/ms comme `Movement`), `amplitude` (px), `frequency` (allers-retours par seconde) ;
- `spreadShot` : `count` (balles par tir), `angle` (degrés, 360 = cercle complet), `delay` (ms entre deux tirs).

Valeurs par défaut : 1 ennemi toutes les 4 s (3 au maximum), amplitude 200 px à 0,5 Hz, 5 balles sur 60° toutes les 2,5 s.

## Fichiers touchés

Nouveaux :
- `assets-src/sprites/ufoGreen.png` (+ atlas régénéré)
- `public/assets/Data/enemies.json`
- `src/gameData/EnemiesData.ts`, `EnemySpawnData.ts`, `SineMovementData.ts`, `SpreadShotData.ts`
- `src/components/SineMovement.ts`, `src/components/SpreadWeapon.ts`
- `src/entities/SineEnemy.ts`

Modifiés :
- `src/components/Weapon.ts` (tir dans une direction donnée, comportement inchangé pour `shoot`)
- `src/GameConstants.ts` (clé du JSON)
- `src/scenes/HomeScene.ts` (chargement du JSON)
- `src/managers/EntityManager.ts` (groupe, spawn, collisions)

## Étapes de commit

1. Ce tech plan
2. Le sprite `ufoGreen` et l'atlas
3. Les types des données des ennemis
4. `enemies.json` et son chargement
5. `Weapon` : tirer dans n'importe quelle direction
6. Le composant `SpreadWeapon`
7. Le composant `SineMovement`
8. L'entité `SineEnemy`
9. Le spawn des ennemis sinusoïdaux et leurs collisions

Chaque commit compile (`npx tsc --noEmit`) et ne change pas le jeu tant que l'étape 9 n'est pas faite.

## Vérification

- `npx tsc --noEmit` et `npm run build-nolog` passent.
- Playtest manuel (`npm run dev-nolog`) :
  - l'ennemi vert apparaît au rythme du JSON, descend en sinusoïde, tire un éventail ;
  - il est touché par les balles du joueur (clignotement blanc, disparition à la mort) et blesse le joueur au contact ;
  - il sort de l'écran sans bloquer le pool, et se comporte comme neuf quand il est réutilisé (vie, phase de la sinusoïde, timer de tir) ;
  - changer le JSON change le comportement sans toucher au code, y compris `count: 60, angle: 360` ;
  - l'ovni rouge se comporte comme avant ; la touche R relance une partie propre.

## Risques

- **Pool de balles partagé** : les balles ennemies sont limitées à 256. Un éventail de 60 balles tiré par plusieurs
  ennemis peut vider le pool : `Weapon` ignore déjà un tir quand il n'y a plus de balle libre, donc rien ne plante,
  mais certaines balles manqueraient. À surveiller si on pousse `count` très haut.
- **Amplitude trop grande** : si elle dépasse la moitié de l'écran, l'ennemi sortirait du cadre. La position
  d'apparition est calculée pour que toute l'oscillation reste dans l'écran, dans la limite de sa largeur.
- **Reset du pool** : un ennemi réutilisé doit repartir de zéro (vie, phase, timer). C'est testé au playtest.

## Questions

Aucune en suspens.
