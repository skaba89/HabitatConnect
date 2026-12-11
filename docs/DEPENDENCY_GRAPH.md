# Graphe de dépendances V01–V40

```
V01 Audit → V02 Archi → V03 Monorepo → V04 DB
V04 → V05 Auth → V06 Orgs/Users → V07 RBAC/RLS
V03 → V08 Design system → UI spaces
V03 → V09 CI → V10 Observability/Docker
V05+V08 → V11 Portail citoyen → V12 KYC → V13 Profil → V14 Demandes → V15 GED
V14 → V16 Instruction → V17 Rules
V05 → V18 Notifications
V14+V10 → V21 Prêts → V22 Échéanciers → V23 Banques → V24 Garanties → V25 Subventions
V07+V14 → V31 Programmes → V32 Parcelles → V33 Logements → V34 Attributions HITL
V32 → V35 Registre foncier
V33+V34 → (futur) UI promoteur / carte SIG V36–V40
```

Chantiers parallélisables après V35 : UI immobilier // BI SIG // réception chantier.
