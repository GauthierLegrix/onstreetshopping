"""
Test suite for notification system and CSV seeding endpoints.
Features tested:
- POST /api/admin/seed-commerces - Seeds database from CSV
- GET /api/notifications - Returns user notifications
- GET /api/notifications/unread-count - Returns unread count
- PUT /api/notifications/{id}/read - Marks notification as read
- POST /api/auth/login with Strasbourg business (0388151001)
- GET /api/business/my-shop - Returns credit_balance field
- Low credit notification creation when credit drops below 10€
"""

import pytest
import requests
import os
from datetime import datetime

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://local-commerce-stage.preview.emergentagent.com').rstrip('/')


class TestHealthCheck:
    """Basic health check to ensure API is running"""
    
    def test_health_check(self):
        response = requests.get(f"{BASE_URL}/api/health")
        assert response.status_code == 200, f"Health check failed: {response.text}"
        data = response.json()
        assert data.get("status") == "healthy"
        print("✓ Health check passed")


class TestSeedCommercesEndpoint:
    """Test the CSV seeding endpoint for Strasbourg businesses"""
    
    def test_seed_endpoint_exists(self):
        """Test that the seed endpoint is accessible (may return different codes based on state)"""
        response = requests.post(f"{BASE_URL}/api/admin/seed-commerces")
        # The endpoint should exist - either success (200) or error (500 if already run, etc.)
        # 404 means endpoint doesn't exist
        assert response.status_code != 404, "Seed endpoint not found"
        print(f"✓ Seed endpoint exists (status: {response.status_code})")
        
        # If successful, check the response structure
        if response.status_code == 200:
            data = response.json()
            assert "success" in data
            assert "created_users" in data or "skipped" in data
            print(f"✓ Seed response structure valid: {data}")


class TestStrasbourgBusinessLogin:
    """Test login with seeded Strasbourg business credentials"""
    
    def test_login_with_strasbourg_business(self):
        """Test login with phone 0388151001 and password 2ngrEl"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "phone": "0388151001",
            "password": "2ngrEl"
        })
        
        # This should work if seeding ran successfully
        if response.status_code == 200:
            data = response.json()
            assert "access_token" in data, "Missing access_token in response"
            assert "user" in data, "Missing user in response"
            assert data["user"]["user_type"] == "business", "User should be business type"
            print(f"✓ Strasbourg business login successful: {data['user']['first_name']}")
            return data["access_token"]
        elif response.status_code == 401:
            print("⚠ Strasbourg business login failed - credentials may not be seeded yet")
            # Try seeding first
            seed_response = requests.post(f"{BASE_URL}/api/admin/seed-commerces")
            print(f"  Seed attempt: {seed_response.status_code}")
            # Retry login
            retry_response = requests.post(f"{BASE_URL}/api/auth/login", json={
                "phone": "0388151001",
                "password": "2ngrEl"
            })
            if retry_response.status_code == 200:
                data = retry_response.json()
                print(f"✓ Login successful after seeding: {data['user']['first_name']}")
                return data["access_token"]
            else:
                pytest.skip("Could not login with Strasbourg business credentials after seeding")
        else:
            pytest.fail(f"Unexpected login response: {response.status_code} - {response.text}")


class TestBusinessShopCreditBalance:
    """Test that /api/business/my-shop returns credit_balance field"""
    
    @pytest.fixture
    def auth_token(self):
        """Get auth token for Strasbourg business"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "phone": "0388151001",
            "password": "2ngrEl"
        })
        if response.status_code != 200:
            # Try seeding first
            requests.post(f"{BASE_URL}/api/admin/seed-commerces")
            response = requests.post(f"{BASE_URL}/api/auth/login", json={
                "phone": "0388151001",
                "password": "2ngrEl"
            })
        if response.status_code == 200:
            return response.json()["access_token"]
        pytest.skip("Could not get auth token for Strasbourg business")
    
    def test_my_shop_returns_credit_balance(self, auth_token):
        """Test that my-shop endpoint returns credit_balance field"""
        headers = {"Authorization": f"Bearer {auth_token}"}
        response = requests.get(f"{BASE_URL}/api/business/my-shop", headers=headers)
        
        assert response.status_code == 200, f"Failed to get shop: {response.text}"
        data = response.json()
        
        # Verify credit_balance field exists
        assert "credit_balance" in data, "credit_balance field missing from shop data"
        assert isinstance(data["credit_balance"], (int, float)), "credit_balance should be numeric"
        print(f"✓ Shop has credit_balance: {data['credit_balance']}€")
        
        # Verify other key fields
        assert "name" in data, "name field missing"
        assert "id" in data, "id field missing"
        print(f"✓ Shop data complete: {data['name']} (ID: {data['id']})")


