"""
Integration tests for Budget Tracker application.
Tests complete user flows, CRUD operations, authentication, and data validation.
"""
import os
import sys
import django

# Setup Django environment
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'budget_tracker.settings')
django.setup()

from django.test import TestCase
from rest_framework import status
from rest_framework.test import APIClient
from django.contrib.auth.models import User
from api.models import Student, Payment, Fee
from datetime import date
import json


class IntegrationTestCase(TestCase):
    """Comprehensive integration tests for the Budget Tracker system."""
    
    def setUp(self):
        """Set up test client and create test user."""
        self.client = APIClient()
        self.user = User.objects.create_user(
            username='testadmin',
            password='testpass123',
            email='admin@test.com'
        )
        self.access_token = None
        self.refresh_token = None
    
    def login(self):
        """Helper method to login and set credentials."""
        response = self.client.post('/api/auth/login/', {
            'username': 'testadmin',
            'password': 'testpass123'
        }, format='json')
        if response.status_code == 200:
            data = response.json()
            self.access_token = data['access']
            self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.access_token}')
    
    def test_01_authentication_flow(self):
        """Test complete authentication flow."""
        print("\n=== Testing Authentication Flow ===")
        
        # Test login with invalid credentials
        response = self.client.post('/api/auth/login/', {
            'username': 'testadmin',
            'password': 'wrongpassword'
        }, format='json')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
        print("✓ Login with invalid credentials returns 401")
        
        # Test login with valid credentials
        response = self.client.post('/api/auth/login/', {
            'username': 'testadmin',
            'password': 'testpass123'
        }, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertIn('access', data)
        self.assertIn('refresh', data)
        self.assertIn('user', data)
        self.access_token = data['access']
        self.refresh_token = data['refresh']
        print("✓ Login with valid credentials returns tokens and user data")
        
        # Test accessing protected endpoint without token
        self.client.credentials()  # Clear credentials
        response = self.client.get('/api/students/')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
        print("✓ Protected endpoint without token returns 401")
        
        # Test accessing protected endpoint with valid token
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.access_token}')
        response = self.client.get('/api/students/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        print("✓ Protected endpoint with valid token returns 200")
        
        # Test logout
        response = self.client.post('/api/auth/logout/', {
            'refresh': self.refresh_token
        }, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        print("✓ Logout successfully blacklists token")
    
    def test_02_student_crud_operations(self):
        """Test all CRUD operations for Student model."""
        print("\n=== Testing Student CRUD Operations ===")
        self.login()
        
        # CREATE
        student_data = {
            'student_id': '2024-001',
            'full_name': 'John Doe',
            'email': 'john.doe@test.com',
            'phone_number': '09123456789',
            'enrollment_year': 2024,
            'program': 'BS Information Technology'
        }
        response = self.client.post('/api/students/', student_data, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        student_id = response.json()['id']
        print("✓ Create student successful")
        
        # READ - List
        response = self.client.get('/api/students/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertGreater(len(data['results']), 0)
        print("✓ List students successful")
        
        # READ - Detail
        response = self.client.get(f'/api/students/{student_id}/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertEqual(data['student_id'], '2024-001')
        print("✓ Retrieve student details successful")
        
        # UPDATE
        update_data = {
            'student_id': '2024-001',
            'full_name': 'John Updated Doe',
            'email': 'john.doe@test.com',
            'phone_number': '09123456789',
            'enrollment_year': 2024,
            'program': 'BS Information Technology'
        }
        response = self.client.put(f'/api/students/{student_id}/', update_data, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertEqual(data['full_name'], 'John Updated Doe')
        print("✓ Update student successful")
        
        # DELETE
        response = self.client.delete(f'/api/students/{student_id}/')
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        print("✓ Delete student successful")
        
        # Verify deletion
        response = self.client.get(f'/api/students/{student_id}/')
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        print("✓ Deleted student not found")
    
    def test_03_student_validation(self):
        """Test data validation for Student model."""
        print("\n=== Testing Student Data Validation ===")
        self.login()
        
        # Test invalid email format
        response = self.client.post('/api/students/', {
            'student_id': '2024-002',
            'full_name': 'Jane Doe',
            'email': 'invalid-email',
            'phone_number': '09123456789',
            'enrollment_year': 2024,
            'program': 'BS IT'
        }, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        data = response.json()
        self.assertIn('email', data)
        print("✓ Invalid email format rejected")
        
        # Test duplicate student_id
        Student.objects.create(
            student_id='2024-003',
            full_name='Test Student',
            email='test@test.com',
            phone_number='09123456789',
            enrollment_year=2024,
            program='BS IT'
        )
        response = self.client.post('/api/students/', {
            'student_id': '2024-003',
            'full_name': 'Another Student',
            'email': 'another@test.com',
            'phone_number': '09123456789',
            'enrollment_year': 2024,
            'program': 'BS IT'
        }, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        data = response.json()
        self.assertIn('student_id', data)
        print("✓ Duplicate student_id rejected")
        
        # Test invalid enrollment year
        response = self.client.post('/api/students/', {
            'student_id': '2024-004',
            'full_name': 'Future Student',
            'email': 'future@test.com',
            'phone_number': '09123456789',
            'enrollment_year': 2100,
            'program': 'BS IT'
        }, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        data = response.json()
        self.assertIn('enrollment_year', data)
        print("✓ Invalid enrollment year rejected")
    
    def test_04_payment_crud_operations(self):
        """Test all CRUD operations for Payment model."""
        print("\n=== Testing Payment CRUD Operations ===")
        self.login()
        
        # Create a student first
        student = Student.objects.create(
            student_id='2024-005',
            full_name='Payment Test Student',
            email='payment@test.com',
            phone_number='09123456789',
            enrollment_year=2024,
            program='BS IT'
        )
        
        # CREATE
        payment_data = {
            'student': student.id,
            'amount': '15000.00',
            'payment_date': str(date.today()),
            'payment_method': 'Bank Transfer',
            'status': 'completed',
            'reference_number': 'PAY-2024-001',
            'notes': 'Test payment'
        }
        response = self.client.post('/api/payments/', payment_data, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        payment_id = response.json()['id']
        print("✓ Create payment successful")
        
        # READ - List
        response = self.client.get('/api/payments/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertGreater(len(data['results']), 0)
        print("✓ List payments successful")
        
        # READ - Detail with nested student data
        response = self.client.get(f'/api/payments/{payment_id}/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertEqual(data['reference_number'], 'PAY-2024-001')
        self.assertIn('student_name', data)
        print("✓ Retrieve payment details with nested student data successful")
        
        # UPDATE
        update_data = {
            'student': student.id,
            'amount': '16000.00',
            'payment_date': str(date.today()),
            'payment_method': 'Cash',
            'status': 'completed',
            'reference_number': 'PAY-2024-001',
            'notes': 'Updated payment'
        }
        response = self.client.put(f'/api/payments/{payment_id}/', update_data, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertEqual(data['amount'], '16000.00')
        print("✓ Update payment successful")
        
        # DELETE
        response = self.client.delete(f'/api/payments/{payment_id}/')
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        print("✓ Delete payment successful")
    
    def test_05_payment_validation(self):
        """Test data validation for Payment model."""
        print("\n=== Testing Payment Data Validation ===")
        self.login()
        
        student = Student.objects.create(
            student_id='2024-006',
            full_name='Validation Test Student',
            email='validation@test.com',
            phone_number='09123456789',
            enrollment_year=2024,
            program='BS IT'
        )
        
        # Test negative amount
        response = self.client.post('/api/payments/', {
            'student': student.id,
            'amount': '-1000.00',
            'payment_date': str(date.today()),
            'payment_method': 'Cash',
            'status': 'completed',
            'reference_number': 'PAY-NEG-001'
        }, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        data = response.json()
        self.assertIn('amount', data)
        print("✓ Negative payment amount rejected")
        
        # Test duplicate reference number
        Payment.objects.create(
            student=student,
            amount=1000.00,
            payment_date=date.today(),
            payment_method='Cash',
            status='completed',
            reference_number='PAY-DUP-001'
        )
        response = self.client.post('/api/payments/', {
            'student': student.id,
            'amount': '2000.00',
            'payment_date': str(date.today()),
            'payment_method': 'Cash',
            'status': 'completed',
            'reference_number': 'PAY-DUP-001'
        }, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        data = response.json()
        self.assertIn('reference_number', data)
        print("✓ Duplicate reference number rejected")
    
    def test_06_fee_crud_operations(self):
        """Test all CRUD operations for Fee model."""
        print("\n=== Testing Fee CRUD Operations ===")
        self.login()
        
        # CREATE
        fee_data = {
            'fee_name': 'Tuition Fee',
            'amount': '25000.00',
            'academic_year': '2024-2025',
            'fee_type': 'tuition',
            'description': 'Annual tuition fee'
        }
        response = self.client.post('/api/fees/', fee_data, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        fee_id = response.json()['id']
        print("✓ Create fee successful")
        
        # READ - List
        response = self.client.get('/api/fees/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertGreater(len(data['results']), 0)
        print("✓ List fees successful")
        
        # READ - Detail
        response = self.client.get(f'/api/fees/{fee_id}/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertEqual(data['fee_name'], 'Tuition Fee')
        print("✓ Retrieve fee details successful")
        
        # UPDATE
        update_data = {
            'fee_name': 'Updated Tuition Fee',
            'amount': '26000.00',
            'academic_year': '2024-2025',
            'fee_type': 'tuition',
            'description': 'Updated annual tuition fee'
        }
        response = self.client.put(f'/api/fees/{fee_id}/', update_data, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertEqual(data['amount'], '26000.00')
        print("✓ Update fee successful")
        
        # DELETE
        response = self.client.delete(f'/api/fees/{fee_id}/')
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        print("✓ Delete fee successful")
    
    def test_07_fee_validation(self):
        """Test data validation for Fee model."""
        print("\n=== Testing Fee Data Validation ===")
        self.login()
        
        # Test invalid academic year format
        response = self.client.post('/api/fees/', {
            'fee_name': 'Lab Fee',
            'amount': '5000.00',
            'academic_year': '2024',
            'fee_type': 'laboratory',
            'description': 'Lab fee'
        }, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        data = response.json()
        self.assertIn('academic_year', data)
        print("✓ Invalid academic year format rejected")
        
        # Test non-consecutive years
        response = self.client.post('/api/fees/', {
            'fee_name': 'Lab Fee',
            'amount': '5000.00',
            'academic_year': '2024-2026',
            'fee_type': 'laboratory',
            'description': 'Lab fee'
        }, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        data = response.json()
        self.assertIn('academic_year', data)
        print("✓ Non-consecutive academic years rejected")
        
        # Test negative amount
        response = self.client.post('/api/fees/', {
            'fee_name': 'Lab Fee',
            'amount': '-5000.00',
            'academic_year': '2024-2025',
            'fee_type': 'laboratory',
            'description': 'Lab fee'
        }, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        data = response.json()
        self.assertIn('amount', data)
        print("✓ Negative fee amount rejected")
    
    def test_08_filtering_and_pagination(self):
        """Test filtering and pagination on list endpoints."""
        print("\n=== Testing Filtering and Pagination ===")
        self.login()
        
        # Create multiple students
        for i in range(5):
            Student.objects.create(
                student_id=f'2024-{100+i}',
                full_name=f'Student {i}',
                email=f'student{i}@test.com',
                phone_number='09123456789',
                enrollment_year=2024,
                program='BS IT'
            )
        
        # Test pagination
        response = self.client.get('/api/students/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertIn('results', data)
        self.assertIn('count', data)
        print("✓ Pagination structure present")
        
        # Test filtering by enrollment year
        response = self.client.get('/api/students/?enrollment_year=2024')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertGreater(len(data['results']), 0)
        print("✓ Filter students by enrollment year successful")
        
        # Test search functionality
        response = self.client.get('/api/students/?search=Student')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        print("✓ Search students successful")
        
        # Create payments for filtering test
        student = Student.objects.first()
        Payment.objects.create(
            student=student,
            amount=1000.00,
            payment_date=date.today(),
            payment_method='Cash',
            status='pending',
            reference_number='PAY-FILTER-001'
        )
        Payment.objects.create(
            student=student,
            amount=2000.00,
            payment_date=date.today(),
            payment_method='Cash',
            status='completed',
            reference_number='PAY-FILTER-002'
        )
        
        # Test filtering payments by status
        response = self.client.get('/api/payments/?status=pending')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        print("✓ Filter payments by status successful")
        
        # Test filtering payments by student
        response = self.client.get(f'/api/payments/?student={student.id}')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        print("✓ Filter payments by student successful")
    
    def test_09_error_handling(self):
        """Test error handling and appropriate error messages."""
        print("\n=== Testing Error Handling ===")
        self.login()
        
        # Test 404 for non-existent resource
        response = self.client.get('/api/students/99999/')
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        print("✓ 404 error for non-existent resource")
        
        # Test 400 for missing required fields
        response = self.client.post('/api/students/', {
            'student_id': '2024-999'
        }, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        data = response.json()
        self.assertIn('full_name', data)
        print("✓ 400 error for missing required fields")
        
        # Test 400 for invalid data types
        response = self.client.post('/api/students/', {
            'student_id': '2024-998',
            'full_name': 'Test',
            'email': 'test@test.com',
            'phone_number': '09123456789',
            'enrollment_year': 'invalid',
            'program': 'BS IT'
        }, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        print("✓ 400 error for invalid data types")


def run_tests():
    """Run all integration tests."""
    import unittest
    
    loader = unittest.TestLoader()
    suite = loader.loadTestsFromTestCase(IntegrationTestCase)
    
    runner = unittest.TextTestRunner(verbosity=2)
    result = runner.run(suite)
    
    print("\n" + "="*70)
    print("INTEGRATION TEST SUMMARY")
    print("="*70)
    print(f"Tests run: {result.testsRun}")
    print(f"Successes: {result.testsRun - len(result.failures) - len(result.errors)}")
    print(f"Failures: {len(result.failures)}")
    print(f"Errors: {len(result.errors)}")
    print("="*70)
    
    return result.wasSuccessful()


if __name__ == '__main__':
    success = run_tests()
    sys.exit(0 if success else 1)
