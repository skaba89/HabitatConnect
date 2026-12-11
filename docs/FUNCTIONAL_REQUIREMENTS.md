# Exigences fonctionnelles M01–M40

Statuts après campagnes 1–5 (tranche API recouvrement).

| ID | Module | Statut | Preuves |
|----|--------|--------|---------|
| M01 | Portail citoyen | PARTIELLEMENT OPÉRATIONNEL | UI + API auth/demandes |
| M02 | Identité / KYC | PARTIELLEMENT OPÉRATIONNEL | upload + revue instructeur + tests |
| M03 | Profil socio-économique | PARTIELLEMENT OPÉRATIONNEL | API + UI profil |
| M04 | Demandes de logement | PARTIELLEMENT OPÉRATIONNEL | CRUD/submit + tests |
| M05 | GED | PARTIELLEMENT OPÉRATIONNEL | upload/stockage local/revue |
| M06 | Assistance / réclamations | PARTIELLEMENT OPÉRATIONNEL | claims API/UI |
| M07 | Notifications | PARTIELLEMENT OPÉRATIONNEL | in_app + stubs SMS/email |
| M08 | Instruction | PARTIELLEMENT OPÉRATIONNEL | inbox instructeur |
| M09 | Éligibilité | QUALIFIÉ PAR TESTS | moteur versionné + décision humaine |
| M10 | Simulation financière | QUALIFIÉ PAR TESTS | Decimal + pytest |
| M11–M16 | Financement avancé | PARTIELLEMENT OPÉRATIONNEL | prêts, échéanciers, banques, garanties, subventions (V21–V30) |
| M17 | Programmes immobiliers | QUALIFIÉ PAR TESTS | CRUD org-scopé `/immobilier/programs` |
| M18 | Parcelles / foncier | QUALIFIÉ PAR TESTS | cadastral_ref, area_m2, statuts |
| M19 | Logements / unités | QUALIFIÉ PAR TESTS | typologie, surface, prix GNF Decimal |
| M20 | Attribution | QUALIFIÉ PAR TESTS | propose → approve/reject HITL + audit |
| M21 | Registre foncier | PARTIELLEMENT OPÉRATIONNEL | records API ; pas d’UI carte |
| M22–M28 | Immobilier avancé (SIG, chantier, réception…) | NON DÉMARRÉ | UI carte / BIM / réception absents |
| M29 | Enregistrement paiements | QUALIFIÉ PAR TESTS | `/collections/payments` Decimal GNF + allocation |
| M30 | Arriérés / DPD | QUALIFIÉ PAR TESTS | service déterministe + pytest |
| M31 | Dossiers de recouvrement | QUALIFIÉ PAR TESTS | cas + actions humaines + audit write-off |
| M32–M35 | Comptabilité / grand livre | NON DÉMARRÉ | hors slice V41–V50 API |
| M36 | IA | NON DÉMARRÉ | — |
| M37 | BI | EN DÉVELOPPEMENT | cockpit compteurs |
| M38 | Administration | PARTIELLEMENT OPÉRATIONNEL | orgs/users/roles seed (+ promoteur/foncier) |
| M39 | Sécurité | PARTIELLEMENT OPÉRATIONNEL | JWT, RBAC espaces, audit, Sec-Fetch, RLS (+ collections) |
| M40 | Interopérabilité | PARTIELLEMENT OPÉRATIONNEL | stubs Mobile Money / virement (contrats, zero live) |
