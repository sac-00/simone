# Simone

Une collection de jeux de mémoire jouables dans le navigateur, hébergée sur GitHub Pages.

## Jeux disponibles

| Jeu | Description |
|-----|-------------|
| **Simon** | Reproduis la séquence de couleurs et de sons qui s'allonge à chaque manche. Le tempo accélère au fil du score. |
| **Simon 9 cases** | Variante sur une grille 3 × 3 : toutes les cases ont la même couleur et chacune possède sa propre note. |

## Lancer en local

Aucune dépendance, aucun build. Sers simplement le dossier racine en HTTP :

```bash
python3 -m http.server 8000
# ou
npx serve .
```

Puis ouvre http://localhost:8000

## Déploiement (GitHub Pages)

1. Va dans **Settings > Pages** du repository.
2. Source : **Deploy from a branch**, branche `main`, dossier `/ (root)`.
3. Le site sera disponible sur `https://<user>.github.io/simone/`.

## Structure

```
├── index.html      # Point d'entrée, menu + conteneur de jeu
├── css/
│   └── style.css   # Styles globaux et ceux des jeux Simon
└── js/
    ├── app.js      # Routeur menu <-> jeu, registre des jeux
    └── simon.js    # Moteur Simon configurable, variantes 4 et 9 cases (Web Audio API)
```

## Ajouter un nouveau jeu

1. Crée `js/mon-jeu.js` exposant un module avec `mount(container)` et `unmount()`.
2. Enregistre-le : `App.registerGame('mon-jeu', MonJeu);`
3. Ajoute une carte dans la grille du menu dans `index.html` avec `data-game="mon-jeu"`.
4. Référence ton script dans `index.html`.
