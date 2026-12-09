# LeRéseau

> **Refonte en cours.** La nouvelle version (Next.js + Supabase) se trouve dans [`web/`](web/README.md). Les dossiers `frontend/` et `backend/` restent en place jusqu'à la fin de la migration.

Application web de visualisation et de gestion des relations de parrainage entre élèves d'une école. Les liens parrain → fillot sont représentés sous forme de **graphe interactif** explorable en temps réel.

## Aperçu

- Graphe de force (D3) affichant tous les élèves et leurs relations
- Panneau latéral de détail : parrains, fillots, ajout/suppression de relations au clic
- Recherche d'élèves par nom ou prénom
- Gestion complète : ajouter, archiver ou supprimer un élève
- Données persistées dans PostgreSQL (Supabase) via une API GraphQL

## Stack technique

| Couche          | Technologies                               |
| --------------- | ------------------------------------------ |
| Frontend        | React 18, Vite, Apollo Client, D3-force    |
| Backend         | Node.js, Express, Apollo Server 3, GraphQL |
| Base de données | PostgreSQL (Supabase)                      |

## Prérequis

- **Node.js** ≥ 18
- **npm** ≥ 9
- Un projet **Supabase** (ou tout serveur PostgreSQL)

## Installation

### 1. Cloner le dépôt

```bash
git clone https://github.com/Nath9666/LeReseau.git
cd LeReseau
```

### 2. Base de données

Dans l'éditeur SQL de Supabase, exécutez `setup.sql` pour créer les tables.
Si vous migrez depuis une version précédente, appliquez les scripts `migration*.sql` dans l'ordre.

### 3. Backend

```bash
cd backend
npm install
```

Créez un fichier `.env` à la racine de `backend/` :

```env
DATABASE_URL=postgresql://postgres:<password>@<host>:<port>/<db>
PORT=4000
```

Démarrage :

```bash
# Développement (rechargement automatique)
npm run dev

# Production
npm start
```

L'API GraphQL est accessible sur `http://localhost:4000/graphql`.

### 4. Frontend

```bash
cd frontend
npm install
npm run dev
```

L'application est accessible sur `http://localhost:5173`.

> Le frontend appelle le backend sur `http://localhost:4000/graphql` par défaut. Pour modifier cette URL, éditez [frontend/src/apolloClient.js](frontend/src/apolloClient.js).

## Structure du projet

```
LeReseau/
├── backend/
│   ├── db.js            # Connexion PostgreSQL (pool)
│   ├── index.js         # Point d'entrée Express + Apollo
│   ├── resolvers.js     # Logique métier GraphQL
│   └── schema.js        # Définition du schéma GraphQL
├── frontend/
│   └── src/
│       ├── components/  # Composants React (panneau, graphe, modals…)
│       ├── graphql/     # Queries et mutations Apollo
│       └── styles/      # Palette de couleurs
├── setup.sql            # Initialisation de la base de données
└── migration_v3.sql     # Dernière migration (created_at, archived)
```

## Contribuer

Voir [CONTRIBUTING.md](CONTRIBUTING.md).

## Licence

Distribué sous licence MIT. Voir [LICENSE](LICENSE).
