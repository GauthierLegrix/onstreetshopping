from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime, timedelta
from passlib.context import CryptContext
import jwt
import base64

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ.get('DB_NAME', 'onstreet_shopping')]

# Security
SECRET_KEY = os.environ.get('SECRET_KEY', 'onstreet-shopping-secret-key-2024')
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_DAYS = 30

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()

# Create the main app
app = FastAPI(title="On Street Shopping API")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# ==================== MODELS ====================

class UserCreate(BaseModel):
    phone: str
    first_name: str
    password: str

class UserLogin(BaseModel):
    phone: str
    password: str

class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    phone: str
    first_name: str
    wallet_balance: float = 0.0
    created_at: datetime = Field(default_factory=datetime.utcnow)

class UserResponse(BaseModel):
    id: str
    phone: str
    first_name: str
    wallet_balance: float
    created_at: datetime

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

class Shop(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    description: str
    categories: List[str]
    promos: List[str]
    address: str
    latitude: float
    longitude: float
    storefront_photo: Optional[str] = None  # base64
    interior_photo: Optional[str] = None  # base64
    reward_amount: float
    qr_code: str  # unique code for validation
    phone: Optional[str] = None
    email: Optional[str] = None
    opening_hours: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)

class Visit(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    shop_id: str
    shop_name: str
    reward_amount: float
    validated_at: datetime = Field(default_factory=datetime.utcnow)

class ValidateVisitRequest(BaseModel):
    qr_code: str

class Transaction(BaseModel):
    id: str
    type: str  # "visit_reward"
    amount: float
    description: str
    shop_name: Optional[str] = None
    created_at: datetime

# ==================== HELPER FUNCTIONS ====================

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)

def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(days=ACCESS_TOKEN_EXPIRE_DAYS)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> dict:
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Token invalide")
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expiré")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Token invalide")
    
    user = await db.users.find_one({"id": user_id})
    if user is None:
        raise HTTPException(status_code=401, detail="Utilisateur non trouvé")
    return user

# ==================== AUTH ENDPOINTS ====================

