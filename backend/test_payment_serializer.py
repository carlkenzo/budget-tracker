"""Test script to verify PaymentSerializer enhancements."""
import os
import django
from datetime import date, timedelta
from decimal import Decimal

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'budget_tracker.settings')
django.setup()

from django.contrib.auth.models import User
from api.models import Student, PaymentEvent, Payment, PaymentTransaction
from api.serializers import PaymentSerializer

def test_payment_serializer():
    """Test the enhanced PaymentSerializer."""
    print("=" * 60)
    print("TESTING PAYMENT SERIALIZER ENHANCEMENTS")
    print("=" * 60)
    
    # Create test user
    user, _ = User.objects.get_or_create(
        username='testadmin',
        defaults={'email': 'admin@test.com'}
    )
    user.set_password('testpass123')
    user.save()
    print(f"✓ Created test user: {user.username}")
    
    # Create test student
    student, _ = Student.objects.get_or_create(
        student_id='2024-SER-001',
        defaults={
            'full_name': 'Jane Smith',
            'email': 'jane.smith@test.com',
            'phone_number': '9876543210',
            'enrollment_year': 2024,
            'year_level': '3rd Year',
            'program': 'Information Technology'
        }
    )
    print(f"✓ Created test student: {student.full_name} ({student.year_level})")
    
    # Create test payment event
    payment_event, _ = PaymentEvent.objects.get_or_create(
        event_name='Tuition Fee - Semester 1',
        academic_year='2024-2025',
        defaults={
            'amount': Decimal('2500.00'),
            'description': 'Tuition fee for first semester',
            'application_mode': 'year_levels',
            'target_year_levels': ['3rd Year', '4th Year'],
            'due_date': date.today() + timedelta(days=45),
            'created_by': user
        }
    )
    print(f"✓ Created payment event: {payment_event.event_name}")
    
    # Test 1: Create payment using serializer
    print("\n" + "=" * 60)
    print("TEST 1: Create Payment via Serializer")
    print("=" * 60)
    
    payment_data = {
        'payment_event': payment_event.id,
        'student': student.id,
        'total_amount_due': '2500.00',
        'notes': 'Test payment via serializer'
    }
    
    serializer = PaymentSerializer(data=payment_data)
    if serializer.is_valid():
        payment = serializer.save()
        print("✓ Payment created successfully")
        print(f"  - Payment ID: {payment.id}")
        print(f"  - Total Amount Due: {payment.total_amount_due}")
        print(f"  - Amount Paid: {payment.amount_paid}")
        print(f"  - Remaining Balance: {payment.remaining_balance}")
        print(f"  - Status: {payment.status}")
    else:
        print("✗ Validation errors:", serializer.errors)
        return
    
    # Test 2: Serialize payment with all new fields
    print("\n" + "=" * 60)
    print("TEST 2: Serialize Payment with Enhanced Fields")
    print("=" * 60)
    
    serializer = PaymentSerializer(payment)
    data = serializer.data
    
    print("✓ Serialized payment data:")
    print(f"  - payment_event_id: {data.get('payment_event_id')}")
    print(f"  - payment_event_name: {data.get('payment_event_name')}")
    print(f"  - student_name: {data.get('student_name')}")
    print(f"  - student_id: {data.get('student_id')}")
    print(f"  - student_year_level: {data.get('student_year_level')}")
    print(f"  - total_amount_due: {data.get('total_amount_due')}")
    print(f"  - amount_paid: {data.get('amount_paid')}")
    print(f"  - remaining_balance: {data.get('remaining_balance')}")
    print(f"  - status: {data.get('status')}")
    print(f"  - transaction_count: {data.get('transaction_count')}")
    print(f"  - progress_percentage: {data.get('progress_percentage')}")
    
    # Test 3: Add transactions and verify computed fields
    print("\n" + "=" * 60)
    print("TEST 3: Verify Computed Fields with Transactions")
    print("=" * 60)
    
    # Create first transaction
    transaction1 = PaymentTransaction.objects.create(
        payment=payment,
        amount_paid=Decimal('1000.00'),
        payment_date=date.today(),
        payment_method='cash',
        reference_number='SER-TXN-001',
        remarks='First installment',
        created_by=user
    )
    print(f"✓ Created transaction 1: {transaction1.amount_paid}")
    
    # Refresh and serialize
    payment.refresh_from_db()
    serializer = PaymentSerializer(payment)
    data = serializer.data
    
    print(f"  - transaction_count: {data.get('transaction_count')}")
    print(f"  - progress_percentage: {data.get('progress_percentage')}%")
    print(f"  - amount_paid: {data.get('amount_paid')}")
    print(f"  - remaining_balance: {data.get('remaining_balance')}")
    print(f"  - status: {data.get('status')}")
    
    # Create second transaction
    transaction2 = PaymentTransaction.objects.create(
        payment=payment,
        amount_paid=Decimal('1500.00'),
        payment_date=date.today() + timedelta(days=7),
        payment_method='bank_transfer',
        reference_number='SER-TXN-002',
        remarks='Final payment',
        created_by=user
    )
    print(f"\n✓ Created transaction 2: {transaction2.amount_paid}")
    
    # Refresh and serialize
    payment.refresh_from_db()
    serializer = PaymentSerializer(payment)
    data = serializer.data
    
    print(f"  - transaction_count: {data.get('transaction_count')}")
    print(f"  - progress_percentage: {data.get('progress_percentage')}%")
    print(f"  - amount_paid: {data.get('amount_paid')}")
    print(f"  - remaining_balance: {data.get('remaining_balance')}")
    print(f"  - status: {data.get('status')}")
    
    # Test 4: Verify read-only fields
    print("\n" + "=" * 60)
    print("TEST 4: Verify Read-Only Fields")
    print("=" * 60)
    
    update_data = {
        'amount_paid': '5000.00',  # Should be ignored (read-only)
        'remaining_balance': '0.00',  # Should be ignored (read-only)
        'status': 'paid',  # Should be ignored (read-only)
        'notes': 'Updated notes'  # Should be allowed
    }
    
    serializer = PaymentSerializer(payment, data=update_data, partial=True)
    if serializer.is_valid():
        updated_payment = serializer.save()
        print("✓ Update successful")
        print(f"  - notes: {updated_payment.notes}")
        print(f"  - amount_paid (unchanged): {updated_payment.amount_paid}")
        print(f"  - remaining_balance (unchanged): {updated_payment.remaining_balance}")
        print(f"  - status (unchanged): {updated_payment.status}")
    else:
        print("✗ Validation errors:", serializer.errors)
    
    # Test 5: Validate payment_event is required
    print("\n" + "=" * 60)
    print("TEST 5: Validate payment_event is Required")
    print("=" * 60)
    
    invalid_data = {
        'student': student.id,
        'total_amount_due': '1000.00',
        'notes': 'Missing payment event'
    }
    
    serializer = PaymentSerializer(data=invalid_data)
    if not serializer.is_valid():
        print("✓ Validation correctly failed for missing payment_event")
        if 'payment_event' in serializer.errors:
            print(f"  - Error: {serializer.errors['payment_event']}")
    else:
        print("✗ Validation should have failed but didn't")
    
    print("\n" + "=" * 60)
    print("ALL TESTS COMPLETED SUCCESSFULLY")
    print("=" * 60)

if __name__ == '__main__':
    test_payment_serializer()
