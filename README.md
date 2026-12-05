# PayNudge — relance automatique de factures impayées

## Le business

Micro-SaaS pour freelances et petites agences : ils ajoutent leurs factures (client,
montant, date d'échéance), et PayNudge envoie automatiquement des emails de relance
de plus en plus fermes (J-3, J+1, J+7, J+14). Le propriétaire du produit (toi) ne fait
rien une fois que c'est lancé : le job planifié (cron) tourne seul chaque jour.

- **Capital de départ : 0€.** Hébergement gratuit (Render free tier), base SQLite
  (fichier local, aucun service payant), envoi d'emails gratuit (Resend/Brevo ~300/jour).
- **Monétisation :** gratuit jusqu'à 3 factures actives, puis 19$/mois (plan Pro) via Stripe.
- **Audience nécessaire : aucune au départ** — la distribution se fait via Product Hunt,
  Reddit (r/freelance, r/smallbusiness, r/Entrepreneur), et du SEO long-tail
  ("automatic invoice reminder tool", "freelance payment reminder app").

## Statut actuel

MVP fonctionnel : inscription, connexion, ajout de factures, moteur de relance
automatique (4 paliers), envoi d'emails via SMTP configurable (mode "dev" qui log
dans la console si aucun SMTP n'est configuré, donc testable tout de suite sans
compte email).

## Lancer en local

```powershell
npm install
copy .env.example .env
npm start
```

Ouvre http://localhost:3000, crée un compte, ajoute une facture avec une date
d'échéance dans le passé pour voir une relance partir (regarde la console si SMTP
n'est pas configuré).

## Prochaines étapes (dans l'ordre, pour générer du revenu)

1. **Valider la douleur avant de pousser plus loin** : poster sur r/freelance /
   r/smallbusiness "je lance un outil gratuit de relance de factures, qui veut tester ?"
   — si personne ne mord, ajuster l'angle avant d'investir plus de temps.
2. **Email réel** : créer un compte Resend ou Brevo (gratuit), remplir `.env` avec les
   identifiants SMTP.
3. **Paiement** : intégrer Stripe Checkout pour le plan Pro (clé API gratuite en mode test,
   puis compte réel — aucun frais fixe, juste une commission à la vente).
4. **Déployer gratuitement** : Render.com (web service gratuit) ou Vercel + une base
   Postgres gratuite (Neon/Supabase) si tu veux éviter SQLite en prod.
5. **Lancer sur Product Hunt** une fois l'email et le paiement fonctionnels — c'est le
   coup de pouce de distribution gratuit le plus efficace pour démarrer sans audience.
6. **SEO lent mais gratuit** : une page de blog ciblant "how to remind clients to pay
   invoices" etc., pour capter du trafic Google sur plusieurs mois.

## Limites actuelles à connaître

- Un seul "tenant" par compte, pas de multi-devise avancée, pas encore de facture PDF.
- Le cron tourne dans le même process que le serveur web : suffisant pour commencer,
  à revoir si tu passes sur plusieurs instances.
- Aucun paiement réel n'est branché encore (étape 3 ci-dessus).
