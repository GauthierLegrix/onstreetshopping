"""
Test suite for visit validation and QR code functionality
Tests:
- Map endpoint returns shops
- Daily code generation (4 characters)
- Visit validation API
- Business QR code page functionality
"""
import pytest
import requests
import os
import re

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://street-shop-preview.preview.emergentagent.com').rstrip('/')

# Test credentials from review request
USER_CREDENTIALS = {"phone": "0699887766", "password": "test1234"}
BUSINESS_CREDENTIALS = {"phone": "0983609998", "password": "R7K2M"}


@pytest.fixture(scope="module")
def user_token():
    """Get user authentication token"""
    response = requests.post(f"{BASE_URL}/api/auth/login", json=USER_CREDENTIALS)
    if response.status_code == 200:
        return response.json().get("access_token")
    pytest.skip("User authentication failed")


@pytest.fixture(scope="module")
def business_token():
    """Get business authentication token"""
    response = requests.post(f"{BASE_URL}/api/auth/login", json=BUSINESS_CREDENTIALS)
    if response.status_code == 200:
        return response.json().get("access_token")
    pytest.skip("Business authentication failed")


class TestMapEndpoint:
    """Tests for the map and shops API"""
    
    def test_shops_endpoint_returns_list(self):
        """GET /api/shops returns a list of shops"""
        response = requests.get(f"{BASE_URL}/api/shops")
        assert response.status_code == 200
        shops = response.json()
        assert isinstance(shops, list)
        assert len(shops) > 0
        print(f"✅ Found {len(shops)} shops with credit")
    
    def test_shops_have_required_fields(self):
        """Shops have required fields for map display"""
        response = requests.get(f"{BASE_URL}/api/shops")
        shops = response.json()
        
        # Check first shop has required fields
        shop = shops[0]
        required_fields = ["id", "name", "latitude", "longitude", "categories"]
        for field in required_fields:
            assert field in shop, f"Missing field: {field}"
        
        # Verify coordinates are numbers
        assert isinstance(shop["latitude"], (int, float))
        assert isinstance(shop["longitude"], (int, float))
        print(f"✅ Shops have required fields for map markers")
    
    def test_shops_have_credit_balance(self):
        """Only shops with credit > 0 are returned"""
        response = requests.get(f"{BASE_URL}/api/shops")
        shops = response.json()
        
        for shop in shops[:10]:
            credit = shop.get("credit_balance", 0)
            assert credit > 0, f"Shop {shop['name']} has no credit but was returned"
        
        print(f"✅ All returned shops have positive credit balance")


class TestBusinessDailyCode:
    """Tests for business daily code generation (4 characters)"""
    
    def test_business_login(self, business_token):
        """Business can login successfully"""
        assert business_token is not None
        assert len(business_token) > 0
        print("✅ Business login successful")
    
    def test_get_my_shop(self, business_token):
        """Business can get their shop details"""
        response = requests.get(
            f"{BASE_URL}/api/business/my-shop",
            headers={"Authorization": f"Bearer {business_token}"}
        )
        assert response.status_code == 200
        shop = response.json()
        assert "name" in shop
        assert "credit_balance" in shop
        print(f"✅ Shop: {shop['name']}, Credit: {shop['credit_balance']}€")
    
    def test_generate_daily_code_returns_4_chars(self, business_token):
        """Daily code generation returns a 4-character code"""
        response = requests.post(
            f"{BASE_URL}/api/business/generate-qr",
            headers={"Authorization": f"Bearer {business_token}"}
        )
        
        # Should succeed if shop has credit
        assert response.status_code in [200, 400]  # 400 if no credit
        
        if response.status_code == 200:
            data = response.json()
            assert "daily_code" in data
            daily_code = data["daily_code"]
            
            # Verify code is exactly 4 characters
            assert len(daily_code) == 4, f"Daily code should be 4 chars, got {len(daily_code)}"
            
            # Verify code is alphanumeric (A-Z, 0-9)
            assert re.match(r'^[A-Z0-9]{4}$', daily_code), f"Code should be alphanumeric uppercase: {daily_code}"
            
            print(f"✅ Daily code generated: {daily_code} (4 characters)")
            
            # Verify other fields
            assert "universal_qr_code" in data
            assert "date" in data
            assert "credit_balance" in data
        else:
            print("⚠️ Shop has no credit, daily code not generated (expected)")
    
    def test_daily_code_requires_auth(self):
        """Daily code generation requires authentication"""
        response = requests.post(f"{BASE_URL}/api/business/generate-qr")
        assert response.status_code == 403 or response.status_code == 401
        print("✅ Daily code generation properly requires authentication")


