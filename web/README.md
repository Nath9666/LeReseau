# LeRéseau v2 (web)

Nouvelle version de LeRéseau : Next.js 16, TypeScript, Tailwind CSS 4, composants Radix et Supabase (Auth + Row Level Security).

## Démarrer

```bash
cd web
npm install
npm run dev
```

Sans configuration, l'app tourne en **mode démo** avec un réseau fictif : pratique pour travailler sur l'interface.

Pour brancher les vraies données :

1. Copier `.env.example` en `.env.local` et renseigner l'URL et la clé publique du projet Supabase.
2. Exécuter dans l'éditeur SQL de Supabase, dans l'ordre :
   - `../supabase/migrations/20261209000000_auth_roles_rls.sql`
   - `../supabase/migrations/20261209100000_multi_ecoles.sql` (personnaliser d'abord le nom et l'identifiant d'URL de l'école à l'étape 2)
3. Dans Supabase > Authentication > URL Configuration, ajouter `http://localhost:3000/auth/confirm` (et l'URL de prod) aux Redirect URLs.
4. Se connecter une première fois, puis s'ajouter comme admin de l'école (requête en fin du script multi-écoles).

## Multi-écoles

Chaque école a son réseau et ses URLs : `/mon-ecole`, `/mon-ecole/explorer`… La racine `/` redirige vers l'école de l'utilisateur, ou affiche un choix s'il en a plusieurs.

- `schools` : les écoles (`slug` = identifiant d'URL).
- `memberships` : qui appartient à quelle école, avec un rôle `membre` ou `admin` par école.
- La RLS isole les données : un compte ne voit que les élèves et liens des écoles dont il est membre, et seuls les admins de l'école peuvent les modifier. Un lien parrain/filleul ne peut pas traverser deux écoles.

Les identifiants `connexion`, `auth` et `design` sont réservés par l'application.

## Organisation

| Dossier | Contenu |
| --- | --- |
| `src/app/page.tsx` | Choix de l'école |
| `src/app/[ecole]` | Pages d'une école (avec barre latérale) |
| `src/app/connexion`, `src/app/auth` | Connexion par lien magique |
| `src/components/ui` | Design system : boutons, champs, dialogues, recherche… |
| `src/components/shell` | Navigation, recherche ⌘K, thème, compte |
| `src/lib/data` | Chargement du réseau, calcul des familles, données démo |
| `src/lib/supabase` | Clients Supabase (serveur, navigateur, proxy) |
| `src/proxy.ts` | Rafraîchit la session et protège les pages |

La page `/design` présente les jetons et composants du design system.

## Scripts

- `npm run dev` : serveur de développement
- `npm run build` : build de production (vérifie aussi les types)
- `npm run lint` : ESLint
