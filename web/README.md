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
2. Exécuter `../supabase/migrations/20261209000000_auth_roles_rls.sql` dans l'éditeur SQL de Supabase.
3. Dans Supabase > Authentication > URL Configuration, ajouter `http://localhost:3000/auth/confirm` (et l'URL de prod) aux Redirect URLs.
4. Se connecter une première fois, puis se donner le rôle admin (dernière ligne du script SQL).

## Organisation

| Dossier | Contenu |
| --- | --- |
| `src/app/(app)` | Pages de l'application (avec barre latérale) |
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