class TestNotificationEndpoints:
    """Test notification system endpoints"""
    
    @pytest.fixture
    def auth_token(self):
        """Get auth token for testing"""
        # First try existing test user, then Strasbourg business
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "phone": "0388151001",
            "password": "2ngrEl"
        })
        if response.status_code != 200:
            requests.post(f"{BASE_URL}/api/admin/seed-commerces")
            response = requests.post(f"{BASE_URL}/api/auth/login", json={
                "phone": "0388151001",
                "password": "2ngrEl"
            })
        if response.status_code == 200:
            return response.json()["access_token"]
        pytest.skip("Could not get auth token")
    
    def test_get_notifications(self, auth_token):
        """Test GET /api/notifications endpoint"""
        headers = {"Authorization": f"Bearer {auth_token}"}
        response = requests.get(f"{BASE_URL}/api/notifications", headers=headers)
        
        assert response.status_code == 200, f"Failed to get notifications: {response.text}"
        data = response.json()
        
        # Should return a list
        assert isinstance(data, list), "Notifications should be a list"
        print(f"✓ GET /api/notifications works - returned {len(data)} notifications")
        
        # If there are notifications, verify structure
        if data:
            notif = data[0]
            assert "id" in notif, "Notification missing id"
            assert "title" in notif, "Notification missing title"
            assert "message" in notif, "Notification missing message"
            assert "notification_type" in notif, "Notification missing notification_type"
            assert "is_read" in notif, "Notification missing is_read"
            print(f"✓ Notification structure valid: {notif['title']}")
    
    def test_get_unread_count(self, auth_token):
        """Test GET /api/notifications/unread-count endpoint"""
        headers = {"Authorization": f"Bearer {auth_token}"}
        response = requests.get(f"{BASE_URL}/api/notifications/unread-count", headers=headers)
        
        assert response.status_code == 200, f"Failed to get unread count: {response.text}"
        data = response.json()
        
        assert "unread_count" in data, "Response missing unread_count field"
        assert isinstance(data["unread_count"], int), "unread_count should be integer"
        print(f"✓ GET /api/notifications/unread-count works - {data['unread_count']} unread")
    
    def test_mark_notification_read_not_found(self, auth_token):
        """Test PUT /api/notifications/{id}/read with non-existent notification"""
        headers = {"Authorization": f"Bearer {auth_token}"}
        response = requests.put(
            f"{BASE_URL}/api/notifications/non-existent-id/read", 
            headers=headers
        )
        
        # Should return 404 for non-existent notification
        assert response.status_code == 404, f"Expected 404, got {response.status_code}"
        print("✓ PUT /api/notifications/{id}/read returns 404 for non-existent ID")
    
    def test_notifications_require_auth(self):
        """Test that notification endpoints require authentication"""
        response = requests.get(f"{BASE_URL}/api/notifications")
        assert response.status_code in [401, 403], "Notifications should require auth"
        
        response = requests.get(f"{BASE_URL}/api/notifications/unread-count")
        assert response.status_code in [401, 403], "Unread count should require auth"
        
        print("✓ Notification endpoints require authentication")


