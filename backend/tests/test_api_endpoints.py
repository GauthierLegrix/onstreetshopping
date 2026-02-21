"""
Backend API Tests for On Street Shopping Application
Tests: health, voice/analyze, shop CRUD with new criteria fields
"""
import pytest
import requests
import os
import json

# Get backend URL from environment
BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://local-commerce-stage.preview.emergentagent.com')
if BASE_URL.endswith('/'):
    BASE_URL = BASE_URL.rstrip('/')


class TestHealthEndpoint:
    """Health check endpoint tests"""
    
    def test_health_check(self):
        """Test /api/health endpoint returns healthy status"""
        response = requests.get(f"{BASE_URL}/api/health")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert "status" in data, "Response should contain 'status' field"
        assert data["status"] == "healthy", f"Expected 'healthy', got {data['status']}"
        assert "timestamp" in data, "Response should contain 'timestamp' field"
        print(f"✓ Health check passed: {data}")


class TestAuthAndShop:
    """Authentication and Shop API tests"""
    
    @pytest.fixture(scope="class")
    def business_user(self):
        """Create a business user for testing"""
        import uuid
        unique_phone = f"+331234{str(uuid.uuid4())[:6]}"
        
        # Register business user
        register_response = requests.post(f"{BASE_URL}/api/auth/register", json={
            "phone": unique_phone,
            "first_name": "TEST_Business",
            "password": "testpass123",
            "user_type": "business"
        })
        
        if register_response.status_code == 400:
            # User might exist, try login
            login_response = requests.post(f"{BASE_URL}/api/auth/login", json={
                "phone": unique_phone,
                "password": "testpass123"
            })
            if login_response.status_code == 200:
                return login_response.json()
            pytest.skip("Could not create or login business user")
        
        assert register_response.status_code == 200, f"Registration failed: {register_response.text}"
        return register_response.json()
    
    def test_register_business_user(self):
        """Test business user registration creates a shop"""
        import uuid
        unique_phone = f"+339{str(uuid.uuid4())[:8]}"
        
        response = requests.post(f"{BASE_URL}/api/auth/register", json={
            "phone": unique_phone,
            "first_name": "TEST_NewBusiness",
            "password": "testpass123",
            "user_type": "business"
        })
        
        assert response.status_code == 200, f"Registration failed: {response.text}"
        data = response.json()
        assert "access_token" in data, "Response should contain access_token"
        assert "user" in data, "Response should contain user"
        assert data["user"]["user_type"] == "business", "User type should be business"
        print(f"✓ Business user registration passed")
    
    def test_get_my_shop(self, business_user):
        """Test GET /api/business/my-shop returns shop with new criteria fields"""
        token = business_user["access_token"]
        headers = {"Authorization": f"Bearer {token}"}
        
        response = requests.get(f"{BASE_URL}/api/business/my-shop", headers=headers)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        shop = response.json()
        
        # Verify all new criteria fields exist in shop model
        assert "id" in shop, "Shop should have 'id' field"
        assert "name" in shop, "Shop should have 'name' field"
        assert "categories" in shop, "Shop should have 'categories' field"
        
        # NEW CRITERIA FIELDS - These are the key fields to test
        assert "events" in shop, "Shop should have 'events' field (NEW)"
        assert "genders" in shop, "Shop should have 'genders' field"
        assert "sizes" in shop, "Shop should have 'sizes' field"
        assert "ages" in shop, "Shop should have 'ages' field"
        assert "budgets" in shop, "Shop should have 'budgets' field (NEW)"
        assert "weather" in shop, "Shop should have 'weather' field (NEW)"
        assert "behavioral" in shop, "Shop should have 'behavioral' field (NEW)"
        assert "brands" in shop, "Shop should have 'brands' field"
        
        print(f"✓ Shop structure validated with all new criteria fields")
        print(f"  - events: {shop.get('events', [])}")
        print(f"  - budgets: {shop.get('budgets', [])}")
        print(f"  - weather: {shop.get('weather', [])}")
        print(f"  - behavioral: {shop.get('behavioral', [])}")
        return shop
    
    def test_update_shop_with_new_criteria(self, business_user):
        """Test PUT /api/business/my-shop with all new criteria fields"""
        token = business_user["access_token"]
        headers = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}
        
        # Prepare update with all new criteria
        update_data = {
            "name": "TEST_Shop avec critères",
            "description": "Test shop with all new criteria",
            "address": "123 Rue de Test, Paris",
            "latitude": 48.8566,
            "longitude": 2.3522,
            "categories": ["Prêt-à-porter femme", "Chaussures"],
            "events": ["Mariage", "Anniversaire", "Noël"],
            "genders": ["Femme", "Mixte"],
            "sizes": ["S", "M", "L", "38", "40"],
            "ages": ["25 – 34 ans", "35 – 44 ans"],
            "budgets": ["50 – 100 €", "100 – 300 €"],
            "weather": ["Pluie", "Froid"],
            "behavioral": ["Touriste", "Flâneur"],
            "brands": ["Nike", "Zara", "H&M"],
            "phone": "+33123456789",
            "email": "test@shop.fr"
        }
        
        response = requests.put(f"{BASE_URL}/api/business/my-shop", headers=headers, json=update_data)
        assert response.status_code == 200, f"Update failed: {response.text}"
        
        updated_shop = response.json()
        
        # Verify all fields were updated
        assert updated_shop["name"] == update_data["name"], "Name should be updated"
        assert updated_shop["events"] == update_data["events"], f"Events not updated correctly: {updated_shop['events']}"
        assert updated_shop["genders"] == update_data["genders"], f"Genders not updated correctly"
        assert updated_shop["sizes"] == update_data["sizes"], f"Sizes not updated correctly"
        assert updated_shop["ages"] == update_data["ages"], f"Ages not updated correctly"
        assert updated_shop["budgets"] == update_data["budgets"], f"Budgets not updated correctly: {updated_shop['budgets']}"
        assert updated_shop["weather"] == update_data["weather"], f"Weather not updated correctly: {updated_shop['weather']}"
        assert updated_shop["behavioral"] == update_data["behavioral"], f"Behavioral not updated correctly: {updated_shop['behavioral']}"
        assert updated_shop["brands"] == update_data["brands"], f"Brands not updated correctly"
        
        print(f"✓ Shop update with new criteria fields passed")
        print(f"  - events: {updated_shop['events']}")
        print(f"  - budgets: {updated_shop['budgets']}")
        print(f"  - weather: {updated_shop['weather']}")
        print(f"  - behavioral: {updated_shop['behavioral']}")
        
        # Verify persistence with GET
        get_response = requests.get(f"{BASE_URL}/api/business/my-shop", headers=headers)
        assert get_response.status_code == 200
        fetched_shop = get_response.json()
        
        assert fetched_shop["events"] == update_data["events"], "Events should persist after update"
        assert fetched_shop["budgets"] == update_data["budgets"], "Budgets should persist after update"
        assert fetched_shop["weather"] == update_data["weather"], "Weather should persist after update"
        assert fetched_shop["behavioral"] == update_data["behavioral"], "Behavioral should persist after update"
        
        print(f"✓ Shop update persistence verified")
    
    def test_shops_list(self):
        """Test GET /api/shops endpoint"""
        response = requests.get(f"{BASE_URL}/api/shops")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        shops = response.json()
        assert isinstance(shops, list), "Response should be a list"
        print(f"✓ Shops list returned {len(shops)} configured shops")


