from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, Request, UploadFile, File
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import json
import tempfile
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict
import uuid
from datetime import datetime, timedelta
from passlib.context import CryptContext
import jwt
import hashlib
import secrets
import httpx

# Import scoring configuration
from scoring_config import SCORING_CRITERIA, COMMERCE_COEFFICIENTS, DEFAULT_COEFFICIENT, VISITOR_REWARD_PERCENTAGE, get_coefficient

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

# Emergent LLM Key for OpenAI
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY', '')

# Stripe
STRIPE_API_KEY = os.environ.get('STRIPE_API_KEY', '')

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()

# ==================== DAILY CODE GENERATION ====================
import string
import random

# Universal QR Code - Same for ALL businesses
UNIVERSAL_QR_CODE = "ONSTREET-VISIT"

def generate_daily_code(shop_id: str, date: datetime = None) -> str:
    """Generate a unique 5-character daily code for a shop based on the date"""
    if date is None:
        date = datetime.utcnow()
    
    # Create a seed based on shop_id and date (YYYY-MM-DD)
    date_str = date.strftime("%Y-%m-%d")
    seed_string = f"{shop_id}-{date_str}-onstreet-secret"
    
    # Use hash to generate deterministic but unpredictable code
    hash_obj = hashlib.sha256(seed_string.encode())
    hash_hex = hash_obj.hexdigest()
    
    # Convert to alphanumeric (A-Z, 0-9) - 5 characters
    chars = string.ascii_uppercase + string.digits
    code = ""
    for i in range(5):
        # Use pairs of hex digits to select characters
        index = int(hash_hex[i*2:i*2+2], 16) % len(chars)
        code += chars[index]
    
    return code

def get_today_code(shop_id: str) -> str:
    """Get today's code for a shop"""
    return generate_daily_code(shop_id, datetime.utcnow())

# ==================== GEOCODING ====================
async def geocode_address(address: str) -> tuple[float, float] | None:
    """
    Geocode an address using OpenStreetMap Nominatim API.
    Returns (latitude, longitude) or None if not found.
    """
    if not address or len(address) < 5:
        return None
    
    try:
        async with httpx.AsyncClient() as client:
            response = await client.get(
                "https://nominatim.openstreetmap.org/search",
                params={
                    "q": address,
                    "format": "json",
                    "limit": 1,
                    "countrycodes": "fr"  # Limit to France
                },
                headers={
                    "User-Agent": "OnStreetShopping/1.0"
                },
                timeout=10.0
            )
            
            if response.status_code == 200:
                data = response.json()
                if data and len(data) > 0:
                    lat = float(data[0]["lat"])
                    lon = float(data[0]["lon"])
                    logging.info(f"Geocoded '{address}' -> ({lat}, {lon})")
                    return (lat, lon)
            
            logging.warning(f"Could not geocode address: {address}")
            return None
    except Exception as e:
        logging.error(f"Geocoding error for '{address}': {e}")
        return None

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

# ==================== VISITOR PACKAGES ====================
VISITOR_PACKAGES = {
    "100": {"visitors": 100, "price": 10.00},
    "200": {"visitors": 200, "price": 20.00},
    "300": {"visitors": 300, "price": 30.00},
    "400": {"visitors": 400, "price": 40.00},
    "500": {"visitors": 500, "price": 50.00},
    "600": {"visitors": 600, "price": 60.00},
    "700": {"visitors": 700, "price": 70.00},
    "800": {"visitors": 800, "price": 80.00},
    "900": {"visitors": 900, "price": 90.00},
    "1000": {"visitors": 1000, "price": 100.00},
}

# ==================== CATEGORY PRICING ====================
# Lambda = basic visit, 1_critere = 1 criterion match, 3_criteres = 3+ criteria match, Achat = purchase
CATEGORY_PRICING = {
    "Prêt-à-porter femme": {"lambda": 0.1, "one_criterion": 0.3, "three_criteria": 0.5, "purchase": 1.0},
    "Prêt-à-porter homme": {"lambda": 0.1, "one_criterion": 0.3, "three_criteria": 0.5, "purchase": 1.0},
    "Prêt-à-porter enfant": {"lambda": 0.1, "one_criterion": 0.3, "three_criteria": 0.5, "purchase": 1.0},
    "Chaussures": {"lambda": 0.12, "one_criterion": 0.35, "three_criteria": 0.6, "purchase": 1.2},
    "Maroquinerie": {"lambda": 0.15, "one_criterion": 0.4, "three_criteria": 0.7, "purchase": 1.5},
    "Bijouterie / Joaillerie": {"lambda": 0.25, "one_criterion": 0.7, "three_criteria": 1.2, "purchase": 3.0},
    "Horlogerie": {"lambda": 0.25, "one_criterion": 0.7, "three_criteria": 1.2, "purchase": 3.0},
    "Accessoires de mode": {"lambda": 0.1, "one_criterion": 0.3, "three_criteria": 0.5, "purchase": 1.0},
    "Lingerie": {"lambda": 0.12, "one_criterion": 0.35, "three_criteria": 0.6, "purchase": 1.2},
    "Friperie / Seconde main": {"lambda": 0.08, "one_criterion": 0.2, "three_criteria": 0.35, "purchase": 0.7},
    "Restaurant traditionnel": {"lambda": 0.12, "one_criterion": 0.3, "three_criteria": 0.5, "purchase": 1.0},
    "Restaurant gastronomique": {"lambda": 0.2, "one_criterion": 0.6, "three_criteria": 1.0, "purchase": 2.5},
    "Brasserie": {"lambda": 0.12, "one_criterion": 0.3, "three_criteria": 0.5, "purchase": 1.0},
    "Fast-food": {"lambda": 0.08, "one_criterion": 0.2, "three_criteria": 0.35, "purchase": 0.7},
    "Street food": {"lambda": 0.08, "one_criterion": 0.2, "three_criteria": 0.35, "purchase": 0.7},
    "Pizzeria": {"lambda": 0.1, "one_criterion": 0.25, "three_criteria": 0.45, "purchase": 0.9},
    "Restaurant asiatique": {"lambda": 0.1, "one_criterion": 0.25, "three_criteria": 0.45, "purchase": 0.9},
    "Restaurant italien": {"lambda": 0.12, "one_criterion": 0.3, "three_criteria": 0.5, "purchase": 1.0},
    "Restaurant végétarien / vegan": {"lambda": 0.12, "one_criterion": 0.3, "three_criteria": 0.5, "purchase": 1.0},
    "Boulangerie": {"lambda": 0.05, "one_criterion": 0.15, "three_criteria": 0.25, "purchase": 0.5},
    "Pâtisserie": {"lambda": 0.08, "one_criterion": 0.2, "three_criteria": 0.35, "purchase": 0.7},
    "Chocolaterie": {"lambda": 0.1, "one_criterion": 0.25, "three_criteria": 0.45, "purchase": 0.9},
    "Fromagerie": {"lambda": 0.08, "one_criterion": 0.2, "three_criteria": 0.35, "purchase": 0.7},
    "Boucherie / Charcuterie": {"lambda": 0.08, "one_criterion": 0.2, "three_criteria": 0.35, "purchase": 0.7},
    "Poissonnerie": {"lambda": 0.08, "one_criterion": 0.2, "three_criteria": 0.35, "purchase": 0.7},
    "Primeur": {"lambda": 0.05, "one_criterion": 0.15, "three_criteria": 0.25, "purchase": 0.5},
    "Épicerie fine": {"lambda": 0.12, "one_criterion": 0.3, "three_criteria": 0.5, "purchase": 1.0},
    "Supérette": {"lambda": 0.05, "one_criterion": 0.15, "three_criteria": 0.25, "purchase": 0.5},
    "Caviste": {"lambda": 0.12, "one_criterion": 0.3, "three_criteria": 0.5, "purchase": 1.2},
    "Salon de thé": {"lambda": 0.08, "one_criterion": 0.2, "three_criteria": 0.35, "purchase": 0.7},
    "Café / Bar": {"lambda": 0.08, "one_criterion": 0.2, "three_criteria": 0.35, "purchase": 0.7},
    "Coiffeur": {"lambda": 0.12, "one_criterion": 0.3, "three_criteria": 0.5, "purchase": 1.5},
    "Barbier": {"lambda": 0.1, "one_criterion": 0.25, "three_criteria": 0.45, "purchase": 1.2},
    "Institut de beauté": {"lambda": 0.15, "one_criterion": 0.4, "three_criteria": 0.7, "purchase": 2.0},
    "Onglerie": {"lambda": 0.1, "one_criterion": 0.25, "three_criteria": 0.45, "purchase": 1.2},
    "Spa": {"lambda": 0.2, "one_criterion": 0.6, "three_criteria": 1.0, "purchase": 3.0},
    "Parfumerie": {"lambda": 0.12, "one_criterion": 0.35, "three_criteria": 0.6, "purchase": 1.5},
    "Boutique cosmétique": {"lambda": 0.12, "one_criterion": 0.35, "three_criteria": 0.6, "purchase": 1.2},
    "Centre de massage": {"lambda": 0.15, "one_criterion": 0.4, "three_criteria": 0.7, "purchase": 2.0},
    "Esthétique médicale": {"lambda": 0.25, "one_criterion": 0.7, "three_criteria": 1.2, "purchase": 4.0},
    "Magasin de décoration": {"lambda": 0.12, "one_criterion": 0.35, "three_criteria": 0.6, "purchase": 1.2},
    "Mobilier": {"lambda": 0.2, "one_criterion": 0.6, "three_criteria": 1.0, "purchase": 3.0},
    "Literie": {"lambda": 0.2, "one_criterion": 0.6, "three_criteria": 1.0, "purchase": 3.0},
    "Arts de la table": {"lambda": 0.12, "one_criterion": 0.35, "three_criteria": 0.6, "purchase": 1.2},
    "Fleuriste": {"lambda": 0.08, "one_criterion": 0.2, "three_criteria": 0.35, "purchase": 0.7},
    "Jardinerie urbaine": {"lambda": 0.1, "one_criterion": 0.25, "three_criteria": 0.45, "purchase": 1.0},
    "Antiquaire": {"lambda": 0.2, "one_criterion": 0.6, "three_criteria": 1.0, "purchase": 3.0},
    "Brocante": {"lambda": 0.12, "one_criterion": 0.3, "three_criteria": 0.5, "purchase": 1.2},
    "Téléphonie mobile": {"lambda": 0.15, "one_criterion": 0.4, "three_criteria": 0.7, "purchase": 2.0},
    "Informatique": {"lambda": 0.15, "one_criterion": 0.4, "three_criteria": 0.7, "purchase": 2.5},
    "Électronique": {"lambda": 0.15, "one_criterion": 0.4, "three_criteria": 0.7, "purchase": 2.0},
    "Réparation smartphones": {"lambda": 0.12, "one_criterion": 0.3, "three_criteria": 0.5, "purchase": 1.5},
    "Jeux vidéo": {"lambda": 0.12, "one_criterion": 0.3, "three_criteria": 0.5, "purchase": 1.2},
    "Photographie": {"lambda": 0.15, "one_criterion": 0.4, "three_criteria": 0.7, "purchase": 2.0},
    "Librairie": {"lambda": 0.08, "one_criterion": 0.2, "three_criteria": 0.35, "purchase": 0.7},
    "Papeterie": {"lambda": 0.05, "one_criterion": 0.15, "three_criteria": 0.25, "purchase": 0.5},
    "Presse / Tabac": {"lambda": 0.05, "one_criterion": 0.15, "three_criteria": 0.25, "purchase": 0.5},
    "Disquaire": {"lambda": 0.08, "one_criterion": 0.2, "three_criteria": 0.35, "purchase": 0.7},
    "Magasin de jouets": {"lambda": 0.1, "one_criterion": 0.25, "three_criteria": 0.45, "purchase": 1.0},
    "Articles de sport": {"lambda": 0.12, "one_criterion": 0.35, "three_criteria": 0.6, "purchase": 1.5},
    "Galerie d'art": {"lambda": 0.25, "one_criterion": 0.7, "three_criteria": 1.2, "purchase": 4.0},
    "Magasin d'instruments de musique": {"lambda": 0.15, "one_criterion": 0.4, "three_criteria": 0.7, "purchase": 2.5},
    "Banque": {"lambda": 0.2, "one_criterion": 0.6, "three_criteria": 1.0, "purchase": 5.0},
    "Assurance": {"lambda": 0.2, "one_criterion": 0.6, "three_criteria": 1.0, "purchase": 5.0},
    "Agence immobilière": {"lambda": 0.25, "one_criterion": 0.7, "three_criteria": 1.2, "purchase": 8.0},
    "Agence de voyage": {"lambda": 0.2, "one_criterion": 0.6, "three_criteria": 1.0, "purchase": 4.0},
    "Bureau de poste": {"lambda": 0.05, "one_criterion": 0.15, "three_criteria": 0.25, "purchase": 0.5},
    "Pressing": {"lambda": 0.08, "one_criterion": 0.2, "three_criteria": 0.35, "purchase": 0.7},
    "Cordonnier": {"lambda": 0.08, "one_criterion": 0.2, "three_criteria": 0.35, "purchase": 0.7},
    "Retoucherie": {"lambda": 0.08, "one_criterion": 0.2, "three_criteria": 0.35, "purchase": 0.7},
    "Reproduction de clés": {"lambda": 0.08, "one_criterion": 0.2, "three_criteria": 0.35, "purchase": 0.7},
    "Opticien": {"lambda": 0.15, "one_criterion": 0.4, "three_criteria": 0.7, "purchase": 2.5},
    "Pharmacie": {"lambda": 0.08, "one_criterion": 0.2, "three_criteria": 0.35, "purchase": 1.0},
    "Cabinet médical": {"lambda": 0.2, "one_criterion": 0.6, "three_criteria": 1.0, "purchase": 6.0},
    "Cabinet dentaire": {"lambda": 0.2, "one_criterion": 0.6, "three_criteria": 1.0, "purchase": 8.0},
    "Auto-école": {"lambda": 0.15, "one_criterion": 0.4, "three_criteria": 0.7, "purchase": 4.0},
    "Location de vélos": {"lambda": 0.1, "one_criterion": 0.25, "three_criteria": 0.45, "purchase": 1.5},
    "Location de voitures": {"lambda": 0.2, "one_criterion": 0.6, "three_criteria": 1.0, "purchase": 5.0},
    "Vente / réparation de vélos": {"lambda": 0.12, "one_criterion": 0.35, "three_criteria": 0.6, "purchase": 1.5},
    "Parking": {"lambda": 0.05, "one_criterion": 0.15, "three_criteria": 0.25, "purchase": 0.5},
    "Animalerie": {"lambda": 0.1, "one_criterion": 0.25, "three_criteria": 0.45, "purchase": 1.2},
    "Toilettage pour animaux": {"lambda": 0.12, "one_criterion": 0.35, "three_criteria": 0.6, "purchase": 1.5},
}

