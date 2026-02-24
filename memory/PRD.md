# On Street Shopping - Product Requirements Document (Détaillé)

## 1. Vue d'ensemble

### 1.1 Description du projet
**On Street Shopping** est une application mobile qui connecte les piétons aux commerces partenaires. Les utilisateurs découvrent des boutiques via une carte interactive, les visitent physiquement, et reçoivent une récompense monétaire en validant leur visite avec un code unique.

### 1.2 Objectif business
- Générer du trafic qualifié vers les commerces physiques
- Récompenser les visiteurs pour leurs déplacements
- Créer un écosystème gagnant-gagnant entre commerces et consommateurs

### 1.3 URL de l'application
- **Preview**: https://daily-code-map.preview.emergentagent.com/
- **API Backend**: https://daily-code-map.preview.emergentagent.com/api/

---

## 2. Types d'utilisateurs

### 2.1 Particuliers (Visiteurs)
| Attribut | Description |
|----------|-------------|
| Inscription | Téléphone + mot de passe |
| Objectif | Trouver des commerces, valider des visites, gagner de l'argent |
| Données stockées | phone, password_hash, first_name, last_name, wallet_balance, address, iban, bic, lydia_id, id_card_front, id_card_back |

### 2.2 Commerces (Business)
| Attribut | Description |
|----------|-------------|
| Inscription | Téléphone + mot de passe + nom du commerce |
| Objectif | Attirer des visiteurs qualifiés, gérer leur crédit |
| Données stockées | Toutes les infos boutique + credit_balance + daily_code |

---

## 3. Fonctionnalités Détaillées

### 3.1 Pour les Visiteurs

#### 3.1.1 Authentification
- **Inscription**: Téléphone, mot de passe, prénom, nom
- **Connexion**: Téléphone + mot de passe
- **Session**: JWT token (expiration 24h)

#### 3.1.2 Carte Interactive
- **Technologie Web**: Leaflet.js dans une iframe
- **Technologie Native**: react-native-maps
- **Fonctionnalités**:
  - Centrage sur géolocalisation utilisateur
  - Marqueurs bleus pour chaque commerce
  - Popup avec nom, catégorie, bouton "Voir la boutique"
  - Recherche de ville avec autocomplétion (OpenStreetMap Nominatim)

#### 3.1.3 Recherche et Filtres
- **Barre de recherche**: Recherche de ville avec suggestions
- **Modal Critères**: 11 catégories de filtres
- **Recherche vocale**: Transcription via OpenAI Whisper

#### 3.1.4 Validation de Visite
- **Étape 1**: Scanner le QR code universel (optionnel sur web)
- **Étape 2**: Entrer le code à 4 caractères du commerce
- **Étape 3**: Recevoir la récompense (min 0.08€)

#### 3.1.5 Portefeuille
- **Solde**: Affiché en temps réel
- **Historique**: Liste des visites validées
- **Retrait**: Minimum 20€, vers IBAN ou Lydia

#### 3.1.6 Profil
- Informations personnelles
- IBAN / BIC pour les retraits
- ID Lydia (optionnel)
- Pièce d'identité (recto/verso)

### 3.2 Pour les Commerces

#### 3.2.1 Dashboard
- **Statistiques**: Visiteurs aujourd'hui, total visites, crédit disponible
- **Actions rapides**: QR Code du jour, Recharger crédit, Configurer boutique
- **Alerte**: Notification si crédit < 10€

#### 3.2.2 Configuration Boutique
- Nom, description, adresse
- Photo de vitrine (upload)
- Coordonnées GPS (latitude/longitude)
- Horaires d'ouverture
- **Critères de ciblage** (11 catégories)

#### 3.2.3 Système de Crédit
- **Recharge minimum**: 50€
- **Paiement**: Stripe Checkout
- **Débit automatique**: À chaque visite validée

