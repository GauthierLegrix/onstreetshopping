# On Street Shopping - Changelog

## [2026-02-21] - Session complète

### Added
- **Système de notifications in-app**
  - Endpoints: `GET /api/notifications`, `GET /api/notifications/unread-count`, `PUT /api/notifications/{id}/read`, `PUT /api/notifications/read-all`
  - Notification automatique créée quand `credit_balance < 10€` après validation visite
  - Une seule notification "low_credit" par jour par commerce

- **Import des commerces CSV Strasbourg**
  - Endpoint: `POST /api/admin/seed-commerces`
  - 304 commerces importés avec téléphones corrigés (ajout du "0")
  - Catégories: Accessoires de mode, Antiquaire, Bijouterie, Chaussures, Fleuriste, etc.

### Changed
- **dashboard.tsx**: Remplacé "Tickets restants" par "Crédit" affichant `credit_balance`
- **qr-code.tsx**: Remplacé "Visiteurs restants" par "Crédit disponible" avec alerte si < 10€

### Tests
- 37/37 tests backend passés
- Rapport: `/app/test_reports/iteration_3.json`

---

## [2026-02-20] - Système de crédit

### Added
- Système de crédit commerçant (minimum 50€)
- Endpoint: `POST /api/business/recharge-credit`
- Upload photo boutique: `POST /api/business/upload-photo`
- Webhook Stripe pour confirmer recharges

### Changed
- `validate_visit` vérifie et débite `credit_balance`
- Page publique boutique ne montre plus le prix/récompense

### Tests
- 26/26 tests backend passés