DEFAULT_PRICING = {"lambda": 0.1, "one_criterion": 0.3, "three_criteria": 0.5, "purchase": 1.0}

def get_pricing_for_category(category: str) -> dict:
    """Get pricing for a category"""
    return CATEGORY_PRICING.get(category, DEFAULT_PRICING)

def calculate_visitor_score(user_criteria: dict, shop: dict) -> dict:
    """
    Calculate the visitor score (0-100) based on matching criteria.
    Returns a dict with score breakdown and total.
    
    Points allocation:
    - Produit: 30 pts (semantic matching)
    - Catégorie: 20 pts
    - Budget: 15 pts
    - Événement: 10 pts
    - Marque: 8 pts
    - Taille: 7 pts
    - Météo: 5 pts
    - Comportement: 3 pts
    - Âge: 1 pt
    - Genre: 1 pt
    """
    score_breakdown = {}
    total_score = 0
    
    # 1. Produit (30 pts) - Match product search with shop products
    user_product = user_criteria.get("product", "").lower().strip()
    shop_products = [p.lower() for p in shop.get("products", [])]
    if user_product and shop_products:
        # Check for exact or partial match
        for sp in shop_products:
            if user_product in sp or sp in user_product:
                score_breakdown["produit"] = 30
                total_score += 30
                break
            # Partial word match (at least 50% of words match)
            user_words = set(user_product.split())
            shop_words = set(sp.split())
            if user_words and shop_words:
                common = user_words & shop_words
                if len(common) >= len(user_words) * 0.5:
                    score_breakdown["produit"] = 20
                    total_score += 20
                    break
    
    # 2. Catégorie (20 pts)
    user_cats = user_criteria.get("categories", [])
    shop_cats = shop.get("categories", [])
    if user_cats and shop_cats:
        if any(c in shop_cats for c in user_cats):
            score_breakdown["categorie"] = 20
            total_score += 20
    
    # 3. Budget (15 pts)
    user_budgets = user_criteria.get("budgets", [])
    shop_budgets = shop.get("budgets", [])
    if user_budgets and shop_budgets:
        if any(b in shop_budgets for b in user_budgets):
            score_breakdown["budget"] = 15
            total_score += 15
    
    # 4. Événement (10 pts)
    user_events = user_criteria.get("events", [])
    shop_events = shop.get("events", [])
    if user_events and shop_events:
        if any(e in shop_events for e in user_events):
            score_breakdown["evenement"] = 10
            total_score += 10
    
    # 5. Marque (8 pts)
    user_brands = [b.lower() for b in user_criteria.get("brands", [])]
    shop_brands = [b.lower() for b in shop.get("brands", [])]
    if user_brands and shop_brands:
        # Exact match = 8 pts, partial match = 5 pts
        exact_match = any(ub == sb for ub in user_brands for sb in shop_brands)
        partial_match = any(ub in sb or sb in ub for ub in user_brands for sb in shop_brands)
        if exact_match:
            score_breakdown["marque"] = 8
            total_score += 8
        elif partial_match:
            score_breakdown["marque"] = 5
            total_score += 5
    
    # 6. Taille (7 pts)
    user_sizes = user_criteria.get("sizes", [])
    shop_sizes = shop.get("sizes", [])
    if user_sizes and shop_sizes:
        if any(s in shop_sizes for s in user_sizes):
            score_breakdown["taille"] = 7
            total_score += 7
    
    # 7. Météo (5 pts)
    user_weather = user_criteria.get("weather", [])
    shop_weather = shop.get("weather", [])
    if user_weather and shop_weather:
        if any(w in shop_weather for w in user_weather):
            score_breakdown["meteo"] = 5
            total_score += 5
    
    # 8. Comportement (3 pts)
    user_behavioral = user_criteria.get("behavioral", [])
    shop_behavioral = shop.get("behavioral", [])
    if user_behavioral and shop_behavioral:
        if any(b in shop_behavioral for b in user_behavioral):
            score_breakdown["comportement"] = 3
            total_score += 3
    
    # 9. Âge (1 pt)
    user_ages = user_criteria.get("ages", [])
    shop_ages = shop.get("ages", [])
    if user_ages and shop_ages:
        if any(a in shop_ages for a in user_ages):
            score_breakdown["age"] = 1
            total_score += 1
    
    # 10. Genre (1 pt)
    user_genders = user_criteria.get("genders", [])
    shop_genders = shop.get("genders", [])
    if user_genders and shop_genders:
        if any(g in shop_genders for g in user_genders):
            score_breakdown["genre"] = 1
            total_score += 1
    
    return {
        "score": total_score,
        "max_score": 100,
        "breakdown": score_breakdown
    }


def calculate_visit_price(score: int, shop_categories: list) -> dict:
    """
    Calculate the price for a visit based on score and shop category.
    
    Formula: Price = Score × Coefficient
    Visitor gets 80% of the price.
    
    Minimum score of 10 is applied for simple visits to ensure some reward.
    """
    # Apply minimum score of 10 for visits (ensures at least 0.08-0.15€ reward)
    effective_score = max(score, 10)
    
    coefficient = get_coefficient(shop_categories)
    merchant_price = round(effective_score * coefficient, 2)
    visitor_reward = round(merchant_price * VISITOR_REWARD_PERCENTAGE, 2)
    platform_fee = round(merchant_price - visitor_reward, 2)
    
    return {
        "score": effective_score,
        "coefficient": coefficient,
        "merchant_price": merchant_price,
        "visitor_reward": visitor_reward,
        "platform_fee": platform_fee,
        "reward_percentage": VISITOR_REWARD_PERCENTAGE * 100
    }


