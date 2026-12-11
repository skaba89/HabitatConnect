# Statut intégrations DSIG 360

**Principe :** architecture leader (contrats + stubs) — aucun mock présenté comme intégration réelle. Zero réseau live par défaut. Aucun secret partenaire dans le dépôt. Aucune revendication de partenariat AGUIFIL.

## Registre API

Endpoints authentifiés (`admin` / `director` / `finance_officer`) :

| Méthode | Chemin | Rôle |
|---------|--------|------|
| GET | `/api/v1/integrations` | Liste des capacités |
| GET | `/api/v1/integrations/{id}/health` | Santé stub (`AdapterResult`) |
| GET | `/api/v1/integrations/{id}/contract` | Contrat méthodes / flags |

Package : `apps/api/app/integrations/` (protocols, stubs, registry in-memory).

## Adaptateurs livrés (stub)

| id | Produit | Statut | Notes |
|----|---------|--------|-------|
| `dsig_ai_gateway` | DSIG AI Gateway | STUB | Pas d'API payante obligatoire ; assistance non décisionnelle |
| `kora_finance` | Kora Finance | STUB | Contrat d'échange futur ; cotations indicatives uniquement |
| `sms_gateway` | Passerelle SMS | STUB | Aligné sur `StubChannelAdapter(sms)` notifications |
| `email_gateway` | Passerelle e-mail | STUB | Aligné sur `StubChannelAdapter(email)` notifications |
| `mobile_money` | Mobile Money | STUB | Capacité registre (`MM-STUB-*`) — **ne duplique pas** l'initiation paiement collections |

## Produits non démarrés (hors registre actuel)

| Produit | Statut | Notes |
|---------|--------|-------|
| Tender360 Africa | NON DÉMARRÉ | |
| Adressage urbain | NON DÉMARRÉ | PostGIS prévu |
| LogistiQ 360 | NON DÉMARRÉ | |
| CRM/ERP DSIG | NON DÉMARRÉ | |

## Flags environnement (OFF par défaut)

Documentés aussi dans `apps/api/.env.example` :

```
INTEGRATIONS_LIVE_ENABLED=false
DSIG_AI_GATEWAY_LIVE=false
KORA_FINANCE_LIVE=false
SMS_GATEWAY_LIVE=false
EMAIL_GATEWAY_LIVE=false
MOBILE_MONEY_LIVE=false
```

Même si un flag live est activé, les stubs actuels **refusent** le réseau (`outcome=error`, `live_network_used=false`) tant qu'aucune implémentation connecteur autorisée n'est fournie.