#### 3.2.4 Code Journalier
- **Format**: 4 caractères alphanumériques (ex: VWD5)
- **Génération**: Automatique, basée sur shop_id + date
- **Renouvellement**: Chaque jour à minuit UTC
- **Affichage**: Grande police, facile à lire pour les visiteurs

---

## 4. Business Model - Système de Crédit

### 4.1 Principe général
```
Prix visite = Score × Coefficient
Visiteur reçoit = Prix × 80%
Plateforme garde = Prix × 20%
```

### 4.2 Score d'intention (sur 100 points)

| Critère | Points Max | Calcul |
|---------|------------|--------|
| Produit | 30 | Matching sémantique entre recherche et produits du commerce |
| Catégorie | 20 | Match exact = 20pts, sous-catégorie = 15pts, univers = 10pts |
| Budget | 15 | Compatibilité entre budget déclaré et gamme de prix |
| Événement | 10 | Match événement (Noël, Mariage, etc.) |
| Marque | 8 | Match marque exacte = 8pts, concurrente = 4pts |
| Taille | 7 | Match taille précise |
| Météo | 5 | Pertinence météo actuelle |
| Comportement | 3 | Type de visiteur (pressé, flâneur, etc.) |
| Âge | 1 | Compatibilité tranche d'âge |
| Genre | 1 | Compatibilité genre produit |

### 4.3 Coefficients par catégorie de commerce

| Catégorie | Coefficient | Exemple (score 50) |
|-----------|-------------|-------------------|
| Prêt-à-porter | 0.01 | 0.50€ |
| Chaussures | 0.012 | 0.60€ |
| Accessoires | 0.008 | 0.40€ |
| Bijouterie / Joaillerie | 0.03 | 1.50€ |
| Horlogerie | 0.025 | 1.25€ |
| Maroquinerie | 0.015 | 0.75€ |
| Cosmétiques / Parfumerie | 0.012 | 0.60€ |
| Optique | 0.02 | 1.00€ |
| Électronique | 0.015 | 0.75€ |
| Mobilier / Décoration | 0.02 | 1.00€ |
| Sport | 0.012 | 0.60€ |
| Alimentation spécialisée | 0.008 | 0.40€ |
| Librairie / Papeterie | 0.006 | 0.30€ |
| Fleuriste | 0.01 | 0.50€ |
| Agence immobilière | 0.06 | 3.00€ |
| Agence de voyage | 0.04 | 2.00€ |
| Services (coiffeur, etc.) | 0.015 | 0.75€ |
| Galerie d'art | 0.025 | 1.25€ |
| Antiquités | 0.03 | 1.50€ |

### 4.4 Récompense minimum
- **Score minimum effectif**: 10 (même si score réel = 0)
- **Récompense minimum garantie**: ~0.08€ par visite

### 4.5 Exemple de calcul complet

```
Contexte:
- Visiteur cherche: "robe noire pour mariage"
- Budget: 100-300€
- Taille: M
- Événement: Mariage

Commerce: "Boutique Élégance" (Prêt-à-porter femme)
- Produits: robes, jupes, chemisiers
- Catégories: Mode femme
- Événements: Mariage, Soirée
- Tailles: S, M, L
- Budgets: 50-100€, 100-300€

Calcul du score:
- Produit "robe": 25/30 (match sémantique fort)
- Catégorie "Mode femme": 20/20 (match exact)
- Budget 100-300€: 15/15 (match exact)
- Événement Mariage: 10/10 (match exact)
- Taille M: 7/7 (match exact)
- TOTAL: 77/100

Calcul du prix:
- Coefficient prêt-à-porter: 0.01
- Prix = 77 × 0.01 = 0.77€

Répartition:
- Commerçant paie: 0.77€ (débité du crédit)
- Visiteur reçoit: 0.62€ (80%)
- Plateforme: 0.15€ (20%)
```

---

## 5. Critères de Filtrage (Détail complet)

### 5.1 Produit (champ libre)
Recherche textuelle libre permettant de décrire ce que l'on cherche.
- Exemples: "robe noire", "chaussures de running", "montre automatique"