def count_matching_criteria(user_criteria: dict, shop_criteria: dict) -> int:
    """Legacy function - Count how many criteria match between user and shop"""
    match_count = 0
    
    # Check categories
    user_cats = user_criteria.get("categories", [])
    shop_cats = shop_criteria.get("categories", [])
    if any(c in shop_cats for c in user_cats):
        match_count += 1
    
    # Check events
    user_events = user_criteria.get("events", [])
    shop_events = shop_criteria.get("events", [])
    if any(e in shop_events for e in user_events):
        match_count += 1
    
    # Check genders
    user_genders = user_criteria.get("genders", [])
    shop_genders = shop_criteria.get("genders", [])
    if any(g in shop_genders for g in user_genders):
        match_count += 1
    
    # Check sizes
    user_sizes = user_criteria.get("sizes", [])
    shop_sizes = shop_criteria.get("sizes", [])
    if any(s in shop_sizes for s in user_sizes):
        match_count += 1
    
    # Check ages
    user_ages = user_criteria.get("ages", [])
    shop_ages = shop_criteria.get("ages", [])
    if any(a in shop_ages for a in user_ages):
        match_count += 1
    
    # Check budgets
    user_budgets = user_criteria.get("budgets", [])
    shop_budgets = shop_criteria.get("budgets", [])
    if any(b in shop_budgets for b in user_budgets):
        match_count += 1
    
    # Check weather
    user_weather = user_criteria.get("weather", [])
    shop_weather = shop_criteria.get("weather", [])
    if any(w in shop_weather for w in user_weather):
        match_count += 1
    
    # Check behavioral
    user_behavioral = user_criteria.get("behavioral", [])
    shop_behavioral = shop_criteria.get("behavioral", [])
    if any(b in shop_behavioral for b in user_behavioral):
        match_count += 1
    
    # Check brands (case-insensitive partial match)
    user_brands = [b.lower() for b in user_criteria.get("brands", [])]
    shop_brands = [b.lower() for b in shop_criteria.get("brands", [])]
    if any(any(ub in sb or sb in ub for sb in shop_brands) for ub in user_brands):
        match_count += 1
    
    return match_count

def calculate_reward(category: str, criteria_match_count: int, is_purchase: bool) -> float:
    """Calculate reward based on category and criteria match"""
    pricing = get_pricing_for_category(category)
    
    if is_purchase:
        return pricing["purchase"]
    
    if criteria_match_count >= 3:
        return pricing["three_criteria"]
    
    if criteria_match_count >= 1:
        return pricing["one_criterion"]
    
    return pricing["lambda"]

# ==================== MODELS ====================

class OpeningHours(BaseModel):
    monday: Optional[Dict[str, str]] = None  # {"open": "09:00", "close": "18:00"} or None if closed
    tuesday: Optional[Dict[str, str]] = None
    wednesday: Optional[Dict[str, str]] = None
    thursday: Optional[Dict[str, str]] = None
    friday: Optional[Dict[str, str]] = None
    saturday: Optional[Dict[str, str]] = None
    sunday: Optional[Dict[str, str]] = None

class UserCreate(BaseModel):
    phone: str
    first_name: str
    password: str
    user_type: str = "individual"  # "individual" or "business"

class UserLogin(BaseModel):
    phone: str
    password: str

class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    phone: str
    first_name: str
    last_name: str = ""
    user_type: str = "individual"
    wallet_balance: float = 0.0
    address: str = ""
    iban: str = ""
    bic: str = ""
    lydia_id: str = ""
    id_card_front: Optional[str] = None  # Base64 image
    id_card_back: Optional[str] = None  # Base64 image
    created_at: datetime = Field(default_factory=datetime.utcnow)

class UserResponse(BaseModel):
    id: str
    phone: str
    first_name: str
    last_name: Optional[str] = ""
    user_type: str
    wallet_balance: float
    address: Optional[str] = ""
    iban: Optional[str] = ""
    bic: Optional[str] = ""
    lydia_id: Optional[str] = ""
    id_card_front: Optional[str] = None
    id_card_back: Optional[str] = None
    created_at: datetime

class UserProfileUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    address: Optional[str] = None
    iban: Optional[str] = None
    bic: Optional[str] = None
    lydia_id: Optional[str] = None
    id_card_front: Optional[str] = None
    id_card_back: Optional[str] = None

class WithdrawalRequest(BaseModel):
    amount: float
    method: str  # "bank_transfer", "western_union", "lydia"