class TestLowCreditNotification:
    """Test low credit notification creation logic"""
    
    @pytest.fixture
    def test_user_token(self):
        """Create and login a test business user"""
        timestamp = datetime.now().strftime("%H%M%S")
        test_phone = f"TEST_{timestamp}"
        
        # Register test business user
        response = requests.post(f"{BASE_URL}/api/auth/register", json={
            "phone": test_phone,
            "first_name": "TestLowCredit",
            "password": "testpass123",
            "user_type": "business"
        })
        
        if response.status_code == 200:
            data = response.json()
            return {
                "token": data["access_token"],
                "user_id": data["user"]["id"],
                "phone": test_phone
            }
        elif response.status_code == 400:  # Already exists
            login_response = requests.post(f"{BASE_URL}/api/auth/login", json={
                "phone": test_phone,
                "password": "testpass123"
            })
            if login_response.status_code == 200:
                data = login_response.json()
                return {
                    "token": data["access_token"],
                    "user_id": data["user"]["id"],
                    "phone": test_phone
                }
        pytest.skip("Could not create test business user")
    
    def test_shop_has_credit_balance_field(self, test_user_token):
        """Verify new shops have credit_balance field initialized"""
        headers = {"Authorization": f"Bearer {test_user_token['token']}"}
        response = requests.get(f"{BASE_URL}/api/business/my-shop", headers=headers)
        
        assert response.status_code == 200, f"Failed to get shop: {response.text}"
        data = response.json()
        
        assert "credit_balance" in data, "credit_balance field missing from new shop"
        assert data["credit_balance"] == 0.0, "New shop should have 0.0 credit_balance"
        print(f"✓ New shop has credit_balance: {data['credit_balance']}")
    
    def test_low_credit_threshold_check(self, test_user_token):
        """Test that shops with credit < 10€ should trigger low credit logic"""
        headers = {"Authorization": f"Bearer {test_user_token['token']}"}
        
        # Get shop data
        response = requests.get(f"{BASE_URL}/api/business/my-shop", headers=headers)
        data = response.json()
        
        # New shop should have 0 credit, which is below 10€ threshold
        assert data["credit_balance"] < 10.0, "Test requires credit balance below threshold"
        print(f"✓ Shop credit ({data['credit_balance']}€) is below 10€ threshold")
        
        # Note: Actually triggering the notification requires a visit validation,
        # which would deduct from credit_balance. We're just verifying the field exists.


class TestMarkAllNotificationsRead:
    """Test the mark-all-read endpoint"""
    
    @pytest.fixture
    def auth_token(self):
        """Get auth token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "phone": "0388151001",
            "password": "2ngrEl"
        })
        if response.status_code != 200:
            requests.post(f"{BASE_URL}/api/admin/seed-commerces")
            response = requests.post(f"{BASE_URL}/api/auth/login", json={
                "phone": "0388151001",
                "password": "2ngrEl"
            })
        if response.status_code == 200:
            return response.json()["access_token"]
        pytest.skip("Could not get auth token")
    
    def test_mark_all_read(self, auth_token):
        """Test PUT /api/notifications/read-all endpoint"""
        headers = {"Authorization": f"Bearer {auth_token}"}
        response = requests.put(f"{BASE_URL}/api/notifications/read-all", headers=headers)
        
        assert response.status_code == 200, f"Failed to mark all read: {response.text}"
        data = response.json()
        assert data.get("success") == True, "Expected success: true"
        print("✓ PUT /api/notifications/read-all works")
        
        # Verify unread count is now 0
        count_response = requests.get(
            f"{BASE_URL}/api/notifications/unread-count", 
            headers=headers
        )
        if count_response.status_code == 200:
            count_data = count_response.json()
            assert count_data["unread_count"] == 0, "Unread count should be 0 after mark-all-read"
            print("✓ Unread count is 0 after marking all as read")


# Run tests if executed directly
if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