### 5.2 Catégories

**Mode & Accessoires:**
- Mode femme, Mode homme, Mode enfant
- Chaussures, Maroquinerie, Bijoux, Montres
- Lingerie, Maillots de bain

**Maison & Déco:**
- Mobilier, Décoration, Literie
- Arts de la table, Électroménager

**High-Tech:**
- Smartphones, Ordinateurs, Photo/Vidéo
- Audio, Gaming, Objets connectés

**Beauté & Bien-être:**
- Parfumerie, Cosmétiques, Soins
- Coiffure, Institut de beauté

**Loisirs:**
- Sport, Librairie, Musique
- Jouets, Voyage

**Alimentation:**
- Épicerie fine, Cave à vin, Chocolaterie
- Boulangerie, Traiteur

### 5.3 Budget

| Tranche | Description |
|---------|-------------|
| < 20€ | Petits achats, accessoires |
| 20–50€ | Achats courants |
| 50–100€ | Achats moyens |
| 100–300€ | Achats importants |
| 300–1000€ | Achats premium |
| > 1000€ | Luxe, gros achats |

### 5.4 Événements / Occasions

| Événement | Période typique |
|-----------|-----------------|
| Noël | Décembre |
| Saint-Valentin | Février |
| Fête des mères | Mai |
| Fête des pères | Juin |
| Rentrée scolaire | Août-Septembre |
| Soldes d'hiver | Janvier |
| Soldes d'été | Juin-Juillet |
| Mariage | Toute l'année |
| Anniversaire | Toute l'année |
| Naissance | Toute l'année |
| Baptême | Toute l'année |
| Cadeau dernière minute | Toute l'année |
| Besoin immédiat | Toute l'année |

### 5.5 Marque (champ libre)
Recherche de marques spécifiques.
- Exemples: "Nike", "Louis Vuitton", "Apple", "Zara"

### 5.6 Tailles

**Vêtements standards:**
XXS, XS, S, M, L, XL, XXL, 3XL+

**Tailles numériques EU:**
32, 34, 36, 38, 40, 42, 44, 46, 48+

**Tour de taille (pantalons):**
W28, W29, W30, W31, W32, W33, W34, W36, W38+

**Bonnets (lingerie):**
85A, 85B, 85C, 90A, 90B, 90C, 95A, 95B, 95C

**Pointures:**
35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46+

### 5.7 Distance

| Distance | Temps de marche | Usage |
|----------|-----------------|-------|
| 0–50m | ~1 min | Immédiat |
| 50–150m | ~3 min | Très proche |
| 150–300m | ~6 min | Proche |
| 300–500m | ~10 min | Accessible |

### 5.8 Comportement

| Type | Description |
|------|-------------|
| Touriste | Découvre la ville |
| Habitué | Connaît le quartier |
| Première fois | Nouvelle visite |
| Pressé | Peu de temps |
| Flâneur | Prend son temps |
| En pause déjeuner | Créneau limité |

### 5.9 Météo

| Condition | Impact |
|-----------|--------|
| Pluie | Recherche d'abri, parapluies |
| Froid | Vêtements chauds |
| Canicule | Climatisation, boissons |
| Vent | Accessoires coupe-vent |
| Soleil | Lunettes, crème solaire |
| Neige | Équipement hiver |

### 5.10 Âge

**Bébés/Enfants:**
0–12 mois, 1-2 ans, 3-5 ans, 6-8 ans, 9-11 ans

**Adolescents:**
12-14 ans, 15-17 ans

**Adultes:**
18–24 ans, 25–34 ans, 35–44 ans, 45–54 ans, 55–64 ans, 65+ ans

### 5.11 Genre

- Femme
- Homme
- Non genré / Unisexe
- Mixte

---

## 6. Architecture Technique

### 6.1 Stack Frontend