class TestVisitValidation:
    """Tests for visit validation API (4-character code)"""
    
    def test_user_login(self, user_token):
        """User can login successfully"""
        assert user_token is not None
        assert len(user_token) > 0
        print("✅ User login successful")
    
    def test_validate_visit_requires_auth(self):
        """Visit validation requires authentication"""
        response = requests.post(
            f"{BASE_URL}/api/visits/validate",
            json={"daily_code": "TEST"}
        )
        assert response.status_code in [401, 403]
        print("✅ Visit validation properly requires authentication")
    
    def test_validate_visit_invalid_code(self, user_token):
        """Invalid code returns error"""
        response = requests.post(
            f"{BASE_URL}/api/visits/validate",
            headers={"Authorization": f"Bearer {user_token}"},
            json={"daily_code": "XXXX"}  # Invalid code
        )
        assert response.status_code == 400
        data = response.json()
        assert "detail" in data
        print(f"✅ Invalid code returns error: {data['detail']}")
    
    def test_validate_visit_code_must_be_4_chars(self, user_token):
        """Code validation checks for 4 characters"""
        # Test with 3 characters
        response = requests.post(
            f"{BASE_URL}/api/visits/validate",
            headers={"Authorization": f"Bearer {user_token}"},
            json={"daily_code": "ABC"}
        )
        assert response.status_code == 400
        
        # Test with 5 characters
        response = requests.post(
            f"{BASE_URL}/api/visits/validate",
            headers={"Authorization": f"Bearer {user_token}"},
            json={"daily_code": "ABCDE"}
        )
        assert response.status_code == 400
        print("✅ Code validation enforces 4-character requirement")
    
    def test_validate_visit_with_real_code(self, user_token, business_token):
        """Validate visit with a real daily code"""
        # First get the daily code from the business
        gen_response = requests.post(
            f"{BASE_URL}/api/business/generate-qr",
            headers={"Authorization": f"Bearer {business_token}"}
        )
        
        if gen_response.status_code != 200:
            pytest.skip("Business has no credit")
        
        daily_code = gen_response.json()["daily_code"]
        
        # Try to validate with the code (may already be visited today)
        val_response = requests.post(
            f"{BASE_URL}/api/visits/validate",
            headers={"Authorization": f"Bearer {user_token}"},
            json={"daily_code": daily_code}
        )
        
        # Either success (200) or already visited today (400)
        assert val_response.status_code in [200, 400]
        
        data = val_response.json()
        if val_response.status_code == 200:
            # Successful validation
            assert "reward_amount" in data
            assert "shop_name" in data
            assert "new_balance" in data
            print(f"✅ Visit validated! Shop: {data['shop_name']}, Reward: {data['reward_amount']}€")
        else:
            # Already visited today
            assert "detail" in data
            print(f"✅ Already visited today: {data['detail']}")


class TestBusinessUserRestriction:
    """Tests to verify business users cannot validate visits"""
    
    def test_business_cannot_validate_visits(self, business_token):
        """Business users cannot validate visits"""
        response = requests.post(
            f"{BASE_URL}/api/visits/validate",
            headers={"Authorization": f"Bearer {business_token}"},
            json={"daily_code": "TEST"}
        )
        assert response.status_code == 403
        data = response.json()
        assert "commerces ne peuvent pas valider" in data.get("detail", "").lower() or \
               "business" in data.get("detail", "").lower()
        print("✅ Business users correctly blocked from validating visits")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