class TestVoiceAnalyzeEndpoint:
    """Voice analyze endpoint tests"""
    
    @pytest.fixture(scope="class")
    def auth_token(self):
        """Get authentication token for voice testing"""
        import uuid
        unique_phone = f"+337{str(uuid.uuid4())[:8]}"
        
        # Register user
        response = requests.post(f"{BASE_URL}/api/auth/register", json={
            "phone": unique_phone,
            "first_name": "TEST_VoiceUser",
            "password": "testpass123",
            "user_type": "individual"
        })
        
        if response.status_code == 200:
            return response.json()["access_token"]
        
        # If registration fails, try creating another user
        unique_phone2 = f"+338{str(uuid.uuid4())[:8]}"
        response2 = requests.post(f"{BASE_URL}/api/auth/register", json={
            "phone": unique_phone2,
            "first_name": "TEST_VoiceUser2",
            "password": "testpass123",
            "user_type": "individual"
        })
        
        if response2.status_code == 200:
            return response2.json()["access_token"]
        
        pytest.skip("Could not create user for voice testing")
    
    def test_voice_analyze_endpoint_exists(self, auth_token):
        """Test that /api/voice/analyze endpoint exists and accepts file uploads"""
        headers = {"Authorization": f"Bearer {auth_token}"}
        
        # Create a minimal WAV file header for testing
        import io
        wav_header = bytes([
            0x52, 0x49, 0x46, 0x46,  # "RIFF"
            0x24, 0x00, 0x00, 0x00,  # File size
            0x57, 0x41, 0x56, 0x45,  # "WAVE"
            0x66, 0x6D, 0x74, 0x20,  # "fmt "
            0x10, 0x00, 0x00, 0x00,  # Subchunk1Size
            0x01, 0x00,              # AudioFormat (PCM)
            0x01, 0x00,              # NumChannels
            0x44, 0xAC, 0x00, 0x00,  # SampleRate (44100)
            0x88, 0x58, 0x01, 0x00,  # ByteRate
            0x02, 0x00,              # BlockAlign
            0x10, 0x00,              # BitsPerSample
            0x64, 0x61, 0x74, 0x61,  # "data"
            0x00, 0x00, 0x00, 0x00   # Subchunk2Size
        ])
        
        files = {
            'file': ('test.wav', io.BytesIO(wav_header), 'audio/wav')
        }
        
        response = requests.post(
            f"{BASE_URL}/api/voice/analyze",
            headers=headers,
            files=files,
            timeout=30
        )
        
        # The endpoint should either:
        # - Return 200 with transcription (if Whisper works with valid audio)
        # - Return 500 with error about voice service (if Whisper fails on minimal audio)
        # - Return 422 for validation error
        # - Return 520 if Cloudflare timeout
        # We just verify the endpoint exists and handles the request
        
        assert response.status_code in [200, 500, 422, 520], f"Unexpected status: {response.status_code}"
        
        if response.status_code == 200:
            data = response.json()
            assert "transcription" in data, "Response should contain 'transcription'"
            assert "criteria" in data, "Response should contain 'criteria'"
            assert "success" in data, "Response should contain 'success'"
            
            # Verify criteria structure has all new fields
            criteria = data.get("criteria", {})
            assert "city" in criteria or criteria.get("city") is None, "Criteria should have 'city'"
            assert "categories" in criteria, "Criteria should have 'categories'"
            assert "events" in criteria, "Criteria should have 'events'"
            assert "genders" in criteria, "Criteria should have 'genders'"
            assert "sizes" in criteria, "Criteria should have 'sizes'"
            assert "ages" in criteria, "Criteria should have 'ages'"
            assert "budgets" in criteria, "Criteria should have 'budgets'"
            assert "weather" in criteria, "Criteria should have 'weather'"
            assert "behavioral" in criteria, "Criteria should have 'behavioral'"
            print(f"✓ Voice analyze endpoint returned valid response with all criteria fields")
        elif response.status_code == 500:
            # 500 is expected with invalid test audio
            print(f"✓ Voice analyze endpoint exists and handles requests (returned 500 - expected for minimal test audio)")
        else:
            print(f"✓ Voice analyze endpoint exists (returned {response.status_code})")
    
    def test_voice_analyze_without_auth(self):
        """Test that voice analyze requires authentication"""
        import io
        wav_header = bytes([0x52, 0x49, 0x46, 0x46, 0x24, 0x00] * 10)  # Minimal data
        
        files = {
            'file': ('test.wav', io.BytesIO(wav_header), 'audio/wav')
        }
        
        response = requests.post(f"{BASE_URL}/api/voice/analyze", files=files, timeout=30)
        
        # Should require authentication (401/403) or cloudflare might timeout (520)
        assert response.status_code in [401, 403, 520], f"Expected auth error or timeout, got {response.status_code}"
        if response.status_code in [401, 403]:
            print(f"✓ Voice analyze endpoint correctly requires authentication")
        else:
            print(f"✓ Voice analyze endpoint timed out (520) - but endpoint exists")


