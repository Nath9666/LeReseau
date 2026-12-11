# LeRéseau v2 (web)

Nouvelle version de LeRéseau : Next.js 16, TypeScript, Tailwind CSS 4, composants Radix et Supabase (Auth + Row Level Security).

## Sécurité : Next.js fait office de backend

Le navigateur ne parle jamais directement à Supabase. Toutes les lectures passent par des Server Components et toutes les écritures par des Server Actions, qui tournent côté serveur (Vercel). Chaque action revérifie que l'utilisateur est admin de l'école, puis la RLS de Supabase applique les mêmes règles une seconde fois. Les variables `SUPABASE_URL` et `SUPABASE_PUBLISHABLE_KEY` n'ont volontairement pas le préfixe `NEXT_PUBLIC_` : elles ne sont jamais envoyées au navigateur.

## Démarrer

```bash
cd web
npm install
npm run dev
```

Sans configuration, l'app tourne en **mode démo** avec un réseau fictif : pratique pour travailler sur l'interface.

Pour brancher les vraies données :

1. Copier `.env.example` en `.env.local` et renseigner `SUPABASE_URL` et `SUPABASE_PUBLISHABLE_KEY` (clé publishable ou anon, jamais la clé `service_role`). Sur Vercel, les mêmes variables vont dans Settings > Environment Variables.
2. Exécuter dans l'éditeur SQL de Supabase, dans l'ordre :
   - `../supabase/migrations/20261209000000_auth_roles_rls.sql`
   - `../supabase/migrations/20261209100000_multi_ecoles.sql` (personnaliser d'abord le nom et l'identifiant d'URL de l'école à l'étape 2)
   - `../supabase/migrations/20261210000000_admin_invitations.sql` (invitations et gestion des membres)
   - `../supabase/migrations/20261211000000_durcissement.sql` (retire les anciens droits globaux, restreint les fonctions SQL)
   - `../supabase/migrations/20261212000000_inscription.sql` (liste des écoles à l'inscription, adhésion à l'école choisie)
3. Dans Supabase > Authentication > URL Configuration, ajouter `http://localhost:3000/auth/confirm` (et l'URL de prod) aux Redirect URLs.
4. Se connecter une première fois, puis s'ajouter comme admin de l'école (requête en fin du script multi-écoles).

## Anti-robot (CAPTCHA)

L'inscription est libre : un CAPTCHA Cloudflare Turnstile, le plus souvent invisible, empêche les robots de déclencher des e-mails.

1. Cloudflare > Turnstile > Add widget : nom « LeRéseau », domaines de l'app (domaine de prod, `vercel.app`, `localhost`), mode « Managed ». Noter la clé de site et la clé secrète.
2. Vercel > Settings > Environment Variables : `TURNSTILE_SITE_KEY` = la clé de site (Production et Preview), puis redéployer.
3. Supabase > Authentication > Attack Protection : activer « Enable Captcha protection », choisir Turnstile et coller la clé **secrète**.

L'ordre compte : si Supabase exige le CAPTCHA avant que l'app l'affiche, plus personne ne peut se connecter. Sans `TURNSTILE_SITE_KEY`, le formulaire n'affiche pas de CAPTCHA.

## Connexion et inscription

- `/connexion` : e-mail + mot de passe, ou « Continuer avec Google ».
- `/inscription` : choix de l'école (liste déroulante), puis Google ou e-mail + mot de passe (confirmation par e-mail). Le compte devient **membre** de l'école choisie dès sa création ; le rôle admin reste donné par un admin.
- `/mot-de-passe/oublie` → e-mail → `/mot-de-passe/nouveau`. Sert aussi aux comptes créés avec l'ancien lien magique, qui n'ont pas encore de mot de passe.
- Un compte sans école (ex. connexion Google sans passer par l'inscription) choisit son école sur l'accueil.

### Réglages Supabase

1. Authentication > Sign In / Providers > Email : activé, « Confirm email » activé. Password : longueur minimale 8.
2. Authentication > Emails > Templates :
   - Confirm signup : lien `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email`
   - Reset Password : lien `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery`
3. Authentication > URL Configuration : Site URL = URL de prod ; Redirect URLs contient `https://<prod>/auth/confirm**`, `https://web-*-<équipe>.vercel.app/**` et `http://localhost:3000/**`.

### Connexion Google

1. Google Cloud Console > APIs & Services > OAuth consent screen (Google Auth Platform) : type « External », nom « LeRéseau », e-mail d'assistance, domaine autorisé `supabase.co` (et le domaine de prod s'il est personnalisé). Scopes : `openid`, `email`, `profile`. Publier l'app (« In production ») pour que tout le monde puisse se connecter, pas seulement les testeurs.
2. Credentials > Create credentials > OAuth client ID > « Web application » :
   - Authorized JavaScript origins : l'URL de prod (et `http://localhost:3000`).
   - Authorized redirect URIs : `https://<id-du-projet>.supabase.co/auth/v1/callback` (copiable depuis Supabase).
3. Supabase > Authentication > Sign In / Providers > Google : activer, coller le Client ID et le Client Secret, enregistrer.

Le retour de Google passe par `/auth/confirm` : c'est déjà couvert par les Redirect URLs ci-dessus. Le CAPTCHA ne s'applique pas à Google (Google fait sa propre vérification).

## Multi-écoles

Chaque école a son réseau et ses URLs : `/mon-ecole`, `/mon-ecole/explorer`… La racine `/` redirige vers l'école de l'utilisateur, ou affiche un choix s'il en a plusieurs.

- `schools` : les écoles (`slug` = identifiant d'URL).
- `memberships` : qui appartient à quelle école, avec un rôle `membre` ou `admin` par école.
- La RLS isole les données : un compte ne voit que les élèves et liens des écoles dont il est membre, et seuls les admins de l'école peuvent les modifier. Un lien parrain/filleul ne peut pas traverser deux écoles.

Les identifiants `connexion`, `inscription`, `mot-de-passe`, `auth`, `design`, `api` et `admin` sont réservés par l'application.

## Administration

La page `/mon-ecole/admin`, visible seulement par les admins de l'école, regroupe :

- **Élèves** : ajout, modification, archivage et restauration (rien n'est supprimé définitivement).
- **Liens** : ajout et suppression de liens parrain → filleul. Les liens vers soi-même, les doublons et les boucles sont refusés.
- **Import CSV** : colonnes `prenom;nom;promo;parrains`, avec aperçu ligne par ligne avant l'import. Les élèves déjà présents ne sont pas recréés.
- **Accès** : invitation par e-mail (la personne devient membre, avec le rôle choisi, à la création de son compte), changement de rôle, retrait d'accès. Une école garde toujours au moins un admin.

## Organisation

| Dossier | Contenu |
| --- | --- |
| `src/app/page.tsx` | Choix de l'école |
| `src/app/[ecole]` | Pages d'une école (avec barre latérale) |
| `src/app/connexion`, `src/app/auth` | Connexion par lien magique |
| `src/components/ui` | Design system : boutons, champs, dialogues, recherche… |
| `src/components/shell` | Navigation, recherche ⌘K, thème, compte |
| `src/lib/data` | Chargement du réseau, calcul des familles, données démo |
| `src/lib/admin` | Server Actions d'administration, import CSV, validations |
| `src/components/admin` | Écran d'administration |
| `src/lib/supabase` | Clients Supabase côté serveur (Server Components, actions, proxy) |
| `src/proxy.ts` | Rafraîchit la session et protège les pages |

La page `/design` présente les jetons et composants du design system.

## Scripts

- `npm run dev` : serveur de développement
- `npm run build` : build de production (vérifie aussi les types)
- `npm run lint` : ESLint
- `npm test` : tests unitaires (Vitest) sur l'import CSV, les validations, les familles et la lignée
