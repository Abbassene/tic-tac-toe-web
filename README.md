# Tic Tac Toe Web

Un jeu de **Tic Tac Toe (Morpion)** web moderne, léger et responsive, développé en HTML, CSS et JavaScript pur (sans framework ni dépendance).

## Fonctionnalités

- **Mode 2 Joueurs** (local sur le même écran) avec alternance du joueur qui commence à chaque manche.
- **Mode Vs IA** avec trois niveaux de difficulté :
  - **Facile** : coups aléatoires.
  - **Moyen** : saisit les victoires immédiates et bloque fréquemment l'adversaire.
  - **Imbattable** : algorithme Minimax avec élagage alpha-bêta.
- **Scores persistants** sauvegardés localement via `localStorage`.
- **Retour visuel & sonore** : symboles SVG animés, ligne de victoire tracée dynamiquement et effets sonores synthétisés (Web Audio API, désactivables).
- **Accessibilité & clavier** : navigation par flèches directionnelles, étiquettes ARIA dynamiques, raccourci `R` pour relancer et respect de `prefers-reduced-motion`.

## Lancer le jeu

Aucune compilation n'est nécessaire :

1. **Directement** : ouvrez `index.html` dans votre navigateur.
2. **Via un serveur local** :
   ```bash
   python3 -m http.server 8000
   ```
   Puis ouvrez `http://localhost:8000`.

## Structure du projet

```text
.
├── index.html   # Structure HTML5 sémantique et accessible
├── styles.css   # Design system CSS responsive et animations
├── app.js       # Logique du jeu, IA Minimax, audio et interactions
├── .gitignore
└── README.md
```

## Déploiement sur GitHub Pages

Dans les paramètres du dépôt (**Settings → Pages**), sélectionnez la branche `main` et le dossier `/ (root)` pour publier le jeu instantanément.
