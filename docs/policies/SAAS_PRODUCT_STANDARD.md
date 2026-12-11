# Standard produit SaaS — DSIG Consulting

## Exigences non négociables

| Domaine | Exigence |
|---------|----------|
| Multi-tenant | Isolation stricte `organization_id` + RLS PostgreSQL |
| Finance | Decimal/Numeric uniquement ; tests d’échéanciers ; pas de float |
| Décisions sensibles | Humain dans la boucle (crédit, attribution, KYC final) |
| API | Versionnées `/api/v1`, OpenAPI, erreurs structurées |
| Audit | Journal append-only métier pour actions critiques |
| UX | Design system HabitaLink, 8 espaces, états vides/erreur/chargement |
| Intégrations | Adaptateurs + contrats ; jamais « live » sans credentials |
| Qualité | CI rouge = bloquant ; pas de test désactivé pour verdoyer |
| Prod | Interdite < 90/100 maturité |

## Espaces SaaS

1. Public / citoyen  
2. Instructeurs  
3. Banques / partenaires financiers  
4. Promoteurs  
5. Foncier / construction  
6. Finance / recouvrement  
7. Direction / tutelle  
8. Super-admin / audit  