class Withdrawal(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    amount: float
    method: str
    withdrawal_status: str = "pending"  # pending, processing, completed, rejected
    created_at: datetime = Field(default_factory=datetime.utcnow)

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

class Shop(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    owner_id: str
    name: str
    description: str = ""
    # Criteria in order
    products: List[str] = []  # Produits vendus (champ libre)
    categories: List[str] = []  # Catégories / Sous-catégories
    budgets: List[str] = []  # < 20 € to > 1 000 €
    events: List[str] = []  # Mariage, Anniversaire, Noël, etc.
    brands: List[str] = []  # Marques vendues (champ libre)
    sizes: List[str] = []  # XXS to 3XL+, numeric sizes, waist sizes, bra sizes
    distances: List[str] = []  # Distance criteria
    behavioral: List[str] = []  # Touriste, Habitué, Pressé, etc.
    weather: List[str] = []  # Pluie, Froid, Canicule, etc.
    ages: List[str] = []  # 0-12 mois to 65+ ans
    genders: List[str] = []  # Femme, Homme, Non genré, Mixte
    promos: List[str] = []
    storefront_photo: Optional[str] = None  # Photo de la boutique
    address: str = ""
    latitude: float = 48.8566
    longitude: float = 2.3522
    credit_balance: float = 0.0  # Solde crédit pour payer les visiteurs
    reward_amount: float = 0.10  # Deprecated - kept for compatibility
    phone: Optional[str] = None
    email: Optional[str] = None
    opening_hours: Optional[Dict] = None  # Structured opening hours
    daily_visitor_limit: int = 0  # Max visitors per day (0 = unlimited within package)
    is_configured: bool = False
    daily_qr_code: Optional[str] = None
    daily_qr_date: Optional[str] = None
    purchase_qr_code: Optional[str] = None
    purchase_qr_date: Optional[str] = None
    expected_visitors: int = 0
    remaining_visitors: int = 0
    today_visitors: int = 0  # Counter for today's visitors
    today_date: Optional[str] = None  # Track which day the counter is for
    created_at: datetime = Field(default_factory=datetime.utcnow)

class ShopUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    products: Optional[List[str]] = None
    categories: Optional[List[str]] = None
    budgets: Optional[List[str]] = None
    events: Optional[List[str]] = None
    brands: Optional[List[str]] = None
    sizes: Optional[List[str]] = None
    distances: Optional[List[str]] = None
    behavioral: Optional[List[str]] = None
    weather: Optional[List[str]] = None
    ages: Optional[List[str]] = None
    genders: Optional[List[str]] = None
    promos: Optional[List[str]] = None
    address: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    storefront_photo: Optional[str] = None
    interior_photo: Optional[str] = None
    reward_amount: Optional[float] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    opening_hours: Optional[Dict] = None
    daily_visitor_limit: Optional[int] = None

class Visit(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    shop_id: str
    shop_name: str
    reward_amount: float
    validated_at: datetime = Field(default_factory=datetime.utcnow)

class Transaction(BaseModel):
    id: str
    type: str
    amount: float
    description: str
    shop_name: Optional[str] = None
    created_at: datetime

class PaymentTransaction(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    shop_id: str
    package_id: str
    amount: float
    currency: str = "eur"
    session_id: str
    payment_status: str = "pending"
    visitors_purchased: int = 0
    created_at: datetime = Field(default_factory=datetime.utcnow)

class CheckoutRequest(BaseModel):
    package_id: str

# ==================== HELPER FUNCTIONS ====================

def serialize_doc(doc):
    """Remove MongoDB _id from document"""
    if doc and "_id" in doc:
        del doc["_id"]
    return doc

def serialize_docs(docs):
    """Remove MongoDB _id from list of documents"""
    return [serialize_doc(doc) for doc in docs]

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
        "user_type": user_data.user_type,
        "password_hash": get_password_hash(user_data.password),
        "wallet_balance": 0.0,
        "created_at": datetime.utcnow()
    }
    
    await db.users.insert_one(user_dict)
    
    # If business, create an empty shop for them
    if user_data.user_type == "business":
        shop_dict = {
            "id": str(uuid.uuid4()),
            "owner_id": user_dict["id"],
            "name": f"Commerce de {user_data.first_name}",
            "description": "",
            "products": [],
            "categories": [],
            "budgets": [],
            "events": [],
            "brands": [],
            "sizes": [],
            "distances": [],
            "behavioral": [],
            "weather": [],
            "ages": [],
            "genders": [],
            "promos": [],
            "address": "",
            "latitude": 48.8566,
            "longitude": 2.3522,
            "credit_balance": 0.0,  # Credit balance for paying visitors
            "reward_amount": 0.15,
            "opening_hours": None,
            "daily_visitor_limit": 0,
            "is_configured": False,
            "daily_qr_code": None,
            "daily_qr_date": None,
            "expected_visitors": 0,
            "remaining_visitors": 0,
            "today_visitors": 0,
            "today_date": None,
            "created_at": datetime.utcnow()
        }
        await db.shops.insert_one(shop_dict)
    
    # Create token
    access_token = create_access_token(data={"sub": user_dict["id"]})
    
    return TokenResponse(
        access_token=access_token,
        user=UserResponse(
            id=user_dict["id"],
            phone=user_dict["phone"],
            first_name=user_dict["first_name"],
            user_type=user_dict["user_type"],
            wallet_balance=user_dict["wallet_balance"],
            created_at=user_dict["created_at"]
        )
    )

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(credentials: UserLogin):
    user = await db.users.find_one({"phone": credentials.phone})
    if not user:
        raise HTTPException(status_code=401, detail="Numéro de téléphone ou mot de passe incorrect")
    
    # Support both 'password' and 'password_hash' fields
    password_field = user.get("password_hash") or user.get("password")
    if not password_field or not verify_password(credentials.password, password_field):
        raise HTTPException(status_code=401, detail="Numéro de téléphone ou mot de passe incorrect")
    
    access_token = create_access_token(data={"sub": user["id"]})
    
    return TokenResponse(
        access_token=access_token,
        user=UserResponse(
            id=user["id"],
            phone=user["phone"],
            first_name=user["first_name"],
            user_type=user.get("user_type", "individual"),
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
        last_name=current_user.get("last_name", ""),
        user_type=current_user.get("user_type", "individual"),
        wallet_balance=current_user["wallet_balance"],
        address=current_user.get("address", ""),
        iban=current_user.get("iban", ""),
        bic=current_user.get("bic", ""),
        lydia_id=current_user.get("lydia_id", ""),
        id_card_front=current_user.get("id_card_front"),
        id_card_back=current_user.get("id_card_back"),
        created_at=current_user["created_at"]
    )

@api_router.put("/auth/profile")
async def update_profile(profile: UserProfileUpdate, current_user: dict = Depends(get_current_user)):
    """Update user profile"""
    update_data = {}
    if profile.first_name is not None:
        update_data["first_name"] = profile.first_name
    if profile.last_name is not None:
        update_data["last_name"] = profile.last_name
    if profile.address is not None:
        update_data["address"] = profile.address
    if profile.iban is not None:
        update_data["iban"] = profile.iban
    if profile.bic is not None:
        update_data["bic"] = profile.bic
    if profile.lydia_id is not None:
        update_data["lydia_id"] = profile.lydia_id
    if profile.id_card_front is not None:
        update_data["id_card_front"] = profile.id_card_front
    if profile.id_card_back is not None:
        update_data["id_card_back"] = profile.id_card_back
    
    if update_data:
        await db.users.update_one({"id": current_user["id"]}, {"$set": update_data})
    
    updated_user = await db.users.find_one({"id": current_user["id"]})
    return serialize_doc(updated_user)

@api_router.post("/wallet/withdraw")
async def request_withdrawal(request: WithdrawalRequest, current_user: dict = Depends(get_current_user)):
    """Request a withdrawal from wallet"""
    MIN_WITHDRAWAL = 20.0
    
    if request.amount < MIN_WITHDRAWAL:
        raise HTTPException(status_code=400, detail=f"Le montant minimum de retrait est de {MIN_WITHDRAWAL}€")
    
    if current_user["wallet_balance"] < request.amount:
        raise HTTPException(status_code=400, detail="Solde insuffisant")
    
    if request.method not in ["bank_transfer", "western_union", "lydia"]:
        raise HTTPException(status_code=400, detail="Méthode de retrait invalide")
    
    # Check required info based on method
    if request.method == "bank_transfer":
        if not current_user.get("iban") or not current_user.get("bic"):
            raise HTTPException(status_code=400, detail="Veuillez d'abord renseigner votre IBAN et BIC dans votre profil")
    elif request.method == "lydia":
        if not current_user.get("lydia_id"):
            raise HTTPException(status_code=400, detail="Veuillez d'abord renseigner votre identifiant Lydia dans votre profil")
    
    # Create withdrawal request
    withdrawal = Withdrawal(
        user_id=current_user["id"],
        amount=request.amount,
        method=request.method,
        status="pending"
    )
    
    await db.withdrawals.insert_one(withdrawal.model_dump())
    
    # Deduct from wallet
    await db.users.update_one(
        {"id": current_user["id"]},
        {"$inc": {"wallet_balance": -request.amount}}
    )
    
    return {
        "success": True,
        "message": f"Demande de retrait de {request.amount}€ enregistrée. Vous recevrez votre argent sous 3-5 jours ouvrés.",
        "withdrawal_id": withdrawal.id
    }

@api_router.get("/wallet/withdrawals")
async def get_withdrawals(current_user: dict = Depends(get_current_user)):
    """Get user's withdrawal history"""
    withdrawals = await db.withdrawals.find({"user_id": current_user["id"]}).sort("created_at", -1).to_list(100)
    return serialize_docs(withdrawals)

# ==================== SHOP ENDPOINTS ====================

@api_router.get("/shops")
async def get_shops():
    """Get all shops with credit (for individuals to see on map)"""
    shops = await db.shops.find({
        "credit_balance": {"$gt": 0}
    }).to_list(2000)
    return serialize_docs(shops)

@api_router.get("/shops/{shop_id}")
async def get_shop(shop_id: str):
    shop = await db.shops.find_one({"id": shop_id})
    if not shop:
        raise HTTPException(status_code=404, detail="Commerce non trouvé")
    return serialize_doc(shop)


@api_router.get("/autocomplete/products")
async def get_products_autocomplete(q: str = ""):
    """Get unique products for autocomplete"""
    products = await db.shops.distinct("products")
    # Filter by query if provided
    if q:
        q_lower = q.lower()
        products = [p for p in products if p and q_lower in p.lower()]
    return sorted(set(filter(None, products)))[:50]


@api_router.get("/autocomplete/brands")
async def get_brands_autocomplete(q: str = ""):
    """Get unique brands for autocomplete"""
    brands = await db.shops.distinct("brands")
    # Filter by query if provided
    if q:
        q_lower = q.lower()
        brands = [b for b in brands if b and q_lower in b.lower()]
    return sorted(set(filter(None, brands)))[:50]


@api_router.get("/autocomplete/all")
async def get_all_autocomplete(q: str = ""):
    """Get all criteria matching query, grouped by type"""
    if not q or len(q) < 1:
        return {}
    
    q_lower = q.lower()
    results = {}
    
    # Products from shops
    products = await db.shops.distinct("products")
    matching_products = [p for p in products if p and q_lower in p.lower()][:5]
    if matching_products:
        results["Produit"] = matching_products
    
    # Brands from shops
    brands = await db.shops.distinct("brands")
    matching_brands = [b for b in brands if b and q_lower in b.lower()][:5]
    if matching_brands:
        results["Marque"] = matching_brands
    
    # Categories (from predefined list)
    matching_categories = [c for c in AVAILABLE_CATEGORIES if q_lower in c.lower()][:5]
    if matching_categories:
        results["Catégorie"] = matching_categories
    
    # Events (from predefined list)
    matching_events = [e for e in AVAILABLE_EVENTS if q_lower in e.lower()][:5]
    if matching_events:
        results["Événement"] = matching_events
    
    # Budgets (from predefined list)
    matching_budgets = [b for b in AVAILABLE_BUDGETS if q_lower in b.lower()][:5]
    if matching_budgets:
        results["Budget"] = matching_budgets
    
    # Sizes (from predefined list)
    matching_sizes = [s for s in AVAILABLE_SIZES if q_lower in s.lower()][:5]
    if matching_sizes:
        results["Taille"] = matching_sizes
    
    # Distances (from predefined list)
    matching_distances = [d for d in AVAILABLE_DISTANCES if q_lower in d.lower()][:5]
    if matching_distances:
        results["Distance"] = matching_distances
    
    # Behavioral (from predefined list)
    matching_behavioral = [b for b in AVAILABLE_BEHAVIORAL if q_lower in b.lower()][:5]
    if matching_behavioral:
        results["Comportement"] = matching_behavioral
    
    # Weather (from predefined list)
    matching_weather = [w for w in AVAILABLE_WEATHER if q_lower in w.lower()][:5]
    if matching_weather:
        results["Météo"] = matching_weather
    
    # Ages (from predefined list)
    matching_ages = [a for a in AVAILABLE_AGES if q_lower in a.lower()][:5]
    if matching_ages:
        results["Âge"] = matching_ages
    
    # Genders (from predefined list)
    matching_genders = [g for g in AVAILABLE_GENDERS if q_lower in g.lower()][:5]
    if matching_genders:
        results["Genre"] = matching_genders
    
    return results


# ==================== BUSINESS ENDPOINTS ====================

@api_router.get("/business/my-shop")
async def get_my_shop(current_user: dict = Depends(get_current_user)):
    """Get the current business user's shop"""
    if current_user.get("user_type") != "business":
        raise HTTPException(status_code=403, detail="Accès réservé aux commerces")
    
    shop = await db.shops.find_one({"owner_id": current_user["id"]})
    if not shop:
        raise HTTPException(status_code=404, detail="Commerce non trouvé")
    return serialize_doc(shop)

@api_router.put("/business/my-shop")
async def update_my_shop(shop_update: ShopUpdate, current_user: dict = Depends(get_current_user)):
    """Update the current business user's shop"""
    if current_user.get("user_type") != "business":
        raise HTTPException(status_code=403, detail="Accès réservé aux commerces")
    
    shop = await db.shops.find_one({"owner_id": current_user["id"]})
    if not shop:
        raise HTTPException(status_code=404, detail="Commerce non trouvé")
    
    update_data = {k: v for k, v in shop_update.dict().items() if v is not None}
    
    # Handle coordinates: prioritize frontend values, fallback to geocoding
    frontend_lat = update_data.get("latitude")
    frontend_lon = update_data.get("longitude")
    new_address = update_data.get("address")
    
    # Check if frontend provided valid coordinates (not default Paris values)
    has_valid_frontend_coords = (
        frontend_lat is not None and 
        frontend_lon is not None and 
        not (abs(frontend_lat - 48.8566) < 0.001 and abs(frontend_lon - 2.3522) < 0.001)
    )
    
    if has_valid_frontend_coords:
        # Use frontend coordinates directly
        logging.info(f"Using frontend coordinates for shop {shop['id']}: ({frontend_lat}, {frontend_lon})")
    elif new_address and new_address != shop.get("address"):
        # Fallback: geocode the new address if no valid frontend coords
        coords = await geocode_address(new_address)
        if coords:
            update_data["latitude"] = coords[0]
            update_data["longitude"] = coords[1]
            logging.info(f"Auto-geocoded address for shop {shop['id']}: {coords}")
    elif new_address and (not shop.get("latitude") or not shop.get("longitude")):
        # Geocode if shop has no coordinates yet
        coords = await geocode_address(new_address)
        if coords:
            update_data["latitude"] = coords[0]
            update_data["longitude"] = coords[1]
            logging.info(f"First-time geocoding for shop {shop['id']}: {coords}")
    
    # Check if shop should be marked as configured
    if update_data:
        # Mark as configured if essential fields are filled
        current_name = update_data.get("name", shop.get("name", ""))
        current_address = update_data.get("address", shop.get("address", ""))
        final_lat = update_data.get("latitude", shop.get("latitude"))
        final_lon = update_data.get("longitude", shop.get("longitude"))
        
        if current_name and current_address and final_lat and final_lon:
            update_data["is_configured"] = True
    
    if update_data:
        await db.shops.update_one(
            {"id": shop["id"]},
            {"$set": update_data}
        )
    
    updated_shop = await db.shops.find_one({"id": shop["id"]})
    return serialize_doc(updated_shop)

@api_router.post("/business/generate-qr")
async def get_daily_code_for_business(current_user: dict = Depends(get_current_user)):
    """Get the daily 4-character code for the business (to display to visitors)"""
    if current_user.get("user_type") != "business":
        raise HTTPException(status_code=403, detail="Accès réservé aux commerces")
    
    shop = await db.shops.find_one({"owner_id": current_user["id"]})
    if not shop:
        raise HTTPException(status_code=404, detail="Commerce non trouvé")
    
    if shop.get("credit_balance", 0) <= 0:
        raise HTTPException(status_code=400, detail="Vous devez recharger votre crédit pour afficher le code")
    
    today = datetime.utcnow().strftime("%Y-%m-%d")
    
    # Reset daily counter if new day
    if shop.get("today_date") != today:
        await db.shops.update_one(
            {"id": shop["id"]},
            {"$set": {"today_visitors": 0, "today_date": today}}
        )
    
    # Get daily code (4 characters, changes every day)
    daily_code = get_today_code(shop["id"])
    
    await db.shops.update_one(
        {"id": shop["id"]},
        {"$set": {
            "daily_code": daily_code,
            "daily_code_date": today
        }}
    )
    
    return {
        "daily_code": daily_code,
        "universal_qr_code": UNIVERSAL_QR_CODE,
        "date": today,
        "credit_balance": shop.get("credit_balance", 0),
        "today_visitors": shop.get("today_visitors", 0)
    }

@api_router.post("/business/generate-purchase-qr")
async def generate_purchase_qr(current_user: dict = Depends(get_current_user)):
    """Generate a new purchase QR code (for when customer makes a purchase)"""
    if current_user.get("user_type") != "business":
        raise HTTPException(status_code=403, detail="Accès réservé aux commerces")
    
    shop = await db.shops.find_one({"owner_id": current_user["id"]})
    if not shop:
        raise HTTPException(status_code=404, detail="Commerce non trouvé")
    
    if shop.get("credit_balance", 0) <= 0:
        raise HTTPException(status_code=400, detail="Vous n'avez plus de crédit. Rechargez votre solde.")
    
    today = datetime.utcnow().strftime("%Y-%m-%d")
    
    # Generate purchase QR code (different prefix to distinguish from visit QR)
    purchase_qr = "ACH-" + generate_daily_qr_code(shop["id"] + "-purchase")
    
    await db.shops.update_one(
        {"id": shop["id"]},
        {"$set": {
            "purchase_qr_code": purchase_qr,
            "purchase_qr_date": today
        }}
    )
    
    return {
        "qr_code": purchase_qr,
        "date": today,
        "credit_balance": shop.get("credit_balance", 0),
        "type": "purchase"
    }

@api_router.get("/business/packages")
async def get_packages():
    """Get available visitor packages"""
    packages = []
    for key, value in VISITOR_PACKAGES.items():
        packages.append({
            "id": key,
            "visitors": value["visitors"],
            "price": value["price"],
            "price_per_visitor": 0.15
        })
    return packages

@api_router.get("/business/stats")
async def get_business_stats(current_user: dict = Depends(get_current_user)):
    """Get business statistics"""
    if current_user.get("user_type") != "business":
        raise HTTPException(status_code=403, detail="Accès réservé aux commerces")
    
    shop = await db.shops.find_one({"owner_id": current_user["id"]})
    if not shop:
        raise HTTPException(status_code=404, detail="Commerce non trouvé")
    
    # Count visits to this shop
    total_visits = await db.visits.count_documents({"shop_id": shop["id"]})
    
    # Get today's visits
    today = datetime.utcnow().strftime("%Y-%m-%d")
    today_visitors = shop.get("today_visitors", 0) if shop.get("today_date") == today else 0
    
    return {
        "total_visits": total_visits,
        "today_visitors": today_visitors,
        "credit_balance": shop.get("credit_balance", 0),
        "expected_visitors": shop.get("expected_visitors", 0),
        "daily_visitor_limit": shop.get("daily_visitor_limit", 0),
        "is_qr_active": shop.get("daily_qr_date") == today
    }

# ==================== PAYMENT ENDPOINTS ====================

# Minimum credit recharge amount
MIN_CREDIT_RECHARGE = 50.0

class CreditRechargeRequest(BaseModel):
    amount: float

@api_router.post("/business/recharge-credit")
async def create_credit_recharge(request: Request, recharge_data: CreditRechargeRequest, current_user: dict = Depends(get_current_user)):
    """Create a Stripe checkout session for credit recharge"""
    if current_user.get("user_type") != "business":
        raise HTTPException(status_code=403, detail="Accès réservé aux commerces")
    
    shop = await db.shops.find_one({"owner_id": current_user["id"]})
    if not shop:
        raise HTTPException(status_code=404, detail="Commerce non trouvé")
    
    # Validate amount (minimum 50€)
    if recharge_data.amount < MIN_CREDIT_RECHARGE:
        raise HTTPException(status_code=400, detail=f"Le montant minimum de recharge est de {MIN_CREDIT_RECHARGE}€")
    
    try:
        from emergentintegrations.payments.stripe.checkout import StripeCheckout, CheckoutSessionRequest
        
        # Get the origin URL from request headers
        origin = request.headers.get('origin', 'https://daily-code-map.preview.emergentagent.com')
        host_url = str(request.base_url).rstrip('/')
        webhook_url = f"{host_url}/api/webhook/stripe"
        
        stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=webhook_url)
        
        success_url = f"{origin}/(business)/payment-success?session_id={{CHECKOUT_SESSION_ID}}"
        cancel_url = f"{origin}/(business)/packages"
        
        checkout_request = CheckoutSessionRequest(
            amount=float(recharge_data.amount),
            currency="eur",
            success_url=success_url,
            cancel_url=cancel_url,
            metadata={
                "user_id": current_user["id"],
                "shop_id": shop["id"],
                "type": "credit_recharge",
                "amount": str(recharge_data.amount)
            }
        )
        
        session = await stripe_checkout.create_checkout_session(checkout_request)
        
        # Create payment transaction record
        payment_record = {
            "id": str(uuid.uuid4()),
            "user_id": current_user["id"],
            "shop_id": shop["id"],
            "type": "credit_recharge",
            "amount": float(recharge_data.amount),
            "currency": "eur",
            "session_id": session.session_id,
            "payment_status": "pending",
            "created_at": datetime.utcnow()
        }
        await db.payment_transactions.insert_one(payment_record)
        
        return {
            "url": session.url,
            "session_id": session.session_id
        }
        
    except Exception as e:
        logger.error(f"Stripe checkout error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Erreur de paiement: {str(e)}")


@api_router.post("/business/checkout")
async def create_checkout(request: Request, checkout_data: CheckoutRequest, current_user: dict = Depends(get_current_user)):
    """Create a Stripe checkout session for visitor package"""
    if current_user.get("user_type") != "business":
        raise HTTPException(status_code=403, detail="Accès réservé aux commerces")
    
    shop = await db.shops.find_one({"owner_id": current_user["id"]})
    if not shop:
        raise HTTPException(status_code=404, detail="Commerce non trouvé")
    
    if checkout_data.package_id not in VISITOR_PACKAGES:
        raise HTTPException(status_code=400, detail="Forfait invalide")
    
    package = VISITOR_PACKAGES[checkout_data.package_id]
    
    try:
        from emergentintegrations.payments.stripe.checkout import StripeCheckout, CheckoutSessionRequest
        
        # Get the origin URL from request headers
        origin = request.headers.get('origin', 'https://daily-code-map.preview.emergentagent.com')
        host_url = str(request.base_url).rstrip('/')
        webhook_url = f"{host_url}/api/webhook/stripe"
        
        stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=webhook_url)
        
        success_url = f"{origin}/(business)/payment-success?session_id={{CHECKOUT_SESSION_ID}}"
        cancel_url = f"{origin}/(business)/packages"
        
        checkout_request = CheckoutSessionRequest(
            amount=package["price"],
            currency="eur",
            success_url=success_url,
            cancel_url=cancel_url,
            metadata={
                "user_id": current_user["id"],
                "shop_id": shop["id"],
                "package_id": checkout_data.package_id,
                "visitors": str(package["visitors"])
            }
        )
        
        session = await stripe_checkout.create_checkout_session(checkout_request)
        
        # Create payment transaction record
        payment_record = {
            "id": str(uuid.uuid4()),
            "user_id": current_user["id"],
            "shop_id": shop["id"],
            "package_id": checkout_data.package_id,
            "amount": package["price"],
            "currency": "eur",
            "session_id": session.session_id,
            "payment_status": "pending",
            "visitors_purchased": package["visitors"],
            "created_at": datetime.utcnow()
        }
        await db.payment_transactions.insert_one(payment_record)
        
        return {
            "url": session.url,
            "session_id": session.session_id
        }
        
    except Exception as e:
        logger.error(f"Stripe checkout error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Erreur de paiement: {str(e)}")

@api_router.get("/business/payment-status/{session_id}")
async def get_payment_status(session_id: str, request: Request, current_user: dict = Depends(get_current_user)):
    """Check payment status and update shop if paid"""
    if current_user.get("user_type") != "business":
        raise HTTPException(status_code=403, detail="Accès réservé aux commerces")
    
    payment = await db.payment_transactions.find_one({"session_id": session_id})
    if not payment:
        raise HTTPException(status_code=404, detail="Transaction non trouvée")
    
    if payment["user_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Accès non autorisé")
    
    # If already processed, return current status
    if payment["payment_status"] == "paid":
        amount_credited = payment.get("amount", 0)
        return {"status": "paid", "message": "Paiement déjà traité", "amount_credited": amount_credited}
    
    try:
        from emergentintegrations.payments.stripe.checkout import StripeCheckout
        
        host_url = str(request.base_url).rstrip('/')
        webhook_url = f"{host_url}/api/webhook/stripe"
        
        stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=webhook_url)
        status = await stripe_checkout.get_checkout_status(session_id)
        
        if status.payment_status == "paid":
            # Update payment record
            await db.payment_transactions.update_one(
                {"session_id": session_id},
                {"$set": {"payment_status": "paid"}}
            )
            
            shop = await db.shops.find_one({"id": payment["shop_id"]})
            
            # Check if this is a credit recharge or a visitor package
            payment_type = payment.get("type", "package")
            
            if payment_type == "credit_recharge":
                # Add credit to shop balance
                new_credit_balance = shop.get("credit_balance", 0) + payment["amount"]
                
                await db.shops.update_one(
                    {"id": payment["shop_id"]},
                    {"$set": {"credit_balance": new_credit_balance}}
                )
                
                logger.info(f"Credit recharge successful for shop {payment['shop_id']}: +{payment['amount']}€")
                
                return {
                    "status": "paid", 
                    "message": "Recharge réussie", 
                    "amount_credited": payment["amount"],
                    "new_balance": new_credit_balance
                }
            else:
                # Legacy: Update shop with new visitor quota
                new_remaining = shop.get("remaining_visitors", 0) + payment.get("visitors_purchased", 0)
                new_expected = shop.get("expected_visitors", 0) + payment.get("visitors_purchased", 0)
                
                await db.shops.update_one(
                    {"id": payment["shop_id"]},
                    {"$set": {
                        "remaining_visitors": new_remaining,
                        "expected_visitors": new_expected
                    }}
                )
                
                logger.info(f"Payment successful for shop {payment['shop_id']}: +{payment.get('visitors_purchased', 0)} visitors")
                
                return {"status": "paid", "message": "Paiement réussi", "visitors_added": payment.get("visitors_purchased", 0)}
        
        return {"status": status.payment_status, "message": "Paiement en attente"}
        
    except Exception as e:
        logger.error(f"Payment status check error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Erreur de vérification: {str(e)}")

@api_router.post("/webhook/stripe")
async def stripe_webhook(request: Request):
    """Handle Stripe webhooks"""
    try:
        from emergentintegrations.payments.stripe.checkout import StripeCheckout
        
        body = await request.body()
        signature = request.headers.get("Stripe-Signature")
        
        host_url = str(request.base_url).rstrip('/')
        webhook_url = f"{host_url}/api/webhook/stripe"
        
        stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=webhook_url)
        webhook_response = await stripe_checkout.handle_webhook(body, signature)
        
        if webhook_response.payment_status == "paid":
            payment = await db.payment_transactions.find_one({"session_id": webhook_response.session_id})
            if payment and payment["payment_status"] != "paid":
                await db.payment_transactions.update_one(
                    {"session_id": webhook_response.session_id},
                    {"$set": {"payment_status": "paid"}}
                )
                
                shop = await db.shops.find_one({"id": payment["shop_id"]})
                if shop:
                    payment_type = payment.get("type", "package")
                    
                    if payment_type == "credit_recharge":
                        # Add credit to shop balance
                        new_credit_balance = shop.get("credit_balance", 0) + payment["amount"]
                        await db.shops.update_one(
                            {"id": payment["shop_id"]},
                            {"$set": {"credit_balance": new_credit_balance}}
                        )
                        logger.info(f"Webhook: Credit recharge for shop {payment['shop_id']}: +{payment['amount']}€")
                    else:
                        # Legacy: Update visitor quota
                        new_remaining = shop.get("remaining_visitors", 0) + payment.get("visitors_purchased", 0)
                        new_expected = shop.get("expected_visitors", 0) + payment.get("visitors_purchased", 0)
                        
                        await db.shops.update_one(
                            {"id": payment["shop_id"]},
                            {"$set": {
                                "remaining_visitors": new_remaining,
                                "expected_visitors": new_expected
                            }}
                        )
                        logger.info(f"Webhook: Payment for shop {payment['shop_id']}: +{payment.get('visitors_purchased', 0)} visitors")
        
        return {"status": "ok"}
        
    except Exception as e:
        logger.error(f"Webhook error: {str(e)}")
        return {"status": "error", "message": str(e)}


