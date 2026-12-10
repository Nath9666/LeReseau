# LeRéseau

Application web qui cartographie le réseau de parrainage d'une école : qui a parrainé qui, les familles, les lignées et les promos. Chaque école a son propre espace, accessible après connexion par lien magique.

## Fonctionnalités

- **Accueil** : vue d'ensemble du réseau de l'école.
- **Fiche élève** : parrains, filleuls et famille de chaque élève.
- **Explorer** : graphe interactif du réseau, avec recherche et filtres par promo.
- **Lignée** : arbre des parrains et des filleuls d'un élève.
- **Annuaire** : liste triable et filtrable des élèves.
- **Statistiques** : élèves par promo, filleuls par élève, plus grandes familles, parrains les plus actifs.
- **Administration** : élèves, liens, import CSV et gestion des accès, réservée aux admins de l'école.

## Stack

| Couche          | Technologies                                              |
| --------------- | --------------------------------------------------------- |
| Application     | Next.js 16 (App Router), React 19, TypeScript             |
| Interface       | Tailwind CSS 4, composants Radix                          |
| Données et auth | Supabase (PostgreSQL, Auth, Row Level Security)           |
| Hébergement     | Vercel                                                    |

Le navigateur ne parle jamais directement à Supabase : Next.js fait office de backend (Server Components et Server Actions), et la RLS applique les droits une seconde fois côté base.

## Démarrer

Tout se passe dans [`web/`](web/README.md) :

```bash
cd web
npm install
npm run dev
```

Sans configuration, l'app tourne en mode démo avec un réseau fictif. Pour brancher Supabase, suivre [web/README.md](web/README.md).

## Structure

```
LeReseau/
├── web/                  # Application Next.js
└── supabase/migrations/  # Scripts SQL à exécuter dans l'ordre
```

## Contribuer

Voir [CONTRIBUTING.md](CONTRIBUTING.md).

## Licence

Distribué sous licence MIT. Voir [LICENSE](LICENSE).