| Technologie | Version | Usage |
|-------------|---------|-------|
| React Native | 0.76.9 | Framework mobile |
| Expo | SDK 52 | Plateforme de développement |
| Expo Router | 4.0.17 | Navigation |
| Zustand | 5.0.3 | State management |
| Leaflet | 1.9.4 | Carte web (iframe) |
| react-native-maps | 1.27.1 | Carte native |
| expo-image-picker | 16.0.6 | Upload photos |
| expo-camera | 16.0.13 | Scanner QR |
| expo-location | 18.0.7 | Géolocalisation |

### 6.2 Stack Backend

| Technologie | Version | Usage |
|-------------|---------|-------|
| Python | 3.11 | Langage |
| FastAPI | 0.115.11 | Framework API |
| Pydantic | 2.x | Validation données |
| Motor | 3.x | Driver MongoDB async |
| Passlib | 1.7.4 | Hashing mots de passe |
| PyJWT | 2.x | Tokens JWT |
| emergentintegrations | - | OpenAI, Stripe |

### 6.3 Base de données

| Technologie | Usage |
|-------------|-------|
| MongoDB | Base de données principale |
| Collections | users, shops, visits, notifications, withdrawals |

### 6.4 Intégrations tierces

| Service | Usage | Clé requise |
|---------|-------|-------------|
| OpenAI Whisper | Transcription vocale | Emergent LLM Key |
| OpenAI GPT-4o-mini | Extraction critères | Emergent LLM Key |
| Stripe | Paiements | Clé test fournie |
| OpenStreetMap Nominatim | Géocodage | Aucune |

### 6.5 Structure des fichiers

```
/app
├── backend/
│   ├── server.py              # API FastAPI principale (~1600 lignes)
│   ├── requirements.txt       # Dépendances Python
│   ├── .env                   # Variables d'environnement
│   ├── uploads/               # Photos uploadées
│   └── tests/
│       ├── test_credit_system.py
│       ├── test_notifications_and_seed.py
│       └── test_visit_validation.py
│
├── frontend/
│   ├── app/
│   │   ├── (auth)/            # Pages authentification
│   │   │   ├── login.tsx
│   │   │   └── register.tsx
│   │   ├── (tabs)/            # Navigation principale
│   │   │   ├── map.tsx        # Carte (~1100 lignes)
│   │   │   ├── scan.tsx       # Scanner/Validation visite
│   │   │   ├── wallet.tsx     # Portefeuille
│   │   │   └── profile.tsx    # Profil utilisateur
│   │   ├── (business)/        # Pages commerçant
│   │   │   ├── dashboard.tsx
│   │   │   ├── qr-code.tsx    # Code journalier
│   │   │   └── config.tsx     # Configuration boutique
│   │   ├── _components/       # Composants partagés
│   │   │   ├── WebMap.tsx     # Version native (placeholder)
│   │   │   ├── WebMap.web.tsx # Version web (Leaflet iframe)
│   │   │   └── NativeWebView.tsx
│   │   ├── shop/
│   │   │   └── [id].tsx       # Détail commerce
│   │   ├── _layout.tsx        # Layout racine
│   │   └── index.tsx          # Page d'accueil
│   ├── store/
│   │   └── useStore.ts        # Store Zustand
│   ├── package.json
│   ├── metro.config.js
│   └── .env
│
├── memory/
│   └── PRD.md                 # Ce document
│
└── test_reports/
    └── iteration_4.json       # Dernier rapport de tests
```

---

## 7. API Endpoints (Détail complet)

### 7.1 Authentification

#### POST /api/auth/register
Inscription d'un nouvel utilisateur.

**Body:**
```json
{
  "phone": "0612345678",
  "password": "monMotDePasse",
  "first_name": "Jean",
  "last_name": "Dupont",
  "user_type": "individual" | "business",
  "business_name": "Ma Boutique" // Si business
}
```

**Réponse:**
```json
{
  "access_token": "eyJ...",
  "token_type": "bearer",
  "user": { ... }
}
```

#### POST /api/auth/login
Connexion utilisateur.

**Body:**
```json
{
  "phone": "0612345678",
  "password": "monMotDePasse"
}
```

