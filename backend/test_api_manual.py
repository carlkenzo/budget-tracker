"""
Manual API testing script for Budget Tracker.
Run this with the Django server running to test all API endpoints.
"""
import requests
import json
from datetime import date

# Configuration
BASE_URL = "http://localhost:8000/api"
TEST_USERNAME = "admin"  # Change to your superuser username
TEST_PASSWORD = "admin"  # Change to your superuser password

# Colors for output
GREEN = '\033[92m'
RED = '\033[91m'
YELLOW = '\033[93m'
RESET = '\033[0m'

class APITester:
    def __init__(self):
        self.access_token = None
        self.refresh_token = None
        self.test_results = []
        
    def print_test(self, name, passed, message=""):
        status = f"{GREEN}✓ PASS{RESET}" if passed else f"{RED}✗ FAIL{RESET}"
        print(f"{status} - {name}")
        if message:
            print(f"  {message}")
        self.test_results.append((name, passed))
    
    def test_login(self):
        """Test authentication login."""
        print(f"\n{YELLOW}=== Testing Authentication ==={RESET}")
        
        # Test invalid login
        response = requests.post(f"{BASE_URL}/auth/login/", json={
            "username": TEST_USERNAME,
            "password": "wrongpassword"
        })
        self.print_test(
            "Login with invalid credentials returns 401",
            response.status_code == 401
        )
        
        # Test valid login
        response = requests.post(f"{BASE_URL}/auth/login/", json={
            "username": TEST_USERNAME,
            "password": TEST_PASSWORD
        })
        
        if response.status_code == 200:
            data = response.json()
            self.access_token = data.get('access')
            self.refresh_token = data.get('refresh')
            self.print_test(
                "Login with valid credentials returns tokens",
                'access' in data and 'refresh' in data and 'user' in data
            )
        else:
            self.print_test(
                "Login with valid credentials",
                False,
                f"Status: {response.status_code}, Response: {response.text}"
            )
            return False
        
        # Test protected endpoint without token
        response = requests.get(f"{BASE_URL}/students/")
        self.print_test(
            "Protected endpoint without token returns 401",
            response.status_code == 401
        )
        
        # Test protected endpoint with token
        headers = {"Authorization": f"Bearer {self.access_token}"}
        response = requests.get(f"{BASE_URL}/students/", headers=headers)
        self.print_test(
            "Protected endpoint with token returns 200",
            response.status_code == 200
        )
        
        return True
    
    def test_student_crud(self):
        """Test Student CRUD operations."""
        print(f"\n{YELLOW}=== Testing Student CRUD Operations ==={RESET}")
        
        headers = {"Authorization": f"Bearer {self.access_token}"}
        
        # CREATE
        student_data = {
            "student_id": "TEST-2024-001",
            "full_name": "Test Student",
            "email": "test.student@example.com",
            "phone_number": "09123456789",
            "enrollment_year": 2024,
            "program": "BS Information Technology"
        }
        
        response = requests.post(f"{BASE_URL}/students/", json=student_data, headers=headers)
        if response.status_code == 201:
            student_id = response.json()['id']
            self.print_test("Create student", True)
        else:
            self.print_test("Create student", False, f"Status: {response.status_code}, Response: {response.text}")
            return
        
        # READ - List
        response = requests.get(f"{BASE_URL}/students/", headers=headers)
        self.print_test(
            "List students",
            response.status_code == 200 and 'results' in response.json()
        )
        
        # READ - Detail
        response = requests.get(f"{BASE_URL}/students/{student_id}/", headers=headers)
        self.print_test(
            "Retrieve student details",
            response.status_code == 200 and response.json()['student_id'] == "TEST-2024-001"
        )
        
        # UPDATE
        student_data['full_name'] = "Updated Test Student"
        response = requests.put(f"{BASE_URL}/students/{student_id}/", json=student_data, headers=headers)
        self.print_test(
            "Update student",
            response.status_code == 200 and response.json()['full_name'] == "Updated Test Student"
        )
        
        # DELETE
        response = requests.delete(f"{BASE_URL}/students/{student_id}/", headers=headers)
        self.print_test("Delete student", response.status_code == 204)
        
        # Verify deletion
        response = requests.get(f"{BASE_URL}/students/{student_id}/", headers=headers)
        self.print_test("Verify student deleted", response.status_code == 404)
    
    def test_student_validation(self):
        """Test Student data validation."""
        print(f"\n{YELLOW}=== Testing Student Validation ==={RESET}")
        
        headers = {"Authorization": f"Bearer {self.access_token}"}
        
        # Invalid email
        response = requests.post(f"{BASE_URL}/students/", json={
            "student_id": "TEST-2024-002",
            "full_name": "Test",
            "email": "invalid-email",
            "phone_number": "09123456789",
            "enrollment_year": 2024,
            "program": "BS IT"
        }, headers=headers)
        self.print_test(
            "Invalid email format rejected",
            response.status_code == 400 and 'email' in response.json()
        )
        
        # Invalid enrollment year
        response = requests.post(f"{BASE_URL}/students/", json={
            "student_id": "TEST-2024-003",
            "full_name": "Test",
            "email": "test@example.com",
            "phone_number": "09123456789",
            "enrollment_year": 2100,
            "program": "BS IT"
        }, headers=headers)
        self.print_test(
            "Invalid enrollment year rejected",
            response.status_code == 400 and 'enrollment_year' in response.json()
        )
        
        # Missing required field
        response = requests.post(f"{BASE_URL}/students/", json={
            "student_id": "TEST-2024-004",
            "email": "test2@example.com",
            "phone_number": "09123456789",
            "enrollment_year": 2024,
            "program": "BS IT"
        }, headers=headers)
        self.print_test(
            "Missing required field rejected",
            response.status_code == 400 and 'full_name' in response.json()
        )
    
    def test_payment_crud(self):
        """Test Payment CRUD operations."""
        print(f"\n{YELLOW}=== Testing Payment CRUD Operations ==={RESET}")
        
        headers = {"Authorization": f"Bearer {self.access_token}"}
        
        # First create a student
        student_data = {
            "student_id": "TEST-PAY-2024-001",
            "full_name": "Payment Test Student",
            "email": "payment.test@example.com",
            "phone_number": "09123456789",
            "enrollment_year": 2024,
            "program": "BS IT"
        }
        response = requests.post(f"{BASE_URL}/students/", json=student_data, headers=headers)
        if response.status_code != 201:
            self.print_test("Create student for payment test", False)
            return
        student_id = response.json()['id']
        
        # CREATE Payment
        payment_data = {
            "student": student_id,
            "amount": "15000.00",
            "payment_date": str(date.today()),
            "payment_method": "Bank Transfer",
            "status": "completed",
            "reference_number": "TEST-PAY-001",
            "notes": "Test payment"
        }
        
        response = requests.post(f"{BASE_URL}/payments/", json=payment_data, headers=headers)
        if response.status_code == 201:
            payment_id = response.json()['id']
            self.print_test("Create payment", True)
        else:
            self.print_test("Create payment", False, f"Status: {response.status_code}, Response: {response.text}")
            return
        
        # READ - List
        response = requests.get(f"{BASE_URL}/payments/", headers=headers)
        self.print_test(
            "List payments",
            response.status_code == 200 and 'results' in response.json()
        )
        
        # READ - Detail with nested student data
        response = requests.get(f"{BASE_URL}/payments/{payment_id}/", headers=headers)
        data = response.json() if response.status_code == 200 else {}
        self.print_test(
            "Retrieve payment with nested student data",
            response.status_code == 200 and 'student_name' in data
        )
        
        # UPDATE
        payment_data['amount'] = "16000.00"
        response = requests.put(f"{BASE_URL}/payments/{payment_id}/", json=payment_data, headers=headers)
        self.print_test(
            "Update payment",
            response.status_code == 200 and response.json()['amount'] == "16000.00"
        )
        
        # DELETE
        response = requests.delete(f"{BASE_URL}/payments/{payment_id}/", headers=headers)
        self.print_test("Delete payment", response.status_code == 204)
        
        # Cleanup student
        requests.delete(f"{BASE_URL}/students/{student_id}/", headers=headers)
    
    def test_payment_validation(self):
        """Test Payment data validation."""
        print(f"\n{YELLOW}=== Testing Payment Validation ==={RESET}")
        
        headers = {"Authorization": f"Bearer {self.access_token}"}
        
        # Create a student first
        student_data = {
            "student_id": "TEST-VAL-2024-001",
            "full_name": "Validation Test",
            "email": "validation.test@example.com",
            "phone_number": "09123456789",
            "enrollment_year": 2024,
            "program": "BS IT"
        }
        response = requests.post(f"{BASE_URL}/students/", json=student_data, headers=headers)
        if response.status_code != 201:
            self.print_test("Create student for validation test", False)
            return
        student_id = response.json()['id']
        
        # Negative amount
        response = requests.post(f"{BASE_URL}/payments/", json={
            "student": student_id,
            "amount": "-1000.00",
            "payment_date": str(date.today()),
            "payment_method": "Cash",
            "status": "completed",
            "reference_number": "TEST-NEG-001"
        }, headers=headers)
        self.print_test(
            "Negative payment amount rejected",
            response.status_code == 400 and 'amount' in response.json()
        )
        
        # Cleanup
        requests.delete(f"{BASE_URL}/students/{student_id}/", headers=headers)
    
    def test_fee_crud(self):
        """Test Fee CRUD operations."""
        print(f"\n{YELLOW}=== Testing Fee CRUD Operations ==={RESET}")
        
        headers = {"Authorization": f"Bearer {self.access_token}"}
        
        # CREATE
        fee_data = {
            "fee_name": "Test Tuition Fee",
            "amount": "25000.00",
            "academic_year": "2024-2025",
            "fee_type": "tuition",
            "description": "Test fee"
        }
        
        response = requests.post(f"{BASE_URL}/fees/", json=fee_data, headers=headers)
        if response.status_code == 201:
            fee_id = response.json()['id']
            self.print_test("Create fee", True)
        else:
            self.print_test("Create fee", False, f"Status: {response.status_code}")
            return
        
        # READ - List
        response = requests.get(f"{BASE_URL}/fees/", headers=headers)
        self.print_test(
            "List fees",
            response.status_code == 200 and 'results' in response.json()
        )
        
        # UPDATE
        fee_data['amount'] = "26000.00"
        response = requests.put(f"{BASE_URL}/fees/{fee_id}/", json=fee_data, headers=headers)
        self.print_test(
            "Update fee",
            response.status_code == 200 and response.json()['amount'] == "26000.00"
        )
        
        # DELETE
        response = requests.delete(f"{BASE_URL}/fees/{fee_id}/", headers=headers)
        self.print_test("Delete fee", response.status_code == 204)
    
    def test_fee_validation(self):
        """Test Fee data validation."""
        print(f"\n{YELLOW}=== Testing Fee Validation ==={RESET}")
        
        headers = {"Authorization": f"Bearer {self.access_token}"}
        
        # Invalid academic year format
        response = requests.post(f"{BASE_URL}/fees/", json={
            "fee_name": "Test Fee",
            "amount": "5000.00",
            "academic_year": "2024",
            "fee_type": "laboratory",
            "description": "Test"
        }, headers=headers)
        self.print_test(
            "Invalid academic year format rejected",
            response.status_code == 400 and 'academic_year' in response.json()
        )
        
        # Non-consecutive years
        response = requests.post(f"{BASE_URL}/fees/", json={
            "fee_name": "Test Fee",
            "amount": "5000.00",
            "academic_year": "2024-2026",
            "fee_type": "laboratory",
            "description": "Test"
        }, headers=headers)
        self.print_test(
            "Non-consecutive academic years rejected",
            response.status_code == 400 and 'academic_year' in response.json()
        )
        
        # Negative amount
        response = requests.post(f"{BASE_URL}/fees/", json={
            "fee_name": "Test Fee",
            "amount": "-5000.00",
            "academic_year": "2024-2025",
            "fee_type": "laboratory",
            "description": "Test"
        }, headers=headers)
        self.print_test(
            "Negative fee amount rejected",
            response.status_code == 400 and 'amount' in response.json()
        )
    
    def test_filtering(self):
        """Test filtering and pagination."""
        print(f"\n{YELLOW}=== Testing Filtering and Pagination ==={RESET}")
        
        headers = {"Authorization": f"Bearer {self.access_token}"}
        
        # Test pagination structure
        response = requests.get(f"{BASE_URL}/students/", headers=headers)
        data = response.json() if response.status_code == 200 else {}
        self.print_test(
            "Pagination structure present",
            'results' in data and 'count' in data
        )
        
        # Test filtering
        response = requests.get(f"{BASE_URL}/students/?enrollment_year=2024", headers=headers)
        self.print_test(
            "Filter students by enrollment year",
            response.status_code == 200
        )
        
        # Test search
        response = requests.get(f"{BASE_URL}/students/?search=Test", headers=headers)
        self.print_test(
            "Search students",
            response.status_code == 200
        )
    
    def print_summary(self):
        """Print test summary."""
        print(f"\n{YELLOW}{'='*70}{RESET}")
        print(f"{YELLOW}TEST SUMMARY{RESET}")
        print(f"{YELLOW}{'='*70}{RESET}")
        
        total = len(self.test_results)
        passed = sum(1 for _, result in self.test_results if result)
        failed = total - passed
        
        print(f"Total Tests: {total}")
        print(f"{GREEN}Passed: {passed}{RESET}")
        print(f"{RED}Failed: {failed}{RESET}")
        print(f"Success Rate: {(passed/total*100):.1f}%")
        print(f"{YELLOW}{'='*70}{RESET}")
        
        if failed > 0:
            print(f"\n{RED}Failed Tests:{RESET}")
            for name, result in self.test_results:
                if not result:
                    print(f"  - {name}")
    
    def run_all_tests(self):
        """Run all tests."""
        print(f"\n{YELLOW}{'='*70}{RESET}")
        print(f"{YELLOW}Budget Tracker API Integration Tests{RESET}")
        print(f"{YELLOW}{'='*70}{RESET}")
        print(f"Base URL: {BASE_URL}")
        print(f"Username: {TEST_USERNAME}")
        
        if not self.test_login():
            print(f"\n{RED}Login failed. Cannot continue with other tests.{RESET}")
            print(f"{RED}Please check your credentials and ensure the server is running.{RESET}")
            return
        
        self.test_student_crud()
        self.test_student_validation()
        self.test_payment_crud()
        self.test_payment_validation()
        self.test_fee_crud()
        self.test_fee_validation()
        self.test_filtering()
        
        self.print_summary()


if __name__ == "__main__":
    try:
        tester = APITester()
        tester.run_all_tests()
    except requests.exceptions.ConnectionError:
        print(f"\n{RED}ERROR: Could not connect to {BASE_URL}{RESET}")
        print(f"{RED}Please ensure the Django server is running on http://localhost:8000{RESET}")
    except Exception as e:
        print(f"\n{RED}ERROR: {str(e)}{RESET}")