# ==================== PHOTO UPLOAD ENDPOINT ====================

UPLOAD_DIR = Path(__file__).parent / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)

@api_router.post("/business/upload-photo")
async def upload_shop_photo(file: UploadFile = File(...), current_user: dict = Depends(get_current_user)):
    """Upload a storefront photo for the business"""
    if current_user.get("user_type") != "business":
        raise HTTPException(status_code=403, detail="Accès réservé aux commerces")
    
    shop = await db.shops.find_one({"owner_id": current_user["id"]})
    if not shop:
        raise HTTPException(status_code=404, detail="Commerce non trouvé")
    
    # Validate file type
    allowed_types = ["image/jpeg", "image/png", "image/webp", "image/gif"]
    if file.content_type not in allowed_types:
        raise HTTPException(status_code=400, detail="Type de fichier non autorisé. Utilisez JPG, PNG, WebP ou GIF.")
    
    # Generate unique filename
    file_ext = file.filename.split(".")[-1] if "." in file.filename else "jpg"
    unique_filename = f"{shop['id']}_{uuid.uuid4().hex[:8]}.{file_ext}"
    file_path = UPLOAD_DIR / unique_filename
    
    try:
        # Save the file
        content = await file.read()
        
        # Limit file size to 5MB
        if len(content) > 5 * 1024 * 1024:
            raise HTTPException(status_code=400, detail="Le fichier est trop volumineux. Maximum 5MB.")
        
        with open(file_path, "wb") as f:
            f.write(content)
        
        # Update shop with photo path
        photo_url = f"/api/uploads/{unique_filename}"
        await db.shops.update_one(
            {"id": shop["id"]},
            {"$set": {"storefront_photo": photo_url}}
        )
        
        logger.info(f"Photo uploaded for shop {shop['id']}: {unique_filename}")
        
        return {
            "success": True,
            "photo_url": photo_url,
            "message": "Photo téléchargée avec succès"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Photo upload error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Erreur lors du téléchargement: {str(e)}")


# ==================== SERVE UPLOADED FILES ====================

from fastapi.responses import FileResponse

@api_router.get("/uploads/{filename}")
@api_router.head("/uploads/{filename}")
async def get_uploaded_file(filename: str):
    """Serve uploaded files"""
    file_path = UPLOAD_DIR / filename
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="Fichier non trouvé")
    return FileResponse(file_path)