#### GET /api/auth/me
Récupérer le profil de l'utilisateur connecté.

**Headers:** `Authorization: Bearer {token}`

### 7.2 Commerces

#### GET /api/shops
Liste des commerces avec crédit > 0.

**Réponse:**
```json
[
  {
    "id": "uuid",
    "name": "Boutique Singulière",
    "description": "Mode femme tendance",
    "address": "12 rue des Halles, 67000 Strasbourg",
    "latitude": 48.5839,
    "longitude": 7.7455,
    "categories": ["Mode femme"],
    "storefront_photo": "/api/uploads/photo.jpg",
    "daily_code": "VWD5",
    "credit_balance": 45.50
  }
]
```

#### GET /api/shops/{id}
Détail d'un commerce.

#### GET /api/business/my-shop
Mon commerce (authentifié).

#### PUT /api/business/my-shop
Mise à jour de mon commerce.

**Body:**
```json
{
  "name": "Nouveau nom",
  "description": "Nouvelle description",
  "categories": ["Mode femme", "Accessoires"],
  "products": ["robes", "jupes"],
  "budgets": ["50-100€", "100-300€"],
  "events": ["Mariage", "Soirée"],
  "brands": ["Zara", "H&M"],
  "sizes": ["S", "M", "L"],
  "genders": ["Femme"],
  "ages": ["25-34 ans", "35-44 ans"],
  "weather": [],
  "behavioral": [],
  "latitude": 48.5839,
  "longitude": 7.7455
}
```

#### POST /api/business/upload-photo
Upload photo de vitrine.

**Body:** `multipart/form-data` avec champ `file`

#### POST /api/business/generate-qr
Récupérer le code journalier.

**Réponse:**
```json
{
  "daily_code": "VWD5",
  "valid_until": "2026-02-24T00:00:00Z",
  "shop_name": "Boutique Singulière"
}
```

### 7.3 Visites

#### POST /api/visits/validate
Valider une visite avec le code journalier.

**Body:**
```json
{
  "daily_code": "VWD5"
}
```

**Réponse:**
```json
{
  "id": "uuid",
  "shop_name": "Boutique Singulière",
  "reward_amount": 0.08,
  "merchant_cost": 0.10,
  "score": 10,
  "score_breakdown": {},
  "coefficient": 0.01,
  "reward_type": "Visiteur Lambda",
  "is_purchase": false,
  "new_balance": 5.58
}
```

**Erreurs possibles:**
- `400`: Code invalide ou expiré
- `400`: Commerce sans crédit
- `400`: Déjà validé aujourd'hui
- `403`: Les commerces ne peuvent pas valider

#### GET /api/visits/history
Historique des visites de l'utilisateur.

### 7.4 Portefeuille

#### GET /api/wallet/balance
Solde du portefeuille.

**Réponse:**
```json
{
  "balance": 15.42,
  "pending_withdrawals": 0,
  "total_earned": 45.80
}
```

#### POST /api/wallet/withdraw
Demander un retrait.

**Body:**
```json
{
  "amount": 20.00,
  "method": "iban" | "lydia"
}
```

### 7.5 Paiements (Commerce)

#### POST /api/business/recharge-credit
Créer une session Stripe pour recharger le crédit.

**Body:**
```json
{
  "amount": 50
}
```

**Réponse:**
```json
{
  "checkout_url": "https://checkout.stripe.com/...",
  "session_id": "cs_..."
}
```

#### GET /api/business/payment-status/{session_id}
Vérifier le statut d'un paiement.

#### POST /api/webhook/stripe
Webhook Stripe (appelé automatiquement).

### 7.6 Recherche vocale

#### POST /api/voice/analyze
Transcrire un enregistrement vocal.

**Body:** `multipart/form-data` avec champ `audio`

**Réponse:**
```json
{
  "transcription": "Je cherche une robe noire pour un mariage"
}
```

### 7.7 Notifications