@api_router.post("/auth/register", response_model=TokenResponse)
async def register(user_data: UserCreate):
    # Check if phone already exists
    existing_user = await db.users.find_one({"phone": user_data.phone})
    if existing_user:
        raise HTTPException(status_code=400, detail="Ce numéro de téléphone est déjà utilisé")
    
    # Create new user
    user_dict = {
        "id": str(uuid.uuid4()),
        "phone": user_data.phone,
        "first_name": user_data.first_name,
        "password_hash": get_password_hash(user_data.password),
        "wallet_balance": 0.0,
        "created_at": datetime.utcnow()
    }
    
    await db.users.insert_one(user_dict)
    
    # Create token
    access_token = create_access_token(data={"sub": user_dict["id"]})
    
    return TokenResponse(
        access_token=access_token,
        user=UserResponse(
            id=user_dict["id"],
            phone=user_dict["phone"],
            first_name=user_dict["first_name"],
            wallet_balance=user_dict["wallet_balance"],
            created_at=user_dict["created_at"]
        )
    )

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(credentials: UserLogin):
    user = await db.users.find_one({"phone": credentials.phone})
    if not user:
        raise HTTPException(status_code=401, detail="Numéro de téléphone ou mot de passe incorrect")
    
    if not verify_password(credentials.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Numéro de téléphone ou mot de passe incorrect")
    
    access_token = create_access_token(data={"sub": user["id"]})
    
    return TokenResponse(
        access_token=access_token,
        user=UserResponse(
            id=user["id"],
            phone=user["phone"],
            first_name=user["first_name"],
            wallet_balance=user["wallet_balance"],
            created_at=user["created_at"]
        )
    )

@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(current_user: dict = Depends(get_current_user)):
    return UserResponse(
        id=current_user["id"],
        phone=current_user["phone"],
        first_name=current_user["first_name"],
        wallet_balance=current_user["wallet_balance"],
        created_at=current_user["created_at"]
    )

# ==================== SHOP ENDPOINTS ====================

@api_router.get("/shops", response_model=List[Shop])
async def get_shops():
    shops = await db.shops.find().to_list(1000)
    return [Shop(**shop) for shop in shops]

@api_router.get("/shops/{shop_id}", response_model=Shop)
async def get_shop(shop_id: str):
    shop = await db.shops.find_one({"id": shop_id})
    if not shop:
        raise HTTPException(status_code=404, detail="Commerce non trouvé")
    return Shop(**shop)

# ==================== VISIT ENDPOINTS ====================

@api_router.post("/visits/validate", response_model=Visit)
async def validate_visit(request: ValidateVisitRequest, current_user: dict = Depends(get_current_user)):
    # Find shop by QR code
    shop = await db.shops.find_one({"qr_code": request.qr_code})
    if not shop:
        raise HTTPException(status_code=404, detail="QR Code invalide - Commerce non trouvé")
    
    # Check if user already visited today
    today_start = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    existing_visit = await db.visits.find_one({
        "user_id": current_user["id"],
        "shop_id": shop["id"],
        "validated_at": {"$gte": today_start}
    })
    
    if existing_visit:
        raise HTTPException(status_code=400, detail="Vous avez déjà validé votre visite dans ce commerce aujourd'hui")
    
    # Create visit
    visit = Visit(
        user_id=current_user["id"],
        shop_id=shop["id"],
        shop_name=shop["name"],
        reward_amount=shop["reward_amount"]
    )
    
    await db.visits.insert_one(visit.dict())
    
    # Update user wallet
    new_balance = current_user["wallet_balance"] + shop["reward_amount"]
    await db.users.update_one(
        {"id": current_user["id"]},
        {"$set": {"wallet_balance": new_balance}}
    )
    
    logger.info(f"Visit validated: user {current_user['id']} at shop {shop['name']}, reward: {shop['reward_amount']}€")
    
    return visit

@api_router.get("/visits/history", response_model=List[Visit])
async def get_visit_history(current_user: dict = Depends(get_current_user)):
    visits = await db.visits.find({"user_id": current_user["id"]}).sort("validated_at", -1).to_list(1000)
    return [Visit(**visit) for visit in visits]

# ==================== WALLET ENDPOINTS ====================

@api_router.get("/wallet/balance")
async def get_wallet_balance(current_user: dict = Depends(get_current_user)):
    return {"balance": current_user["wallet_balance"]}

@api_router.get("/wallet/transactions", response_model=List[Transaction])
async def get_wallet_transactions(current_user: dict = Depends(get_current_user)):
    visits = await db.visits.find({"user_id": current_user["id"]}).sort("validated_at", -1).to_list(1000)
    
    transactions = []
    for visit in visits:
        transactions.append(Transaction(
            id=visit["id"],
            type="visit_reward",
            amount=visit["reward_amount"],
            description=f"Visite chez {visit['shop_name']}",
            shop_name=visit["shop_name"],
            created_at=visit["validated_at"]
        ))
    
    return transactions

# ==================== SEED DATA ENDPOINT ====================

@api_router.post("/seed")
async def seed_data():
    """Seed the database with demo shops in Paris"""
    
    # Check if already seeded
    existing_shops = await db.shops.count_documents({})
    if existing_shops > 0:
        return {"message": "Données déjà initialisées", "shops_count": existing_shops}
    
    demo_shops = [
        {
            "id": str(uuid.uuid4()),
            "name": "Boulangerie Le Pain Doré",
            "description": "Artisan boulanger depuis 1952. Pain au levain, croissants pur beurre et pâtisseries maison.",
            "categories": ["Boulangerie", "Pâtisserie", "Viennoiseries"],
            "promos": ["10% sur les pains spéciaux pour les clients On Street", "Café offert pour tout achat > 5€"],
            "address": "15 Rue de Rivoli, 75001 Paris",
            "latitude": 48.8566,
            "longitude": 2.3522,
            "reward_amount": 0.15,
            "qr_code": "PAINORE001",
            "phone": "01 42 33 44 55",
            "email": "contact@paindore.fr",
            "opening_hours": "6h30-20h, Fermé dimanche",
            "created_at": datetime.utcnow()
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Café Le Petit Parisien",
            "description": "Café traditionnel parisien. Terrasse ensoleillée, café de spécialité et petite restauration.",
            "categories": ["Café", "Restauration", "Bar"],
            "promos": ["Café à 1€ pour les nouveaux clients On Street", "Happy Hour 17h-19h -20%"],
            "address": "8 Place des Vosges, 75004 Paris",
            "latitude": 48.8554,
            "longitude": 2.3656,
            "reward_amount": 0.10,
            "qr_code": "PETITPAR002",
            "phone": "01 48 87 63 33",
            "email": "bonjour@petitparisien.fr",
            "opening_hours": "7h-23h, 7j/7",
            "created_at": datetime.utcnow()
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Librairie Mots & Pages",
            "description": "Librairie indépendante spécialisée en littérature française et internationale. Conseils personnalisés.",
            "categories": ["Librairie", "Culture", "Papeterie"],
            "promos": ["Marque-page artisanal offert", "5% sur votre premier achat"],
            "address": "23 Boulevard Saint-Germain, 75005 Paris",
            "latitude": 48.8495,
            "longitude": 2.3467,
            "reward_amount": 0.20,
            "qr_code": "MOTSPAGES003",
            "phone": "01 43 26 45 67",
            "email": "libraire@motsetpages.fr",
            "opening_hours": "10h-19h30, Fermé lundi",
            "created_at": datetime.utcnow()
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Fromagerie Le Bon Fromage",
            "description": "Affineur fromager depuis 3 générations. Plus de 150 variétés de fromages français.",
            "categories": ["Fromagerie", "Épicerie fine", "Vins"],
            "promos": ["Dégustation gratuite", "Plateau apéro -15% le vendredi"],
            "address": "42 Rue Montorgueil, 75002 Paris",
            "latitude": 48.8644,
            "longitude": 2.3471,
            "reward_amount": 0.12,
            "qr_code": "BONFROM004",
            "phone": "01 42 36 78 90",
            "email": "contact@lebonfromage.fr",
            "opening_hours": "9h-20h, Fermé dimanche après-midi",
            "created_at": datetime.utcnow()
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Fleuriste Les Fleurs de Paris",
            "description": "Créations florales sur mesure. Fleurs fraîches, plantes d'intérieur et compositions événementielles.",
            "categories": ["Fleuriste", "Décoration", "Cadeaux"],
            "promos": ["Rose offerte pour toute visite", "Livraison gratuite dans le 1er arrondissement"],
            "address": "5 Rue du Faubourg Saint-Honoré, 75008 Paris",
            "latitude": 48.8686,
            "longitude": 2.3185,
            "reward_amount": 0.08,
            "qr_code": "FLEURSPARIS005",
            "phone": "01 45 62 18 27",
            "email": "bouquets@fleursdeparis.fr",
            "opening_hours": "8h-19h, Dimanche 9h-13h",
            "created_at": datetime.utcnow()
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Épicerie Bio Terre Verte",
            "description": "Produits biologiques et locaux. Fruits, légumes, épicerie sèche et produits d'hygiène naturels.",
            "categories": ["Bio", "Épicerie", "Fruits et Légumes"],
            "promos": ["Sac réutilisable offert", "10% sur les fruits et légumes le mercredi"],
            "address": "18 Rue des Martyrs, 75009 Paris",
            "latitude": 48.8789,
            "longitude": 2.3394,
            "reward_amount": 0.10,
            "qr_code": "TERREVERTE006",
            "phone": "01 48 74 52 63",
            "email": "info@terreverte-bio.fr",
            "opening_hours": "8h30-20h, 7j/7",
            "created_at": datetime.utcnow()
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Boutique Mode Chic Parisien",
            "description": "Prêt-à-porter femme et homme. Marques françaises et créateurs indépendants.",
            "categories": ["Mode", "Vêtements", "Accessoires"],
            "promos": ["-20% sur la nouvelle collection pour les clients On Street", "Retouches offertes"],
            "address": "67 Avenue des Champs-Élysées, 75008 Paris",
            "latitude": 48.8708,
            "longitude": 2.3045,
            "reward_amount": 0.25,
            "qr_code": "CHICPARIS007",
            "phone": "01 53 75 42 10",
            "email": "style@chicparisien.fr",
            "opening_hours": "10h-20h, Dimanche 11h-19h",
            "created_at": datetime.utcnow()
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Chocolaterie Cacao Royal",
            "description": "Maître chocolatier. Chocolats fins, bonbons pralinés et créations saisonnières.",
            "categories": ["Chocolaterie", "Confiserie", "Cadeaux"],
            "promos": ["Chocolat découverte offert", "Boîte cadeau -10% pour les clients fidèles"],
            "address": "31 Rue du Bac, 75007 Paris",
            "latitude": 48.8556,
            "longitude": 2.3258,
            "reward_amount": 0.15,
            "qr_code": "CACAOROYAL008",
            "phone": "01 45 48 75 31",
            "email": "gourmand@cacaoroyal.fr",
            "opening_hours": "10h-19h, Fermé lundi",
            "created_at": datetime.utcnow()
        }
    ]
    
    await db.shops.insert_many(demo_shops)
    
    return {"message": "Données de démonstration créées", "shops_count": len(demo_shops)}

# ==================== HEALTH CHECK ====================

@api_router.get("/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.utcnow().isoformat()}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