# ==================== VISIT ENDPOINTS ====================

class ValidateVisitRequest(BaseModel):
    daily_code: str  # 4-character daily code entered by visitor

@api_router.post("/visits/validate")
async def validate_visit(request: ValidateVisitRequest, current_user: dict = Depends(get_current_user)):
    """Validate a visit using the 4-character daily code"""
    if current_user.get("user_type") == "business":
        raise HTTPException(status_code=403, detail="Les commerces ne peuvent pas valider de visites")
    
    today = datetime.utcnow().strftime("%Y-%m-%d")
    code_upper = request.daily_code.upper().strip()
    
    if len(code_upper) != 4:
        raise HTTPException(status_code=400, detail="Le code doit contenir 4 caractères")
    
    # Find the shop with this daily code
    # We need to check all shops and find which one has this code today
    shops = await db.shops.find({"credit_balance": {"$gt": 0}}).to_list(2000)
    
    found_shop = None
    for shop in shops:
        expected_code = get_today_code(shop["id"])
        if expected_code == code_upper:
            found_shop = shop
            break
    
    if not found_shop:
        raise HTTPException(status_code=400, detail="Code invalide ou expiré")
    
    shop = found_shop
    
    # Check if shop has credit
    if shop.get("credit_balance", 0) <= 0:
        raise HTTPException(status_code=400, detail="Ce commerce n'a plus de crédit actif")
    
    # For now, treat all validations as visits (not purchases)
    is_purchase = False
    
    # Get user criteria for scoring (not used in simple daily code validation)
    user_criteria = {}
    
    # Calculate visitor score using new business model
    score_result = calculate_visitor_score(user_criteria, shop)
    score = score_result["score"]
    
    # Calculate price based on score and shop category
    price_result = calculate_visit_price(score, shop.get("categories", []))
    
    # Visitor gets 80% of the merchant price
    reward_amount = price_result["visitor_reward"]
    merchant_cost = price_result["merchant_price"]
    
    # Check if shop has enough credit balance
    credit_balance = shop.get("credit_balance", 0)
    if credit_balance < merchant_cost:
        raise HTTPException(
            status_code=400, 
            detail=f"Ce commerce n'a pas assez de crédit. Coût: {merchant_cost}€, Solde: {credit_balance:.2f}€"
        )
    
    # Check daily limit
    daily_limit = shop.get("daily_visitor_limit", 0)
    today_visitors = shop.get("today_visitors", 0) if shop.get("today_date") == today else 0
    
    if daily_limit > 0 and today_visitors >= daily_limit:
        raise HTTPException(status_code=400, detail="Ce commerce a atteint sa limite de visiteurs pour aujourd'hui")
    
    # Check if user already visited today (allow multiple purchases but only one visit)
    today_start = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    existing_visit = await db.visits.find_one({
        "user_id": current_user["id"],
        "shop_id": shop["id"],
        "validated_at": {"$gte": today_start},
        "is_purchase": is_purchase
    })
    
    if existing_visit:
        if is_purchase:
            raise HTTPException(status_code=400, detail="Vous avez déjà validé un achat dans ce commerce aujourd'hui")
        else:
            raise HTTPException(status_code=400, detail="Vous avez déjà validé votre visite dans ce commerce aujourd'hui")
    
    # Create visit record with detailed scoring info
    visit_data = {
        "id": str(uuid.uuid4()),
        "user_id": current_user["id"],
        "shop_id": shop["id"],
        "shop_name": shop["name"],
        "reward_amount": reward_amount,
        "merchant_cost": merchant_cost,
        "score": score,
        "score_breakdown": score_result["breakdown"],
        "coefficient": price_result["coefficient"],
        "is_purchase": is_purchase,
        "validated_at": datetime.utcnow()
    }
    
    await db.visits.insert_one(visit_data)
    
    # Update user wallet
    new_balance = current_user["wallet_balance"] + reward_amount
    await db.users.update_one(
        {"id": current_user["id"]},
        {"$set": {"wallet_balance": new_balance}}
    )
    
    # Deduct credit from shop and update counters
    new_credit_balance = credit_balance - merchant_cost
    update_data = {
        "$set": {"credit_balance": new_credit_balance}
    }
    
    if shop.get("today_date") == today:
        update_data["$inc"] = {"today_visitors": 1}
    else:
        update_data["$set"]["today_visitors"] = 1
        update_data["$set"]["today_date"] = today
    
    await db.shops.update_one({"id": shop["id"]}, update_data)
    
    # Check for low credit and send notification to shop owner
    updated_shop = {"credit_balance": new_credit_balance, "id": shop["id"]}
    await check_and_notify_low_credit(updated_shop, shop["owner_id"])
    
    # Determine reward quality based on score
    if score >= 80:
        reward_type = "Visiteur Premium"
    elif score >= 50:
        reward_type = "Visiteur Qualifié"
    elif score >= 20:
        reward_type = "Visiteur Intéressé"
    else:
        reward_type = "Visiteur Lambda"
    
    if is_purchase:
        reward_type = "Achat - " + reward_type
    
    logger.info(f"Visit validated: user {current_user['id']} at shop {shop['name']}, score: {score}/100, reward: {reward_amount}€, merchant cost: {merchant_cost}€ ({reward_type})")
    
    return {
        "id": visit_data["id"],
        "shop_name": shop["name"],
        "reward_amount": reward_amount,
        "merchant_cost": merchant_cost,
        "score": score,
        "score_breakdown": score_result["breakdown"],
        "coefficient": price_result["coefficient"],
        "reward_type": reward_type,
        "is_purchase": is_purchase,
        "new_balance": new_balance
    }