#### GET /api/notifications
Liste des notifications.

#### GET /api/notifications/unread-count
Nombre de notifications non lues.

#### PUT /api/notifications/{id}/read
Marquer une notification comme lue.

#### PUT /api/notifications/read-all
Marquer toutes les notifications comme lues.

### 7.8 QR Code Universel

#### GET /api/universal-qr
Récupérer le contenu du QR code universel.

**Réponse:**
```json
{
  "qr_content": "ONSTREET-VISIT",
  "instructions": "Scannez ce QR code puis entrez le code à 4 caractères du commerce"
}
```

---

## 8. Modèles de données MongoDB

### 8.1 Collection `users`

```json
{
  "_id": "ObjectId",
  "id": "uuid",
  "phone": "0612345678",
  "password_hash": "bcrypt_hash",
  "first_name": "Jean",
  "last_name": "Dupont",
  "user_type": "individual" | "business",
  "wallet_balance": 15.42,
  "address": "12 rue de la Paix, 75001 Paris",
  "iban": "FR76...",
  "bic": "BNPAFRPP",
  "lydia_id": "",
  "id_card_front": "/api/uploads/id_front.jpg",
  "id_card_back": "/api/uploads/id_back.jpg",
  "created_at": "2026-02-20T10:30:00Z"
}
```

### 8.2 Collection `shops`

```json
{
  "_id": "ObjectId",
  "id": "uuid",
  "owner_id": "uuid",
  "name": "Boutique Singulière",
  "description": "Mode femme tendance et accessoires",
  "storefront_photo": "/api/uploads/boutique.jpg",
  "address": "12 rue des Halles, 67000 Strasbourg",
  "latitude": 48.5839,
  "longitude": 7.7455,
  "phone": "0388123456",
  
  "credit_balance": 45.50,
  "daily_code": "VWD5",
  "daily_code_timestamp": "2026-02-23T00:00:00Z",
  
  "categories": ["Mode femme", "Accessoires"],
  "products": ["robes", "jupes", "sacs"],
  "budgets": ["50-100€", "100-300€"],
  "events": ["Mariage", "Soirée", "Anniversaire"],
  "brands": ["Zara", "Mango", "Sandro"],
  "sizes": ["XS", "S", "M", "L", "XL"],
  "genders": ["Femme"],
  "ages": ["18-24 ans", "25-34 ans", "35-44 ans"],
  "weather": [],
  "behavioral": ["Flâneur", "Touriste"],
  "distances": ["0-150m", "150-300m"],
  
  "opening_hours": {
    "monday": { "open": "10:00", "close": "19:00" },
    "tuesday": { "open": "10:00", "close": "19:00" },
    "sunday": null
  },
  
  "is_configured": true,
  "used_promo_codes": ["STREETGIFT"],
  "today_visitors": 5,
  "today_date": "2026-02-23",
  "daily_visitor_limit": 0,
  
  "created_at": "2026-02-15T14:00:00Z"
}
```

### 8.3 Collection `visits`

```json
{
  "_id": "ObjectId",
  "id": "uuid",
  "user_id": "uuid",
  "shop_id": "uuid",
  "shop_name": "Boutique Singulière",
  "reward_amount": 0.08,
  "merchant_cost": 0.10,
  "score": 10,
  "score_breakdown": {
    "minimum_applied": true
  },
  "coefficient": 0.01,
  "is_purchase": false,
  "validated_at": "2026-02-23T15:30:00Z"
}
```

### 8.4 Collection `notifications`

```json
{
  "_id": "ObjectId",
  "id": "uuid",
  "user_id": "uuid",
  "type": "low_credit" | "visit_received" | "withdrawal_processed",
  "title": "Crédit faible",
  "message": "Votre crédit est inférieur à 10€. Rechargez pour continuer à recevoir des visiteurs.",
  "data": {
    "credit_balance": 9.50
  },
  "read": false,
  "created_at": "2026-02-23T14:00:00Z"
}
```

