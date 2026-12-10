# Guide de contribution — LeRéseau

Merci de l'intérêt que vous portez au projet ! Ce guide explique comment proposer des améliorations de façon organisée.

## Table des matières

1. [Code de conduite](#code-de-conduite)
2. [Signaler un bug](#signaler-un-bug)
3. [Proposer une fonctionnalité](#proposer-une-fonctionnalité)
4. [Soumettre une Pull Request](#soumettre-une-pull-request)
5. [Conventions de code](#conventions-de-code)
6. [Environnement de développement](#environnement-de-développement)

---

## Code de conduite

Ce projet respecte un principe simple : **soyez bienveillant et constructif**. Toute forme de harcèlement ou de discours discriminatoire est interdite dans les issues, pull requests et discussions.

---

## Signaler un bug

1. Vérifiez d'abord que le bug n'est pas déjà signalé dans les [issues](../../issues).
2. Ouvrez une nouvelle issue en choisissant le template **Bug report**.
3. Incluez :
    - La version de Node.js et du navigateur utilisés
    - Les étapes pour reproduire le problème
    - Le comportement attendu et le comportement observé
    - Des captures d'écran ou logs si pertinent

---

## Proposer une fonctionnalité

1. Ouvrez une issue avec le template **Feature request** avant de commencer à coder.
2. Décrivez le problème que la fonctionnalité résout et la solution envisagée.
3. Attendez un retour des mainteneurs avant d'ouvrir une PR, pour éviter un travail inutile.

---

## Soumettre une Pull Request

### Workflow

```bash
# 1. Forkez le dépôt et clonez votre fork
git clone https://github.com/<votre-user>/le-reseau.git

# 2. Créez une branche descriptive
git checkout -b fix/suppression-relation-doublon
# ou
git checkout -b feat/page-archives

# 3. Faites vos modifications, puis commitez
git add .
git commit -m "fix: évite la suppression de relations fantômes"

# 4. Poussez et ouvrez la PR vers main
git push origin fix/suppression-relation-doublon
```

### Checklist avant d'ouvrir la PR

- [ ] `npm run lint`, `npx tsc --noEmit`, `npm test` et `npm run build` passent dans `web/`
- [ ] Aucune migration SQL destructive sur les données existantes
- [ ] Les nouvelles colonnes SQL utilisent `IF NOT EXISTS` et une valeur `DEFAULT`
- [ ] Toute table exposée a ses règles RLS
- [ ] Les noms de variables et commentaires sont en français ou en anglais de façon cohérente avec le fichier modifié
- [ ] La PR cible la branche `main`

---

## Conventions de code

### Général

- TypeScript strict, formaté par la configuration du projet
- Pas de `console.log` laissés en production (les `console.error` sur les erreurs serveur sont voulus)
- Préférez `async/await` aux callbacks

### Application (Next.js)

- Supabase n'est appelé que côté serveur (Server Components, Server Actions, `lib/supabase/server.ts`) : jamais depuis un composant client
- Chaque Server Action d'écriture revérifie le rôle admin avant d'agir
- La logique pure (calculs du réseau, validation, import CSV) vit dans `src/lib` et a ses tests Vitest

### Base de données

- Toute évolution du schéma passe par un nouveau fichier daté dans `supabase/migrations/`
- Les paramètres utilisateurs sont **toujours** nettoyés avant insertion (`.trim()`, etc.)

### Commits

Suivez la convention [Conventional Commits](https://www.conventionalcommits.org/fr/) :

| Préfixe     | Usage                                       |
| ----------- | ------------------------------------------- |
| `feat:`     | Nouvelle fonctionnalité                     |
| `fix:`      | Correction de bug                           |
| `chore:`    | Maintenance, dépendances                    |
| `docs:`     | Documentation uniquement                    |
| `refactor:` | Refactoring sans changement de comportement |

---

## Environnement de développement

```bash
cd web && npm install && npm run dev
```

Sans variables d'environnement, l'app tourne en mode démo. Pour les vraies données, voir [web/README.md](web/README.md).