class EstimateRewardRequest(BaseModel):
    shop_id: str
    user_criteria: Dict


@api_router.post("/visits/estimate")
async def estimate_visit_reward(request: EstimateRewardRequest, current_user: dict = Depends(get_current_user)):
    """
    Estimate the reward a visitor would receive for visiting a shop
    based on their current criteria.
    """
    shop = await db.shops.find_one({"id": request.shop_id})
    if not shop:
        raise HTTPException(status_code=404, detail="Commerce non trouvé")
    
    # Calculate visitor score
    score_result = calculate_visitor_score(request.user_criteria, shop)
    
    # Calculate price
    price_result = calculate_visit_price(score_result["score"], shop.get("categories", []))
    
    return {
        "shop_name": shop["name"],
        "score": score_result["score"],
        "max_score": 100,
        "score_breakdown": score_result["breakdown"],
        "coefficient": price_result["coefficient"],
        "merchant_price": price_result["merchant_price"],
        "visitor_reward": price_result["visitor_reward"],
        "reward_percentage": price_result["reward_percentage"]
    }


@api_router.get("/pricing/coefficients")
async def get_pricing_coefficients():
    """Get all commerce type coefficients for display"""
    return {
        "coefficients": COMMERCE_COEFFICIENTS,
        "scoring_criteria": SCORING_CRITERIA,
        "visitor_percentage": VISITOR_REWARD_PERCENTAGE * 100
    }


@api_router.get("/visits/history", response_model=List[Visit])
async def get_visit_history(current_user: dict = Depends(get_current_user)):
    visits = await db.visits.find({"user_id": current_user["id"]}).sort("validated_at", -1).to_list(1000)
    return [Visit(**visit) for visit in visits]

# ==================== WALLET ENDPOINTS ====================

# Promo codes configuration (not exposed in API)
PROMO_CODES = {
    "STREETGIFT": {
        "individual_amount": 5.0,  # 5€ for individuals
        "business_amount": 10.0,   # 10€ for businesses
        "max_uses_per_user": 1     # Can only be used once per user
    }
}

class PromoCodeRequest(BaseModel):
    code: str

@api_router.post("/wallet/apply-promo")
async def apply_promo_code_individual(request: PromoCodeRequest, current_user: dict = Depends(get_current_user)):
    """Apply a promo code to add credit to individual wallet"""
    if current_user.get("user_type") == "business":
        raise HTTPException(status_code=403, detail="Utilisez l'endpoint commerce pour les codes promo")
    
    code = request.code.upper().strip()
    
    if code not in PROMO_CODES:
        raise HTTPException(status_code=400, detail="Code promo invalide")
    
    promo = PROMO_CODES[code]
    
    # Check if user already used this code
    existing_use = await db.promo_uses.find_one({
        "user_id": current_user["id"],
        "code": code
    })
    
    if existing_use:
        raise HTTPException(status_code=400, detail="Vous avez déjà utilisé ce code promo")
    
    # Apply the promo
    amount = promo["individual_amount"]
    new_balance = current_user["wallet_balance"] + amount
    
    await db.users.update_one(
        {"id": current_user["id"]},
        {"$set": {"wallet_balance": new_balance}}
    )
    
    # Record the use
    await db.promo_uses.insert_one({
        "id": str(uuid.uuid4()),
        "user_id": current_user["id"],
        "code": code,
        "amount": amount,
        "type": "individual",
        "created_at": datetime.utcnow()
    })
    
    logger.info(f"Promo code {code} applied for user {current_user['id']}: +{amount}€")
    
    return {
        "success": True,
        "amount": amount,
        "new_balance": new_balance,
        "message": f"Code promo appliqué ! +{amount}€ ajoutés à votre portefeuille"
    }

@api_router.post("/business/apply-promo")
async def apply_promo_code_business(request: PromoCodeRequest, current_user: dict = Depends(get_current_user)):
    """Apply a promo code to add credit to business account"""
    if current_user.get("user_type") != "business":
        raise HTTPException(status_code=403, detail="Réservé aux comptes commerce")
    
    code = request.code.upper().strip()
    
    if code not in PROMO_CODES:
        raise HTTPException(status_code=400, detail="Code promo invalide")
    
    promo = PROMO_CODES[code]
    
    # Get the shop
    shop = await db.shops.find_one({"owner_id": current_user["id"]})
    if not shop:
        raise HTTPException(status_code=404, detail="Commerce non trouvé")
    
    # Check if user already used this code
    existing_use = await db.promo_uses.find_one({
        "user_id": current_user["id"],
        "code": code
    })
    
    if existing_use:
        raise HTTPException(status_code=400, detail="Vous avez déjà utilisé ce code promo")
    
    # Apply the promo
    amount = promo["business_amount"]
    new_balance = shop.get("credit_balance", 0) + amount
    
    await db.shops.update_one(
        {"id": shop["id"]},
        {"$set": {"credit_balance": new_balance}}
    )
    
    # Record the use
    await db.promo_uses.insert_one({
        "id": str(uuid.uuid4()),
        "user_id": current_user["id"],
        "shop_id": shop["id"],
        "code": code,
        "amount": amount,
        "type": "business",
        "created_at": datetime.utcnow()
    })
    
    logger.info(f"Promo code {code} applied for business {shop['name']}: +{amount}€")
    
    return {
        "success": True,
        "amount": amount,
        "new_balance": new_balance,
        "message": f"Code promo appliqué ! +{amount}€ ajoutés à votre crédit"
    }

@api_router.delete("/business/my-shop")
async def delete_my_shop(current_user: dict = Depends(get_current_user)):
    """Delete the current user's shop and account"""
    if current_user.get("user_type") != "business":
        raise HTTPException(status_code=403, detail="Réservé aux comptes commerce")
    
    # Get the shop
    shop = await db.shops.find_one({"owner_id": current_user["id"]})
    if not shop:
        raise HTTPException(status_code=404, detail="Commerce non trouvé")
    
    # Delete all visits associated with this shop
    await db.visits.delete_many({"shop_id": shop["id"]})
    
    # Delete the shop
    await db.shops.delete_one({"id": shop["id"]})
    
    # Delete the user account
    await db.users.delete_one({"id": current_user["id"]})
    
    # Delete any promo uses
    await db.promo_uses.delete_many({"shop_id": shop["id"]})
    
    logger.info(f"Shop {shop['name']} and user {current_user['id']} deleted")
    
    return {
        "success": True,
        "message": "Votre commerce et votre compte ont été supprimés avec succès"
    }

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

# ==================== VOICE SEARCH ENDPOINT ====================

# Available criteria for matching (updated with new criteria)
AVAILABLE_CATEGORIES = list(CATEGORY_PRICING.keys())
AVAILABLE_EVENTS = [
    "Mariage", "Anniversaire", "Baptême", "Soirée", "Rentrée scolaire",
    "Naissance", "Noël", "Soldes", "Saint-Valentin", "Fête des mères",
    "Été", "Hiver", "Cadeau dernière minute", "Besoin immédiat"
]
AVAILABLE_DISTANCES = ["0 – 50 m (1mn)", "50 – 150 m (3mn)", "150 – 300 m (6mn)", "300 – 500 m (10mn)"]
AVAILABLE_AGES = [
    "0 – 12 mois", "0 - 1 an", "1 - 2 ans", "3 - 5 ans", "6 - 8 ans", "9 - 11 ans",
    "12 - 14 ans", "15 - 17 ans", "18 – 24 ans", "25 – 34 ans", "35 – 44 ans",
    "45 – 54 ans", "55 – 64 ans", "65+ ans"
]
AVAILABLE_BUDGETS = ["< 20 €", "20 – 50 €", "50 – 100 €", "100 – 300 €", "300 – 1 000 €", "> 1 000 €"]
AVAILABLE_GENDERS = ["Femme", "Homme", "Non genré", "Mixte"]
AVAILABLE_WEATHER = ["Pluie", "Froid", "Canicule", "Vent", "Soleil", "Jour", "Nuit", "Neige"]
AVAILABLE_BEHAVIORAL = ["Touriste", "Habitué", "Première fois", "Pressé", "Flâneur", "En pause déjeuner"]
AVAILABLE_SIZES = [
    "XXS", "XS", "S", "M", "L", "XL", "XXL", "3XL+",
    "32", "34", "36", "38", "40", "42", "44", "46", "48+",
    "W28", "W30", "W32", "W34", "W36", "W38+",
    "85A", "85B", "85C", "90A", "90B", "90C", "95A", "95B", "95C"
]