### 8.5 Collection `withdrawals`

```json
{
  "_id": "ObjectId",
  "id": "uuid",
  "user_id": "uuid",
  "amount": 20.00,
  "method": "iban",
  "status": "pending" | "processing" | "completed" | "failed",
  "iban": "FR76...",
  "created_at": "2026-02-23T16:00:00Z",
  "processed_at": null
}
```

---

## 9. Système de Code Journalier

### 9.1 Génération du code

```python
def generate_daily_code(shop_id: str, date: datetime = None) -> str:
    if date is None:
        date = datetime.utcnow()
    
    date_str = date.strftime("%Y-%m-%d")
    seed_string = f"{shop_id}-{date_str}-onstreet-secret"
    
    hash_obj = hashlib.sha256(seed_string.encode())
    hash_hex = hash_obj.hexdigest()
    
    chars = string.ascii_uppercase + string.digits  # A-Z, 0-9
    code = ""
    for i in range(4):
        index = int(hash_hex[i*2:i*2+2], 16) % len(chars)
        code += chars[index]
    
    return code  # Ex: "VWD5"
```

### 9.2 Propriétés du code
- **Longueur**: 4 caractères exactement
- **Caractères**: A-Z majuscules + 0-9
- **Unicité**: Unique par commerce et par jour
- **Déterministe**: Même shop_id + même date = même code
- **Imprévisible**: Impossible à deviner sans connaître le secret

### 9.3 Flux de validation

```
1. Visiteur entre dans le commerce
2. Commerçant affiche son code journalier (ex: VWD5)
3. Visiteur ouvre l'app, va sur "Scanner"
4. Visiteur entre le code VWD5
5. Backend vérifie:
   - Code correspond à un commerce actif
   - Commerce a du crédit
   - Visiteur n'a pas déjà validé aujourd'hui
6. Si OK: crédit débité, récompense créditée
7. Confirmation affichée à l'utilisateur
```

---

## 10. Tests et Qualité

### 10.1 Tests Backend

| Fichier | Tests | Couverture |
|---------|-------|------------|
| test_credit_system.py | 12 | Système de crédit, scoring |
| test_notifications_and_seed.py | 12 | Notifications, import CSV |
| test_visit_validation.py | 13 | Validation visite, codes |

**Total: 37 tests, 100% de réussite**

### 10.2 Rapports de tests

- `/app/test_reports/iteration_3.json` - Tests crédit et notifications
- `/app/test_reports/iteration_4.json` - Tests validation et QR code

### 10.3 Comptes de test

| Type | Téléphone | Mot de passe | Notes |
|------|-----------|--------------|-------|
| Utilisateur | 0699887766 | test1234 | Compte de test principal |
| Commerce | 0983609998 | R7K2M | Boutique Singulière |
| Commerce | 0388151001 | 2ngrEl | Claire's (import CSV) |

---

## 11. État d'avancement

### 11.1 Fonctionnalités complètes ✅

- [x] Authentification (inscription, connexion, JWT)
- [x] Carte interactive (web + natif)
- [x] Recherche de ville avec autocomplétion
- [x] Filtres avancés (11 catégories)
- [x] Profil utilisateur enrichi
- [x] Configuration boutique complète
- [x] Système de crédit commerçant
- [x] Paiement Stripe (recharge crédit)
- [x] Validation de visite (code 4 caractères)
- [x] Calcul dynamique Score × Coefficient
- [x] Portefeuille avec historique
- [x] Notifications (solde faible)
- [x] Import CSV commerces (968 commerces)
- [x] Code promo STREETGIFT (+5€ visiteur, +10€ commerce)
- [x] Photo de vitrine (upload)

### 11.2 En cours / À faire 🔄

- [ ] **P1**: Recherches sauvegardées
- [ ] **P1**: Flux de retrait complet (>20€)
- [ ] **P2**: Refactoriser map.tsx (>1000 lignes)
- [ ] **P2**: UX ville sélectionnée dans champ recherche
- [ ] **P2**: UI notifications (badge, liste)
- [ ] **P3**: Intégration complète recherche vocale

