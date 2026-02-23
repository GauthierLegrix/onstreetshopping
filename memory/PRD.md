# On Street Shopping - Product Requirements Document

## Vue d'ensemble
Application mobile permettant aux piétons de trouver des commerces partenaires via une carte, de les visiter et de scanner un QR code pour recevoir une récompense monétaire.

## Types d'utilisateurs
- **Particuliers (Visiteurs)**: Recherchent des commerces, scannent des QR codes, reçoivent des récompenses
- **Commerces**: Configurent leur boutique, gèrent leur solde crédit, génèrent des QR codes

## Fonctionnalités Principales

### Pour les Visiteurs
- Inscription/Connexion
- Carte interactive avec commerces partenaires
- Recherche vocale avec OpenAI Whisper + GPT-4o-mini
- Filtres avancés (critères complets)
- Recherches sauvegardées
- Scanner QR code (visite / achat)
- Portefeuille avec retraits (min 20€)
- Profil avec IBAN, BIC, Lydia

### Pour les Commerces
- Configuration de boutique avec photo
- Tags avec critères de ciblage
- Génération de QR codes (visite + achat)
- **NOUVEAU: Système de crédit** (recharge min 50€ via Stripe)
- Statistiques

## Business Model - Système de Crédit

### Principe
Les commerçants rechargent un **solde crédit** (minimum 50€). Chaque visite validée débite automatiquement ce solde selon le calcul: **Score × Coefficient**.

### Formule de prix
**Prix = Score × Coefficient**
- Le visiteur reçoit **80%** du prix payé par le commerçant
- La plateforme garde **20%**

### Score d'intention (sur 100 points)
| Critère | Points Max | Description |
|---------|------------|-------------|
| Produit | 30 | Intention déclarée précise, matching sémantique |
| Catégorie | 20 | Matching univers ou sous-catégorie |
| Budget | 15 | Compatibilité budget déclaré avec gamme commerce |
| Événement | 10 | Noël, mariage, naissance, urgence, etc. |
| Marque | 8 | Matching marque exacte ou concurrente |
| Taille | 7 | Matching taille précise (mode, chaussures) |
| Météo | 5 | Pertinence météo ou contexte immédiat |
| Comportement | 3 | Flâneur, pressé, touriste, intention shopping |
| Âge | 1 | Compatibilité tranche d'âge |
| Genre | 1 | Compatibilité genre produit |

### Coefficients par type de commerce
- Prêt-à-porter : 0.01
- Bijouterie / Joaillerie : 0.03
- Agence immobilière : 0.06
- (Liste complète dans `/app/backend/scoring_config.py`)

### Exemple de calcul
```
Visiteur cherche: "robe noire mariage", Budget 100-300€, Taille M, Événement Mariage, Marque Versace
Score obtenu: 82/100

Commerce: Prêt-à-porter femme (coefficient 0.01)

Calcul: 82 × 0.01 = 0.82€
→ Commerçant paie (débité du crédit): 0.82€
→ Visiteur reçoit: 0.66€ (80%)
→ Platform fee: 0.16€ (20%)
```

## Critères de Filtrage (ORDRE OFFICIEL)

### 1. Produit (champ libre)
Recherche textuelle de produits

### 2. Catégorie / Sous-catégorie
Mode, Bijoux, Électronique, Maison, Sport, Alimentation, etc.

### 3. Budget
< 20€, 20–50€, 50–100€, 100–300€, 300–1000€, > 1000€

### 4. Événement / Occasion
Mariage, Anniversaire, Baptême, Soirée, Rentrée scolaire, Naissance, Noël, Soldes, Saint-Valentin, Fête des mères, Été, Hiver, Cadeau dernière minute, Besoin immédiat

### 5. Marque (champ libre)
Recherche textuelle de marques

### 6. Taille
Tailles standards (XXS à 3XL+), Numériques EU (32-48+), Tour de taille (W28-W38+), Bonnets (85A-95C)