@api_router.post("/voice/analyze")
async def analyze_voice_search(file: UploadFile = File(...)):
    """Analyze voice input to extract search criteria"""
    try:
        from emergentintegrations.llm.openai import OpenAISpeechToText
        
        if not EMERGENT_LLM_KEY:
            raise HTTPException(status_code=500, detail="API key not configured")
        
        # Determine file extension from content type or filename
        content_type = file.content_type or ""
        filename = file.filename or "audio.wav"
        
        if "webm" in content_type or filename.endswith(".webm"):
            suffix = ".webm"
        elif "mp3" in content_type or filename.endswith(".mp3"):
            suffix = ".mp3"
        elif "ogg" in content_type or filename.endswith(".ogg"):
            suffix = ".ogg"
        elif "m4a" in content_type or filename.endswith(".m4a"):
            suffix = ".m4a"
        else:
            suffix = ".wav"
        
        # Save uploaded file temporarily with correct extension
        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as temp_file:
            content = await file.read()
            temp_file.write(content)
            temp_path = temp_file.name
        
        logger.info(f"Voice file saved: {temp_path}, content_type: {content_type}, filename: {filename}")
        
        try:
            # Transcribe audio
            stt = OpenAISpeechToText(api_key=EMERGENT_LLM_KEY)
            with open(temp_path, "rb") as audio_file:
                transcription = await stt.transcribe(
                    file=audio_file,
                    model="whisper-1",
                    language="fr",
                    response_format="json"
                )
            
            transcribed_text = transcription.text
            # Remove trailing punctuation (periods, etc.)
            transcribed_text = transcribed_text.rstrip('.!?,:; ')
            logger.info(f"Transcribed text: {transcribed_text}")
            
            # Return transcription directly (to be used as search query)
            # The frontend will use this text in the criteria search field
            return {
                "transcription": transcribed_text,
                "success": True
            }
            
        finally:
            # Clean up temp file
            os.unlink(temp_path)
            
    except ImportError as e:
        logger.error(f"Import error: {e}")
        raise HTTPException(status_code=500, detail="Voice service not available")
    except Exception as e:
        logger.error(f"Voice analysis error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# ==================== SEED DATA ENDPOINT ====================

@api_router.post("/seed")
async def seed_data():
    """Seed the database with demo shops"""
    return {"message": "Les commerces sont maintenant créés par les utilisateurs business"}


# ==================== ADMIN GEOCODING ====================

@api_router.post("/admin/geocode-all")
async def geocode_all_shops():
    """
    Admin endpoint to geocode all shops that don't have coordinates.
    Rate-limited to 1 request per second to respect Nominatim's usage policy.
    """
    import asyncio
    
    # Find all shops without valid coordinates
    shops_to_geocode = await db.shops.find({
        "$or": [
            {"latitude": None},
            {"longitude": None},
            {"latitude": {"$exists": False}},
            {"longitude": {"$exists": False}}
        ],
        "address": {"$exists": True, "$ne": "", "$ne": None}
    }).to_list(2000)
    
    results = {
        "total": len(shops_to_geocode),
        "success": 0,
        "failed": 0,
        "details": []
    }
    
    for shop in shops_to_geocode:
        address = shop.get("address", "")
        if not address or len(address) < 5:
            results["failed"] += 1
            results["details"].append({
                "shop_id": shop.get("id"),
                "name": shop.get("name"),
                "status": "skipped - no valid address"
            })
            continue
        
        # Geocode the address
        coords = await geocode_address(address)
        
        if coords:
            # Update the shop with coordinates and set is_configured
            update_data = {
                "latitude": coords[0],
                "longitude": coords[1]
            }
            
            # Also set is_configured if name and address exist
            if shop.get("name"):
                update_data["is_configured"] = True
            
            await db.shops.update_one(
                {"id": shop["id"]},
                {"$set": update_data}
            )
            results["success"] += 1
            results["details"].append({
                "shop_id": shop.get("id"),
                "name": shop.get("name"),
                "address": address,
                "coordinates": coords,
                "status": "success"
            })
        else:
            results["failed"] += 1
            results["details"].append({
                "shop_id": shop.get("id"),
                "name": shop.get("name"),
                "address": address,
                "status": "failed - could not geocode"
            })
        
        # Rate limit: wait 1 second between requests (Nominatim policy)
        await asyncio.sleep(1.1)
    
    return results


@api_router.post("/admin/fix-shop/{phone}")
async def fix_single_shop(phone: str):
    """
    Admin endpoint to fix a single shop's coordinates and is_configured flag.
    """
    shop = await db.shops.find_one({"phone": phone})
    if not shop:
        raise HTTPException(status_code=404, detail="Commerce non trouvé")
    
    address = shop.get("address", "")
    if not address:
        raise HTTPException(status_code=400, detail="Le commerce n'a pas d'adresse")
    
    # Geocode the address
    coords = await geocode_address(address)
    
    if not coords:
        raise HTTPException(status_code=400, detail=f"Impossible de géocoder l'adresse: {address}")
    
    # Update the shop
    update_data = {
        "latitude": coords[0],
        "longitude": coords[1],
        "is_configured": True if shop.get("name") else False
    }
    
    await db.shops.update_one(
        {"id": shop["id"]},
        {"$set": update_data}
    )
    
    updated_shop = await db.shops.find_one({"id": shop["id"]})
    return {
        "message": "Commerce mis à jour avec succès",
        "shop": serialize_doc(updated_shop)
    }


# ==================== NOTIFICATIONS ====================

class Notification(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    title: str
    message: str
    notification_type: str  # "low_credit", "visit", "payment", "system"
    is_read: bool = False
    created_at: datetime = Field(default_factory=datetime.utcnow)


async def create_notification(user_id: str, title: str, message: str, notification_type: str):
    """Helper function to create a notification"""
    notification = {
        "id": str(uuid.uuid4()),
        "user_id": user_id,
        "title": title,
        "message": message,
        "notification_type": notification_type,
        "is_read": False,
        "created_at": datetime.utcnow()
    }
    await db.notifications.insert_one(notification)
    return notification


async def check_and_notify_low_credit(shop: dict, owner_id: str):
    """Check if credit balance is low and create notification if needed"""
    LOW_CREDIT_THRESHOLD = 10.0
    
    credit_balance = shop.get("credit_balance", 0)
    if credit_balance < LOW_CREDIT_THRESHOLD:
        # Check if a low_credit notification was already sent today
        today = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
        existing = await db.notifications.find_one({
            "user_id": owner_id,
            "notification_type": "low_credit",
            "created_at": {"$gte": today}
        })
        
        if not existing:
            await create_notification(
                user_id=owner_id,
                title="⚠️ Crédit faible",
                message=f"Votre solde crédit est de {credit_balance:.2f}€. Rechargez pour continuer à recevoir des visiteurs.",
                notification_type="low_credit"
            )
            logger.info(f"Low credit notification sent for shop {shop['id']} (balance: {credit_balance}€)")


@api_router.get("/notifications")
async def get_notifications(current_user: dict = Depends(get_current_user)):
    """Get user's notifications"""
    notifications = await db.notifications.find(
        {"user_id": current_user["id"]}
    ).sort("created_at", -1).to_list(50)
    return serialize_docs(notifications)


@api_router.get("/notifications/unread-count")
async def get_unread_count(current_user: dict = Depends(get_current_user)):
    """Get count of unread notifications"""
    count = await db.notifications.count_documents({
        "user_id": current_user["id"],
        "is_read": False
    })
    return {"unread_count": count}


@api_router.put("/notifications/{notification_id}/read")
async def mark_notification_read(notification_id: str, current_user: dict = Depends(get_current_user)):
    """Mark a notification as read"""
    result = await db.notifications.update_one(
        {"id": notification_id, "user_id": current_user["id"]},
        {"$set": {"is_read": True}}
    )
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Notification non trouvée")
    return {"success": True}


@api_router.put("/notifications/read-all")
async def mark_all_notifications_read(current_user: dict = Depends(get_current_user)):
    """Mark all notifications as read"""
    await db.notifications.update_many(
        {"user_id": current_user["id"]},
        {"$set": {"is_read": True}}
    )
    return {"success": True}


# ==================== SEED COMMERCES FROM CSV ====================

@api_router.post("/admin/seed-commerces")
async def seed_commerces_from_csv():
    """
    Seed the database with commerces from the Strasbourg CSV file.
    This is a one-time operation.
    """
    import csv
    import io
    import httpx
    
    CSV_URL = "https://customer-assets.emergentagent.com/job_32560a62-4bd2-435a-bd57-371eea36991b/artifacts/ehr14v32_Commerces%20Strasbourg%20%231%20-%20tous_commerces_strasbourg.csv"
    
    try:
        # Download CSV
        async with httpx.AsyncClient() as client:
            response = await client.get(CSV_URL)
            response.raise_for_status()
            csv_content = response.text
        
        # Parse CSV
        reader = csv.DictReader(io.StringIO(csv_content))
        
        created_users = 0
        created_shops = 0
        skipped = 0
        
        for row in reader:
            categorie = row.get("categorie", "").strip()
            nom = row.get("nom", "").strip()
            adresse = row.get("adresse", "").strip()
            telephone = row.get("telephone", "").strip()
            password = row.get("password", "").strip()
            
            # Skip rows with missing essential data
            if not nom or not telephone or not password:
                skipped += 1
                continue
            
            # Add leading "0" to phone number
            if not telephone.startswith("0"):
                telephone = "0" + telephone
            
            # Check if user already exists
            existing_user = await db.users.find_one({"phone": telephone})
            if existing_user:
                skipped += 1
                continue
            
            # Create user
            user_id = str(uuid.uuid4())
            user_dict = {
                "id": user_id,
                "phone": telephone,
                "first_name": nom[:50] if len(nom) > 50 else nom,  # Use shop name as first name
                "user_type": "business",
                "password_hash": get_password_hash(password),
                "wallet_balance": 0.0,
                "created_at": datetime.utcnow()
            }
            await db.users.insert_one(user_dict)
            created_users += 1
            
            # Create shop
            shop_id = str(uuid.uuid4())
            shop_dict = {
                "id": shop_id,
                "owner_id": user_id,
                "name": nom,
                "description": f"Commerce de type {categorie} à Strasbourg",
                "products": [],
                "categories": [categorie] if categorie else [],
                "budgets": [],
                "events": [],
                "brands": [],
                "sizes": [],
                "distances": [],
                "behavioral": [],
                "weather": [],
                "ages": [],
                "genders": [],
                "promos": [],
                "address": adresse,
                "latitude": 48.5734,  # Default to Strasbourg center
                "longitude": 7.7521,
                "phone": telephone,
                "credit_balance": 0.0,
                "reward_amount": 0.15,
                "opening_hours": None,
                "daily_visitor_limit": 0,
                "is_configured": True if (nom and adresse) else False,
                "daily_qr_code": None,
                "daily_qr_date": None,
                "expected_visitors": 0,
                "remaining_visitors": 0,
                "today_visitors": 0,
                "today_date": None,
                "created_at": datetime.utcnow()
            }
            await db.shops.insert_one(shop_dict)
            created_shops += 1
        
        logger.info(f"Seeding complete: {created_users} users, {created_shops} shops, {skipped} skipped")
        
        return {
            "success": True,
            "message": f"Import terminé avec succès",
            "created_users": created_users,
            "created_shops": created_shops,
            "skipped": skipped
        }
        
    except Exception as e:
        logger.error(f"Error seeding commerces: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Erreur lors de l'import: {str(e)}")

# ==================== HEALTH CHECK ====================

@api_router.get("/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.utcnow().isoformat()}

@api_router.get("/universal-qr")
async def get_universal_qr_code():
    """Get the universal QR code that all visitors scan"""
    return {
        "qr_code": UNIVERSAL_QR_CODE,
        "description": "QR code universel à scanner par les visiteurs"
    }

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
