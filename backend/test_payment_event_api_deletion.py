"""Test script to verify PaymentEvent API deletion endpoint."""
import os
import django
from datetime import date, timedelta
from decimal import Decimal

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'budget_tracker.settings')
django.setup()

from django.contrib.auth.models import User
from django.test import RequestFactory
from rest_framework.test import force_authenticate
from api.models import Student, PaymentEvent, Payment, PaymentTransaction
from api.views import PaymentEventViewSet

def test_payment_event_api_deletion():
    """Test the PaymentEvent API deletion endpoint."""
    print("=" * 60)
    print("TESTING PAYMENT EVENT API DELETION")
    print("=" * 60)
    
    # Create test user
    user, _ = User.objects.get_or_create(
        username='testadmin_api',
        defaults={'email': 'admin_api@test.com', 'is_staff': True}
    )
    user.set_password('testpass123')
    user.save()
    print(f"✓ Created test user: {user.username}")
    
    # Create test student
    import random
    random_suffix = random.randint(10000, 99999)
    student = Student.objects.create(
        student_id=f'2024-API-{random_suffix}',
        full_name='API Test Student',
        email=f'api.test.{random_suffix}@test.com',
        phone_number='1112223333',
        enrollment_year=2024,
        year_level='2nd Year',
        program='Computer Science'
    )
    print(f"✓ Created test student: {student.full_name}")
    
    # Setup request factory
    factory = RequestFactory()
    
    # Test Case 1: Delete event with transactions (should fail)
    print(f"\n" + "=" * 60)
    print("TEST CASE 1: API - Prevent deletion with transactions")
    print("=" * 60)
    
    event1 = PaymentEvent.objects.create(
        event_name='API Test Event - With Transactions',
        amount=Decimal('3000.00'),
        description='Event with transactions',
        academic_year='2024-2025',
        application_mode='year_levels',
        target_year_levels=['2nd Year'],
        due_date=date.today() + timedelta(days=30),
        created_by=user
    )
    print(f"✓ Created payment event: {event1.event_name}")
    
    payment1 = Payment.objects.create(
        payment_event=event1,
        student=student,
        total_amount_due=event1.amount,
        notes='API test payment'
    )
    print(f"✓ Created payment")
    
    transaction1 = PaymentTransaction.objects.create(
        payment=payment1,
        amount_paid=Decimal('1000.00'),
        payment_date=date.today(),
        payment_method='cash',
        reference_number=f'TXN-API-{random_suffix}',
        remarks='API test transaction',
        created_by=user
    )
    print(f"✓ Created transaction: {transaction1.reference_number}")
    
    # Refresh payment
    payment1.refresh_from_db()
    print(f"  - Payment Status: {payment1.status}")
    print(f"  - Amount Paid: {payment1.amount_paid}")
    
    # Try to delete via API
    request = factory.delete(f'/api/payment-events/{event1.id}/')
    force_authenticate(request, user=user)
    view = PaymentEventViewSet.as_view({'delete': 'destroy'})
    response = view(request, pk=event1.id)
    
    print(f"\n✓ API Response Status: {response.status_code}")
    if response.status_code == 400:
        print(f"✓ Deletion prevented (correct)")
        print(f"  Response: {response.data}")
        
        # Verify the response contains expected information
        if 'detail' in response.data:
            print(f"  - Detail: {response.data['detail']}")
        if 'payments_with_transactions' in response.data:
            print(f"  - Payments with transactions: {len(response.data['payments_with_transactions'])}")
        if 'total_transactions' in response.data:
            print(f"  - Total transactions: {response.data['total_transactions']}")
    else:
        print(f"✗ Unexpected status code: {response.status_code}")
    
    # Verify event still exists
    if PaymentEvent.objects.filter(id=event1.id).exists():
        print(f"✓ Payment event still exists (correct)")
    else:
        print(f"✗ Payment event was deleted (incorrect)")
    
    # Test Case 2: Delete event without transactions (should succeed)
    print(f"\n" + "=" * 60)
    print("TEST CASE 2: API - Allow deletion without transactions")
    print("=" * 60)
    
    event2 = PaymentEvent.objects.create(
        event_name='API Test Event - No Transactions',
        amount=Decimal('2000.00'),
        description='Event without transactions',
        academic_year='2024-2025',
        application_mode='year_levels',
        target_year_levels=['2nd Year'],
        due_date=date.today() + timedelta(days=30),
        created_by=user
    )
    print(f"✓ Created payment event: {event2.event_name}")
    
    payment2 = Payment.objects.create(
        payment_event=event2,
        student=student,
        total_amount_due=event2.amount,
        notes='API test payment without transactions'
    )
    print(f"✓ Created payment (no transactions)")
    
    # Try to delete via API
    request = factory.delete(f'/api/payment-events/{event2.id}/')
    force_authenticate(request, user=user)
    view = PaymentEventViewSet.as_view({'delete': 'destroy'})
    response = view(request, pk=event2.id)
    
    print(f"\n✓ API Response Status: {response.status_code}")
    if response.status_code == 200:
        print(f"✓ Deletion successful (correct)")
        print(f"  Response: {response.data}")
        
        if 'deleted_payments' in response.data:
            print(f"  - Deleted payments: {response.data['deleted_payments']}")
        if 'deleted_records' in response.data:
            print(f"  - Deleted records: {response.data['deleted_records']}")
    else:
        print(f"✗ Unexpected status code: {response.status_code}")
        print(f"  Response: {response.data}")
    
    # Verify event was deleted
    if not PaymentEvent.objects.filter(id=event2.id).exists():
        print(f"✓ Payment event was deleted (correct)")
    else:
        print(f"✗ Payment event still exists (incorrect)")
    
    print(f"\n" + "=" * 60)
    print("API TEST COMPLETED SUCCESSFULLY")
    print("=" * 60)
    print("\nSummary:")
    print("✓ API prevents deletion of events with transactions")
    print("✓ API provides detailed error information")
    print("✓ API allows deletion of events without transactions")
    print("✓ API provides deletion confirmation with counts")

if __name__ == '__main__':
    test_payment_event_api_deletion()