### 7. Distance
0–50m (1mn), 50–150m (3mn), 150–300m (6mn), 300–500m (10mn)

### 8. Comportement
Touriste, Habitué, Première fois, Pressé, Flâneur, En pause déjeuner

### 9. Météo
Pluie, Froid, Canicule, Vent, Soleil, Jour, Nuit, Neige

### 10. Âge
0–12 mois, 0-1 an, 1-2 ans, 3-5 ans, 6-8 ans, 9-11 ans, 12-14 ans, 15-17 ans, 18–24 ans, 25–34 ans, 35–44 ans, 45–54 ans, 55–64 ans, 65+ ans

### 11. Genre
Femme, Homme, Non genré, Mixte

## Architecture Technique

### Frontend
- React Native / Expo
- Expo Router
- Zustand (state management)
- Leaflet (carte web)
- expo-image-picker (upload photo)

### Backend
- FastAPI
- MongoDB
- emergentintegrations (OpenAI, Stripe)

### Intégrations
- OpenAI Whisper (transcription vocale)
- OpenAI GPT-4o-mini (extraction de critères)
- Stripe (paiements - recharge crédit)

## État d'avancement

### ✅ Implémenté (21 février 2026)
- [x] Inscription/Connexion (particuliers et commerces)
- [x] Carte interactive avec commerces
- [x] Page profil enrichie (IBAN, BIC, adresse, pièce d'identité)
- [x] Configuration boutique avec TOUS les critères
- [x] **Système de crédit commerçant** (recharge min 50€ via Stripe)
- [x] **Débit automatique du crédit** lors des visites
- [x] **Upload photo boutique** avec stockage local
- [x] Prix/récompense masqué sur page visiteur
- [x] Endpoint recherche vocale `/api/voice/analyze`
- [x] Filtres avancés dans la modal (11 catégories)
- [x] Système de QR codes (visite + achat)
- [x] Système de retrait (minimum 20€)
- [x] Calcul dynamique Score × Coefficient

### ✅ Implémenté (Session 21 Feb 2026)
- [x] Système de notifications in-app (solde faible < 10€)
- [x] Suppression des compteurs "visiteurs restants" - remplacé par "Crédit disponible"
- [x] Import des 304 commerces Strasbourg depuis CSV (endpoint /api/admin/seed-commerces)
- [x] Endpoints notifications: GET /api/notifications, GET /api/notifications/unread-count, PUT /api/notifications/{id}/read

### 🔄 À venir (Backlog P1-P2)
- [ ] Intégration frontend recherche vocale (enregistrement audio)
- [ ] UI recherches sauvegardées
- [ ] UI notifications (badge, liste, marquage lu)

## Endpoints API Principaux

### Authentification
- `POST /api/auth/register` - Inscription
- `POST /api/auth/login` - Connexion
- `GET /api/auth/me` - Profil utilisateur

### Commerces
- `GET /api/shops` - Liste des commerces
- `GET /api/shops/{id}` - Détail d'un commerce
- `GET /api/business/my-shop` - Mon commerce
- `PUT /api/business/my-shop` - Mise à jour boutique
- `POST /api/business/upload-photo` - Upload photo boutique
- `GET /api/uploads/{filename}` - Servir les fichiers uploadés

### Paiements & Crédit
- `POST /api/business/recharge-credit` - Recharger crédit (min 50€)
- `GET /api/business/payment-status/{session_id}` - Statut paiement
- `POST /api/webhook/stripe` - Webhook Stripe

### Visites
- `POST /api/visits/validate` - Validation visite (vérifie crédit, débite)
- `POST /api/visits/estimate` - Estimation récompense
- `GET /api/visits/history` - Historique visites

### Recherche vocale
- `POST /api/voice/analyze` - Analyse vocale

### Portefeuille
- `GET /api/wallet/balance` - Solde
- `POST /api/wallet/withdraw` - Demande de retrait

## Modèle Shop (MongoDB)
```json
{
  "id": "uuid",
  "owner_id": "uuid",
  "name": "string",
  "description": "string",
  "storefront_photo": "string (URL)",
  "credit_balance": 0.0,
  "categories": ["string"],
  "products": ["string"],
  "budgets": ["string"],
  "events": ["string"],
  "brands": ["string"],
  "sizes": ["string"],
  "distances": ["string"],
  "behavioral": ["string"],
  "weather": ["string"],
  "ages": ["string"],
  "genders": ["string"],
  "address": "string",
  "latitude": "float",
  "longitude": "float",
  "opening_hours": {},
  "is_configured": "boolean"
}
```

### Notifications
- `GET /api/notifications` - Liste des notifications
- `GET /api/notifications/unread-count` - Nombre non lues
- `PUT /api/notifications/{id}/read` - Marquer comme lue
- `PUT /api/notifications/read-all` - Marquer toutes comme lues

### Admin
- `POST /api/admin/seed-commerces` - Import CSV commerces Strasbourg

## Tests
- Tests backend: `/app/backend/tests/test_credit_system.py`, `/app/backend/tests/test_notifications_and_seed.py`
- Rapports: `/app/test_reports/iteration_3.json`
- Taux de succès: 100% (37/37 tests passés)

## Données de test
- 304 commerces Strasbourg importés du CSV
- Exemple connexion: phone `0388151001`, password `2ngrEl` (Claire's)

---

## Session 23 février 2026 - Résolution Bloqueur Preview & Système QR Code

### ✅ Bug Critique Carte - RÉSOLU
- **Problème**: La carte disparaissait sur le web lors de la sélection d'une ville dans l'autocomplétion
- **Cause**: Le composant `WebMap` était remonté à chaque changement d'état, détruisant l'iframe Leaflet
- **Solution**: Architecture découplée avec iframe stable et communication par `postMessage`
  - Créé `WebMap.web.tsx` pour la version web
  - Déplacé les composants dans `_components` pour éviter les conflits avec Expo Router
  - Les mises à jour (marqueurs, centre) sont faites via messages, pas re-rendu

### ✅ Système QR Code Universel - IMPLÉMENTÉ
- **QR Code Universel**: Un seul QR code pour tous les commerces
- **Code Journalier à 4 caractères**: Chaque commerce a un code unique qui change automatiquement chaque jour à minuit
- **Flux de validation**:
  1. L'utilisateur scanne le QR code universel
  2. Entre le code à 4 caractères affiché dans le commerce
  3. La visite est validée et la récompense créditée

### ✅ Corrections Backend
- Corrigé l'erreur `user_criteria` dans `/api/visits/validate`
- Ajouté une récompense minimum (0.08€) pour les visites simples sans critères

### Fichiers modifiés/créés
- `/app/frontend/app/_components/WebMap.web.tsx` - Nouveau composant carte web stable
- `/app/frontend/app/_components/WebMap.tsx` - Version native (placeholder)
- `/app/frontend/app/(tabs)/map.tsx` - Import mis à jour
- `/app/backend/server.py` - Correction validation visite

### Tests
- Rapport: `/app/test_reports/iteration_4.json`
- Backend: 100% (13/13 tests)
- Frontend: 100% vérifié visuellement

### Comptes de test
- **Utilisateur**: phone `0699887766`, password `test1234`
- **Commerce**: phone `0983609998`, password `R7K2M` (Boutique Singulière)
- Code journalier exemple: `VWD5`

### Prochaines étapes (P1)
- [ ] Implémenter les recherches sauvegardées
- [ ] Implémenter le flux de retrait (wallet > 20€)
- [ ] Refactoriser `map.tsx` (>1000 lignes → composants plus petits)
- [ ] Améliorer l'UX: afficher le nom de la ville sélectionnée dans le champ de recherche