### 11.2.1 Backlog Production (à faire avant mise en prod)

- [ ] **PROD**: Sécurisation des secrets
  - Retirer les valeurs par défaut des secrets critiques (SECRET_KEY)
  - Ajouter `.env` au `.gitignore`
  - Créer `.env.example` avec placeholders
  - Utiliser des secrets managés (Vercel/AWS Secrets Manager)
- [ ] **PROD**: Configurer HTTPS et CORS pour le domaine de production
- [ ] **PROD**: Configurer une base MongoDB de production (Atlas)
- [ ] **PROD**: Mettre les clés Stripe en mode live

### 11.3 Bugs connus résolus

| Bug | Date résolution | Solution |
|-----|-----------------|----------|
| Carte disparaît après sélection ville | 23/02/2026 | Architecture iframe stable |
| Erreur user_criteria validation | 23/02/2026 | Dictionnaire vide par défaut |
| Login commerces importés | 23/02/2026 | Support password + password_hash |
| Tunnel ngrok saturé | 23/02/2026 | Mode web Expo (pas de tunnel) |
| Coordonnées GPS non sauvegardées | 24/02/2026 | Priorisation frontend coords + fallback géocodage |
| is_configured toujours false | 24/02/2026 | Vérification nom + adresse + coordonnées |
| Commerces sans coordonnées sur la carte | 24/02/2026 | Endpoint admin/geocode-all + géocodage automatique |

---

## 12. Historique des sessions

### Session 21 février 2026
- Implémentation système de crédit
- Intégration Stripe
- Upload photos
- Notifications solde faible
- Import CSV commerces

### Session 23 février 2026 (matin)
- Résolution bloqueur ngrok → mode web Expo
- Correction erreur import.meta (metro.config.js)
- Tests fonctionnalités existantes

### Session 23 février 2026 (après-midi)
- **Bug critique carte résolu** (iframe stable)
- **Système QR code universel implémenté**
- Correction validation visite (user_criteria)
- Récompense minimum 0.08€
- Tests complets (13/13 backend, 100% frontend)

### Session 24 février 2026
- **Bug géocodage résolu**: Les coordonnées GPS du frontend sont maintenant correctement sauvegardées
- **Bug is_configured résolu**: Le flag est maintenant défini correctement (nom + adresse + coordonnées)
- **Affichage coordonnées GPS**: La fiche commerce affiche maintenant latitude/longitude avec feedback visuel
- **Mini-carte de prévisualisation ajoutée**: Les commerçants voient exactement où leur commerce apparaîtra sur la carte (iframe OpenStreetMap)
- **Endpoints admin ajoutés**:
  - `POST /api/admin/geocode-all` - Géocode en masse les commerces sans coordonnées
  - `POST /api/admin/fix-shop/{phone}` - Corrige un commerce spécifique
- **Géocodage en cours**: ~340/968 commerces géocodés (processus en background)

---

## 13. Informations de déploiement

### 13.1 Variables d'environnement

**Backend (.env):**
```
MONGO_URL=mongodb://localhost:27017
DB_NAME=on_street_shopping
JWT_SECRET=your-secret-key
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
OPENAI_API_KEY=emergent-llm-key
```

**Frontend (.env):**
```
REACT_APP_BACKEND_URL=https://daily-code-map.preview.emergentagent.com
EXPO_PUBLIC_BACKEND_URL=https://daily-code-map.preview.emergentagent.com
```

### 13.2 Commandes utiles

```bash
# Redémarrer le frontend
sudo supervisorctl restart expo

# Redémarrer le backend
sudo supervisorctl restart backend

# Voir les logs
tail -50 /var/log/supervisor/expo.out.log
tail -50 /var/log/supervisor/backend.err.log

# Tester l'API
curl https://daily-code-map.preview.emergentagent.com/api/health
```

---

*Document mis à jour le 23 février 2026*
