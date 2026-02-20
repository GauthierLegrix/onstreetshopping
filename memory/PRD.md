# On Street Shopping - Product Requirements Document

## Vue d'ensemble
Application mobile permettant aux piétons de trouver des commerces partenaires via une carte, de les visiter et de scanner un QR code pour recevoir une récompense monétaire.

## Types d'utilisateurs
- **Particuliers (Visiteurs)**: Recherchent des commerces, scannent des QR codes, reçoivent des récompenses
- **Commerces**: Configurent leur boutique, génèrent des QR codes, achètent des forfaits visiteurs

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
- Configuration de boutique
- Tags avec critères de ciblage
- Génération de QR codes (visite + achat)
- Achat de forfaits visiteurs via Stripe
- Statistiques

## Business Model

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
→ Commerçant paie: 0.82€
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

### Backend
- FastAPI
- MongoDB
- emergentintegrations (OpenAI, Stripe)

### Intégrations
- OpenAI Whisper (transcription vocale)
- OpenAI GPT-4o-mini (extraction de critères)
- Stripe (paiements)

## État d'avancement

### ✅ Implémenté (20 février 2026)
- [x] Inscription/Connexion (particuliers et commerces)
- [x] Carte interactive avec commerces
- [x] Page profil enrichie (IBAN, BIC, adresse, pièce d'identité)
- [x] Configuration boutique avec TOUS les critères
- [x] Endpoint recherche vocale `/api/voice/analyze`
- [x] Filtres avancés dans la modal (8 catégories)
- [x] Système de QR codes (visite + achat)
- [x] Paiements Stripe pour forfaits
- [x] Système de retrait (minimum 20€)

### 🔄 En cours / À tester
- [ ] Test complet de la recherche vocale sur mobile
- [ ] Test des filtres sur l'app mobile

### 📋 À faire (Backlog)
- [ ] UI recherches sauvegardées
- [ ] Tarification dynamique basée sur critères
- [ ] Notifications push

## Endpoints API Principaux
- `POST /api/auth/register` - Inscription
- `POST /api/auth/login` - Connexion
- `GET /api/shops` - Liste des commerces
- `POST /api/voice/analyze` - Analyse vocale
- `PUT /api/business/my-shop` - Mise à jour boutique
- `POST /api/visits/validate` - Validation visite
- `POST /api/wallet/withdraw` - Demande de retrait
- `POST /api/business/checkout` - Paiement Stripe

## Modèle Shop (MongoDB)
```json
{
  "id": "uuid",
  "owner_id": "uuid",
  "name": "string",
  "categories": ["string"],
  "events": ["string"],
  "genders": ["string"],
  "sizes": ["string"],
  "ages": ["string"],
  "budgets": ["string"],
  "weather": ["string"],
  "behavioral": ["string"],
  "brands": ["string"],
  "address": "string",
  "latitude": "float",
  "longitude": "float"
}
```
