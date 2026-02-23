#!/usr/bin/env python3
"""
Script to import business accounts from CSV file
"""

import asyncio
import csv
import sys
import os
from pathlib import Path

# Add parent directory to path for imports
sys.path.insert(0, str(Path(__file__).parent))

from motor.motor_asyncio import AsyncIOMotorClient
from passlib.context import CryptContext
from datetime import datetime
import uuid
import hashlib
import string

# Load environment
from dotenv import load_dotenv
load_dotenv(Path(__file__).parent / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ.get('DB_NAME', 'onstreet_shopping')]

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def generate_daily_code(shop_id: str, date: datetime = None) -> str:
    """Generate a unique 5-character daily code for a shop based on the date"""
    if date is None:
        date = datetime.utcnow()
    
    date_str = date.strftime("%Y-%m-%d")
    seed_string = f"{shop_id}-{date_str}-onstreet-secret"
    
    hash_obj = hashlib.sha256(seed_string.encode())
    hash_hex = hash_obj.hexdigest()
    
    chars = string.ascii_uppercase + string.digits
    code = ""
    for i in range(5):
        index = int(hash_hex[i*2:i*2+2], 16) % len(chars)
        code += chars[index]
    
    return code

async def import_commerces(csv_file: str):
    """Import commerces from CSV file"""
    
    print(f"Reading CSV file: {csv_file}")
    
    # Read CSV file
    with open(csv_file, 'r', encoding='utf-8') as f:
        reader = csv.DictReader(f)
        rows = list(reader)
    
    print(f"Found {len(rows)} commerces to import")
    
    imported = 0
    skipped = 0
    errors = 0
    
    for i, row in enumerate(rows):
        try:
            # Extract data from CSV
            category = row.get('Catégorie', '').strip()
            name = row.get('Nom du commerce', '').strip()
            address = row.get('Adresse', '').strip()
            postal_code = row.get('Code postal', '').strip()
            city = row.get('Ville', '').strip()
            phone = row.get('Téléphone', '').strip()
            password = row.get('Mot de passe', '').strip()
            
            # Skip if no name or phone
            if not name or not phone:
                print(f"  [{i+1}] Skipping: missing name or phone - {name} / {phone}")
                skipped += 1
                continue
            
            # Clean phone number (remove spaces, dashes)
            phone = phone.replace(' ', '').replace('-', '').replace('.', '')
            
            # Check if user with this phone already exists
            existing_user = await db.users.find_one({"phone": phone})
            if existing_user:
                print(f"  [{i+1}] Skipping: phone already exists - {name} ({phone})")
                skipped += 1
                continue
            
            # Create user ID
            user_id = str(uuid.uuid4())
            shop_id = str(uuid.uuid4())
            
            # Hash password
            hashed_password = pwd_context.hash(password)
            
            # Create user document
            user_doc = {
                "id": user_id,
                "phone": phone,
                "first_name": name,
                "password": hashed_password,
                "user_type": "business",
                "wallet_balance": 0.0,
                "created_at": datetime.utcnow().isoformat(),
                "used_promo_codes": []
            }
            
            # Create shop document
            full_address = f"{address}, {postal_code} {city}" if address else f"{postal_code} {city}"
            
            shop_doc = {
                "id": shop_id,
                "owner_id": user_id,
                "name": name,
                "address": full_address,
                "postal_code": postal_code,
                "city": city,
                "categories": [category] if category else [],
                "credit_balance": 10.0,  # 10€ initial credit
                "daily_visitor_limit": 0,
                "today_visitors": 0,
                "fixed_qr_code": f"SHOP-{shop_id}",
                "daily_code": generate_daily_code(shop_id),
                "daily_code_date": datetime.utcnow().strftime("%Y-%m-%d"),
                "created_at": datetime.utcnow().isoformat(),
                "phone": phone,
                "is_active": True,
                "used_promo_codes": []
            }
            
            # Insert user and shop
            await db.users.insert_one(user_doc)
            await db.shops.insert_one(shop_doc)
            
            imported += 1
            if imported % 50 == 0:
                print(f"  Imported {imported} commerces...")
            
        except Exception as e:
            print(f"  [{i+1}] Error importing {row.get('Nom du commerce', 'Unknown')}: {e}")
            errors += 1
    
    print(f"\n=== Import Complete ===")
    print(f"Imported: {imported}")
    print(f"Skipped: {skipped}")
    print(f"Errors: {errors}")
    print(f"Total processed: {imported + skipped + errors}")
    
    return imported, skipped, errors

async def main():
    csv_file = sys.argv[1] if len(sys.argv) > 1 else "/tmp/commerces.csv"
    await import_commerces(csv_file)

if __name__ == "__main__":
    asyncio.run(main())
