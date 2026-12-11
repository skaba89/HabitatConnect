# Modèle de sécurité

Références : OWASP ASVS, OWASP API Security Top 10, principes ISO 27001. **Aucune certification n'est revendiquée.**

Contrôles présents :
- Argon2 password hashing
- JWT bearer (+ cookie httpOnly optionnel)
- RBAC par espace applicatif
- Isolation organisationnelle sur requêtes
- Journal d'audit append
- Guard `Sec-Fetch-Site` sur mutations
- Secrets via env (secret DEV non production)

Contrôles à renforcer (roadmap) :
- MFA profils sensibles
- RLS Postgres policies
- Rotation clés, scan dépendances CI, Trivy, double validation financière