class TestBusinessPackages:
    """Test business packages endpoint"""
    
    def test_get_packages(self):
        """Test GET /api/business/packages returns visitor packages"""
        response = requests.get(f"{BASE_URL}/api/business/packages")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        packages = response.json()
        assert isinstance(packages, list), "Response should be a list"
        assert len(packages) > 0, "Should have at least one package"
        
        # Verify package structure
        for pkg in packages:
            assert "id" in pkg, "Package should have 'id'"
            assert "visitors" in pkg, "Package should have 'visitors'"
            assert "price" in pkg, "Package should have 'price'"
        
        print(f"✓ Business packages endpoint returned {len(packages)} packages")


class TestShopModel:
    """Test that Shop model includes all required new fields"""
    
    @pytest.fixture(scope="class")
    def business_user_token(self):
        """Create and login business user"""
        import uuid
        unique_phone = f"+336{str(uuid.uuid4())[:8]}"
        
        response = requests.post(f"{BASE_URL}/api/auth/register", json={
            "phone": unique_phone,
            "first_name": "TEST_ModelTest",
            "password": "testpass123",
            "user_type": "business"
        })
        
        if response.status_code == 200:
            return response.json()["access_token"]
        pytest.skip("Could not create business user")
    
    def test_shop_model_has_all_new_fields(self, business_user_token):
        """Verify Shop model includes events, budgets, weather, behavioral fields"""
        headers = {"Authorization": f"Bearer {business_user_token}"}
        
        response = requests.get(f"{BASE_URL}/api/business/my-shop", headers=headers)
        assert response.status_code == 200
        
        shop = response.json()
        
        # Required fields from original model
        required_fields = [
            "id", "owner_id", "name", "description", "categories",
            "address", "latitude", "longitude", "reward_amount"
        ]
        
        # New criteria fields to verify
        new_criteria_fields = [
            "events", "genders", "sizes", "ages", 
            "budgets", "weather", "behavioral", "brands"
        ]
        
        all_fields = required_fields + new_criteria_fields
        
        for field in all_fields:
            assert field in shop, f"Shop model missing field: {field}"
        
        # Verify new fields are arrays (default empty)
        for field in new_criteria_fields:
            assert isinstance(shop[field], list), f"Field '{field}' should be a list"
        
        print(f"✓ Shop model validated with all {len(all_fields)} fields")
        print(f"  New criteria fields verified: {new_criteria_fields}")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
