#!/usr/bin/env python3
"""
Backend API Testing for On Street Shopping Mobile App
Tests all backend APIs following the requested test flow
"""

import requests
import json
import sys
from datetime import datetime

# Configuration
BACKEND_URL = "https://visiteur-rewards-app.preview.emergentagent.com/api"
TEST_USER = {
    "phone": "+33612345678",
    "first_name": "Marie",
    "password": "motdepasse123"
}
BUSINESS_USER = {
    "phone": "0698765432",
    "first_name": "TestBusiness", 
    "password": "test123",
    "user_type": "business"
}

# Valid QR codes for testing
VALID_QR_CODES = ["PAINORE001", "PETITPAR002", "MOTSPAGES003"]

class BackendTester:
    def __init__(self):
        self.auth_token = None
        self.user_data = None
        self.business_auth_token = None
        self.business_user_data = None
        self.test_results = {}
        
    def log_test(self, test_name, success, message="", data=None):
        """Log test results"""
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"\n{status} {test_name}")
        if message:
            print(f"   {message}")
        if data and not success:
            print(f"   Data: {data}")
        
        self.test_results[test_name] = {
            "success": success,
            "message": message,
            "data": data
        }
    
    def test_health_check(self):
        """Test basic connectivity"""
        try:
            response = requests.get(f"{BACKEND_URL}/health", timeout=10)
            if response.status_code == 200:
                data = response.json()
                self.log_test("Health Check", True, f"Backend is healthy at {BACKEND_URL}")
                return True
            else:
                self.log_test("Health Check", False, f"HTTP {response.status_code}: {response.text}")
                return False
        except Exception as e:
            self.log_test("Health Check", False, f"Connection failed: {str(e)}")
            return False
    
    def test_user_registration(self):
        """Test POST /api/auth/register"""
        try:
            payload = {
                "phone": TEST_USER["phone"],
                "first_name": TEST_USER["first_name"], 
                "password": TEST_USER["password"]
            }
            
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
                    self.log_test("User Registration", True, 
                        f"User registered successfully. ID: {self.user_data['id']}")
                    return True
                else:
                    self.log_test("User Registration", False, "Missing access_token or user in response", data)
                    return False
            elif response.status_code == 400:
                # User might already exist - try to continue with login
                self.log_test("User Registration", True, "User already exists - proceeding with login test")
                return True
            else:
                self.log_test("User Registration", False, f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_test("User Registration", False, f"Request failed: {str(e)}")
            return False
    
    def test_user_login(self):
        """Test POST /api/auth/login"""
        try:
            payload = {
                "phone": TEST_USER["phone"],
                "password": TEST_USER["password"]
            }
            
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
                    self.log_test("User Login", True, 
                        f"Login successful. Token received for user: {self.user_data['first_name']}")
                    return True
                else:
                    self.log_test("User Login", False, "Missing access_token or user in response", data)
                    return False
            else:
                self.log_test("User Login", False, f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_test("User Login", False, f"Request failed: {str(e)}")
            return False
    
    def test_get_current_user(self):
        """Test GET /api/auth/me"""
        if not self.auth_token:
            self.log_test("Get Current User", False, "No auth token available")
            return False
            
        try:
            headers = {"Authorization": f"Bearer {self.auth_token}"}
            response = requests.get(f"{BACKEND_URL}/auth/me", headers=headers, timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                if "id" in data and "phone" in data and "wallet_balance" in data:
                    self.log_test("Get Current User", True, 
                        f"User info retrieved. Balance: {data['wallet_balance']}€")
                    return True
                else:
                    self.log_test("Get Current User", False, "Invalid user data structure", data)
                    return False
            else:
                self.log_test("Get Current User", False, f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_test("Get Current User", False, f"Request failed: {str(e)}")
            return False
    
    def test_get_shops(self):
        """Test GET /api/shops"""
        try:
            response = requests.get(f"{BACKEND_URL}/shops", timeout=10)
            
            if response.status_code == 200:
                shops = response.json()
                if isinstance(shops, list) and len(shops) >= 8:
                    # Check shop structure
                    shop = shops[0]
                    required_fields = ["id", "name", "description", "qr_code", "reward_amount", "latitude", "longitude"]
                    if all(field in shop for field in required_fields):
                        self.log_test("Get All Shops", True, 
                            f"Retrieved {len(shops)} shops with correct structure")
                        return True, shops
                    else:
                        missing = [f for f in required_fields if f not in shop]
                        self.log_test("Get All Shops", False, f"Missing fields: {missing}", shop)
                        return False, []
                else:
                    self.log_test("Get All Shops", False, f"Expected ≥8 shops, got {len(shops) if isinstance(shops, list) else 'invalid data'}")
                    return False, []
            else:
                self.log_test("Get All Shops", False, f"HTTP {response.status_code}: {response.text}")
                return False, []
                
        except Exception as e:
            self.log_test("Get All Shops", False, f"Request failed: {str(e)}")
            return False, []
    
    def test_get_shop_by_id(self, shops):
        """Test GET /api/shops/{shop_id}"""
        if not shops:
            self.log_test("Get Shop by ID", False, "No shops available for testing")
            return False
            
        try:
            test_shop = shops[0]
            shop_id = test_shop["id"]
            
            response = requests.get(f"{BACKEND_URL}/shops/{shop_id}", timeout=10)
            
            if response.status_code == 200:
                shop = response.json()
                if shop["id"] == shop_id and shop["name"] == test_shop["name"]:
                    self.log_test("Get Shop by ID", True, 
                        f"Retrieved shop: {shop['name']}")
                    return True
                else:
                    self.log_test("Get Shop by ID", False, "Shop data mismatch", shop)
                    return False
            else:
                self.log_test("Get Shop by ID", False, f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_test("Get Shop by ID", False, f"Request failed: {str(e)}")
            return False
    
    def test_validate_qr_visit(self, qr_code):
        """Test POST /api/visits/validate"""
        if not self.auth_token:
            self.log_test(f"Validate QR Visit ({qr_code})", False, "No auth token available")
            return False
            
        try:
            headers = {"Authorization": f"Bearer {self.auth_token}"}
            payload = {"qr_code": qr_code}
            
            response = requests.post(
                f"{BACKEND_URL}/visits/validate",
                json=payload,
                headers=headers,
                timeout=10
            )
            
            if response.status_code == 200:
                visit = response.json()
                if "id" in visit and "shop_name" in visit and "reward_amount" in visit:
                    self.log_test(f"Validate QR Visit ({qr_code})", True, 
                        f"Visit validated at {visit['shop_name']}, reward: {visit['reward_amount']}€")
                    return True
                else:
                    self.log_test(f"Validate QR Visit ({qr_code})", False, "Invalid visit data structure", visit)
                    return False
            else:
                self.log_test(f"Validate QR Visit ({qr_code})", False, f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_test(f"Validate QR Visit ({qr_code})", False, f"Request failed: {str(e)}")
            return False
    
    def test_duplicate_visit_prevention(self, qr_code):
        """Test duplicate visit prevention for same QR code"""
        if not self.auth_token:
            self.log_test("Duplicate Visit Prevention", False, "No auth token available")
            return False
            
        try:
            headers = {"Authorization": f"Bearer {self.auth_token}"}
            payload = {"qr_code": qr_code}
            
            response = requests.post(
                f"{BACKEND_URL}/visits/validate",
                json=payload,
                headers=headers,
                timeout=10
            )
            
            # Should fail with 400 status
            if response.status_code == 400:
                error_msg = response.json().get("detail", "")
                if "déjà validé" in error_msg or "already" in error_msg.lower():
                    self.log_test("Duplicate Visit Prevention", True, 
                        "Correctly prevented duplicate visit")
                    return True
                else:
                    self.log_test("Duplicate Visit Prevention", False, f"Wrong error message: {error_msg}")
                    return False
            else:
                self.log_test("Duplicate Visit Prevention", False, 
                    f"Expected 400 error, got {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_test("Duplicate Visit Prevention", False, f"Request failed: {str(e)}")
            return False
    
    def test_visit_history(self):
        """Test GET /api/visits/history"""
        if not self.auth_token:
            self.log_test("Get Visit History", False, "No auth token available")
            return False
            
        try:
            headers = {"Authorization": f"Bearer {self.auth_token}"}
            response = requests.get(f"{BACKEND_URL}/visits/history", headers=headers, timeout=10)
            
            if response.status_code == 200:
                visits = response.json()
                if isinstance(visits, list):
                    if len(visits) > 0:
                        visit = visits[0]
                        if "id" in visit and "shop_name" in visit and "validated_at" in visit:
                            self.log_test("Get Visit History", True, 
                                f"Retrieved {len(visits)} visit(s)")
                            return True
                        else:
                            self.log_test("Get Visit History", False, "Invalid visit structure", visit)
                            return False
                    else:
                        self.log_test("Get Visit History", True, "No visits found (empty history)")
                        return True
                else:
                    self.log_test("Get Visit History", False, "Response is not a list", visits)
                    return False
            else:
                self.log_test("Get Visit History", False, f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_test("Get Visit History", False, f"Request failed: {str(e)}")
            return False
    
    def test_wallet_balance(self):
        """Test GET /api/wallet/balance"""
        if not self.auth_token:
            self.log_test("Get Wallet Balance", False, "No auth token available")
            return False
            
        try:
            headers = {"Authorization": f"Bearer {self.auth_token}"}
            response = requests.get(f"{BACKEND_URL}/wallet/balance", headers=headers, timeout=10)
            
            if response.status_code == 200:
                balance_data = response.json()
                if "balance" in balance_data and isinstance(balance_data["balance"], (int, float)):
                    self.log_test("Get Wallet Balance", True, 
                        f"Current balance: {balance_data['balance']}€")
                    return True
                else:
                    self.log_test("Get Wallet Balance", False, "Invalid balance data structure", balance_data)
                    return False
            else:
                self.log_test("Get Wallet Balance", False, f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_test("Get Wallet Balance", False, f"Request failed: {str(e)}")
            return False
    
    def test_wallet_transactions(self):
        """Test GET /api/wallet/transactions"""
        if not self.auth_token:
            self.log_test("Get Wallet Transactions", False, "No auth token available")
            return False
            
        try:
            headers = {"Authorization": f"Bearer {self.auth_token}"}
            response = requests.get(f"{BACKEND_URL}/wallet/transactions", headers=headers, timeout=10)
            
            if response.status_code == 200:
                transactions = response.json()
                if isinstance(transactions, list):
                    if len(transactions) > 0:
                        transaction = transactions[0]
                        if "id" in transaction and "amount" in transaction and "type" in transaction:
                            self.log_test("Get Wallet Transactions", True, 
                                f"Retrieved {len(transactions)} transaction(s)")
                            return True
                        else:
                            self.log_test("Get Wallet Transactions", False, "Invalid transaction structure", transaction)
                            return False
                    else:
                        self.log_test("Get Wallet Transactions", True, "No transactions found (empty history)")
                        return True
                else:
                    self.log_test("Get Wallet Transactions", False, "Response is not a list", transactions)
                    return False
            else:
                self.log_test("Get Wallet Transactions", False, f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_test("Get Wallet Transactions", False, f"Request failed: {str(e)}")
            return False
    
    def test_seed_api(self):
        """Test POST /api/seed (should already be seeded)"""
        try:
            response = requests.post(f"{BACKEND_URL}/seed", timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                if "shops_count" in data:
                    self.log_test("Seed API", True, f"Seed API working: {data['message']}")
                    return True
                else:
                    self.log_test("Seed API", False, "Invalid seed response", data)
                    return False
            else:
                self.log_test("Seed API", False, f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_test("Seed API", False, f"Request failed: {str(e)}")
            return False
    
    # ==================== STRIPE CHECKOUT TESTS ====================
    
    def test_business_user_registration(self):
        """Test POST /api/auth/register for business user"""
        try:
            payload = {
                "phone": BUSINESS_USER["phone"],
                "first_name": BUSINESS_USER["first_name"], 
                "password": BUSINESS_USER["password"],
                "user_type": BUSINESS_USER["user_type"]
            }
            
            response = requests.post(
                f"{BACKEND_URL}/auth/register",
                json=payload,
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                if "access_token" in data and "user" in data:
                    self.business_auth_token = data["access_token"]
                    self.business_user_data = data["user"]
                    if data["user"]["user_type"] == "business":
                        self.log_test("Business User Registration", True, 
                            f"Business user registered successfully. ID: {self.business_user_data['id']}")
                        return True
                    else:
                        self.log_test("Business User Registration", False, "User type is not business", data)
                        return False
                else:
                    self.log_test("Business User Registration", False, "Missing access_token or user in response", data)
                    return False
            elif response.status_code == 400:
                # User might already exist - try to continue with login
                self.log_test("Business User Registration", True, "Business user already exists - proceeding with login test")
                return True
            else:
                self.log_test("Business User Registration", False, f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_test("Business User Registration", False, f"Request failed: {str(e)}")
            return False
    
    def test_business_user_login(self):
        """Test POST /api/auth/login for business user"""
        try:
            payload = {
                "phone": BUSINESS_USER["phone"],
                "password": BUSINESS_USER["password"]
            }
            
            response = requests.post(
                f"{BACKEND_URL}/auth/login",
                json=payload,
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                if "access_token" in data and "user" in data:
                    self.business_auth_token = data["access_token"]
                    self.business_user_data = data["user"]
                    if data["user"]["user_type"] == "business":
                        self.log_test("Business User Login", True, 
                            f"Business login successful. Token received for user: {self.business_user_data['first_name']}")
                        return True
                    else:
                        self.log_test("Business User Login", False, "User type is not business", data)
                        return False
                else:
                    self.log_test("Business User Login", False, "Missing access_token or user in response", data)
                    return False
            else:
                self.log_test("Business User Login", False, f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_test("Business User Login", False, f"Request failed: {str(e)}")
            return False
    
    def test_get_packages(self):
        """Test GET /api/business/packages"""
        try:
            response = requests.get(f"{BACKEND_URL}/business/packages", timeout=10)
            
            if response.status_code == 200:
                packages = response.json()
                if isinstance(packages, list) and len(packages) >= 10:
                    # Check package structure 
                    package = packages[0]
                    required_fields = ["id", "visitors", "price", "price_per_visitor"]
                    if all(field in package for field in required_fields):
                        # Check for specific package IDs
                        package_ids = [p["id"] for p in packages]
                        expected_ids = ["100", "200", "300", "400", "500"]
                        if all(pid in package_ids for pid in expected_ids):
                            self.log_test("Get Business Packages", True, 
                                f"Retrieved {len(packages)} packages with correct structure and IDs")
                            return True, packages
                        else:
                            missing = [pid for pid in expected_ids if pid not in package_ids]
                            self.log_test("Get Business Packages", False, f"Missing package IDs: {missing}", packages)
                            return False, []
                    else:
                        missing = [f for f in required_fields if f not in package]
                        self.log_test("Get Business Packages", False, f"Missing fields: {missing}", package)
                        return False, []
                else:
                    self.log_test("Get Business Packages", False, f"Expected ≥10 packages, got {len(packages) if isinstance(packages, list) else 'invalid data'}")
                    return False, []
            else:
                self.log_test("Get Business Packages", False, f"HTTP {response.status_code}: {response.text}")
                return False, []
                
        except Exception as e:
            self.log_test("Get Business Packages", False, f"Request failed: {str(e)}")
            return False, []
    
    def test_stripe_checkout(self):
        """Test POST /api/business/checkout"""
        if not self.business_auth_token:
            self.log_test("Stripe Checkout", False, "No business auth token available")
            return False
            
        try:
            headers = {"Authorization": f"Bearer {self.business_auth_token}"}
            payload = {"package_id": "100"}
            
            response = requests.post(
                f"{BACKEND_URL}/business/checkout",
                json=payload,
                headers=headers,
                timeout=15  # Stripe might take longer
            )
            
            if response.status_code == 200:
                data = response.json()
                if "url" in data and "session_id" in data:
                    # Check URL contains checkout.stripe.com
                    if "checkout.stripe.com" in data["url"] and data["session_id"].startswith("cs_"):
                        self.log_test("Stripe Checkout", True, 
                            f"Stripe checkout session created successfully. Session ID: {data['session_id'][:20]}...")
                        return True, data
                    else:
                        self.log_test("Stripe Checkout", False, "Invalid Stripe URL or session ID format", data)
                        return False, None
                else:
                    self.log_test("Stripe Checkout", False, "Missing url or session_id in response", data)
                    return False, None
            else:
                self.log_test("Stripe Checkout", False, f"HTTP {response.status_code}: {response.text}")
                return False, None
                
        except Exception as e:
            self.log_test("Stripe Checkout", False, f"Request failed: {str(e)}")
            return False, None
    
    def run_stripe_checkout_test_flow(self):
        """Execute the Stripe checkout test flow as requested"""
        print(f"💳 Starting Stripe Checkout Testing for On Street Shopping")
        print(f"🔗 Backend URL: {BACKEND_URL}")
        print(f"🏢 Business User: {BUSINESS_USER['first_name']} ({BUSINESS_USER['phone']})")
        print("="*60)
        
        # 1. Health check first
        if not self.test_health_check():
            print("\n❌ Critical: Backend is not accessible!")
            return False
        
        # 2. Test business user registration
        registration_success = self.test_business_user_registration()
        if not registration_success:
            print("\n❌ Critical: Business user registration failed!")
            return False
            
        # If registration indicated user exists, try login
        if not self.business_auth_token:
            login_success = self.test_business_user_login()
            if not login_success:
                print("\n❌ Critical: Both business registration and login failed!")
                return False
        
        # 3. Test get available packages
        packages_success, packages = self.test_get_packages()
        if not packages_success:
            print("\n❌ Critical: Get packages failed!")
            return False
        
        # 4. Test Stripe checkout session creation
        checkout_success, checkout_data = self.test_stripe_checkout()
        if not checkout_success:
            print("\n❌ Critical: Stripe checkout failed!")
            return False
        
        # Print summary
        self.print_summary()
        
        return True
    
    def run_full_test_flow(self):
        """Execute the complete test flow as requested"""
        print(f"🧪 Starting Backend API Testing for On Street Shopping")
        print(f"🔗 Backend URL: {BACKEND_URL}")
        print(f"📱 Test User: {TEST_USER['first_name']} ({TEST_USER['phone']})")
        print("="*60)
        
        # 1. Health check first
        if not self.test_health_check():
            print("\n❌ Critical: Backend is not accessible!")
            return False
        
        # 2. Test registration or login
        registration_success = self.test_user_registration()
        if not registration_success:
            print("\n❌ Critical: User registration failed!")
            return False
            
        # If registration indicated user exists, try login
        if not self.auth_token:
            login_success = self.test_user_login()
            if not login_success:
                print("\n❌ Critical: Both registration and login failed!")
                return False
        
        # 3. Test authenticated user endpoint
        self.test_get_current_user()
        
        # 4. Test shops APIs
        shops_success, shops = self.test_get_shops()
        if shops_success and shops:
            self.test_get_shop_by_id(shops)
        
        # 5. Test visit validation (use first QR code)
        qr_code = VALID_QR_CODES[0]
        visit_success = self.test_validate_qr_visit(qr_code)
        
        # 6. Test wallet APIs
        self.test_wallet_balance()
        self.test_wallet_transactions()
        
        # 7. Test visit history
        self.test_visit_history()
        
        # 8. Test duplicate visit prevention
        if visit_success:
            self.test_duplicate_visit_prevention(qr_code)
        
        # 9. Test seed API
        self.test_seed_api()
        
        # Print summary
        self.print_summary()
        
        return True
    
    def print_summary(self):
        """Print test summary"""
        print("\n" + "="*60)
        print("📊 TEST SUMMARY")
        print("="*60)
        
        passed = sum(1 for result in self.test_results.values() if result["success"])
        total = len(self.test_results)
        
        print(f"\n✅ Passed: {passed}/{total}")
        print(f"❌ Failed: {total - passed}/{total}")
        
        # Show failed tests
        failed_tests = [name for name, result in self.test_results.items() if not result["success"]]
        if failed_tests:
            print(f"\n🚨 Failed Tests:")
            for test_name in failed_tests:
                result = self.test_results[test_name]
                print(f"   ❌ {test_name}: {result['message']}")
        
        print(f"\n🕐 Test completed at: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")

def main():
    tester = BackendTester()
    # Run only the Stripe checkout test flow as requested
    tester.run_stripe_checkout_test_flow()

if __name__ == "__main__":
    main()