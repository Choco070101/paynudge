# PayNudge — relance automatique de factures impayées

**En ligne : https://paynudge-ctkk.onrender.com**

## Le business

Micro-SaaS pour freelances et petites agences : ils ajoutent leurs factures (client,
montant, date d'échéance), et PayNudge envoie automatiquement des emails de relance
de plus en plus fermes (J-3, J+1, J+7, J+14). Le propriétaire du produit (toi) ne fait
rien une fois que c'est lancé : le job planifié (cron) tourne seul chaque jour.

- **Capital de départ : 0€.** Hébergement gratuit (Render free tier), base Postgres
  gratuite, envoi d'emails gratuit (Resend, ~300/jour).
- **Monétisation :** gratuit jusqu'à 3 factures actives, puis 19 USDT/mois (plan Pro),
  payé en crypto (USDT sur BNB Smart Chain) directement sur ton Trust Wallet — pas
  besoin de compte bancaire ni PayPal.
- **Audience nécessaire : aucune au départ** — la distribution se fait via Product Hunt,
  Reddit (r/freelance, r/smallbusiness, r/Entrepreneur), et du SEO long-tail
  ("automatic invoice reminder tool", "freelance payment reminder app").

## Statut actuel

En ligne et fonctionnel : inscription, connexion, ajout de factures, moteur de relance
automatique (4 paliers) avec envoi d'emails réel via Resend, paiement crypto (USDT
BEP20) vérifié automatiquement sur la blockchain toutes les 5 minutes, base de données
Postgres persistante (ne s'efface plus au redémarrage).

- Code : https://github.com/Choco070101/paynudge
- Compte Render : le tien (`rabialahyfinoana206@gmail.com`)
- Service web : `paynudge` (srv-dcimmld9fdbs73d93h7g)
- Base de données : `paynudge-db` (dpg-dcimmh0m7kps73cu8qmg-a)

⚠️ **Un ancien déploiement existe sur https://paynudge-aguq.onrender.com, sous un compte
Render qui n'est pas le tien — ne pas l'utiliser, il sera abandonné.**

## ⚠️ À surveiller : la base Postgres gratuite expire le 17 janvier 2027

Render supprime les bases Postgres gratuites 30 jours après leur création, sauf passage
sur un plan payant. Avant cette date, il faudra soit :
- passer la base sur un plan payant Render (~7$/mois), soit
- migrer vers un hébergeur avec un vrai plan gratuit permanent (Neon.tech ou Supabase).

Vu l'objectif de 500$/mois, ce coût est négligeable une fois les premiers clients payants
acquis — mais sans action, toutes les données (comptes, factures) seront perdues à cette
date.

## Lancer en local

```powershell
npm install
copy .env.example .env
npm start
```

Il faut un `DATABASE_URL` Postgres valide dans `.env` (une base locale ou l'URL externe
de la base Render). Ouvre http://localhost:3000, crée un compte, ajoute une facture avec
une date d'échéance dans le passé pour voir une relance partir (regarde la console si
SMTP n'est pas configuré).

## Prochaines étapes (dans l'ordre, pour générer du revenu)

1. **Régler l'expiration de la base** (voir plus haut) avant le 17 janvier 2027.
2. **Valider la douleur** : poster sur r/freelance / r/smallbusiness "je lance un outil
   gratuit de relance de factures, qui veut tester ?" — si personne ne mord, ajuster
   l'angle avant d'investir plus de temps.
3. **Lancer sur Product Hunt** — le coup de pouce de distribution gratuit le plus
   efficace pour démarrer sans audience.
4. **SEO lent mais gratuit** : une page de blog ciblant "how to remind clients to pay
   invoices" etc., pour capter du trafic Google sur plusieurs mois.
5. **Nom de domaine propre** (optionnel, quelques dollars/an) plutôt que l'URL
   `.onrender.com`, pour paraître plus sérieux auprès des clients payants.

## Limites actuelles à connaître

- Un seul "tenant" par compte, pas de multi-devise avancée, pas encore de facture PDF.
- Le cron tourne dans le même process que le serveur web : suffisant pour commencer,
  à revoir si tu passes sur plusieurs instances.
- Le paiement crypto suppose que le client envoie le montant exact affiché — s'il envoie
  un montant arrondi par erreur, le paiement ne sera pas détecté automatiquement (il
  faudra l'ajouter à la main depuis la base de données).
