import requests
import time
from pymongo import MongoClient

client = MongoClient('mongodb://localhost:27017')
db = client['test_database']

def geocode_address(address):
    try:
        url = "https://nominatim.openstreetmap.org/search"
        params = {"q": address, "format": "json", "limit": 1}
        headers = {"User-Agent": "OnStreetShopping/1.0"}
        response = requests.get(url, params=params, headers=headers, timeout=10)
        data = response.json()
        if data:
            return float(data[0]["lat"]), float(data[0]["lon"])
    except:
        pass
    return None, None

shops = list(db.shops.find({
    "latitude": 48.5734,
    "longitude": 7.7521,
    "address": {"$exists": True, "$ne": ""}
}))

print(f"Geocoding {len(shops)} shops...")

for i, shop in enumerate(shops):
    address = shop.get("address", "")
    if not address:
        continue
    lat, lng = geocode_address(address)
    if lat and lng:
        db.shops.update_one({"id": shop["id"]}, {"$set": {"latitude": lat, "longitude": lng}})
    time.sleep(1.1)
    if (i + 1) % 10 == 0:
        print(f"{i+1}/{len(shops)}")

print("DONE")
