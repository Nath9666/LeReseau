# Monétisation — Pistes à explorer

## Publicité (peu recommandé pour un outil interne)

- **Google AdSense** : simple à intégrer (script + div), mais nécessite du trafic conséquent et un site public. Revenus négligeables pour une petite base d'utilisateurs.
- Peu adapté à un outil d'école utilisé par quelques centaines de personnes.

## Alternatives recommandées

### Subvention / budget école
- Demander un financement au BDE ou à l'administration de l'école.
- Cotisation symbolique annuelle auprès des utilisateurs.

### SaaS multi-écoles
- Proposer LeRéseau à d'autres écoles/BDE comme outil clé en main.
- Facturation à l'école à l'année.
- Implique d'ajouter : multi-tenant, authentification, onboarding.

### Freemium
- Fonctionnalités de base gratuites.
- Archives, exports avancés, statistiques en version payante.

## Prérequis techniques (si SaaS)
- [ ] Authentification utilisateurs
- [ ] Multi-tenant (isolation des données par école)
- [ ] Page d'accueil / landing page publique
- [ ] Système de paiement (Stripe)
- [ ] Mentions légales / CGU / RGPD
