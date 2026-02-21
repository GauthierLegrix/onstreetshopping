#!/usr/bin/env python3
"""
Create Individual User for Map Screen Testing
As requested in review_request - creates specific user with phone "0611111111", first_name "Marie", password "test123"
"""

import requests
import json
import sys
from datetime import datetime

# Configuration from request
BACKEND_URL = "https://local-commerce-stage.preview.emergentagent.com/api"
TEST_USER = {
    "phone": "0611111111",
    "first_name": "Marie", 
    "password": "test123",
    "user_type": "individual"
}

class TestUserCreator:
    def __init__(self):
        self.auth_token = None
        self.user_data = None
        
    def log_result(self, operation, success, message="", data=None):
        """Log operation results"""
        status = "✅ SUCCESS" if success else "❌ FAILED"
        print(f"{status} {operation}")
        if message:
            print(f"   {message}")
        if data and not success:
            print(f"   Error Data: {json.dumps(data, indent=2)}")
    
    def create_individual_user(self):
        """Create the specific individual user for map testing"""
        print(f"🚀 Creating Individual User for Map Screen Testing")
        print(f"🔗 Backend URL: {BACKEND_URL}")
        print(f"📱 User Details: {TEST_USER['first_name']} ({TEST_USER['phone']})")
        print("="*60)
        
        # Step 1: Register new individual user
        try:
            payload = {
                "phone": TEST_USER["phone"],
                "first_name": TEST_USER["first_name"],
                "password": TEST_USER["password"],
                "user_type": TEST_USER["user_type"]
            }
            
            print(f"\n1️⃣ Registering individual user...")
            response = requests.post(
                f"{BACKEND_URL}/auth/register",
                json=payload,
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                if "access_token" in data and "user" in data:
                    self.auth_token = data["access_token"]
                    self.user_data = data["user"]
                    self.log_result("User Registration", True, 
                        f"Individual user created successfully. User ID: {self.user_data['id']}")
                    print(f"   📞 Phone: {self.user_data['phone']}")
                    print(f"   👤 Name: {self.user_data['first_name']}")
                    print(f"   🔑 Access Token: {self.auth_token[:30]}...")
                    return True
                else:
                    self.log_result("User Registration", False, "Missing access_token or user in response", data)
                    return False
            elif response.status_code == 400:
                error_data = response.json()
                if "phone" in str(error_data).lower() and "exists" in str(error_data).lower():
                    self.log_result("User Registration", True, "User already exists - will attempt login")
                    return self.login_existing_user()
                else:
                    self.log_result("User Registration", False, f"Registration failed: {error_data}")
                    return False
            else:
                self.log_result("User Registration", False, f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_result("User Registration", False, f"Request failed: {str(e)}")
            return False
    
    def login_existing_user(self):
        """Login with existing user credentials"""
        try:
            payload = {
                "phone": TEST_USER["phone"],
                "password": TEST_USER["password"]
            }
            
            print(f"\n🔄 Attempting login for existing user...")
            response = requests.post(
                f"{BACKEND_URL}/auth/login",
                json=payload,
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                if "access_token" in data and "user" in data:
                    self.auth_token = data["access_token"]
                    self.user_data = data["user"]
                    self.log_result("User Login", True, 
                        f"Login successful for existing user: {self.user_data['first_name']}")
                    print(f"   📞 Phone: {self.user_data['phone']}")
                    print(f"   👤 Name: {self.user_data['first_name']}")
                    print(f"   🔑 Access Token: {self.auth_token[:30]}...")
                    return True
                else:
                    self.log_result("User Login", False, "Missing access_token or user in response", data)
                    return False
            else:
                self.log_result("User Login", False, f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_result("User Login", False, f"Request failed: {str(e)}")
            return False
    
    def get_wallet_balance(self):
        """Get the user's wallet balance - Step 2"""
        if not self.auth_token:
            self.log_result("Get Wallet Balance", False, "No auth token available")
            return False
            
        try:
            print(f"\n2️⃣ Getting user's wallet balance...")
            headers = {"Authorization": f"Bearer {self.auth_token}"}
            response = requests.get(f"{BACKEND_URL}/wallet/balance", headers=headers, timeout=10)
            
            if response.status_code == 200:
                balance_data = response.json()
                if "balance" in balance_data:
                    balance = balance_data["balance"]
                    self.log_result("Get Wallet Balance", True, 
                        f"Current wallet balance: {balance}€")
                    return True, balance
                else:
                    self.log_result("Get Wallet Balance", False, "Invalid balance data structure", balance_data)
                    return False, None
            else:
                self.log_result("Get Wallet Balance", False, f"HTTP {response.status_code}: {response.text}")
                return False, None
                
        except Exception as e:
            self.log_result("Get Wallet Balance", False, f"Request failed: {str(e)}")
            return False, None
    
    def get_available_shops(self):
        """Get available shops - Step 3"""
        try:
            print(f"\n3️⃣ Getting available shops...")
            response = requests.get(f"{BACKEND_URL}/shops", timeout=10)
            
            if response.status_code == 200:
                shops = response.json()
                if isinstance(shops, list) and len(shops) > 0:
                    self.log_result("Get Available Shops", True, 
                        f"Retrieved {len(shops)} available shops")
                    
                    # Display first few shops for verification
                    print(f"   📍 Sample Shops:")
                    for i, shop in enumerate(shops[:3]):
                        print(f"      {i+1}. {shop.get('name', 'Unknown')} - {shop.get('reward_amount', 0)}€")
                        if 'latitude' in shop and 'longitude' in shop:
                            print(f"         📍 Location: ({shop['latitude']}, {shop['longitude']})")
                    
                    return True, shops
                else:
                    self.log_result("Get Available Shops", False, f"No shops available or invalid data structure")
                    return False, []
            else:
                self.log_result("Get Available Shops", False, f"HTTP {response.status_code}: {response.text}")
                return False, []
                
        except Exception as e:
            self.log_result("Get Available Shops", False, f"Request failed: {str(e)}")
            return False, []
    
    def run_test_user_creation(self):
        """Execute the complete test user creation flow"""
        print(f"🎯 Starting Individual User Creation for Map Screen Testing")
        print(f"⏰ Started at: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
        print("="*60)
        
        # Step 1: Create/Login user
        if not self.create_individual_user():
            print("\n❌ CRITICAL: Failed to create or login individual user!")
            return False
        
        # Step 2: Get wallet balance
        balance_success, balance = self.get_wallet_balance()
        if not balance_success:
            print("\n⚠️ WARNING: Could not retrieve wallet balance")
        
        # Step 3: Get available shops
        shops_success, shops = self.get_available_shops()
        if not shops_success:
            print("\n⚠️ WARNING: Could not retrieve available shops")
        
        # Final Summary
        print("\n" + "="*60)
        print("📋 INDIVIDUAL USER CREATION SUMMARY")
        print("="*60)
        
        if self.user_data and self.auth_token:
            print(f"✅ Individual user successfully created/verified!")
            print(f"📞 Phone: {TEST_USER['phone']}")
            print(f"🔑 Password: {TEST_USER['password']}")
            print(f"👤 Name: {self.user_data['first_name']}")
            print(f"🆔 User ID: {self.user_data['id']}")
            print(f"💰 Wallet Balance: {balance if balance_success else 'N/A'}€")
            print(f"🏪 Available Shops: {len(shops) if shops_success else 'N/A'}")
            
            print(f"\n🔐 Login Credentials for Map Screen Testing:")
            print(f"   Phone: {TEST_USER['phone']}")
            print(f"   Password: {TEST_USER['password']}")
            
            return True
        else:
            print(f"❌ Failed to create individual user for map screen testing")
            return False

def main():
    creator = TestUserCreator()
    success = creator.run_test_user_creation()
    
    if success:
        print(f"\n🎉 Individual user ready for map screen testing!")
        sys.exit(0)
    else:
        print(f"\n💥 Failed to create individual user for testing")
        sys.exit(1)

if __name__ == "__main__":
    main()